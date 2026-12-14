import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Text } from '../common/Text';
import { LogoMark } from '../../assets/icons/SvgIcons/LogoMark';
import { LOGO_BASELINE_DROP } from '../common/AppLogo';
import { fonts } from '../../theme';
import { strings } from '../../constants/strings';
import {
  htmlToPlainText,
  htmlToTextBlocks,
  type HtmlTextBlock,
} from '../../utils/html';

/**
 * The 3:4 quiz share image, a port of the web's canvas renderer
 * (`ShareQuizModal` → 1080×1440 PNG). Every number below is in the web's
 * canvas pixels; `k` converts them to points, so the view is
 * 1080k × 1440k and can be captured at exactly 1080×1440.
 */

export const IMAGE_W = 1080;
export const IMAGE_H = 1440;

const WHITE = '#ffffff';
const MUTED = 'rgba(255,255,255,0.62)';
const HAIRLINE = 'rgba(255,255,255,0.18)';
const ACCENT = '#8b7bff';

/** Content area for the question + options (web: y 224…1090). */
const CONTENT_TOP = 224;
const CONTENT_MAX = 866;
/** Text scales tried until the question + options fit (same as web). */
const SCALES = [1.08, 1.04, 1, 0.93, 0.86, 0.8, 0.74, 0.68, 0.62];
const LETTERS = 'ABCDEFGHIJ';
/** Category · language chip (canvas px). */
const PILL_FONT = 22;
const PILL_H = 46;

/** Max question lines in total (web: 12, lowered to 2 if still too tall). */
const MAX_QUESTION_LINES = 12;
const MIN_QUESTION_LINES = 2;
const MAX_OPTION_LINES = 2;

/** All sizes for one step of the scale ladder (canvas px). */
function sizesFor(scale: number) {
  const o = Math.max(scale, 0.86);
  const badge = 50 * o;
  return {
    s: scale,
    qSize: 40 * scale,
    liSize: 35 * scale,
    oSize: 32 * o,
    badge,
    optPadY: 18 * o,
    gap: 14 * o,
    eyebrow: 22 * o,
    /** Option text width: box 920 − borders 4 − padding 56 − badge − 24. */
    optionTextW: 836 - badge,
  };
}

const liIndent = (b: HtmlTextBlock, liSize: number) =>
  b.kind === 'li' ? b.depth * liSize * 1.2 : 0;
const liMarkerW = (liSize: number) => liSize * 1.7;
const blockTextW = (b: HtmlTextBlock, liSize: number) =>
  b.kind === 'li' ? 920 - liIndent(b, liSize) - liMarkerW(liSize) : 920;

type Measure = {
  key: string;
  text: string;
  font: string;
  size: number;
  width: number;
};

const blockKey = (si: number, i: number) => `b${si}-${i}`;
const optionKey = (si: number, i: number) => `o${si}-${i}`;

/** Every text that needs a line count, at every scale step. */
function buildMeasures(blocks: HtmlTextBlock[], optionTexts: string[]) {
  const items: Measure[] = [];
  SCALES.forEach((scale, si) => {
    const z = sizesFor(scale);
    blocks.forEach((b, i) =>
      items.push({
        key: blockKey(si, i),
        text: b.text,
        font: b.kind === 'li' ? fonts.body.medium : fonts.heading.medium,
        size: b.kind === 'li' ? z.liSize : z.qSize,
        width: blockTextW(b, z.liSize),
      }),
    );
    optionTexts.forEach((text, i) =>
      items.push({
        key: optionKey(si, i),
        text: text || ' ',
        font: fonts.body.semibold,
        size: z.oSize,
        width: z.optionTextW,
      }),
    );
  });
  return items;
}

type Plan = ReturnType<typeof sizesFor> & {
  /** Lines shown per question block (0 = dropped). */
  blockLines: number[];
  /** Block that gets a trailing "…" because later blocks were cut. */
  ellipsisAt: number;
  optionLines: number[];
  total: number;
};

