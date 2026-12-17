import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { GoalContributeSheet } from '@/components/finance/GoalContributeSheet';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Screen } from '@/components/ui/Screen';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useSnapshot } from '@/hooks/queries';
import { EXPENSE_META, type ExpenseCategory } from '@/lib/categories';
import { money, monthName } from '@/lib/format';
import type { Goal, Snapshot } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

const NEEDS = new Set<ExpenseCategory>(['housing', 'groceries', 'transport', 'utilities', 'healthcare', 'debt']);

export default function Plan() {
  const { data: s, isLoading, error, refetch, isRefetching } = useSnapshot();
  return (
    <Screen tabBarSpace refreshing={isRefetching} onRefresh={refetch}>
      <Text variant="h1">Plan</Text>
      <Text variant="small" color={colors.muted} style={{ marginBottom: 18 }}>
        Budgets and goals for {monthName()}.
      </Text>
      {isLoading ? (
        <View style={{ gap: 14 }}>
          <Skeleton height={170} />
          <Skeleton height={140} />
          <Skeleton height={220} />
        </View>
      ) : error || !s ? (
        <ErrorState message={(error as Error)?.message ?? 'Could not load your plan.'} onRetry={refetch} />
      ) : (
        <PlanBody s={s} />
      )}
    </Screen>
  );
}

