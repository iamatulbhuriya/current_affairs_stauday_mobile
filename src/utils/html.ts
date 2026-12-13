import { Parser } from 'htmlparser2';

/**
 * Helpers for the rich-text HTML stored in quiz questions / explanations.
 * `isHtml` and `htmlToPlainText` match the web helpers exactly.
 */

const HTML_PATTERN = /<[a-z][\s\S]*>/i;

/** Does the string contain markup (vs. plain text)? */
export function isHtml(value: string): boolean {
  return HTML_PATTERN.test(value.trim());
}

/** HTML → single-line plain text (for share messages, previews, a11y). */
export function htmlToPlainText(value?: string | null): string {
  const text = value?.trim() ?? '';
  if (!text || !isHtml(text)) {
    return text;
  }
  const stripped = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(stripped).replace(/\s+/g, ' ').trim();
}

/** Is the HTML empty once tags are removed (e.g. `<p><br></p>`)? */
export function isHtmlEmpty(value?: string | null): boolean {
  return htmlToPlainText(value).length === 0;
}

// ------------------------ Tree ------------------------

export type HtmlTextNode = { type: 'text'; text: string };
export type HtmlElementNode = {
  type: 'element';
  name: string;
  attrs: Record<string, string>;
  children: HtmlNode[];
};
export type HtmlNode = HtmlTextNode | HtmlElementNode;

/** Tags whose content is never shown. */
const SKIPPED_TAGS = new Set(['script', 'style', 'head', 'title', 'noscript']);

/** Parse an HTML fragment into a small tree (entities decoded). */
export function parseHtml(html: string): HtmlNode[] {
  const root: HtmlElementNode = {
    type: 'element',
    name: 'root',
    attrs: {},
    children: [],
  };
  const stack: HtmlElementNode[] = [root];
  let skipDepth = 0;

  const parser = new Parser(
    {
      onopentag(name, attrs) {
        if (skipDepth > 0 || SKIPPED_TAGS.has(name)) {
          skipDepth += 1;
          return;
        }
        const node: HtmlElementNode = {
          type: 'element',
          name,
          attrs,
          children: [],
        };
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      },
      ontext(text) {
        if (skipDepth > 0) {
          return;
        }
        const parent = stack[stack.length - 1];
        const last = parent.children[parent.children.length - 1];
        if (last?.type === 'text') {
          last.text += text;
        } else {
          parent.children.push({ type: 'text', text });
        }
      },
      onclosetag() {
        if (skipDepth > 0) {
          skipDepth -= 1;
          return;
        }
        if (stack.length > 1) {
          stack.pop();
        }
      },
    },
    { decodeEntities: true, lowerCaseTags: true },
  );
  parser.write(html);
  parser.end();
  return root.children;
}

function decodeEntities(text: string): string {
  let out = '';
  const parser = new Parser(
    {
      ontext(chunk) {
        out += chunk;
      },
    },
    { decodeEntities: true },
  );
  parser.write(text);
  parser.end();
  return out;
}

// ------------------------ Share image blocks ------------------------

export type HtmlTextBlock =
  | { kind: 'p'; text: string }
  | { kind: 'li'; text: string; marker: string; depth: number };

const BLOCK_TAGS = /^(p|div|h[1-6]|blockquote|pre)$/;
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

function nodeText(node: HtmlNode, skipLists = false): string {
  if (node.type === 'text') {
    return node.text;
  }
  if (node.name === 'br') {
    return ' ';
  }
  if (skipLists && (node.name === 'ol' || node.name === 'ul')) {
    return '';
  }
  return node.children.map(c => nodeText(c, skipLists)).join('');
}

/**
 * Question HTML → paragraphs and list items, the same way the web's
 * share image reads it (`<br>` splits paragraphs, lists keep markers).
 */
export function htmlToTextBlocks(value?: string | null): HtmlTextBlock[] {
  const text = value?.trim() ?? '';
  if (!text) {
    return [];
  }
  if (!isHtml(text)) {
    return decodeEntities(text)
      .split('\n')
      .map(squash)
      .filter(Boolean)
      .map(t => ({ kind: 'p' as const, text: t }));
  }

  const blocks: HtmlTextBlock[] = [];
  let buffer = '';
  const flush = () => {
    for (const line of buffer.split('\n')) {
      const t = squash(line);
      if (t) {
        blocks.push({ kind: 'p', text: t });
      }
    }
    buffer = '';
  };
  const walkList = (list: HtmlElementNode, depth: number) => {
    const ordered = list.name === 'ol';
    let n = Number(list.attrs.start) || 1;
    for (const item of list.children) {
      if (item.type !== 'element' || item.name !== 'li') {
        continue;
      }
      const t = squash(nodeText(item, true));
      if (t) {
        blocks.push({
          kind: 'li',
          text: t,
          marker: ordered ? `${n}.` : '•',
          depth,
        });
      }
      n += 1;
      for (const child of item.children) {
        if (
          child.type === 'element' &&
          (child.name === 'ol' || child.name === 'ul')
        ) {
          walkList(child, depth + 1);
        }
      }
    }
  };
  const walk = (node: HtmlNode) => {
    if (node.type === 'text') {
      buffer += node.text;
      return;
    }
    if (node.name === 'br') {
      buffer += '\n';
    } else if (node.name === 'ol' || node.name === 'ul') {
      flush();
      walkList(node, 0);
    } else if (BLOCK_TAGS.test(node.name)) {
      flush();
      node.children.forEach(walk);
      flush();
    } else {
      node.children.forEach(walk);
    }
  };
  parseHtml(text).forEach(walk);
  flush();
  return blocks;
}

