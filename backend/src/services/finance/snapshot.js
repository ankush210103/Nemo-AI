import { Goal } from '../../models/Goal.js';
import { Profile } from '../../models/Profile.js';
import { Transaction } from '../../models/Transaction.js';
import { EXPENSE_CATEGORIES, monthKey, monthRange, round2, toMonthly } from '../../utils/money.js';
import { buildInsights } from './insights.js';
import { computeHealth } from './health.js';

/**
 * Builds the single source of truth for a user's finances this month.
 * Every figure is labelled by where it comes from:
 *   - "planned": what the user told us in onboarding / settings (an estimate)
 *   - "tracked": the sum of real transactions recorded this month (actual)
 * The dashboard and Nemo both read this object, so they never disagree.
 */
export async function buildSnapshot(userId, now = new Date()) {
  const profile = await Profile.findOne({ user: userId });
  const { start, end } = monthRange(now);

  const [monthTx, recent, goals] = await Promise.all([
    Transaction.find({ user: userId, date: { $gte: start, $lt: end } }).lean(),
    Transaction.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(8),
    Goal.find({ user: userId }).sort({ createdAt: 1 }),
  ]);

  const p = profile ?? new Profile({ user: userId });
  const plannedIncome = round2(p.incomes.reduce((sum, i) => sum + toMonthly(i.amount, i.frequency), 0));

  const spentByCategory = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, 0]));
  let trackedIncome = 0;
  let spent = 0;
  for (const tx of monthTx) {
    if (tx.type === 'income') trackedIncome += tx.amount;
    else {
      spent += tx.amount;
      spentByCategory[tx.category] = (spentByCategory[tx.category] ?? 0) + tx.amount;
    }
  }

  const planned = p.plannedExpenses?.toObject?.() ?? p.plannedExpenses ?? {};
  const categoryLimits = Object.fromEntries(p.budget?.categoryLimits ?? []);

  const byCategory = EXPENSE_CATEGORIES.map((category) => ({
    category,
    planned: round2(planned[category] ?? 0),
    spent: round2(spentByCategory[category] ?? 0),
    limit: categoryLimits[category] ? round2(categoryLimits[category]) : null,
  }))
    .filter((c) => c.planned || c.spent || c.limit)
    .sort((a, b) => Math.max(b.spent, b.planned) - Math.max(a.spent, a.planned));

  const plannedCategoryTotal = byCategory.reduce((s, c) => s + c.planned, 0);
  const plannedExpenses = round2(plannedCategoryTotal + p.monthlyDebtPayment + p.otherCommitments);

  // Income basis: what the user said they earn, unless they've already recorded more this month.
  const incomeBasis = Math.max(plannedIncome, trackedIncome);
  const left = round2(incomeBasis - spent);
  const plannedLeft = round2(plannedIncome - plannedExpenses);
  const remainingPlanned = round2(Math.max(0, plannedExpenses - spent));
  const safeToSpend = round2(Math.max(0, incomeBasis - spent - remainingPlanned));

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysLeft = daysInMonth - dayOfMonth + 1;

  const budgetLimit = round2(p.budget?.monthlyLimit ?? 0);
  const goalsJson = goals.map((g) => g.toJSON());

  const snapshot = {
    currency: p.currency,
    month: monthKey(now),
    monthProgress: round2(dayOfMonth / daysInMonth),
    daysLeft,
    hasPlan: plannedIncome > 0,
    hasTransactions: monthTx.length > 0,
    income: { planned: plannedIncome, tracked: round2(trackedIncome), basis: round2(incomeBasis) },
    expenses: { planned: plannedExpenses, spent: round2(spent) },
    left,
    plannedLeft,
    safeToSpend,
    dailyAllowance: round2(safeToSpend / Math.max(1, daysLeft)),
    budget: {
      monthlyLimit: budgetLimit,
      spent: round2(spent),
      remaining: budgetLimit ? round2(budgetLimit - spent) : null,
      categoryLimits,
    },
    byCategory,
    savings: { current: round2(p.currentSavings) },
    debt: { total: round2(p.totalDebt), monthlyPayment: round2(p.monthlyDebtPayment) },
    goals: goalsJson,
    recentTransactions: recent.map((t) => t.toJSON()),
    profile: {
      focusAreas: p.focusAreas,
      challenges: p.challenges,
      employmentStatus: p.employmentStatus,
      occupation: p.occupation,
      ageRange: p.ageRange,
      incomes: p.incomes.map((i) => ({
        label: i.label,
        source: i.source,
        amount: i.amount,
        frequency: i.frequency,
        monthly: toMonthly(i.amount, i.frequency),
      })),
      otherCommitments: round2(p.otherCommitments),
    },
  };

  snapshot.health = computeHealth(snapshot);
  snapshot.insights = buildInsights(snapshot, monthTx);
  return snapshot;
}
