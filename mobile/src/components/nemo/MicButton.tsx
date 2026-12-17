import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Tappable } from '@/components/ui/Pressable';
import { colors, shadow } from '@/theme/tokens';

interface Props {
  recording: boolean;
  busy?: boolean;
  level?: number; // 0..1 live mic level
  onPress: () => void;
  size?: number;
}

/** Big round mic button whose halo breathes with your voice while recording. */
export function MicButton({ recording, busy, level = 0, onPress, size = 84 }: Props) {
  const halo = useSharedValue(0);
  useEffect(() => {
    halo.value = recording ? withSpring(level, { damping: 12, stiffness: 180 }) : withTiming(0);
  }, [level, recording, halo]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + halo.value * 0.55 }],
    opacity: recording ? 0.25 + halo.value * 0.3 : 0,
  }));

  return (
    <View style={{ width: size * 1.6, height: size * 1.6, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[styles.halo, { width: size, height: size, borderRadius: size }, haloStyle]} />
      <Tappable
        onPress={onPress}
        disabled={busy}
        scaleTo={0.92}
        accessibilityLabel={recording ? 'Stop recording' : 'Start talking'}
        style={[
          styles.button,
          { width: size, height: size, borderRadius: size, backgroundColor: recording ? colors.coral : colors.primary },
          shadow.glow,
        ]}
      >
        {busy ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Ionicons name={recording ? 'stop' : 'mic'} size={size * 0.4} color={colors.white} />
        )}
      </Tappable>
    </View>
  );
}

const styles = StyleSheet.create({
  halo: { position: 'absolute', backgroundColor: colors.primary },
  button: { alignItems: 'center', justifyContent: 'center' },
});
