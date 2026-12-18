import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { CapturedSummary } from '@/components/onboarding/CapturedSummary';
import { SECTIONS, useDraft } from '@/components/onboarding/draft';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Confetti } from '@/components/ui/Confetti';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { money } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { colors } from '@/theme/tokens';

const MONTHLY = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, annual: 1 / 12 } as const;

export default function Review() {
  const { draft, completed } = useDraft();
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [finishing, setFinishing] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  const income = (draft.incomes ?? []).reduce((a, i) => a + i.amount * MONTHLY[i.frequency], 0);
  const expenses =
    Object.entries(draft.plannedExpenses ?? {}).reduce((a, [k, v]) => a + (k === 'debt' ? 0 : v ?? 0), 0) +
    (draft.monthlyDebtPayment ?? 0) +
    (draft.otherCommitments ?? 0);
  const room = income - expenses;
  const missing = SECTIONS.filter((s) => !completed.includes(s.key));
  const canFinish = completed.includes('income');

  const finish = async () => {
    setFinishing(true);
    try {
      await api.completeOnboarding();
      haptic.success();
      setCelebrate(true);
      setTimeout(() => refreshUser(), 1400); // let the celebration play, then the guard routes to the app
    } catch (e) {
      toast((e as Error).message, 'error');
      setFinishing(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        footer={
          <View>
            <Button title="Take me to my dashboard" icon="sparkles" loading={finishing} disabled={!canFinish} onPress={finish} />
            {!canFinish ? (
              <Text variant="caption" color={colors.coral} align="center" style={{ marginTop: 8 }}>
                Add your income first so I can work out your month.
              </Text>
            ) : null}
          </View>
        }
      >
        <Header eyebrow="Almost there" title="Here’s your picture" />

        <NemoSays mood={celebrate ? 'celebrating' : room >= 0 ? 'proud' : 'worried'} size={80}>
          <Text variant="small">
            {income > 0
              ? room >= 0
                ? `After your usual costs, about ${money(room)} a month is left to save or enjoy. Nice!`
                : `Your usual costs are ${money(-room)} more than your income. Let’s find some room together.`
              : 'I still need your income to work things out.'}
          </Text>
        </NemoSays>

        {income > 0 ? (
          <Animated.View entering={FadeInDown.delay(100)}>
            <Card tone="ink" style={{ marginTop: 18 }}>
              <View style={styles.rowBetween}>
                <Text variant="label" color={colors.primaryGlow}>
                  A typical month
                </Text>
                <Badge kind="estimate" />
              </View>
              <View style={styles.flowRow}>
                <Flow label="In" value={money(income)} color={colors.primaryGlow} />
                <Ionicons name="remove" size={18} color="#5E7F84" />
                <Flow label="Out" value={money(expenses)} color="#E6B3A6" />
                <Ionicons name="pause" size={14} color="#5E7F84" style={{ transform: [{ rotate: '90deg' }] }} />
                <Flow label="Left" value={money(room)} color={colors.white} />
              </View>
            </Card>
          </Animated.View>
        ) : null}

        <View style={{ marginTop: 18, gap: 12 }}>
          {SECTIONS.map((s, i) => {
            const done = completed.includes(s.key);
            return (
              <Animated.View key={s.key} entering={FadeInDown.delay(150 + i * 60)}>
                <Card>
                  <View style={styles.rowBetween}>
                    <Text variant="title">
                      {s.emoji}  {s.title}
                    </Text>
                    <Tappable
                      onPress={() => router.push({ pathname: '/onboarding/manual', params: { start: s.key, single: '1' } })}
                      style={styles.edit}
                    >
                      <Text variant="caption" color={colors.primaryDeep}>
                        {done ? 'EDIT' : 'ADD'}
                      </Text>
                    </Tappable>
                  </View>
                  <View style={{ marginTop: 10 }}>
                    {done ? (
                      <CapturedSummary section={s.key} draft={draft} />
                    ) : (
                      <Text variant="small" color={colors.muted}>
                        Skipped — you can add this anytime.
                      </Text>
                    )}
                  </View>
                </Card>
              </Animated.View>
            );
          })}
        </View>
        {missing.length ? (
          <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 14 }}>
            {missing.length} section{missing.length > 1 ? 's' : ''} left — totally optional, I’ll remind you later.
          </Text>
        ) : null}
      </Screen>
      {celebrate ? <Confetti /> : null}
    </View>
  );
}

function Flow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text variant="caption" color="#A9C4C6">
        {label}
      </Text>
      <Text variant="title" color={color} style={{ fontFamily: 'Nunito_900Black' }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  flowRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  edit: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.primarySoft },
});
