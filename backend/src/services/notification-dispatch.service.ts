import { Notification, type SystemNotification } from '../features/notification/notification.model';
import { NotificationPreference } from '../features/notification/notification-preference.model';
import { User } from '../features/auth/auth.model';
import type { Lean } from '../types/lean';
import { addInAppJob, addEmailJob, addPushJob, type NotificationJobData, type EmailJobPayload } from './queue-manager';
import {
  sendNotificationEmail,
  sendTaskAssignmentEmail,
  sendProjectMemberEmail,
} from './email.service';
import { sendPushNotification } from './push.service';
import { listByUserIds, listAll, deleteStale } from '../features/notification/push-subscription.service';
import { broadcastNotification } from './realtime';
import logger from '../config/logger';

export interface DispatchNotificationOptions {
  title: string;
  message: string;
  type: string;
  recipientId?: string | null;
  link?: string | null;
  sendEmail?: boolean;
  sendPush?: boolean;
  /**
   * Admin-level channel selection for broadcasts. When provided, a channel is
   * only used if both this flag and the recipient's own preference allow it.
   */
  channels?: { inApp?: boolean; email?: boolean; push?: boolean };
  emailData?: Record<string, unknown>;
}

type PreferenceDoc = {
  channels?: { inApp?: boolean; email?: boolean; push?: boolean } | null;
  types?: {
    attendance?: boolean;
    shift?: boolean;
    task?: boolean;
    hr?: boolean;
    leave?: boolean;
  } | null;
} | null;

async function getRecipientPreferences(recipientId: string | null): Promise<PreferenceDoc> {
  if (!recipientId) return null;
  try {
    return await NotificationPreference.findOne({ userId: recipientId }).lean();
  } catch {
    return null;
  }
}

async function resolveRecipientAccount(recipientId: string): Promise<{ email?: string; name?: string }> {
  try {
    const user = await User.findById(recipientId).select('email name isActive').lean();
    if (!user || user.isActive === false) return {};
    return { email: user.email, name: user.name };
  } catch {
    return {};
  }
}

export function toNotificationPayload(doc: Lean<SystemNotification>): Record<string, unknown> {
  return {
    id: String(doc._id),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    read: doc.read,
    createdAt: doc.createdAt,
    link: doc.link ?? null,
  };
}

/**
 * Create a notification and fan it out to the enabled channels.
 * Never throws — notification delivery must not break business flows.
 */
export async function dispatchNotification(
  options: DispatchNotificationOptions,
): Promise<Lean<SystemNotification> | null> {
  try {
    const recipientId = options.recipientId ?? null;
    const prefs = await getRecipientPreferences(recipientId);

    // Per-type opt-out: the user disabled this category entirely.
    if (recipientId && prefs?.types) {
      const typeKey = options.type as keyof NonNullable<NonNullable<PreferenceDoc>['types']>;
      if (prefs.types[typeKey] === false) return null;
    }

    const notification = await Notification.create({
      title: options.title,
      message: options.message,
      type: options.type,
      recipientId,
      link: options.link ?? null,
    });

    const doc = notification.toObject();
    const userChannels = prefs?.channels ?? null;
    const requested = options.channels ?? null;

    const inAppEnabled = (userChannels?.inApp ?? true) && requested?.inApp !== false;
    const emailEnabled =
      (userChannels?.email ?? true) &&
      options.sendEmail !== false &&
      requested?.email !== false;
    // Push is opt-in: the user must have a live subscription and must not have
    // explicitly disabled the push channel.
    const pushRequested = requested?.push === true || options.sendPush === true;
    const pushEnabled = pushRequested && userChannels?.push !== false;

    const jobData: NotificationJobData = {
      notificationId: doc._id.toString(),
      recipientId,
      title: options.title,
      message: options.message,
      type: options.type,
      link: options.link ?? undefined,
    };

    if (inAppEnabled) {
      await addInAppJob(jobData);
      broadcastNotification(recipientId, toNotificationPayload(doc));
    }

    if (emailEnabled) {
      const emailFromOptions = options.emailData?.email as string | undefined;
      const nameFromOptions = options.emailData?.name as string | undefined;
      let email = emailFromOptions;
      let name = nameFromOptions;

      if ((!email || !name) && recipientId) {
        const account = await resolveRecipientAccount(recipientId);
        email = email ?? account.email;
        name = name ?? account.name;
      }

      if (email) {
        await addEmailJob({ ...jobData, email, name });
      } else {
        logger.debug(
          { notificationId: jobData.notificationId, recipientId },
          'Skipping notification email: no recipient email resolved',
        );
      }
    }

    if (pushEnabled) {
      await fanOutPush(recipientId, jobData);
    }

    return doc;
  } catch (err) {
    logger.error({ err, options }, 'Failed to dispatch notification');
    return null;
  }
}

/**
 * Enqueue one push job per stored subscription. A null recipientId fans out to
 * every subscription in the system (broadcast).
 */
async function fanOutPush(recipientId: string | null, jobData: NotificationJobData): Promise<void> {
  try {
    const subscriptions = recipientId ? await listByUserIds([recipientId]) : await listAll();
    if (subscriptions.length === 0) {
      logger.debug({ recipientId }, 'No push subscriptions found; skipping push delivery');
      return;
    }
    for (const sub of subscriptions) {
      await addPushJob({
        ...jobData,
        pushSubscription: JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys }),
        pushUserId: sub.userId,
        pushEndpoint: sub.endpoint,
      });
    }
  } catch (err) {
    logger.warn({ err, recipientId }, 'Failed to fan out push notifications');
  }
}

export async function processInAppJob(data: NotificationJobData): Promise<void> {
  logger.debug({ notificationId: data.notificationId }, 'Processing in-app notification');
}

export async function processEmailJob(data: EmailJobPayload): Promise<void> {
  try {
    if ('kind' in data && data.kind === 'task-assignment') {
      await sendTaskAssignmentEmail({
        to: data.to,
        name: data.name,
        taskTitle: data.taskTitle,
        projectName: data.projectName,
        taskLink: data.taskLink,
        assignedByName: data.assignedByName,
      });
      return;
    }

    if ('kind' in data && data.kind === 'project-member') {
      await sendProjectMemberEmail({
        to: data.to,
        name: data.name,
        projectName: data.projectName,
        projectLink: data.projectLink,
        addedByName: data.addedByName,
      });
      return;
    }

    if (!data.email) return;
    await sendNotificationEmail({
      to: data.email,
      title: data.title,
      message: data.message,
      type: data.type,
      name: data.name,
      link: data.link,
    });
  } catch (err) {
    logger.error({ err }, 'Failed to process email job');
  }
}

export async function processPushJob(data: NotificationJobData): Promise<void> {
  if (!data.pushSubscription) return;
  try {
    const result = await sendPushNotification({
      subscription: JSON.parse(data.pushSubscription),
      title: data.title,
      body: data.message,
      url: data.link,
    });
    if (result.gone && data.pushUserId && data.pushEndpoint) {
      await deleteStale(data.pushUserId, data.pushEndpoint);
    }
  } catch (err) {
    logger.error({ err, notificationId: data.notificationId }, 'Failed to send push notification');
  }
}
