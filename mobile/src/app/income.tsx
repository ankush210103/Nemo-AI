import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { TransactionRow } from '@/components/finance/TransactionRow';
import type { Draft } from '@/components/onboarding/draft';
import { IncomeForm } from '@/components/onboarding/SectionForms';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Header, Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useInvalidateFinance, useProfile, useTransactions } from '@/hooks/queries';
import { api } from '@/lib/api';
import type { Profile } from '@/lib/types';
import { colors } from '@/theme/tokens';

/** Manage recurring income sources (planned) and see income actually recorded this month. */
export default function IncomeScreen() {
  const { data: profile } = useProfile();
  if (!profile) {
    return (
      <Screen>
        <Header eyebrow="Plan" title="Income" />
        <Skeleton height={320} />
      </Screen>
    );
  }
  return <IncomeEditor profile={profile} />;
}

function IncomeEditor({ profile }: { profile: Profile }) {
  const [monthStart] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString());
  const { data: recorded } = useTransactions({ type: 'income', from: monthStart });
  const invalidate = useInvalidateFinance();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>({ incomes: profile.incomes });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateProfile({ incomes: (draft.incomes ?? []).filter((i) => i.amount > 0) });
      await invalidate();
      toast('Income updated');
      router.back();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button title="Save income" loading={saving} onPress={save} />}>
      <Header eyebrow="Plan" title="Income" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Text variant="h3">Regular income</Text>
        <Badge kind="estimate" />
      </View>
      <IncomeForm draft={draft} update={(p) => setDraft((d) => ({ ...d, ...p }))} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, marginBottom: 12 }}>
        <Text variant="h3">Received this month</Text>
        <Badge kind="actual" />
      </View>
      <Card padded={false} style={{ paddingHorizontal: 14, paddingVertical: 4 }}>
        {recorded?.length ? (
          recorded.map((t) => <TransactionRow key={t.id} tx={t} onPress={() => router.push({ pathname: '/transaction', params: { id: t.id } })} />)
        ) : (
          <Text variant="small" color={colors.muted} style={{ paddingVertical: 14 }}>
            No income recorded yet this month.
          </Text>
        )}
      </Card>
      <Button
        title="Record income received"
        variant="secondary"
        icon="add"
        size="md"
        style={{ marginTop: 12 }}
        onPress={() => router.push({ pathname: '/transaction', params: { type: 'income' } })}
      />
    </Screen>
  );
}
