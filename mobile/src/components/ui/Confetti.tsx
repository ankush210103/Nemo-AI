import { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors } from '@/theme/tokens';

const { width: W, height: H } = Dimensions.get('window');
const PALETTE = [colors.primary, colors.sun, colors.lavender, colors.coral, colors.sky, colors.nemoLight];

/** A short burst of confetti. Mount it (e.g. with a changing `key`) to play once. */
export function Confetti({ count = 46 }: { count?: number }) {
  const [pieces] = useState(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * W,
        drift: (Math.random() - 0.5) * 160,
        delay: Math.random() * 300,
        size: 6 + Math.random() * 7,
        color: PALETTE[i % PALETTE.length],
        spin: (Math.random() - 0.5) * 900,
        round: Math.random() > 0.6,
      })),
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <Piece key={p.id} {...p} />
      ))}
    </View>
  );
}

function Piece({ x, drift, delay, size, color, spin, round }: { x: number; drift: number; delay: number; size: number; color: string; spin: number; round: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }));
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateX: x + drift * t.value },
      { translateY: -40 + t.value * (H * 0.9) },
      { rotate: `${spin * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', width: size, height: round ? size : size * 0.5, borderRadius: round ? size : 2, backgroundColor: color },
        style,
      ]}
    />
  );
}
