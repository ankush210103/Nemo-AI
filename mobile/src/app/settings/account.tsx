import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme/tokens';

export default function Account() {
  const { user, signOut } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changePassword = async () => {
    if (next.length < 8) return setError('New password must be at least 8 characters.');
    setError(null);
    setSaving(true);
    try {
      await api.changePassword({ currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      toast('Password updated');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = () =>
    Alert.alert('Delete your account?', 'This permanently deletes your profile, transactions, goals and chats. It can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete forever',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteAccount();
            await signOut();
          } catch (e) {
            toast((e as Error).message, 'error');
          }
        },
      },
    ]);

  return (
    <Screen>
      <Header eyebrow="Settings" title="Account" />
      <Card>
        <Text variant="caption" color={colors.muted}>
          SIGNED IN AS
        </Text>
        <Text variant="title">{user?.email}</Text>
      </Card>

      <Text variant="h3" style={{ marginTop: 24, marginBottom: 12 }}>
        Change password
      </Text>
      <View style={{ gap: 12 }}>
        <Input label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Input label="New password" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" hint="At least 8 characters" error={error} />
        <Button title="Update password" loading={saving} disabled={!current || !next} onPress={changePassword} size="md" />
      </View>

      <Text variant="h3" style={{ marginTop: 32, marginBottom: 6 }}>
        Danger zone
      </Text>
      <Text variant="small" color={colors.muted} style={{ marginBottom: 12 }}>
        Deleting your account removes all of your data from Nemo’s servers.
      </Text>
      <Button title="Delete my account" variant="danger" icon="trash" onPress={deleteAccount} />
    </Screen>
  );
}
