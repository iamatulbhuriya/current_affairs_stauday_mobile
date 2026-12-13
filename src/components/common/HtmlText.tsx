import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { fonts, radius, spacing, useTheme } from '../../theme';
import {
  isHtml,
  parseHtml,
  type HtmlElementNode,
  type HtmlNode,
} from '../../utils/html';
import { Text } from './Text';

export type HtmlTextProps = {
  /** HTML (or plain text — rendered as-is). */
  html: string;
  /** Base text style (font, size, line height, color). */
  style?: StyleProp<TextStyle>;
  /** Wrapper style. */
  containerStyle?: StyleProp<ViewStyle>;
};

/**
 * Renders the rich-text HTML used for quiz questions / explanations with
 * native Text and View: paragraphs, line breaks, bold / italic / underline /
 * strike, sub / superscript, code, links, headings, lists, blockquotes,
 * tables and images. Unknown tags just render their content.
 */
export function HtmlText({ html, style, containerStyle }: HtmlTextProps) {
  const { colors } = useTheme();
  const nodes = useMemo(() => (isHtml(html) ? parseHtml(html) : null), [html]);

  if (!nodes) {
    return <Text style={style}>{html.trim()}</Text>;
  }

  const base = StyleSheet.flatten(style) ?? {};
  const ctx: RenderContext = {
    base,
    colors: {
      foreground: (base.color as string) ?? colors.foreground,
      muted: colors.muted,
      border: colors.border,
      codeBg: colors.buttonMuted,
    },
  };

  return (
    <View style={[styles.blocks, containerStyle]}>
      {renderBlocks(nodes, ctx, 'r')}
    </View>
  );
}

// ------------------------ Rendering ------------------------

type RenderContext = {
  base: TextStyle;
  colors: { foreground: string; muted: string; border: string; codeBg: string };
  pre?: boolean;
};

/** Elements laid out as their own block (everything else is inline). */
const BLOCK_TAGS = new Set([
  'p',
  'div',
  'section',
  'article',
  'header',
  'footer',
  'figure',
  'figcaption',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'hr',
  'img',
  'table',
]);

const isBlock = (node: HtmlNode) =>
  node.type === 'element' && BLOCK_TAGS.has(node.name);

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

const HEADING_SCALE: Record<string, number> = {
  h1: 1.4,
  h2: 1.28,
  h3: 1.16,
  h4: 1.08,
  h5: 1,
  h6: 0.94,
};

/**
 * Lay out a list of nodes: runs of inline content become one <Text>,
 * block elements become Views.
 */
function renderBlocks(
  nodes: HtmlNode[],
  ctx: RenderContext,
  keyPrefix: string,
): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let run: HtmlNode[] = [];

  const flush = () => {
    if (run.length) {
      const paragraph = renderParagraph(run, ctx, `${keyPrefix}.${out.length}`);
      if (paragraph) {
        out.push(paragraph);
      }
      run = [];
    }
  };

  nodes.forEach(node => {
    if (isBlock(node)) {
      flush();
      const block = renderBlock(
        node as HtmlElementNode,
        ctx,
        `${keyPrefix}.${out.length}`,
      );
      if (block) {
        out.push(block);
      }
    } else {
      run.push(node);
    }
  });
  flush();
  return out;
}

/** One run of inline nodes → a <Text>, or null if it's only whitespace. */
function renderParagraph(
  run: HtmlNode[],
  ctx: RenderContext,
  key: string,
  extraStyle?: TextStyle,
) {
  const normalized = ctx.pre ? run : trimRun(collapseWhitespace(run));
  if (!hasVisibleContent(normalized)) {
    return null;
  }
  return (
    <Text key={key} style={[ctx.base, extraStyle]}>
      {normalized.map((node, i) => renderInline(node, ctx, `${key}.${i}`))}
    </Text>
  );
}

function renderBlock(
  node: HtmlElementNode,
  ctx: RenderContext,
  key: string,
): React.ReactNode {
  const { name, children } = node;
  const fontSize = ctx.base.fontSize ?? 15;

  switch (name) {
    case 'hr':
      return (
        <View
          key={key}
          style={[styles.hr, { backgroundColor: ctx.colors.border }]}
        />
      );

    case 'img':
      return node.attrs.src ? (
        <HtmlImage key={key} uri={node.attrs.src} alt={node.attrs.alt} />
      ) : null;

    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const size = Math.round(fontSize * HEADING_SCALE[name]);
      const headingCtx: RenderContext = {
        ...ctx,
        base: {
          ...ctx.base,
          fontFamily: fonts.body.bold,
          fontSize: size,
          lineHeight: Math.round(size * 1.35),
        },
      };
      return wrap(key, renderBlocks(children, headingCtx, key));
    }

    case 'ul':
    case 'ol': {
      const items = children.filter(
        (c): c is HtmlElementNode => c.type === 'element' && c.name === 'li',
      );
      const start = Number(node.attrs.start) || 1;
      return (
        <View key={key} style={styles.list}>
          {items.map((item, i) => (
            <View key={`${key}.${i}`} style={styles.listItem}>
              <Text style={[ctx.base, styles.marker]}>
                {name === 'ol' ? `${start + i}.` : '•'}
              </Text>
              <View style={styles.flex}>
                {wrap(
                  undefined,
                  renderBlocks(item.children, ctx, `${key}.${i}`),
                )}
              </View>
            </View>
          ))}
        </View>
      );
    }

    case 'blockquote':
      return (
        <View
          key={key}
          style={[styles.quote, { borderLeftColor: ctx.colors.border }]}
        >
          {wrap(undefined, renderBlocks(children, ctx, key))}
        </View>
      );

    case 'pre': {
      const preCtx: RenderContext = {
        ...ctx,
        pre: true,
        base: { ...ctx.base, fontFamily: MONO, fontSize: fontSize - 2 },
      };
      return (
        <View
          key={key}
          style={[styles.pre, { backgroundColor: ctx.colors.codeBg }]}
        >
          {renderParagraph(children, preCtx, `${key}.t`)}
        </View>
      );
    }

    case 'table':
      return <HtmlTable key={key} node={node} ctx={ctx} />;

    default:
      // p, div, li, figure, … — just a block of their content.
      return wrap(key, renderBlocks(children, ctx, key));
  }
}