/** Same fitting as the web: shrink text, then cap the question's lines. */
function planLayout(
  blocks: HtmlTextBlock[],
  optionCount: number,
  counts: Record<string, number>,
): Plan {
  const layout = (si: number, cap: number): Plan => {
    const z = sizesFor(SCALES[si]);
    const blockLines = blocks.map(() => 0);
    let ellipsisAt = -1;
    let used = 0;
    let qHeight = 0;
    let last = -1;
    for (let i = 0; i < blocks.length; i++) {
      const rem = cap - used;
      if (rem <= 0) {
        ellipsisAt = last;
        break;
      }
      const n = Math.min(counts[blockKey(si, i)] ?? 1, rem);
      blockLines[i] = n;
      used += n;
      last = i;
      const size = blocks[i].kind === 'li' ? z.liSize : z.qSize;
      qHeight += n * size * 1.3 + 0.42 * z.qSize;
    }
    if (last >= 0) {
      qHeight -= 0.42 * z.qSize;
    }
    const optionLines = Array.from({ length: optionCount }, (_, i) =>
      Math.min(counts[optionKey(si, i)] ?? 1, MAX_OPTION_LINES),
    );
    let total = 1.2 * z.eyebrow + 22 * z.s + qHeight + 44 * z.s;
    for (const n of optionLines) {
      total += Math.max(z.badge, n * z.oSize * 1.3) + 2 * z.optPadY + z.gap;
    }
    if (optionCount > 0) {
      total -= z.gap;
    }
    return { ...z, blockLines, ellipsisAt, optionLines, total };
  };

  let plan = layout(0, MAX_QUESTION_LINES);
  for (let si = 1; si < SCALES.length && plan.total > CONTENT_MAX; si++) {
    plan = layout(si, MAX_QUESTION_LINES);
  }
  for (
    let cap = MAX_QUESTION_LINES - 1;
    plan.total > CONTENT_MAX && cap >= MIN_QUESTION_LINES;
    cap--
  ) {
    plan = layout(SCALES.length - 1, cap);
  }
  return plan;
}

/**
 * Lays every text out once, invisibly, to read its natural line count
 * (the RN version of the web's `measureText` wrapping).
 */
