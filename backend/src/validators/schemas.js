import { z } from 'zod';
import { EXPENSE_CATEGORIES, INCOME_SOURCES, PAY_FREQUENCIES } from '../utils/money.js';

const money = z.coerce.number().min(0, 'must be 0 or more').max(1e12);
const positive = z.coerce.number().positive('must be more than 0').max(1e12);
const dateish = z.coerce.date();

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(60),
  email: z.email('is not a valid email').transform((e) => e.toLowerCase()),
  password: z.string().min(8, 'must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.email('is not a valid email').transform((e) => e.toLowerCase()),
  password: z.string().min(1, 'is required'),
});

export const updateMeSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  notificationPrefs: z
    .object({
      budgetReminders: z.boolean(),
      goalReminders: z.boolean(),
      spendingAlerts: z.boolean(),
      monthlySummary: z.boolean(),
    })
    .partial()
    .optional(),
  pushToken: z.string().max(300).nullable().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'must be at least 8 characters').max(128),
});

const incomeSchema = z.object({
  _id: z.string().optional(),
  label: z.string().trim().max(40).optional(),
  source: z.enum(INCOME_SOURCES).default('salary'),
  amount: money,
  frequency: z.enum(PAY_FREQUENCIES).default('monthly'),
  isPrimary: z.boolean().optional(),
});

export const profilePatchSchema = z
  .object({
    currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
    ageRange: z.string().max(20).nullable(),
    employmentStatus: z.string().max(40).nullable(),
    occupation: z.string().max(60).nullable(),
    incomes: z.array(incomeSchema).max(10),
    plannedExpenses: z.object(Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, money.optional()]))).partial(),
    currentSavings: money,
    totalDebt: money,
    monthlyDebtPayment: money,
    otherCommitments: money,
    focusAreas: z.array(z.string().max(40)).max(10),
    challenges: z.array(z.string().max(40)).max(10),
    completedSections: z.array(z.enum(['personal', 'income', 'expenses', 'savings', 'goals'])),
  })
  .partial();

export const budgetSchema = z.object({
  monthlyLimit: money.optional(),
  categoryLimits: z.partialRecord(z.enum(EXPENSE_CATEGORIES), money).optional(),
});

export const transactionSchema = z
  .object({
    type: z.enum(['income', 'expense']),
    amount: positive,
    category: z.enum([...EXPENSE_CATEGORIES, ...INCOME_SOURCES]),
    description: z.string().trim().max(140).default(''),
    date: dateish.default(() => new Date()),
  })
  .refine((t) => (t.type === 'income' ? INCOME_SOURCES.includes(t.category) : EXPENSE_CATEGORIES.includes(t.category)), {
    message: 'does not match the transaction type',
    path: ['category'],
  });

export const transactionPatchSchema = z
  .object({
    type: z.enum(['income', 'expense']),
    amount: positive,
    category: z.enum([...EXPENSE_CATEGORIES, ...INCOME_SOURCES]),
    description: z.string().trim().max(140),
    date: dateish,
  })
  .partial();

export const transactionQuerySchema = z.object({
  from: dateish.optional(),
  to: dateish.optional(),
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export const goalSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(60),
  emoji: z.string().max(8).optional(),
  targetAmount: positive,
  savedAmount: money.optional(),
  deadline: dateish.nullable().optional(),
});

export const goalPatchSchema = goalSchema.partial();

export const contributeSchema = z.object({ amount: z.coerce.number().refine((n) => n !== 0, 'cannot be 0') });

export const affordSchema = z.object({ amount: positive, item: z.string().max(60).optional() });

export const chatSchema = z.object({
  conversationId: z.string().optional(),
  text: z.string().trim().min(1, 'is required').max(2000),
});

const audioSchema = z.object({
  data: z.string().min(10, 'is empty'),
  mimeType: z.string().default('audio/mp4'),
});

export const voiceOnboardingSchema = z
  .object({
    step: z.enum(['personal', 'income', 'expenses', 'savings', 'goals']),
    audio: audioSchema.optional(),
    text: z.string().max(2000).optional(),
    known: z.record(z.string(), z.unknown()).optional(),
  })
  .refine((v) => v.audio || v.text, { message: 'audio or text is required', path: ['audio'] });

export const transcribeSchema = z.object({ audio: audioSchema });

export const statementUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(120),
  data: z.string().min(10, 'is empty'),
});

export const statementImportSchema = z.object({
  applyToProfile: z.boolean().default(true),
  transactions: z
    .array(
      z.object({
        date: dateish,
        description: z.string().max(140).default(''),
        amount: positive,
        type: z.enum(['income', 'expense']),
        category: z.string(),
      }),
    )
    .optional(),
});
