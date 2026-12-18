import { StyleSheet, View } from 'react-native';
import { Tappable } from '@/components/ui/Pressable';
import { ProgressRing } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { money, moneyShort } from '@/lib/format';
import type { Goal } from '@/lib/types';
import { colors, radius, shadow } from '@/theme/tokens';

export function GoalCard({ goal, onPress, width = 168 }: { goal: Goal; onPress?: () => void; width?: number }) {
  const pct = Math.min(1, goal.savedAmount / goal.targetAmount);
  const done = !!goal.completedAt;
  return (
    <Tappable onPress={onPress} style={[styles.card, { width }, done && styles.done]}>
      <ProgressRing value={pct} size={58} stroke={7} color={done ? colors.sun : colors.primary}>
        <Text style={{ fontSize: 22 }}>{goal.emoji}</Text>
      </ProgressRing>
      <Text variant="title" numberOfLines={1} style={{ marginTop: 10 }}>
        {goal.name}
      </Text>
      <Text variant="caption" color={colors.muted}>
        {done ? 'Reached! 🎉' : `${moneyShort(goal.savedAmount)} of ${money(goal.targetAmount)}`}
      </Text>
      <View style={[styles.pct, { backgroundColor: done ? colors.sunSoft : colors.primarySoft }]}>
        <Text variant="caption" color={done ? colors.sunInk : colors.primaryDeep}>
          {Math.round(pct * 100)}%
        </Text>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, ...shadow.soft },
  done: { borderColor: colors.sunLine },
  pct: { position: 'absolute', top: 14, right: 14, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
});
