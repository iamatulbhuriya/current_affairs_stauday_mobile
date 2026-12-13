import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../reduxHook';
import type {
  CreateExplorePostPayload,
  ExploreFeedTab,
  NamedOption,
  QuizPost,
} from '../../types/exploreTypes';
import { exploreApi } from './exploreApi';
import {
  activateExplorePostAction,
  createExplorePostAction,
  getDraftPostsAction,
  updateExplorePostAction,
  deleteExplorePostAction,
  getExploreFeedAction,
  getSavedExplorePostsAction,
  hideExplorePost,
  toggleFollowExploreUserAction,
  toggleSaveExplorePostAction,
  voteExplorePostAction,
} from './exploreSlice';

/** Feed state + loaders for one explore tab. */
export const useExploreFeed = (tab: ExploreFeedTab) => {
  const dispatch = useAppDispatch();
  const feed = useAppSelector(state => state.explore.feeds[tab]);
  const { loading, loadingMore, hasMore, page } = feed;

  /** Load (or reload) the first page. */
  const refresh = useCallback(() => {
    dispatch(getExploreFeedAction({ tab, page: 1 }));
  }, [dispatch, tab]);

  /** Load the next page, if any and nothing is already loading. */
  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || page === 0) {
      return;
    }
    dispatch(getExploreFeedAction({ tab, page: page + 1 }));
  }, [dispatch, tab, loading, loadingMore, hasMore, page]);

  return { ...feed, refresh, loadMore };
};

/** The user's saved posts (Bookmarks → Posts), with paging. */
export const useSavedPosts = () => {
  const dispatch = useAppDispatch();
  const list = useAppSelector(state => state.explore.saved);
  const { loading, loadingMore, hasMore, page } = list;

  const refresh = useCallback(() => {
    dispatch(getSavedExplorePostsAction({ page: 1 }));
  }, [dispatch]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || page === 0) {
      return;
    }
    dispatch(getSavedExplorePostsAction({ page: page + 1 }));
  }, [dispatch, loading, loadingMore, hasMore, page]);

  return { ...list, refresh, loadMore };
};

/** The user's draft posts (Settings → Draft posts), with paging. */
export const useDraftPosts = () => {
  const dispatch = useAppDispatch();
  const list = useAppSelector(state => state.explore.drafts);
  const { loading, loadingMore, hasMore, page } = list;

  const refresh = useCallback(() => {
    dispatch(getDraftPostsAction({ page: 1 }));
  }, [dispatch]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || page === 0) {
      return;
    }
    dispatch(getDraftPostsAction({ page: page + 1 }));
  }, [dispatch, loading, loadingMore, hasMore, page]);

  return { ...list, refresh, loadMore };
};

/** Post interactions shared by every screen that shows quiz posts. */
export const useQuizPostActions = () => {
  const dispatch = useAppDispatch();

  const vote = useCallback(
    (postId: string, optionId: string) =>
      dispatch(voteExplorePostAction({ postId, optionId })),
    [dispatch],
  );
  const toggleSave = useCallback(
    (postId: string, save: boolean) =>
      dispatch(toggleSaveExplorePostAction({ postId, save })),
    [dispatch],
  );
  const toggleFollow = useCallback(
    (authorId: number, follow: boolean) =>
      dispatch(toggleFollowExploreUserAction({ authorId, follow })),
    [dispatch],
  );
  const deletePost = useCallback(
    (postId: string) => dispatch(deleteExplorePostAction({ postId })).unwrap(),
    [dispatch],
  );
  const activatePost = useCallback(
    (post: QuizPost) => dispatch(activateExplorePostAction({ post })).unwrap(),
    [dispatch],
  );
  const hidePost = useCallback(
    (postId: string) => dispatch(hideExplorePost(postId)),
    [dispatch],
  );

  return useMemo(
    () => ({
      vote,
      toggleSave,
      toggleFollow,
      deletePost,
      activatePost,
      hidePost,
    }),
    [vote, toggleSave, toggleFollow, deletePost, activatePost, hidePost],
  );
};

/** Categories + post exams for the compose screen, cached for 5 minutes. */
const PICKER_CACHE_MS = 5 * 60 * 1000;
let pickerCache: {
  categories: NamedOption[];
  exams: NamedOption[];
  at: number;
} | null = null;

/** Map `api/category` / `api/post-exam` rows (web: name_eng ?? name). */
function toNamedOptions(body: any): NamedOption[] {
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows
    .map((row: any) => ({
      id: Number(row.id),
      name: String(row.name_eng ?? row.name ?? '').trim(),
      state: row.state ?? null,
    }))
    .filter((row: NamedOption) => row.id > 0 && row.name);
}

/** Pickers + submit for the "Post a quiz" screen. */
export const useCreatePost = () => {
  const dispatch = useAppDispatch();
  const fresh = pickerCache && Date.now() - pickerCache.at < PICKER_CACHE_MS;
  const [categories, setCategories] = useState<NamedOption[]>(
    fresh ? pickerCache!.categories : [],
  );
  const [exams, setExams] = useState<NamedOption[]>(
    fresh ? pickerCache!.exams : [],
  );
  const [optionsLoading, setOptionsLoading] = useState(!fresh);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (pickerCache && Date.now() - pickerCache.at < PICKER_CACHE_MS) {
      return;
    }
    let cancelled = false;
    Promise.allSettled([exploreApi.getCategories(), exploreApi.getPostExams()])
      .then(([cat, exam]) => {
        if (cancelled) {
          return;
        }
        const nextCategories =
          cat.status === 'fulfilled' ? toNamedOptions(cat.value?.data) : [];
        const nextExams =
          exam.status === 'fulfilled' ? toNamedOptions(exam.value?.data) : [];
        setCategories(nextCategories);
        setExams(nextExams);
        // Only cache a complete load, so a failed request is retried.
        if (nextCategories.length && nextExams.length) {
          pickerCache = {
            categories: nextCategories,
            exams: nextExams,
            at: Date.now(),
          };
        }
      })
      .finally(() => {
        if (!cancelled) {
          setOptionsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Resolves with the response body; rejects with `{ message }`. */
  const submit = useCallback(
    async (payload: CreateExplorePostPayload) => {
      setSubmitting(true);
      try {
        return await dispatch(createExplorePostAction(payload)).unwrap();
      } finally {
        setSubmitting(false);
      }
    },
    [dispatch],
  );

  /** Save an edited post (`PUT api/explore/posts`). */
  const update = useCallback(
    async (payload: Record<string, unknown> & { id: number }) => {
      setSubmitting(true);
      try {
        return await dispatch(updateExplorePostAction(payload)).unwrap();
      } finally {
        setSubmitting(false);
      }
    },
    [dispatch],
  );

  return { categories, exams, optionsLoading, submitting, submit, update };
};
