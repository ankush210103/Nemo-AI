import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Input, MoneyInput } from '@/components/ui/Input';
import { Tappable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import {
  AGE_RANGES,
  CHALLENGES,
  EMPLOYMENT,
  EXPENSE_META,
  FOCUS_AREAS,
  FREQUENCY_LABEL,
  INCOME_META,
  INCOME_SOURCES,
  PLANNED_CATEGORIES,
  type PayFrequency,
} from '@/lib/categories';
import { money, setCurrency } from '@/lib/format';
import type { Income, OnboardingSection } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';
import type { Draft } from './draft';

interface FormProps {
  draft: Draft;
  update: (patch: Draft) => void;
}

function Question({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={{ marginBottom: 10, marginTop: 18 }}>
      <Text variant="title">{title}</Text>
      {hint ? (
        <Text variant="small" color={colors.muted}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => <View style={styles.wrap}>{children}</View>;

export function PersonalForm({ draft, update }: FormProps) {
  return (
    <View>
      <Input label="What should Nemo call you?" value={draft.name ?? ''} onChangeText={(name) => update({ name })} placeholder="Your first name" autoCapitalize="words" icon="happy-outline" />
      <Question title="Age range" />
      <Wrap>
        {AGE_RANGES.map((a) => (
          <Chip key={a} label={a} selected={draft.ageRange === a} onPress={() => update({ ageRange: a })} />
        ))}
      </Wrap>
      <Question title="Work" />
      <Wrap>
        {EMPLOYMENT.map((e) => (
          <Chip key={e.key} label={e.label} selected={draft.employmentStatus === e.key} onPress={() => update({ employmentStatus: e.key })} />
        ))}
      </Wrap>
      {draft.employmentStatus === 'employed' || draft.employmentStatus === 'self-employed' ? (
        <Animated.View entering={FadeInDown}>
          <Input containerStyle={{ marginTop: 16 }} label="Occupation (optional)" value={draft.occupation ?? ''} onChangeText={(occupation) => update({ occupation })} placeholder="e.g. Product designer" icon="briefcase-outline" />
        </Animated.View>
      ) : null}
      <Question title="Currency" />
      <Wrap>
        {(['INR', 'USD', 'EUR', 'GBP'] as const).map((c) => (
          <Chip
            key={c}
            label={{ INR: '₹ INR', USD: '$ USD', EUR: '€ EUR', GBP: '£ GBP' }[c]}
            selected={(draft.currency ?? 'INR') === c}
            onPress={() => {
              setCurrency(c);
              update({ currency: c });
            }}
          />
        ))}
      </Wrap>
    </View>
  );
}

export function IncomeForm({ draft, update }: FormProps) {
  const incomes: Income[] = draft.incomes?.length ? draft.incomes : [{ source: 'salary', amount: 0, frequency: 'monthly', isPrimary: true }];
  const setIncome = (idx: number, patch: Partial<Income>) => update({ incomes: incomes.map((i, n) => (n === idx ? { ...i, ...patch } : i)) });
  const add = () => update({ incomes: [...incomes, { source: 'freelance', amount: 0, frequency: 'monthly' }] });
  const remove = (idx: number) => update({ incomes: incomes.filter((_, n) => n !== idx) });

  return (
    <View>
      {incomes.map((inc, idx) => (
        <Animated.View key={idx} entering={FadeInDown} layout={LinearTransition}>
          <Card style={{ marginBottom: 14 }}>
            <View style={styles.rowBetween}>
              <Text variant="label" color={colors.primaryDeep}>
                {idx === 0 ? 'Main income' : `Extra income ${idx}`}
              </Text>
              {idx > 0 ? (
                <Tappable onPress={() => remove(idx)} accessibilityLabel="Remove income">
                  <Ionicons name="close-circle" size={22} color={colors.muted} />
                </Tappable>
              ) : null}
            </View>
            <MoneyInput containerStyle={{ marginTop: 10 }} value={inc.amount} onChangeValue={(amount) => setIncome(idx, { amount })} placeholder="Amount after tax" />
            <Text variant="caption" color={colors.inkSoft} style={{ marginTop: 14, marginBottom: 8 }}>
              How often?
            </Text>
            <Wrap>
              {(Object.keys(FREQUENCY_LABEL) as PayFrequency[]).map((f) => (
                <Chip key={f} size="sm" label={FREQUENCY_LABEL[f]} selected={inc.frequency === f} onPress={() => setIncome(idx, { frequency: f })} />
              ))}
            </Wrap>
            <Text variant="caption" color={colors.inkSoft} style={{ marginTop: 14, marginBottom: 8 }}>
              Source
            </Text>
            <Wrap>
              {INCOME_SOURCES.map((s) => (
                <Chip key={s} size="sm" icon={INCOME_META[s].icon} label={INCOME_META[s].label} selected={inc.source === s} onPress={() => setIncome(idx, { source: s })} />
              ))}
            </Wrap>
          </Card>
        </Animated.View>
      ))}
      <Tappable onPress={add} style={styles.addRow}>
        <Ionicons name="add-circle" size={22} color={colors.primary} />
        <Text variant="title" color={colors.primaryDeep}>
          Add another income
        </Text>
      </Tappable>
    </View>
  );
}

export function ExpensesForm({ draft, update }: FormProps) {
  const planned = draft.plannedExpenses ?? {};
  const total = PLANNED_CATEGORIES.reduce((sum, c) => sum + (planned[c] ?? 0), 0);
  return (
    <View>
      <Card tone="mint" style={{ marginBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="small" color={colors.primaryDeep}>
          Monthly total so far
        </Text>
        <Text variant="h3" color={colors.primaryDeep}>
          {money(total)}
        </Text>
      </Card>
      {PLANNED_CATEGORIES.map((c, i) => {
        const meta = EXPENSE_META[c];
        return (
          <Animated.View key={c} entering={FadeInDown.delay(i * 30)} style={styles.expenseRow}>
            <View style={[styles.catIcon, { backgroundColor: meta.tint }]}>
              <Ionicons name={meta.icon} size={20} color={meta.color} />
            </View>
            <Text variant="title" style={{ flex: 1 }}>
              {meta.label}
            </Text>
            <MoneyInput
              containerStyle={{ width: 150 }}
              value={planned[c]}
              onChangeValue={(v) => update({ plannedExpenses: { ...planned, [c]: v } })}
              style={{ fontSize: 16, textAlign: 'right' }}
            />
          </Animated.View>
        );
      })}
      <Text variant="caption" color={colors.muted} style={{ marginTop: 8 }}>
        Rough numbers are perfect — you can fine-tune anytime. Loan EMIs go in the next step.
      </Text>
    </View>
  );
}

export function SavingsForm({ draft, update }: FormProps) {
  return (
    <View style={{ gap: 16 }}>
      <MoneyInput label="Current savings (all accounts)" value={draft.currentSavings} onChangeValue={(currentSavings) => update({ currentSavings })} hint="Your safety cushion. A rough figure is fine." />
      <MoneyInput label="Total debt outstanding" value={draft.totalDebt} onChangeValue={(totalDebt) => update({ totalDebt })} hint="Loans, credit card balance — skip if none." />
      <MoneyInput label="Monthly debt repayments (EMIs)" value={draft.monthlyDebtPayment} onChangeValue={(monthlyDebtPayment) => update({ monthlyDebtPayment })} />
      <MoneyInput label="Other regular commitments" value={draft.otherCommitments} onChangeValue={(otherCommitments) => update({ otherCommitments })} hint="e.g. money sent home, insurance, SIPs" />
    </View>
  );
}

export function GoalsForm({ draft, update }: FormProps) {
  const toggle = (key: 'focusAreas' | 'challenges', v: string) => {
    const list = draft[key] ?? [];
    update({ [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
  };
  return (
    <View>
      <Question title="What would you love to achieve?" hint="Pick as many as you like" />
      <View style={styles.grid}>
        {FOCUS_AREAS.map((f) => {
          const on = draft.focusAreas?.includes(f.key);
          return (
            <Tappable key={f.key} onPress={() => toggle('focusAreas', f.key)} style={[styles.goalTile, on && styles.goalTileOn]}>
              <Text style={{ fontSize: 26 }}>{f.emoji}</Text>
              <Text variant="small" style={{ marginTop: 6, fontFamily: 'Nunito_800ExtraBold' }} color={on ? colors.primaryDeep : colors.ink}>
                {f.label}
              </Text>
              {on ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={styles.check} /> : null}
            </Tappable>
          );
        })}
      </View>
      <Question title="What feels hardest right now?" hint="This helps Nemo focus" />
      <Wrap>
        {CHALLENGES.map((c) => (
          <Chip key={c.key} label={c.label} color={colors.lavender} selected={draft.challenges?.includes(c.key)} onPress={() => toggle('challenges', c.key)} />
        ))}
      </Wrap>
    </View>
  );
}

export const SECTION_FORMS: Record<OnboardingSection, (p: FormProps) => React.JSX.Element> = {
  personal: PersonalForm,
  income: IncomeForm,
  expenses: ExpensesForm,
  savings: SavingsForm,
  goals: GoalsForm,
};

/** Validation for "Continue": returns an error message, or null when the section is good to save. */
export function sectionError(section: OnboardingSection, d: Draft): string | null {
  switch (section) {
    case 'personal':
      return d.name?.trim() ? null : 'Tell Nemo what to call you.';
    case 'income':
      return (d.incomes ?? []).some((i) => i.amount > 0) ? null : 'Add at least one income amount.';
    case 'expenses':
      return Object.values(d.plannedExpenses ?? {}).some((v) => (v ?? 0) > 0) ? null : 'Add at least one monthly expense.';
    case 'goals':
      return d.focusAreas?.length ? null : 'Pick at least one goal.';
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 8 },
  expenseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  catIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalTile: {
    width: '48%',
    flexGrow: 1,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    minHeight: 96,
  },
  goalTileOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  check: { position: 'absolute', top: 10, right: 10 },
});
