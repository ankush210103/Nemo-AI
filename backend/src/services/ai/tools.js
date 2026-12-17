import { Goal } from '../../models/Goal.js';
import { Transaction } from '../../models/Transaction.js';
import { User } from '../../models/User.js';
import { EXPENSE_CATEGORIES, INCOME_SOURCES, PAY_FREQUENCIES, normalizeCategory, round2 } from '../../utils/money.js';
import { checkAffordability } from '../finance/afford.js';
import * as records from '../finance/records.js';
import { buildSnapshot } from '../finance/snapshot.js';
import { MOODS } from './prompts.js';

/** Function declarations Nemo can call. Kept small and explicit so the model uses them reliably. */
export const toolDeclarations = [
  {
    name: 'reply_to_user',
    description: 'Send the final answer to the user. Call exactly once, as the last step of every turn.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'The reply shown to the user.' },
        mood: { type: 'string', enum: MOODS },
        suggestions: { type: 'array', items: { type: 'string' }, maxItems: 3 },
      },
      required: ['message', 'mood'],
    },
  },
  {
    name: 'add_transaction',
    description: 'Record an expense or income the user explicitly asked to add.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['expense', 'income'] },
        amount: { type: 'number' },
        category: {
          type: 'string',
          enum: [...EXPENSE_CATEGORIES, ...INCOME_SOURCES],
          description: 'Expense category, or income source for income.',
        },
        description: { type: 'string' },
        date: { type: 'string', description: 'YYYY-MM-DD. Defaults to today.' },
      },
      required: ['type', 'amount', 'category'],
    },
  },
  {
    name: 'update_income',
    description: 'Update the user’s main income (e.g. after a raise).',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        amount: { type: 'number' },
        frequency: { type: 'string', enum: PAY_FREQUENCIES },
        source: { type: 'string', enum: INCOME_SOURCES },
      },
      required: ['amount', 'frequency'],
    },
  },
  {
    name: 'set_planned_expense',
    description: 'Set the planned monthly amount the user expects to spend in a category (their profile estimate).',
    parametersJsonSchema: {
      type: 'object',
      properties: { category: { type: 'string', enum: EXPENSE_CATEGORIES }, amount: { type: 'number' } },
      required: ['category', 'amount'],
    },
  },
  {
    name: 'set_budget',
    description: 'Set a monthly spending limit, overall (category "total") or for one category. Amount 0 removes it.',
    parametersJsonSchema: {
      type: 'object',
      properties: { category: { type: 'string', enum: ['total', ...EXPENSE_CATEGORIES] }, amount: { type: 'number' } },
      required: ['category', 'amount'],
    },
  },
  {
    name: 'create_goal',
    description: 'Create a savings goal.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        targetAmount: { type: 'number' },
        deadline: { type: 'string', description: 'YYYY-MM-DD, optional.' },
        emoji: { type: 'string', description: 'One emoji that represents the goal.' },
      },
      required: ['name', 'targetAmount'],
    },
  },
  {
    name: 'contribute_to_goal',
    description: 'Add money the user has set aside to one of their goals (negative to withdraw).',
    parametersJsonSchema: {
      type: 'object',
      properties: { goalName: { type: 'string' }, amount: { type: 'number' } },
      required: ['goalName', 'amount'],
    },
  },
  {
    name: 'update_savings',
    description: 'Update the user’s total current savings balance.',
    parametersJsonSchema: {
      type: 'object',
      properties: { amount: { type: 'number' } },
      required: ['amount'],
    },
  },
  {
    name: 'find_transactions',
    description: 'Look up recorded transactions for a date range and optional category, e.g. for "last month" questions.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'YYYY-MM-DD inclusive' },
        to: { type: 'string', description: 'YYYY-MM-DD inclusive' },
        category: { type: 'string' },
        type: { type: 'string', enum: ['expense', 'income'] },
      },
      required: ['from', 'to'],
    },
  },
  {
    name: 'check_affordability',
    description: 'Check whether a one-off purchase fits this month and how it affects goals.',
    parametersJsonSchema: {
      type: 'object',
      properties: { amount: { type: 'number' }, item: { type: 'string' } },
      required: ['amount'],
    },
  },
  {
    name: 'remember_fact',
    description: 'Remember a durable fact or preference about the user for future conversations (no numbers).',
    parametersJsonSchema: {
      type: 'object',
      properties: { fact: { type: 'string' } },
      required: ['fact'],
    },
  },
];

const parseDate = (s) => (s ? new Date(`${s}T12:00:00`) : new Date());

/**
 * Executes a tool call. Returns { result, action } where `result` goes back to the model and
 * `action` (optional) is shown to the user as a chip under Nemo's reply.
 */
