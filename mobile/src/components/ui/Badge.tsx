import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme/tokens';
import { Text } from './Text';

type Kind = 'estimate' | 'actual' | 'ai' | 'neutral' | 'warning' | 'success';

const kinds: Record<Kind, { bg: string; fg: string; icon?: ComponentProps<typeof Ionicons>['name']; label?: string }> = {
  estimate: { bg: colors.sunSoft, fg: colors.sunInk, icon: 'pencil', label: 'Estimate' },
  actual: { bg: colors.primarySoft, fg: colors.primaryDeep, icon: 'checkmark-circle', label: 'Recorded' },
  ai: { bg: colors.lavenderSoft, fg: colors.lavenderInk, icon: 'sparkles', label: 'Nemo' },
  neutral: { bg: colors.bgDeep, fg: colors.inkSoft },
  warning: { bg: colors.coralSoft, fg: colors.coral, icon: 'alert-circle' },
  success: { bg: colors.primarySoft, fg: colors.primary, icon: 'checkmark-circle' },
};

/**
 * Small label used across the app to say where a number comes from:
 * "Estimate" (entered by you) vs "Recorded" (real transactions) vs "Nemo" (AI).
 */
export function Badge({ kind = 'neutral', label }: { kind?: Kind; label?: string }) {
  const k = kinds[kind];
  return (
    <View style={[styles.badge, { backgroundColor: k.bg }]}>
      {k.icon ? <Ionicons name={k.icon} size={11} color={k.fg} /> : null}
      <Text variant="caption" color={k.fg} style={styles.text}>
        {label ?? k.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  text: { fontSize: 11 },
});
