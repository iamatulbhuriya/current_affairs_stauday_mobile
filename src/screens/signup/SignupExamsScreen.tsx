import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { ChipSelect, Text, showToast } from '../../components/common';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { clampSelect, EXAM_MAX } from '../../constants/signup';
import type { SignupStackScreenProps } from '../../navigators/types';
import {
  stepForSignupError,
  useSignup,
} from '../../store/slices/signupSlice/signupHooks';
import { PrefBlock, SignupLayout } from './SignupLayout';
import { routeForStep } from './signupRoutes';

/** Step 4 — Exams: 1–3 target exams, then create the account. */
export default function SignupExamsScreen({
  navigation,
}: SignupStackScreenProps<'SignupExams'>) {
  const { colors } = useTheme();
  const signup = useSignup();
  const {
    errors,
    clearError,
    examIds,
    examOptions,
    options,
    categoryIds,
    mergeCategories,
    patchDraft,
  } = signup;
  const [formError, setFormError] = useState('');

  // Drop picked exams that no longer match the chosen state (web: same).
  useEffect(() => {
    if (!examIds.length || !options.exams.length) {
      return;
    }
    const allowed = new Set(examOptions.map(e => e.id));
    const kept = examIds.filter(id => allowed.has(id));
    if (kept.length !== examIds.length) {
      patchDraft({ examIds: kept });
    }
  }, [examIds, examOptions, options.exams.length, patchDraft]);

  // Picking an exam also adds its related categories (max 8).
  useEffect(() => {
    if (!examIds.length) {
      return;
    }
    const related = options.subcategories
      .filter(sc => sc.exam_id != null && examIds.includes(Number(sc.exam_id)))
      .map(sc => Number(sc.category_id))
      .filter(id => Number.isFinite(id) && id > 0);
    if (related.length) {
      mergeCategories(related);
    }
  }, [examIds, options.subcategories, mergeCategories]);

  const relatedCategoryNames = useMemo(() => {
    if (!examIds.length) {
      return [];
    }
    const ids = new Set(
      options.subcategories
        .filter(
          sc => sc.exam_id != null && examIds.includes(Number(sc.exam_id)),
        )
        .map(sc => Number(sc.category_id)),
    );
    return options.categories
      .filter(c => ids.has(c.id) && categoryIds.includes(c.id))
      .map(c => c.name);
  }, [examIds, options, categoryIds]);

  const onCreate = async () => {
    setFormError('');
    if (!signup.validateStep(3)) {
      return;
    }
    try {
      const body = await signup.submit();
      showToast(body?.message || strings.signup.success);
      // Signed in: replace Login + the signup flow with the app. Reset the
      // root stack (the parent), not just this signup stack.
      navigation.getParent()?.reset({
        index: 0,
        routes: [{ name: 'MainTabs', params: { screen: 'Home' } }],
      });
    } catch (e: any) {
      const message: string = e?.message || strings.signup.failed;
      const target = stepForSignupError(e?.code ?? '');
      if (target) {
        // Send the user back to the step with the bad field (web: setStep).
        signup.addErrors({ [target.field]: message });
        if (target.step !== 3) {
          navigation.navigate(routeForStep(target.step));
        }
      } else {
        setFormError(message);
        showToast(message);
      }
    }
  };

  return (
    <SignupLayout
      step={3}
      onNext={onCreate}
      onBack={navigation.goBack}
      busy={signup.submitting}
      formError={formError}
    >
      <PrefBlock error={errors.exams}>
        <ChipSelect
          mode="multi"
          max={EXAM_MAX}
          label={strings.signup.exams(examIds.length, EXAM_MAX)}
          description={strings.signup.examsHint}
          searchable
          searchPlaceholder={strings.signup.searchExams}
          options={examOptions}
          value={examIds}
          onChange={next => {
            patchDraft({ examIds: clampSelect(next, EXAM_MAX) });
            if (errors.exams) {
              clearError('exams');
            }
          }}
        />
        {signup.optionsLoading && !signup.optionsLoaded ? (
          <ActivityIndicator
            style={styles.loader}
            color={colors.muted}
            accessibilityLabel={strings.signup.loadingOptions}
          />
        ) : null}
        {relatedCategoryNames.length ? (
          <Text style={[styles.hint, { color: colors.muted }]}>
            {strings.signup.relatedCategories(relatedCategoryNames.join(', '))}
          </Text>
        ) : null}
      </PrefBlock>
    </SignupLayout>
  );
}

const styles = StyleSheet.create({
  loader: { alignSelf: 'flex-start' },
  hint: { fontFamily: fonts.body.regular, fontSize: 13, lineHeight: 18 },
});
