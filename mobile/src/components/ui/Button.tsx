import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius, shadow } from '@/theme/tokens';
import { Tappable } from './Pressable';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: ComponentProps<typeof Ionicons>['name'];
  iconRight?: ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
  disabled?: boolean;
  size?: 'md' | 'lg' | 'sm';
  style?: StyleProp<ViewStyle>;
}

const palette: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.white },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.line },
  ghost: { bg: 'transparent', fg: colors.primaryDeep },
  danger: { bg: colors.coralSoft, fg: colors.coral },
  dark: { bg: colors.ink, fg: colors.white },
};

export function Button({ title, onPress, variant = 'primary', icon, iconRight, loading, disabled, size = 'lg', style }: Props) {
  const p = palette[variant];
  const height = size === 'lg' ? 56 : size === 'md' ? 48 : 38;
  const inactive = disabled || loading;
  return (
    <Tappable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.base,
        { height, backgroundColor: p.bg, borderColor: p.border ?? 'transparent', paddingHorizontal: size === 'sm' ? 14 : 22 },
        variant === 'primary' && !inactive && shadow.glow,
        inactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 20} color={p.fg} />}
          <Text style={[styles.label, { color: p.fg, fontSize: size === 'sm' ? 14 : 16.5 }]}>{title}</Text>
          {iconRight && <Ionicons name={iconRight} size={size === 'sm' ? 16 : 20} color={p.fg} />}
        </View>
      )}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: fonts.heavy },
  disabled: { opacity: 0.5 },
});
