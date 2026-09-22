import { Notification, type SystemNotification } from '../features/notification/notification.model';
import { NotificationPreference } from '../features/notification/notification-preference.model';
import type { Lean } from '../types/lean';
import { addInAppJob, addEmailJob, addPushJob, type NotificationJobData } from './queue-manager';
import { sendNotificationEmail } from './email.service';
import { sendPushNotification } from './push.service';
import { broadcastNotification } from './realtime';
import logger from '../config/logger';

export interface DispatchNotificationOptions {
  title: string;
  message: string;
  type: string;
  recipientId?: string | null;
  sendEmail?: boolean;
  sendPush?: boolean;
  emailData?: Record<string, unknown>;
}

async function getRecipientPreferences(recipientId: string | null) {
  if (!recipientId) return null;
  try {
    return await NotificationPreference.findOne({ userId: recipientId }).lean();
  } catch {
    return null;
  }
}

export async function dispatchNotification(
  options: DispatchNotificationOptions,
): Promise<Lean<SystemNotification>> {
  const notification = await Notification.create({
    title: options.title,
    message: options.message,
    type: options.type,
    recipientId: options.recipientId ?? null,
  });

  const doc = notification.toObject();
  const prefs = await getRecipientPreferences(options.recipientId ?? null);

  const channels = prefs?.channels ?? { inApp: true, email: true, push: false };
  const inAppEnabled = channels.inApp;
  const emailEnabled = channels.email && options.sendEmail !== false;
  const pushEnabled = channels.push && options.sendPush !== false;

  const jobData: NotificationJobData = {
    notificationId: doc._id.toString(),
    recipientId: options.recipientId ?? '',
    title: options.title,
    message: options.message,
    type: options.type,
  };

  if (inAppEnabled) {
    await addInAppJob(jobData);
    if (options.recipientId) {
      broadcastNotification(options.recipientId, doc);
    }
  }

  if (emailEnabled) {
    await addEmailJob({ ...jobData, email: (options.emailData?.email as string) || '' });
  }

  if (pushEnabled) {
    await addPushJob({ ...jobData, pushSubscription: (options.emailData?.pushSubscription as string) || '' });
  }

  return doc;
}

export async function processInAppJob(data: NotificationJobData): Promise<void> {
  logger.debug({ notificationId: data.notificationId }, 'Processing in-app notification');
}

export async function processEmailJob(data: NotificationJobData): Promise<void> {
  if (!data.email) return;
  try {
    await sendNotificationEmail({
      to: data.email,
      title: data.title,
      message: data.message,
      type: data.type,
    });
  } catch (err) {
    logger.error({ err, notificationId: data.notificationId }, 'Failed to send notification email');
  }
}

export async function processPushJob(data: NotificationJobData): Promise<void> {
  if (!data.pushSubscription) return;
  try {
    await sendPushNotification({
      subscription: JSON.parse(data.pushSubscription),
      title: data.title,
      body: data.message,
    });
  } catch (err) {
    logger.error({ err, notificationId: data.notificationId }, 'Failed to send push notification');
  }
}
