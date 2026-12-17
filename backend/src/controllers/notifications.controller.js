import { Notification } from '../models/Notification.js';
import { runDailyJobs } from '../services/notifications/scheduler.js';
import { notify } from '../services/notifications/notify.js';

export async function list(req, res) {
  const notifications = await Notification.find({ user: req.userId }).sort({ createdAt: -1 }).limit(50);
  const unread = await Notification.countDocuments({ user: req.userId, read: false });
  res.json({ notifications, unread });
}

export async function markRead(req, res) {
  const filter = { user: req.userId, ...(req.params.id ? { _id: req.params.id } : {}) };
  await Notification.updateMany(filter, { read: true });
  res.json({ ok: true });
}

/** Sends a test notification so users can confirm push works on their device. */
export async function test(req, res) {
  const n = await notify(req.userId, {
    kind: 'budget_reminder',
    title: 'Hi from Nemo 👋',
    body: 'Notifications are working. I’ll nudge you only when it matters.',
    route: '/',
  });
  res.json({ notification: n });
}

/** Manually trigger the daily reminder job (handy for demos and testing). */
export async function runJobs(_req, res) {
  await runDailyJobs();
  res.json({ ok: true });
}