/** A block's children in a View, or nothing if they're all empty. */
function wrap(key: string | undefined, children: React.ReactNode[]) {
  if (!children.length) {
    return null;
  }
  if (children.length === 1 && key == null) {
    return children[0];
  }
  return (
    <View key={key} style={styles.blocks}>
      {children}
    </View>
  );
}

// ------------------------ Inline ------------------------

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
};

const SUBSCRIPT: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '−': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
};

/** Text has no baseline shift, so use Unicode sub/superscript glyphs. */
function toScript(text: string, map: Record<string, string>) {
  const chars = [...text];
  return chars.every(c => map[c] != null)
    ? chars.map(c => map[c]).join('')
    : null;
}

function renderInline(
  node: HtmlNode,
  ctx: RenderContext,
  key: string,
): React.ReactNode {
  if (node.type === 'text') {
    return node.text;
  }
  const kids = () =>
    node.children.map((c, i) => renderInline(c, ctx, `${key}.${i}`));
  const fontSize = ctx.base.fontSize ?? 15;

  switch (node.name) {
    case 'br':
      return '\n';
    case 'b':
    case 'strong':
      return (
        <Text key={key} style={{ fontFamily: fonts.body.bold }}>
          {kids()}
        </Text>
      );
    case 'i':
    case 'em':
    case 'cite':
    case 'dfn':
      return (
        <Text key={key} style={styles.italic}>
          {kids()}
        </Text>
      );
    case 'u':
    case 'ins':
      return (
        <Text key={key} style={styles.underline}>
          {kids()}
        </Text>
      );
    case 's':
    case 'del':
    case 'strike':
      return (
        <Text key={key} style={styles.strike}>
          {kids()}
        </Text>
      );
    case 'sup':
    case 'sub': {
      const map = node.name === 'sup' ? SUPERSCRIPT : SUBSCRIPT;
      const unicode = toScript(textContent(node).trim(), map);
      if (unicode) {
        return unicode;
      }
      return (
        <Text key={key} style={{ fontSize: Math.round(fontSize * 0.75) }}>
          {kids()}
        </Text>
      );
    }
    case 'code':
    case 'kbd':
    case 'samp':
      return (
        <Text
          key={key}
          style={{
            fontFamily: MONO,
            fontSize: fontSize - 2,
            backgroundColor: ctx.colors.codeBg,
          }}
        >
          {kids()}
        </Text>
      );
    case 'mark':
      return (
        <Text key={key} style={styles.mark}>
          {kids()}
        </Text>
      );
    case 'small':
      return (
        <Text key={key} style={{ fontSize: Math.round(fontSize * 0.85) }}>
          {kids()}
        </Text>
      );
    case 'a': {
      const href = node.attrs.href;
      const openable = href && /^(https?:|mailto:|tel:)/i.test(href);
      return (
        <Text
          key={key}
          style={styles.underline}
          accessibilityRole={openable ? 'link' : undefined}
          onPress={openable ? () => Linking.openURL(href) : undefined}
        >
          {kids()}
        </Text>
      );
    }
    default:
      // span, font, abbr, …: content only.
      return <React.Fragment key={key}>{kids()}</React.Fragment>;
  }
}

// ------------------------ Whitespace ------------------------

function textContent(node: HtmlNode): string {
  return node.type === 'text'
    ? node.text
    : node.children.map(textContent).join('');
}

/** HTML whitespace rules: runs of spaces/newlines show as one space. */
function collapseWhitespace(nodes: HtmlNode[]): HtmlNode[] {
  return nodes.map(node =>
    node.type === 'text'
      ? { type: 'text', text: node.text.replace(/[ \t\n\r\f]+/g, ' ') }
      : node.name === 'pre'
      ? node
      : { ...node, children: collapseWhitespace(node.children) },
  );
}

