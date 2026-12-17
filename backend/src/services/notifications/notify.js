import { Notification } from '../../models/Notification.js';
import { User } from '../../models/User.js';

const PREF_FOR_KIND = {
  spending_alert: 'spendingAlerts',
  budget_reminder: 'budgetReminders',
  goal_reminder: 'goalReminders',
  goal_reached: 'goalReminders',
  monthly_summary: 'monthlySummary',
};

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Stores an in-app notification and, when the user has a push token, sends it through Expo Push.
 * Respects notification preferences and de-duplicates by `dedupeKey`.
 * Returns the created notification, or null if skipped.
 */
export async function notify(userId, { kind, title, body, route = '/', dedupeKey = null }) {
  const user = await User.findById(userId).select('pushToken notificationPrefs');
  if (!user) return null;
  const pref = PREF_FOR_KIND[kind];
  if (pref && user.notificationPrefs?.[pref] === false) return null;

  let doc;
  try {
    doc = await Notification.create({ user: userId, kind, title, body, route, dedupeKey });
  } catch (err) {
    if (err?.code === 11000) return null; // already sent this one
    throw err;
  }

  if (user.pushToken) {
    sendPush(user.pushToken, { title, body, data: { route, notificationId: String(doc._id) } }).catch((err) =>
      console.warn('[push] failed:', err.message),
    );
  }
  return doc;
}

async function sendPush(to, { title, body, data }) {
  const res = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ to, title, body, data, sound: 'default', channelId: 'default' }),
  });
  if (!res.ok) throw new Error(`Expo push responded ${res.status}`);
}
