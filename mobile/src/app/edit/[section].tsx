import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { DraftProvider, SECTIONS, useDraft } from '@/components/onboarding/draft';
import { SECTION_FORMS, sectionError } from '@/components/onboarding/SectionForms';
import { Button } from '@/components/ui/Button';
import { Header, Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useInvalidateFinance } from '@/hooks/queries';
import type { OnboardingSection } from '@/lib/types';
import { colors } from '@/theme/tokens';

/** Settings → edit one part of the financial profile, reusing the onboarding forms. */
export default function EditSection() {
  return (
    <DraftProvider>
      <EditSectionInner />
    </DraftProvider>
  );
}

function EditSectionInner() {
  const { section } = useLocalSearchParams<{ section: OnboardingSection }>();
  const meta = SECTIONS.find((s) => s.key === section) ?? SECTIONS[0];
  const { draft, update, saveSection, loaded } = useDraft();
  const invalidate = useInvalidateFinance();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const Form = SECTION_FORMS[meta.key];

  const save = async () => {
    const problem = sectionError(meta.key, draft);
    if (problem) return setError(problem);
    setSaving(true);
    try {
      await saveSection(meta.key);
      await invalidate();
      toast('Saved — Nemo is up to date');
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      footer={
        <View style={{ gap: 6 }}>
          {error ? (
            <Text variant="small" color={colors.coral} align="center">
              {error}
            </Text>
          ) : null}
          <Button title="Save changes" loading={saving} onPress={save} disabled={!loaded} />
        </View>
      }
    >
      <Header eyebrow="Your profile" title={`${meta.emoji}  ${meta.title}`} />
      {loaded ? (
        <Form draft={draft} update={update} />
      ) : (
        <View style={{ gap: 12 }}>
          <Skeleton height={56} />
          <Skeleton height={56} />
          <Skeleton height={56} />
        </View>
      )}
    </Screen>
  );
}
