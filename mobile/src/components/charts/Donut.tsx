import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';
import { colors } from '@/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface DonutSlice {
  key: string;
  value: number;
  color: string;
}

interface Props {
  data: DonutSlice[];
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}

/** Animated donut chart: slices sweep in one after another. Rounded gaps between slices. */
export function Donut({ data, size = 180, stroke = 22, children }: Props) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = data.length > 1 ? 4 : 0;
  const lengths = data.map((d) => (d.value / total) * c);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.bgDeep} strokeWidth={stroke} fill="none" />
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          {data.map((d, i) => (
            <Slice key={d.key} index={i} r={r} c={c} size={size} stroke={stroke} len={Math.max(0, lengths[i] - gap)} start={starts[i]} color={d.color} />
          ))}
        </G>
      </Svg>
      {children}
    </View>
  );
}

function Slice({ index, r, c, size, stroke, len, start, color }: { index: number; r: number; c: number; size: number; stroke: number; len: number; start: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    p.value = withDelay(index * 90, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [len, start, index, p]);
  const props = useAnimatedProps(() => ({ strokeDasharray: [len * p.value, c] }));
  return (
    <AnimatedCircle
      cx={size / 2}
      cy={size / 2}
      r={r}
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="butt"
      fill="none"
      strokeDashoffset={-start}
      animatedProps={props}
    />
  );
}
