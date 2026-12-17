import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { setCurrency } from '@/lib/format';

export const keys = {
  snapshot: ['snapshot'] as const,
  profile: ['profile'] as const,
  goals: ['goals'] as const,
  transactions: (filter: object = {}) => ['transactions', filter] as const,
  breakdown: (filter: object = {}) => ['breakdown', filter] as const,
  conversations: ['conversations'] as const,
  conversation: (id: string) => ['conversation', id] as const,
  notifications: ['notifications'] as const,
};

export function useSnapshot() {
  return useQuery({
    queryKey: keys.snapshot,
    queryFn: async () => {
      const { snapshot } = await api.snapshot();
      setCurrency(snapshot.currency);
      return snapshot;
    },
  });
}

export function useProfile() {
  return useQuery({
    queryKey: keys.profile,
    queryFn: async () => {
      const { profile } = await api.profile();
      setCurrency(profile.currency);
      return profile;
    },
  });
}

export function useGoals() {
  return useQuery({ queryKey: keys.goals, queryFn: async () => (await api.goals()).goals });
}

export function useTransactions(filter: { from?: string; to?: string; type?: string; category?: string } = {}) {
  return useQuery({
    queryKey: keys.transactions(filter),
    queryFn: async () => (await api.transactions({ ...filter, limit: 200 })).transactions,
  });
}

export function useBreakdown(filter: { from?: string; to?: string } = {}) {
  return useQuery({ queryKey: keys.breakdown(filter), queryFn: () => api.breakdown(filter) });
}

export function useConversations() {
  return useQuery({ queryKey: keys.conversations, queryFn: async () => (await api.conversations()).conversations });
}

export function useNotifications() {
  return useQuery({ queryKey: keys.notifications, queryFn: () => api.notifications(), refetchInterval: 60_000 });
}

/** After any data change, refresh every view that depends on money figures. */
export function useInvalidateFinance() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.snapshot }),
      qc.invalidateQueries({ queryKey: keys.profile }),
      qc.invalidateQueries({ queryKey: keys.goals }),
      qc.invalidateQueries({ queryKey: ['transactions'] }),
      qc.invalidateQueries({ queryKey: ['breakdown'] }),
      qc.invalidateQueries({ queryKey: keys.notifications }),
    ]);
}

export function useFinanceMutation<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const invalidate = useInvalidateFinance();
  return useMutation({ mutationFn: fn, onSuccess: () => invalidate() });
}
