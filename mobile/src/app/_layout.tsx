import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '@/components/nemo/AnimatedSplash';
import { ServerWakeBanner } from '@/components/ServerWakeBanner';
import { ToastProvider } from '@/components/ui/Toast';
import { wakeServer } from '@/lib/api';
import { AuthProvider, useAuth } from '@/lib/auth';
import { registerForPush, scheduleReminders, useNotificationRouting } from '@/lib/notifications';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Start waking the API (free hosting sleeps when idle) while the splash animation plays.
wakeServer();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <RootNavigator />
            <ServerWakeBanner />
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { status, user } = useAuth();
  const [introDone, setIntroDone] = useState(false);
  const onboarded = status === 'signedIn' && !!user?.onboardingCompleted;
  const finishIntro = useCallback(() => setIntroDone(true), []);

  useNotificationRouting(onboarded && introDone);

  useEffect(() => {
    if (!onboarded || !user) return;
    registerForPush();
    scheduleReminders(user.notificationPrefs).catch(() => {});
  }, [onboarded, user]);

  if (!introDone) return <AnimatedSplash ready={status !== 'loading'} onDone={finishIntro} />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={status === 'signedIn' && !user?.onboardingCompleted}>
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="transaction" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="goal" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="afford" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="budget" />
        <Stack.Screen name="income" />
        <Stack.Screen name="chats" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="statement" />
        <Stack.Screen name="edit/[section]" />
        <Stack.Screen name="settings/notifications" />
        <Stack.Screen name="settings/privacy" />
        <Stack.Screen name="settings/account" />
      </Stack.Protected>
    </Stack>
  );
}
