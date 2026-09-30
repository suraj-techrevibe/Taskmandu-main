import { apiDelete, apiGet, apiPatch, apiPost } from './http';
import type { SystemNotification } from '../types';

export interface NotificationDoc extends Omit<SystemNotification, 'id'> {
  _id: string;
  recipientId?: string | null;
}

function mapNotification(doc: NotificationDoc): SystemNotification {
  return {
    id: doc._id,
    title: doc.title,
    message: doc.message,
    type: doc.type,
    createdAt: doc.createdAt,
    read: doc.read,
    link: doc.link ?? null,
  };
}

export async function listNotifications(limit = 50): Promise<SystemNotification[]> {
  const res = await apiGet<NotificationDoc[]>(`/notifications?limit=${limit}`);
  return res.map(mapNotification);
}

export async function markAsRead(id: string): Promise<SystemNotification> {
  const res = await apiPatch<NotificationDoc>(`/notifications/${id}/read`, {});
  return mapNotification(res);
}

export async function markAllRead(): Promise<void> {
  await apiPatch<{ modified: number }>('/notifications/read-all', {});
}

export async function deleteNotification(id: string): Promise<void> {
  await apiDelete(`/notifications/${id}`);
}

export async function clearAll(): Promise<void> {
  await apiDelete<{ deleted: number }>('/notifications/clear-all');
}

export async function createNotification(input: {
  title: string;
  message: string;
  type: SystemNotification['type'];
}): Promise<SystemNotification> {
  const res = await apiPost<NotificationDoc>('/notifications', input);
  return mapNotification(res);
}

export interface NotificationPreferences {
  channels: { inApp: boolean; email: boolean; push: boolean };
  types: Record<string, boolean>;
  soundEnabled: boolean;
  pushAvailable?: boolean;
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  return apiGet<NotificationPreferences>('/notification-preferences');
}

export async function updateNotificationPreferences(data: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
  return apiPatch<NotificationPreferences>('/notification-preferences', data);
}
