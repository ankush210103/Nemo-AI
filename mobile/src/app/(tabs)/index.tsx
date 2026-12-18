import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Donut } from '@/components/charts/Donut';
import { GoalCard } from '@/components/finance/GoalCard';
import { InsightCard, openInsightRoute } from '@/components/finance/InsightCard';
import { TransactionRow } from '@/components/finance/TransactionRow';
import { Nemo } from '@/components/nemo/Nemo';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Screen } from '@/components/ui/Screen';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useNotifications, useSnapshot } from '@/hooks/queries';
import { useAuth } from '@/lib/auth';
import { EXPENSE_META } from '@/lib/categories';
import { greeting, money, monthName } from '@/lib/format';
import type { Snapshot } from '@/lib/types';
import { colors, radius, shadow } from '@/theme/tokens';

type Icon = ComponentProps<typeof Ionicons>['name'];

export default function Home() {
  const { user } = useAuth();
  const { data: s, isLoading, error, refetch, isRefetching } = useSnapshot();
  const { data: inbox } = useNotifications();

  return (
    <Screen tabBarSpace refreshing={isRefetching} onRefresh={refetch}>
      <View style={styles.top}>
        <View>
          <Text variant="small" color={colors.muted}>
            {greeting()},
          </Text>
          <Text variant="h1">{user?.name?.split(' ')[0]} 👋</Text>
        </View>
        <Tappable onPress={() => router.push('/notifications')} style={styles.bell} accessibilityLabel="Notifications">
          <Ionicons name="notifications-outline" size={22} color={colors.ink} />
          {inbox?.unread ? (
            <View style={styles.bellDot}>
              <Text variant="caption" color={colors.white} style={{ fontSize: 10 }}>
                {Math.min(9, inbox.unread)}
              </Text>
            </View>
          ) : null}
        </Tappable>
      </View>

      {isLoading ? (
        <DashboardSkeleton />
      ) : error || !s ? (
        <ErrorState message={(error as Error)?.message ?? 'Could not load your dashboard.'} onRetry={refetch} />
      ) : (
        <Dashboard s={s} />
      )}
    </Screen>
  );
}

