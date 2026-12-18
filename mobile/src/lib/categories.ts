import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

export type ExpenseCategory =
  | 'housing'
  | 'groceries'
  | 'transport'
  | 'utilities'
  | 'shopping'
  | 'entertainment'
  | 'subscriptions'
  | 'healthcare'
  | 'dining'
  | 'debt'
  | 'other';

export type IncomeSource = 'salary' | 'freelance' | 'business' | 'investments' | 'rental' | 'other';

export type PayFrequency = 'weekly' | 'biweekly' | 'monthly' | 'annual';

interface CategoryMeta {
  label: string;
  icon: IconName;
  color: string;
  tint: string;
}

export const EXPENSE_META: Record<ExpenseCategory, CategoryMeta> = {
  housing: { label: 'Housing', icon: 'home', color: '#00ABE4', tint: '#DAF2FC' },
  groceries: { label: 'Groceries', icon: 'basket', color: '#22B573', tint: '#DDF5EA' },
  transport: { label: 'Transport', icon: 'car-sport', color: '#3B82F6', tint: '#E0ECFE' },
  utilities: { label: 'Bills', icon: 'flash', color: '#F5A524', tint: '#FEF3DC' },
  shopping: { label: 'Shopping', icon: 'bag-handle', color: '#EC4899', tint: '#FCE4F1' },
  entertainment: { label: 'Fun', icon: 'game-controller', color: '#8B5CF6', tint: '#EEE7FE' },
  subscriptions: { label: 'Subscriptions', icon: 'repeat', color: '#6366F1', tint: '#E6E7FD' },
  healthcare: { label: 'Health', icon: 'heart', color: '#EF5A5A', tint: '#FDE8E8' },
  dining: { label: 'Eating out', icon: 'fast-food', color: '#F97316', tint: '#FEEBDC' },
  debt: { label: 'Debt & EMIs', icon: 'card', color: '#475569', tint: '#E5E9EF' },
  other: { label: 'Other', icon: 'ellipsis-horizontal-circle', color: '#94A3B8', tint: '#EEF1F5' },
};

export const INCOME_META: Record<IncomeSource, CategoryMeta> = {
  salary: { label: 'Salary', icon: 'briefcase', color: colors.primaryDeep, tint: colors.primarySoft },
  freelance: { label: 'Freelance', icon: 'laptop', color: '#8B5CF6', tint: '#EEE7FE' },
  business: { label: 'Business', icon: 'storefront', color: '#F5A524', tint: '#FEF3DC' },
  investments: { label: 'Investments', icon: 'trending-up', color: '#22B573', tint: '#DDF5EA' },
  rental: { label: 'Rental', icon: 'key', color: '#3B82F6', tint: '#E0ECFE' },
  other: { label: 'Other', icon: 'cash', color: '#94A3B8', tint: '#EEF1F5' },
};

export const EXPENSE_CATEGORIES = Object.keys(EXPENSE_META) as ExpenseCategory[];
export const INCOME_SOURCES = Object.keys(INCOME_META) as IncomeSource[];
/** Categories asked during onboarding (debt has its own question). */
export const PLANNED_CATEGORIES = EXPENSE_CATEGORIES.filter((c) => c !== 'debt');

export const FREQUENCY_LABEL: Record<PayFrequency, string> = {
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  monthly: 'Monthly',
  annual: 'Yearly',
};

export function categoryMeta(type: 'income' | 'expense', category: string): CategoryMeta {
  if (type === 'income') return INCOME_META[category as IncomeSource] ?? INCOME_META.other;
  return EXPENSE_META[category as ExpenseCategory] ?? EXPENSE_META.other;
}

export const FOCUS_AREAS = [
  { key: 'build_savings', label: 'Build savings', emoji: '🐷' },
  { key: 'reduce_spending', label: 'Cut unnecessary spending', emoji: '✂️' },
  { key: 'manage_expenses', label: 'Manage monthly expenses', emoji: '🗓️' },
  { key: 'reduce_debt', label: 'Reduce debt', emoji: '⛓️' },
  { key: 'major_purchase', label: 'Save for something big', emoji: '🏡' },
  { key: 'financial_wellness', label: 'Feel calmer about money', emoji: '🌿' },
] as const;

export const CHALLENGES = [
  { key: 'saving', label: 'Saving feels hard' },
  { key: 'overspending', label: 'I spend more than planned' },
  { key: 'paycheck_allocation', label: 'Not sure how to split my pay' },
  { key: 'expense_tracking', label: 'Hard to track expenses' },
  { key: 'no_plan', label: 'No clear plan yet' },
] as const;

export const AGE_RANGES = ['18-24', '25-34', '35-44', '45-54', '55+'] as const;

export const EMPLOYMENT = [
  { key: 'employed', label: 'Employed' },
  { key: 'self-employed', label: 'Self-employed' },
  { key: 'student', label: 'Student' },
  { key: 'unemployed', label: 'Between jobs' },
  { key: 'retired', label: 'Retired' },
] as const;
