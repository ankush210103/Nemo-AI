import type { ExpenseCategory, IncomeSource, PayFrequency } from './categories';

export type Mood = 'happy' | 'thinking' | 'proud' | 'worried' | 'celebrating' | 'curious' | 'calm' | 'listening' | 'sleepy';

export interface NotificationPrefs {
  budgetReminders: boolean;
  goalReminders: boolean;
  spendingAlerts: boolean;
  monthlySummary: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  onboardingCompleted: boolean;
  notificationPrefs: NotificationPrefs;
  memory: string[];
  pushToken?: string | null;
}

export interface Income {
  _id?: string;
  label?: string;
  source: IncomeSource;
  amount: number;
  frequency: PayFrequency;
  isPrimary?: boolean;
}

export type OnboardingSection = 'personal' | 'income' | 'expenses' | 'savings' | 'goals';

export interface Profile {
  _id: string;
  currency: string;
  ageRange: string | null;
  employmentStatus: string | null;
  occupation: string | null;
  incomes: Income[];
  plannedExpenses: Partial<Record<ExpenseCategory, number>>;
  currentSavings: number;
  totalDebt: number;
  monthlyDebtPayment: number;
  otherCommitments: number;
  focusAreas: string[];
  challenges: string[];
  budget: { monthlyLimit: number; categoryLimits: Partial<Record<ExpenseCategory, number>> };
  completedSections: OnboardingSection[];
  statementImported: boolean;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string;
  origin: 'manual' | 'statement' | 'nemo';
}

export interface Goal {
  id: string;
  name: string;
  emoji: string;
  targetAmount: number;
  savedAmount: number;
  deadline: string | null;
  completedAt: string | null;
  progress: number;
}

export interface Insight {
  id: string;
  tone: 'positive' | 'warning' | 'info';
  title: string;
  body: string;
  action?: { label: string; route: string };
}

export interface CategoryLine {
  category: ExpenseCategory;
  planned: number;
  spent: number;
  limit: number | null;
}

export interface Snapshot {
  currency: string;
  month: string;
  monthProgress: number;
  daysLeft: number;
  hasPlan: boolean;
  hasTransactions: boolean;
  income: { planned: number; tracked: number; basis: number };
  expenses: { planned: number; spent: number };
  left: number;
  plannedLeft: number;
  safeToSpend: number;
  dailyAllowance: number;
  budget: { monthlyLimit: number; spent: number; remaining: number | null; categoryLimits: Record<string, number> };
  byCategory: CategoryLine[];
  savings: { current: number };
  debt: { total: number; monthlyPayment: number };
  goals: Goal[];
  recentTransactions: Transaction[];
  health: {
    score: number | null;
    mood: Mood;
    label: string;
    parts: { key: string; label: string; score: number; max: number }[];
  };
  insights: Insight[];
}

export interface ChatAction {
  type: string;
  summary: string;
}

export interface ChatMessage {
  _id?: string;
  role: 'user' | 'assistant';
  text: string;
  mood?: Mood;
  actions?: ChatAction[];
  suggestions?: string[];
  createdAt?: string;
  pending?: boolean;
}

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
  preview?: string;
  mood?: Mood;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
}

export interface ExtractedTransaction {
  id?: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
}

export interface Statement {
  id: string;
  fileName: string;
  fileSize: number;
  status: 'processing' | 'ready' | 'failed' | 'imported';
  error: string | null;
  bankName: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  transactions: ExtractedTransaction[];
  summary: {
    count: number;
    totalIncome: number;
    totalExpenses: number;
    net: number;
    months: number;
    monthlyIncome: number;
    byCategory: { category: string; total: number; monthly: number }[];
  } | null;
}

export interface AppNotification {
  id: string;
  kind: string;
  title: string;
  body: string;
  route: string;
  read: boolean;
  createdAt: string;
}

export interface AffordResult {
  price: number;
  verdict: 'yes' | 'careful' | 'no';
  safeToSpend: number;
  afterPurchase: number;
  dailyAllowanceAfter: number;
  goalImpact: { goalName: string; delayDays: number } | null;
}

export interface VoiceFields {
  name?: string;
  ageRange?: string;
  employmentStatus?: string;
  occupation?: string;
  incomes?: Income[];
  plannedExpenses?: Partial<Record<ExpenseCategory, number>>;
  currentSavings?: number;
  totalDebt?: number;
  monthlyDebtPayment?: number;
  otherCommitments?: number;
  focusAreas?: string[];
  challenges?: string[];
}

export interface VoiceResult {
  transcript: string;
  fields: VoiceFields;
  reply: string;
  stepComplete: boolean;
}
