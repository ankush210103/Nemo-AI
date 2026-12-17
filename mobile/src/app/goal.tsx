import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { GoalContributeSheet } from '@/components/finance/GoalContributeSheet';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input, MoneyInput } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useGoals, useInvalidateFinance, useSnapshot } from '@/hooks/queries';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { Goal } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

const EMOJIS = ['🎯', '🏖️', '🛟', '🏡', '🚗', '📱', '💍', '🎓', '✈️', '🐶', '💻', '🎁'];
const TIMEFRAMES = [
  { label: '3 months', months: 3 },
  { label: '6 months', months: 6 },
  { label: '1 year', months: 12 },
  { label: '2 years', months: 24 },
  { label: 'No deadline', months: 0 },
];

export default function GoalEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: goals, isLoading } = useGoals();
  if (id && isLoading) {
    return (
      <Screen>
        <Header title="Edit goal" />
        <Skeleton height={300} />
      </Screen>
    );
  }
  const existing = id ? goals?.find((g) => g.id === id) : undefined;
  return <GoalForm key={existing?.id ?? 'new'} existing={existing} />;
}

const monthsUntil = (deadline: string | null, now: number) =>
  deadline ? Math.max(1, Math.round((new Date(deadline).getTime() - now) / (30 * 86_400_000))) : 0;

function GoalForm({ existing }: { existing?: Goal }) {
  const { data: snapshot } = useSnapshot();
  const invalidate = useInvalidateFinance();
  const toast = useToast();

  const [emoji, setEmoji] = useState(existing?.emoji ?? '🎯');
  const [name, setName] = useState(existing?.name ?? '');
  const [target, setTarget] = useState(existing?.targetAmount ?? 0);
  const [saved, setSaved] = useState(existing?.savedAmount ?? 0);
  const [months, setMonths] = useState(() => (existing ? monthsUntil(existing.deadline, Date.now()) : 6));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contributing, setContributing] = useState(false);

  const perMonth = months && target ? Math.max(0, (target - saved) / months) : 0;
  const surplus = snapshot?.plannedLeft ?? 0;
  const share = surplus > 0 && perMonth ? perMonth / surplus : null;

  const submit = async () => {
    if (!name.trim()) return setError('Give your goal a name.');
    if (!target) return setError('How much do you need?');
    setError(null);
    setSaving(true);
    const deadline = months ? new Date(Date.now() + months * 30 * 86_400_000).toISOString() : null;
    try {
      if (existing) await api.updateGoal(existing.id, { name: name.trim(), emoji, targetAmount: target, savedAmount: saved, deadline });
      else await api.addGoal({ name: name.trim(), emoji, targetAmount: target, savedAmount: saved, deadline });
      await invalidate();
      toast(existing ? 'Goal updated' : 'Goal created — let’s go!');
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete this goal?', 'Your progress on it will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.deleteGoal(existing!.id);
          await invalidate();
          router.back();
        },
      },
    ]);

  return (
    <Screen
      footer={
        <View style={{ gap: 8 }}>
          {error ? (
            <Text variant="small" color={colors.coral} align="center">
              {error}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {existing && !existing.completedAt ? (
              <Button style={{ flex: 1 }} variant="secondary" icon="add" title="Add money" onPress={() => setContributing(true)} />
            ) : null}
            <Button style={{ flex: 1 }} title={existing ? 'Save' : 'Create goal'} loading={saving} onPress={submit} />
          </View>
        </View>
      }
    >
      <Header
        title={existing ? 'Edit goal' : 'New goal'}
        right={
          existing ? (
            <Tappable onPress={remove}>
              <Text variant="caption" color={colors.coral}>
                DELETE
              </Text>
            </Tappable>
          ) : undefined
        }
      />

      <View style={styles.emojiHero}>
        <Text style={{ fontSize: 54 }}>{emoji}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20, marginBottom: 18 }}>
        {EMOJIS.map((e) => (
          <Tappable key={e} onPress={() => setEmoji(e)} style={[styles.emoji, emoji === e && styles.emojiOn]}>
            <Text style={{ fontSize: 24 }}>{e}</Text>
          </Tappable>
        ))}
      </ScrollView>

      <View style={{ gap: 14 }}>
        <Input label="Goal name" value={name} onChangeText={setName} placeholder="e.g. Goa trip, Emergency fund" />
        <MoneyInput label="Target amount" value={target} onChangeValue={setTarget} />
        <MoneyInput label="Already saved (optional)" value={saved} onChangeValue={setSaved} />
      </View>

      <Text variant="label" color={colors.muted} style={{ marginTop: 18, marginBottom: 10 }}>
        When do you want it?
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TIMEFRAMES.map((t) => (
          <Chip key={t.label} label={t.label} selected={months === t.months} onPress={() => setMonths(t.months)} />
        ))}
      </View>

      {target > 0 ? (
        <View style={{ marginTop: 20 }}>
          <ProgressBar value={saved / target} height={10} />
          <NemoSays size={52} mood={share != null && share > 1 ? 'worried' : 'proud'} style={{ marginTop: 14 }}>
            <Text variant="small">
              {perMonth
                ? share != null
                  ? share > 1
                    ? `That’s ${money(perMonth)} a month — more than the ${money(surplus)} your plan leaves. Try a longer timeline?`
                    : `Save ${money(perMonth)} a month — about ${Math.round(share * 100)}% of what your plan leaves over. Very doable!`
                  : `You’ll need about ${money(perMonth)} a month.`
                : 'No deadline — I’ll nudge you now and then to keep it moving.'}
            </Text>
          </NemoSays>
        </View>
      ) : null}

      {existing ? <GoalContributeSheet goal={contributing ? existing : null} onClose={() => setContributing(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  emojiHero: {
    alignSelf: 'center',
    width: 100,
    height: 100,
    borderRadius: 34,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emoji: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line },
  emojiOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
});
