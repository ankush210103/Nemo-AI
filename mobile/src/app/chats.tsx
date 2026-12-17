import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Nemo } from '@/components/nemo/Nemo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { keys, useConversations } from '@/hooks/queries';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { colors } from '@/theme/tokens';

export default function Chats() {
  const { data, isLoading, error, refetch, isRefetching } = useConversations();
  const qc = useQueryClient();
  const toast = useToast();

  const remove = (id: string) =>
    Alert.alert('Delete this conversation?', 'Nemo will forget this chat.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.deleteConversation(id);
          qc.invalidateQueries({ queryKey: keys.conversations });
          toast('Conversation deleted');
        },
      },
    ]);

  const open = (id?: string) => router.navigate({ pathname: '/nemo', params: id ? { conversationId: id } : {} });

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch} footer={<Button title="Start a new chat" icon="add" onPress={() => open()} />}>
      <Header eyebrow="Nemo" title="Conversations" />
      {isLoading ? (
        <View style={{ gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={78} />
          ))}
        </View>
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={refetch} />
      ) : !data?.length ? (
        <EmptyState title="No chats yet" body="Ask Nemo anything about your money — your conversations will live here." mood="curious" />
      ) : (
        <View style={{ gap: 10 }}>
          {data.map((c, i) => (
            <Animated.View key={c.id} entering={FadeInDown.delay(i * 40)} exiting={FadeOut} layout={LinearTransition}>
              <Card onPress={() => open(c.id)} style={styles.row}>
                <Nemo size={44} mood={c.mood ?? 'happy'} floating={false} interactive={false} />
                <View style={{ flex: 1 }}>
                  <Text variant="title" numberOfLines={1}>
                    {c.title}
                  </Text>
                  <Text variant="small" color={colors.muted} numberOfLines={1}>
                    {c.preview}
                  </Text>
                  <Text variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                    {timeAgo(c.updatedAt)} · {c.messageCount} messages
                  </Text>
                </View>
                <Tappable onPress={() => remove(c.id)} accessibilityLabel="Delete conversation" style={{ padding: 6 }}>
                  <Ionicons name="trash-outline" size={19} color={colors.muted} />
                </Tappable>
              </Card>
            </Animated.View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
