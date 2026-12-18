import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Nemo } from '@/components/nemo/Nemo';
import { Card } from '@/components/ui/Card';
import { Tappable } from '@/components/ui/Pressable';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useProfile, useSnapshot } from '@/hooks/queries';
import { useAuth } from '@/lib/auth';
import { money } from '@/lib/format';
import { colors, radius } from '@/theme/tokens';

type Icon = ComponentProps<typeof Ionicons>['name'];

interface Item {
  icon: Icon;
  label: string;
  sub?: string;
  color: string;
  onPress: () => void;
}

export default function Me() {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const { data: s } = useSnapshot();

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'Your money profile',
      items: [
        { icon: 'person', label: 'Personal details', sub: [profile?.ageRange, profile?.occupation].filter(Boolean).join(' · ') || 'Name, age, work', color: colors.primary, onPress: () => router.push('/edit/personal') },
        { icon: 'briefcase', label: 'Income', sub: s ? `${money(s.income.planned)} / month` : undefined, color: '#22B573', onPress: () => router.push('/income') },
        { icon: 'receipt', label: 'Monthly expenses', sub: s ? `${money(s.expenses.planned)} planned` : undefined, color: colors.coral, onPress: () => router.push('/edit/expenses') },
        { icon: 'shield-checkmark', label: 'Savings & debt', color: colors.sky, onPress: () => router.push('/edit/savings') },
        { icon: 'flag', label: 'Goals & challenges', color: colors.sun, onPress: () => router.push('/edit/goals') },
        { icon: 'document-text', label: 'Import a bank statement', color: colors.lavender, onPress: () => router.push('/statement') },
      ],
    },
    {
      title: 'Nemo',
      items: [
        { icon: 'chatbubbles', label: 'Conversation history', color: colors.primary, onPress: () => router.push('/chats') },
        { icon: 'notifications', label: 'Notifications & reminders', color: colors.sun, onPress: () => router.push('/settings/notifications') },
      ],
    },
    {
      title: 'Account',
      items: [
        { icon: 'lock-closed', label: 'Privacy & data', color: colors.inkSoft, onPress: () => router.push('/settings/privacy') },
        { icon: 'key', label: 'Password & account', color: colors.inkSoft, onPress: () => router.push('/settings/account') },
      ],
    },
  ];

  return (
    <Screen tabBarSpace>
      <View style={styles.hero}>
        <Nemo size={90} mood="happy" />
        <View style={{ flex: 1 }}>
          <Text variant="h2">{user?.name}</Text>
          <Text variant="small" color={colors.muted}>
            {user?.email}
          </Text>
          {s?.health.score != null ? (
            <View style={styles.score}>
              <Text variant="caption" color={colors.primaryDeep}>
                Money health {s.health.score}/100
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {groups.map((g) => (
        <View key={g.title} style={{ marginTop: 22 }}>
          <Text variant="label" color={colors.muted} style={{ marginBottom: 8, marginLeft: 4 }}>
            {g.title}
          </Text>
          <Card padded={false}>
            {g.items.map((it, i) => (
              <Tappable key={it.label} onPress={it.onPress} scaleTo={0.99} style={[styles.row, i > 0 && styles.divider]}>
                <View style={[styles.icon, { backgroundColor: `${it.color}1F` }]}>
                  <Ionicons name={it.icon} size={18} color={it.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="title">{it.label}</Text>
                  {it.sub ? (
                    <Text variant="caption" color={colors.muted}>
                      {it.sub}
                    </Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Tappable>
            ))}
          </Card>
        </View>
      ))}

      <Tappable
        onPress={() =>
          Alert.alert('Log out?', 'You can sign back in anytime.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log out', style: 'destructive', onPress: signOut },
          ])
        }
        style={styles.logout}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.coral} />
        <Text variant="title" color={colors.coral}>
          Log out
        </Text>
      </Tappable>
      <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 8 }}>
        Nemo v1.0 · made with 💚
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  score: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 26,
    paddingVertical: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.coralSoft,
  },
});
