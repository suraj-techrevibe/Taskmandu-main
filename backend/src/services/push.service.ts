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

export interface PushSendResult {
  /** The push service accepted the message. */
  delivered: boolean;
  /** The subscription no longer exists (404/410) and should be pruned. */
  gone: boolean;
}

export async function sendPushNotification(payload: PushPayload): Promise<PushSendResult> {
  configureVapid();
  if (!vapidConfigured) {
    logger.warn(
      'Push notification skipped: VAPID keys are not configured (set VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY)',
    );
    return { delivered: false, gone: false };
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
    return { delivered: true, gone: false };
  } catch (err: unknown) {
    const error = err as { statusCode?: number };
    if (error.statusCode === 404 || error.statusCode === 410) {
      logger.warn('Push subscription expired or invalid (will be pruned)');
      return { delivered: false, gone: true };
    }
    logger.error({ err }, 'Failed to send push notification');
    return { delivered: false, gone: false };
  }
}

export function isPushEnabled(): boolean {
  configureVapid();
  return vapidConfigured;
}
