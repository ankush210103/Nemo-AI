import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/tokens';
import { Tappable } from './Pressable';
import { Text } from './Text';

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Sticky content pinned to the bottom (e.g. a primary button). */
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** Extra bottom space so content clears the floating tab bar. */
  tabBarSpace?: boolean;
  edges?: { top?: boolean };
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  footer,
  refreshing,
  onRefresh,
  contentStyle,
  tabBarSpace,
  edges = { top: true },
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const top = edges.top ? insets.top + 8 : 8;
  const bottom = (tabBarSpace ? 110 : 24) + (footer ? 0 : insets.bottom);
  const pad = padded ? { paddingHorizontal: 20 } : null;

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[{ paddingTop: top, paddingBottom: bottom }, pad, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingTop: top }, pad, contentStyle]}>{children}</View>
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {body}
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

interface HeaderProps {
  title?: string;
  eyebrow?: string;
  right?: ReactNode;
  onBack?: () => void;
  back?: boolean;
}

/** Compact in-page header with an optional back button, matching the app's soft style. */
export function Header({ title, eyebrow, right, onBack, back = true }: HeaderProps) {
  return (
    <View style={styles.header}>
      {back ? (
        <Tappable
          accessibilityLabel="Go back"
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Tappable>
      ) : null}
      <View style={{ flex: 1 }}>
        {eyebrow ? (
          <Text variant="label" color={colors.primaryDeep}>
            {eyebrow}
          </Text>
        ) : null}
        {title ? <Text variant="h2">{title}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
