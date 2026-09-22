import webPush from 'web-push';
import { env } from '../config/env';
import logger from '../config/logger';

let vapidConfigured = false;

function configureVapid(): void {
  if (vapidConfigured) return;
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
    webPush.setVapidDetails(
      env.VAPID_EMAIL || 'mailto:admin@taskmandu.com',
      env.VAPID_PUBLIC_KEY,
      env.VAPID_PRIVATE_KEY,
    );
    vapidConfigured = true;
  }
}

export interface PushPayload {
  subscription: webPush.PushSubscription;
  title: string;
  body: string;
  url?: string;
}

export async function sendPushNotification(payload: PushPayload): Promise<void> {
  configureVapid();
  if (!vapidConfigured) {
    logger.debug('Push notifications not configured (missing VAPID keys)');
    return;
  }

  try {
    await webPush.sendNotification(
      payload.subscription,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        url: payload.url,
      }),
    );
    logger.debug({ title: payload.title }, 'Push notification sent');
  } catch (err: unknown) {
    const error = err as { statusCode?: number };
    if (error.statusCode === 404 || error.statusCode === 410) {
      logger.warn('Push subscription expired or invalid');
    } else {
      logger.error({ err }, 'Failed to send push notification');
    }
  }
}

export function isPushEnabled(): boolean {
  configureVapid();
  return vapidConfigured;
}
