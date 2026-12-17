import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { setCurrency } from '@/lib/format';
import type { OnboardingSection, Profile, VoiceFields } from '@/lib/types';

export const SECTIONS: { key: OnboardingSection; title: string; subtitle: string; emoji: string }[] = [
  { key: 'personal', title: 'About you', subtitle: 'Name, age and work', emoji: '👋' },
  { key: 'income', title: 'Money in', subtitle: 'What lands in your account', emoji: '💸' },
  { key: 'expenses', title: 'Money out', subtitle: 'Your usual monthly costs', emoji: '🧾' },
  { key: 'savings', title: 'Savings & debt', subtitle: 'Cushion and commitments', emoji: '🛟' },
  { key: 'goals', title: 'Goals', subtitle: 'What you’re working towards', emoji: '🎯' },
];

export type Draft = VoiceFields & { currency?: string };

interface DraftState {
  draft: Draft;
  loaded: boolean;
  completed: OnboardingSection[];
  update: (patch: Draft) => void;
  /** Saves the given section to the server and marks it complete. */
  saveSection: (section: OnboardingSection) => Promise<void>;
  /** Merges values Nemo heard (voice) into the draft. */
  merge: (fields: VoiceFields) => void;
  /** Re-reads the profile from the server (e.g. after a statement import). */
  reload: () => Promise<void>;
}

const Ctx = createContext<DraftState | null>(null);

function fromProfile(p: Profile, name: string): Draft {
  return {
    name,
    currency: p.currency,
    ageRange: p.ageRange ?? undefined,
    employmentStatus: p.employmentStatus ?? undefined,
    occupation: p.occupation ?? undefined,
    incomes: p.incomes,
    plannedExpenses: p.plannedExpenses,
    currentSavings: p.currentSavings,
    totalDebt: p.totalDebt,
    monthlyDebtPayment: p.monthlyDebtPayment,
    otherCommitments: p.otherCommitments,
    focusAreas: p.focusAreas,
    challenges: p.challenges,
  };
}

/** Holds the onboarding answers and persists each section as soon as it is finished. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const { user, setUser } = useAuth();
  const [draft, setDraft] = useState<Draft>({ name: user?.name });
  const [completed, setCompleted] = useState<OnboardingSection[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const { profile } = await api.profile();
      setCurrency(profile.currency);
      setDraft(fromProfile(profile, user?.name ?? ''));
      setCompleted(profile.completedSections);
    } finally {
      setLoaded(true);
    }
  }, [user?.name]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback((patch: Draft) => setDraft((d) => ({ ...d, ...patch })), []);

  const merge = useCallback((f: VoiceFields) => {
    setDraft((d) => ({
      ...d,
      ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== null && v !== '')),
      plannedExpenses: { ...d.plannedExpenses, ...f.plannedExpenses },
      incomes: f.incomes?.length ? f.incomes.map((i, idx) => ({ ...i, source: i.source ?? 'salary', frequency: i.frequency ?? 'monthly', isPrimary: idx === 0 })) : d.incomes,
      focusAreas: f.focusAreas?.length ? Array.from(new Set([...(d.focusAreas ?? []), ...f.focusAreas])) : d.focusAreas,
      challenges: f.challenges?.length ? Array.from(new Set([...(d.challenges ?? []), ...f.challenges])) : d.challenges,
    }));
  }, []);

  const saveSection = useCallback(
    async (section: OnboardingSection) => {
      const d = draft;
      const nextCompleted = Array.from(new Set([...completed, section]));
      const patch: Record<string, unknown> = { completedSections: nextCompleted };
      switch (section) {
        case 'personal':
          Object.assign(patch, { ageRange: d.ageRange ?? null, employmentStatus: d.employmentStatus ?? null, occupation: d.occupation ?? null, currency: d.currency });
          if (d.name && d.name !== user?.name) {
            const { user: u } = await api.updateMe({ name: d.name });
            setUser(u);
          }
          break;
        case 'income':
          patch.incomes = (d.incomes ?? []).filter((i) => i.amount > 0);
          break;
        case 'expenses':
          patch.plannedExpenses = d.plannedExpenses ?? {};
          break;
        case 'savings':
          Object.assign(patch, {
            currentSavings: d.currentSavings ?? 0,
            totalDebt: d.totalDebt ?? 0,
            monthlyDebtPayment: d.monthlyDebtPayment ?? 0,
            otherCommitments: d.otherCommitments ?? 0,
          });
          break;
        case 'goals':
          Object.assign(patch, { focusAreas: d.focusAreas ?? [], challenges: d.challenges ?? [] });
          break;
      }
      await api.updateProfile(patch);
      setCompleted(nextCompleted);
    },
    [draft, completed, user?.name, setUser],
  );

  const value = useMemo(
    () => ({ draft, loaded, completed, update, saveSection, merge, reload: load }),
    [draft, loaded, completed, update, saveSection, merge, load],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDraft() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDraft must be used inside DraftProvider');
  return ctx;
}
