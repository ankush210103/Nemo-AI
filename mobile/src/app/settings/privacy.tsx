import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { keys } from '@/hooks/queries';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme/tokens';

const POINTS: { icon: ComponentProps<typeof Ionicons>['name']; title: string; body: string }[] = [
  { icon: 'eye-off', title: 'Nemo never moves money', body: 'Nemo reads and organises your numbers. It can’t make payments or transfers.' },
  { icon: 'document-lock', title: 'Statements aren’t stored', body: 'PDFs are read once to extract transactions, then discarded. You review everything before it’s saved.' },
  { icon: 'sparkles', title: 'How the AI works', body: 'To answer you, Nemo sends a summary of your figures to Google Gemini. Your data isn’t sold or used for ads.' },
  { icon: 'lock-closed', title: 'Encrypted & private', body: 'Your session token is stored in the device’s secure storage, and all traffic uses HTTPS.' },
  { icon: 'school', title: 'Not financial advice', body: 'Nemo offers education and guidance, not regulated financial advice.' },
];

export default function Privacy() {
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();

  const clearChats = () =>
    Alert.alert('Delete all conversations?', 'This removes your entire chat history with Nemo.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete all',
        style: 'destructive',
        onPress: async () => {
          await api.deleteAllConversations();
          qc.invalidateQueries({ queryKey: keys.conversations });
          toast('Chat history cleared');
        },
      },
    ]);

  const clearMemory = async () => {
    await api.clearMemory();
    if (user) setUser({ ...user, memory: [] });
    toast('Nemo’s memory cleared');
  };

  return (
    <Screen>
      <Header eyebrow="Settings" title="Privacy & data" />
      <View style={{ gap: 10 }}>
        {POINTS.map((p) => (
          <Card key={p.title} style={styles.row}>
            <Ionicons name={p.icon} size={20} color={colors.primaryDeep} />
            <View style={{ flex: 1 }}>
              <Text variant="title">{p.title}</Text>
              <Text variant="small" color={colors.inkSoft}>
                {p.body}
              </Text>
            </View>
          </Card>
        ))}
      </View>

      <Text variant="label" color={colors.muted} style={{ marginTop: 24, marginBottom: 8 }}>
        What Nemo remembers about you
      </Text>
      <Card>
        {user?.memory?.length ? (
          user.memory.map((m) => (
            <Text key={m} variant="small" style={{ marginBottom: 6 }}>
              • {m}
            </Text>
          ))
        ) : (
          <Text variant="small" color={colors.muted}>
            Nothing yet. Nemo saves small preferences you mention in chat (never numbers).
          </Text>
        )}
      </Card>

      <View style={{ gap: 10, marginTop: 18 }}>
        <Button title="Clear Nemo’s memory" variant="secondary" icon="refresh" onPress={clearMemory} />
        <Button title="Delete all conversations" variant="danger" icon="trash" onPress={clearChats} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
});
