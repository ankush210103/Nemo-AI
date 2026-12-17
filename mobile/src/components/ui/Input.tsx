import { Ionicons } from '@expo/vector-icons';
import { forwardRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import { currencySymbol } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';
import { Text } from './Text';

interface Props extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string | null;
  icon?: ComponentProps<typeof Ionicons>['name'];
  left?: ReactNode;
  right?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

export const Input = forwardRef<TextInputInstance, Props>(function Input(
  { label, hint, error, icon, left, right, containerStyle, style, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={containerStyle}>
      {label ? (
        <Text variant="caption" color={colors.inkSoft} style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.field, focused && styles.focused, error ? styles.errored : null]}>
        {icon ? <Ionicons name={icon} size={18} color={focused ? colors.primary : colors.muted} /> : null}
        {left}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, style]}
        />
        {right}
      </View>
      {error ? (
        <Text variant="caption" color={colors.coral} style={styles.below}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" color={colors.muted} style={styles.below}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

interface MoneyProps extends Omit<Props, 'value' | 'onChangeText' | 'left'> {
  value: number | null | undefined;
  onChangeValue: (n: number) => void;
}

/** Numeric money field with a currency prefix and live digit grouping. */
export function MoneyInput({ value, onChangeValue, style, ...rest }: MoneyProps) {
  const display = value ? Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '';
  return (
    <Input
      {...rest}
      keyboardType="decimal-pad"
      value={display}
      placeholder={rest.placeholder ?? '0'}
      onChangeText={(t) => onChangeValue(Number(t.replace(/[^0-9.]/g, '')) || 0)}
      left={
        <Text variant="h3" color={colors.muted}>
          {currencySymbol()}
        </Text>
      }
      style={[styles.money, style]}
    />
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6, marginLeft: 4 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  focused: { borderColor: colors.primary },
  errored: { borderColor: colors.coral },
  input: {
    flex: 1,
    minWidth: 0, // lets the field shrink inside narrow rows instead of overflowing
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 12,
    // The field's own border shows focus; hide the browser's outline on web.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  below: { marginTop: 6, marginLeft: 4 },
  money: { fontFamily: fonts.heavy, fontSize: 18 },
});
