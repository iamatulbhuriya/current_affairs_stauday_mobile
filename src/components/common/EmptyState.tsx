import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { sizes, spacing, useTheme } from '../../theme';
import { InboxIcon } from '../../assets/icons/SvgIcons/InboxIcon';
import { Text } from './Text';

export type EmptyStateProps = {
  title: string;
  description?: string;
  /** Defaults to the inbox icon. */
  icon?: React.ReactNode;
  /** Optional button (e.g. "Try again") under the text. */
  action?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Centered icon tile + title + description, for empty lists. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  style,
}: EmptyStateProps) {
  const { colors, typography, radius } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.iconTile,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: radius.lg,
          },
        ]}
      >
        {icon ?? <InboxIcon size={sizes.icon} color={colors.foreground} />}
      </View>
      <Text
        style={[typography.h5, styles.center, { color: colors.foreground }]}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={[
            typography.small,
            styles.center,
            styles.description,
            { color: colors.muted },
          ]}
        >
          {description}
        </Text>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  center: { textAlign: 'center' },
  description: { marginTop: spacing.xs },
  action: { marginTop: spacing.lg },
});
