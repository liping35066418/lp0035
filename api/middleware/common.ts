import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => getClientIp(req),
  message: {
    code: 429,
    message: '请求过于频繁，请稍后再试',
    data: null
  }
});

export const processLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => getClientIp(req),
  message: {
    code: 429,
    message: '文本处理请求过于频繁，请稍后再试',
    data: null
  }
});

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return (req.headers['x-real-ip'] as string) ||
    req.socket.remoteAddress ||
    (req.ip || 'unknown');
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = crypto.randomUUID();
  (req as any).requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

export function loggerMiddleware(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const requestId = (req as any).requestId || '-';
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ID:${requestId.slice(0, 8)}`);

  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });

  next();
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    code: 404,
    message: '接口不存在',
    data: null
  });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error('Error:', err);
  res.status(500).json({
    code: 500,
    message: err.message || '服务器内部错误',
    data: null
  });
}
