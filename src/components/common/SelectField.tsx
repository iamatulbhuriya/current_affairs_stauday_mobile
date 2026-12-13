import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { ChevronRightIcon } from '../../assets/icons/SvgIcons/ChevronRightIcon';
import { CheckIcon } from '../../assets/icons/SvgIcons/CheckIcon';
import { CrossIcon } from '../../assets/icons/SvgIcons/CrossIcon';
import { SearchIcon } from '../../assets/icons/SvgIcons/SearchIcon';
import { fonts, MAX_FONT_SCALE, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { withAlpha } from '../../utils/color';

export type SelectOption = { id: string | number; name: string };

type SharedProps = {
  /** Shown above the field and as the modal title. */
  label: string;
  /** Muted line under the label. */
  hint?: string;
  placeholder: string;
  options: SelectOption[];
  /** Search box in the modal (default: on when there are > 8 options). */
  searchable?: boolean;
  searchPlaceholder?: string;
  error?: string;
  disabled?: boolean;
  /** Shown in the modal while `options` is empty (e.g. "Loading…"). */
  emptyText?: string;
};
type SingleProps = SharedProps & {
  multiple?: false;
  value: string | number | null;
  onChange: (value: string | number) => void;
  max?: never;
};
type MultiProps = SharedProps & {
  multiple: true;
  value: (string | number)[];
  onChange: (value: (string | number)[]) => void;
  /** Rows are blocked once this many are picked. */
  max?: number;
};
export type SelectFieldProps = SingleProps | MultiProps;

const key = (id: string | number) => String(id);

/**
 * Dropdown field: looks like an input and opens a modal list (with
 * search) to pick one option, or several when `multiple` is set.
 * Multi picks show as removable chips under the field.
 *
 *   <SelectField label="Category" placeholder="Select category"
 *     options={cats} value={id} onChange={setId} />
 */
export function SelectField(props: SelectFieldProps) {
  const {
    label,
    hint,
    placeholder,
    options,
    searchPlaceholder,
    error,
    disabled,
    emptyText,
  } = props;
  const { colors, radius, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchable = props.searchable ?? options.length > 8;

  const selectedKeys = useMemo(
    () =>
      new Set(
        props.multiple
          ? props.value.map(key)
          : props.value == null || props.value === ''
          ? []
          : [key(props.value)],
      ),
    [props.multiple, props.value],
  );
  const nameOf = (id: string | number) =>
    options.find(o => key(o.id) === key(id))?.name ?? String(id);

  const count = selectedKeys.size;
  const atMax = props.multiple && props.max != null && count >= props.max;

  const q = query.trim().toLowerCase();
  const visible = q
    ? options.filter(o => o.name.toLowerCase().includes(q))
    : options;

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const pick = (id: string | number) => {
    if (props.multiple) {
      const k = key(id);
      if (selectedKeys.has(k)) {
        props.onChange(props.value.filter(v => key(v) !== k));
      } else if (!atMax) {
        props.onChange([...props.value, id]);
      }
      return;
    }
    props.onChange(id);
    close();
  };

  // Field text: the picked name, or "N selected" for multi.
  const fieldText = props.multiple
    ? count
      ? strings.select.selectedCount(count)
      : ''
    : count
    ? nameOf(props.value as string | number)
    : '';

  const line = withAlpha(colors.foreground, 0.12);

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={[styles.label, { color: colors.foreground }]}>
          {label}
        </Text>
        {hint ? (
          <Text style={[styles.hint, { color: colors.muted }]}>{hint}</Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: fieldText || placeholder }}
        accessibilityState={{ disabled, expanded: open }}
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: colors.fieldBg,
            borderColor: error ? colors.danger : colors.fieldBorder,
            borderRadius: radius.lg,
          },
          disabled && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            typography.body,
            styles.fieldText,
            { color: fieldText ? colors.foreground : colors.muted },
          ]}
        >
          {fieldText || placeholder}
        </Text>
        <View style={styles.chevron}>
          <ChevronRightIcon size={18} color={colors.muted} />
        </View>
      </Pressable>

      {props.multiple && count ? (
        <View style={styles.chips}>
          {props.value.map(id => (
            <View
              key={key(id)}
              style={[styles.chip, { backgroundColor: colors.foreground }]}
            >
              <Text
                numberOfLines={1}
                style={[styles.chipText, { color: colors.background }]}
              >
                {nameOf(id)}
              </Text>
              <Pressable
                onPress={() => pick(id)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={strings.select.remove(nameOf(id))}
              >
                <CrossIcon size={12} color={colors.background} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {error ? (
        <Text
          style={[styles.hint, { color: colors.danger }]}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        // iOS: native card sheet with swipe-down to dismiss.
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
        onRequestClose={close}
      >
        <View
          style={[
            styles.modal,
            {
              backgroundColor: colors.background,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: line }]}>
            <Pressable
              onPress={close}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={strings.common.close}
              style={styles.headerSide}
            >
              <CrossIcon size={18} color={colors.foreground} />
            </Pressable>
            <View style={styles.headerTitle}>
              <Text
                numberOfLines={1}
                accessibilityRole="header"
                style={[styles.modalTitle, { color: colors.foreground }]}
              >
                {label}
              </Text>
              {props.multiple && props.max != null ? (
                <Text style={[styles.hint, { color: colors.muted }]}>
                  {strings.select.pickedOf(count, props.max)}
                </Text>
              ) : null}
            </View>
            <View style={[styles.headerSide, styles.headerRight]}>
              {props.multiple ? (
                <Pressable
                  onPress={close}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={[styles.done, { color: colors.foreground }]}>
                    {strings.select.done}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {searchable ? (
            <View style={styles.searchWrap}>
              <View style={styles.searchIcon} pointerEvents="none">
                <SearchIcon size={16} color={colors.muted} />
              </View>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder || strings.signup.search}
                placeholderTextColor={colors.muted}
                selectionColor={colors.foreground}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                accessibilityLabel={searchPlaceholder || strings.signup.search}
                style={[
                  styles.search,
                  {
                    borderColor: line,
                    backgroundColor: colors.fieldBg,
                    color: colors.foreground,
                  },
                ]}
              />
              {query ? (
                <Pressable
                  onPress={() => setQuery('')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={strings.signup.clearSearch}
                  style={styles.searchClear}
                >
                  <CrossIcon size={14} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <FlatList
            data={visible}
            keyExtractor={o => key(o.id)}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={RowSeparator}
            ListEmptyComponent={
              <Text style={[styles.empty, { color: colors.muted }]}>
                {q
                  ? strings.signup.noMatches(query.trim())
                  : emptyText ?? strings.select.empty}
              </Text>
            }
            renderItem={({ item }) => {
              const active = selectedKeys.has(key(item.id));
              const blocked = !active && atMax;
              return (
                <Pressable
                  onPress={() => pick(item.id)}
                  disabled={blocked}
                  accessibilityRole={props.multiple ? 'checkbox' : 'radio'}
                  accessibilityState={{
                    checked: active,
                    disabled: blocked,
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && {
                      backgroundColor: withAlpha(colors.foreground, 0.05),
                    },
                    blocked && styles.disabled,
                  ]}
                >
                  <Text
                    style={[
                      typography.body,
                      styles.rowText,
                      {
                        color: colors.foreground,
                        fontFamily: active
                          ? fonts.body.bold
                          : fonts.body.regular,
                      },
                    ]}
                  >
                    {item.name}
                  </Text>
                  {active ? (
                    <CheckIcon size={18} color={colors.foreground} />
                  ) : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

/** Hairline between modal rows. */
function RowSeparator() {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.separator,
        { backgroundColor: withAlpha(colors.foreground, 0.12) },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  head: { gap: 2 },
  label: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  hint: { fontFamily: fonts.body.regular, fontSize: 13, lineHeight: 18 },
  field: {
    minHeight: 48,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldText: { flex: 1 },
  // Chevron pointing down.
  chevron: { transform: [{ rotate: '90deg' }] },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    maxWidth: '100%',
    minHeight: 32,
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipText: { flexShrink: 1, fontFamily: fonts.body.semibold, fontSize: 13 },
  modal: { flex: 1 },
  modalHeader: {
    minHeight: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { width: 56, justifyContent: 'center' },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  modalTitle: { fontFamily: fonts.heading.bold, fontSize: 17, lineHeight: 23 },
  done: { fontFamily: fonts.body.bold, fontSize: 15 },
  searchWrap: { justifyContent: 'center', margin: 16, marginBottom: 8 },
  searchIcon: { position: 'absolute', left: 12, zIndex: 1 },
  search: {
    minHeight: 44,
    paddingHorizontal: 36,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 12,
    fontFamily: fonts.body.regular,
    fontSize: 15,
  },
  searchClear: {
    position: 'absolute',
    right: 0,
    width: 40,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { paddingBottom: 24 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  row: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowText: { flex: 1 },
  empty: {
    fontFamily: fonts.body.regular,
    fontSize: 14,
    textAlign: 'center',
    padding: 24,
  },
});
