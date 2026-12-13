import type {
  BookmarkEntry,
  BookmarkListResponse,
} from '../../types/bookmarkTypes';

/** Id of the bookmarked item (web: `bookmarkItemId`). */
function itemIdOf(row: {
  item_id?: unknown;
  item?: { id?: unknown };
  id?: unknown;
}): number {
  const itemId = Number(row.item_id);
  if (Number.isFinite(itemId) && itemId > 0) {
    return itemId;
  }
  const nestedId = Number(row.item?.id);
  if (Number.isFinite(nestedId) && nestedId > 0) {
    return nestedId;
  }
  return Number(row.id) || 0;
}

/**
 * Normalize `api/bookmarks` rows like the web: either
 * `{ bookmark_id, type, item_id, created_at, item }` or a bare item.
 */
export function normalizeBookmarks<T>(list: unknown): BookmarkEntry<T>[] {
  if (!Array.isArray(list)) {
    return [];
  }
  return list.flatMap((row: any): BookmarkEntry<T>[] => {
    if (!row || typeof row !== 'object') {
      return [];
    }
    if (row.item && typeof row.item === 'object') {
      const itemId = itemIdOf(row);
      return itemId
        ? [
            {
              bookmark_id: Number(row.bookmark_id) || itemId,
              type: String(row.type ?? ''),
              item_id: itemId,
              created_at: String(row.created_at ?? ''),
              item: row.item as T,
            },
          ]
        : [];
    }
    const id = Number(row.id);
    return id
      ? [
          {
            bookmark_id: id,
            type: String(row.type ?? ''),
            item_id: id,
            created_at: String(row.created_at ?? ''),
            item: row as T,
          },
        ]
      : [];
  });
}

/** Rows + paging info, whether `data` is the list or `{ data, total_pages }`. */
export function readBookmarkPage(body: BookmarkListResponse | undefined) {
  const data = body?.data as any;
  const rows = Array.isArray(data) ? data : data?.data;
  const totalPages = body?.total_pages ?? data?.total_pages;
  return {
    rows,
    totalPages: typeof totalPages === 'number' ? totalPages : undefined,
  };
}

/** Pick the user's language with fallback (web: `pickLang`). */
export function pickLang(
  lang: string | undefined,
  en?: string | null,
  hi?: string | null,
): string {
  const english = en?.trim() ?? '';
  const hindi = hi?.trim() ?? '';
  return lang === 'hi' ? hindi || english : english || hindi;
}
