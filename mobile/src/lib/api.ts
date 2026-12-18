import Constants from 'expo-constants';
import type {
  AffordResult,
  AppNotification,
  ChatMessage,
  Conversation,
  ConversationSummary,
  ExtractedTransaction,
  Goal,
  NotificationPrefs,
  OnboardingSection,
  Profile,
  Snapshot,
  Statement,
  Transaction,
  User,
  VoiceResult,
} from './types';

const FALLBACK_URL = 'http://localhost:4000';

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  FALLBACK_URL
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

/**
 * The API runs on Render's free tier, which sleeps after ~15 minutes idle and takes up to ~60s to
 * start again. While it starts, requests fail with 502/503/504 or time out. We keep retrying for a
 * while and tell the UI the server is "waking" so users see a friendly message instead of an error.
 */
const WAKE_BUDGET_MS = 90_000;
const RETRY_DELAY_MS = 3_000;
const WAKING_STATUSES = new Set([502, 503, 504]);

type ServerStatus = 'ok' | 'waking';
const statusListeners = new Set<(s: ServerStatus) => void>();
let serverStatus: ServerStatus = 'ok';

function setServerStatus(s: ServerStatus) {
  if (s === serverStatus) return;
  serverStatus = s;
  statusListeners.forEach((fn) => fn(s));
}

