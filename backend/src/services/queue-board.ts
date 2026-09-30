import type { Express, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import type { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import logger from '../config/logger';
import { getEmailQueue, getInAppQueue, getPushQueue } from './queue-manager';

const BOARD_BASE_PATH = '/admin/queues';
const BOARD_COOKIE_NAME = 'qb_ticket';
const BOARD_COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000;
const CLAIM_TICKET_EXPIRES_IN = '2m';

export const QUEUE_BOARD_PURPOSE = 'queue-board';

let boardReady = false;

export function isQueueBoardReady(): boolean {
  return boardReady;
}

/** Short-lived ticket handed to the SPA; exchanged for a cookie on first board visit. */
export function createQueueBoardTicket(userId: string): string {
  return jwt.sign({ purpose: QUEUE_BOARD_PURPOSE, sub: userId }, env.JWT_ACCESS_SECRET, {
    expiresIn: CLAIM_TICKET_EXPIRES_IN,
  } as SignOptions);
}

function signBoardSession(userId: string): string {
  return jwt.sign({ purpose: QUEUE_BOARD_PURPOSE, sub: userId }, env.JWT_ACCESS_SECRET, {
    expiresIn: `${BOARD_COOKIE_MAX_AGE_MS / 1000}s`,
  } as SignOptions);
}

function isBoardToken(token: unknown): token is string {
  if (typeof token !== 'string' || !token) return false;
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { purpose?: string };
    return payload.purpose === QUEUE_BOARD_PURPOSE;
  } catch {
    return false;
  }
}

/**
 * Cookie-auth guard for the Bull Board. The SPA mints a short-lived ticket via
 * the API, opens the board with `?ticket=`, and this guard exchanges it for an
 * httpOnly cookie scoped to the board path so subsequent requests stay authenticated.
 */
function boardAuthGuard(req: Request, res: Response, next: NextFunction): void {
  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  if (isBoardToken(cookies[BOARD_COOKIE_NAME])) {
    next();
    return;
  }

  const claim = req.query.ticket;
  if (isBoardToken(claim)) {
    const { sub } = jwt.decode(claim) as { sub?: string };
    if (sub) {
      res.cookie(BOARD_COOKIE_NAME, signBoardSession(sub), {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.isProduction,
        path: BOARD_BASE_PATH,
        maxAge: BOARD_COOKIE_MAX_AGE_MS,
      });
      res.redirect(302, BOARD_BASE_PATH);
      return;
    }
  }

  res
    .status(401)
    .type('text/plain')
    .send('Unauthorized — open the queue dashboard from the Taskmandu sidebar.');
}

/**
 * Mount the Bull Board dashboard at /admin/queues (outside /api/v1 so it is
 * not subject to the API rate limiter). Access requires a short-lived ticket
 * claimed into an httpOnly cookie — no shared password.
 */
export function mountQueueBoard(app: Express): void {
  boardReady = false;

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

  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath(BOARD_BASE_PATH);
  createBullBoard({
    queues: queues.map((q) => new BullMQAdapter(q)),
    serverAdapter,
  });

  app.use(BOARD_BASE_PATH, boardAuthGuard, serverAdapter.getRouter());
  boardReady = true;
  logger.info(`Queue board ready at ${BOARD_BASE_PATH} (cookie/ticket auth)`);
}
