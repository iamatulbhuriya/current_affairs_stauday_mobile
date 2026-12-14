import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';
import {
  Input,
  ListTextInput,
  ScreenHeader,
  SelectField,
  Text,
  showToast,
} from '../../components/common';
import { CrossIcon } from '../../assets/icons/SvgIcons/CrossIcon';
import { FieldError, FieldLabel } from '../signup/SignupLayout';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { LANGUAGES } from '../../constants/languages';
import { filterExamsByState, INDIAN_STATES } from '../../constants/signup';
import {
  isAllExamsCategoryName,
  isCurrentAffairsCategoryName,
  POST_MAX_EXAMS,
  POST_MAX_OPTIONS,
  POST_MIN_OPTIONS,
} from '../../constants/createPost';
import { htmlToEditableText, plainTextToHtml } from '../../utils/html';
import { withAlpha } from '../../utils/color';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import { useCreatePost } from '../../store/slices/exploreSlice/exploreHooks';

const t = strings.createPost;

type Option = { id: string; text: string };
type FieldErrors = Partial<
  Record<
    | 'category'
    | 'language'
    | 'exams'
    | 'question'
    | 'options'
    | 'correct'
    | 'explanation',
    string
  >
>;

/** Same id shape as the web (`opt-xxxxxxxx`). */
const newOptionId = () =>
  `opt-${Math.random().toString(36).slice(2, 6)}${Date.now()
    .toString(36)
    .slice(-4)}`;

const stateName = (code?: string | null) =>
  INDIAN_STATES.find(s => s.code === code)?.name;

/** Options as sent to the API: trimmed, empty ones dropped. */
const filledOptions = (options: Option[]) =>
  options.map(o => ({ ...o, text: o.text.trim() })).filter(o => o.text);

/**
 * "Post a quiz" — the web `/explore/compose` page (PostQuizModal):
 * category, language, exams (or "All exams" for current-affairs style
 * categories), optional audience for managers/admins, question, 2–4
 * options with the correct one marked, explanation, and "Save as draft".
 * Posts to `POST api/explore/posts`.
 *
 * With `params.post` it edits that post instead (`PUT api/explore/posts`),
 * like the web edit modal: once a published post has votes its question
 * and options are locked unless it's moved back to draft.
 */