/** Subscribe to "server is waking up" changes. Returns an unsubscribe function. */
export function subscribeServerStatus(fn: (s: ServerStatus) => void) {
  statusListeners.add(fn);
  fn(serverStatus);
  return () => {
    statusListeners.delete(fn);
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchOnce(method: string, path: string, body: unknown, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${API_URL}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(method: string, path: string, body?: unknown, timeoutMs = 30000): Promise<T> {
  const started = Date.now();
  let res: Response | null = null;
  let lastNetworkError: unknown = null;

  // Retry only while the server looks asleep (gateway errors, timeouts, no connection).
  // A 502/503/504 from Render's proxy means the request never reached the app, so retrying is safe.
  while (Date.now() - started < WAKE_BUDGET_MS) {
    try {
      res = await fetchOnce(method, path, body, timeoutMs);
      lastNetworkError = null;
      if (!WAKING_STATUSES.has(res.status)) break;
    } catch (err) {
      res = null;
      lastNetworkError = err;
    }
    setServerStatus('waking');
    await sleep(RETRY_DELAY_MS);
  }
  setServerStatus('ok');

  if (!res || WAKING_STATUSES.has(res.status)) {
    const offline = lastNetworkError && (lastNetworkError as Error)?.name !== 'AbortError';
    throw new ApiError(
      offline
        ? 'Can’t reach Nemo’s servers. Check your connection and try again.'
        : 'Nemo’s server is taking too long to wake up. Please try again in a moment.',
      res?.status ?? 0,
    );
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && authToken) onUnauthorized?.();
    throw new ApiError(data?.error?.message ?? 'Something went wrong. Please try again.', res.status);
  }
  return data as T;
}

/** Fire-and-forget ping so a sleeping server starts booting the moment the app opens. */
export function wakeServer() {
  fetchOnce('GET', '/health', undefined, 60_000).catch(() => {});
}

const get = <T>(p: string) => request<T>('GET', p);
const post = <T>(p: string, b?: unknown, t?: number) => request<T>('POST', p, b ?? {}, t);
const patch = <T>(p: string, b: unknown) => request<T>('PATCH', p, b);
const del = <T = void>(p: string) => request<T>('DELETE', p);

const qs = (params: Record<string, string | number | undefined>) => {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
  return entries.length ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}` : '';
};

type AuthResponse = { token: string; user: User };

export const api = {
  health: () => get<{ ok: boolean }>('/health'),

  // Auth & account
  signup: (b: { name: string; email: string; password: string }) => post<AuthResponse>('/auth/signup', b),
  login: (b: { email: string; password: string }) => post<AuthResponse>('/auth/login', b),
  me: () => get<{ user: User }>('/me'),
  updateMe: (b: { name?: string; notificationPrefs?: Partial<NotificationPrefs>; pushToken?: string | null }) =>
    patch<{ user: User }>('/me', b),
  changePassword: (b: { currentPassword: string; newPassword: string }) => post<{ ok: true }>('/me/password', b),
  clearMemory: () => del('/me/memory'),
  deleteAccount: () => del('/me'),

  // Profile & dashboard
  profile: () => get<{ profile: Profile }>('/profile'),
  updateProfile: (b: Partial<Omit<Profile, '_id'>> & { completedSections?: OnboardingSection[] }) =>
    patch<{ profile: Profile }>('/profile', b),
  completeOnboarding: () => post<{ ok: true }>('/profile/complete'),
  updateBudget: (b: { monthlyLimit?: number; categoryLimits?: Record<string, number> }) =>
    patch<{ profile: Profile }>('/budget', b),
  snapshot: () => get<{ snapshot: Snapshot }>('/snapshot'),
  afford: (amount: number, item?: string) => post<{ result: AffordResult }>('/afford', { amount, item }),

  // Transactions
  transactions: (p: { from?: string; to?: string; type?: string; category?: string; limit?: number } = {}) =>
    get<{ transactions: Transaction[] }>(`/transactions${qs(p)}`),
  breakdown: (p: { from?: string; to?: string } = {}) =>
    get<{
      totalIncome: number;
      totalExpenses: number;
      categories: { category: string; total: number; count: number }[];
      incomeSources: { category: string; total: number; count: number }[];
    }>(`/transactions/breakdown${qs(p)}`),
  addTransaction: (b: Omit<Transaction, 'id' | 'origin'>) =>
    post<{ transaction: Transaction; alerts: AppNotification[] }>('/transactions', b),
  updateTransaction: (id: string, b: Partial<Omit<Transaction, 'id' | 'origin'>>) =>
    patch<{ transaction: Transaction; alerts: AppNotification[] }>(`/transactions/${id}`, b),
  deleteTransaction: (id: string) => del(`/transactions/${id}`),

  // Goals
  goals: () => get<{ goals: Goal[] }>('/goals'),
  addGoal: (b: { name: string; targetAmount: number; emoji?: string; deadline?: string | null; savedAmount?: number }) =>
    post<{ goal: Goal }>('/goals', b),
  updateGoal: (id: string, b: Partial<Goal>) => patch<{ goal: Goal; justCompleted: boolean }>(`/goals/${id}`, b),
  contribute: (id: string, amount: number) =>
    post<{ goal: Goal; justCompleted: boolean }>(`/goals/${id}/contribute`, { amount }),
  deleteGoal: (id: string) => del(`/goals/${id}`),

  // Statements
  uploadStatement: (b: { fileName: string; data: string }) => post<{ statement: Statement }>('/statements', b, 90000),
  statement: (id: string) => get<{ statement: Statement }>(`/statements/${id}`),
  importStatement: (id: string, b: { transactions: ExtractedTransaction[]; applyToProfile: boolean }) =>
    post<{ imported: number }>(`/statements/${id}/import`, b),

  // Nemo
  chat: (b: { conversationId?: string; text: string }) =>
    post<{ conversation: { id: string; title: string }; message: ChatMessage; changedData: boolean }>('/nemo/chat', b, 90000),
  conversations: () => get<{ conversations: ConversationSummary[] }>('/nemo/conversations'),
  conversation: (id: string) => get<{ conversation: Conversation }>(`/nemo/conversations/${id}`),
  deleteConversation: (id: string) => del(`/nemo/conversations/${id}`),
  deleteAllConversations: () => del('/nemo/conversations'),
  voiceOnboarding: (b: {
    step: OnboardingSection;
    audio?: { data: string; mimeType: string };
    text?: string;
    known?: Record<string, unknown>;
  }) => post<VoiceResult>('/nemo/voice-onboarding', b, 60000),
  transcribe: (audio: { data: string; mimeType: string }) => post<{ transcript: string }>('/nemo/transcribe', { audio }, 60000),

  // Notifications
  notifications: () => get<{ notifications: AppNotification[]; unread: number }>('/notifications'),
  markAllRead: () => post('/notifications/read'),
  markRead: (id: string) => post(`/notifications/${id}/read`),
  testNotification: () => post<{ notification: AppNotification | null }>('/notifications/test'),
};
