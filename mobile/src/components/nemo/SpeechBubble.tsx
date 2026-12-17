import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';
import type { Mood } from '@/lib/types';
import { colors, radius, shadow } from '@/theme/tokens';
import { Nemo } from './Nemo';

interface Props {
  children: ReactNode;
  mood?: Mood;
  size?: number;
  talking?: boolean;
  listening?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Nemo next to a speech bubble — the standard way Nemo "says" something in the UI. */
export function NemoSays({ children, mood = 'happy', size = 72, talking, listening, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <Nemo size={size} mood={mood} talking={talking} listening={listening} />
      <Animated.View entering={FadeInUp.springify().damping(14)} style={styles.bubble}>
        <View style={styles.tail} />
        {typeof children === 'string' ? <Text variant="body">{children}</Text> : children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderTopLeftRadius: 6,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.soft,
  },
  tail: {
    position: 'absolute',
    left: -6,
    top: 14,
    width: 12,
    height: 12,
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
    transform: [{ rotate: '45deg' }],
  },
});