function PlanBody({ s }: { s: Snapshot }) {
  const [contributing, setContributing] = useState<Goal | null>(null);
  const [now] = useState(() => Date.now());
  const limit = s.budget.monthlyLimit;
  const income = s.income.basis;

  // Paycheck split from the user's plan, compared with the 50/30/20 guideline.
  const needs = s.byCategory.filter((c) => NEEDS.has(c.category)).reduce((a, c) => a + c.planned, 0) + s.debt.monthlyPayment;
  const wants = s.byCategory.filter((c) => !NEEDS.has(c.category)).reduce((a, c) => a + c.planned, 0);
  const save = Math.max(0, income - needs - wants);
  const split = income ? [needs / income, wants / income, save / income] : [0, 0, 0];

  return (
    <View style={{ gap: 18 }}>
      {/* MONTHLY BUDGET */}
      <Animated.View entering={FadeInDown}>
        <Card>
          <View style={styles.rowBetween}>
            <Text variant="h3">Monthly budget</Text>
            <Tappable onPress={() => router.push('/budget')} style={styles.pill}>
              <Ionicons name="options" size={14} color={colors.primaryDeep} />
              <Text variant="caption" color={colors.primaryDeep}>
                EDIT
              </Text>
            </Tappable>
          </View>
          {limit ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 12 }}>
                <Text variant="number" color={s.budget.remaining! < 0 ? colors.coral : colors.ink}>
                  {money(Math.abs(s.budget.remaining ?? 0))}
                </Text>
                <Text variant="small" color={colors.muted} style={{ marginBottom: 6 }}>
                  {s.budget.remaining! < 0 ? 'over budget' : 'left to spend'}
                </Text>
              </View>
              <ProgressBar value={s.budget.spent / limit} height={12} marker={s.monthProgress} style={{ marginTop: 10 }} />
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text variant="caption" color={colors.muted}>
                  {money(s.budget.spent)} spent
                </Text>
                <Text variant="caption" color={colors.muted}>
                  of {money(limit)} · {s.daysLeft} days left
                </Text>
              </View>
            </>
          ) : (
            <View style={{ marginTop: 10 }}>
              <Text variant="small" color={colors.inkSoft}>
                Set a monthly limit and I’ll warn you at 80% and 100% — before it’s too late.
              </Text>
              <Button title="Set my budget" size="md" icon="add" onPress={() => router.push('/budget')} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
            </View>
          )}
        </Card>
      </Animated.View>

      {/* PAYCHECK SPLIT */}
      {income ? (
        <Animated.View entering={FadeInDown.delay(80)}>
          <Card>
            <View style={styles.rowBetween}>
              <Text variant="h3">Your paycheck, split</Text>
              <Badge kind="estimate" />
            </View>
            <Text variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
              {money(income)} a month, based on your plan
            </Text>
            <View style={styles.splitBar}>
              <View style={{ flex: Math.max(0.001, split[0]), backgroundColor: colors.primary }} />
              <View style={{ flex: Math.max(0.001, split[1]), backgroundColor: colors.lavender }} />
              <View style={{ flex: Math.max(0.001, split[2]), backgroundColor: colors.sun }} />
            </View>
            <View style={styles.legend}>
              <Legend color={colors.primary} label="Needs" value={needs} pct={split[0]} target={0.5} />
              <Legend color={colors.lavender} label="Wants" value={wants} pct={split[1]} target={0.3} />
              <Legend color={colors.sun} label="Save" value={save} pct={split[2]} target={0.2} />
            </View>
            <NemoSays size={44} mood={split[2] >= 0.2 ? 'proud' : 'thinking'} style={{ marginTop: 14 }}>
              <Text variant="small">
                {split[2] >= 0.2
                  ? `You’re saving ${Math.round(split[2] * 100)}% — above the 20% guideline. Lovely!`
                  : `A common guide is 50/30/20. Saving 20% would mean ${money(income * 0.2)} a month — ${money(Math.max(0, income * 0.2 - save))} more than now.`}
              </Text>
            </NemoSays>
          </Card>
        </Animated.View>
      ) : null}

      {/* CATEGORY BUDGETS */}
      <Animated.View entering={FadeInDown.delay(140)}>
        <View style={[styles.rowBetween, { marginBottom: 10 }]}>
          <Text variant="h3">By category</Text>
          <Badge kind="actual" label="Spent this month" />
        </View>
        <Card>
          {s.byCategory.length ? (
            <View style={{ gap: 16 }}>
              {s.byCategory.map((c) => {
                const meta = EXPENSE_META[c.category];
                const cap = c.limit ?? c.planned;
                const ratio = cap ? c.spent / cap : 0;
                return (
                  <Tappable key={c.category} onPress={() => router.push('/budget')} scaleTo={0.98}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={[styles.catIcon, { backgroundColor: meta.tint }]}>
                          <Ionicons name={meta.icon} size={16} color={meta.color} />
                        </View>
                        <Text variant="title">{meta.label}</Text>
                      </View>
                      <Text variant="small" color={ratio > 1 ? colors.coral : colors.inkSoft}>
                        <Text variant="small" style={{ fontFamily: 'Nunito_900Black' }} color={ratio > 1 ? colors.coral : colors.ink}>
                          {money(c.spent)}
                        </Text>
                        {cap ? ` / ${money(cap)}` : ''}
                      </Text>
                    </View>
                    <ProgressBar value={ratio} color={meta.color} height={8} style={{ marginTop: 8 }} />
                    <Text variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
                      {c.limit ? 'Budget limit' : c.planned ? 'Planned (no limit set)' : 'No plan yet'}
                    </Text>
                  </Tappable>
                );
              })}
            </View>
          ) : (
            <Text variant="small" color={colors.muted}>
              Add planned expenses or transactions to see category budgets.
            </Text>
          )}
        </Card>
      </Animated.View>

      {/* GOALS */}
      <Animated.View entering={FadeInDown.delay(200)}>
        <View style={[styles.rowBetween, { marginBottom: 10 }]}>
          <Text variant="h3">Savings goals</Text>
          <Tappable onPress={() => router.push('/goal')} style={styles.pill}>
            <Ionicons name="add" size={14} color={colors.primaryDeep} />
            <Text variant="caption" color={colors.primaryDeep}>
              NEW
            </Text>
          </Tappable>
        </View>
        {s.goals.length ? (
          <View style={{ gap: 12 }}>
            {s.goals.map((g) => {
              const pct = Math.min(1, g.savedAmount / g.targetAmount);
              const done = !!g.completedAt;
              const months = g.deadline ? Math.max(1, Math.ceil((new Date(g.deadline).getTime() - now) / (30 * 86_400_000))) : null;
              const perMonth = months ? Math.max(0, (g.targetAmount - g.savedAmount) / months) : null;
              return (
                <Card key={g.id} onPress={() => router.push({ pathname: '/goal', params: { id: g.id } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={[styles.goalEmoji, done && { backgroundColor: colors.sunSoft }]}>
                      <Text style={{ fontSize: 24 }}>{g.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="title">{g.name}</Text>
                      <Text variant="caption" color={colors.muted}>
                        {done ? 'Goal reached 🎉' : `${money(g.savedAmount)} of ${money(g.targetAmount)}${perMonth ? ` · ${money(perMonth)}/mo to hit it` : ''}`}
                      </Text>
                    </View>
                    {!done ? (
                      <Tappable onPress={() => setContributing(g)} style={styles.addMoney} accessibilityLabel={`Add money to ${g.name}`}>
                        <Ionicons name="add" size={20} color={colors.white} />
                      </Tappable>
                    ) : null}
                  </View>
                  <ProgressBar value={pct} color={done ? colors.sun : colors.primary} height={8} style={{ marginTop: 12 }} />
                </Card>
              );
            })}
          </View>
        ) : (
          <Card tone="sun">
            <Text variant="title">No goals yet</Text>
            <Text variant="small" color={colors.inkSoft} style={{ marginTop: 4 }}>
              A trip, an emergency fund, a new phone — name it and I’ll help you get there.
            </Text>
            <Button title="Create a goal" size="md" icon="flag" onPress={() => router.push('/goal')} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
          </Card>
        )}
      </Animated.View>

      {/* INCOME */}
      <Card onPress={() => router.push('/income')} style={styles.rowBetween}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.catIcon, { backgroundColor: colors.primarySoft, width: 40, height: 40 }]}>
            <Ionicons name="briefcase" size={18} color={colors.primaryDeep} />
          </View>
          <View>
            <Text variant="title">Income sources</Text>
            <Text variant="caption" color={colors.muted}>
              {money(s.income.planned)} / month planned
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Card>

      <GoalContributeSheet goal={contributing} onClose={() => setContributing(null)} />
    </View>
  );
}

function Legend({ color, label, value, pct, target }: { color: string; label: string; value: number; pct: number; target: number }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />
        <Text variant="caption" color={colors.inkSoft}>
          {label}
        </Text>
      </View>
      <Text variant="title" style={{ fontFamily: 'Nunito_900Black' }}>
        {Math.round(pct * 100)}%
      </Text>
      <Text variant="caption" color={colors.muted}>
        {money(value)} · aim {Math.round(target * 100)}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  splitBar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 14, gap: 3 },
  legend: { flexDirection: 'row', marginTop: 14, gap: 8 },
  catIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  goalEmoji: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  addMoney: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
