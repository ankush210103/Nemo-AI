import { EXPENSE_CATEGORIES, INCOME_SOURCES, normalizeCategory, round2 } from '../../utils/money.js';
import { generateJson } from '../ai/gemini.js';
import { STATEMENT_SYSTEM } from '../ai/prompts.js';

const schema = {
  type: 'object',
  properties: {
    readable: { type: 'boolean' },
    reason: { type: 'string' },
    bankName: { type: 'string' },
    currency: { type: 'string' },
    transactions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          date: { type: 'string' },
          description: { type: 'string' },
          amount: { type: 'number' },
          type: { type: 'string', enum: ['income', 'expense'] },
          category: { type: 'string', enum: [...EXPENSE_CATEGORIES, ...INCOME_SOURCES] },
        },
        required: ['date', 'description', 'amount', 'type', 'category'],
      },
    },
  },
  required: ['readable', 'transactions'],
};

export class StatementError extends Error {}

/**
 * Reads a PDF bank statement with Gemini's native document understanding and returns
 * clean, categorised transactions. Throws StatementError with a user-facing message on failure.
 */
export async function parseStatementPdf(pdfBuffer) {
  if (!pdfBuffer.subarray(0, 5).toString('latin1').startsWith('%PDF')) {
    throw new StatementError('That file doesn’t look like a PDF. Please choose a PDF bank statement.');
  }
  if (pdfBuffer.includes('/Encrypt')) {
    throw new StatementError('This statement is password-protected. Please export an unlocked copy and try again.');
  }

  const result = await generateJson({
    system: STATEMENT_SYSTEM,
    parts: [
      { text: 'Extract all transactions from this bank statement.' },
      { inlineData: { data: pdfBuffer.toString('base64'), mimeType: 'application/pdf' } },
    ],
    schema,
    temperature: 0,
  });

  if (!result.readable) {
    throw new StatementError(result.reason || 'I couldn’t find any transactions in this document.');
  }

  const transactions = (result.transactions ?? [])
    .map((t) => {
      const date = new Date(`${t.date}T12:00:00`);
      const type = t.type === 'income' ? 'income' : 'expense';
      const category =
        type === 'income' ? (INCOME_SOURCES.includes(t.category) ? t.category : 'other') : normalizeCategory(t.category);
      return { date, description: String(t.description ?? '').slice(0, 80), amount: round2(Math.abs(t.amount)), type, category };
    })
    .filter((t) => !Number.isNaN(t.date.getTime()) && t.amount > 0)
    .sort((a, b) => a.date - b.date);

  if (!transactions.length) throw new StatementError('I couldn’t find any transactions in this statement.');

  return {
    bankName: result.bankName || null,
    transactions,
    periodStart: transactions[0].date,
    periodEnd: transactions.at(-1).date,
  };
}

/** Totals, category breakdown and monthly averages for the review screen. */
export function summarizeTransactions(transactions) {
  const income = transactions.filter((t) => t.type === 'income');
  const expenses = transactions.filter((t) => t.type === 'expense');
  const sum = (rows) => round2(rows.reduce((a, t) => a + t.amount, 0));

  const first = transactions[0]?.date ? new Date(transactions[0].date) : new Date();
  const last = transactions.at(-1)?.date ? new Date(transactions.at(-1).date) : new Date();
  const days = Math.max(1, (last - first) / 86_400_000 + 1);
  const months = Math.max(1, Math.round(days / 30));

  const byCategory = {};
  for (const t of expenses) byCategory[t.category] = round2((byCategory[t.category] ?? 0) + t.amount);

  return {
    count: transactions.length,
    totalIncome: sum(income),
    totalExpenses: sum(expenses),
    net: round2(sum(income) - sum(expenses)),
    months,
    monthlyIncome: round2(sum(income) / months),
    byCategory: Object.entries(byCategory)
      .map(([category, total]) => ({ category, total, monthly: round2(total / months) }))
      .sort((a, b) => b.total - a.total),
  };
}
