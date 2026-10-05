// BullMQ (v6+) rejects ":" in queue names, so use hyphens as separators.
export const QUEUE_NAMES = {
  IN_APP: 'notifications-in-app',
  EMAIL: 'notifications-email',
  PUSH: 'notifications-push',
} as const;
