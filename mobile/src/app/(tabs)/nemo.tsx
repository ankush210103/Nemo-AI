import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageBubble, TypingBubble } from '@/components/chat/MessageBubble';
import { Nemo } from '@/components/nemo/Nemo';
import { Chip } from '@/components/ui/Chip';
import { Confetti } from '@/components/ui/Confetti';
import { Tappable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { keys, useInvalidateFinance } from '@/hooks/queries';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { speak, stopSpeaking } from '@/lib/speech';
import type { ChatMessage, Mood } from '@/lib/types';
import { colors, fonts, radius, shadow } from '@/theme/tokens';

const STARTERS = [
  'How much money do I have left this month?',
  'Where am I spending most of my money?',
  'How much should I save from my paycheck?',
  'Can I afford to spend more this month?',
  'How much am I spending on subscriptions?',
  'Am I spending more than I earn?',
];

export default function NemoChat() {
  const params = useLocalSearchParams<{ prompt?: string; conversationId?: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const invalidate = useInvalidateFinance();
  const recorder = useVoiceRecorder();

  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(false);
  const [talking, setTalking] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const handledPrompt = useRef<string | null>(null);

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const mood: Mood = sending ? 'thinking' : recorder.isRecording ? 'listening' : (lastAssistant?.mood ?? 'happy');

  const scrollToEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

  // Open an existing conversation from history.
  useEffect(() => {
    if (!params.conversationId || params.conversationId === conversationId) return;
    api
      .conversation(params.conversationId)
      .then(({ conversation }) => {
        setConversationId(conversation.id);
        setMessages(conversation.messages);
        scrollToEnd();
      })
      .catch((e) => toast((e as Error).message, 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.conversationId]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || sending) return;
      stopSpeaking();
      setInput('');
      setSending(true);
      setMessages((m) => [...m, { role: 'user', text }]);
      scrollToEnd();
      try {
        const res = await api.chat({ conversationId, text });
        setConversationId(res.conversation.id);
        setMessages((m) => [...m, res.message]);
        qc.invalidateQueries({ queryKey: keys.conversations });
        if (res.changedData) {
          haptic.success();
          invalidate();
        }
        if (res.message.actions?.some((a) => a.type === 'goal_reached') || res.message.mood === 'celebrating') {
          setCelebrate((c) => c + 1);
        }
        if (voiceReplies) {
          setTalking(true);
          speak(res.message.text).finally(() => setTalking(false));
        }
      } catch (e) {
        setMessages((m) => [
          ...m,
          { role: 'assistant', mood: 'worried', text: `${(e as Error).message}` },
        ]);
      } finally {
        setSending(false);
        scrollToEnd();
      }
    },
    [conversationId, sending, voiceReplies, qc, invalidate],
  );

  // Deep links like /nemo?prompt=... (from insights) send automatically, once.
  useEffect(() => {
    if (params.prompt && handledPrompt.current !== params.prompt) {
      handledPrompt.current = params.prompt;
      send(params.prompt);
    }
  }, [params.prompt, send]);

  const toggleMic = async () => {
    if (recorder.isRecording) {
      const clip = await recorder.stop();
      if (!clip) return;
      setTranscribing(true);
      try {
        const { transcript } = await api.transcribe({ data: clip.data, mimeType: clip.mimeType });
        if (transcript) await send(transcript);
        else toast('I didn’t catch any words — try again?', 'info');
      } catch (e) {
        toast((e as Error).message, 'error');
      } finally {
        setTranscribing(false);
      }
    } else {
      stopSpeaking();
      await recorder.start();
    }
  };

  const newChat = () => {
    stopSpeaking();
    setConversationId(undefined);
    setMessages([]);
    router.setParams({ conversationId: undefined, prompt: undefined });
  };

  const suggestions = !sending && lastAssistant === messages[messages.length - 1] ? (lastAssistant?.suggestions ?? []) : [];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* header */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Tappable onPress={() => router.navigate('/')} style={styles.iconBtn} accessibilityLabel="Back to home">
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Tappable>
        <Nemo size={46} mood={mood} talking={talking} floating={false} />
        <View style={{ flex: 1 }}>
          <Text variant="h3">Nemo</Text>
          <Text variant="caption" color={sending ? colors.lavender : colors.primaryDeep}>
            {sending ? 'thinking…' : talking ? 'speaking…' : 'knows your numbers'}
          </Text>
        </View>
        <Tappable
          onPress={() => {
            setVoiceReplies((v) => !v);
            stopSpeaking();
            setTalking(false);
          }}
          style={[styles.iconBtn, voiceReplies && { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
          accessibilityLabel={voiceReplies ? 'Turn off spoken replies' : 'Turn on spoken replies'}
        >
          <Ionicons name={voiceReplies ? 'volume-high' : 'volume-mute'} size={19} color={voiceReplies ? colors.primaryDeep : colors.inkSoft} />
        </Tappable>
        <Tappable onPress={() => router.push('/chats')} style={styles.iconBtn} accessibilityLabel="Conversation history">
          <Ionicons name="time-outline" size={20} color={colors.ink} />
        </Tappable>
        <Tappable onPress={newChat} style={styles.iconBtn} accessibilityLabel="New chat">
          <Ionicons name="create-outline" size={20} color={colors.ink} />
        </Tappable>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 24, flexGrow: 1 }} keyboardShouldPersistTaps="handled" onContentSizeChange={scrollToEnd}>
        {messages.length === 0 ? (
          <Animated.View entering={FadeIn} style={styles.empty}>
            <Nemo size={150} mood="happy" waving />
            <Text variant="h2" align="center" style={{ marginTop: 12 }}>
              Hey {user?.name?.split(' ')[0]}! What’s on your mind?
            </Text>
            <Text variant="small" color={colors.inkSoft} align="center" style={{ marginTop: 6, maxWidth: 300 }}>
              Ask me anything about your money. I can also log expenses, update your income or set budgets — just say the word.
            </Text>
            <View style={styles.starters}>
              {STARTERS.map((s, i) => (
                <Animated.View key={s} entering={FadeInDown.delay(150 + i * 60)}>
                  <Tappable onPress={() => send(s)} style={styles.starter}>
                    <Text variant="small" style={{ fontFamily: 'Nunito_700Bold' }}>
                      {s}
                    </Text>
                    <Ionicons name="arrow-forward" size={15} color={colors.primary} />
                  </Tappable>
                </Animated.View>
              ))}
              <Animated.View entering={FadeInDown.delay(560)}>
                <Tappable onPress={() => send('I spent 450 on lunch today')} style={[styles.starter, { backgroundColor: colors.lavenderSoft, borderColor: colors.lavenderLine }]}>
                  <Text variant="small" style={{ fontFamily: 'Nunito_700Bold' }}>
                    ✨ Try: “I spent 450 on lunch today”
                  </Text>
                </Tappable>
              </Animated.View>
            </View>
          </Animated.View>
        ) : (
          messages.map((m, i) => (
            <MessageBubble key={m._id ?? `${i}-${m.role}`} message={m} showAvatar={m.role === 'assistant' && messages[i + 1]?.role !== 'assistant'} />
          ))
        )}
        {sending ? <TypingBubble /> : null}
        {suggestions.length ? (
          <View style={styles.suggestions}>
            {suggestions.map((s) => (
              <Chip key={s} size="sm" label={s} onPress={() => send(s)} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* composer */}
      <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
        {recorder.isRecording ? (
          <Animated.View entering={FadeIn} style={styles.recording}>
            <View style={styles.recDot} />
            <Text variant="title" color={colors.coral} style={{ flex: 1 }}>
              Listening… {Math.floor(recorder.durationMs / 1000)}s
            </Text>
            <Text variant="caption" color={colors.muted}>
              TAP ■ TO SEND
            </Text>
          </Animated.View>
        ) : (
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={transcribing ? 'Turning your voice into words…' : 'Ask Nemo anything…'}
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
            maxLength={2000}
            editable={!transcribing}
            onSubmitEditing={() => send(input)}
            blurOnSubmit
            returnKeyType="send"
          />
        )}
        {input.trim() ? (
          <Tappable onPress={() => send(input)} disabled={sending} style={[styles.sendBtn, sending && { opacity: 0.5 }]} accessibilityLabel="Send">
            <Ionicons name="arrow-up" size={22} color={colors.white} />
          </Tappable>
        ) : (
          <Tappable
            onPress={toggleMic}
            disabled={transcribing || sending}
            style={[styles.sendBtn, { backgroundColor: recorder.isRecording ? colors.coral : colors.ink }]}
            accessibilityLabel={recorder.isRecording ? 'Stop and send' : 'Talk to Nemo'}
          >
            <Ionicons name={recorder.isRecording ? 'stop' : 'mic'} size={21} color={colors.white} />
          </Tappable>
        )}
      </View>
      {recorder.error ? (
        <Text variant="caption" color={colors.coral} align="center" style={{ paddingBottom: 8 }}>
          {recorder.error}
        </Text>
      ) : null}
      {celebrate ? <Confetti key={celebrate} /> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bg,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  empty: { alignItems: 'center', paddingTop: 12 },
  starters: { alignSelf: 'stretch', gap: 8, marginTop: 20 },
  starter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginLeft: 48 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  input: {
    flex: 1,
    minHeight: 50,
    maxHeight: 130,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
    borderRadius: 25,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    fontFamily: fonts.bold,
    fontSize: 15.5,
    color: colors.ink,
  },
  recording: {
    flex: 1,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 25,
    backgroundColor: colors.coralSoft,
  },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.coral },
  sendBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadow.soft },
});
