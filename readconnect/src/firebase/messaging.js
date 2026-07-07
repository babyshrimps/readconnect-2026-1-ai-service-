import { hasFirebaseConfig } from './config';

let messaging;
let getTokenFn;
let onMessageFn;

if (hasFirebaseConfig) {
  const fcm = await import('firebase/messaging');
  const app = (await import('./config')).default;
  messaging = fcm.getMessaging(app);
  getTokenFn = fcm.getToken;
  onMessageFn = fcm.onMessage;
}

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

export const requestNotificationPermission = async () => {
  if (!messaging || !getTokenFn) {
    return 'demo-token';
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getTokenFn(messaging, { vapidKey: VAPID_KEY });
      return token;
    }
  } catch (err) {
    console.warn('FCM token error', err);
  }
  return null;
};

export const onForegroundMessage = (callback) => {
  if (!messaging || !onMessageFn) return () => {};
  return onMessageFn(messaging, (payload) => {
    callback(payload);
  });
};

export const simulatePush = (title, body) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.ico' });
  }
};