/** Trim the run's leading/trailing spaces and the spaces around <br>. */
function trimRun(nodes: HtmlNode[]): HtmlNode[] {
  const leaves: HtmlTextNode[] = [];
  const collect = (list: HtmlNode[]) =>
    list.forEach(n => {
      if (n.type === 'text') {
        leaves.push(n);
      } else if (n.name === 'br') {
        leaves.push({ type: 'text', text: '\n' });
      } else {
        collect(n.children);
      }
    });
  collect(nodes);

  // Trim in place on copies: the tree from collapseWhitespace is fresh.
  let atLineStart = true;
  leaves.forEach(leaf => {
    if (leaf.text === '\n') {
      atLineStart = true;
      return;
    }
    if (atLineStart) {
      leaf.text = leaf.text.replace(/^ +/, '');
    }
    if (leaf.text.length) {
      atLineStart = leaf.text.endsWith(' ');
    }
  });
  for (let i = leaves.length - 1; i >= 0; i--) {
    const leaf = leaves[i];
    if (leaf.text === '\n') {
      continue;
    }
    leaf.text = leaf.text.replace(/ +$/, '');
    if (leaf.text.length) {
      break;
    }
  }
  return dropTrailingBreaks(nodes);
}

type HtmlTextNode = Extract<HtmlNode, { type: 'text' }>;

/** A trailing <br> (common from editors) shouldn't add an empty line. */
function dropTrailingBreaks(nodes: HtmlNode[]): HtmlNode[] {
  const out = [...nodes];
  while (out.length) {
    const last = out[out.length - 1];
    if (last.type === 'element' && last.name === 'br') {
      out.pop();
    } else if (last.type === 'text' && last.text === '') {
      out.pop();
    } else {
      break;
    }
  }
  return out;
}

function hasVisibleContent(nodes: HtmlNode[]): boolean {
  return nodes.some(n =>
    n.type === 'text'
      ? n.text.trim().length > 0
      : n.name !== 'br' && hasVisibleContent(n.children),
  );
}

// ------------------------ Image / table ------------------------

function HtmlImage({ uri, alt }: { uri: string; alt?: string }) {
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Image.getSize(
      uri,
      (w, h) => active && h > 0 && setAspectRatio(w / h),
      () => active && setAspectRatio(null),
    );
    return () => {
      active = false;
    };
  }, [uri]);

  return (
    <Image
      source={{ uri }}
      accessibilityLabel={alt}
      resizeMode="contain"
      style={[styles.image, { aspectRatio: aspectRatio ?? 16 / 9 }]}
    />
  );
}

function HtmlTable({
  node,
  ctx,
}: {
  node: HtmlElementNode;
  ctx: RenderContext;
}) {
  // Rows may sit directly in <table> or inside thead/tbody/tfoot.
  const rows: HtmlElementNode[] = [];
  const collect = (n: HtmlElementNode) =>
    n.children.forEach(c => {
      if (c.type !== 'element') {
        return;
      }
      if (c.name === 'tr') {
        rows.push(c);
      } else if (['thead', 'tbody', 'tfoot'].includes(c.name)) {
        collect(c);
      }
    });
  collect(node);

  return (
    <View style={[styles.table, { borderColor: ctx.colors.border }]}>
      {rows.map((row, r) => {
        const cells = row.children.filter(
          (c): c is HtmlElementNode =>
            c.type === 'element' && (c.name === 'td' || c.name === 'th'),
        );
        return (
          <View
            key={r}
            style={[
              styles.tableRow,
              r > 0 && { borderTopColor: ctx.colors.border },
              r > 0 && styles.tableRowDivider,
            ]}
          >
            {cells.map((cell, c) => {
              const cellCtx: RenderContext =
                cell.name === 'th'
                  ? {
                      ...ctx,
                      base: { ...ctx.base, fontFamily: fonts.body.bold },
                    }
                  : ctx;
              const span = Number(cell.attrs.colspan) || 1;
              return (
                <View
                  key={c}
                  style={[
                    styles.tableCell,
                    { flex: span },
                    c > 0 && { borderLeftColor: ctx.colors.border },
                    c > 0 && styles.tableCellDivider,
                  ]}
                >
                  {wrap(
                    undefined,
                    renderBlocks(cell.children, cellCtx, `${r}.${c}`),
                  )}
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  blocks: { gap: spacing.sm },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  strike: { textDecorationLine: 'line-through' },
  mark: { backgroundColor: 'rgba(250, 204, 21, 0.35)' },
  hr: { height: StyleSheet.hairlineWidth, marginVertical: spacing.xs },
  list: { gap: spacing.xs },
  listItem: { flexDirection: 'row', gap: spacing.xs },
  marker: { minWidth: 18 },
  quote: { borderLeftWidth: 3, paddingLeft: spacing.md },
  pre: { borderRadius: radius.sm, padding: spacing.md },
  image: { width: '100%', borderRadius: radius.md },
  table: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  tableRow: { flexDirection: 'row' },
  tableRowDivider: { borderTopWidth: StyleSheet.hairlineWidth },
  tableCell: { padding: spacing.sm },
  tableCellDivider: { borderLeftWidth: StyleSheet.hairlineWidth },
});