export default function CreatePostScreen({
  navigation,
  route,
}: RootStackScreenProps<'CreatePost'>) {
  const editing = route.params?.post;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { userProfile } = useProfile();
  const { categories, exams, optionsLoading, submitting, submit, update } =
    useCreatePost();

  const userState = userProfile?.state;
  const userType = userProfile?.user_type;
  const canChooseScope = userType === 'manager' || userType === 'admin';

  // Starting values: the post being edited, or an empty form.
  const [initial] = useState(() => ({
    categoryId: editing?.categoryId ?? 0,
    languageId: editing?.languageId ?? LANGUAGES[0].id,
    examIds: editing?.examIds ?? [],
    scope: editing?.scope ?? null,
    question: htmlToEditableText(editing?.question),
    options: editing?.options.length
      ? editing.options.map(o => ({ ...o }))
      : [
          { id: newOptionId(), text: '' },
          { id: newOptionId(), text: '' },
        ],
    correctId: editing?.correctOptionId ?? '',
    explanation: htmlToEditableText(editing?.explanation),
    isDraft: editing?.status === 'draft',
  }));

  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [languageId, setLanguageId] = useState<number>(initial.languageId);
  const [examIds, setExamIds] = useState<number[]>(initial.examIds);
  // Managers/admins: until they pick, scope follows the exams (a state exam
  // selected = that state, otherwise All India) — same as the web.
  const [pickedScope, setPickedScope] = useState<string | null>(initial.scope);
  const [question, setQuestion] = useState(initial.question);
  const [options, setOptions] = useState<Option[]>(initial.options);
  const [correctId, setCorrectId] = useState(initial.correctId);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [isDraft, setIsDraft] = useState(initial.isDraft);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  // Set after a successful post: lifts the discard guard, then closes.
  const [posted, setPosted] = useState(false);

  const clearError = (key: keyof FieldErrors) => {
    if (errors[key]) {
      setErrors(prev => ({ ...prev, [key]: undefined }));
    }
  };

  // Category is fixed (picker disabled): new posts are always Current Affairs,
  // set once categories load. Editing keeps the post's own category.
  const defaultCategoryId = editing
    ? 0
    : categories.find(c => isCurrentAffairsCategoryName(c.name))?.id ?? 0;
  useEffect(() => {
    if (defaultCategoryId && categoryId === 0) {
      setCategoryId(defaultCategoryId);
    }
  }, [defaultCategoryId, categoryId]);

  const categoryName = categories.find(c => c.id === categoryId)?.name;
  const isAllExams = isAllExamsCategoryName(categoryName);

  const examOptions = useMemo(
    () =>
      // National exams + the author's state (managers/admins see all).
      filterExamsByState(exams, canChooseScope ? null : userState).map(e => {
        const st = stateName(e.state);
        return { id: e.id, name: st ? `${e.name} (${st})` : e.name };
      }),
    [exams, canChooseScope, userState],
  );

  const examState = isAllExams
    ? undefined
    : examIds
        .map(id => exams.find(e => e.id === id)?.state)
        .find((s): s is string => !!s);
  const scope = pickedScope ?? examState ?? 'national';
  const scopeOptions = useMemo(
    () => [
      { id: 'national', name: t.allIndia },
      ...INDIAN_STATES.map(s => ({ id: s.code, name: t.onlyState(s.name) })),
    ],
    [],
  );

  const languageOptions = useMemo(
    () => LANGUAGES.map(l => ({ id: l.id, name: l.title })),
    [],
  );
  const categoryOptions = useMemo(
    () => categories.map(c => ({ id: c.id, name: c.name })),
    [categories],
  );

  // Voted posts: question/options locked unless moved back to draft.
  const contentLocked = !!editing?.hasVotes && !isDraft;

  const questionChanged = question.trim() !== initial.question.trim();
  const optionsChanged =
    JSON.stringify(filledOptions(options)) !==
    JSON.stringify(filledOptions(initial.options));
  const explanationChanged = explanation.trim() !== initial.explanation.trim();

  const dirty = editing
    ? questionChanged ||
      optionsChanged ||
      explanationChanged ||
      categoryId !== initial.categoryId ||
      languageId !== initial.languageId ||
      examIds.join() !== initial.examIds.join() ||
      pickedScope !== initial.scope ||
      correctId !== initial.correctId ||
      isDraft !== initial.isDraft
    : !!question.trim() ||
      !!explanation.trim() ||
      options.some(o => o.text.trim()) ||
      // The pre-filled Current Affairs default alone isn't an edit.
      (categoryId > 0 && categoryId !== defaultCategoryId) ||
      examIds.length > 0;

  // Ask before throwing away a half-written quiz (Cancel, back, swipe).
  usePreventRemove(dirty && !posted, ({ data }) => {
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
    if (posted) {
      navigation.goBack();
    }
  }, [posted, navigation]);

  const updateOption = (id: string, text: string) => {
    setOptions(prev => prev.map(o => (o.id === id ? { ...o, text } : o)));
    clearError('options');
  };
  const addOption = () => {
    if (options.length < POST_MAX_OPTIONS) {
      setOptions(prev => [...prev, { id: newOptionId(), text: '' }]);
    }
  };
  const removeOption = (id: string) => {
    if (options.length <= POST_MIN_OPTIONS) {
      return;
    }
    setOptions(prev => prev.filter(o => o.id !== id));
    if (correctId === id) {
      setCorrectId('');
    }
  };

  const onSubmit = async () => {
    if (submitting) {
      return;
    }
    setFormError('');
    const filled = filledOptions(options);
    const validCorrect = filled.some(o => o.id === correctId) ? correctId : '';

    // Same rules as the web: exams + explanation only needed to publish.
    const next: FieldErrors = {};
    if (categoryId <= 0) {
      next.category = t.errors.category;
    }
    if (languageId <= 0) {
      next.language = t.errors.language;
    }
    if (!isDraft && !isAllExams && examIds.length === 0) {
      next.exams = t.errors.exams;
    }
    // A lone "• " counts as empty, so check the HTML that will be sent.
    const questionHtml = plainTextToHtml(question);
    const explanationHtml = plainTextToHtml(explanation);
    if (!questionHtml) {
      next.question = t.errors.question;
    }
    if (filled.length < POST_MIN_OPTIONS) {
      next.options = t.errors.options(POST_MIN_OPTIONS);
    }
    if (!validCorrect) {
      next.correct = t.errors.correct;
    }
    if (!isDraft && !explanationHtml) {
      next.explanation = t.errors.explanation;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }

    const status = isDraft ? 'draft' : 'active';
    const common = {
      status,
      category_id: categoryId,
      language_id: languageId,
      exam_ids: isAllExams ? [] : examIds,
      // Only managers/admins choose; for everyone else the server decides.
      scope: canChooseScope ? scope : undefined,
    } as const;

    try {
      if (editing) {
        // Unchanged rich text keeps its original HTML (and any bold/italic
        // added on the web). Question/options are only sent when edited:
        // the server rejects them on voted posts (web: same).
        const sendContent =
          !contentLocked && (questionChanged || optionsChanged);
        await update({
          id: Number(editing.id),
          ...common,
          ...(sendContent
            ? {
                post_type: editing.postType ?? 'quiz',
                question: questionChanged ? questionHtml : editing.question,
                options: filled,
              }
            : {}),
          correct_option_id: validCorrect || null,
          explanation: explanationChanged
            ? explanationHtml || null
            : editing.explanation || null,
        });
        showToast(
          isDraft ? t.draftUpdated : initial.isDraft ? t.published : t.updated,
        );
      } else {
        await submit({
          post_type: 'quiz',
          ...common,
          question: questionHtml,
          options: filled,
          correct_option_id: validCorrect,
          explanation: explanationHtml || undefined,
        });
        showToast(isDraft ? t.draftSaved : t.posted);
      }
      setPosted(true);
    } catch (e: any) {
      const message: string = e?.message || t.failed;
      setFormError(message);
      showToast(message);
    }
  };

  const line = withAlpha(colors.foreground, 0.12);
  const filledOptionCount = options.filter(o => o.text.trim()).length;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={
          editing ? (initial.isDraft ? t.editDraftTitle : t.editTitle) : t.title
        }
        bordered
      />

      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.hint, { color: colors.muted }]}>
          {editing?.hasVotes ? t.lockedHint : t.hint}
        </Text>

        <SelectField
          label={t.category}
          placeholder={t.selectCategory}
          searchPlaceholder={t.searchCategories}
          options={categoryOptions}
          value={categoryId || null}
          onChange={v => {
            setCategoryId(Number(v));
            clearError('category');
          }}
          error={errors.category}
          emptyText={optionsLoading ? t.loading : undefined}
          disabled
        />

        <SelectField
          label={t.language}
          placeholder={t.selectLanguage}
          options={languageOptions}
          value={languageId || null}
          onChange={v => {
            setLanguageId(Number(v));
            clearError('language');
          }}
          error={errors.language}
        />

        {isAllExams ? (
          <View>
            <FieldLabel label={t.exams} hint={t.allExamsHint} />
            <View
              style={[
                styles.staticChip,
                { backgroundColor: colors.foreground },
              ]}
            >
              <Text
                style={[styles.staticChipText, { color: colors.background }]}
              >
                {t.allExams}
              </Text>
            </View>
          </View>
        ) : (
          <SelectField
            multiple
            max={POST_MAX_EXAMS}
            label={t.exams}
            hint={t.examsHint(POST_MAX_EXAMS)}
            placeholder={t.selectExams}
            searchable
            searchPlaceholder={t.searchExams}
            options={examOptions}
            value={examIds}
            onChange={next => {
              setExamIds(next.map(Number).slice(0, POST_MAX_EXAMS));
              clearError('exams');
            }}
            error={errors.exams}
            emptyText={optionsLoading ? t.loading : undefined}
          />
        )}

        {canChooseScope ? (
          <SelectField
            label={t.scope}
            hint={
              scope === 'national'
                ? t.scopeNational
                : t.scopeState(stateName(scope) ?? scope)
            }
            placeholder={t.allIndia}
            searchable
            searchPlaceholder={t.searchStates}
            options={scopeOptions}
            value={scope}
            onChange={v => setPickedScope(String(v))}
          />
        ) : null}

        <View>
          <FieldLabel label={t.question} />
          <ListTextInput
            value={question}
            onChangeText={v => {
              setQuestion(v);
              clearError('question');
            }}
            placeholder={t.questionPlaceholder}
            editable={!contentLocked}
            textAlignVertical="top"
            style={styles.questionInput}
            error={errors.question}
            accessibilityLabel={t.question}
          />
        </View>

        <View style={styles.optionsBlock}>
          <FieldLabel label={t.options} hint={t.optionsHint} />
          {options.map((opt, index) => {
            const isCorrect = opt.id === correctId;
            return (
              <View key={opt.id} style={styles.optionRow}>
                <Pressable
                  onPress={() => {
                    setCorrectId(opt.id);
                    clearError('correct');
                  }}
                  hitSlop={6}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isCorrect }}
                  accessibilityLabel={t.markCorrect(index + 1)}
                  style={[
                    styles.radio,
                    isCorrect ? styles.radioOn : styles.radioOff,
                    { borderColor: isCorrect ? colors.foreground : line },
                  ]}
                />
                <Input
                  value={opt.text}
                  editable={!contentLocked}
                  onChangeText={v => updateOption(opt.id, v)}
                  placeholder={t.optionPlaceholder(index + 1)}
                  containerStyle={styles.flex}
                  accessibilityLabel={t.optionPlaceholder(index + 1)}
                />
                <Pressable
                  onPress={() => removeOption(opt.id)}
                  disabled={contentLocked || options.length <= POST_MIN_OPTIONS}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t.removeOption(index + 1)}
                  style={[
                    styles.remove,
                    (contentLocked || options.length <= POST_MIN_OPTIONS) &&
                      styles.disabled,
                  ]}
                >
                  <CrossIcon size={14} color={colors.muted} />
                </Pressable>
              </View>
            );
          })}
          {options.length < POST_MAX_OPTIONS && !contentLocked ? (
            <Pressable
              onPress={addOption}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.addOption,
                { borderColor: line },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[styles.addOptionText, { color: colors.foreground }]}
              >
                {t.addOption}
              </Text>
            </Pressable>
          ) : null}
          {errors.options ? <FieldError message={errors.options} /> : null}
          {errors.correct && filledOptionCount >= POST_MIN_OPTIONS ? (
            <FieldError message={errors.correct} />
          ) : null}
        </View>

        <View>
          <FieldLabel label={t.explanation} />
          <ListTextInput
            value={explanation}
            onChangeText={v => {
              setExplanation(v);
              clearError('explanation');
            }}
            placeholder={t.explanationPlaceholder}
            textAlignVertical="top"
            style={styles.explanationInput}
            error={errors.explanation}
            accessibilityLabel={t.explanation}
          />
        </View>

        <View style={[styles.draftRow, { borderColor: line }]}>
          <View style={styles.flex}>
            <Text style={[styles.draftTitle, { color: colors.foreground }]}>
              {t.draftTitle}
            </Text>
            <Text style={[styles.hint, { color: colors.muted }]}>
              {t.draftHint}
            </Text>
          </View>
          <Switch
            value={isDraft}
            onValueChange={setIsDraft}
            accessibilityLabel={t.draftTitle}
          />
        </View>
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ opened: insets.bottom }}>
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
          {formError ? (
            <Text
              style={[styles.formError, { color: colors.danger }]}
              accessibilityRole="alert"
            >
              {formError}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting, busy: submitting }}
            disabled={submitting}
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.submit,
              { backgroundColor: colors.foreground },
              submitting && styles.busy,
              pressed && styles.pressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={[styles.submitText, { color: colors.background }]}>
                {editing
                  ? isDraft
                    ? t.saveDraft
                    : initial.isDraft
                    ? t.publish
                    : t.save
                  : isDraft
                  ? t.saveDraft
                  : t.post}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  hint: { fontFamily: fonts.body.regular, fontSize: 13, lineHeight: 18 },
  staticChip: {
    alignSelf: 'flex-start',
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    justifyContent: 'center',
  },
  staticChipText: { fontFamily: fonts.body.semibold, fontSize: 14 },
  questionInput: { minHeight: 96, paddingTop: 12 },
  explanationInput: { minHeight: 120, paddingTop: 12 },
  optionsBlock: { gap: 10 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  radio: { width: 22, height: 22, borderRadius: 11 },
  // Thick ring = filled dot look for the correct answer.
  radioOn: { borderWidth: 7 },
  radioOff: { borderWidth: 2 },
  remove: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  addOption: {
    minHeight: 44,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addOptionText: { fontFamily: fonts.body.semibold, fontSize: 14 },
  draftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: 16,
  },
  draftTitle: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  actions: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  formError: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  submit: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  busy: { opacity: 0.55 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
});
