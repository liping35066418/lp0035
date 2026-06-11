import type { Request, Response } from 'express';
import { z } from 'zod';
import { nlpService } from '../services/nlpService.js';
import { sensitiveFilter } from '../utils/sensitiveFilter.js';
import { calculateSimilarity, cosineSimilarity } from '../utils/similarity.js';
import type { ProcessMode, StyleType, InputMode, ProcessResult, ApiResponse, ProcessResponse } from '../../shared/types';
import crypto from 'crypto';

const ProcessSchema = z.object({
  mode: z.enum(['polish', 'rewrite', 'restructure']),
  inputMode: z.enum(['longtext', 'paragraph', 'shorttext']),
  texts: z.array(z.string()).min(1).max(50),
  style: z.enum(['formal', 'lively', 'ancient', 'minimal']).default('formal'),
  keywords: z.array(z.string()).max(20).optional(),
  expandRatio: z.number().min(1.1).max(3.0).optional(),
  shrinkRatio: z.number().min(0.2).max(0.9).optional()
});

const SimilaritySchema = z.object({
  source: z.string(),
  targets: z.array(z.string()).min(1).max(20)
});

type TypedRequest<T> = Request<{}, {}, T>;

function ok<T>(res: Response, data: T, message = 'success') {
  const req = res.req as any;
  const resp: ApiResponse<T> = {
    code: 0,
    message,
    data,
    timestamp: Date.now(),
    requestId: req.requestId || crypto.randomUUID()
  };
  res.json(resp);
}

