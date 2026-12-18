import { memo, useEffect, useId } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { haptic } from '@/lib/haptics';
import type { Mood } from '@/lib/types';
import { colors } from '@/theme/tokens';

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface NemoProps {
  size?: number;
  mood?: Mood;
  /** Mouth moves as if speaking (e.g. while text-to-speech plays). */
  talking?: boolean;
  /** Sound rings pulse around Nemo (e.g. while the mic records). */
  listening?: boolean;
  /** Raise and wave the right arm. */
  waving?: boolean;
  /** Gentle idle float. On by default. */
  floating?: boolean;
  /** Disable tap reactions. */
  interactive?: boolean;
  style?: ViewStyle;
}

const CLOSED_EYES: Mood[] = ['proud', 'calm', 'sleepy'];
/** Arms pivot at the shoulder on native; react-native-web doesn't accept transformOrigin on animated views. */
const SHOULDER_PIVOT: ViewStyle = Platform.OS === 'web' ? {} : { transformOrigin: 'top' };

/**
 * Nemo, drawn in SVG so every part can move: blinking eyes, mood-driven brows and mouth,
 * breathing, floating, waving, talking and listening. Tap Nemo for a giggle.
 */
function NemoBase({
  size = 160,
  mood = 'happy',
  talking = false,
  listening = false,
  waving = false,
  floating = true,
  interactive = true,
  style,
}: NemoProps) {
  const s = size / 200;
  // Each instance needs its own gradient id: ids are global on web and would clash between Nemos.
  const gradientId = `nemoBody-${useId().replace(/:/g, '')}`;

  // --- shared values ---------------------------------------------------------------
  const float = useSharedValue(0);
  const breathe = useSharedValue(0);
  const blink = useSharedValue(1);
  const squish = useSharedValue(1);
  const jump = useSharedValue(0);
  const mouthOpen = useSharedValue(0);
  const wave = useSharedValue(0);
  const ring = useSharedValue(0);
  const sparkle = useSharedValue(0);
  const lookX = useSharedValue(0);
  const lookY = useSharedValue(0);

  // Idle float + breathing.
  useEffect(() => {
    if (floating) {
      float.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
    } else {
      cancelAnimation(float);
      float.value = withTiming(0);
    }
    breathe.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [floating, float, breathe]);

  // Random blinking.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(
        () => {
          blink.value = withSequence(withTiming(0.08, { duration: 70 }), withTiming(1, { duration: 130 }));
          loop();
        },
        2200 + Math.random() * 2800,
      );
    };
    loop();
    return () => clearTimeout(timer);
  }, [blink]);

  // Mood reactions: where the eyes look, celebration jumps, sparkles.
  useEffect(() => {
    const look: Partial<Record<Mood, [number, number]>> = {
      thinking: [5, -5],
      curious: [-3, -2],
      worried: [0, 2],
      listening: [0, -2],
    };
    const [x, y] = look[mood] ?? [0, 0];
    lookX.value = withSpring(x);
    lookY.value = withSpring(y);

    if (mood === 'celebrating') {
      jump.value = withRepeat(
        withSequence(withTiming(-14, { duration: 220, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 6 })),
        3,
        false,
      );
    }
    const sparkly = mood === 'celebrating' || mood === 'proud';
    sparkle.value = sparkly ? withRepeat(withTiming(1, { duration: 900 }), -1, true) : withTiming(0);
  }, [mood, lookX, lookY, jump, sparkle]);

  useEffect(() => {
    if (talking) {
      mouthOpen.value = withRepeat(
        withSequence(withTiming(1, { duration: 140 }), withTiming(0.25, { duration: 120 }), withTiming(0.8, { duration: 110 })),
        -1,
        true,
      );
    } else {
      cancelAnimation(mouthOpen);
      mouthOpen.value = withTiming(0, { duration: 120 });
    }
  }, [talking, mouthOpen]);

  useEffect(() => {
    if (waving) {
      wave.value = withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }), -1, true);
    } else {
      cancelAnimation(wave);
      wave.value = withTiming(0);
    }
  }, [waving, wave]);

  useEffect(() => {
    if (listening) ring.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    else {
      cancelAnimation(ring);
      ring.value = 0;
    }
  }, [listening, ring]);

  const tickle = () => {
    if (!interactive) return;
    haptic.tap();
    squish.set(withSequence(withTiming(0.86, { duration: 90 }), withSpring(1, { damping: 4, stiffness: 220 })));
    jump.set(withSequence(withTiming(-10, { duration: 120 }), withSpring(0, { damping: 5 })));
    blink.set(withSequence(withTiming(0.08, { duration: 60 }), withDelay(250, withTiming(1, { duration: 120 }))));
  };

  // --- animated styles / props ---------------------------------------------------------
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: float.value * -6 * s + jump.value * s },
      { scaleX: (1 + breathe.value * 0.018) * (2 - squish.value) },
      { scaleY: (1 - breathe.value * 0.012) * squish.value },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 - float.value * 0.1 + jump.value * 0.01 }],
    opacity: 0.18 - float.value * 0.04,
  }));

  const leftEye = useAnimatedProps(() => ({ cx: 75 + lookX.value, cy: 103 + lookY.value, ry: 15 * blink.value }));
  const rightEye = useAnimatedProps(() => ({ cx: 125 + lookX.value, cy: 103 + lookY.value, ry: 15 * blink.value }));
  const glint = (dx: number, dy: number) =>
    // Glints follow the pupils and hide mid-blink.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedProps(() => ({ cx: dx + lookX.value, cy: dy + lookY.value, opacity: blink.value > 0.5 ? 1 : 0 }));
  const g1 = glint(80, 97);
  const g2 = glint(71, 109);
  const g3 = glint(130, 97);
  const g4 = glint(121, 109);
  const mouthProps = useAnimatedProps(() => ({ ry: 2 + mouthOpen.value * 8 }));

  const rightArmStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${waving ? -150 + wave.value * 40 : -18}deg` }],
  }));
  const leftArmStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${18 + breathe.value * 4}deg` }] }));


  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkle.value,
    transform: [{ scale: 0.7 + sparkle.value * 0.4 }, { rotate: `${sparkle.value * 20}deg` }],
  }));

  const closedEyes = CLOSED_EYES.includes(mood);
  const armW = 26 * s;
  const armH = 40 * s;

  return (
    <Pressable onPress={tickle} disabled={!interactive} style={[{ width: size, height: size }, style]}>
      {/* listening rings */}
      {listening && (
        <>
          <PulseRing size={size} progress={ring} offset={0} />
          <PulseRing size={size} progress={ring} offset={0.5} />
        </>
      )}

      {/* ground shadow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shadow,
          { width: size * 0.5, height: size * 0.07, left: size * 0.25, top: size * 0.92, borderRadius: size },
          shadowStyle,
        ]}
      />

      <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]}>
        {/* arms sit behind the body edge */}
        <Animated.View
          style={[
            styles.arm,
            { width: armW, height: armH, borderRadius: armW, left: 20 * s, top: 112 * s, ...SHOULDER_PIVOT },
            leftArmStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.arm,
            { width: armW, height: armH, borderRadius: armW, left: 154 * s, top: 112 * s, ...SHOULDER_PIVOT },
            rightArmStyle,
          ]}
        />

        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id={gradientId} cx="38%" cy="30%" r="75%">
              <Stop offset="0" stopColor={colors.nemoLight} />
              <Stop offset="0.55" stopColor={colors.nemo} />
              <Stop offset="1" stopColor={colors.nemoDark} />
            </RadialGradient>
          </Defs>

          {/* feet */}
          <Ellipse cx={74} cy={176} rx={17} ry={11} fill={colors.nemoDark} />
          <Ellipse cx={126} cy={176} rx={17} ry={11} fill={colors.nemoDark} />

          {/* body */}
          <Path
            d="M100 26 C150 26 182 62 182 108 C182 150 148 178 100 178 C52 178 18 150 18 108 C18 62 50 26 100 26 Z"
            fill={`url(#${gradientId})`}
          />
          {/* glossy highlight */}
          <Ellipse cx={68} cy={56} rx={22} ry={11} fill="#FFFFFF" opacity={0.55} transform="rotate(-28 68 56)" />
          <Ellipse cx={92} cy={44} rx={5} ry={3} fill="#FFFFFF" opacity={0.45} />

          {/* blush */}
          <Ellipse cx={52} cy={124} rx={14} ry={8.5} fill={colors.blush} opacity={mood === 'worried' ? 0.35 : 0.8} />
          <Ellipse cx={148} cy={124} rx={14} ry={8.5} fill={colors.blush} opacity={mood === 'worried' ? 0.35 : 0.8} />

          <Brows mood={mood} />

          {/* eyes */}
          {closedEyes ? (
            <G stroke="#2B1D1A" strokeWidth={5} strokeLinecap="round" fill="none">
              {mood === 'sleepy' ? (
                <>
                  <Path d="M64 104 L86 104" />
                  <Path d="M114 104 L136 104" />
                </>
              ) : (
                <>
                  <Path d="M63 106 Q75 92 87 106" />
                  <Path d="M113 106 Q125 92 137 106" />
                </>
              )}
            </G>
          ) : (
            <G>
              <AnimatedEllipse rx={13} animatedProps={leftEye} fill="#2B1D1A" />
              <AnimatedEllipse rx={13} animatedProps={rightEye} fill="#2B1D1A" />
              <AnimatedCircle r={4.8} animatedProps={g1} fill="#FFFFFF" />
              <AnimatedCircle r={2.2} animatedProps={g2} fill="#FFFFFF" />
              <AnimatedCircle r={4.8} animatedProps={g3} fill="#FFFFFF" />
              <AnimatedCircle r={2.2} animatedProps={g4} fill="#FFFFFF" />
            </G>
          )}

          {/* mouth */}
          {talking ? (
            <AnimatedEllipse cx={100} cy={132} rx={8} animatedProps={mouthProps} fill="#5A2A27" />
          ) : (
            <Mouth mood={mood} />
          )}

          {mood === 'worried' && (
            <Path d="M160 66 C160 66 152 78 152 83 a8 8 0 0 0 16 0 C168 78 160 66 160 66 Z" fill="#A9D3DC" opacity={0.95} />
          )}
          {mood === 'sleepy' && (
            <G fill={colors.inkSoft} opacity={0.6}>
              <Path d="M150 40 h12 l-12 14 h12" stroke={colors.inkSoft} strokeWidth={3} fill="none" strokeLinejoin="round" />
            </G>
          )}
        </Svg>
      </Animated.View>

      {/* sparkles & sunburst */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sparkleStyle]}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Sparkle x={22} y={40} r={9} />
          <Sparkle x={178} y={150} r={7} />
          <G stroke={colors.sun} strokeWidth={6} strokeLinecap="round">
            <Path d="M170 30 L164 44" />
            <Path d="M188 48 L174 54" />
            <Path d="M190 72 L176 72" />
          </G>
        </Svg>
      </Animated.View>

      {mood === 'thinking' && <ThinkingDots size={size} />}
    </Pressable>
  );
}

