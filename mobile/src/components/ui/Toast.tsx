import { Ionicons } from '@expo/vector-icons';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/lib/haptics';
import { colors, radius, shadow } from '@/theme/tokens';
import { Text } from './Text';

type Tone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

const toneStyle: Record<Tone, { icon: 'checkmark-circle' | 'alert-circle' | 'information-circle'; color: string }> = {
  success: { icon: 'checkmark-circle', color: colors.primary },
  error: { icon: 'alert-circle', color: colors.coral },
  info: { icon: 'information-circle', color: colors.lavender },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const show = useCallback((message: string, tone: Tone = 'success') => {
    const id = nextId.current++;
    if (tone === 'error') haptic.error();
    else if (tone === 'success') haptic.success();
    setItems((list) => [...list.slice(-1), { id, message, tone }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <View pointerEvents="none" style={[styles.host, { top: insets.top + 8 }]}>
        {items.map((t) => (
          <Animated.View key={t.id} entering={FadeInUp.springify().damping(16)} exiting={FadeOutUp} style={styles.toast}>
            <Ionicons name={toneStyle[t.tone].icon} size={20} color={toneStyle[t.tone].color} />
            <Text variant="small" color={colors.white} style={{ flex: 1 }}>
              {t.message}
            </Text>
          </Animated.View>
        ))}
      </View>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, gap: 8, zIndex: 999 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
    ...shadow.card,
  },
});
