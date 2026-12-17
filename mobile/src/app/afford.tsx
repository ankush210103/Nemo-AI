import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Nemo } from '@/components/nemo/Nemo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Input, MoneyInput } from '@/components/ui/Input';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import type { AffordResult, Mood } from '@/lib/types';
import { colors } from '@/theme/tokens';

const VERDICT: Record<AffordResult['verdict'], { title: string; mood: Mood; tone: 'mint' | 'sun' | 'coral' }> = {
  yes: { title: 'Yes — go for it!', mood: 'celebrating', tone: 'mint' },
  careful: { title: 'You can, but it’s tight', mood: 'thinking', tone: 'sun' },
  no: { title: 'Not this month', mood: 'worried', tone: 'coral' },
};

/**
 * "Can I afford it?" — a one-tap reality check against this month's numbers.
 * Deterministic math from the server, explained by Nemo.
 */
export default function Afford() {
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState(0);
  const [result, setResult] = useState<AffordResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    if (!amount) return setError('How much does it cost?');
    setError(null);
    setLoading(true);
    try {
      const { result: r } = await api.afford(amount, item || undefined);
      setResult(r);
      if (r.verdict === 'yes') haptic.success();
      else if (r.verdict === 'careful') haptic.warning();
      else haptic.error();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const v = result ? VERDICT[result.verdict] : null;

  return (
    <Screen
      footer={
        result ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button style={{ flex: 1 }} variant="secondary" title="Check another" onPress={() => setResult(null)} />
            <Button
              style={{ flex: 1 }}
              title="Ask Nemo"
              icon="chatbubble-ellipses"
              onPress={() =>
                router.replace({
                  pathname: '/nemo',
                  params: { prompt: `Can I afford ${item || 'something'} for ${money(amount)} this month? What would you suggest?` },
                })
              }
            />
          </View>
        ) : (
          <Button title="Check it" icon="sparkles" loading={loading} onPress={check} />
        )
      }
    >
      <Header eyebrow="Quick check" title="Can I afford it?" />

      <View style={{ alignItems: 'center', marginVertical: 6 }}>
        <Animated.View key={v?.mood ?? 'idle'} entering={ZoomIn.springify()}>
          <Nemo size={140} mood={v?.mood ?? (loading ? 'thinking' : 'curious')} />
        </Animated.View>
      </View>

      {!result ? (
        <View style={{ gap: 14 }}>
          <Input label="What is it?" value={item} onChangeText={setItem} placeholder="e.g. New headphones" icon="pricetag-outline" />
          <MoneyInput label="Price" value={amount} onChangeValue={setAmount} error={error} />
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {[1000, 5000, 15000, 50000].map((p) => (
              <Chip key={p} label={money(p)} selected={amount === p} onPress={() => setAmount(p)} />
            ))}
          </View>
        </View>
      ) : (
        <Animated.View entering={FadeInDown.springify()}>
          <Card tone={v!.tone}>
            <Text variant="h2" align="center">
              {v!.title}
            </Text>
            <Text variant="small" color={colors.inkSoft} align="center" style={{ marginTop: 4 }}>
              {item ? `${item} · ` : ''}
              {money(result.price)}
            </Text>
          </Card>
          <Card style={{ marginTop: 14, gap: 12 }}>
            <Row label="Safe to spend this month" value={money(result.safeToSpend)} />
            <Row label="After this purchase" value={money(result.afterPurchase)} color={result.afterPurchase < 0 ? colors.coral : colors.ink} />
            <Row label="Daily allowance after" value={`${money(result.dailyAllowanceAfter)} / day`} />
            {result.goalImpact ? (
              <Row label={`Delays “${result.goalImpact.goalName}”`} value={`~${result.goalImpact.delayDays} days`} color={colors.lavender} />
            ) : null}
          </Card>
          <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 12 }}>
            Based on your income, recorded spending and remaining planned bills this month.
          </Text>
        </Animated.View>
      )}
    </Screen>
  );
}

function Row({ label, value, color = colors.ink }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.row}>
      <Text variant="small" color={colors.inkSoft}>
        {label}
      </Text>
      <Text variant="title" color={color} style={{ fontFamily: 'Nunito_900Black' }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
