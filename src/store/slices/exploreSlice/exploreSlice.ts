import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import { exploreApi } from './exploreApi';
import {
  applyVoteResult,
  buildUpdatePostPayload,
  mapExplorePost,
} from './exploreMapper';
import { isSuccess, normalizeErrorResponse } from '../../../utils/reduxHelper';
import type {
  CreateExplorePostPayload,
  CreateExplorePostResponse,
  ExploreFeedResponse,
  ExploreFeedTab,
  ExploreVoteResult,
  QuizPost,
} from '../../types/exploreTypes';

export const FEED_PAGE_SIZE = 10;
/** Saved posts page size (same as the web Bookmarks → Posts tab). */
export const SAVED_PAGE_SIZE = 12;

type ApiError = { message: string; status?: number };

type FeedState = {
  posts: QuizPost[];
  page: number;
  hasMore: boolean;
  /** First page / pull-to-refresh. */
  loading: boolean;
  loadingMore: boolean;
  /** Has the first page loaded at least once? */
  loaded: boolean;
  error?: string;
};

type ExploreState = {
  feeds: Record<ExploreFeedTab, FeedState>;
  /** The user's saved posts (Bookmarks → Posts). */
  saved: FeedState;
  /** The user's draft posts (Settings → Draft posts). */
  drafts: FeedState;
};

const emptyFeed: FeedState = {
  posts: [],
  page: 0,
  hasMore: true,
  loading: false,
  loadingMore: false,
  loaded: false,
};

const initialState: ExploreState = {
  feeds: { for_you: { ...emptyFeed }, following: { ...emptyFeed } },
  saved: { ...emptyFeed },
  drafts: { ...emptyFeed },
};

/** Runs an API call, returning `response.data` or rejecting normalized. */
async function call<T>(request: () => Promise<any>, rejectWithValue: any) {
  try {
    const response = await request();
    if (isSuccess(response)) {
      return response.data as T;
    }
    return rejectWithValue(normalizeErrorResponse(response));
  } catch (err: any) {
    console.log('explore api error', err?.message, err?.response?.data);
    return rejectWithValue(normalizeErrorResponse(err));
  }
}

//  ------------------------ Feed ------------------------
export const getExploreFeedAction = createAsyncThunk<
  ExploreFeedResponse,
  { tab: ExploreFeedTab; page: number },
  { rejectValue: ApiError }
>('explore/getExploreFeed', ({ tab, page }, { rejectWithValue }) =>
  call(
    () => exploreApi.getExploreFeed({ tab, page, limit: FEED_PAGE_SIZE }),
    rejectWithValue,
  ),
);

//  ------------------------ Saved posts ------------------------
export const getSavedExplorePostsAction = createAsyncThunk<
  ExploreFeedResponse,
  { page: number },
  { rejectValue: ApiError }
>('explore/getSavedPosts', ({ page }, { rejectWithValue }) =>
  call(
    () => exploreApi.getSavedExplorePosts({ page, limit: SAVED_PAGE_SIZE }),
    rejectWithValue,
  ),
);

//  ------------------------ Drafts ------------------------
export const getDraftPostsAction = createAsyncThunk<
  ExploreFeedResponse,
  { page: number },
  { rejectValue: ApiError }
>('explore/getDrafts', ({ page }, { rejectWithValue }) =>
  call(
    () => exploreApi.getDraftPosts({ page, limit: FEED_PAGE_SIZE }),
    rejectWithValue,
  ),
);

//  ------------------------ Vote (optimistic) ------------------------
export const voteExplorePostAction = createAsyncThunk<
  { data?: ExploreVoteResult },
  { postId: string; optionId: string },
  { rejectValue: ApiError }
>('explore/vote', ({ postId, optionId }, { rejectWithValue }) =>
  call(
    () =>
      exploreApi.voteExplorePost({
        post_id: Number(postId),
        option_id: optionId,
      }),
    rejectWithValue,
  ),
);

//  ------------------------ Save (optimistic) ------------------------
export const toggleSaveExplorePostAction = createAsyncThunk<
  unknown,
  { postId: string; save: boolean },
  { rejectValue: ApiError }
>('explore/toggleSave', ({ postId, save }, { rejectWithValue }) =>
  call(
    () =>
      save
        ? exploreApi.saveExplorePost({ post_id: Number(postId) })
        : exploreApi.unsaveExplorePost({ post_id: Number(postId) }),
    rejectWithValue,
  ),
);

//  ------------------------ Follow (optimistic) ------------------------
export const toggleFollowExploreUserAction = createAsyncThunk<
  unknown,
  { authorId: number; follow: boolean },
  { rejectValue: ApiError }
>('explore/toggleFollow', ({ authorId, follow }, { rejectWithValue }) =>
  call(
    () =>
      follow
        ? exploreApi.followExploreUser({ following_id: authorId })
        : exploreApi.unfollowExploreUser({ following_id: authorId }),
    rejectWithValue,
  ),
);

