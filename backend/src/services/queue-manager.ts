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
  name?: string;
  link?: string;
  pushSubscription?: string;
  /** Owner of the subscription — lets the worker prune stale endpoints. */
  pushUserId?: string;
  /** Endpoint of the subscription, for stale pruning on 404/410. */
  pushEndpoint?: string;
}

export interface TaskAssignmentEmailJobData {
  kind: 'task-assignment';
  to: string;
  name: string;
  taskTitle: string;
  projectName: string;
  taskLink: string;
  assignedByName?: string;
}

export interface ProjectMemberEmailJobData {
  kind: 'project-member';
  to: string[];
  name: string;
  projectName: string;
  projectLink: string;
  addedByName?: string;
}

export type EmailJobPayload = NotificationJobData | TaskAssignmentEmailJobData | ProjectMemberEmailJobData;

let inAppQueue: Queue | null = null;
let emailQueue: Queue | null = null;
let pushQueue: Queue | null = null;
let warnedMissingRedis = false;

function getQueue(name: string): Queue | null {
  const conn = getRedisConnection();
  if (!conn) {
    if (!warnedMissingRedis) {
      warnedMissingRedis = true;
      logger.warn('REDIS_URL is not configured — notification jobs are being skipped');
    }
    return null;
  }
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

/** True when a Redis connection is available for background notification jobs. */
export function isQueueAvailable(): boolean {
  return getRedisConnection() !== null;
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

export async function addEmailJob(data: EmailJobPayload): Promise<void> {
  const queue = getEmailQueue();
  if (!queue) return;
  try {
    const name = 'kind' in data ? data.kind : 'email';
    await queue.add(name, data, { removeOnComplete: 100, removeOnFail: 50 });
  } catch (err) {
    logger.error({ err }, 'Failed to add email notification job');
  }
}

export async function addPushJob(data: NotificationJobData): Promise<void> {
  const queue = getPushQueue();
  if (!queue) {
    // Loud failure: web push requires Redis (BullMQ). Without it the job is
    // dropped, so surface it instead of silently swallowing the notification.
    logger.warn(
      { notificationId: data.notificationId, recipientId: data.recipientId },
      'Web push NOT delivered: Redis is not configured (set REDIS_URL to enable push)',
    );
    return;
  }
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