export const NlpController = {
  async polish(req: TypedRequest<any>, res: Response) {
    await NlpController.process({ ...req, body: { ...req.body, mode: 'polish' as ProcessMode } } as any, res);
  },

  async rewrite(req: TypedRequest<any>, res: Response) {
    await NlpController.process({ ...req, body: { ...req.body, mode: 'rewrite' as ProcessMode } } as any, res);
  },

  async restructure(req: TypedRequest<any>, res: Response) {
    await NlpController.process({ ...req, body: { ...req.body, mode: 'restructure' as ProcessMode } } as any, res);
  },

  async styleTransfer(req: TypedRequest<any>, res: Response) {
    const body = { ...req.body, mode: 'polish' as ProcessMode };
    if (!body.style) body.style = 'formal';
    await NlpController.process({ ...req, body } as any, res);
  },

  async process(req: TypedRequest<any>, res: Response) {
    try {
      const body = ProcessSchema.parse(req.body);
      const warnings: string[] = [];
      const results: ProcessResult[] = [];

      const cleanTexts: string[] = [];
      for (const text of body.texts) {
        const trim = text.trim();
        if (trim.length > 0) cleanTexts.push(trim);
      }

      if (cleanTexts.length === 0) {
        return res.status(400).json({
          code: 400,
          message: '请输入有效文本',
          data: null,
          timestamp: Date.now(),
          requestId: (req as any).requestId
        });
      }

      const sensitiveCheck = nlpService.checkSensitive(cleanTexts);
      if (sensitiveCheck.highestLevel === 'high') {
        warnings.push(`检测到高风险敏感词：${sensitiveCheck.words.join('、')}，已自动过滤`);
      } else if (sensitiveCheck.highestLevel === 'medium') {
        warnings.push(`检测到敏感词：${sensitiveCheck.words.join('、')}，建议修改`);
      }

      for (let i = 0; i < cleanTexts.length; i++) {
        const originalText = cleanTexts[i];
        const filterResult = sensitiveFilter.filter(originalText);
        const textToProcess = filterResult.filtered ? filterResult.maskedText : originalText;

        const processed = await nlpService.processText(
          textToProcess,
          body.mode,
          body.style,
          {
            keywords: body.keywords,
            expandRatio: body.expandRatio,
            shrinkRatio: body.shrinkRatio
          }
        );

        const finalFilter = sensitiveFilter.filter(processed.processed);

        results.push({
          id: `result_${Date.now().toString(36)}_${i}`,
          original: originalText,
          processed: finalFilter.filtered ? finalFilter.maskedText : processed.processed,
          similarity: processed.similarity,
          duplicateSpans: processed.duplicateSpans,
          sensitiveWords: [...filterResult.sensitiveWords, ...finalFilter.sensitiveWords],
          style: body.style,
          wordCount: {
            original: originalText.length,
            processed: (finalFilter.filtered ? finalFilter.maskedText : processed.processed).length
          }
        });
      }

      const totalSimilarity = results.length > 0
        ? Math.round(results.reduce((s, r) => s + r.similarity, 0) / results.length)
        : 0;

      const response: ProcessResponse = {
        results,
        totalSimilarity,
        warnings,
        requestId: (req as any).requestId
      };

      ok(res, response);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          code: 400,
          message: '参数校验失败：' + err.errors.map(e => e.message).join('; '),
          data: null
        });
      }
      console.error('Process error:', err);
      res.status(500).json({
        code: 500,
        message: err.message || '处理失败',
        data: null
      });
    }
  },

  async expand(req: TypedRequest<any>, res: Response) {
    try {
      const schema = z.object({
        text: z.string().min(1),
        ratio: z.number().min(1.1).max(3.0).default(1.5),
        style: z.enum(['formal', 'lively', 'ancient', 'minimal']).default('formal')
      });
      const body = schema.parse(req.body);
      const expanded = nlpService.expandText(body.text, body.ratio);
      const styled = nlpService['styleEngine'].applyStyle(expanded, body.style);
      const sim = calculateSimilarity(body.text, styled);

      ok(res, {
        original: body.text,
        processed: styled,
        expanded: true,
        similarity: sim,
        ratio: styled.length / body.text.length
      });
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async shrink(req: TypedRequest<any>, res: Response) {
    try {
      const schema = z.object({
        text: z.string().min(1),
        ratio: z.number().min(0.2).max(0.9).default(0.6),
        style: z.enum(['formal', 'lively', 'ancient', 'minimal']).default('formal')
      });
      const body = schema.parse(req.body);
      const shrunk = nlpService.shrinkText(body.text, body.ratio);
      const sim = calculateSimilarity(body.text, shrunk);

      ok(res, {
        original: body.text,
        processed: shrunk,
        shrunk: true,
        similarity: sim,
        ratio: shrunk.length / body.text.length
      });
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async implantKeywords(req: TypedRequest<any>, res: Response) {
    try {
      const schema = z.object({
        text: z.string().min(1),
        keywords: z.array(z.string()).min(1).max(20)
      });
      const body = schema.parse(req.body);
      const implanted = nlpService.implantKeywords(body.text, body.keywords);
      const sim = calculateSimilarity(body.text, implanted);

      ok(res, {
        original: body.text,
        processed: implanted,
        implanted: true,
        keywords: body.keywords.filter(k => implanted.includes(k)),
        similarity: sim
      });
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async checkSimilarity(req: TypedRequest<any>, res: Response) {
    try {
      const body = SimilaritySchema.parse(req.body);
      const results = body.targets.map(target => ({
        target,
        jaccard: calculateSimilarity(body.source, target),
        cosine: Math.round(cosineSimilarity(body.source, target) * 100)
      }));

      ok(res, {
        source: body.source,
        results: results.map(r => ({
          ...r,
          average: Math.round((r.jaccard + r.cosine) / 2),
          level: (r.jaccard + r.cosine) / 2 >= 85 ? 'high' :
            (r.jaccard + r.cosine) / 2 >= 60 ? 'medium' : 'low'
        }))
      });
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  },

  async checkFilter(req: TypedRequest<any>, res: Response) {
    try {
      const schema = z.object({ texts: z.array(z.string()).min(1).max(100) });
      const body = schema.parse(req.body);
      const result = nlpService.checkSensitive(body.texts);
      ok(res, result);
    } catch (err: any) {
      res.status(400).json({ code: 400, message: err.message, data: null });
    }
  }
};
