import { db } from '../config/database.js';
import type { HistoryItem, PaginationParams, PaginatedResponse, Tag } from '../../shared/types';
import crypto from 'crypto';

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

class HistoryRepository {
  create(item: Omit<HistoryItem, 'id' | 'createdAt' | 'updatedAt'>): HistoryItem {
    const id = genId('hist');
    const now = Date.now();

    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO histories (id, title, mode, input_mode, style, results, category_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        item.title,
        item.mode,
        item.inputMode,
        item.style,
        JSON.stringify(item.results),
        item.categoryId || null,
        now,
        now
      );

      const insertTagStmt = db.prepare(`
        INSERT OR IGNORE INTO history_tags (history_id, tag_id) VALUES (?, ?)
      `);
      for (const tagId of item.tags) {
        insertTagStmt.run(id, tagId);
      }
    });

    tx();

    return { ...item, id, createdAt: now, updatedAt: now };
  }

  getById(id: string): HistoryItem | null {
    const row = db.prepare(`
      SELECT h.*, GROUP_CONCAT(ht.tag_id) as tag_ids
      FROM histories h
      LEFT JOIN history_tags ht ON h.id = ht.history_id
      WHERE h.id = ?
      GROUP BY h.id
    `).get(id) as any;

    return row ? this.mapRow(row) : null;
  }

  list(params: PaginationParams): PaginatedResponse<HistoryItem> {
    const page = params.page || 1;
    const pageSize = params.pageSize || 20;
    const offset = (page - 1) * pageSize;

    const conditions: string[] = [];
    const values: any[] = [];

    if (params.keyword) {
      conditions.push('h.title LIKE ?');
      values.push(`%${params.keyword}%`);
    }
    if (params.mode) {
      conditions.push('h.mode = ?');
      values.push(params.mode);
    }
    if (params.style) {
      conditions.push('h.style = ?');
      values.push(params.style);
    }
    if (params.categoryId) {
      conditions.push('h.category_id = ?');
      values.push(params.categoryId);
    }
    if (params.tagId) {
      conditions.push('ht.tag_id = ?');
      values.push(params.tagId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = db.prepare(`
      SELECT COUNT(DISTINCT h.id) as total
      FROM histories h
      ${params.tagId ? 'JOIN history_tags ht ON h.id = ht.history_id' : 'LEFT JOIN history_tags ht ON h.id = ht.history_id'}
      ${whereClause}
    `).get(...values) as { total: number };

    const rows = db.prepare(`
      SELECT h.*, GROUP_CONCAT(ht.tag_id) as tag_ids
      FROM histories h
      ${params.tagId ? 'JOIN history_tags ht ON h.id = ht.history_id' : 'LEFT JOIN history_tags ht ON h.id = ht.history_id'}
      ${whereClause}
      GROUP BY h.id
      ORDER BY h.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...values, pageSize, offset) as any[];

    const items = rows.map(r => this.mapRow(r));

    return {
      items,
      total: countRow.total,
      page,
      pageSize,
      totalPages: Math.ceil(countRow.total / pageSize)
    };
  }

  update(id: string, data: Partial<Pick<HistoryItem, 'title' | 'tags' | 'categoryId'>>): boolean {
    const now = Date.now();
    const tx = db.transaction(() => {
      const updates: string[] = ['updated_at = ?'];
      const values: any[] = [now];

      if (data.title !== undefined) { updates.push('title = ?'); values.push(data.title); }
      if (data.categoryId !== undefined) { updates.push('category_id = ?'); values.push(data.categoryId); }

      values.push(id);
      const result = db.prepare(`
        UPDATE histories SET ${updates.join(', ')} WHERE id = ?
      `).run(...values);

      if (data.tags !== undefined) {
        db.prepare('DELETE FROM history_tags WHERE history_id = ?').run(id);
        const insertStmt = db.prepare(`
          INSERT OR IGNORE INTO history_tags (history_id, tag_id) VALUES (?, ?)
        `);
        for (const tagId of data.tags) {
          insertStmt.run(id, tagId);
        }
      }

      return result.changes;
    });

    return tx() > 0;
  }

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM histories WHERE id = ?').run(id);
    return result.changes > 0;
  }

  batchDelete(ids: string[]): number {
    if (ids.length === 0) return 0;
    const placeholders = ids.map(() => '?').join(',');
    const result = db.prepare(`DELETE FROM histories WHERE id IN (${placeholders})`).run(...ids);
    return result.changes;
  }

  export(ids?: string[]): HistoryItem[] {
    let rows: any[];
    if (ids && ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      rows = db.prepare(`
        SELECT h.*, GROUP_CONCAT(ht.tag_id) as tag_ids
        FROM histories h
        LEFT JOIN history_tags ht ON h.id = ht.history_id
        WHERE h.id IN (${placeholders})
        GROUP BY h.id
        ORDER BY h.created_at DESC
      `).all(...ids) as any[];
    } else {
      rows = db.prepare(`
        SELECT h.*, GROUP_CONCAT(ht.tag_id) as tag_ids
        FROM histories h
        LEFT JOIN history_tags ht ON h.id = ht.history_id
        GROUP BY h.id
        ORDER BY h.created_at DESC
      `).all() as any[];
    }
    return rows.map(r => this.mapRow(r));
  }

  private mapRow(row: any): HistoryItem {
    return {
      id: row.id,
      title: row.title,
      mode: row.mode,
      inputMode: row.input_mode,
      style: row.style,
      results: JSON.parse(row.results),
      categoryId: row.category_id || undefined,
      tags: row.tag_ids ? row.tag_ids.split(',').filter(Boolean) : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

class TagRepository {
  create(name: string, color: string, type: 'tag' | 'category' = 'tag', parentId?: string): Tag {
    const id = genId(type === 'category' ? 'cat' : 'tag');
    const now = Date.now();
    db.prepare(`
      INSERT INTO tags (id, name, color, type, parent_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, name, color, type, parentId || null, now);

    return { id, name, color, type, parentId, count: 0 };
  }

  list(type?: 'tag' | 'category'): Tag[] {
    let sql = `
      SELECT t.*, (SELECT COUNT(*) FROM history_tags ht WHERE ht.tag_id = t.id) as cnt
      FROM tags t
    `;
    const values: any[] = [];
    if (type) {
      sql += ' WHERE t.type = ?';
      values.push(type);
    }
    sql += ' ORDER BY t.created_at DESC';

    const rows = db.prepare(sql).all(...values) as any[];
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      color: r.color,
      type: r.type,
      parentId: r.parent_id || undefined,
      count: r.cnt || 0
    }));
  }

  update(id: string, data: Partial<Pick<Tag, 'name' | 'color'>>): boolean {
    const updates: string[] = [];
    const values: any[] = [];
    if (data.name !== undefined) { updates.push('name = ?'); values.push(data.name); }
    if (data.color !== undefined) { updates.push('color = ?'); values.push(data.color); }
    if (updates.length === 0) return false;

    values.push(id);
    const result = db.prepare(`UPDATE tags SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    return result.changes > 0;
  }

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM tags WHERE id = ?').run(id);
    return result.changes > 0;
  }

  getById(id: string): Tag | null {
    const row = db.prepare('SELECT * FROM tags WHERE id = ?').get(id) as any;
    return row ? {
      id: row.id,
      name: row.name,
      color: row.color,
      type: row.type,
      parentId: row.parent_id || undefined
    } : null;
  }
}

export const historyRepo = new HistoryRepository();
export const tagRepo = new TagRepository();
