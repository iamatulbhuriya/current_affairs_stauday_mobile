import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LogoMark } from '../../assets/icons/SvgIcons/LogoMark';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { Text } from './Text';

/** Entrance timings (ms). */
const FADE_IN_MS = 500;
const PAUSE_MS = 150;
/** Delay between letters of the name as they slide in. */
const LETTER_STAGGER_MS = 55;
/**
 * The name is bottom-aligned with the mark, then moved down by this ×
 * fontSize so its baseline sits on the C's bottom. ~0.25 is the space under
 * the baseline in a 1.2× Poppins line; the extra drops it a bit lower.
 */
export const LOGO_BASELINE_DROP = 0.44;

export type AppLogoProps = {
  /** Height of the logo mark; the wordmark scales with it. */
  height?: number;
  /** Show "urrent Affairs" after the "C" mark, reading as "Current Affairs". */
  withName?: boolean;
  /**
   * Play an entrance once on mount (splash): the mark fades in centered,
   * then glides left while the letters of the name slide in one by one,
   * left to right. Skipped when Reduce Motion is on.
   */
  animated?: boolean;
  /** Called once the entrance has finished (right away if skipped). */
  onAnimationEnd?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Current Affairs logo: the "C" mark + "urrent Affairs" in the heading font
 * (bold, +2% letter spacing). At a 28pt mark the name is 14pt with a 2pt
 * gap, so the text reads as a continuation of the C.
 */
export function AppLogo({
  height = 28,
  withName = false,
  animated = false,
  onAnimationEnd,
  style,
}: AppLogoProps) {
  const { colors } = useTheme();
  const fontSize = Math.round((height * 14) / 28);
  const gap = (height * 2) / 28;

  const letters = useMemo(() => [...strings.common.logoName], []);
  const start = animated ? 0 : 1;
  /** Mark fade-in (0 → 1). */
  const fade = useRef(new Animated.Value(start)).current;
  /** Mark position: 0 = centered alone, 1 = final spot beside the name. */
  const slide = useRef(new Animated.Value(start)).current;
  /** One value per letter (0 hidden → 1 in place). */
  const letterValues = useRef(
    letters.map(() => new Animated.Value(start)),
  ).current;

  const onEndRef = useRef(onAnimationEnd);
  onEndRef.current = onAnimationEnd;

  // Width of the name: the mark starts shifted right by half of it (+ gap)
  // so it sits in the exact center until the name appears.
  const [nameWidth, setNameWidth] = useState(0);
  const onNameLayout = (e: LayoutChangeEvent) =>
    setNameWidth(e.nativeEvent.layout.width);
  const centerOffset = withName ? (nameWidth + gap) / 2 : 0;
  const ready = !animated || !withName || nameWidth > 0;

  useEffect(() => {
    if (!animated || !ready) {
      return;
    }
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then(reduceMotion => {
      if (cancelled) {
        return;
      }
      if (reduceMotion) {
        fade.setValue(1);
        slide.setValue(1);
        letterValues.forEach(v => v.setValue(1));
        onEndRef.current?.();
        return;
      }
      Animated.sequence([
        // 1. Mark fades in, centered.
        Animated.timing(fade, {
          toValue: 1,
          duration: FADE_IN_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(PAUSE_MS),
        // 2. Mark glides left while the letters slide in left → right.
        Animated.parallel([
          Animated.spring(slide, {
            toValue: 1,
            damping: 16,
            stiffness: 120,
            mass: 1,
            useNativeDriver: true,
          }),
          Animated.stagger(
            LETTER_STAGGER_MS,
            letterValues.map(v =>
              Animated.spring(v, {
                toValue: 1,
                damping: 11,
                stiffness: 180,
                mass: 0.7,
                useNativeDriver: true,
              }),
            ),
          ),
        ]),
      ]).start(({ finished }) => {
        if (finished && !cancelled) {
          onEndRef.current?.();
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [animated, ready, fade, slide, letterValues]);

  const nameStyle = [
    styles.name,
    {
      color: colors.foreground,
      fontSize,
      lineHeight: Math.round(fontSize * 1.2),
      letterSpacing: fontSize * 0.02,
      transform: [{ translateY: fontSize * LOGO_BASELINE_DROP }],
    },
  ];

  return (
    <View
      style={[styles.root, { gap }, style]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={strings.common.appName}
    >
      {/* Above the letters so they appear from behind it. */}
      <Animated.View
        style={{
          zIndex: 1,
          opacity: fade,
          transform: [
            {
              translateX: slide.interpolate({
                inputRange: [0, 1],
                outputRange: [centerOffset, 0],
              }),
            },
            {
              scale: fade.interpolate({
                inputRange: [0, 1],
                outputRange: [0.85, 1],
              }),
            },
          ],
        }}
      >
        <LogoMark height={height} color={colors.foreground} />
      </Animated.View>

      {withName && animated ? (
        <View style={styles.letters} onLayout={onNameLayout}>
          {letters.map((letter, i) => {
            const v = letterValues[i];
            return (
              <Animated.View
                key={i}
                style={{
                  opacity: v.interpolate({
                    inputRange: [0, 0.6],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      // Slides in from the left (from behind the mark).
                      translateX: v.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-fontSize * 0.7, 0],
                      }),
                    },
                  ],
                }}
              >
                <Text style={nameStyle}>{letter}</Text>
              </Animated.View>
            );
          })}
        </View>
      ) : withName ? (
        <Text style={nameStyle}>{strings.common.logoName}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'flex-end' },
  name: { fontFamily: fonts.heading.bold },
  letters: { flexDirection: 'row' },
});
