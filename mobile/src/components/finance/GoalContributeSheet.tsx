import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Nemo } from '@/components/nemo/Nemo';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Confetti } from '@/components/ui/Confetti';
import { MoneyInput } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useInvalidateFinance } from '@/hooks/queries';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import type { Goal } from '@/lib/types';
import { colors } from '@/theme/tokens';

/** Quick "add money to goal" sheet with a celebration when the goal is reached. */
export function GoalContributeSheet({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const [amount, setAmount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const invalidate = useInvalidateFinance();
  const toast = useToast();

  const remaining = goal ? Math.max(0, goal.targetAmount - goal.savedAmount) : 0;
  const quick = [500, 1000, 5000].filter((q) => q < remaining);

  const close = () => {
    setAmount(0);
    setCelebrate(false);
    onClose();
  };

  const save = async () => {
    if (!goal || !amount) return;
    setSaving(true);
    try {
      const res = await api.contribute(goal.id, amount);
      await invalidate();
      if (res.justCompleted) {
        haptic.success();
        setCelebrate(true);
        setTimeout(close, 2600);
      } else {
        toast(`${money(amount)} added to ${goal.name}`);
        close();
      }
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={!!goal} onClose={close} title={goal ? `${goal.emoji} Add to ${goal.name}` : undefined}>
      {goal ? (
        celebrate ? (
          <View style={styles.celebrate}>
            <Nemo size={140} mood="celebrating" />
            <Text variant="h2" align="center" style={{ marginTop: 10 }}>
              Goal reached! 🎉
            </Text>
            <Text variant="small" color={colors.inkSoft} align="center">
              {goal.name} is fully funded. I’m so proud of you.
            </Text>
            <Confetti />
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            <Text variant="small" color={colors.muted}>
              {money(goal.savedAmount)} saved · {money(remaining)} to go
            </Text>
            <MoneyInput value={amount} onChangeValue={setAmount} autoFocus />
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {quick.map((q) => (
                <Chip key={q} label={`+${money(q)}`} onPress={() => setAmount(q)} selected={amount === q} />
              ))}
              {remaining > 0 ? <Chip label={`All ${money(remaining)}`} onPress={() => setAmount(remaining)} selected={amount === remaining} color={colors.sun} /> : null}
            </View>
            <Button title="Add money" onPress={save} loading={saving} disabled={!amount} />
          </View>
        )
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  celebrate: { alignItems: 'center', paddingVertical: 10, minHeight: 280 },
});
