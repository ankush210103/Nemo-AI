export const EXPENSE_CATEGORIES = [
  'housing',
  'groceries',
  'transport',
  'utilities',
  'shopping',
  'entertainment',
  'subscriptions',
  'healthcare',
  'dining',
  'debt',
  'other',
];

export const INCOME_SOURCES = ['salary', 'freelance', 'business', 'investments', 'rental', 'other'];

export const PAY_FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'annual'];

/** Categories that are typically flexible, used for savings suggestions. */
export const DISCRETIONARY = new Set(['shopping', 'entertainment', 'dining', 'subscriptions']);

const MONTHLY_FACTOR = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, annual: 1 / 12 };

export function toMonthly(amount, frequency = 'monthly') {
  return round2((Number(amount) || 0) * (MONTHLY_FACTOR[frequency] ?? 1));
}

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function normalizeCategory(value) {
  const v = String(value ?? '').toLowerCase().trim();
  if (EXPENSE_CATEGORIES.includes(v)) return v;
  const aliases = {
    rent: 'housing',
    mortgage: 'housing',
    food: 'groceries',
    grocery: 'groceries',
    restaurant: 'dining',
    restaurants: 'dining',
    travel: 'transport',
    transportation: 'transport',
    fuel: 'transport',
    bills: 'utilities',
    subscription: 'subscriptions',
    health: 'healthcare',
    medical: 'healthcare',
    loan: 'debt',
    emi: 'debt',
  };
  return aliases[v] ?? 'other';
}

export function monthKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthRange(date = new Date()) {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return { start, end };
}
