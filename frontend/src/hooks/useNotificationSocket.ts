import { useEffect, useRef } from 'react';
import { createNotificationSocket, type NotificationSocketEvent } from '../services/notificationSocket';
import { playNotificationSound } from '../services/notificationSound';
import type { SystemNotification } from '../types';

interface UseNotificationSocketOptions {
  onNotification: (notification: SystemNotification) => void;
  onNotificationRead?: (notificationId: string) => void;
  onNotificationCleared?: () => void;
  enabled?: boolean;
  soundEnabled?: boolean;
}

export function useNotificationSocket({
  onNotification,
  onNotificationRead,
  onNotificationCleared,
  enabled = true,
  soundEnabled = true,
}: UseNotificationSocketOptions) {
  const socketRef = useRef<ReturnType<typeof createNotificationSocket> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const handleEvent = (event: NotificationSocketEvent) => {
      switch (event.event) {
        case 'notification:new': {
          const data = event.data as { notification: SystemNotification };
          if (data.notification) {
            if (soundEnabled) playNotificationSound();
            onNotification(data.notification);
          }
          break;
        }
        case 'notification:read': {
          const data = event.data as { notificationId: string };
          if (data.notificationId && onNotificationRead) {
            onNotificationRead(data.notificationId);
          }
          break;
        }
        case 'notification:cleared': {
          if (onNotificationCleared) {
            onNotificationCleared();
          }
          break;
        }
      }
    };

    socketRef.current = createNotificationSocket(handleEvent);

    return () => {
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [enabled, soundEnabled, onNotification, onNotificationRead, onNotificationCleared]);
}
