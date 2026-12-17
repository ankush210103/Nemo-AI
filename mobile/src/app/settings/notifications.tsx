import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { scheduleReminders, sendTestLocal } from '@/lib/notifications';
import type { NotificationPrefs } from '@/lib/types';
import { colors } from '@/theme/tokens';

const PREFS: { key: keyof NotificationPrefs; title: string; body: string }[] = [
  { key: 'spendingAlerts', title: 'Spending alerts', body: 'When a budget reaches 80% and 100%' },
  { key: 'budgetReminders', title: 'Budget check-ins', body: 'A weekly nudge to glance at your spending' },
  { key: 'goalReminders', title: 'Goal reminders', body: 'Weekly encouragement and goal celebrations' },
  { key: 'monthlySummary', title: 'Monthly summary', body: 'Your month in review on the 1st' },
];

export default function NotificationSettings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs>(user!.notificationPrefs);
  const [testing, setTesting] = useState(false);

  const toggle = async (key: keyof NotificationPrefs, value: boolean) => {
    haptic.select();
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      const { user: u } = await api.updateMe({ notificationPrefs: { [key]: value } });
      setUser(u);
      await scheduleReminders(next);
    } catch (e) {
      setPrefs(prefs);
      toast((e as Error).message, 'error');
    }
  };

  const test = async () => {
    setTesting(true);
    const ok = await sendTestLocal();
    await api.testNotification().catch(() => {});
    setTesting(false);
    toast(ok ? 'Test sent — check your notifications in a few seconds' : 'Notifications are blocked in your phone settings', ok ? 'success' : 'error');
  };

  return (
    <Screen>
      <Header eyebrow="Settings" title="Notifications" />
      <NemoSays size={56} mood="calm">
        <Text variant="small">I only nudge when it’s useful. Reminders work even when the app is closed.</Text>
      </NemoSays>
      <Card padded={false} style={{ marginTop: 18 }}>
        {PREFS.map((p, i) => (
          <View key={p.key} style={[styles.row, i > 0 && styles.divider]}>
            <View style={{ flex: 1 }}>
              <Text variant="title">{p.title}</Text>
              <Text variant="caption" color={colors.muted}>
                {p.body}
              </Text>
            </View>
            <Switch
              value={prefs[p.key]}
              onValueChange={(v) => toggle(p.key, v)}
              trackColor={{ true: colors.primary, false: colors.line }}
              thumbColor={colors.white}
            />
          </View>
        ))}
      </Card>
      <Button title="Send a test notification" variant="secondary" icon="notifications" loading={testing} onPress={test} style={{ marginTop: 18 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
});
