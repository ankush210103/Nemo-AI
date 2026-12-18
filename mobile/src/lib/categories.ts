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
  housing: { label: 'Housing', icon: 'home', color: '#254E58', tint: '#D9EAE9' },
  groceries: { label: 'Groceries', icon: 'basket', color: '#5B8C6E', tint: '#E1EDE5' },
  transport: { label: 'Transport', icon: 'car-sport', color: '#4F7F8C', tint: '#DCE8EB' },
  utilities: { label: 'Bills', icon: 'flash', color: '#B08A4F', tint: '#F1E8D8' },
  shopping: { label: 'Shopping', icon: 'bag-handle', color: '#A8667A', tint: '#F2E2E7' },
  entertainment: { label: 'Fun', icon: 'game-controller', color: '#7A6E9C', tint: '#E7E4EF' },
  subscriptions: { label: 'Subscriptions', icon: 'repeat', color: '#5F7896', tint: '#E1E7EF' },
  healthcare: { label: 'Health', icon: 'heart', color: '#B85C4A', tint: '#F6E4DF' },
  dining: { label: 'Eating out', icon: 'fast-food', color: '#B97A4E', tint: '#F3E5DA' },
  debt: { label: 'Debt & EMIs', icon: 'card', color: '#4F4A41', tint: '#E7E4DF' },
  other: { label: 'Other', icon: 'ellipsis-horizontal-circle', color: '#6E6658', tint: '#ECE9E4' },
};

export const INCOME_META: Record<IncomeSource, CategoryMeta> = {
  salary: { label: 'Salary', icon: 'briefcase', color: colors.primaryDeep, tint: colors.primarySoft },
  freelance: { label: 'Freelance', icon: 'laptop', color: '#7A6E9C', tint: '#E7E4EF' },
  business: { label: 'Business', icon: 'storefront', color: '#B08A4F', tint: '#F1E8D8' },
  investments: { label: 'Investments', icon: 'trending-up', color: '#5B8C6E', tint: '#E1EDE5' },
  rental: { label: 'Rental', icon: 'key', color: '#4F7F8C', tint: '#DCE8EB' },
  other: { label: 'Other', icon: 'cash', color: '#6E6658', tint: '#ECE9E4' },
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
