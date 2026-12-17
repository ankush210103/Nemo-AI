import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Nemo } from '@/components/nemo/Nemo';
import type { Mood } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';
import { Button } from './Button';
import { Text } from './Text';

interface EmptyProps {
  title: string;
  body?: string;
  mood?: Mood;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({ title, body, mood = 'curious', actionLabel, onAction, compact }: EmptyProps) {
  return (
    <View style={[styles.empty, compact && { paddingVertical: 16 }]}>
      <Nemo size={compact ? 80 : 120} mood={mood} />
      <Text variant="h3" align="center" style={{ marginTop: 12 }}>
        {title}
      </Text>
      {body ? (
        <Text variant="small" color={colors.inkSoft} align="center" style={{ marginTop: 6, maxWidth: 280 }}>
          {body}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} size="md" style={{ marginTop: 16 }} />
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.empty}>
      <Nemo size={110} mood="worried" />
      <Text variant="h3" align="center" style={{ marginTop: 12 }}>
        Oops, something slipped
      </Text>
      <Text variant="small" color={colors.inkSoft} align="center" style={{ marginTop: 6, maxWidth: 290 }}>
        {message}
      </Text>
      {onRetry ? <Button title="Try again" icon="refresh" onPress={onRetry} size="md" style={{ marginTop: 16 }} /> : null}
    </View>
  );
}

/** Shimmering placeholder block for loading states. */
export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: DimensionValue; style?: StyleProp<ViewStyle> }) {
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height, width, borderRadius: radius.md, backgroundColor: colors.bgDeep }, anim, style]} />;
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 20 },
});
