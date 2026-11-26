import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { apiFetch } from './api';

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

export async function registerPushNotifications(): Promise<{ ok: boolean; mode: string; message: string }> {
  // 1. Native Android / iOS via Capacitor PushNotifications (FCM)
  if (Capacitor.isNativePlatform()) {
    try {
      let permStatus = await PushNotifications.checkPermissions();
      if (permStatus.receive === 'prompt') {
        permStatus = await PushNotifications.requestPermissions();
      }
      if (permStatus.receive !== 'granted') {
        return { ok: false, mode: 'native', message: 'Notification permission denied on device.' };
      }

      return await new Promise((resolve) => {
        PushNotifications.addListener('registration', async (token) => {
          try {
            await apiFetch('/api/notifications/subscribe', {
              method: 'POST',
              body: JSON.stringify({
                platform: 'fcm',
                token: token.value,
                deviceName: `Android (${Capacitor.getPlatform()})`,
              }),
            });
            resolve({ ok: true, mode: 'fcm', message: 'Mobile push notifications enabled (FCM)!' });
          } catch (err) {
            resolve({ ok: false, mode: 'fcm', message: (err as Error).message });
          }
        });

        PushNotifications.addListener('registrationError', (err) => {
          resolve({ ok: false, mode: 'fcm', message: `FCM registration failed: ${err.error}` });
        });

        PushNotifications.register();
      });
    } catch (err) {
      return { ok: false, mode: 'native', message: (err as Error).message };
    }
  }

  // 2. Web Push via Service Worker + VAPID
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return { ok: false, mode: 'web', message: 'Push notifications are not supported in this browser.' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, mode: 'web', message: 'Browser notification permission was denied.' };
  }

  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  const { publicKey } = await apiFetch<{ publicKey: string }>('/api/notifications/vapid-public-key');
  const subscription = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
  });

  await apiFetch('/api/notifications/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      platform: 'web',
      subscription: subscription.toJSON(),
      deviceName: navigator.userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Browser',
    }),
  });

  return { ok: true, mode: 'web', message: 'Browser push notifications enabled!' };
}