export async function executeTool(userId, name, args) {
  switch (name) {
    case 'add_transaction': {
      const isIncome = args.type === 'income';
      const category = isIncome
        ? INCOME_SOURCES.includes(args.category) ? args.category : 'other'
        : normalizeCategory(args.category);
      const amount = round2(Math.abs(args.amount));
      const { transaction, alerts } = await records.createTransaction(
        userId,
        { type: args.type, amount, category, description: args.description ?? '', date: parseDate(args.date) },
        'nemo',
      );
      return {
        result: { ok: true, id: String(transaction._id), alertsTriggered: alerts.map((a) => a.title) },
        action: { type: 'transaction', summary: `${isIncome ? 'Added income' : 'Logged expense'}: ${amount} · ${category}` },
      };
    }
    case 'update_income': {
      await records.setPrimaryIncome(userId, args);
      return { result: { ok: true }, action: { type: 'income', summary: `Income updated to ${args.amount} (${args.frequency})` } };
    }
    case 'set_planned_expense': {
      const profile = await records.getOrCreateProfile(userId);
      profile.plannedExpenses[args.category] = round2(args.amount);
      await profile.save();
      return { result: { ok: true }, action: { type: 'plan', summary: `Planned ${args.category}: ${args.amount}/month` } };
    }
    case 'set_budget': {
      await records.setBudget(userId, { category: args.category, amount: round2(args.amount) });
      const label = args.category === 'total' ? 'Monthly budget' : `${args.category} budget`;
      return { result: { ok: true }, action: { type: 'budget', summary: `${label} set to ${args.amount}` } };
    }
    case 'create_goal': {
      const goal = await records.createGoal(userId, {
        name: args.name,
        targetAmount: round2(args.targetAmount),
        deadline: args.deadline ? parseDate(args.deadline) : null,
        emoji: args.emoji || '🎯',
      });
      return { result: { ok: true, id: String(goal._id) }, action: { type: 'goal', summary: `New goal: ${goal.emoji} ${goal.name}` } };
    }
    case 'contribute_to_goal': {
      const goals = await Goal.find({ user: userId });
      const needle = args.goalName.toLowerCase();
      const goal = goals.find((g) => g.name.toLowerCase() === needle) ?? goals.find((g) => g.name.toLowerCase().includes(needle));
      if (!goal) return { result: { ok: false, error: 'No goal with that name', goals: goals.map((g) => g.name) } };
      const { goal: updated, justCompleted } = await records.contributeToGoal(userId, goal._id, round2(args.amount));
      return {
        result: { ok: true, saved: updated.savedAmount, target: updated.targetAmount, justCompleted },
        action: { type: justCompleted ? 'goal_reached' : 'goal', summary: `${args.amount} → ${goal.emoji} ${goal.name}` },
      };
    }
    case 'update_savings': {
      const profile = await records.getOrCreateProfile(userId);
      profile.currentSavings = round2(args.amount);
      await profile.save();
      return { result: { ok: true }, action: { type: 'savings', summary: `Savings balance set to ${args.amount}` } };
    }
    case 'find_transactions': {
      const filter = { user: userId, date: { $gte: parseDate(args.from), $lte: new Date(`${args.to}T23:59:59`) } };
      if (args.category) {
        filter.category = INCOME_SOURCES.includes(args.category) ? args.category : normalizeCategory(args.category);
      }
      if (args.type) filter.type = args.type;
      const rows = await Transaction.find(filter).sort({ date: -1 }).limit(60).lean();
      const total = round2(rows.reduce((a, t) => a + (t.type === 'expense' ? t.amount : 0), 0));
      const income = round2(rows.reduce((a, t) => a + (t.type === 'income' ? t.amount : 0), 0));
      return {
        result: {
          count: rows.length,
          totalExpenses: total,
          totalIncome: income,
          transactions: rows.map((t) => ({
            date: t.date.toISOString().slice(0, 10),
            type: t.type,
            amount: t.amount,
            category: t.category,
            description: t.description,
          })),
        },
      };
    }
    case 'check_affordability': {
      const snapshot = await buildSnapshot(userId);
      return { result: checkAffordability(snapshot, args.amount) };
    }
    case 'remember_fact': {
      const fact = String(args.fact).slice(0, 160);
      await User.updateOne({ _id: userId }, { $push: { memory: { $each: [fact], $slice: -20 } } });
      return { result: { ok: true }, action: { type: 'memory', summary: 'Nemo will remember that' } };
    }
    default:
      return { result: { ok: false, error: `Unknown tool ${name}` } };
  }
}
