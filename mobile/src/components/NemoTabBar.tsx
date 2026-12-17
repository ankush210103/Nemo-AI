import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Nemo } from '@/components/nemo/Nemo';
import { Tappable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { haptic } from '@/lib/haptics';
import { colors, shadow } from '@/theme/tokens';

type Icon = ComponentProps<typeof Ionicons>['name'];

const TABS: Record<string, { label: string; icon: Icon; active: Icon }> = {
  index: { label: 'Home', icon: 'home-outline', active: 'home' },
  money: { label: 'Money', icon: 'wallet-outline', active: 'wallet' },
  plan: { label: 'Plan', icon: 'pie-chart-outline', active: 'pie-chart' },
  me: { label: 'You', icon: 'person-circle-outline', active: 'person-circle' },
};

/** Floating tab bar with Nemo sitting in the middle as the main action. */
export function NemoTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const focusedName = state.routes[state.index]?.name;
  if (focusedName === 'nemo') return null; // chat gets the full screen

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const onPress = () => {
            if (focused) return;
            haptic.select();
            navigateToTab(route.key);
          };

          if (route.name === 'nemo') {
            return (
              <Tappable key={route.key} onPress={onPress} style={styles.center} accessibilityLabel="Talk to Nemo" scaleTo={0.9}>
                <View style={styles.centerDisc}>
                  <Nemo size={58} floating={false} interactive={false} mood="happy" />
                </View>
              </Tappable>
            );
          }

          const meta = TABS[route.name];
          if (!meta) return null;
          return (
            <Tappable key={route.key} onPress={onPress} hapticOnPress={false} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
              <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
                <Ionicons name={focused ? meta.active : meta.icon} size={22} color={focused ? colors.primaryDeep : colors.muted} />
              </View>
              <Text variant="caption" color={focused ? colors.primaryDeep : colors.muted} style={{ fontSize: 11 }}>
                {meta.label}
              </Text>
            </Tappable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 30,
    height: 70,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  iconWrap: { width: 44, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: colors.primarySoft },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerDisc: {
    width: 70,
    height: 70,
    borderRadius: 35,
    marginTop: -34,
    backgroundColor: colors.surface,
    borderWidth: 4,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.glow,
  },
});