function Brows({ mood }: { mood: Mood }) {
  const common = { stroke: '#2B1D1A', strokeWidth: 3.5, strokeLinecap: 'round' as const, fill: 'none' };
  switch (mood) {
    case 'worried':
      return (
        <G {...common}>
          <Path d="M62 80 Q72 72 84 78" />
          <Path d="M116 78 Q128 72 138 80" />
        </G>
      );
    case 'thinking':
      return (
        <G {...common}>
          <Path d="M64 80 Q75 74 86 80" />
          <Path d="M114 74 Q125 68 136 74" />
        </G>
      );
    case 'curious':
      return (
        <G {...common}>
          <Path d="M64 76 Q75 68 86 76" />
          <Path d="M114 80 Q125 76 136 80" />
        </G>
      );
    default:
      return (
        <G {...common}>
          <Path d="M64 80 Q75 72 86 80" />
          <Path d="M114 80 Q125 72 136 80" />
        </G>
      );
  }
}

function Mouth({ mood }: { mood: Mood }) {
  const stroke = { stroke: '#5A2A27', strokeWidth: 4.5, strokeLinecap: 'round' as const, fill: 'none' };
  switch (mood) {
    case 'celebrating':
      return (
        <G>
          <Path d="M84 124 Q100 150 116 124 Z" fill="#5A2A27" />
          <Path d="M92 136 Q100 144 108 136 Q100 132 92 136 Z" fill="#FF8C8C" />
        </G>
      );
    case 'proud':
      return <Path d="M84 124 Q100 142 116 124" {...stroke} />;
    case 'thinking':
      return <Path d="M92 132 Q101 127 110 130" {...stroke} />;
    case 'worried':
      return <Path d="M86 134 Q93 126 100 131 Q107 136 114 128" {...stroke} />;
    case 'curious':
    case 'listening':
      return <Ellipse cx={100} cy={131} rx={5.5} ry={6.5} fill="#5A2A27" />;
    case 'sleepy':
      return <Ellipse cx={100} cy={132} rx={4} ry={3} fill="#5A2A27" />;
    case 'calm':
      return <Path d="M90 128 Q100 135 110 128" {...stroke} />;
    default:
      return <Path d="M88 126 Q100 138 112 126" {...stroke} />;
  }
}

