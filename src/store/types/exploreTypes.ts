/**
 * Explore / quiz-post types, mirroring the Stauday web app
 * (GET api/explore/feed and the web's post mapper).
 */

/** Feed tab as sent to the API. */
export type ExploreFeedTab = 'for_you' | 'following';

/** Raw post as returned by `api/explore/feed`. */
export type RawExplorePost = {
  id: number | string;
  share_slug?: string | null;
  author_name: string;
  user_id?: number | null;
  author_user_type?: string | null;
  author_is_verified?: boolean | null;
  author_profile_color?: string | null;
  category_id?: number | null;
  category_name_eng?: string | null;
  language_id?: number | null;
  post_type?: string;
  status?: string;
  scope?: string | null;
  exam_ids?: number[] | null;
  question: string;
  options: { id: string; text: string; vote_count?: number | null }[];
  has_votes?: boolean;
  correct_option_id?: string | null;
  explanation?: string | null;
  created_at: string;
  user_selected_option_id?: string | null;
  is_following_author?: boolean;
  is_saved?: boolean;
};

/** `GET api/explore/feed` response body. */
export type ExploreFeedResponse = {
  data?: RawExplorePost[];
  page?: number;
  limit?: number;
  total?: number;
  total_pages?: number;
};

/** `data` of the `POST api/explore/votes` response. */
export type ExploreVoteResult = {
  post_id: number | string;
  options: { id: string; vote_count?: number | null }[];
  user_selected_option_id?: string | null;
};

/** Post shape used by the UI. */
export type QuizPost = {
  id: string;
  shareSlug?: string;
  authorName: string;
  authorId?: number;
  authorUserType?: string;
  authorIsVerified: boolean;
  /** `#rrggbb` or undefined (falls back to a neutral avatar). */
  authorColor?: string;
  categoryId?: number;
  categoryName?: string;
  languageId?: number;
  postType?: string;
  status?: string;
  scope?: string;
  examIds: number[];
  question: string;
  options: { id: string; text: string }[];
  /** Vote counts per option id — only known after the user has answered. */
  votes: Record<string, number>;
  /** Someone has voted, so question/options can no longer be edited. */
  hasVotes: boolean;
  correctOptionId?: string;
  explanation?: string;
  createdAt: string;
  userSelectedOptionId?: string;
  isFollowingAuthor: boolean;
  isSaved: boolean;
};

/** `POST api/explore/posts` body (web `CreateExplorePostPayload`). */
export type CreateExplorePostPayload = {
  post_type: 'quiz';
  status: 'active' | 'draft';
  category_id: number;
  language_id: number;
  /** Empty for all-exams categories (Current Affairs etc.). */
  exam_ids: number[];
  /** Managers/admins only: "national" or a state code such as "RJ". */
  scope?: string;
  /** Rich text (HTML: p, br, strong, em, ul, ol, li). */
  question: string;
  options: { id: string; text: string }[];
  correct_option_id?: string;
  explanation?: string;
};

/** `POST api/explore/posts` response body. */
export type CreateExplorePostResponse = {
  message?: string;
  post?: RawExplorePost;
};

/** A category or post exam row from `api/category` / `api/post-exam`. */
export type NamedOption = {
  id: number;
  name: string;
  /** Post exams only: state code for state-level exams, null for national. */
  state?: string | null;
};
