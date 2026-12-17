import cron from 'node-cron';
import { Goal } from '../../models/Goal.js';
import { User } from '../../models/User.js';
import { monthKey } from '../../utils/money.js';
import { buildSnapshot } from '../finance/snapshot.js';
import { notify } from './notify.js';

/**
 * Server-side reminders delivered by push. (The app also schedules local reminders on the device,
 * so reminders still arrive if this server is asleep on a free hosting tier.)
 */
export function startScheduler() {
  // Every day at 09:00 server time.
  cron.schedule('0 9 * * *', () => runDailyJobs().catch((e) => console.error('[scheduler]', e)));
  console.log('[scheduler] daily reminder job scheduled');
}

export async function runDailyJobs(now = new Date()) {
  const users = await User.find({ onboardingCompleted: true }).select('_id name');
  for (const user of users) {
    if (now.getDate() === 1) await sendMonthlySummary(user, now);
    if (now.getDate() === 25) await sendBudgetReminder(user, now);
    if (now.getDay() === 0) await sendGoalReminder(user, now);
  }
}

async function sendMonthlySummary(user, now) {
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const s = await buildSnapshot(user._id, last);
  await notify(user._id, {
    kind: 'monthly_summary',
    title: 'Your month in review 🧾',
    body: `Last month you spent ${Math.round(s.expenses.spent)} of ${Math.round(s.income.basis)}. Tap to see what Nemo noticed.`,
    route: '/',
    dedupeKey: `summary:${monthKey(last)}`,
  });
}

async function sendBudgetReminder(user, now) {
  const s = await buildSnapshot(user._id, now);
  await notify(user._id, {
    kind: 'budget_reminder',
    title: `${s.daysLeft} days left this month`,
    body: `You have about ${Math.round(s.safeToSpend)} safe to spend — roughly ${Math.round(s.dailyAllowance)} a day.`,
    route: '/plan',
    dedupeKey: `budget:${monthKey(now)}`,
  });
}

async function sendGoalReminder(user, now) {
  const goal = await Goal.findOne({ user: user._id, completedAt: null }).sort({ createdAt: 1 });
  if (!goal) return;
  const pct = Math.round((goal.savedAmount / goal.targetAmount) * 100);
  await notify(user._id, {
    kind: 'goal_reminder',
    title: `${goal.emoji} ${goal.name} is ${pct}% there`,
    body: 'A small top-up this week keeps it moving. Nemo is cheering for you!',
    route: '/plan',
    dedupeKey: `goal:${goal._id}:${now.toISOString().slice(0, 10)}`,
  });
}
