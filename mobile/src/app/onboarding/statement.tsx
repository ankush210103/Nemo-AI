import { router } from 'expo-router';
import { StatementFlow } from '@/components/finance/StatementFlow';
import { useDraft } from '@/components/onboarding/draft';
import { Header, Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';

/**
 * Statement path in onboarding: once imported, income and expenses are pre-filled from the
 * statement, so we mark those sections done and continue with the remaining questions.
 */
export default function OnboardingStatement() {
  const toast = useToast();
  const { reload } = useDraft();
  return (
    <Screen>
      <Header eyebrow="Fastest setup" title="Import a statement" />
      <StatementFlow
        onDone={async ({ imported }) => {
          toast(`${imported} transactions imported`);
          const { profile } = await api.profile();
          const done = Array.from(new Set([...profile.completedSections, 'income', 'expenses'] as const));
          await api.updateProfile({ completedSections: done });
          await reload();
          router.replace({ pathname: '/onboarding/manual', params: { start: 'personal' } });
        }}
      />
    </Screen>
  );
}
