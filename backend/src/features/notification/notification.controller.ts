import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import * as notificationService from './notification.service';
import {
  broadcastNotification,
  broadcastNotificationRead,
  broadcastNotificationCleared,
} from '../../services/realtime';
import { toNotificationPayload } from '../../services/notification-dispatch.service';
import * as pushSubscriptionService from './push-subscription.service';
import * as prefService from './notification-preference.service';
import { isPushEnabled } from '../../services/push.service';
import { isQueueAvailable } from '../../services/queue-manager';
import { env } from '../../config/env';

export const createNotification = catchAsync(async (req: Request, res: Response) => {
  const body = req.body as {
    title: string;
    message: string;
    type: string;
    recipientId?: string | null;
    link?: string | null;
  };
  const notification = await notificationService.createNotification(body);
  broadcastNotification(body.recipientId ?? null, toNotificationPayload(notification));
  res
    .status(StatusCodes.CREATED)
    .json(new ApiResponse(StatusCodes.CREATED, 'Notification created', notification));
});

export const getNotifications = catchAsync(async (req: Request, res: Response) => {
  const options = notificationService.buildListOptions(req.query, req.user!.id);
  const result = await notificationService.listNotifications(options);
  res
    .status(StatusCodes.OK)
    .json(new ApiResponse(StatusCodes.OK, 'Notifications fetched', result.items, result));
});

export const getNotification = catchAsync(async (req: Request, res: Response) => {
  const notification = await notificationService.getNotificationById(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Notification fetched', notification));
});

export const markRead = catchAsync(async (req: Request, res: Response) => {
  const notification = await notificationService.markAsRead(req.params.id);
  broadcastNotificationRead(req.user!.id, String(notification._id));
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Notification marked as read', notification));
});

export const markAllRead = catchAsync(async (req: Request, res: Response) => {
  const result = await notificationService.markAllAsRead(req.user!.id);
  broadcastNotificationRead(req.user!.id, '*');
  res
    .status(StatusCodes.OK)
    .json(new ApiResponse(StatusCodes.OK, 'All notifications marked as read', result));
});

export const deleteNotification = catchAsync(async (req: Request, res: Response) => {
  await notificationService.deleteNotification(req.params.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Notification deleted'));
});

export const clearAll = catchAsync(async (req: Request, res: Response) => {
  const result = await notificationService.clearAll(req.user!.id);
  broadcastNotificationCleared(req.user!.id);
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Notifications cleared', result));
});

// ---------- Web push ----------

/** Public VAPID key + whether push is fully operational (VAPID + Redis). */
export const getPushPublicKey = catchAsync(async (_req: Request, res: Response) => {
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Push configuration fetched', {
      enabled: isPushEnabled() && isQueueAvailable(),
      publicKey: env.VAPID_PUBLIC_KEY || null,
    }),
  );
});

export const subscribePush = catchAsync(async (req: Request, res: Response) => {
  const { endpoint, keys } = req.body as {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  };
  await pushSubscriptionService.upsertSubscription(
    req.user!.id,
    { endpoint, keys },
    (req.headers['user-agent'] as string | undefined) ?? null,
  );
  // Subscribing in the browser is an explicit opt-in — mirror it in preferences.
  await prefService.updatePreferences(req.user!.id, { channels: { push: true } });
  res
    .status(StatusCodes.OK)
    .json(new ApiResponse(StatusCodes.OK, 'Push subscription saved', { endpoint }));
});

export const unsubscribePush = catchAsync(async (req: Request, res: Response) => {
  const endpoint = String(req.query.endpoint);
  await pushSubscriptionService.removeByEndpoint(req.user!.id, endpoint);
  await prefService.updatePreferences(req.user!.id, { channels: { push: false } });
  res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK, 'Push subscription removed'));
});

export const getPushStats = catchAsync(async (_req: Request, res: Response) => {
  const subscribers = await pushSubscriptionService.countSubscribers();
  res.status(StatusCodes.OK).json(
    new ApiResponse(StatusCodes.OK, 'Push stats fetched', {
      subscribers,
      enabled: isPushEnabled() && isQueueAvailable(),
    }),
  );
});

// ---------- Admin broadcast ----------

export const sendBroadcast = catchAsync(async (req: Request, res: Response) => {
  const body = req.body as notificationService.BroadcastInput;
  const result = await notificationService.broadcast(body);
  res
    .status(StatusCodes.CREATED)
    .json(new ApiResponse(StatusCodes.CREATED, 'Notification dispatched', result));
});
