import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow } from '@/theme/tokens';
import { Tappable } from './Pressable';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tone?: 'default' | 'mint' | 'sun' | 'lavender' | 'coral' | 'ink';
  padded?: boolean;
}

const tones = {
  default: { backgroundColor: colors.surface, borderColor: colors.line },
  mint: { backgroundColor: colors.primarySoft, borderColor: colors.mintLine },
  sun: { backgroundColor: colors.sunSoft, borderColor: colors.sunLine },
  lavender: { backgroundColor: colors.lavenderSoft, borderColor: colors.lavenderLine },
  coral: { backgroundColor: colors.coralSoft, borderColor: colors.coralLine },
  ink: { backgroundColor: colors.ink, borderColor: colors.ink },
};

export function Card({ children, style, onPress, tone = 'default', padded = true }: Props) {
  const content = [styles.card, tones[tone], padded && styles.padded, tone === 'default' && shadow.soft, style];
  if (onPress) {
    return (
      <Tappable onPress={onPress} style={content} scaleTo={0.98}>
        {children}
      </Tappable>
    );
  }
  return <View style={content}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1 },
  padded: { padding: 18 },
});
