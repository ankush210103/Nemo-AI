import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useInvalidateFinance, useTransactions } from '@/hooks/queries';
import { api } from '@/lib/api';
import { EXPENSE_CATEGORIES, EXPENSE_META, INCOME_META, INCOME_SOURCES } from '@/lib/categories';
import { currencySymbol, longDate } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { presentAlerts } from '@/lib/notifications';
import type { Transaction } from '@/lib/types';
import { colors, fonts, radius } from '@/theme/tokens';

const DAY = 86_400_000;

export default function TransactionEditor() {
  const { id, type } = useLocalSearchParams<{ id?: string; type?: 'income' | 'expense' }>();
  const { data: all, isLoading } = useTransactions();
  if (id && isLoading) {
    return (
      <Screen>
        <Header title="Edit transaction" />
        <Skeleton height={300} />
      </Screen>
    );
  }
  const existing = id ? all?.find((t) => t.id === id) : undefined;
  return <TransactionForm key={existing?.id ?? 'new'} existing={existing} initialType={type} />;
}

function TransactionForm({ existing, initialType }: { existing?: Transaction; initialType?: 'income' | 'expense' }) {
  const invalidate = useInvalidateFinance();
  const toast = useToast();

  const [type, setType] = useState<'expense' | 'income'>(existing?.type ?? initialType ?? 'expense');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [category, setCategory] = useState<string>(existing?.category ?? (initialType === 'income' ? 'salary' : 'groceries'));
  const [description, setDescription] = useState(existing?.description ?? '');
  const [date, setDate] = useState(() => (existing ? new Date(existing.date) : new Date()));
  const [today] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchType = (t: 'expense' | 'income') => {
    setType(t);
    setCategory(t === 'income' ? 'salary' : 'groceries');
  };

  const save = async () => {
    const value = Number(amount.replace(/[^0-9.]/g, ''));
    if (!value) {
      haptic.warning();
      return setError('Enter an amount.');
    }
    setSaving(true);
    setError(null);
    try {
      const body = { type, amount: value, category, description: description.trim(), date: date.toISOString() };
      const res = existing ? await api.updateTransaction(existing.id, body) : await api.addTransaction(body);
      await invalidate();
      presentAlerts(res.alerts);
      toast(existing ? 'Updated' : type === 'income' ? 'Income added' : 'Expense added');
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete transaction?', 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.deleteTransaction(existing!.id);
          await invalidate();
          toast('Deleted');
          router.back();
        },
      },
    ]);

  const options = type === 'income' ? INCOME_SOURCES : EXPENSE_CATEGORIES;
  const yesterday = new Date(today.getTime() - DAY);
  const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

  return (
    <Screen
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {existing ? <Button variant="danger" icon="trash" title="" onPress={remove} style={{ width: 56, paddingHorizontal: 0 }} /> : null}
          <Button style={{ flex: 1 }} title={existing ? 'Save changes' : type === 'income' ? 'Add income' : 'Add expense'} loading={saving} onPress={save} />
        </View>
      }
    >
      <Header title={existing ? 'Edit transaction' : 'New transaction'} />
      <Segmented
        value={type}
        onChange={switchType}
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
      />

      <View style={styles.amountBox}>
        <Text variant="h1" color={colors.muted}>
          {currencySymbol()}
        </Text>
        <TextInput
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
          placeholder="0"
          placeholderTextColor={colors.line}
          keyboardType="decimal-pad"
          autoFocus={!existing}
          style={[styles.amount, { color: type === 'income' ? colors.primaryDeep : colors.ink }]}
          accessibilityLabel="Amount"
        />
      </View>
      {error ? (
        <Text variant="small" color={colors.coral} align="center" style={{ marginTop: -8, marginBottom: 8 }}>
          {error}
        </Text>
      ) : null}

      <Text variant="label" color={colors.muted} style={styles.label}>
        {type === 'income' ? 'Source' : 'Category'}
      </Text>
      <View style={styles.grid}>
        {options.map((c) => {
          const meta = type === 'income' ? INCOME_META[c as keyof typeof INCOME_META] : EXPENSE_META[c as keyof typeof EXPENSE_META];
          const on = category === c;
          return (
            <Tappable key={c} onPress={() => setCategory(c)} style={[styles.tile, on && { borderColor: meta.color, backgroundColor: meta.tint }]}>
              <Ionicons name={meta.icon} size={22} color={meta.color} />
              <Text variant="caption" color={on ? colors.ink : colors.inkSoft} numberOfLines={1}>
                {meta.label}
              </Text>
            </Tappable>
          );
        })}
      </View>

      <Input label="Note (optional)" value={description} onChangeText={setDescription} placeholder={type === 'income' ? 'e.g. December salary' : 'e.g. Weekly groceries'} containerStyle={{ marginTop: 18 }} icon="create-outline" />

      <Text variant="label" color={colors.muted} style={styles.label}>
        Date
      </Text>
      <View style={styles.dates}>
        <Chip label="Today" selected={isSameDay(date, today)} onPress={() => setDate(today)} />
        <Chip label="Yesterday" selected={isSameDay(date, yesterday)} onPress={() => setDate(yesterday)} />
        <View style={styles.stepper}>
          <Tappable onPress={() => setDate(new Date(date.getTime() - DAY))} accessibilityLabel="Previous day">
            <Ionicons name="chevron-back" size={18} color={colors.inkSoft} />
          </Tappable>
          <Text variant="caption">{longDate(date)}</Text>
          <Tappable onPress={() => date.getTime() + DAY <= today.getTime() + DAY / 2 && setDate(new Date(date.getTime() + DAY))} accessibilityLabel="Next day">
            <Ionicons name="chevron-forward" size={18} color={colors.inkSoft} />
          </Tappable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  amountBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginVertical: 22 },
  amount: { fontFamily: fonts.black, fontSize: 52, minWidth: 80, textAlign: 'center', padding: 0 },
  label: { marginTop: 8, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '23%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  dates: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
});
