import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '@/components/ui/Card';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { EmptyState, Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { keys, useNotifications } from '@/hooks/queries';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { ROUTE_ALIASES } from '@/lib/notifications';
import { colors } from '@/theme/tokens';

const KIND_ICON: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  spending_alert: { icon: 'alert-circle', color: colors.coral },
  budget_reminder: { icon: 'pie-chart', color: colors.primary },
  goal_reminder: { icon: 'flag', color: colors.sun },
  goal_reached: { icon: 'trophy', color: colors.sun },
  monthly_summary: { icon: 'stats-chart', color: colors.lavender },
};

export default function Inbox() {
  const { data, isLoading, refetch, isRefetching } = useNotifications();
  const qc = useQueryClient();

  // Opening the inbox marks everything as read.
  useEffect(() => {
    if (data?.unread) api.markAllRead().then(() => qc.invalidateQueries({ queryKey: keys.notifications }));
  }, [data?.unread, qc]);

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <Header
        eyebrow="Inbox"
        title="Notifications"
        right={
          <Tappable onPress={() => router.push('/settings/notifications')} style={styles.gear} accessibilityLabel="Notification settings">
            <Ionicons name="settings-outline" size={20} color={colors.ink} />
          </Tappable>
        }
      />
      {isLoading ? (
        <View style={{ gap: 10 }}>
          <Skeleton height={70} />
          <Skeleton height={70} />
        </View>
      ) : !data?.notifications.length ? (
        <EmptyState title="All quiet" body="I’ll let you know when a budget gets close, a goal needs love, or your monthly summary is ready." mood="sleepy" />
      ) : (
        <View style={{ gap: 10 }}>
          {data.notifications.map((n, i) => {
            const k = KIND_ICON[n.kind] ?? KIND_ICON.budget_reminder;
            return (
              <Animated.View key={n.id} entering={FadeInDown.delay(i * 40)}>
                <Card onPress={() => router.push((ROUTE_ALIASES[n.route] ?? n.route) as never)} style={styles.row}>
                  <View style={[styles.icon, { backgroundColor: `${k.color}22` }]}>
                    <Ionicons name={k.icon} size={20} color={k.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="title">{n.title}</Text>
                    <Text variant="small" color={colors.inkSoft}>
                      {n.body}
                    </Text>
                    <Text variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
                      {timeAgo(n.createdAt)}
                    </Text>
                  </View>
                  {!n.read ? <View style={styles.unread} /> : null}
                </Card>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  unread: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.coral, marginTop: 6 },
  gear: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
});
