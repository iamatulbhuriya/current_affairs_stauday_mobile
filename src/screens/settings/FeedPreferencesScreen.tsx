import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';
import {
  Button,
  ChipSelect,
  ScreenHeader,
  Text,
  showToast,
} from '../../components/common';
import { PrefBlock } from '../signup/SignupLayout';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { LANGUAGES } from '../../constants/languages';
import {
  CAT_MAX,
  CAT_MIN,
  clampSelect,
  EXAM_MAX,
  EXAM_MIN,
  filterExamsByState,
  LANG_MAX,
  LANG_MIN,
} from '../../constants/signup';
import { withAlpha } from '../../utils/color';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import { useFeedPreferences } from '../../store/slices/profileSlice/feedPreferencesHooks';

const t = strings.feedPreferences;

type Field = 'languages' | 'exams' | 'categories';

const sameIds = (a: number[], b: number[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

/**
 * Feed preferences — the web `/settings/feed-preferences` page: 1–2
 * languages, 1–3 target exams and 3–8 categories behind the For You feed.
 * Choices come from `api/signup/options`; saved with `PUT api/preferences`.
 */
export default function FeedPreferencesScreen({
  navigation,
}: RootStackScreenProps<'FeedPreferences'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { userProfile } = useProfile();
  const { options, saved, loading, loadError, reload, saving, save } =
    useFeedPreferences();

  const [languageIds, setLanguageIds] = useState<number[]>([]);
  const [examIds, setExamIds] = useState<number[]>([]);
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [done, setDone] = useState(false);

  // Start from the saved picks once they load.
  useEffect(() => {
    if (saved) {
      setLanguageIds(saved.language_ids);
      setExamIds(saved.exam_ids);
      setCategoryIds(saved.category_ids);
    }
  }, [saved]);

  const languageOptions = useMemo(
    () => LANGUAGES.map(l => ({ id: l.id, name: l.title })),
    [],
  );
  // National exams plus exams of the user's own state (web: same).
  const examOptions = useMemo(
    () =>
      filterExamsByState(options?.exams ?? [], userProfile?.state).map(
        ({ id, name }) => ({ id, name }),
      ),
    [options, userProfile?.state],
  );
  const categoryOptions = options?.categories ?? [];

  const hasChanges =
    !!saved &&
    (!sameIds(languageIds, saved.language_ids) ||
      !sameIds(examIds, saved.exam_ids) ||
      !sameIds(categoryIds, saved.category_ids));

  usePreventRemove(hasChanges && !done, ({ data }) => {
    Alert.alert(t.discardTitle, t.discardBody, [
      { text: t.keepEditing, style: 'cancel' },
      {
        text: t.discard,
        style: 'destructive',
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });

  useEffect(() => {
    if (done) {
      navigation.goBack();
    }
  }, [done, navigation]);

  const clearError = (field: Field) => {
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const onSave = async () => {
    if (saving || !hasChanges) {
      return;
    }
    // Same rules as the web; empty lists (old API) don't block saving.
    const next: Partial<Record<Field, string>> = {};
    if (languageIds.length < LANG_MIN) {
      next.languages = t.languagesRequired;
    }
    if (examOptions.length > 0 && examIds.length < EXAM_MIN) {
      next.exams = strings.signup.errors.exams(EXAM_MIN, EXAM_MAX);
    }
    if (categoryOptions.length > 0 && categoryIds.length < CAT_MIN) {
      next.categories = strings.signup.errors.categories(CAT_MIN, CAT_MAX);
    }
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }
    try {
      await save({
        language_ids: languageIds,
        category_ids: categoryIds,
        exam_ids: examIds,
      });
      showToast(t.saved);
      setDone(true);
    } catch (err: any) {
      showToast(err?.message || t.failed);
    }
  };

  const line = withAlpha(colors.foreground, 0.12);
  const disabled = saving || !hasChanges;

  let body: React.ReactNode;
  if (loading && !saved) {
    body = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.muted} />
      </View>
    );
  } else if (loadError && !saved) {
    body = (
      <View style={styles.center}>
        <Text
          style={[styles.subtitle, styles.centerText, { color: colors.muted }]}
        >
          {t.loadFailed}
        </Text>
        <Button
          title={t.retry}
          variant="secondary"
          size="sm"
          onPress={reload}
        />
      </View>
    );
  } else {
    body = (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {t.subtitle}
        </Text>

        <PrefBlock error={errors.languages}>
          <ChipSelect
            mode="multi"
            max={LANG_MAX}
            label={strings.signup.languages(languageIds.length, LANG_MAX)}
            description={t.languagesHint}
            options={languageOptions}
            value={languageIds}
            onChange={next => {
              setLanguageIds(clampSelect(next, LANG_MAX));
              clearError('languages');
            }}
          />
        </PrefBlock>

        {examOptions.length ? (
          <PrefBlock error={errors.exams}>
            <ChipSelect
              mode="multi"
              max={EXAM_MAX}
              label={strings.signup.exams(examIds.length, EXAM_MAX)}
              description={t.examsHint(EXAM_MIN, EXAM_MAX)}
              searchable
              searchPlaceholder={t.searchExams}
              options={examOptions}
              value={examIds}
              onChange={next => {
                setExamIds(clampSelect(next, EXAM_MAX));
                clearError('exams');
              }}
            />
          </PrefBlock>
        ) : null}

        {categoryOptions.length ? (
          <PrefBlock error={errors.categories}>
            <ChipSelect
              mode="multi"
              max={CAT_MAX}
              label={strings.signup.categories(categoryIds.length, CAT_MAX)}
              description={t.categoriesHint(CAT_MIN, CAT_MAX)}
              searchable
              searchPlaceholder={t.searchCategories}
              options={categoryOptions}
              value={categoryIds}
              onChange={next => {
                setCategoryIds(clampSelect(next, CAT_MAX));
                clearError('categories');
              }}
            />
          </PrefBlock>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t.title} bordered />
      {body}
      {saved ? (
        <View
          style={[
            styles.actions,
            {
              paddingBottom: insets.bottom + 12,
              backgroundColor: colors.background,
              borderTopColor: line,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled, busy: saving }}
            disabled={disabled}
            onPress={onSave}
            style={({ pressed }) => [
              styles.submit,
              { backgroundColor: colors.foreground },
              disabled && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            {saving ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={[styles.submitText, { color: colors.background }]}>
                {t.save}
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  centerText: { textAlign: 'center' },
  subtitle: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  actions: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  submit: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
});
