import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { TransactionRow } from '@/components/finance/TransactionRow';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ProgressBar } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useBreakdown, useTransactions } from '@/hooks/queries';
import { EXPENSE_CATEGORIES, EXPENSE_META, categoryMeta } from '@/lib/categories';
import { money, relativeDay } from '@/lib/format';
import type { Transaction } from '@/lib/types';
import { colors, shadow } from '@/theme/tokens';

type Period = 'month' | 'last' | 'quarter' | 'all';

function rangeFor(p: Period) {
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  switch (p) {
    case 'month':
      return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)) };
    case 'last':
      return { from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: iso(new Date(now.getFullYear(), now.getMonth(), 1)) };
    case 'quarter':
      return { from: iso(new Date(now.getFullYear(), now.getMonth() - 2, 1)) };
    default:
      return {};
  }
}

export default function Money() {
  const [period, setPeriod] = useState<Period>('month');
  const [type, setType] = useState<'all' | 'expense' | 'income'>('all');
  const [category, setCategory] = useState<string | null>(null);
  const range = useMemo(() => rangeFor(period), [period]);

  const filter = { ...range, ...(type !== 'all' ? { type } : {}), ...(category ? { category } : {}) };
  const { data: txs, isLoading, error, refetch, isRefetching } = useTransactions(filter);
  const { data: breakdown } = useBreakdown(range);

  const groups = useMemo(() => groupByDay(txs ?? []), [txs]);
  const maxCat = breakdown?.categories[0]?.total ?? 1;

  return (
    <View style={{ flex: 1 }}>
      <Screen tabBarSpace refreshing={isRefetching} onRefresh={refetch}>
        <Text variant="h1">Money</Text>
        <Text variant="small" color={colors.muted} style={{ marginBottom: 16 }}>
          Everything in and out, all in one place.
        </Text>

        <Segmented
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setCategory(null);
          }}
          options={[
            { value: 'month', label: 'This month' },
            { value: 'last', label: 'Last month' },
            { value: 'quarter', label: '3 months' },
            { value: 'all', label: 'All' },
          ]}
        />

        {breakdown ? (
          <Animated.View entering={FadeIn}>
            <View style={styles.totals}>
              <Card style={{ flex: 1 }} tone="mint">
                <Text variant="caption" color={colors.primaryDeep}>
                  MONEY IN
                </Text>
                <Text variant="h2" color={colors.primaryDeep} numberOfLines={1} adjustsFontSizeToFit>
                  {money(breakdown.totalIncome)}
                </Text>
              </Card>
              <Card style={{ flex: 1 }} tone="coral">
                <Text variant="caption" color={colors.coral}>
                  MONEY OUT
                </Text>
                <Text variant="h2" color={colors.ink} numberOfLines={1} adjustsFontSizeToFit>
                  {money(breakdown.totalExpenses)}
                </Text>
              </Card>
            </View>

            {breakdown.categories.length ? (
              <Card>
                <Text variant="title" style={{ marginBottom: 12 }}>
                  By category
                </Text>
                <View style={{ gap: 12 }}>
                  {breakdown.categories.slice(0, 6).map((c) => {
                    const meta = categoryMeta('expense', c.category);
                    const active = category === c.category;
                    return (
                      <Tappable key={c.category} onPress={() => setCategory(active ? null : c.category)} scaleTo={0.98}>
                        <View style={styles.catRow}>
                          <View style={[styles.catIcon, { backgroundColor: meta.tint }]}>
                            <Ionicons name={meta.icon} size={16} color={meta.color} />
                          </View>
                          <Text variant="small" style={{ flex: 1, fontFamily: active ? 'Nunito_900Black' : 'Nunito_700Bold' }}>
                            {meta.label}
                            <Text variant="caption" color={colors.muted}>{`  ·  ${c.count}`}</Text>
                          </Text>
                          <Text variant="small" style={{ fontFamily: 'Nunito_800ExtraBold' }}>
                            {money(c.total)}
                          </Text>
                        </View>
                        <ProgressBar value={c.total / maxCat} color={meta.color} height={6} style={{ marginTop: 6, marginLeft: 40 }} />
                      </Tappable>
                    );
                  })}
                </View>
              </Card>
            ) : null}
          </Animated.View>
        ) : null}

        <View style={styles.filterRow}>
          {(['all', 'expense', 'income'] as const).map((t) => (
            <Chip key={t} size="sm" label={t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'} selected={type === t} onPress={() => setType(t)} />
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingHorizontal: 20, marginBottom: 8 }}>
          {EXPENSE_CATEGORIES.map((c) => (
            <Chip
              key={c}
              size="sm"
              icon={EXPENSE_META[c].icon}
              color={EXPENSE_META[c].color}
              label={EXPENSE_META[c].label}
              selected={category === c}
              onPress={() => setCategory(category === c ? null : c)}
            />
          ))}
        </ScrollView>

        {isLoading ? (
          <View style={{ gap: 10, marginTop: 10 }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={52} />
            ))}
          </View>
        ) : error ? (
          <ErrorState message={(error as Error).message} onRetry={refetch} />
        ) : !groups.length ? (
          <EmptyState
            compact
            title={category || type !== 'all' ? 'Nothing matches' : 'No transactions here yet'}
            body="Add one with the + button, import a statement, or just tell Nemo what you spent."
            actionLabel="Add a transaction"
            onAction={() => router.push('/transaction')}
          />
        ) : (
          groups.map((g, i) => (
            <Animated.View key={g.day} entering={FadeInDown.delay(Math.min(i, 6) * 40)}>
              <View style={styles.dayHeader}>
                <Text variant="label" color={colors.muted}>
                  {g.label}
                </Text>
                <Text variant="caption" color={colors.muted}>
                  {g.net >= 0 ? '+' : ''}
                  {money(g.net)}
                </Text>
              </View>
              <Card padded={false} style={{ paddingHorizontal: 14, paddingVertical: 4 }}>
                {g.items.map((t) => (
                  <TransactionRow key={t.id} tx={t} onPress={() => router.push({ pathname: '/transaction', params: { id: t.id } })} />
                ))}
              </Card>
            </Animated.View>
          ))
        )}
      </Screen>

      <Tappable onPress={() => router.push('/transaction')} style={styles.fab} accessibilityLabel="Add transaction" scaleTo={0.9}>
        <Ionicons name="add" size={30} color={colors.white} />
      </Tappable>
    </View>
  );
}

function groupByDay(txs: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  for (const t of txs) {
    const day = t.date.slice(0, 10);
    map.set(day, [...(map.get(day) ?? []), t]);
  }
  return Array.from(map.entries()).map(([day, items]) => ({
    day,
    label: relativeDay(items[0].date),
    items,
    net: items.reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0),
  }));
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', gap: 12, marginVertical: 16 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 20, marginBottom: 10 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 8, paddingHorizontal: 4 },
  fab: {
    position: 'absolute',
    right: 22,
    bottom: 112,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.glow,
  },
});

