import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES, INCOME_SOURCES, PAY_FREQUENCIES } from '../utils/money.js';

const incomeSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: 'Income' },
  source: { type: String, enum: INCOME_SOURCES, default: 'salary' },
  amount: { type: Number, min: 0, required: true },
  frequency: { type: String, enum: PAY_FREQUENCIES, default: 'monthly' },
  isPrimary: { type: Boolean, default: false },
});

/** Planned monthly amount per expense category, as told by the user or derived from a statement. */
const plannedExpensesSchema = new mongoose.Schema(
  Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, { type: Number, min: 0, default: 0 }])),
  { _id: false },
);

const budgetSchema = new mongoose.Schema(
  {
    monthlyLimit: { type: Number, min: 0, default: 0 },
    categoryLimits: { type: Map, of: Number, default: () => new Map() },
  },
  { _id: false },
);

export const ONBOARDING_SECTIONS = ['personal', 'income', 'expenses', 'savings', 'goals'];

const profileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    currency: { type: String, default: 'INR' },
    ageRange: { type: String, default: null },
    employmentStatus: { type: String, default: null },
    occupation: { type: String, default: null },
    incomes: { type: [incomeSchema], default: [] },
    plannedExpenses: { type: plannedExpensesSchema, default: () => ({}) },
    currentSavings: { type: Number, min: 0, default: 0 },
    totalDebt: { type: Number, min: 0, default: 0 },
    monthlyDebtPayment: { type: Number, min: 0, default: 0 },
    otherCommitments: { type: Number, min: 0, default: 0 },
    focusAreas: { type: [String], default: [] },
    challenges: { type: [String], default: [] },
    budget: { type: budgetSchema, default: () => ({}) },
    completedSections: { type: [String], enum: ONBOARDING_SECTIONS, default: [] },
    statementImported: { type: Boolean, default: false },
  },
  { timestamps: true },
);

profileSchema.set('toJSON', {
  flattenMaps: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Profile = mongoose.model('Profile', profileSchema);
