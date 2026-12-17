import { Profile } from '../../models/Profile.js';
import { Transaction } from '../../models/Transaction.js';
import { monthKey, monthRange } from '../../utils/money.js';
import { notify } from './notify.js';

const THRESHOLDS = [1, 0.8];

/**
 * Checks this month's spending against the overall and per-category budgets and raises
 * an alert the first time each 80% / 100% threshold is crossed. Returns the alerts created.
 */
export async function checkSpendingAlerts(userId) {
  const profile = await Profile.findOne({ user: userId });
  if (!profile) return [];
  const limits = Object.fromEntries(profile.budget?.categoryLimits ?? []);
  const monthly = profile.budget?.monthlyLimit ?? 0;
  if (!monthly && !Object.keys(limits).length) return [];

  const { start, end } = monthRange();
  const rows = await Transaction.aggregate([
    { $match: { user: profile.user, type: 'expense', date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
  ]);
  const spent = Object.fromEntries(rows.map((r) => [r._id, r.total]));
  const totalSpent = rows.reduce((a, r) => a + r.total, 0);
  const month = monthKey();
  const created = [];

  const check = async (key, label, used, limit) => {
    if (!limit) return;
    const ratio = used / limit;
    const hit = THRESHOLDS.find((t) => ratio >= t);
    if (!hit) return;
    const over = hit === 1;
    const n = await notify(userId, {
      kind: 'spending_alert',
      title: over ? `${label} budget reached` : `${label} is at ${Math.round(ratio * 100)}%`,
      body: over
        ? `You’ve used your full ${label.toLowerCase()} budget for this month. Want Nemo to help rebalance?`
        : `Heads up — you’ve used ${Math.round(ratio * 100)}% of your ${label.toLowerCase()} budget.`,
      route: '/plan',
      dedupeKey: `${month}:${key}:${hit}`,
    });
    if (n) created.push(n.toJSON());
  };

  await check('total', 'Monthly', totalSpent, monthly);
  for (const [category, limit] of Object.entries(limits)) {
    await check(category, category.charAt(0).toUpperCase() + category.slice(1), spent[category] ?? 0, limit);
  }
  return created;
}
