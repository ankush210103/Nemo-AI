import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { MicButton } from '@/components/nemo/MicButton';
import { Nemo } from '@/components/nemo/Nemo';
import { CapturedSummary, capturedFacts } from '@/components/onboarding/CapturedSummary';
import { SECTIONS, useDraft } from '@/components/onboarding/draft';
import { SECTION_FORMS } from '@/components/onboarding/SectionForms';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { api } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { speak, stopSpeaking } from '@/lib/speech';
import type { Mood, OnboardingSection } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

const QUESTIONS: Record<OnboardingSection, (name: string) => string> = {
  personal: (n) => `Hi ${n}! Tell me a little about you — roughly how old are you, and what do you do for work?`,
  income: () => 'How much money comes in each month, after tax? Mention any side income too.',
  expenses: () => 'What are your usual monthly costs? Things like rent, groceries, transport, bills, shopping and subscriptions.',
  savings: () => 'Do you have savings put aside? And any loans or EMIs you pay every month?',
  goals: () => 'Last one! What would you love to achieve with your money — and what feels hardest right now?',
};

type Phase = 'speaking' | 'idle' | 'recording' | 'thinking';

export default function VoiceOnboarding() {
  const { draft, merge, update, saveSection } = useDraft();
  const toast = useToast();
  const recorder = useVoiceRecorder();
  const firstName = (draft.name ?? '').split(' ')[0] || 'there';
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [line, setLine] = useState(() => QUESTIONS.personal(firstName));
  const [mood, setMood] = useState<Mood>('happy');
  const [transcript, setTranscript] = useState('');
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const mutedRef = useRef(false);

  const step = SECTIONS[stepIndex];
  const hasFacts = capturedFacts(step.key, draft).length > 0;

  /** Reads a line aloud (unless muted); Nemo's mouth moves only while speech is actually playing. */
  const speakAloud = useCallback(async (text: string) => {
    if (mutedRef.current) return;
    await speak(text, { onStart: () => setPhase('speaking') });
    setPhase((p) => (p === 'speaking' ? 'idle' : p));
  }, []);

  const say = useCallback(
    async (text: string, m: Mood = 'happy') => {
      setLine(text);
      setMood(m);
      setPhase('idle');
      await speakAloud(text);
    },
    [speakAloud],
  );

  // Nemo asks each question out loud as the step appears.
  useEffect(() => {
    speakAloud(QUESTIONS[SECTIONS[stepIndex].key](firstName));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- speak only when the step changes
  }, [stepIndex]);

  useEffect(() => () => void stopSpeaking(), []);

  const interpret = async (payload: { audio?: { data: string; mimeType: string }; text?: string }) => {
    setPhase('thinking');
    setMood('thinking');
    try {
      const res = await api.voiceOnboarding({ step: step.key, ...payload, known: draft as Record<string, unknown> });
      setTranscript(res.transcript);
      merge(res.fields);
      setReady(res.stepComplete);
      haptic.success();
      await say(res.reply, res.stepComplete ? 'proud' : 'curious');
    } catch (e) {
      setPhase('idle');
      setMood('worried');
      setLine('Hmm, I didn’t quite catch that. Could you try again, or type it instead?');
      toast((e as Error).message, 'error');
    }
  };

  const toggleMic = async () => {
    if (phase === 'recording') {
      const clip = await recorder.stop();
      if (!clip) {
        setPhase('idle');
        return;
      }
      await interpret({ audio: { data: clip.data, mimeType: clip.mimeType } });
      return;
    }
    stopSpeaking();
    const ok = await recorder.start();
    if (ok) {
      setPhase('recording');
      setMood('listening');
    }
  };

  const sendTyped = async () => {
    const text = typed.trim();
    if (!text) return;
    setTyped('');
    await interpret({ text });
  };

  const next = async () => {
    setSaving(true);
    try {
      await saveSection(step.key);
      stopSpeaking();
      if (stepIndex < SECTIONS.length - 1) {
        const nextStep = SECTIONS[stepIndex + 1].key;
        setTranscript('');
        setReady(false);
        setLine(QUESTIONS[nextStep](firstName));
        setMood('curious');
        setStepIndex(stepIndex + 1);
      } else router.replace('/onboarding/review');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const EditForm = SECTION_FORMS[step.key];
  const nemoMood: Mood = phase === 'recording' ? 'listening' : phase === 'thinking' ? 'thinking' : mood;

  return (
    <Screen
      footer={
        <View style={{ gap: 10 }}>
          {typing ? (
            <Animated.View entering={FadeInUp} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Input
                containerStyle={{ flex: 1 }}
                value={typed}
                onChangeText={setTyped}
                placeholder="Type your answer…"
                returnKeyType="send"
                onSubmitEditing={sendTyped}
                autoFocus
              />
              <Tappable onPress={sendTyped} style={styles.send} accessibilityLabel="Send">
                <Ionicons name="arrow-up" size={22} color={colors.white} />
              </Tappable>
            </Animated.View>
          ) : null}
          {hasFacts ? (
            <Button
              title={stepIndex === SECTIONS.length - 1 ? 'Review everything' : ready ? 'Sounds right — next' : 'Next question'}
              iconRight="arrow-forward"
              loading={saving}
              onPress={next}
              variant={ready ? 'primary' : 'secondary'}
            />
          ) : null}
        </View>
      }
    >
      <Header
        eyebrow={`Voice setup · ${stepIndex + 1} of ${SECTIONS.length}`}
        title={step.title}
        right={
          <Tappable
            onPress={() => {
              mutedRef.current = !muted;
              setMuted(!muted);
              stopSpeaking();
            }}
            style={styles.iconBtn}
            accessibilityLabel={muted ? 'Unmute Nemo' : 'Mute Nemo'}
          >
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color={colors.ink} />
          </Tappable>
        }
      />

      <View style={styles.dots}>
        {SECTIONS.map((s, i) => (
          <View key={s.key} style={[styles.dot, i <= stepIndex && { backgroundColor: colors.primary }, i === stepIndex && { width: 22 }]} />
        ))}
      </View>

      <View style={styles.stage}>
        <Nemo size={170} mood={nemoMood} talking={phase === 'speaking'} listening={phase === 'recording'} />
      </View>

      <Animated.View key={line} entering={FadeInDown.springify().damping(15)} style={styles.lineBubble}>
        <Text variant="h3" align="center">
          {line}
        </Text>
      </Animated.View>

      {transcript ? (
        <Animated.View entering={FadeIn} style={styles.heard}>
          <Text variant="caption" color={colors.muted}>
            YOU SAID
          </Text>
          <Text variant="small" color={colors.inkSoft} style={{ fontStyle: 'italic', marginTop: 2 }}>
            “{transcript}”
          </Text>
        </Animated.View>
      ) : null}

      {hasFacts ? (
        <Card style={{ marginTop: 14 }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color={colors.primaryDeep}>
              What I’ve got
            </Text>
            <Tappable onPress={() => setEditing(true)} style={styles.editPill}>
              <Ionicons name="pencil" size={13} color={colors.primaryDeep} />
              <Text variant="caption" color={colors.primaryDeep}>
                Fix it
              </Text>
            </Tappable>
          </View>
          <View style={{ marginTop: 10 }}>
            <CapturedSummary section={step.key} draft={draft} />
          </View>
        </Card>
      ) : null}

      <View style={styles.micArea}>
        <MicButton recording={phase === 'recording'} busy={phase === 'thinking'} level={recorder.level} onPress={toggleMic} />
        <Text variant="small" color={colors.muted}>
          {phase === 'recording'
            ? `Listening… ${Math.floor(recorder.durationMs / 1000)}s · tap to finish`
            : phase === 'thinking'
              ? 'Nemo is thinking…'
              : 'Tap the mic and answer out loud'}
        </Text>
        {recorder.error ? (
          <Text variant="small" color={colors.coral} align="center" style={{ marginTop: 6 }}>
            {recorder.error}
          </Text>
        ) : null}
        {!typing ? (
          <Tappable onPress={() => setTyping(true)} style={{ padding: 8, marginTop: 2 }}>
            <Text variant="title" color={colors.primaryDeep}>
              ⌨️ Type instead
            </Text>
          </Tappable>
        ) : null}
      </View>

      <Sheet visible={editing} onClose={() => setEditing(false)} title={`Edit · ${step.title}`}>
        <EditForm draft={draft} update={update} />
        <Button title="Done" style={{ marginTop: 20 }} onPress={() => setEditing(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  stage: { alignItems: 'center', marginTop: 10 },
  lineBubble: { marginTop: 8, paddingHorizontal: 8 },
  heard: { marginTop: 16, padding: 14, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  micArea: { alignItems: 'center', marginTop: 12 },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
