import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';
import { colors } from '@/theme/tokens';
import { Nemo } from './Nemo';

const MIN_DURATION = 2100;

/**
 * The opening moment: Nemo pops in, waves hello and the brand settles in.
 * Stays up until both the minimum duration has passed and the app is `ready`.
 */
export function AnimatedSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setElapsed(true), MIN_DURATION);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (elapsed && ready) onDone();
  }, [elapsed, ready, onDone]);

  return (
    <Animated.View exiting={FadeOut.duration(350)} style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#CDEBFA', colors.bg, colors.white]} style={styles.root}>
        <Animated.View entering={ZoomIn.springify().damping(9).delay(150)}>
          <Nemo size={190} mood="happy" waving />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(650).springify()} style={{ alignItems: 'center' }}>
          <Text variant="display" style={styles.brand}>
            nemo
          </Text>
          <Text variant="body" color={colors.inkSoft}>
            Your money, made friendly.
          </Text>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(1200)} style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i === 1 && { backgroundColor: colors.sun }, i === 2 && { backgroundColor: colors.lavender }]} />
          ))}
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  brand: { fontSize: 52, lineHeight: 58, color: colors.primaryDeep, letterSpacing: -1.5 },
  dots: { position: 'absolute', bottom: 70, flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
