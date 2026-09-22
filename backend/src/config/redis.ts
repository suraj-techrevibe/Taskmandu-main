import Redis from 'ioredis';
import { env } from './env';
import logger from './logger';

let redis: Redis | null = null;

export function getRedisConnection(): Redis | null {
  if (!env.REDIS_URL) return null;
  if (!redis) {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      retryStrategy(times: number) {
        if (times > 10) return null;
        return Math.min(times * 200, 5000);
      },
    });
    redis.on('connect', () => logger.info('Redis connected'));
    redis.on('error', (err: Error) => logger.error({ err }, 'Redis error'));
  }
  return redis;
}

export async function disconnectRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}
