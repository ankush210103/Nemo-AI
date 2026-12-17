import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { haptic } from '@/lib/haptics';
import { colors, radius, shadow } from '@/theme/tokens';
import { Tappable } from './Pressable';
import { Text } from './Text';

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

/** Pill segmented control with a sliding thumb. */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segW = width / options.length;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(index * segW, { damping: 18, stiffness: 220 }) }] }));

  return (
    <View style={styles.wrap} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width - 8)}>
      {width > 0 && <Animated.View style={[styles.thumb, { width: segW }, thumb]} />}
      {options.map((o) => (
        <Tappable
          key={o.value}
          hapticOnPress={false}
          scaleTo={0.96}
          onPress={() => {
            haptic.select();
            onChange(o.value);
          }}
          style={styles.seg}
        >
          <Text variant="small" color={o.value === value ? colors.ink : colors.muted} style={{ fontFamily: 'Nunito_800ExtraBold' }}>
            {o.label}
          </Text>
        </Tappable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: colors.bgDeep, borderRadius: radius.pill, padding: 4 },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.pill, backgroundColor: colors.surface, ...shadow.soft },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 9 },
});
