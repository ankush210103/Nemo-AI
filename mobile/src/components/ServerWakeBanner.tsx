import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Nemo } from '@/components/nemo/Nemo';
import { Text } from '@/components/ui/Text';
import { subscribeServerStatus } from '@/lib/api';
import { colors, radius, shadow } from '@/theme/tokens';

/**
 * Shown while the API is waking up from sleep (free hosting tier), so a slow first request reads
 * as "Nemo is getting up" rather than an error.
 */
export function ServerWakeBanner() {
  const insets = useSafeAreaInsets();
  const [waking, setWaking] = useState(false);
  useEffect(() => subscribeServerStatus((s) => setWaking(s === 'waking')), []);

  if (!waking) return null;
  return (
    <Animated.View entering={FadeInUp} exiting={FadeOutUp} pointerEvents="none" style={[styles.wrap, { top: insets.top + 8 }]}>
      <View style={styles.banner}>
        <Nemo size={40} mood="sleepy" floating={false} interactive={false} />
        <View style={{ flex: 1 }}>
          <Text variant="title" color={colors.white}>
            Waking Nemo up…
          </Text>
          <Text variant="caption" color="#CDEFFC">
            The first request after a break can take up to a minute.
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 1000 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
    ...shadow.card,
  },
});
