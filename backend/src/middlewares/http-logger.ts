import type { NextFunction, Request, Response } from 'express';
import logger from '../config/logger';

function statusToLevel(statusCode: number): 'error' | 'warn' | 'info' {
  if (statusCode >= 500) return 'error';
  if (statusCode >= 400) return 'warn';
  return 'info';
}

export function httpLogger() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = Date.now();

    res.on('finish', () => {
      if (req.originalUrl === '/api/v1/health') return;
      const durationMs = Date.now() - start;
      const level = statusToLevel(res.statusCode);
      const ip = req.ip ?? '-';
      logger[level](
        `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms - ${ip}`,
      );
    });

    next();
  };
}
