import React, { useCallback, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fonts, radius, spacing, useTheme } from '../../theme';
import { BottomSheet } from './BottomSheet';
import { Text } from './Text';

export type SheetAction = {
  key: string;
  label: string;
  /** Right-side icon; receives the row color (red when `destructive`). */
  renderIcon?: (color: string) => React.ReactNode;
  /** Red row, for Report / Delete. */
  destructive?: boolean;
  /** Runs after the sheet has finished closing. */
  onPress: () => void;
};

export type OptionsSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Each inner array is one rounded group; rows in a group get dividers. */
  groups: SheetAction[][];
};

/**
 * Threads-style options menu on a BottomSheet: grouped rounded rows
 * (label left, icon right).
 */
export function OptionsSheet({ visible, onClose, groups }: OptionsSheetProps) {
  const { colors } = useTheme();
  const pendingAction = useRef<(() => void) | null>(null);

  const select = useCallback(
    (action: SheetAction) => {
      pendingAction.current = action.onPress;
      onClose();
    },
    [onClose],
  );

  // Run the chosen action only once the sheet is gone, so things like the
  // system share sheet or an alert don't fight with this modal.
  const onDismissed = useCallback(() => {
    const action = pendingAction.current;
    pendingAction.current = null;
    action?.();
  }, []);

  return (
    <BottomSheet visible={visible} onClose={onClose} onDismissed={onDismissed}>
      {groups
        .filter(group => group.length > 0)
        .map(group => (
          <View
            key={group[0].key}
            style={[styles.group, { backgroundColor: colors.sheetItem }]}
          >
            {group.map((action, index) => {
              const color = action.destructive
                ? colors.danger
                : colors.foreground;
              return (
                <Pressable
                  key={action.key}
                  accessibilityRole="menuitem"
                  onPress={() => select(action)}
                  style={({ pressed }) => [
                    styles.row,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                    pressed && { backgroundColor: colors.buttonMutedPressed },
                  ]}
                >
                  <Text style={[styles.label, { color }]}>{action.label}</Text>
                  {action.renderIcon?.(color)}
                </Pressable>
              );
            })}
          </View>
        ))}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  label: { fontFamily: fonts.body.semibold, fontSize: 16 },
});
