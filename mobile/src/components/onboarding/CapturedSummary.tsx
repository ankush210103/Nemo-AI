import { StyleSheet } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';
import { CHALLENGES, EMPLOYMENT, EXPENSE_META, FOCUS_AREAS, FREQUENCY_LABEL, INCOME_META, PLANNED_CATEGORIES } from '@/lib/categories';
import { money } from '@/lib/format';
import type { OnboardingSection } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';
import type { Draft } from './draft';

/** Builds human-readable "facts" Nemo has captured for a section. */
export function capturedFacts(section: OnboardingSection, d: Draft): string[] {
  switch (section) {
    case 'personal':
      return [
        d.name && `Name · ${d.name}`,
        d.ageRange && `Age · ${d.ageRange}`,
        d.employmentStatus && `Work · ${EMPLOYMENT.find((e) => e.key === d.employmentStatus)?.label ?? d.employmentStatus}`,
        d.occupation && `Role · ${d.occupation}`,
      ].filter(Boolean) as string[];
    case 'income':
      return (d.incomes ?? [])
        .filter((i) => i.amount > 0)
        .map((i) => `${INCOME_META[i.source]?.label ?? 'Income'} · ${money(i.amount)} ${FREQUENCY_LABEL[i.frequency]?.toLowerCase() ?? ''}`);
    case 'expenses':
      return PLANNED_CATEGORIES.filter((c) => (d.plannedExpenses?.[c] ?? 0) > 0).map(
        (c) => `${EXPENSE_META[c].label} · ${money(d.plannedExpenses?.[c])}`,
      );
    case 'savings':
      return [
        d.currentSavings != null && d.currentSavings > 0 && `Savings · ${money(d.currentSavings)}`,
        d.totalDebt != null && d.totalDebt > 0 && `Debt · ${money(d.totalDebt)}`,
        d.monthlyDebtPayment != null && d.monthlyDebtPayment > 0 && `EMIs · ${money(d.monthlyDebtPayment)}/mo`,
        d.otherCommitments != null && d.otherCommitments > 0 && `Commitments · ${money(d.otherCommitments)}/mo`,
      ].filter(Boolean) as string[];
    case 'goals':
      return [
        ...(d.focusAreas ?? []).map((f) => {
          const meta = FOCUS_AREAS.find((x) => x.key === f);
          return meta ? `${meta.emoji} ${meta.label}` : f;
        }),
        ...(d.challenges ?? []).map((c) => `Hard: ${CHALLENGES.find((x) => x.key === c)?.label ?? c}`),
      ];
  }
}

export function CapturedSummary({ section, draft }: { section: OnboardingSection; draft: Draft }) {
  const facts = capturedFacts(section, draft);
  if (!facts.length) return null;
  return (
    <Animated.View entering={FadeInDown} style={styles.wrap}>
      {facts.map((f, i) => (
        <Animated.View key={f} entering={ZoomIn.delay(i * 70).springify()} style={styles.fact}>
          <Text variant="caption" color={colors.primaryDeep}>
            ✓ {f}
          </Text>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fact: { backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
});

