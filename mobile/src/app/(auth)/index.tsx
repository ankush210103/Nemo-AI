import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Dimensions, FlatList, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Nemo } from '@/components/nemo/Nemo';
import { Button } from '@/components/ui/Button';
import { Tappable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import type { Mood } from '@/lib/types';
import { colors, radius, shadow } from '@/theme/tokens';

const { width } = Dimensions.get('window');

const SLIDES: { mood: Mood; waving?: boolean; title: string; body: string; chips: string[] }[] = [
  {
    mood: 'happy',
    waving: true,
    title: 'Hi, I’m Nemo.\nYour money buddy.',
    body: 'I help you see where your paycheck goes, plan what’s left, and save for what matters — in plain language.',
    chips: ['No jargon', 'Free money tools'],
  },
  {
    mood: 'listening',
    title: 'Set up in 2 minutes —\njust talk to me.',
    body: 'Answer a few questions by voice or tap, or drop in your bank statement and I’ll fill things in for you.',
    chips: ['Voice setup', 'Statement import'],
  },
  {
    mood: 'proud',
    title: 'Know what’s safe\nto spend, every day.',
    body: 'A clear dashboard, smart nudges before you overspend, and goals that actually move.',
    chips: ['Smart insights', 'Gentle reminders'],
  },
];

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  const goTo = (i: number) => {
    setIndex(i);
    listRef.current?.scrollToOffset({ offset: i * width, animated: true });
  };
  // Keep the dots in sync when the user swipes.
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index && i >= 0 && i < SLIDES.length) setIndex(i);
  };

  const last = index === SLIDES.length - 1;
  const next = () => (last ? router.push('/sign-up') : goTo(index + 1));

  return (
    <LinearGradient colors={['#E4FBF6', colors.bg, colors.bg]} style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.top}>
        <View style={styles.logo}>
          <Nemo size={30} floating={false} interactive={false} />
          <Text variant="h3" color={colors.primaryDeep}>
            nemo
          </Text>
        </View>
        {!last ? (
          <Tappable onPress={() => goTo(SLIDES.length - 1)}>
            <Text variant="title" color={colors.muted}>
              Skip
            </Text>
          </Tappable>
        ) : null}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.title}
        onMomentumScrollEnd={onScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => (
          <View style={{ width, paddingHorizontal: 28, justifyContent: 'center' }}>
            <View style={styles.stage}>
              <View style={styles.halo} />
              <Nemo size={200} mood={item.mood} waving={item.waving} listening={item.mood === 'listening' && index === i} />
            </View>
            <Animated.View entering={FadeInDown.delay(120)} key={`${i}-${index === i}`}>
              <Text variant="h1" style={{ marginTop: 28 }}>
                {item.title}
              </Text>
              <Text variant="bodyRegular" color={colors.inkSoft} style={{ marginTop: 12 }}>
                {item.body}
              </Text>
              <View style={styles.chips}>
                {item.chips.map((c: string, n: number) => (
                  <View key={c} style={[styles.chip, { backgroundColor: [colors.primarySoft, colors.lavenderSoft, colors.sunSoft][n % 3] }]}>
                    <Text variant="caption">{c}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          </View>
        )}
      />

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Dot key={i} active={i === index} />
          ))}
        </View>
        <Button title={last ? 'Get started — it’s free' : 'Next'} iconRight="arrow-forward" onPress={next} />
        <Tappable onPress={() => router.push('/sign-in')} style={{ alignSelf: 'center', padding: 12 }}>
          <Text variant="title" color={colors.inkSoft}>
            I already have an account
          </Text>
        </Tappable>
      </View>
    </LinearGradient>
  );
}

function Dot({ active }: { active: boolean }) {
  const style = useAnimatedStyle(() => ({ width: withSpring(active ? 26 : 8), backgroundColor: active ? colors.primary : colors.line }));
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, height: 44 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stage: { alignItems: 'center', justifyContent: 'center', height: 260 },
  halo: { position: 'absolute', width: 250, height: 250, borderRadius: 125, backgroundColor: colors.white, ...shadow.card },
  chips: { flexDirection: 'row', gap: 8, marginTop: 18, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  bottom: { paddingHorizontal: 24, gap: 8 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 14 },
  dot: { height: 8, borderRadius: 4 },
});
