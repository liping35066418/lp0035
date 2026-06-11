import { db } from '../config/database.js';
import crypto from 'crypto';

interface CacheEntry {
  id: string;
  original: string;
  mode: string;
  style: string;
  processed: string;
  similarity: number;
  hitCount: number;
  createdAt: number;
  lastHitAt: number;
}

class CacheService {
  private memoryCache: Map<string, CacheEntry>;
  private readonly MAX_MEMORY = 500;
  private readonly MAX_DB = 5000;

  constructor() {
    this.memoryCache = new Map();
    this.loadFromDb();
  }

  private loadFromDb() {
    try {
      const rows = db.prepare(`
        SELECT * FROM text_cache
        ORDER BY last_hit_at DESC
        LIMIT ?
      `).all(this.MAX_MEMORY) as CacheEntry[];

      for (const row of rows) {
        const key = this.buildKey(row.original, row.mode, row.style);
        this.memoryCache.set(key, row);
      }
    } catch (e) {
      console.error('Cache load error:', e);
    }
  }

  private buildKey(original: string, mode: string, style: string): string {
    return `${mode}:${style}:${crypto.createHash('md5').update(original).digest('hex')}`;
  }

  private buildId(original: string, mode: string, style: string): string {
    return crypto.createHash('sha256')
      .update(`${mode}:${style}:${original}`)
      .digest('hex')
      .slice(0, 32);
  }

  get(original: string, mode: string, style: string): { processed: string; similarity: number } | null {
    const key = this.buildKey(original, mode, style);
    const entry = this.memoryCache.get(key);

    if (entry) {
      entry.lastHitAt = Date.now();
      entry.hitCount++;

      try {
        db.prepare(`
          UPDATE text_cache
          SET hit_count = hit_count + 1, last_hit_at = ?
          WHERE id = ?
        `).run(entry.lastHitAt, entry.id);
      } catch { /* ignore */ }

      return { processed: entry.processed, similarity: entry.similarity };
    }

    return null;
  }

  set(original: string, mode: string, style: string, processed: string, similarity: number) {
    const key = this.buildKey(original, mode, style);
    const id = this.buildId(original, mode, style);
    const now = Date.now();

    const entry: CacheEntry = {
      id, original, mode, style, processed, similarity,
      hitCount: 1, createdAt: now, lastHitAt: now
    };

    if (this.memoryCache.size >= this.MAX_MEMORY) {
      const entries = [...this.memoryCache.values()]
        .sort((a, b) => a.lastHitAt - b.lastHitAt);
      const toRemove = entries.slice(0, Math.floor(this.MAX_MEMORY * 0.2));
      for (const e of toRemove) {
        const k = this.buildKey(e.original, e.mode, e.style);
        this.memoryCache.delete(k);
      }
    }

    this.memoryCache.set(key, entry);

    try {
      db.prepare(`
        INSERT INTO text_cache (id, original, mode, style, processed, similarity, hit_count, created_at, last_hit_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          processed = excluded.processed,
          similarity = excluded.similarity,
          hit_count = hit_count + 1,
          last_hit_at = excluded.last_hit_at
      `).run(id, original, mode, style, processed, similarity, now, now);
    } catch { /* ignore */ }
  }

  getStats() {
    const dbCount = db.prepare('SELECT COUNT(*) as cnt FROM text_cache').get() as { cnt: number };
    let totalHits = 0;
    try {
      const r = db.prepare('SELECT COALESCE(SUM(hit_count), 0) as total FROM text_cache').get() as { total: number };
      totalHits = r.total;
    } catch { /* ignore */ }

    return {
      memoryCount: this.memoryCache.size,
      dbCount: dbCount.cnt,
      totalHits
    };
  }

  clearOld() {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const result = db.prepare('DELETE FROM text_cache WHERE last_hit_at < ?').run(cutoff);
    return { deleted: result.changes };
  }
}

export const cacheService = new CacheService();
export { CacheService };
