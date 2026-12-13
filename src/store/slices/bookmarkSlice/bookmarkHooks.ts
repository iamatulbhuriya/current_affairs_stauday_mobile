import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../../reduxHook';
import type { BookmarkType } from '../../types/bookmarkTypes';
import {
  addBookmarkAction,
  deleteBookmarkAction,
  getBookmarksAction,
} from './bookmarkSlice';

/** Bookmarked topics or questions, with paging. */
export const useBookmarks = <T extends BookmarkType>(type: T) => {
  const dispatch = useAppDispatch();
  const list = useAppSelector(state => state.bookmark[type]);
  const { loading, loadingMore, hasMore, page } = list;

  const refresh = useCallback(() => {
    dispatch(getBookmarksAction({ type, page: 1 }));
  }, [dispatch, type]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || page === 0) {
      return;
    }
    dispatch(getBookmarksAction({ type, page: page + 1 }));
  }, [dispatch, type, loading, loadingMore, hasMore, page]);

  return { ...list, refresh, loadMore };
};

/** Add / remove a topic or question bookmark. */
export const useBookmarkActions = () => {
  const dispatch = useAppDispatch();

  const addBookmark = useCallback(
    (type: BookmarkType, itemId: number) =>
      dispatch(addBookmarkAction({ type, itemId })).unwrap(),
    [dispatch],
  );
  const removeBookmark = useCallback(
    (type: BookmarkType, itemId: number) =>
      dispatch(deleteBookmarkAction({ type, itemId })).unwrap(),
    [dispatch],
  );

  return useMemo(
    () => ({ addBookmark, removeBookmark }),
    [addBookmark, removeBookmark],
  );
};
