import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { MoneyInput } from '@/components/ui/Input';
import { Header, Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useInvalidateFinance, useProfile, useSnapshot } from '@/hooks/queries';
import { api } from '@/lib/api';
import { EXPENSE_CATEGORIES, EXPENSE_META } from '@/lib/categories';
import { money } from '@/lib/format';
import type { Profile } from '@/lib/types';
import { colors } from '@/theme/tokens';

export default function BudgetEditor() {
  const { data: profile } = useProfile();
  if (!profile) {
    return (
      <Screen>
        <Header eyebrow="Plan" title="Budgets" />
        <Skeleton height={320} />
      </Screen>
    );
  }
  return <BudgetForm profile={profile} />;
}

function BudgetForm({ profile }: { profile: Profile }) {
  const { data: s } = useSnapshot();
  const invalidate = useInvalidateFinance();
  const toast = useToast();
  const [monthly, setMonthly] = useState(profile.budget.monthlyLimit ?? 0);
  const [limits, setLimits] = useState<Record<string, number>>(() => ({ ...(profile.budget.categoryLimits as Record<string, number>) }));
  const [saving, setSaving] = useState(false);

  const suggest = () => {
    const planned = profile.plannedExpenses as Record<string, number>;
    const next: Record<string, number> = {};
    for (const c of EXPENSE_CATEGORIES) if (planned[c]) next[c] = Math.round(planned[c]);
    if (profile.monthlyDebtPayment) next.debt = profile.monthlyDebtPayment;
    setLimits(next);
    const total = Object.values(next).reduce((a, v) => a + v, 0);
    setMonthly(Math.round(total));
  };

  const save = async () => {
    setSaving(true);
    try {
      const categoryLimits = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, limits[c] ?? 0]));
      await api.updateBudget({ monthlyLimit: monthly, categoryLimits });
      await invalidate();
      toast('Budget saved — I’ll keep an eye on it');
      router.back();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const sumCategories = Object.values(limits).reduce((a, v) => a + (v || 0), 0);
  const income = s?.income.basis ?? 0;

  return (
    <Screen footer={<Button title="Save budget" loading={saving} onPress={save} />}>
      <Header eyebrow="Plan" title="Budgets" />
      <NemoSays size={56} mood="calm">
        <Text variant="small">I’ll nudge you when a budget hits 80%, and again at 100%. You can change these anytime.</Text>
      </NemoSays>

      <Card style={{ marginTop: 18 }}>
        <MoneyInput label="Overall monthly spending limit" value={monthly} onChangeValue={setMonthly} />
        {income ? (
          <Text variant="caption" color={colors.muted} style={{ marginTop: 8 }}>
            That’s {Math.round((monthly / income) * 100)}% of your {money(income)} income.
          </Text>
        ) : null}
        <Button title="Fill from my planned expenses" icon="sparkles" variant="secondary" size="sm" onPress={suggest} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
      </Card>

      <View style={styles.rowBetween}>
        <Text variant="h3">Category limits</Text>
        <Text variant="caption" color={colors.muted}>
          {money(sumCategories)} total
        </Text>
      </View>
      {EXPENSE_CATEGORIES.map((c) => {
        const meta = EXPENSE_META[c];
        const spent = s?.byCategory.find((x) => x.category === c)?.spent ?? 0;
        return (
          <View key={c} style={styles.row}>
            <View style={[styles.icon, { backgroundColor: meta.tint }]}>
              <Ionicons name={meta.icon} size={18} color={meta.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="title">{meta.label}</Text>
              <Text variant="caption" color={colors.muted}>
                {money(spent)} spent this month
              </Text>
            </View>
            <MoneyInput containerStyle={{ width: 140 }} value={limits[c]} onChangeValue={(v) => setLimits((l) => ({ ...l, [c]: v }))} style={{ fontSize: 16, textAlign: 'right' }} placeholder="No limit" />
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
