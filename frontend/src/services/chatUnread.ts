export const CHAT_UNREAD_STORAGE_KEY = 'taskmandu_chat_unread_v1';

export function getStoredChatUnreadCount(userId: string): number {
  if (!userId) return 0;
  try {
    const counts = JSON.parse(localStorage.getItem(`${CHAT_UNREAD_STORAGE_KEY}:${userId}`) ?? '{}') as Record<string, number>;
    return Object.values(counts).reduce((total, count) => total + (Number.isFinite(count) ? Math.max(0, count) : 0), 0);
  } catch {
    return 0;
  }
}
