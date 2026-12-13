import { apiInterceptor } from '../../axios/axiosInterceptor';
import type { BookmarkType } from '../../types/bookmarkTypes';

/** Same page size the web requests. */
export const BOOKMARK_PAGE_SIZE = 20;

const getBookmarks = (params: { type: BookmarkType; page: number }) =>
  apiInterceptor.get('api/bookmarks', {
    params: { ...params, limit: BOOKMARK_PAGE_SIZE },
  });

const addBookmark = (payload: { type: BookmarkType; item_id: number }) =>
  apiInterceptor.post('api/bookmarks', payload);

const deleteBookmark = (params: { type: BookmarkType; item_id: number }) =>
  apiInterceptor.delete('api/bookmarks', { params });

export const bookmarkApi = {
  getBookmarks,
  addBookmark,
  deleteBookmark,
};