function TextMeasurer({
  items,
  k,
  onDone,
}: {
  items: Measure[];
  k: number;
  onDone: (counts: Record<string, number>) => void;
}) {
  const counts = useRef<Record<string, number>>({});
  const done = useRef(false);
  useEffect(() => {
    if (items.length === 0 && !done.current) {
      done.current = true;
      onDone({});
    }
  }, [items, onDone]);
  return (
    <View pointerEvents="none" style={styles.measurer}>
      {items.map(m => (
        <View key={m.key} style={{ width: m.width * k }}>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: m.font,
              fontSize: m.size * k,
              lineHeight: m.size * 1.3 * k,
            }}
            onTextLayout={e => {
              counts.current[m.key] = e.nativeEvent.lines.length;
              if (
                !done.current &&
                Object.keys(counts.current).length === items.length
              ) {
                done.current = true;
                onDone({ ...counts.current });
              }
            }}
          >
            {m.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

export type ShareQuizImageData = {
  question: string;
  options: { id: string; text: string }[];
  authorName: string;
  authorColor?: string;
  categoryName?: string;
  languageName?: string;
  siteLabel: string;
};

type Props = ShareQuizImageData & {
  /** Points per canvas pixel. */
  k: number;
  /** Called once the text has been fitted (ready to capture). */
  onReady?: () => void;
  /** Root view, for capturing. */
  ref?: Ref<ComponentRef<typeof View>>;
};

export function ShareQuizImage({
  question,
  options,
  authorName,
  authorColor,
  categoryName,
  languageName,
  siteLabel,
  k,
  onReady,
  ref,
}: Props) {
  const px = (n: number) => n * k;

  const blocks = useMemo(() => htmlToTextBlocks(question), [question]);
  const optionTexts = useMemo(
    () => options.map(o => htmlToPlainText(o.text)),
    [options],
  );
  const pill = [categoryName, languageName].filter(Boolean).join('  ·  ');
  const initial = ([...authorName.trim()][0] ?? 'S').toUpperCase();

  // Measure line counts, then fit exactly like the web.
  const measures = useMemo(
    () => buildMeasures(blocks, optionTexts),
    [blocks, optionTexts],
  );
  const [measured, setMeasured] = useState<{
    items: Measure[];
    counts: Record<string, number>;
  } | null>(null);
  const onMeasured = useMemo(
    () => (counts: Record<string, number>) =>
      setMeasured({ items: measures, counts }),
    [measures],
  );
  // Remount the measurer whenever the texts change.
  const measureKey = `${question}\u0000${optionTexts.join('\u0000')}`;
  const counts = measured?.items === measures ? measured.counts : null;
  const plan = useMemo(
    () => (counts ? planLayout(blocks, optionTexts.length, counts) : null),
    [blocks, optionTexts.length, counts],
  );
  const ready = plan != null;
  useEffect(() => {
    if (ready) {
      onReady?.();
    }
  }, [ready, onReady]);

  const z = plan ?? { ...sizesFor(SCALES[0]), total: CONTENT_MAX };
  const { s, qSize, liSize, oSize, badge, optPadY, gap, eyebrow } = z;
  const contentTop = CONTENT_TOP + Math.max(0, (CONTENT_MAX - z.total) / 2);

  // Footer, a bit smaller than the web's (logo 64 → 46, prompt 42 → 32,
  // pill 30 → 24) so it doesn't overpower the question.
  const logoH = 46;
  const nameSize = (14 / 28) * logoH;

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{ width: px(IMAGE_W), height: px(IMAGE_H) }}
    >
      {/* Background: near-black + two soft glows + dot grid. */}
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox={`0 0 ${IMAGE_W} ${IMAGE_H}`}
      >
        <Defs>
          <RadialGradient
            id="glowA"
            cx={108}
            cy={172.8}
            r={918}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset={0} stopColor="rgb(124,92,255)" stopOpacity={0.22} />
            <Stop offset={1} stopColor="#000" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient
            id="glowB"
            cx={1026}
            cy={1008}
            r={864}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset={0} stopColor="rgb(40,120,255)" stopOpacity={0.14} />
            <Stop offset={1} stopColor="#000" stopOpacity={0} />
          </RadialGradient>
          <Pattern
            id="dots"
            x={24}
            y={24}
            width={36}
            height={36}
            patternUnits="userSpaceOnUse"
          >
            <Rect width={2} height={2} fill="#fff" fillOpacity={0.045} />
          </Pattern>
        </Defs>
        <Rect width={IMAGE_W} height={IMAGE_H} fill="#08080b" />
        <Rect width={IMAGE_W} height={IMAGE_H} fill="url(#glowA)" />
        <Rect width={IMAGE_W} height={IMAGE_H} fill="url(#glowB)" />
        <Rect width={IMAGE_W} height={IMAGE_H} fill="url(#dots)" />
      </Svg>

      {/* Header: avatar · name / "asked a quiz" · category pill */}
      <View
        style={[
          styles.header,
          { top: px(80), left: px(80), right: px(80), height: px(80) },
        ]}
      >
        <View
          style={[
            styles.center,
            {
              width: px(80),
              height: px(80),
              borderRadius: px(40),
              backgroundColor: authorColor || ACCENT,
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            style={[styles.heading, styles.centered, { fontSize: px(34) }]}
          >
            {initial}
          </Text>
        </View>
        <View
          style={[styles.flex, { marginLeft: px(22), marginRight: px(32) }]}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.heading,
              { fontSize: px(32), lineHeight: px(40), marginTop: px(6) },
            ]}
          >
            {authorName}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: fonts.body.medium,
              color: MUTED,
              fontSize: px(26),
              lineHeight: px(32),
            }}
          >
            {strings.shareQuiz.askedAQuiz}
          </Text>
        </View>
        {pill ? (
          <View
            style={[
              styles.center,
              {
                // Smaller than the web's 28px chip; still centered on
                // the avatar (y = 120).
                marginTop: px(40 - PILL_H / 2),
                height: px(PILL_H),
                maxWidth: px(440),
                paddingHorizontal: px(20),
                borderRadius: px(PILL_H / 2),
                borderWidth: px(2),
              },
              styles.pillBox,
            ]}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[
                styles.pillText,
                styles.centered,
                { fontSize: px(PILL_FONT) },
              ]}
            >
              {pill}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Question + options, centered in the content area. */}
      <View
        style={[
          styles.contentClip,
          { top: px(214), height: px(886), left: px(80), right: px(80) },
        ]}
      >
        <View
          style={[{ marginTop: px(contentTop - 214) }, !ready && styles.hidden]}
        >
          {/* Eyebrow: accent bar + "QUESTION · N OPTIONS" */}
          <View style={[styles.row, { height: px(1.2 * eyebrow) }]}>
            <View
              style={{
                width: px(8),
                height: px(eyebrow),
                borderRadius: px(4),
                backgroundColor: ACCENT,
              }}
            />
            <Text
              allowFontScaling={false}
              style={{
                ...styles.eyebrowText,
                fontSize: px(eyebrow),
                lineHeight: px(1.2 * eyebrow),
                letterSpacing: px(3),
                marginLeft: px(14),
              }}
            >
              {strings.shareQuiz.eyebrow(optionTexts.length)}
            </Text>
          </View>

          <View style={{ marginTop: px(22 * s), gap: px(0.42 * qSize) }}>
            {blocks.map((b, i) => {
              const lines = plan?.blockLines[i] ?? 0;
              if (lines === 0) {
                return null;
              }
              // Later blocks were cut: end this one with "…" (web does too).
              const text =
                plan?.ellipsisAt === i
                  ? `${b.text.replace(/[.…\s]+$/, '')}…`
                  : b.text;
              return b.kind === 'li' ? (
                <View
                  key={i}
                  style={[
                    styles.rowTop,
                    { marginLeft: px(liIndent(b, liSize)) },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={{
                      width: px(liMarkerW(liSize)),
                      fontFamily: fonts.body.medium,
                      color: MUTED,
                      fontSize: px(liSize),
                      lineHeight: px(liSize * 1.3),
                    }}
                  >
                    {b.marker}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={lines}
                    style={{
                      ...styles.liText,
                      width: px(blockTextW(b, liSize)),
                      fontSize: px(liSize),
                      lineHeight: px(liSize * 1.3),
                    }}
                  >
                    {text}
                  </Text>
                </View>
              ) : (
                <Text
                  key={i}
                  allowFontScaling={false}
                  numberOfLines={lines}
                  style={{
                    fontFamily: fonts.heading.medium,
                    color: WHITE,
                    width: px(920),
                    fontSize: px(qSize),
                    lineHeight: px(qSize * 1.3),
                  }}
                >
                  {text}
                </Text>
              );
            })}
          </View>

          <View style={{ marginTop: px(44 * s), gap: px(gap) }}>
            {optionTexts.map((text, i) => (
              <View
                key={options[i].id}
                style={[
                  styles.row,
                  {
                    // Border is inside the box, like the web's stroke.
                    paddingVertical: px(optPadY - 2),
                    paddingLeft: px(28),
                    paddingRight: px(28),
                    borderRadius: px(24),
                    borderWidth: px(2),
                  },
                  styles.optionBox,
                ]}
              >
                <View
                  style={[
                    styles.center,
                    {
                      width: px(badge),
                      height: px(badge),
                      borderRadius: px(badge / 2),
                      borderWidth: px(3),
                    },
                    styles.badge,
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.heading,
                      styles.centered,
                      {
                        fontSize: px(0.82 * oSize),
                      },
                    ]}
                  >
                    {LETTERS[i] ?? String(i + 1)}
                  </Text>
                </View>
                <Text
                  allowFontScaling={false}
                  numberOfLines={plan?.optionLines[i] ?? MAX_OPTION_LINES}
                  style={[
                    {
                      width: px(z.optionTextW),
                      marginLeft: px(24),
                      fontFamily: fonts.body.semibold,
                      color: WHITE,
                      fontSize: px(oSize),
                      lineHeight: px(oSize * 1.3),
                    },
                  ]}
                >
                  {text}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Footer: ── logo ── · prompt · "Answer on stauday.com" pill */}
      <View style={[styles.footer, { top: px(1140) }]}>
        <View style={[styles.row, styles.stretch, { height: px(logoH) }]}>
          <View
            style={[
              styles.flex,
              styles.line,
              { height: px(2), marginRight: px(24) },
            ]}
          />
          <LogoMark height={px(logoH)} color={WHITE} />
          <Text
            allowFontScaling={false}
            style={[
              styles.heading,
              styles.logoName,
              {
                lineHeight: px(nameSize * 1.2),
                transform: [
                  { translateY: px(nameSize * LOGO_BASELINE_DROP) },
                ],
                marginLeft: px((2 / 28) * logoH),
                fontSize: px(nameSize),
                letterSpacing: px(nameSize * 0.02),
              },
            ]}
          >
            {strings.common.logoName}
          </Text>
          <View
            style={[
              styles.flex,
              styles.line,
              { height: px(2), marginLeft: px(24) },
            ]}
          />
        </View>

        <Text
          allowFontScaling={false}
          style={[
            styles.heading,
            styles.centered,
            { marginTop: px(40), fontSize: px(32) },
          ]}
        >
          {strings.shareQuiz.prompt}
        </Text>

        <View
          style={[
            styles.answerPill,
            {
              marginTop: px(24),
              height: px(62),
              maxWidth: px(920),
              borderRadius: px(31),
              paddingHorizontal: px(36),
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[styles.answerText, styles.centered, { fontSize: px(24) }]}
          >
            {strings.shareQuiz.answerOn(siteLabel)}
          </Text>
        </View>
      </View>

      {plan ? null : (
        <TextMeasurer
          key={measureKey}
          items={measures}
          k={k}
          onDone={onMeasured}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start' },
  center: { alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: fonts.heading.bold, color: WHITE },
  header: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  contentClip: { position: 'absolute', overflow: 'hidden' },
  line: { backgroundColor: HAIRLINE },
  hidden: { opacity: 0 },
  measurer: { position: 'absolute', left: 0, top: 0, opacity: 0 },
  pillBox: {
    borderColor: HAIRLINE,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  eyebrowText: {
    fontFamily: fonts.heading.bold,
    color: 'rgba(255,255,255,0.4)',
  },
  liText: { fontFamily: fonts.body.medium, color: 'rgba(255,255,255,0.92)' },
  optionBox: {
    borderColor: 'rgba(255,255,255,0.11)',
    backgroundColor: 'rgba(255,255,255,0.055)',
  },
  badge: { borderColor: 'rgba(255,255,255,0.35)' },
  answerText: { fontFamily: fonts.heading.bold, color: '#0b0b0f' },
  answerPill: { justifyContent: 'center', backgroundColor: WHITE },
  footer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  stretch: { alignSelf: 'stretch' },
  pillText: { fontFamily: fonts.body.semibold, color: WHITE },
  /**
   * Single-line text centered in a chip/circle: no fixed lineHeight (it
   * pushes custom-font glyphs off-center on iOS) and no Android padding.
   */
  centered: { includeFontPadding: false, textAlignVertical: 'center' },
  /** Baseline on the bottom of the "C" mark, same as AppLogo. */
  logoName: { alignSelf: 'flex-end', includeFontPadding: false },
});
