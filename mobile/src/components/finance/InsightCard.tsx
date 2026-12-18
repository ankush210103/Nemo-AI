import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { Insight } from '@/lib/types';
import { colors } from '@/theme/tokens';

const TONE = {
  positive: { tone: 'mint', icon: 'leaf', color: colors.primaryDeep },
  warning: { tone: 'coral', icon: 'alert-circle', color: colors.coral },
  info: { tone: 'lavender', icon: 'bulb', color: colors.lavenderInk },
} as const;

const ALIASES: Record<string, string> = { '/budget': '/plan', '/goals': '/plan' };

export function openInsightRoute(route: string) {
  router.push((ALIASES[route] ?? route) as never);
}

export function InsightCard({ insight }: { insight: Insight }) {
  const t = TONE[insight.tone];
  return (
    <Card tone={t.tone} onPress={insight.action ? () => openInsightRoute(insight.action!.route) : undefined} style={styles.card}>
      <Ionicons name={t.icon} size={20} color={t.color} />
      <View style={{ flex: 1 }}>
        <Text variant="title">{insight.title}</Text>
        <Text variant="small" color={colors.inkSoft} style={{ marginTop: 2 }}>
          {insight.body}
        </Text>
        {insight.action ? (
          <Text variant="caption" color={t.color} style={{ marginTop: 8 }}>
            {insight.action.label.toUpperCase()} →
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
});
