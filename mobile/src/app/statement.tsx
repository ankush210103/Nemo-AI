import { router } from 'expo-router';
import { StatementFlow } from '@/components/finance/StatementFlow';
import { Header, Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useInvalidateFinance } from '@/hooks/queries';

/** Import another statement after onboarding. Planned amounts are only filled where empty. */
export default function StatementImport() {
  const invalidate = useInvalidateFinance();
  const toast = useToast();
  return (
    <Screen>
      <Header eyebrow="Import" title="Bank statement" />
      <StatementFlow
        onDone={async ({ imported }) => {
          await invalidate();
          toast(`${imported} transactions added`);
          router.replace('/money');
        }}
      />
    </Screen>
  );
}