function Dashboard({ s }: { s: Snapshot }) {
  const nemoLine = s.insights[0];
  const spendingSlices = s.byCategory
    .map((c) => ({ key: c.category, value: s.hasTransactions ? c.spent : c.planned, color: EXPENSE_META[c.category]?.color ?? colors.muted }))
    .filter((d) => d.value > 0);
  const spendingTotal = spendingSlices.reduce((a, d) => a + d.value, 0);

  return (
    <View style={{ gap: 18 }}>
      {/* HERO */}
      <Animated.View entering={FadeInDown.springify().damping(16)}>
        <LinearGradient colors={[colors.heroStart, colors.heroEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroBlob} />
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1 }}>
              <Text variant="label" color="#D6F3FF">
                Safe to spend · {monthName()}
              </Text>
              <Text variant="number" color={colors.white} style={{ fontSize: 38, lineHeight: 46, marginTop: 4 }} adjustsFontSizeToFit numberOfLines={1}>
                {money(s.safeToSpend)}
              </Text>
              <Text variant="small" color="#EAF8FF">
                ≈ {money(s.dailyAllowance)} a day · {s.daysLeft} days left
              </Text>
            </View>
            <View style={styles.heroNemo}>
              <Nemo size={88} mood={s.health.mood} />
            </View>
          </View>

          <ProgressBar value={s.income.basis ? s.expenses.spent / s.income.basis : 0} color={colors.white} track="rgba(255,255,255,0.25)" height={8} marker={s.monthProgress} style={{ marginTop: 16 }} />
          <View style={styles.heroStats}>
            <HeroStat label="Income" value={money(s.income.basis)} badge={s.income.tracked >= s.income.planned && s.income.tracked > 0 ? 'Recorded' : 'Estimate'} />
            <HeroStat label="Spent" value={money(s.expenses.spent)} badge="Recorded" />
            <HeroStat label="Bills ahead" value={money(Math.max(0, s.income.basis - s.expenses.spent - s.safeToSpend))} badge="Planned" />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* NEMO SAYS */}
      {nemoLine ? (
        <Animated.View entering={FadeInDown.delay(80)}>
          <Card onPress={nemoLine.action ? () => openInsightRoute(nemoLine.action!.route) : () => router.push('/nemo')} style={styles.nemoCard}>
            <Nemo size={54} mood={nemoLine.tone === 'warning' ? 'worried' : nemoLine.tone === 'positive' ? 'proud' : 'curious'} floating={false} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text variant="label" color={colors.primaryDeep}>
                  Nemo noticed
                </Text>
                <Badge kind="ai" label="Insight" />
              </View>
              <Text variant="title" style={{ marginTop: 4 }}>
                {nemoLine.title}
              </Text>
              <Text variant="small" color={colors.inkSoft}>
                {nemoLine.body}
              </Text>
            </View>
          </Card>
        </Animated.View>
      ) : null}

      {/* QUICK ACTIONS */}
      <Animated.View entering={FadeInDown.delay(140)} style={styles.actions}>
        <QuickAction icon="add" label="Add" color={colors.primary} onPress={() => router.push('/transaction')} />
        <QuickAction icon="help-buoy" label="Afford it?" color={colors.lavender} onPress={() => router.push('/afford')} />
        <QuickAction icon="document-text" label="Statement" color={colors.sky} onPress={() => router.push('/statement')} />
        <QuickAction icon="chatbubble-ellipses" label="Ask Nemo" color={colors.sun} onPress={() => router.push('/nemo')} />
      </Animated.View>

      {/* HEALTH */}
      {s.health.score != null ? (
        <Animated.View entering={FadeInDown.delay(200)}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <ProgressRing value={s.health.score / 100} size={78} stroke={9} color={s.health.score >= 65 ? colors.primary : s.health.score >= 45 ? colors.sun : colors.coral}>
                <Text variant="h2">{s.health.score}</Text>
              </ProgressRing>
              <View style={{ flex: 1 }}>
                <Text variant="label" color={colors.muted}>
                  Money health
                </Text>
                <Text variant="h3">{s.health.label}</Text>
                <View style={{ gap: 6, marginTop: 8 }}>
                  {s.health.parts.map((p) => (
                    <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text variant="caption" color={colors.inkSoft} style={{ width: 92 }}>
                        {p.label}
                      </Text>
                      <ProgressBar value={p.score / p.max} height={5} style={{ flex: 1 }} color={p.score / p.max >= 0.6 ? colors.primary : colors.sun} />
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </Card>
        </Animated.View>
      ) : null}

      {/* SPENDING */}
      <Animated.View entering={FadeInDown.delay(260)}>
        <Card>
          <View style={styles.rowBetween}>
            <View>
              <Text variant="h3">Where the month goes</Text>
              <Text variant="caption" color={colors.muted}>
                {s.hasTransactions ? 'Recorded spending this month' : 'Your planned monthly costs'}
              </Text>
            </View>
            <Badge kind={s.hasTransactions ? 'actual' : 'estimate'} />
          </View>
          {spendingSlices.length ? (
            <View style={styles.donutRow}>
              <Donut data={spendingSlices} size={150} stroke={20}>
                <Text variant="caption" color={colors.muted}>
                  {s.hasTransactions ? 'Spent' : 'Planned'}
                </Text>
                <Text variant="h3">{money(spendingTotal)}</Text>
              </Donut>
              <View style={{ flex: 1, gap: 8 }}>
                {spendingSlices.slice(0, 5).map((d) => (
                  <View key={d.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={[styles.legendDot, { backgroundColor: d.color }]} />
                    <Text variant="small" style={{ flex: 1 }} numberOfLines={1}>
                      {EXPENSE_META[d.key as keyof typeof EXPENSE_META]?.label}
                    </Text>
                    <Text variant="caption" color={colors.inkSoft}>
                      {Math.round((d.value / spendingTotal) * 100)}%
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text variant="small" color={colors.muted} style={{ marginTop: 12 }}>
              Nothing yet — add an expense or import a statement to see your mix.
            </Text>
          )}
          <Tappable onPress={() => router.push('/plan')} style={{ marginTop: 14 }}>
            <Text variant="caption" color={colors.primaryDeep}>
              SEE BUDGET BY CATEGORY →
            </Text>
          </Tappable>
        </Card>
      </Animated.View>

      {/* GOALS */}
      <Animated.View entering={FadeInDown.delay(320)}>
        <SectionTitle title="Goals" action={s.goals.length ? 'Manage' : undefined} onAction={() => router.push('/plan')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingHorizontal: 20 }}>
          {s.goals.map((g) => (
            <GoalCard key={g.id} goal={g} onPress={() => router.push({ pathname: '/goal', params: { id: g.id } })} />
          ))}
          <Tappable onPress={() => router.push('/goal')} style={styles.newGoal}>
            <Ionicons name="add-circle" size={30} color={colors.primary} />
            <Text variant="title" color={colors.primaryDeep} style={{ marginTop: 6 }}>
              New goal
            </Text>
          </Tappable>
        </ScrollView>
      </Animated.View>

      {/* RECENT */}
      <Animated.View entering={FadeInDown.delay(380)}>
        <SectionTitle title="Recent activity" action={s.recentTransactions.length ? 'See all' : undefined} onAction={() => router.push('/money')} />
        <Card padded={false} style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
          {s.recentTransactions.length ? (
            s.recentTransactions.slice(0, 5).map((t) => (
              <TransactionRow key={t.id} tx={t} onPress={() => router.push({ pathname: '/transaction', params: { id: t.id } })} />
            ))
          ) : (
            <Text variant="small" color={colors.muted} style={{ paddingVertical: 14 }}>
              No transactions yet. Tap “Add” or tell Nemo “I spent 400 on lunch”.
            </Text>
          )}
        </Card>
      </Animated.View>

      {/* MORE INSIGHTS */}
      {s.insights.length > 1 ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="More from Nemo" />
          {s.insights.slice(1, 4).map((i) => (
            <InsightCard key={i.id} insight={i} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function HeroStat({ label, value, badge }: { label: string; value: string; badge: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="caption" color="#CDEFFC">
        {label}
      </Text>
      <Text variant="title" color={colors.white} style={{ fontFamily: 'Nunito_900Black' }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="caption" color="#A9E3F8" style={{ fontSize: 10 }}>
        {badge.toUpperCase()}
      </Text>
    </View>
  );
}

function QuickAction({ icon, label, color, onPress }: { icon: Icon; label: string; color: string; onPress: () => void }) {
  return (
    <Tappable onPress={onPress} style={styles.action} accessibilityLabel={label}>
      <View style={[styles.actionIcon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text variant="caption" color={colors.inkSoft}>
        {label}
      </Text>
    </Tappable>
  );
}

function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={[styles.rowBetween, { marginBottom: 10 }]}>
      <Text variant="h3">{title}</Text>
      {action ? (
        <Tappable onPress={onAction}>
          <Text variant="caption" color={colors.primaryDeep}>
            {action.toUpperCase()}
          </Text>
        </Tappable>
      ) : null}
    </View>
  );
}

function DashboardSkeleton() {
  return (
    <View style={{ gap: 16 }}>
      <Skeleton height={210} style={{ borderRadius: radius.xl }} />
      <Skeleton height={90} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={74} style={{ flex: 1 }} width={undefined} />
        ))}
      </View>
      <Skeleton height={160} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  bell: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  hero: { borderRadius: radius.xl, padding: 20, overflow: 'hidden', ...shadow.glow },
  heroBlob: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.10)', top: -90, right: -60 },
  heroNemo: { width: 104, height: 104, borderRadius: 52, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', marginTop: -4 },
  heroStats: { flexDirection: 'row', marginTop: 16, gap: 8 },
  nemoCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', gap: 10 },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  actionIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 16 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  newGoal: {
    width: 130,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.mintLine,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});
