import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { SECTIONS, useDraft } from '@/components/onboarding/draft';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { colors, radius } from '@/theme/tokens';

type Icon = ComponentProps<typeof Ionicons>['name'];

const PATHS: { key: string; title: string; body: string; icon: Icon; tint: string; color: string; badge?: string; href: string }[] = [
  {
    key: 'voice',
    title: 'Talk it through with Nemo',
    body: 'Answer out loud, like a chat. I’ll fill in the details as you speak.',
    icon: 'mic',
    tint: colors.primarySoft,
    color: colors.primaryDeep,
    badge: 'Most loved',
    href: '/onboarding/voice',
  },
  {
    key: 'statement',
    title: 'Upload a bank statement',
    body: 'Drop in a PDF and I’ll find your income, bills and spending for you.',
    icon: 'document-text',
    tint: colors.lavenderSoft,
    color: colors.lavenderInk,
    badge: 'Fastest',
    href: '/onboarding/statement',
  },
  {
    key: 'manual',
    title: 'Fill it in myself',
    body: 'Five quick screens with taps and numbers. About two minutes.',
    icon: 'create',
    tint: colors.sunSoft,
    color: colors.sunInk,
    href: '/onboarding/manual',
  },
];

export default function OnboardingStart() {
  const { user, signOut } = useAuth();
  const { completed, loaded } = useDraft();
  const resuming = completed.length > 0;
  const firstIncomplete = SECTIONS.find((s) => !completed.includes(s.key));

  return (
    <Screen>
      <View style={styles.topRow}>
        <Text variant="label" color={colors.primaryDeep}>
          Your money picture
        </Text>
        <Tappable onPress={signOut}>
          <Text variant="caption" color={colors.muted}>
            Sign out
          </Text>
        </Tappable>
      </View>

      <NemoSays mood={resuming ? 'proud' : 'happy'} size={86} style={{ marginTop: 12 }}>
        <Text variant="title">
          {resuming ? `Welcome back, ${user?.name?.split(' ')[0]}! ` : `Nice to meet you, ${user?.name?.split(' ')[0]}! `}
        </Text>
        <Text variant="small" color={colors.inkSoft}>
          {resuming
            ? 'Let’s pick up right where you left off.'
            : 'To help you properly, I need a rough picture of your month. How would you like to do it?'}
        </Text>
      </NemoSays>

      {!loaded ? (
        <View style={{ gap: 12, marginTop: 24 }}>
          <Skeleton height={96} />
          <Skeleton height={96} />
          <Skeleton height={96} />
        </View>
      ) : resuming ? (
        <Animated.View entering={FadeInDown}>
          <Card style={{ marginTop: 24 }}>
            <View style={styles.rowBetween}>
              <Text variant="title">Setup progress</Text>
              <Text variant="caption" color={colors.primaryDeep}>
                {completed.length}/{SECTIONS.length} done
              </Text>
            </View>
            <ProgressBar value={completed.length / SECTIONS.length} style={{ marginTop: 10 }} />
            <View style={{ marginTop: 14, gap: 4 }}>
              {SECTIONS.map((s) => {
                const done = completed.includes(s.key);
                return (
                  <Tappable key={s.key} onPress={() => router.push({ pathname: '/onboarding/manual', params: { start: s.key } })} style={styles.sectionRow}>
                    <Text style={{ fontSize: 20 }}>{s.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text variant="title">{s.title}</Text>
                      <Text variant="caption" color={colors.muted}>
                        {s.subtitle}
                      </Text>
                    </View>
                    {done ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : <Badge kind="estimate" label="To do" />}
                  </Tappable>
                );
              })}
            </View>
          </Card>
          <Button
            style={{ marginTop: 18 }}
            title={firstIncomplete ? `Continue with “${firstIncomplete.title}”` : 'Review & finish'}
            iconRight="arrow-forward"
            onPress={() =>
              firstIncomplete
                ? router.push({ pathname: '/onboarding/manual', params: { start: firstIncomplete.key } })
                : router.push('/onboarding/review')
            }
          />
          <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 18, marginBottom: 6 }}>
            OR CONTINUE ANOTHER WAY
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button style={{ flex: 1 }} variant="secondary" size="md" icon="mic" title="Voice" onPress={() => router.push('/onboarding/voice')} />
            <Button style={{ flex: 1 }} variant="secondary" size="md" icon="document-text" title="Statement" onPress={() => router.push('/onboarding/statement')} />
          </View>
        </Animated.View>
      ) : (
        <View style={{ gap: 12, marginTop: 24 }}>
          {PATHS.map((p, i) => (
            <Animated.View key={p.key} entering={FadeInDown.delay(100 + i * 90).springify().damping(16)}>
              <Card onPress={() => router.push(p.href as never)} style={styles.pathCard}>
                <View style={[styles.pathIcon, { backgroundColor: p.tint }]}>
                  <Ionicons name={p.icon} size={26} color={p.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text variant="title">{p.title}</Text>
                    {p.badge ? <Badge kind={i === 0 ? 'actual' : 'ai'} label={p.badge} /> : null}
                  </View>
                  <Text variant="small" color={colors.inkSoft} style={{ marginTop: 3 }}>
                    {p.body}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </Card>
            </Animated.View>
          ))}
          <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 10 }}>
            You can mix and match — every answer is saved as you go.
          </Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  pathCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pathIcon: { width: 54, height: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
