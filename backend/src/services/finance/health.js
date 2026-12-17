const clamp01 = (n) => Math.max(0, Math.min(1, n));

/**
 * A simple, explainable 0-100 score. Each part is shown to the user so it never feels like a black box.
 * Nemo's mood on the dashboard is derived from it.
 */
export function computeHealth(s) {
  const income = s.income.basis;
  if (!income) {
    return { score: null, mood: 'curious', label: 'Add your income to see your score', parts: [] };
  }

  const savingsRate = s.plannedLeft / income;
  const monthlyNeeds = s.expenses.planned || s.expenses.spent || 1;
  const cushionMonths = s.savings.current / monthlyNeeds;
  const debtRatio = s.debt.monthlyPayment / income;
  // Pace: spending share of income vs share of month elapsed. 0 = on pace or better.
  const overPace = Math.max(0, s.expenses.spent / income - s.monthProgress);

  const parts = [
    { key: 'savings', label: 'Room to save', score: Math.round(clamp01(savingsRate / 0.2) * 35), max: 35 },
    { key: 'pace', label: 'Spending pace', score: Math.round(clamp01(1 - overPace * 2) * 25), max: 25 },
    { key: 'cushion', label: 'Safety cushion', score: Math.round(clamp01(cushionMonths / 3) * 25), max: 25 },
    { key: 'debt', label: 'Debt load', score: Math.round(clamp01(1 - Math.max(0, debtRatio - 0.1) / 0.3) * 15), max: 15 },
  ];
  const score = parts.reduce((sum, p) => sum + p.score, 0);

  let mood = 'happy';
  let label = 'Looking steady';
  if (score >= 80) {
    mood = 'proud';
    label = 'You’re in great shape';
  } else if (score < 45) {
    mood = 'worried';
    label = 'Let’s tighten things up';
  } else if (score < 65) {
    mood = 'thinking';
    label = 'A few things to tune';
  }
  return { score, mood, label, parts };
}
