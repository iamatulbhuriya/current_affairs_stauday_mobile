/**
 * Bookmark types, mirroring the Stauday web app (`api/bookmarks`).
 * Saved quiz posts are separate — see `api/explore/saved` in the explore
 * slice.
 */

/** `type` sent to `api/bookmarks` (web: BookmarkType). */
export type BookmarkType = 'TOPIC' | 'QUESTION';

/** Bookmarked topic (`item` of a TOPIC bookmark). */
export type BookmarkTopic = {
  id: number;
  title_eng?: string | null;
  title_hi?: string | null;
  description_eng?: string | null;
  description_hi?: string | null;
  /** Minutes; 0 = no timer. */
  timer?: number | null;
  year?: number | string | null;
  exam_id?: number | null;
  category_id?: number | null;
};

/** Bookmarked question (`item` of a QUESTION bookmark). */
export type BookmarkQuestion = {
  id?: number;
  question_eng?: string | null;
  question_hi?: string | null;
  category_id?: number | null;
  topic_id?: number | null;
  year?: number | string | null;
};

/** One normalized bookmark row. */
export type BookmarkEntry<T> = {
  bookmark_id: number;
  type: string;
  item_id: number;
  created_at: string;
  item: T;
};

/** `GET api/bookmarks` body: `data` is the list (meta may sit alongside). */
export type BookmarkListResponse = {
  data?: unknown;
  page?: number;
  limit?: number;
  total?: number;
  total_pages?: number;
};
