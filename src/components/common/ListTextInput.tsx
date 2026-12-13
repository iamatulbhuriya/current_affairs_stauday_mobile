import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Input, type InputProps } from './Input';
import {
  BulletListIcon,
  NumberedListIcon,
} from '../../assets/icons/SvgIcons/ListIcons';
import { strings } from '../../constants/strings';
import { useTheme } from '../../theme';
import { withAlpha } from '../../utils/color';
import {
  continueList,
  listKindAt,
  toggleList,
  type ListKind,
  type Selection,
} from '../../utils/listText';

export type ListTextInputProps = Omit<
  InputProps,
  'value' | 'onChangeText' | 'multiline' | 'selection'
> & {
  value: string;
  onChangeText: (text: string) => void;
};

/**
 * Multiline input with a small toolbar for bulleted / numbered lists — the
 * list part of the web RichTextEditor. Lists are "• " / "1. " line
 * prefixes; Enter continues a list and Enter on an empty item ends it.
 * Convert with `plainTextToHtml` before sending.
 */
export function ListTextInput({
  value,
  onChangeText,
  onSelectionChange,
  onKeyPress,
  ...rest
}: ListTextInputProps) {
  const { colors, radius } = useTheme();
  const selection = useRef<Selection>({
    start: value.length,
    end: value.length,
  });
  // Cursor when Enter was pressed (onKeyPress fires before onChangeText).
  const enterAt = useRef<Selection | null>(null);
  // Set for one render to move the cursor after a list edit.
  const [forced, setForced] = useState<Selection | undefined>();
  const [activeKind, setActiveKind] = useState<ListKind | null>(null);

  const apply = (next: { text: string; selection: Selection }) => {
    selection.current = next.selection;
    setForced(next.selection);
    setActiveKind(listKindAt(next.text, next.selection));
    onChangeText(next.text);
  };

  const onToggle = (kind: ListKind) =>
    apply(toggleList(value, selection.current, kind));

  const tool = (kind: ListKind, label: string, Icon: typeof BulletListIcon) => {
    const active = activeKind === kind;
    return (
      <Pressable
        onPress={() => onToggle(kind)}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [
          styles.tool,
          { borderRadius: radius.sm },
          active && { backgroundColor: withAlpha(colors.foreground, 0.1) },
          pressed && styles.pressed,
        ]}
      >
        <Icon size={18} color={active ? colors.foreground : colors.muted} />
      </Pressable>
    );
  };

  return (
    <View style={styles.wrap}>
      {rest.editable === false ? null : (
        <View
          style={styles.toolbar}
          accessibilityRole="toolbar"
          accessibilityLabel={strings.listInput.toolbar}
        >
          {tool('bullet', strings.listInput.bullet, BulletListIcon)}
          {tool('numbered', strings.listInput.numbered, NumberedListIcon)}
        </View>
      )}
      <Input
        {...rest}
        multiline
        value={value}
        selection={forced}
        onChangeText={text => {
          const listed = continueList(value, text, enterAt.current);
          enterAt.current = null;
          if (listed) {
            apply(listed);
          } else {
            onChangeText(text);
          }
        }}
        onKeyPress={e => {
          enterAt.current =
            e.nativeEvent.key === 'Enter' ? { ...selection.current } : null;
          onKeyPress?.(e);
        }}
        onSelectionChange={e => {
          selection.current = e.nativeEvent.selection;
          // Hand the cursor back to the user after a forced move.
          if (forced) {
            setForced(undefined);
          }
          setActiveKind(listKindAt(value, e.nativeEvent.selection));
          onSelectionChange?.(e);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  toolbar: { flexDirection: 'row', gap: 4 },
  tool: {
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
