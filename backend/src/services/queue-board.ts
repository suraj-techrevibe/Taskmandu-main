import crypto from 'crypto';
import type { Express, RequestHandler } from 'express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { env } from '../config/env';
import logger from '../config/logger';
import { getEmailQueue, getInAppQueue, getPushQueue } from './queue-manager';

const BOARD_BASE_PATH = '/admin/queues';

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function basicAuthGuard(user: string, pass: string): RequestHandler {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (header?.startsWith('Basic ')) {
      const decoded = Buffer.from(header.slice(6), 'base64').toString();
      const sep = decoded.indexOf(':');
      if (sep > 0) {
        const u = decoded.slice(0, sep);
        const p = decoded.slice(sep + 1);
        if (timingSafeEqualStr(u, user) && timingSafeEqualStr(p, pass)) {
          next();
          return;
        }
      }
    }
    res.set('WWW-Authenticate', 'Basic realm="Taskmandu Queues", charset="UTF-8"');
    res.status(401).send('Authentication required');
  };
}

/**
 * Mount the Bull Board dashboard at /admin/queues (outside /api/v1 so it is
 * not subject to the API rate limiter). Guarded with HTTP basic auth when
 * QUEUE_BOARD_USER / QUEUE_BOARD_PASS are configured; in production the board
 * is disabled entirely unless those credentials are set.
 */
export function mountQueueBoard(app: Express): void {
  if (!env.queueBoardEnabled) {
    logger.info('Queue board disabled (QUEUE_BOARD_ENABLED=false)');
    return;
  }
  if (!env.REDIS_URL) {
    logger.info('Queue board disabled (REDIS_URL is not configured)');
    return;
  }

  const queues = [getInAppQueue(), getEmailQueue(), getPushQueue()].filter(
    (q): q is NonNullable<typeof q> => q !== null,
  );
  if (queues.length === 0) {
    logger.info('Queue board disabled (no queues available)');
    return;
  }

  const hasCreds = Boolean(env.QUEUE_BOARD_USER && env.QUEUE_BOARD_PASS);
  if (!hasCreds && env.isProduction) {
    logger.warn(
      'Queue board disabled in production — set QUEUE_BOARD_USER and QUEUE_BOARD_PASS to enable it',
    );
    return;
  }

  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath(BOARD_BASE_PATH);
  createBullBoard({
    queues: queues.map((q) => new BullMQAdapter(q)),
    serverAdapter,
  });

  const router = serverAdapter.getRouter();
  if (hasCreds) {
    app.use(BOARD_BASE_PATH, basicAuthGuard(env.QUEUE_BOARD_USER, env.QUEUE_BOARD_PASS), router);
    logger.info(`Queue board ready at ${BOARD_BASE_PATH} (basic auth required)`);
  } else {
    app.use(BOARD_BASE_PATH, router);
    logger.warn(
      `Queue board ready at ${BOARD_BASE_PATH} WITHOUT auth — set QUEUE_BOARD_USER / QUEUE_BOARD_PASS`,
    );
  }
}
