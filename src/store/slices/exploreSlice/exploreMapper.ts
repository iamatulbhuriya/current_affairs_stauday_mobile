import type {
  ExploreVoteResult,
  QuizPost,
  RawExplorePost,
} from '../../types/exploreTypes';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** API post → UI post (same rules as the web mapper). */
export function mapExplorePost(raw: RawExplorePost): QuizPost {
  const answered = raw.user_selected_option_id != null;
  const votes: Record<string, number> = {};
  if (answered) {
    for (const option of raw.options) {
      if (option.vote_count != null) {
        votes[option.id] = option.vote_count;
      }
    }
  }
  return {
    id: String(raw.id),
    shareSlug: raw.share_slug ?? undefined,
    authorName: raw.author_name,
    authorId: raw.user_id ?? undefined,
    authorUserType: raw.author_user_type ?? undefined,
    authorIsVerified: !!raw.author_is_verified,
    authorColor:
      raw.author_profile_color && HEX_COLOR.test(raw.author_profile_color)
        ? raw.author_profile_color
        : undefined,
    categoryId: raw.category_id ?? undefined,
    categoryName: raw.category_name_eng?.trim() || undefined,
    languageId: raw.language_id ?? undefined,
    postType: raw.post_type,
    status: raw.status,
    scope: raw.scope ?? undefined,
    examIds: raw.exam_ids ?? [],
    question: raw.question,
    options: raw.options.map(({ id, text }) => ({ id, text })),
    votes,
    hasVotes: !!raw.has_votes || Object.values(votes).some(v => v > 0),
    correctOptionId: raw.correct_option_id ?? undefined,
    explanation: raw.explanation ?? undefined,
    createdAt: raw.created_at,
    userSelectedOptionId: raw.user_selected_option_id ?? undefined,
    isFollowingAuthor: raw.is_following_author ?? false,
    isSaved: raw.is_saved ?? false,
  };
}

/** Merge a vote response into a post (new counts + the user's choice). */
export function applyVoteResult(
  post: QuizPost,
  result: ExploreVoteResult,
): QuizPost {
  const votes: Record<string, number> = {};
  for (const option of result.options) {
    votes[option.id] = option.vote_count ?? 0;
  }
  return {
    ...post,
    votes,
    hasVotes: true,
    userSelectedOptionId: result.user_selected_option_id ?? undefined,
  };
}

/**
 * Body for `PUT api/explore/posts`. Like the web, once a post has votes its
 * question/options are locked, so only the other fields are sent.
 */
export function buildUpdatePostPayload(
  post: QuizPost,
  changes: Partial<Pick<QuizPost, 'status'>>,
) {
  const next = { ...post, ...changes };
  const common = {
    id: Number(next.id),
    status: next.status ?? 'active',
    category_id: next.categoryId,
    language_id: next.languageId,
    exam_ids: next.examIds,
    scope: next.scope,
  };
  if (next.hasVotes) {
    return {
      ...common,
      correct_option_id: next.correctOptionId || null,
      explanation: next.explanation?.trim() || null,
    };
  }
  return {
    ...common,
    post_type: next.postType ?? 'quiz',
    question: next.question,
    options: next.options,
    ...(next.correctOptionId
      ? { correct_option_id: next.correctOptionId }
      : {}),
    ...(next.explanation ? { explanation: next.explanation } : {}),
  };
}
