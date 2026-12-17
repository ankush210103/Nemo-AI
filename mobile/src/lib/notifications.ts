import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { api } from './api';
import type { AppNotification, NotificationPrefs } from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let hasRemotePush = false;
/** expo-notifications is native-only; every helper below is a no-op in the browser. */
const supported = Platform.OS !== 'web';

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Nemo reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#14B8A6',
    });
  }
}

/** Asks for permission (once) and returns whether notifications are allowed. */
export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

/**
 * Registers this device for remote push (works in development/production builds that have an
 * EAS projectId). In Expo Go on Android this is unavailable, so we fall back to local notifications.
 */
export async function registerForPush() {
  if (!supported) return null;
  try {
    if (!Device.isDevice || !(await ensurePermission())) return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return null;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api.updateMe({ pushToken: token });
    hasRemotePush = true;
    return token;
  } catch {
    return null;
  }
}

/**
 * Schedules on-device reminders that fire even when the app is closed and the server is asleep.
 * Rescheduled whenever preferences change.
 */
export async function scheduleReminders(prefs: NotificationPrefs) {
  if (!(await ensurePermission())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const channelId = 'default';

  if (prefs.budgetReminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Budget check-in 💰', body: 'A quick look at this week’s spending keeps the month on track.', data: { route: '/plan' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 6, hour: 18, minute: 0, channelId },
    });
  }
  if (prefs.goalReminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Your goals miss you 🎯', body: 'Even a small top-up this weekend moves the bar. Nemo is cheering!', data: { route: '/plan' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 10, minute: 0, channelId },
    });
  }
  if (prefs.monthlySummary) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Your month in review 🧾', body: 'Nemo has your monthly summary ready.', data: { route: '/' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: 1, hour: 9, minute: 0, channelId },
    });
  }
}

/** Shows server-raised alerts (e.g. budget thresholds) right away when remote push isn't available. */
export async function presentAlerts(alerts: AppNotification[] | undefined) {
  if (!supported || !alerts?.length || hasRemotePush) return;
  for (const a of alerts) {
    await Notifications.scheduleNotificationAsync({
      content: { title: a.title, body: a.body, data: { route: a.route } },
      trigger: null,
    });
  }
}

export async function sendTestLocal() {
  if (!(await ensurePermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Hi from Nemo 👋', body: 'Reminders are on. I’ll only nudge you when it matters.', data: { route: '/' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: 'default' },
  });
  return true;
}

const ROUTE_ALIASES: Record<string, string> = { '/budget': '/plan', '/goals': '/plan' };

/** Opens the screen a notification points to, both on cold start and while running. */
export function useNotificationRouting(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !supported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const route = response?.notification.request.content.data?.route;
      if (typeof route === 'string') {
        router.push((ROUTE_ALIASES[route] ?? route) as never);
        Notifications.clearLastNotificationResponseAsync().catch(() => {});
      }
    };
    Notifications.getLastNotificationResponseAsync().then(open);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [enabled]);
}

export { ROUTE_ALIASES };
