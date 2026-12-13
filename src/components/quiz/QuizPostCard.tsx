import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { fireConfetti, HtmlText, Text } from '../common';
import { fonts, radius, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import type { QuizPost } from '../../store/types/exploreTypes';
import { timeAgo } from '../../utils/timeAgo';
import { isHtmlEmpty } from '../../utils/html';
import {
  getVerifiedVariant,
  VerifiedIcon,
} from '../../assets/icons/SvgIcons/VerifiedIcon';
import { MoreIcon } from '../../assets/icons/SvgIcons/MoreIcon';
import { CheckIcon } from '../../assets/icons/SvgIcons/CheckIcon';
import { BookmarkIcon } from '../../assets/icons/SvgIcons/BookmarkIcon';
import { ShareIcon } from '../../assets/icons/SvgIcons/ShareIcon';
import { ShowAnswerIcon } from '../../assets/icons/SvgIcons/ShowAnswerIcon';

/** Fixed result colors, same as the web card. */
const CORRECT = '#22C55E';
const WRONG = '#EF4444';
const AVATAR_SIZE = 36;
const FALLBACK_AVATAR = '#2A2A2A';

export type QuizPostCardProps = {
  post: QuizPost;
  /** Shown under the author row, e.g. "Polity". */
  categoryName?: string;
  /** Hides Follow for the user's own posts. */
  isAuthor?: boolean;
  onSelectOption: (post: QuizPost, optionId: string) => void;
  onFollow?: (post: QuizPost) => void;
  onToggleSave?: (post: QuizPost) => void;
  onShare?: (post: QuizPost) => void;
  onShowAnswer?: (post: QuizPost) => void;
  /** Opens the post options (copy link, report, edit, delete…). */
  onMorePress?: (post: QuizPost) => void;
  onAuthorPress?: (post: QuizPost) => void;
};

/** Web `optionRevealWrong`: 0.48s shake (−5, 5, −3, 3, 0 px). */
const SHAKE_STEPS = [-5, 5, -3, 3, 0];
const SHAKE_MS = 480;
/** Web `optionRevealCorrect`: 0.42s cubic-bezier(.34,1.4,.64,1). */
const REVEAL_MS = 420;
const REVEAL_EASING = Easing.bezier(0.34, 1.4, 0.64, 1);

type AnswerOptionProps = {
  text: string;
  selected: boolean;
  answered: boolean;
  isCorrect: boolean;
  isWrong: boolean;
  pct: number;
  onPress: () => void;
};

/**
 * One answer row. When the result comes in it animates like the web:
 * the wrong pick shakes, the correct one pops in. Only plays on the
 * change itself, not for posts that were already answered.
 */
function AnswerOption({
  text,
  selected,
  answered,
  isCorrect,
  isWrong,
  pct,
  onPress,
}: AnswerOptionProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const shake = useRef(new Animated.Value(0)).current;
  /** 0 → 1 while the correct option reveals. */
  const reveal = useRef(new Animated.Value(1)).current;
  const prev = useRef({ isWrong, isCorrect });

  useEffect(() => {
    const was = prev.current;
    prev.current = { isWrong, isCorrect };
    if (reduceMotion) {
      return;
    }
    if (isWrong && !was.isWrong) {
      shake.setValue(0);
      Animated.sequence(
        SHAKE_STEPS.map(toValue =>
          Animated.timing(shake, {
            toValue,
            duration: SHAKE_MS / SHAKE_STEPS.length,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ),
      ).start();
    }
    if (isCorrect && !was.isCorrect) {
      reveal.setValue(0);
      Animated.timing(reveal, {
        toValue: 1,
        duration: REVEAL_MS,
        easing: REVEAL_EASING,
        useNativeDriver: true,
      }).start();
    }
  }, [isWrong, isCorrect, reduceMotion, shake, reveal]);

  const pressedBg = { backgroundColor: colors.buttonMuted };
  // Neutral grey for "selected" before the result is known.
  const fillColor = isWrong ? WRONG : colors.foreground;

  return (
    <Animated.View
      style={{
        opacity: reveal.interpolate({
          inputRange: [0, 1],
          outputRange: [0.75, 1],
        }),
        transform: [
          { translateX: shake },
          {
            scale: reveal.interpolate({
              inputRange: [0, 1],
              outputRange: [0.98, 1],
            }),
          },
        ],
      }}
    >
      <Pressable
        disabled={answered}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled: answered }}
        accessibilityLabel={answered ? `${text} — ${pct}%` : text}
        onPress={onPress}
        style={({ pressed }) => [
          styles.option,
          { borderColor: colors.border },
          selected && !answered && { backgroundColor: colors.buttonMuted },
          pressed && !answered && pressedBg,
        ]}
      >
        {isCorrect ? (
          <View style={[styles.optionCheck, { borderColor: CORRECT }]}>
            <CheckIcon size={11} color={CORRECT} />
          </View>
        ) : (
          <View
            style={[
              styles.radio,
              { borderColor: isWrong ? WRONG : colors.muted },
            ]}
          >
            {selected ? (
              <View
                style={[
                  styles.radioDot,
                  !isWrong && styles.radioDotNeutral,
                  { backgroundColor: fillColor },
                ]}
              />
            ) : null}
          </View>
        )}
        <Text style={[styles.optionText, { color: colors.foreground }]}>
          {text}
        </Text>
        {answered ? (
          <Text style={[styles.optionPct, { color: colors.muted }]}>
            {pct}%
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Quiz post, matching the Stauday web `QuizPostCard`:
 * author row → question → options (radio until answered, then % and
 * correct/wrong) → Show answer / Save / Share.
 */
function QuizPostCardBase({
  post,
  categoryName,
  isAuthor = false,
  onSelectOption,
  onFollow,
  onToggleSave,
  onShare,
  onShowAnswer,
  onMorePress,
  onAuthorPress,
}: QuizPostCardProps) {
  const { colors, typography } = useTheme();

  const answered = post.userSelectedOptionId != null;
  const totalVotes = answered
    ? post.options.reduce((sum, o) => sum + (post.votes[o.id] ?? 0), 0)
    : 0;
  const canShowAnswer =
    answered &&
    (post.correctOptionId != null || !isHtmlEmpty(post.explanation));
  const verified = getVerifiedVariant({
    user_type: post.authorUserType,
    is_verified: post.authorIsVerified,
  });
  const subMeta = [
    categoryName,
    post.status === 'draft' ? strings.quizPost.draftSuffix.trim() : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const pressedBg = { backgroundColor: colors.buttonMuted };

  return (
    <View
      style={[
        styles.card,
        {
          borderBottomColor: colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      {/* Header: avatar · author/meta · follow + menu */}
      <View style={styles.header}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: post.authorColor ?? FALLBACK_AVATAR },
          ]}
        >
          <Text style={styles.avatarText}>
            {post.authorName.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.meta}>
          <View style={styles.authorRow}>
            <Text
              style={[styles.author, { color: colors.foreground }]}
              numberOfLines={1}
              onPress={onAuthorPress ? () => onAuthorPress(post) : undefined}
            >
              {post.authorName}
            </Text>
            {verified ? <VerifiedIcon variant={verified} size={14} /> : null}
            <Text style={[styles.time, { color: colors.muted }]}>·</Text>
            <Text style={[styles.time, { color: colors.muted }]}>
              {timeAgo(post.createdAt)}
            </Text>
          </View>
          {subMeta ? (
            <Text
              style={[
                typography.small,
                styles.subMeta,
                { color: colors.muted },
              ]}
              numberOfLines={1}
            >
              {subMeta}
            </Text>
          ) : null}
        </View>

        <View style={styles.headerActions}>
          {/* Like the web: Follow only shows until you follow the author. */}
          {!isAuthor && !post.isFollowingAuthor && onFollow ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onFollow(post)}
              style={({ pressed }) => [
                styles.followBtn,
                { borderColor: colors.border },
                pressed && pressedBg,
              ]}
            >
              <Text style={[typography.label, { color: colors.foreground }]}>
                {strings.quizPost.follow}
              </Text>
            </Pressable>
          ) : null}
          {onMorePress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.quizPost.options}
              hitSlop={6}
              onPress={() => onMorePress(post)}
              style={({ pressed }) => [
                styles.menuTrigger,
                pressed && pressedBg,
              ]}
            >
              <MoreIcon size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Question */}
      <HtmlText
        html={post.question}
        style={[styles.questionText, { color: colors.foreground }]}
        containerStyle={styles.question}
      />

      {/* Options */}
      <View
        style={styles.options}
        accessibilityRole={answered ? undefined : 'radiogroup'}
      >
        {post.options.map(option => {
          const selected = post.userSelectedOptionId === option.id;
          const isCorrect = answered && post.correctOptionId === option.id;
          const isWrong =
            answered && post.correctOptionId != null && selected && !isCorrect;
          const pct =
            totalVotes > 0
              ? Math.round(((post.votes[option.id] ?? 0) / totalVotes) * 100)
              : 0;
          return (
            <AnswerOption
              key={option.id}
              text={option.text}
              selected={selected}
              answered={answered}
              isCorrect={isCorrect}
              isWrong={isWrong}
              pct={pct}
              onPress={() => {
                onSelectOption(post, option.id);
                // Like the web: a correct answer fires the corner burst.
                if (option.id === post.correctOptionId) {
                  fireConfetti();
                }
              }}
            />
          );
        })}
      </View>

      {/* Footer: Save · Share on the left, Show answer on the right */}
      <View style={styles.footer}>
        {onToggleSave ? (
          <FooterButton
            label={strings.quizPost.save}
            color={post.isSaved ? colors.foreground : colors.muted}
            pressedBg={pressedBg}
            icon={
              <BookmarkIcon
                size={18}
                filled={post.isSaved}
                color={post.isSaved ? colors.foreground : colors.muted}
              />
            }
            onPress={() => onToggleSave(post)}
          />
        ) : null}
        {onShare ? (
          <FooterButton
            label={strings.quizPost.share}
            color={colors.muted}
            pressedBg={pressedBg}
            icon={<ShareIcon size={18} color={colors.muted} />}
            onPress={() => onShare(post)}
          />
        ) : null}
        <View style={styles.footerSpacer} />
        {canShowAnswer && onShowAnswer ? (
          <FooterButton
            label={strings.quizPost.showAnswer}
            color={colors.muted}
            pressedBg={pressedBg}
            icon={<ShowAnswerIcon size={18} color={colors.muted} />}
            onPress={() => onShowAnswer(post)}
          />
        ) : null}
      </View>
    </View>
  );
}

function FooterButton({
  label,
  icon,
  color,
  pressedBg,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  color: string;
  pressedBg: { backgroundColor: string };
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.footerBtn, pressed && pressedBg]}
    >
      {icon}
      <Text style={[styles.footerLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export const QuizPostCard = memo(QuizPostCardBase);

const styles = StyleSheet.create({
  card: {
    paddingTop: 22,
    paddingHorizontal: spacing.lg,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  avatarText: {
    color: '#FFFFFF',
    fontFamily: fonts.body.bold,
    fontSize: 13,
  },
  meta: { flex: 1, minWidth: 0, paddingTop: 1 },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  author: {
    flexShrink: 1,
    fontFamily: fonts.body.bold,
    fontSize: 15,
    lineHeight: 19,
  },
  time: {
    fontFamily: fonts.body.regular,
    fontSize: 15,
    lineHeight: 19,
  },
  subMeta: { marginTop: 2 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: -2,
  },
  followBtn: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTrigger: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  question: { marginBottom: 14 },
  questionText: {
    fontFamily: fonts.body.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  options: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 8, height: 8, borderRadius: 4 },
  // Web: selected-but-unrevealed dot is foreground at 55%.
  radioDotNeutral: { opacity: 0.55 },
  optionCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    fontFamily: fonts.body.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  optionPct: {
    fontFamily: fonts.body.medium,
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    // Line the outer buttons' icons/labels up with the card edges.
    marginHorizontal: -10,
  },
  footerSpacer: { flex: 1 },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  footerLabel: {
    fontFamily: fonts.body.medium,
    fontSize: 13,
  },
});
