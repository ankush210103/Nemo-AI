import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, SlideInRight } from 'react-native-reanimated';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { SECTIONS, useDraft } from '@/components/onboarding/draft';
import { SECTION_FORMS, sectionError } from '@/components/onboarding/SectionForms';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { haptic } from '@/lib/haptics';
import type { Mood, OnboardingSection } from '@/lib/types';
import { colors } from '@/theme/tokens';

const TIPS: Record<OnboardingSection, { mood: Mood; text: string }> = {
  personal: { mood: 'happy', text: 'First, the basics. This helps me talk to you like a friend, not a bank.' },
  income: { mood: 'curious', text: 'What lands in your account? Use take-home pay — after tax.' },
  expenses: { mood: 'thinking', text: 'Roughly what goes out each month? Ballpark numbers are totally fine.' },
  savings: { mood: 'calm', text: 'No judgement here. Knowing your cushion and debts helps me plan safely.' },
  goals: { mood: 'proud', text: 'Last one! What would make you feel great about money a year from now?' },
};

export default function ManualOnboarding() {
  const params = useLocalSearchParams<{ start?: OnboardingSection; single?: string }>();
  const single = params.single === '1';
  const startIndex = Math.max(0, SECTIONS.findIndex((s) => s.key === params.start));
  const [index, setIndex] = useState(startIndex);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { draft, update, saveSection } = useDraft();
  const toast = useToast();

  const section = SECTIONS[index];
  const Form = SECTION_FORMS[section.key];
  const tip = TIPS[section.key];

  const next = async () => {
    const problem = sectionError(section.key, draft);
    if (problem) {
      haptic.warning();
      setError(problem);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await saveSection(section.key);
      haptic.success();
      if (single) router.back();
      else if (index < SECTIONS.length - 1) setIndex(index + 1);
      else router.replace('/onboarding/review');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const back = () => (index > 0 && !single ? setIndex(index - 1) : router.back());

  return (
    <Screen
      footer={
        <View style={{ gap: 6 }}>
          {error ? (
            <Animated.View entering={FadeIn}>
              <Text variant="small" color={colors.coral} align="center">
                {error}
              </Text>
            </Animated.View>
          ) : null}
          <Button title={single ? 'Save' : index === SECTIONS.length - 1 ? 'Review my picture' : 'Continue'} iconRight={single ? 'checkmark' : 'arrow-forward'} loading={saving} onPress={next} />
          {!single && section.key !== 'personal' && section.key !== 'income' ? (
            <Tappable onPress={() => (index < SECTIONS.length - 1 ? setIndex(index + 1) : router.replace('/onboarding/review'))} style={{ alignSelf: 'center', padding: 8 }}>
              <Text variant="small" color={colors.muted}>
                Skip for now
              </Text>
            </Tappable>
          ) : null}
        </View>
      }
    >
      <Header onBack={back} eyebrow={single ? 'Edit' : `Step ${index + 1} of ${SECTIONS.length}`} title={`${section.emoji}  ${section.title}`} />
      {!single ? <ProgressBar value={(index + 1) / SECTIONS.length} height={6} style={{ marginBottom: 18 }} /> : null}

      <Animated.View key={section.key} entering={SlideInRight.springify().damping(18)}>
        <NemoSays mood={tip.mood} size={64} style={{ marginBottom: 18 }}>
          <Text variant="small">{tip.text}</Text>
        </NemoSays>
        <Form draft={draft} update={update} />
      </Animated.View>
    </Screen>
  );
}

