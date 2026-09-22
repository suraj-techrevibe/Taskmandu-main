import { Queue, Worker, type Job } from 'bullmq';
import { getRedisConnection } from '../config/redis';
import { QUEUE_NAMES } from '../config/queue-names';
import logger from '../config/logger';

export interface NotificationJobData {
  notificationId: string;
  recipientId: string | null;
  title: string;
  message: string;
  type: string;
  email?: string;
  pushSubscription?: string;
}

let inAppQueue: Queue | null = null;
let emailQueue: Queue | null = null;
let pushQueue: Queue | null = null;

function getQueue(name: string): Queue | null {
  const conn = getRedisConnection();
  if (!conn) return null;
  return new Queue(name, { connection: conn });
}

export function getInAppQueue(): Queue | null {
  if (!inAppQueue) inAppQueue = getQueue(QUEUE_NAMES.IN_APP);
  return inAppQueue;
}

export function getEmailQueue(): Queue | null {
  if (!emailQueue) emailQueue = getQueue(QUEUE_NAMES.EMAIL);
  return emailQueue;
}

export function getPushQueue(): Queue | null {
  if (!pushQueue) pushQueue = getQueue(QUEUE_NAMES.PUSH);
  return pushQueue;
}

export async function addInAppJob(data: NotificationJobData): Promise<void> {
  const queue = getInAppQueue();
  if (!queue) return;
  try {
    await queue.add('in-app', data, { removeOnComplete: 100, removeOnFail: 50 });
  } catch (err) {
    logger.error({ err }, 'Failed to add in-app notification job');
  }
}

export async function addEmailJob(data: NotificationJobData): Promise<void> {
  const queue = getEmailQueue();
  if (!queue) return;
  try {
    await queue.add('email', data, { removeOnComplete: 100, removeOnFail: 50 });
  } catch (err) {
    logger.error({ err }, 'Failed to add email notification job');
  }
}

export async function addPushJob(data: NotificationJobData): Promise<void> {
  const queue = getPushQueue();
  if (!queue) return;
  try {
    await queue.add('push', data, { removeOnComplete: 100, removeOnFail: 50 });
  } catch (err) {
    logger.error({ err }, 'Failed to add push notification job');
  }
}

export function createWorker(
  queueName: string,
  handler: (job: Job<NotificationJobData>) => Promise<void>,
): Worker | null {
  const conn = getRedisConnection();
  if (!conn) return null;

  const worker = new Worker(queueName, handler, {
    connection: conn,
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  });

  worker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id, queueName }, 'Notification worker job failed');
  });

  worker.on('completed', (job) => {
    logger.debug({ jobId: job.id, queueName }, 'Notification worker job completed');
  });

  return worker;
}

export async function closeQueues(): Promise<void> {
  const queues = [inAppQueue, emailQueue, pushQueue];
  for (const q of queues) {
    if (q) await q.close();
  }
  inAppQueue = null;
  emailQueue = null;
  pushQueue = null;
}