function Sparkle({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <Path
      d={`M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${
        x - r * 0.2
      } ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`}
      fill={colors.sun}
    />
  );
}

type Progress = ReturnType<typeof useSharedValue<number>>;

function PulseRing({ size, progress, offset }: { size: number; progress: Progress; offset: number }) {
  const style = useAnimatedStyle(() => {
    const p = (progress.value + offset) % 1;
    return { opacity: (1 - p) * 0.5, transform: [{ scale: 0.85 + p * 0.55 }] };
  });
  return <Animated.View pointerEvents="none" style={[styles.ring, ringBox(size), style]} />;
}

function ThinkingDots({ size }: { size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(3, { duration: 1200, easing: Easing.linear }), -1, false);
  }, [t]);
  const dotSize = Math.max(5, size * 0.04);
  return (
    <View pointerEvents="none" style={[styles.thinkBubble, { right: -size * 0.04, top: size * 0.02, padding: size * 0.03 }]}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} t={t} size={dotSize} />
      ))}
    </View>
  );
}

function Dot({ index, t, size }: { index: number; t: Progress; size: number }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.floor(t.value) >= index ? 1 : 0.25 }));
  return (
    <Animated.View
      style={[{ width: size, height: size, borderRadius: size, backgroundColor: colors.primary, marginHorizontal: 1.5 }, style]}
    />
  );
}

const ringBox = (size: number): ViewStyle => ({
  position: 'absolute',
  width: size * 0.95,
  height: size * 0.95,
  left: size * 0.025,
  top: size * 0.04,
  borderRadius: size,
});

const styles = StyleSheet.create({
  ring: { borderWidth: 3, borderColor: colors.primary },
  shadow: { position: 'absolute', backgroundColor: colors.night },
  arm: { position: 'absolute', backgroundColor: colors.nemo, borderWidth: 0 },
  thinkBubble: {
    position: 'absolute',
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
});

export const Nemo = memo(NemoBase);
