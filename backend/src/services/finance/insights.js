import { DISCRETIONARY, round2 } from '../../utils/money.js';

const label = (c) => c.charAt(0).toUpperCase() + c.slice(1);

/**
 * Deterministic insights computed from the user's own numbers. They are facts, not guesses,
 * so they are safe to show on the dashboard and to hand to the AI as grounding.
 */
export function buildInsights(s, monthTx) {
  const insights = [];
  const income = s.income.basis;

  if (!s.hasPlan && !s.hasTransactions) {
    return [
      {
        id: 'setup',
        tone: 'info',
        title: 'Tell me about your month',
        body: 'Add your income and a few expenses and I’ll start spotting patterns for you.',
        action: { label: 'Finish setup', route: '/onboarding' },
      },
    ];
  }

  if (income && s.expenses.spent > income) {
    insights.push({
      id: 'overspend',
      tone: 'warning',
      title: 'Spending is ahead of income',
      body: `You’ve spent ${fmt(s, s.expenses.spent)} this month against ${fmt(s, income)} coming in.`,
      action: { label: 'See where it went', route: '/money' },
    });
  }

  const overBudget = s.byCategory.filter((c) => c.limit && c.spent > c.limit);
  for (const c of overBudget.slice(0, 2)) {
    insights.push({
      id: `over-${c.category}`,
      tone: 'warning',
      title: `${label(c.category)} is over budget`,
      body: `${fmt(s, c.spent)} spent of a ${fmt(s, c.limit)} limit — ${fmt(s, c.spent - c.limit)} over.`,
      action: { label: 'Adjust budget', route: '/plan' },
    });
  }

  const nearLimit = s.byCategory.filter((c) => c.limit && c.spent <= c.limit && c.spent / c.limit >= 0.8);
  for (const c of nearLimit.slice(0, 1)) {
    insights.push({
      id: `near-${c.category}`,
      tone: 'warning',
      title: `${label(c.category)} is close to its limit`,
      body: `${Math.round((c.spent / c.limit) * 100)}% used with ${s.daysLeft} days left in the month.`,
      action: { label: 'View budget', route: '/plan' },
    });
  }

  const top = [...s.byCategory].sort((a, b) => Math.max(b.spent, b.planned) - Math.max(a.spent, a.planned))[0];
  if (top) {
    const amount = Math.max(top.spent, top.planned);
    const share = income ? Math.round((amount / income) * 100) : null;
    insights.push({
      id: 'largest',
      tone: 'info',
      title: `${label(top.category)} is your biggest expense`,
      body: share ? `${fmt(s, amount)} a month — about ${share}% of your income.` : `${fmt(s, amount)} a month.`,
    });
  }

  const subs = monthTx.filter((t) => t.type === 'expense' && t.category === 'subscriptions');
  const plannedSubs = s.byCategory.find((c) => c.category === 'subscriptions')?.planned ?? 0;
  if (subs.length >= 2 || plannedSubs > 0) {
    const total = subs.length ? subs.reduce((a, t) => a + t.amount, 0) : plannedSubs;
    insights.push({
      id: 'subscriptions',
      tone: 'info',
      title: subs.length >= 2 ? `${subs.length} subscriptions this month` : 'Subscriptions add up',
      body: `${fmt(s, total)} a month — ${fmt(s, total * 12)} a year. Worth a quick review?`,
      action: { label: 'Ask Nemo', route: '/nemo?prompt=How%20much%20am%20I%20spending%20on%20subscriptions%3F' },
    });
  }

  const discretionary = s.byCategory
    .filter((c) => DISCRETIONARY.has(c.category))
    .reduce((a, c) => a + Math.max(c.planned, c.spent), 0);
  if (discretionary > 0 && income) {
    const potential = round2(discretionary * 0.15);
    insights.push({
      id: 'trim',
      tone: 'positive',
      title: `Free up ~${fmt(s, potential)} a month`,
      body: `Trimming shopping, dining and fun by 15% would move you closer to your goals.`,
      action: { label: 'Plan it with Nemo', route: '/nemo?prompt=How%20can%20I%20reduce%20my%20monthly%20expenses%3F' },
    });
  }

  if (s.left > 0 && s.goals.some((g) => !g.completedAt)) {
    const goal = s.goals.find((g) => !g.completedAt);
    insights.push({
      id: 'leftover',
      tone: 'positive',
      title: `${fmt(s, s.left)} left this month`,
      body: `Moving even part of it to “${goal.name}” keeps the momentum going.`,
      action: { label: 'Add to goal', route: '/plan' },
    });
  }

  return insights.slice(0, 6);
}

function fmt(s, n) {
  const symbol = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }[s.currency] ?? '';
  const locale = s.currency === 'INR' ? 'en-IN' : 'en-US';
  return `${symbol}${Math.round(n).toLocaleString(locale)}`;
}
