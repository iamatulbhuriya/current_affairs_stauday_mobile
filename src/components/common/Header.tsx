import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { sizes, spacing, useTheme } from '../../theme';
import { Text } from './Text';

export const HEADER_HEIGHT = 48;

export type HeaderProps = {
  /** Left slot, e.g. a back button. */
  left?: React.ReactNode;
  /** Right slot, e.g. one or more `HeaderIconButton`s. */
  right?: React.ReactNode;
  /** Centered title. A string is rendered with the header text style. */
  title?: React.ReactNode;
  /** Draws a hairline under the header. */
  bordered?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Reusable screen header with optional left / center / right slots.
 *
 * The center stays truly centered on screen no matter how wide the left
 * and right slots are. It does NOT handle the safe area — put it inside a
 * `SafeAreaView edges={['top']}` (or below the status bar some other way).
 */
export function Header({
  left,
  right,
  title,
  bordered = false,
  style,
}: HeaderProps) {
  const { colors, typography } = useTheme();

  return (
    <View
      style={[
        styles.container,
        bordered && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      {title != null ? (
        // Absolutely positioned so side slots never push it off-center.
        <View style={styles.center} pointerEvents="box-none">
          {typeof title === 'string' ? (
            <Text
              style={[typography.h6, { color: colors.foreground }]}
              numberOfLines={1}
              accessibilityRole="header"
            >
              {title}
            </Text>
          ) : (
            title
          )}
        </View>
      ) : null}

      <View style={styles.side}>{left}</View>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

export type HeaderIconButtonProps = Omit<PressableProps, 'children'> & {
  /** Icon element, e.g. `<SettingsIcon />`. */
  icon: React.ReactNode;
  /** Required for screen readers since the button has no text. */
  accessibilityLabel: string;
};

/** Square, 44pt tap-target icon button sized for the header slots. */
export function HeaderIconButton({
  icon,
  style,
  ...rest
}: HeaderIconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={4}
      style={state => [
        styles.iconButton,
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    // Leave room for one icon button on each side.
    paddingHorizontal: 44 + spacing.sm,
  },
  side: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 44,
  },
  right: { justifyContent: 'flex-end' },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.5 },
});

// Keep the icon size consistent across headers.
export const HEADER_ICON_SIZE = sizes.icon;
