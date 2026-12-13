/**
 * Plain-text list editing for question / explanation inputs.
 * Lists are written as line prefixes — "• " (bullet) and "1. " (numbered) —
 * and turned into <ul>/<ol> by `plainTextToHtml` when posting.
 */

export type ListKind = 'bullet' | 'numbered';
export type Selection = { start: number; end: number };

export const BULLET_PREFIX = '• ';
const BULLET_RE = /^• /;
const NUMBER_RE = /^(\d+)\. /;

/** The list kind of a line, if it starts with a list prefix. */
export function lineListKind(line: string): ListKind | null {
  if (BULLET_RE.test(line)) {
    return 'bullet';
  }
  if (NUMBER_RE.test(line)) {
    return 'numbered';
  }
  return null;
}

/** The line text without its list prefix. */
export function stripListPrefix(line: string): string {
  return line.replace(BULLET_RE, '').replace(NUMBER_RE, '');
}

const lineStartAt = (text: string, index: number) =>
  text.lastIndexOf('\n', index - 1) + 1;
const lineEndAt = (text: string, index: number) => {
  const end = text.indexOf('\n', index);
  return end === -1 ? text.length : end;
};

/** Number each run of numbered lines 1, 2, 3… (any other line restarts). */
export function renumberLists(text: string): string {
  let n = 0;
  return text
    .split('\n')
    .map(line => {
      if (!NUMBER_RE.test(line)) {
        n = 0;
        return line;
      }
      n += 1;
      return line.replace(NUMBER_RE, `${n}. `);
    })
    .join('\n');
}

/** List kind of the line holding the cursor (for the toolbar state). */
export function listKindAt(
  text: string,
  selection: Selection,
): ListKind | null {
  const start = lineStartAt(text, selection.start);
  return lineListKind(text.slice(start, lineEndAt(text, start)));
}

/**
 * Toolbar button: turn the selected lines into a `kind` list, or back to
 * plain lines when they already all are one.
 */
export function toggleList(
  text: string,
  selection: Selection,
  kind: ListKind,
): { text: string; selection: Selection } {
  const start = lineStartAt(text, selection.start);
  const end = lineEndAt(text, Math.max(selection.end, selection.start));
  const lines = text.slice(start, end).split('\n');
  const removing = lines.every(line => lineListKind(line) === kind);

  const block = lines
    .map(line => {
      const bare = stripListPrefix(line);
      if (removing) {
        return bare;
      }
      // Real numbers are filled in by renumberLists below.
      return (kind === 'bullet' ? BULLET_PREFIX : '1. ') + bare;
    })
    .join('\n');

  const before = renumberLists(text.slice(0, start) + block);
  const next = renumberLists(text.slice(0, start) + block + text.slice(end));
  // Cursor at the end of the changed lines.
  return {
    text: next,
    selection: { start: before.length, end: before.length },
  };
}

/**
 * Typing Enter inside a list: continue it with the next marker, or end
 * the list when Enter is pressed on an empty item. Returns null when the
 * change isn't a single newline typed after a list line.
 *
 * `cursor` is where the cursor was when Enter was pressed. It settles
 * cases the text alone can't: "1. a⏎2. b" → "1. a⏎⏎2. b" could be Enter
 * after "a" or at the start of "2. b".
 */
export function continueList(
  prev: string,
  next: string,
  cursor?: Selection | null,
): { text: string; selection: Selection } | null {
  // Find the edit: common prefix + common suffix of prev and next.
  let p = 0;
  const max = Math.min(prev.length, next.length);
  while (p < max && prev[p] === next[p]) {
    p += 1;
  }
  let s = 0;
  while (
    s < max - p &&
    prev[prev.length - 1 - s] === next[next.length - 1 - s]
  ) {
    s += 1;
  }
  if (next.slice(p, next.length - s) !== '\n') {
    return null;
  }
  let removedEnd = prev.length - s;

  if (cursor) {
    // Trust the real cursor when it explains the same edit.
    const expected =
      prev.slice(0, cursor.start) + '\n' + prev.slice(cursor.end);
    if (expected === next) {
      p = cursor.start;
      removedEnd = cursor.end;
    }
  }

  const lineStart = lineStartAt(prev, p);
  const line = prev.slice(lineStart, p);
  const kind = lineListKind(line);
  if (!kind) {
    return null;
  }

  // Enter on an empty item: drop the marker and leave the list.
  if (!stripListPrefix(line).trim()) {
    const text = renumberLists(
      prev.slice(0, lineStart) + prev.slice(removedEnd),
    );
    return { text, selection: { start: lineStart, end: lineStart } };
  }

  const number = Number(NUMBER_RE.exec(line)?.[1] ?? 0);
  const marker = kind === 'bullet' ? BULLET_PREFIX : `${number + 1}. `;
  const head = prev.slice(0, p) + '\n' + marker;
  const text = renumberLists(head + prev.slice(removedEnd));
  // Numbers only depend on earlier lines, so this is the cursor position.
  const at = renumberLists(head).length;
  return { text, selection: { start: at, end: at } };
}
