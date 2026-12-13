import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, HtmlText, Text } from '../common';
import { fonts, radius, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import type { QuizPost } from '../../store/types/exploreTypes';
import { isHtmlEmpty } from '../../utils/html';
import { CheckIcon } from '../../assets/icons/SvgIcons/CheckIcon';
import { CrossIcon } from '../../assets/icons/SvgIcons/CrossIcon';

export type AnswerSheetProps = {
  /** Post to explain; `null` hides the sheet. */
  post: QuizPost | null;
  onClose: () => void;
};

/**
 * "Answer" bottom sheet (same content as the web AnswerModal, in a clean
 * monochrome style): question · your answer · correct option ·
 * explanation · Got it.
 */
export function AnswerSheet({ post, onClose }: AnswerSheetProps) {
  return (
    <BottomSheet visible={post != null} onClose={onClose}>
      {post ? <AnswerContent post={post} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function AnswerContent({
  post,
  onClose,
}: {
  post: QuizPost;
  onClose: () => void;
}) {
  const { colors, typography } = useTheme();

  const selected = post.options.find(o => o.id === post.userSelectedOptionId);
  const correct = post.options.find(o => o.id === post.correctOptionId);
  const isCorrect = selected != null && selected.id === correct?.id;
  const explanation = isHtmlEmpty(post.explanation)
    ? undefined
    : post.explanation;

  // Rows in one grey group: your answer (✓/✕) and, if different, the
  // correct option (✓).
  const rows: { key: string; label: string; text: string; ok: boolean }[] = [];
  if (selected) {
    rows.push({
      key: 'yours',
      label: strings.quizPost.yourAnswer,
      text: selected.text,
      ok: isCorrect,
    });
  }
  if (correct && !isCorrect) {
    rows.push({
      key: 'correct',
      label: strings.quizPost.correctOption,
      text: correct.text,
      ok: true,
    });
  }

  return (
    <>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.foreground }]}
      >
        {strings.quizPost.answerTitle}
      </Text>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <HtmlText
          html={post.question}
          style={[styles.question, { color: colors.foreground }]}
        />

        {rows.length ? (
          <View style={[styles.group, { backgroundColor: colors.sheetItem }]}>
            {rows.map((row, index) => (
              <View
                key={row.key}
                style={[
                  styles.row,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View style={styles.rowText}>
                  <Text style={[styles.label, { color: colors.muted }]}>
                    {row.label}
                  </Text>
                  <Text style={[typography.body, { color: colors.foreground }]}>
                    {row.text}
                  </Text>
                </View>
                <View
                  accessibilityLabel={
                    row.ok
                      ? strings.quizPost.resultCorrect
                      : strings.quizPost.resultWrong
                  }
                  style={[
                    styles.mark,
                    { borderColor: row.ok ? colors.foreground : colors.muted },
                  ]}
                >
                  {row.ok ? (
                    <CheckIcon size={12} color={colors.foreground} />
                  ) : (
                    <CrossIcon size={12} color={colors.muted} />
                  )}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {explanation ? (
          <View style={styles.explanationBlock}>
            <Text style={[styles.label, { color: colors.muted }]}>
              {strings.quizPost.explanation}
            </Text>
            <HtmlText
              html={explanation}
              style={[styles.explanation, { color: colors.foreground }]}
            />
          </View>
        ) : null}
      </ScrollView>

      <Button title={strings.quizPost.gotIt} onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    textAlign: 'center',
    fontFamily: fonts.body.bold,
    fontSize: 16,
  },
  scroll: { flexGrow: 0 },
  body: { gap: spacing.lg },
  question: {
    fontFamily: fonts.body.semibold,
    fontSize: 16,
    lineHeight: 23,
  },
  group: { borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  rowText: { flex: 1, gap: 2 },
  label: {
    fontFamily: fonts.body.semibold,
    fontSize: 12,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  explanationBlock: { gap: spacing.xs },
  explanation: {
    fontFamily: fonts.body.regular,
    fontSize: 15,
    lineHeight: 22,
  },
});
