import type { FilterQuery } from 'mongoose';
import { Notification, type SystemNotification } from './notification.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';
import { dispatchNotification } from '../../services/notification-dispatch.service';
import {
  getAllActiveUsers,
  resolveUsersByEmployeeIds,
} from '../../services/recipient-resolver.service';

export interface ListNotificationsOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  type?: string;
  read?: boolean;
  recipientId?: string | null;
}

function buildFilter(options: ListNotificationsOptions): FilterQuery<SystemNotification> {
  const filter: FilterQuery<SystemNotification> = {};

  if (options.type) {
    filter.type = options.type;
  }
  if (options.read !== undefined) {
    filter.read = options.read;
  }
  // Broadcast notifications (recipientId null) are visible to everyone,
  // plus notifications addressed to this user specifically.
  if (options.recipientId !== undefined) {
    filter.$or = [{ recipientId: null }, { recipientId: options.recipientId }];
  }

  return filter;
}

export async function listNotifications(
  options: ListNotificationsOptions,
): Promise<PaginatedResult<Lean<SystemNotification>>> {
  const filter = buildFilter(options);

  const [items, totalItems] = await Promise.all([
    Notification.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getNotificationById(id: string): Promise<Lean<SystemNotification>> {
  const notification = await Notification.findById(id).lean();
  if (!notification) {
    throw ApiError.notFound('Notification not found');
  }
  return notification;
}

export async function createNotification(data: {
  title: string;
  message: string;
  type: string;
  recipientId?: string | null;
  link?: string | null;
}): Promise<Lean<SystemNotification>> {
  const notification = await Notification.create(data);
  return notification.toObject();
}

export async function markAsRead(id: string, recipientId?: string): Promise<Lean<SystemNotification>> {
  const filter: FilterQuery<SystemNotification> = { _id: id };
  if (recipientId !== undefined) filter.$or = [{ recipientId: null }, { recipientId }];
  const notification = await Notification.findByIdAndUpdate(
    filter,
    { read: true, readAt: new Date() },
    { new: true },
  ).lean();

  if (!notification) {
    throw ApiError.notFound('Notification not found');
  }
  return notification;
}

export async function markAllAsRead(recipientId?: string | null): Promise<{ modified: number }> {
  const filter: FilterQuery<SystemNotification> = { read: false };
  if (recipientId !== undefined) {
    filter.$or = [{ recipientId: null }, { recipientId }];
  }

  const result = await Notification.updateMany(filter, { read: true, readAt: new Date() });
  return { modified: result.modifiedCount };
}

export async function deleteNotification(id: string, recipientId?: string): Promise<void> {
  const filter: FilterQuery<SystemNotification> = { _id: id };
  if (recipientId !== undefined) filter.$or = [{ recipientId: null }, { recipientId }];
  const result = await Notification.findOneAndDelete(filter);
  if (!result) {
    throw ApiError.notFound('Notification not found');
  }
}

export async function clearAll(recipientId?: string | null): Promise<{ deleted: number }> {
  const filter: FilterQuery<SystemNotification> = {};
  if (recipientId !== undefined) {
    filter.$or = [{ recipientId: null }, { recipientId }];
  }

  const result = await Notification.deleteMany(filter);
  return { deleted: result.deletedCount };
}

export function buildListOptions(
  query: Record<string, unknown>,
  recipientId?: string | null,
): ListNotificationsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    type: query.type as string | undefined,
    read: query.read === 'true' ? true : query.read === 'false' ? false : undefined,
    recipientId,
  };
}

export interface BroadcastInput {
  title: string;
  message: string;
  type: string;
  audience: 'all' | 'selected';
  userIds?: string[];
  channels?: { inApp?: boolean; email?: boolean };
  link?: string | null;
}

export interface BroadcastResult {
  recipients: number;
  delivered: number;
  skipped: number;
  channels: { inApp: boolean; email: boolean };
}

/**
 * Fan a notification out to an audience (everyone, or a selected set of users).
 * In-app is the base channel and email is opt-in. Each recipient's own
 * preferences still gate delivery.
 */
export async function broadcast(input: BroadcastInput): Promise<BroadcastResult> {
  const recipients =
    input.audience === 'all'
      ? await getAllActiveUsers()
      : await resolveUsersByEmployeeIds(input.userIds ?? []);

  const channels = {
    inApp: input.channels?.inApp !== false,
    email: input.channels?.email === true,
  };

  let delivered = 0;
  let skipped = 0;

  for (const recipient of recipients) {
    const doc = await dispatchNotification({
      title: input.title,
      message: input.message,
      type: input.type,
      recipientId: recipient.userId,
      link: input.link ?? null,
      channels,
      sendEmail: channels.email,
      emailData: { email: recipient.email, name: recipient.name },
    });
    if (doc) delivered += 1;
    else skipped += 1;
  }

  return { recipients: recipients.length, delivered, skipped, channels };
}
