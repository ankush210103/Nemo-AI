import { Stack } from 'expo-router';
import { DraftProvider } from '@/components/onboarding/draft';
import { colors } from '@/theme/tokens';

export default function OnboardingLayout() {
  return (
    <DraftProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }} />
    </DraftProvider>
  );
}
