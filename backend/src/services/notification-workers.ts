import { Worker } from 'bullmq';
import { QUEUE_NAMES } from '../config/queue-names';
import { createWorker } from './queue-manager';
import { processInAppJob, processEmailJob, processPushJob } from './notification-dispatch.service';
import logger from '../config/logger';

let workers: Worker[] = [];

export function createNotificationWorkers(): void {
  const inAppWorker = createWorker(QUEUE_NAMES.IN_APP, async (job) => {
    await processInAppJob(job.data);
  });

  const emailWorker = createWorker(QUEUE_NAMES.EMAIL, async (job) => {
    await processEmailJob(job.data);
  });

  const pushWorker = createWorker(QUEUE_NAMES.PUSH, async (job) => {
    await processPushJob(job.data);
  });

  workers = [inAppWorker, emailWorker, pushWorker].filter(Boolean) as Worker[];

  if (workers.length > 0) {
    logger.info(`Notification workers started (${workers.length} queues)`);
  } else {
    logger.info('Notification workers skipped (no Redis configured)');
  }
}

export async function closeNotificationWorkers(): Promise<void> {
  for (const w of workers) {
    await w.close();
  }
  workers = [];
}
