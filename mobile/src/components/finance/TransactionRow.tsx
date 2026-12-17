import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Tappable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { categoryMeta } from '@/lib/categories';
import { money, relativeDay } from '@/lib/format';
import type { Transaction } from '@/lib/types';
import { colors } from '@/theme/tokens';

const ORIGIN_ICON = { statement: 'document-text', nemo: 'sparkles', manual: null } as const;

export function TransactionRow({ tx, onPress }: { tx: Transaction; onPress?: () => void }) {
  const meta = categoryMeta(tx.type, tx.category);
  const originIcon = ORIGIN_ICON[tx.origin];
  return (
    <Tappable onPress={onPress} disabled={!onPress} scaleTo={0.98} style={styles.row}>
      <View style={[styles.icon, { backgroundColor: meta.tint }]}>
        <Ionicons name={meta.icon} size={19} color={meta.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="title" numberOfLines={1}>
          {tx.description || meta.label}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text variant="caption" color={colors.muted}>
            {relativeDay(tx.date)} · {meta.label}
          </Text>
          {originIcon ? <Ionicons name={originIcon} size={11} color={colors.lavender} /> : null}
        </View>
      </View>
      <Text variant="title" color={tx.type === 'income' ? colors.primaryDeep : colors.ink} style={{ fontFamily: 'Nunito_800ExtraBold' }}>
        {tx.type === 'income' ? '+' : '−'}
        {money(tx.amount)}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
