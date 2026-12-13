import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { bookmarkApi, BOOKMARK_PAGE_SIZE } from './bookmarkApi';
import { normalizeBookmarks, readBookmarkPage } from './bookmarkMapper';
import { isSuccess, normalizeErrorResponse } from '../../../utils/reduxHelper';
import type {
  BookmarkEntry,
  BookmarkListResponse,
  BookmarkQuestion,
  BookmarkTopic,
  BookmarkType,
} from '../../types/bookmarkTypes';

type ApiError = { message: string; status?: number };

type BookmarkList<T> = {
  items: BookmarkEntry<T>[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  loaded: boolean;
  error?: string;
  /** item_ids being removed (shows a spinner on that row). */
  removing: number[];
};

type BookmarkState = {
  TOPIC: BookmarkList<BookmarkTopic>;
  QUESTION: BookmarkList<BookmarkQuestion>;
};

const emptyList = <T>(): BookmarkList<T> => ({
  items: [],
  page: 0,
  hasMore: true,
  loading: false,
  loadingMore: false,
  loaded: false,
  removing: [],
});

const initialState: BookmarkState = {
  TOPIC: emptyList<BookmarkTopic>(),
  QUESTION: emptyList<BookmarkQuestion>(),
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
    console.log('bookmark api error', err?.message, err?.response?.data);
    return rejectWithValue(normalizeErrorResponse(err));
  }
}

//  ------------------------ List ------------------------
export const getBookmarksAction = createAsyncThunk<
  BookmarkListResponse,
  { type: BookmarkType; page: number },
  { rejectValue: ApiError }
>('bookmark/getBookmarks', (params, { rejectWithValue }) =>
  call(() => bookmarkApi.getBookmarks(params), rejectWithValue),
);

//  ------------------------ Add ------------------------
export const addBookmarkAction = createAsyncThunk<
  unknown,
  { type: BookmarkType; itemId: number },
  { rejectValue: ApiError }
>('bookmark/addBookmark', ({ type, itemId }, { rejectWithValue }) =>
  call(
    () => bookmarkApi.addBookmark({ type, item_id: itemId }),
    rejectWithValue,
  ),
);

//  ------------------------ Remove ------------------------
export const deleteBookmarkAction = createAsyncThunk<
  unknown,
  { type: BookmarkType; itemId: number },
  { rejectValue: ApiError }
>('bookmark/deleteBookmark', ({ type, itemId }, { rejectWithValue }) =>
  call(
    () => bookmarkApi.deleteBookmark({ type, item_id: itemId }),
    rejectWithValue,
  ),
);

function removeItem(list: BookmarkList<unknown>, itemId: number) {
  list.items = list.items.filter(b => b.item_id !== itemId);
}

const bookmarkSlice = createSlice({
  name: 'bookmark',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getBookmarksAction.pending, (state, action) => {
        const { type, page } = action.meta.arg;
        const list = state[type];
        if (page > 1) {
          list.loadingMore = true;
        } else {
          list.loading = true;
        }
        list.error = undefined;
      })
      .addCase(getBookmarksAction.fulfilled, (state, action) => {
        const { type, page } = action.meta.arg;
        const list = state[type] as BookmarkList<unknown>;
        const { rows, totalPages } = readBookmarkPage(action.payload);
        const incoming = normalizeBookmarks<unknown>(rows);
        if (page > 1) {
          const seen = new Set(list.items.map(b => b.item_id));
          list.items = [
            ...list.items,
            ...incoming.filter(b => !seen.has(b.item_id)),
          ];
        } else {
          list.items = incoming;
        }
        list.page = page;
        list.hasMore =
          totalPages != null
            ? page < totalPages
            : incoming.length >= BOOKMARK_PAGE_SIZE;
        list.loading = false;
        list.loadingMore = false;
        list.loaded = true;
      })
      .addCase(getBookmarksAction.rejected, (state, action) => {
        const list = state[action.meta.arg.type];
        list.loading = false;
        list.loadingMore = false;
        list.loaded = true;
        list.error = action.payload?.message ?? 'Something went wrong';
      })

      .addCase(deleteBookmarkAction.pending, (state, action) => {
        const { type, itemId } = action.meta.arg;
        state[type].removing.push(itemId);
      })
      .addCase(deleteBookmarkAction.fulfilled, (state, action) => {
        const { type, itemId } = action.meta.arg;
        const list = state[type] as BookmarkList<unknown>;
        list.removing = list.removing.filter(id => id !== itemId);
        removeItem(list, itemId);
      })
      .addCase(deleteBookmarkAction.rejected, (state, action) => {
        const { type, itemId } = action.meta.arg;
        const list = state[type] as BookmarkList<unknown>;
        list.removing = list.removing.filter(id => id !== itemId);
        // Like the web: already gone on the server → drop it here too.
        if (action.payload?.status === 404) {
          removeItem(list, itemId);
        }
      })

      // A new bookmark: reload that list next time it's shown.
      .addCase(addBookmarkAction.fulfilled, (state, action) => {
        state[action.meta.arg.type].loaded = false;
      });
  },
});

export default bookmarkSlice.reducer;
