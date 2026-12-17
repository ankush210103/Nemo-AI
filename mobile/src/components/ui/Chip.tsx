import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { haptic } from '@/lib/haptics';
import { colors, radius } from '@/theme/tokens';
import { Tappable } from './Pressable';
import { Text } from './Text';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
  emoji?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
}

/** Selectable pill used for quick choices, filters and suggestions. */
export function Chip({ label, selected, onPress, icon, emoji, color = colors.primary, style, size = 'md' }: Props) {
  return (
    <Tappable
      hapticOnPress={false}
      onPress={() => {
        haptic.select();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        size === 'sm' && styles.sm,
        selected ? { backgroundColor: color, borderColor: color } : styles.idle,
        style,
      ]}
    >
      {emoji ? <Text variant="small">{emoji}</Text> : null}
      {icon ? <Ionicons name={icon} size={size === 'sm' ? 14 : 16} color={selected ? colors.white : color} /> : null}
      <Text variant={size === 'sm' ? 'caption' : 'small'} color={selected ? colors.white : colors.ink} style={styles.label}>
        {label}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  sm: { paddingHorizontal: 11, paddingVertical: 6 },
  idle: { backgroundColor: colors.surface, borderColor: colors.line },
  label: { fontFamily: 'Nunito_700Bold' },
});
