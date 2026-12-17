import { round2 } from '../../utils/money.js';

/**
 * "Can I afford it?" — a deterministic check of a one-off purchase against this month's numbers.
 * Returns a verdict plus the concrete trade-off (e.g. how much it delays the first goal).
 */
export function checkAffordability(snapshot, amount) {
  const price = round2(amount);
  const { safeToSpend, plannedLeft, daysLeft } = snapshot;
  const after = round2(safeToSpend - price);

  let verdict = 'no';
  if (price <= safeToSpend * 0.5) verdict = 'yes';
  else if (price <= safeToSpend) verdict = 'careful';

  const goal = snapshot.goals.find((g) => !g.completedAt);
  let goalImpact = null;
  if (goal && plannedLeft > 0) {
    const days = Math.round((price / plannedLeft) * 30);
    goalImpact = { goalName: goal.name, delayDays: days };
  }

  return {
    price,
    verdict,
    safeToSpend,
    afterPurchase: after,
    dailyAllowanceAfter: round2(Math.max(0, after) / Math.max(1, daysLeft)),
    goalImpact,
  };
}
