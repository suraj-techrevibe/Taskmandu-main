import { apiDelete, apiGet, apiPost } from './http';

export interface PushKeyInfo {
  enabled: boolean;
  publicKey: string | null;
}

/** True when the browser exposes everything needed for web push. */
export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/** Convert a base64url-encoded VAPID key into the Uint8Array the Push API wants. */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function getPushKeyInfo(): Promise<PushKeyInfo> {
  return apiGet<PushKeyInfo>('/notifications/push/public-key');
}

function getRegistration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.ready;
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  try {
    const registration = await getRegistration();
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export interface PushSubscribeResult {
  ok: boolean;
  reason?: 'unsupported' | 'disabled' | 'denied' | 'error';
}

/**
 * Ensure a service worker registration + push subscription exist and are stored
 * on the server. Safe to call repeatedly (idempotent).
 */
export async function subscribeToPush(): Promise<PushSubscribeResult> {
  if (!isPushSupported()) return { ok: false, reason: 'unsupported' };

  try {
    const info = await getPushKeyInfo();
    if (!info.enabled || !info.publicKey) return { ok: false, reason: 'disabled' };

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return { ok: false, reason: 'denied' };
    } else if (Notification.permission !== 'granted') {
      return { ok: false, reason: 'denied' };
    }

    const registration = await getRegistration();
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(info.publicKey),
      }));

    const json = subscription.toJSON();
    await apiPost('/notifications/push/subscribe', {
      endpoint: json.endpoint,
      keys: json.keys,
    });

    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/** Remove the browser subscription and tell the server to forget it. */
export async function unsubscribeFromPush(): Promise<void> {
  if (!isPushSupported()) return;

  try {
    const registration = await getRegistration();
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;

    const { endpoint } = subscription;
    await subscription.unsubscribe().catch(() => undefined);
    await apiDelete(`/notifications/push/subscribe?endpoint=${encodeURIComponent(endpoint)}`, {
      skipErrorToast: true,
    }).catch(() => undefined);
  } catch {
    // Best-effort cleanup.
  }
}
