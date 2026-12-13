import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'muted' | 'link';
export type ButtonSize = 'sm' | 'md';

export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  /**
   * - `primary`: solid (white on dark, black on light)
   * - `secondary`: outlined
   * - `muted`: filled light gray (dark gray in dark mode), e.g. profile actions
   * - `link`: plain muted text, e.g. "Forgot password?"
   */
  variant?: ButtonVariant;
  /** `md` (48pt, default) for main actions, `sm` (34pt) for compact rows. */
  size?: ButtonSize;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  style,
  textStyle,
  ...rest
}: ButtonProps) {
  const { colors, typography, radius, sizes, spacing } = useTheme();
  const isSmall = size === 'sm';
  const btnRadius = isSmall ? radius.md : radius.lg;
  const isDisabled = disabled || loading;

  const container: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: colors.primary, borderRadius: btnRadius }
      : variant === 'secondary'
      ? {
          borderWidth: 1,
          borderColor: colors.fieldBorder,
          borderRadius: btnRadius,
        }
      : variant === 'muted'
      ? { backgroundColor: colors.buttonMuted, borderRadius: btnRadius }
      : {};

  // Disabled primary keeps its fill and greys the label (matches the design).
  const labelColor = isDisabled
    ? colors.muted
    : variant === 'primary'
    ? colors.onPrimary
    : variant === 'secondary' || variant === 'muted'
    ? colors.foreground
    : colors.muted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={variant === 'link' ? 8 : undefined}
      style={({ pressed }) => [
        variant === 'link'
          ? styles.link
          : [
              styles.base,
              {
                minHeight: isSmall ? sizes.controlSm : sizes.controlMd,
                paddingHorizontal: isSmall ? spacing.md : spacing.xl,
              },
            ],
        container,
        pressed &&
          !isDisabled &&
          (variant === 'muted'
            ? { backgroundColor: colors.buttonMutedPressed }
            : styles.pressed),
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <Text
          style={[
            variant === 'link'
              ? typography.body
              : isSmall
              ? typography.label
              : typography.button,
            { color: labelColor },
            textStyle,
          ]}
          // Compact buttons sit in tight rows: keep one line, shrink to fit.
          numberOfLines={isSmall ? 1 : undefined}
          adjustsFontSizeToFit={isSmall}
          minimumFontScale={0.85}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  pressed: { opacity: 0.75 },
});