//  ------------------------ Delete ------------------------
export const deleteExplorePostAction = createAsyncThunk<
  unknown,
  { postId: string },
  { rejectValue: ApiError }
>('explore/deletePost', ({ postId }, { rejectWithValue }) =>
  call(
    () => exploreApi.deleteExplorePost({ id: Number(postId) }),
    rejectWithValue,
  ),
);

//  ------------------------ Create ------------------------
export const createExplorePostAction = createAsyncThunk<
  CreateExplorePostResponse,
  CreateExplorePostPayload,
  { rejectValue: ApiError }
>('explore/createPost', (payload, { rejectWithValue }) =>
  call(() => exploreApi.createExplorePost(payload), rejectWithValue),
);

//  ------------------------ Edit ------------------------
export const updateExplorePostAction = createAsyncThunk<
  CreateExplorePostResponse,
  Record<string, unknown> & { id: number },
  { rejectValue: ApiError }
>('explore/updatePost', (payload, { rejectWithValue }) =>
  call(() => exploreApi.updateExplorePost(payload), rejectWithValue),
);

//  ------------------------ Activate draft ------------------------
export const activateExplorePostAction = createAsyncThunk<
  unknown,
  { post: QuizPost },
  { rejectValue: ApiError }
>('explore/activatePost', ({ post }, { rejectWithValue }) =>
  call(
    () =>
      exploreApi.updateExplorePost(
        buildUpdatePostPayload(post, { status: 'active' }),
      ),
    rejectWithValue,
  ),
);

/** Every post list: both feeds + saved posts. */
const allLists = (state: ExploreState) => [
  ...Object.values(state.feeds),
  state.saved,
  state.drafts,
];

/** Apply `update` to every post (in every list) matching `match`. */
function updatePosts(
  state: ExploreState,
  match: (post: QuizPost) => boolean,
  update: (post: QuizPost) => QuizPost,
) {
  for (const list of allLists(state)) {
    list.posts = list.posts.map(p => (match(p) ? update(p) : p));
  }
}

function removePost(state: ExploreState, postId: string) {
  for (const list of allLists(state)) {
    list.posts = list.posts.filter(p => p.id !== postId);
  }
}

function startLoading(list: FeedState, page: number) {
  if (page > 1) {
    list.loadingMore = true;
  } else {
    list.loading = true;
  }
  list.error = undefined;
}

/** Store a loaded page (page 1 replaces, later pages append). */
function applyPage(
  list: FeedState,
  page: number,
  payload: ExploreFeedResponse | undefined,
  pageSize: number,
) {
  const raw = payload?.data;
  const incoming = Array.isArray(raw) ? raw.map(mapExplorePost) : [];
  if (page > 1) {
    const seen = new Set(list.posts.map(p => p.id));
    list.posts = [...list.posts, ...incoming.filter(p => !seen.has(p.id))];
  } else {
    list.posts = incoming;
  }
  list.page = page;
  const totalPages = payload?.total_pages;
  list.hasMore =
    totalPages != null ? page < totalPages : incoming.length >= pageSize;
  list.loading = false;
  list.loadingMore = false;
  list.loaded = true;
}

function failLoading(list: FeedState, error: ApiError | undefined) {
  list.loading = false;
  list.loadingMore = false;
  list.loaded = true;
  list.error = error?.message ?? 'Something went wrong';
}