/**
 * Plain text typed on mobile → the rich-text HTML the web editor stores.
 * Blank lines split `<p>` paragraphs, single newlines become `<br>`, and
 * "• " / "1. " lines become `<ul>` / `<ol>` items (see utils/listText).
 */
export function plainTextToHtml(value: string): string {
  const escape = (text: string) =>
    text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  let html = '';
  let paragraph: string[] = [];
  // Held in an object so TS doesn't narrow it across the flush closures.
  const open: { list: { tag: 'ul' | 'ol'; items: string[] } | null } = {
    list: null,
  };

  const flushParagraph = () => {
    if (paragraph.length) {
      html += `<p>${paragraph.map(escape).join('<br>')}</p>`;
      paragraph = [];
    }
  };
  const flushList = () => {
    const list = open.list;
    if (list?.items.length) {
      const items = list.items.map(item => `<li>${escape(item)}</li>`);
      html += `<${list.tag}>${items.join('')}</${list.tag}>`;
    }
    open.list = null;
  };

  for (const raw of value.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    const bullet = /^•\s*(.*)$/.exec(line);
    const numbered = bullet ? null : /^\d+\.\s+(.*)$/.exec(line);
    if (bullet || numbered) {
      flushParagraph();
      const tag = bullet ? 'ul' : 'ol';
      if (open.list?.tag !== tag) {
        flushList();
        open.list = { tag, items: [] };
      }
      const item = (bullet ?? numbered)![1].trim();
      if (item) {
        open.list!.items.push(item);
      }
    } else if (!line) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return html;
}

/**
 * Stored rich-text HTML → the plain text the mobile editor works with
 * (inverse of `plainTextToHtml`): paragraphs split by a blank line, `<br>`
 * as a newline, list items as "• " / "1. " lines. Inline styles (bold,
 * italic…) can't be shown in a TextInput and are dropped.
 */
export function htmlToEditableText(value?: string | null): string {
  const text = value?.trim() ?? '';
  if (!text) {
    return '';
  }
  if (!isHtml(text)) {
    return decodeEntities(text);
  }

  const blocks: string[] = [];
  let inline = '';
  const flushInline = () => {
    const t = inline
      .split('\n')
      .map(l => l.replace(/[ \t]+/g, ' ').trim())
      .join('\n')
      .trim();
    if (t) {
      blocks.push(t);
    }
    inline = '';
  };
  // Text of a node; nested lists are left to walkList.
  const textOf = (node: HtmlNode): string => {
    if (node.type === 'text') {
      return node.text;
    }
    if (node.name === 'br') {
      return '\n';
    }
    if (node.name === 'ul' || node.name === 'ol') {
      return '';
    }
    return node.children.map(textOf).join('');
  };
  const listLines: string[] = [];
  const walkList = (list: HtmlElementNode) => {
    let n = 1;
    for (const item of list.children) {
      if (item.type !== 'element' || item.name !== 'li') {
        continue;
      }
      const t = textOf(item).replace(/\s+/g, ' ').trim();
      if (t) {
        listLines.push(list.name === 'ol' ? `${n}. ${t}` : `• ${t}`);
        n += 1;
      }
      // Nested lists are flattened (the mobile editor has one level).
      for (const child of item.children) {
        if (
          child.type === 'element' &&
          (child.name === 'ul' || child.name === 'ol')
        ) {
          walkList(child);
        }
      }
    }
  };
  const walk = (node: HtmlNode) => {
    if (node.type === 'text' || node.name === 'br') {
      inline += textOf(node);
      return;
    }
    if (node.name === 'ul' || node.name === 'ol') {
      flushInline();
      walkList(node);
      if (listLines.length) {
        blocks.push(listLines.splice(0).join('\n'));
      }
      return;
    }
    if (BLOCK_TAGS.test(node.name)) {
      flushInline();
      node.children.forEach(walk);
      flushInline();
      return;
    }
    // Inline wrappers (strong, em, span…) — and lists inside them.
    if (
      node.children.some(c => c.type === 'element' && /^(ul|ol)$/.test(c.name))
    ) {
      node.children.forEach(walk);
    } else {
      inline += textOf(node);
    }
  };
  parseHtml(text).forEach(walk);
  flushInline();
  return blocks.join('\n\n');
}
