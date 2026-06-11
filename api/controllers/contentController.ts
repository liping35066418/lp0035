import type { Request, Response } from 'express';
import { z } from 'zod';
import { historyRepo, tagRepo } from '../repositories/contentRepo.js';
import crypto from 'crypto';
import type { ApiResponse, PaginationParams } from '../../shared/types';

function ok<T>(res: Response, data: T, message = 'success') {
  const resp: ApiResponse<T> = {
    code: 0,
    message,
    data,
    timestamp: Date.now(),
    requestId: (res.req as any).requestId || crypto.randomUUID()
  };
  res.json(resp);
}

export const HistoryController = {
  async create(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1).max(200).default('未命名文案'),
        mode: z.enum(['polish', 'rewrite', 'restructure']),
        inputMode: z.enum(['longtext', 'paragraph', 'shorttext']),
        style: z.enum(['formal', 'lively', 'ancient', 'minimal']),
        results: z.array(z.any()).min(1),
        tags: z.array(z.string()).default([]),
        categoryId: z.string().optional()
      });
      const body = schema.parse(req.body);

      if (body.title === '未命名文案') {
        const firstText = body.results[0]?.original || '';
        body.title = firstText.slice(0, 20) + (firstText.length > 20 ? '...' : '') || '未命名文案';
      }

      const item = historyRepo.create(body);
      ok(res, item, '保存成功');
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async list(req: Request, res: Response) {
    try {
      const params: PaginationParams = {
        page: Number(req.query.page) || 1,
        pageSize: Number(req.query.pageSize) || 20,
        keyword: req.query.keyword as string,
        mode: req.query.mode as any,
        style: req.query.style as any,
        tagId: req.query.tagId as string,
        categoryId: req.query.categoryId as string
      };
      const result = historyRepo.list(params);
      ok(res, result);
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message, data: null });
    }
  },

  async get(req: Request, res: Response) {
    const { id } = req.params;
    const item = historyRepo.getById(id);
    if (!item) {
      return res.status(404).json({ code: 404, message: '记录不存在', data: null });
    }
    ok(res, item);
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const schema = z.object({
        title: z.string().min(1).max(200).optional(),
        tags: z.array(z.string()).optional(),
        categoryId: z.string().nullable().optional()
      });
      const body = schema.parse(req.body);

      const success = historyRepo.update(id, {
        title: body.title,
        tags: body.tags,
        categoryId: body.categoryId === null ? undefined : body.categoryId
      });

      if (!success) {
        return res.status(404).json({ code: 404, message: '记录不存在', data: null });
      }
      const updated = historyRepo.getById(id);
      ok(res, updated, '更新成功');
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    const success = historyRepo.delete(id);
    if (!success) {
      return res.status(404).json({ code: 404, message: '记录不存在', data: null });
    }
    ok(res, { deleted: true }, '删除成功');
  },

  async batchDelete(req: Request, res: Response) {
    try {
      const schema = z.object({ ids: z.array(z.string()).min(1).max(500) });
      const body = schema.parse(req.body);
      const count = historyRepo.batchDelete(body.ids);
      ok(res, { deletedCount: count }, `删除${count}条记录`);
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async export(req: Request, res: Response) {
    try {
      const schema = z.object({
        ids: z.array(z.string()).max(500).optional(),
        format: z.enum(['json', 'txt', 'md']).default('json')
      });
      const body = schema.parse(req.body || {});
      const items = historyRepo.export(body.ids);

      let content: string;
      let filename: string;
      let mimeType: string;
      const now = new Date().toISOString().slice(0, 10);

      switch (body.format) {
        case 'txt':
          content = items.map((item, i) => {
            const title = `【${i + 1}】${item.title}`;
            const processed = item.results.map(r => r.processed).join('\n\n');
            return `${title}\n${'='.repeat(40)}\n${processed}`;
          }).join('\n\n\n');
          filename = `textcraft_export_${now}.txt`;
          mimeType = 'text/plain; charset=utf-8';
          break;
        case 'md':
          content = items.map((item, i) => {
            const title = `## ${i + 1}. ${item.title}`;
            const meta = `- 模式: ${item.mode} | 风格: ${item.style} | 创建: ${new Date(item.createdAt).toLocaleString()}`;
            const processed = item.results.map(r => `**原文**: ${r.original}\n\n**改后**: ${r.processed}`).join('\n\n---\n\n');
            return `${title}\n${meta}\n\n---\n\n${processed}`;
          }).join('\n\n---\n\n');
          content = `# 文案创作导出\n\n> 共 ${items.length} 条记录，导出时间 ${new Date().toLocaleString()}\n\n---\n\n` + content;
          filename = `textcraft_export_${now}.md`;
          mimeType = 'text/markdown; charset=utf-8';
          break;
        case 'json':
        default:
          content = JSON.stringify({
            exportedAt: new Date().toISOString(),
            count: items.length,
            items
          }, null, 2);
          filename = `textcraft_export_${now}.json`;
          mimeType = 'application/json; charset=utf-8';
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', Buffer.byteLength(content, 'utf-8'));
      res.send(content);
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message, data: null });
    }
  }
};

export const TagController = {
  async create(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(1).max(50),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#3B82F6'),
        type: z.enum(['tag', 'category']).default('tag'),
        parentId: z.string().optional()
      });
      const body = schema.parse(req.body);

      const existing = tagRepo.list(body.type).find(t => t.name === body.name);
      if (existing) {
        return res.status(400).json({ code: 400, message: '名称已存在', data: null });
      }

      const tag = tagRepo.create(body.name, body.color, body.type, body.parentId);
      ok(res, tag, '创建成功');
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async list(req: Request, res: Response) {
    try {
      const type = req.query.type as 'tag' | 'category' | undefined;
      const tags = tagRepo.list(type);
      ok(res, tags);
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message, data: null });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const schema = z.object({
        name: z.string().min(1).max(50).optional(),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional()
      });
      const body = schema.parse(req.body);

      const success = tagRepo.update(id, body);
      if (!success) {
        return res.status(404).json({ code: 404, message: '标签不存在', data: null });
      }
      const updated = tagRepo.getById(id);
      ok(res, updated, '更新成功');
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    const success = tagRepo.delete(id);
    if (!success) {
      return res.status(404).json({ code: 404, message: '标签不存在', data: null });
    }
    ok(res, { deleted: true }, '删除成功');
  }
};
