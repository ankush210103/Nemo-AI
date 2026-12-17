import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Nemo } from '@/components/nemo/Nemo';
import { Text } from '@/components/ui/Text';
import type { ChatMessage } from '@/lib/types';
import { colors, radius, shadow } from '@/theme/tokens';

const ACTION_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  transaction: 'receipt',
  income: 'briefcase',
  plan: 'create',
  budget: 'pie-chart',
  goal: 'flag',
  goal_reached: 'trophy',
  savings: 'wallet',
  memory: 'bookmark',
};

/** Renders **bold** segments from Nemo's replies without a markdown dependency. */
function RichText({ text, color }: { text: string; color: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text variant="body" color={color}>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} variant="body" color={color} style={{ fontFamily: 'Nunito_900Black' }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

export function MessageBubble({ message, showAvatar }: { message: ChatMessage; showAvatar: boolean }) {
  const mine = message.role === 'user';
  if (mine) {
    return (
      <Animated.View entering={FadeInUp.springify().damping(16)} style={styles.mineRow}>
        <View style={styles.mine}>
          <Text variant="body" color={colors.white}>
            {message.text}
          </Text>
        </View>
      </Animated.View>
    );
  }
  return (
    <Animated.View entering={FadeInDown.springify().damping(16)} style={styles.theirsRow}>
      <View style={{ width: 40 }}>{showAvatar ? <Nemo size={40} mood={message.mood ?? 'happy'} floating={false} interactive={false} /> : null}</View>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <View style={styles.theirs}>
          <RichText text={message.text} color={colors.ink} />
        </View>
        {message.actions?.length ? (
          <View style={styles.actions}>
            {message.actions.map((a, i) => (
              <View key={i} style={[styles.action, a.type === 'goal_reached' && { backgroundColor: colors.sunSoft }]}>
                <Ionicons name={ACTION_ICON[a.type] ?? 'checkmark-circle'} size={13} color={colors.primaryDeep} />
                <Text variant="caption" color={colors.primaryDeep}>
                  {a.summary}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

export function TypingBubble() {
  return (
    <Animated.View entering={FadeInDown} style={styles.theirsRow}>
      <Nemo size={40} mood="thinking" floating={false} interactive={false} />
      <View style={[styles.theirs, { paddingVertical: 12 }]}>
        <Text variant="small" color={colors.muted}>
          Nemo is checking your numbers…
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mineRow: { alignItems: 'flex-end', marginVertical: 4 },
  mine: {
    maxWidth: '82%',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: radius.lg,
    borderBottomRightRadius: 6,
  },
  theirsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginVertical: 4 },
  theirs: {
    maxWidth: '92%',
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.soft,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
});