const exploreSlice = createSlice({
  name: 'explore',
  initialState,
  reducers: {
    /** Hide a post locally (e.g. after reporting it). */
    hideExplorePost: (state, action: PayloadAction<string>) => {
      removePost(state, action.payload);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(getExploreFeedAction.pending, (state, action) => {
        const { tab, page } = action.meta.arg;
        startLoading(state.feeds[tab], page);
      })
      .addCase(getExploreFeedAction.fulfilled, (state, action) => {
        const { tab, page } = action.meta.arg;
        applyPage(state.feeds[tab], page, action.payload, FEED_PAGE_SIZE);
      })
      .addCase(getExploreFeedAction.rejected, (state, action) => {
        failLoading(state.feeds[action.meta.arg.tab], action.payload);
      })

      .addCase(getDraftPostsAction.pending, (state, action) => {
        startLoading(state.drafts, action.meta.arg.page);
      })
      .addCase(getDraftPostsAction.fulfilled, (state, action) => {
        const { page } = action.meta.arg;
        applyPage(state.drafts, page, action.payload, FEED_PAGE_SIZE);
      })
      .addCase(getDraftPostsAction.rejected, (state, action) => {
        failLoading(state.drafts, action.payload);
      })

      .addCase(getSavedExplorePostsAction.pending, (state, action) => {
        startLoading(state.saved, action.meta.arg.page);
      })
      .addCase(getSavedExplorePostsAction.fulfilled, (state, action) => {
        const { page } = action.meta.arg;
        applyPage(state.saved, page, action.payload, SAVED_PAGE_SIZE);
      })
      .addCase(getSavedExplorePostsAction.rejected, (state, action) => {
        failLoading(state.saved, action.payload);
      })

      // Optimistic vote: show the choice now; the response brings counts.
      .addCase(voteExplorePostAction.pending, (state, action) => {
        const { postId, optionId } = action.meta.arg;
        updatePosts(
          state,
          p => p.id === postId && p.userSelectedOptionId == null,
          p => ({
            ...p,
            userSelectedOptionId: optionId,
            votes: { ...p.votes, [optionId]: (p.votes[optionId] ?? 0) + 1 },
          }),
        );
      })
      .addCase(voteExplorePostAction.fulfilled, (state, action) => {
        const result = action.payload?.data;
        if (!result) {
          return;
        }
        const id = String(result.post_id);
        updatePosts(
          state,
          p => p.id === id,
          p => applyVoteResult(p, result),
        );
      })
      .addCase(voteExplorePostAction.rejected, (state, action) => {
        const { postId } = action.meta.arg;
        // Like the web: a post that no longer exists drops out of the feed.
        if (action.payload?.status === 404) {
          removePost(state, postId);
          return;
        }
        // Counts are only known after answering, so undo to "unanswered".
        updatePosts(
          state,
          p => p.id === postId,
          p => ({ ...p, userSelectedOptionId: undefined, votes: {} }),
        );
      })

      // Optimistic save: flip now, roll back on failure.
      .addCase(toggleSaveExplorePostAction.pending, (state, action) => {
        const { postId, save } = action.meta.arg;
        updatePosts(
          state,
          p => p.id === postId,
          p => ({ ...p, isSaved: save }),
        );
      })
      // Unsaved → drop it from the saved list (like the web).
      .addCase(toggleSaveExplorePostAction.fulfilled, (state, action) => {
        const { postId, save } = action.meta.arg;
        if (!save) {
          state.saved.posts = state.saved.posts.filter(p => p.id !== postId);
        }
      })
      .addCase(toggleSaveExplorePostAction.rejected, (state, action) => {
        const { postId, save } = action.meta.arg;
        updatePosts(
          state,
          p => p.id === postId,
          p => ({ ...p, isSaved: !save }),
        );
      })

      // Optimistic follow: applies to every post by that author.
      .addCase(toggleFollowExploreUserAction.pending, (state, action) => {
        const { authorId, follow } = action.meta.arg;
        updatePosts(
          state,
          p => p.authorId === authorId,
          p => ({ ...p, isFollowingAuthor: follow }),
        );
      })
      .addCase(toggleFollowExploreUserAction.rejected, (state, action) => {
        const { authorId, follow } = action.meta.arg;
        updatePosts(
          state,
          p => p.authorId === authorId,
          p => ({ ...p, isFollowingAuthor: !follow }),
        );
      })

      .addCase(deleteExplorePostAction.fulfilled, (state, action) => {
        removePost(state, action.meta.arg.postId);
      })

      .addCase(createExplorePostAction.fulfilled, (state, action) => {
        // Show a just-published post at the top of "For You" (web: same).
        const raw = action.payload?.post;
        if (!raw) {
          return;
        }
        const post = mapExplorePost(raw);
        // A new draft goes to the top of Drafts instead.
        const list =
          post.status === 'draft' ? state.drafts : state.feeds.for_you;
        list.posts = [post, ...list.posts.filter(p => p.id !== post.id)];
      })

      .addCase(updateExplorePostAction.fulfilled, (state, action) => {
        const raw = action.payload?.post;
        if (!raw) {
          return;
        }
        const post = mapExplorePost(raw);
        const isDraft = post.status === 'draft';
        // Keep the viewer's own state (saved / following / their vote).
        updatePosts(
          state,
          p => p.id === post.id,
          p => ({
            ...post,
            isSaved: p.isSaved,
            isFollowingAuthor: p.isFollowingAuthor,
          }),
        );
        if (isDraft) {
          // Moved to draft: out of the public lists, into Drafts.
          for (const feed of Object.values(state.feeds)) {
            feed.posts = feed.posts.filter(p => p.id !== post.id);
          }
          if (!state.drafts.posts.some(p => p.id === post.id)) {
            state.drafts.posts = [post, ...state.drafts.posts];
          }
        } else {
          state.drafts.posts = state.drafts.posts.filter(p => p.id !== post.id);
        }
      })

      .addCase(activateExplorePostAction.fulfilled, (state, action) => {
        const { post } = action.meta.arg;
        updatePosts(
          state,
          p => p.id === post.id,
          p => ({ ...p, status: 'active' }),
        );
        // Published: no longer a draft.
        state.drafts.posts = state.drafts.posts.filter(p => p.id !== post.id);
      });
  },
});

export const { hideExplorePost } = exploreSlice.actions;
export default exploreSlice.reducer;
