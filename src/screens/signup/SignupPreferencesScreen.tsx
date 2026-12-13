import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { ChipSelect } from '../../components/common';
import { useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { LANGUAGES } from '../../constants/languages';
import { CAT_MAX, clampSelect, LANG_MAX } from '../../constants/signup';
import type { SignupStackScreenProps } from '../../navigators/types';
import { useSignup } from '../../store/slices/signupSlice/signupHooks';
import { PrefBlock, SignupLayout } from './SignupLayout';

/** Step 3 — Preferences: 1–2 languages + 3–8 categories. */
export default function SignupPreferencesScreen({
  navigation,
}: SignupStackScreenProps<'SignupPreferences'>) {
  const { colors } = useTheme();
  const signup = useSignup();
  const { errors, clearError, optionsLoaded, optionsLoading, loadOptions } =
    signup;
  const languageOptions = useMemo(
    () => LANGUAGES.map(l => ({ id: l.id, name: l.title })),
    [],
  );

  // Retry if the prefetch on step 1 failed.
  useEffect(() => {
    if (!optionsLoaded && !optionsLoading) {
      loadOptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on enter
  }, []);

  const onNext = () => {
    if (signup.validateStep(2)) {
      navigation.navigate('SignupExams');
    }
  };

  return (
    <SignupLayout step={2} onNext={onNext} onBack={navigation.goBack}>
      <PrefBlock error={errors.languages}>
        <ChipSelect
          mode="multi"
          max={LANG_MAX}
          label={strings.signup.languages(signup.languageIds.length, LANG_MAX)}
          description={strings.signup.languagesHint}
          options={languageOptions}
          value={signup.languageIds}
          onChange={next => {
            signup.patchDraft({ languageIds: clampSelect(next, LANG_MAX) });
            if (errors.languages) {
              clearError('languages');
            }
          }}
        />
      </PrefBlock>

      <PrefBlock error={errors.categories}>
        <ChipSelect
          mode="multi"
          max={CAT_MAX}
          label={strings.signup.categories(signup.categoryIds.length, CAT_MAX)}
          description={strings.signup.categoriesHint}
          options={signup.options.categories}
          value={signup.categoryIds}
          onChange={next => {
            signup.patchDraft({ categoryIds: clampSelect(next, CAT_MAX) });
            if (errors.categories) {
              clearError('categories');
            }
          }}
        />
        {optionsLoading && !optionsLoaded ? (
          <ActivityIndicator
            style={styles.loader}
            color={colors.muted}
            accessibilityLabel={strings.signup.loadingOptions}
          />
        ) : null}
      </PrefBlock>
    </SignupLayout>
  );
}

const styles = StyleSheet.create({
  loader: { alignSelf: 'flex-start' },
});
