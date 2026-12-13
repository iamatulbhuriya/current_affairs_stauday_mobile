import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from './Text';
import { SearchIcon } from '../../assets/icons/SvgIcons/SearchIcon';
import { CrossIcon } from '../../assets/icons/SvgIcons/CrossIcon';
import { fonts, MAX_FONT_SCALE, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { withAlpha } from '../../utils/color';

export type ChipOption = { id: string | number; name: string };

type SharedProps = {
  label?: string;
  description?: string;
  options: ChipOption[];
  /** Search box that filters chips by name. */
  searchable?: boolean;
  searchPlaceholder?: string;
};
type SingleProps = SharedProps & {
  mode?: 'single';
  value: string | number | '';
  /** `''` when the selected chip is tapped again. */
  onChange: (value: string) => void;
  max?: never;
};
type MultiProps = SharedProps & {
  mode: 'multi';
  value: (string | number)[];
  onChange: (value: (string | number)[]) => void;
  /** Taps are ignored once this many are selected. */
  max?: number;
};
export type ChipSelectProps = SingleProps | MultiProps;

const key = (id: string | number) => String(id);

/**
 * Pill chips for picking one or several options — same look and rules as
 * the web `ChipSelect` (filled = selected, optional search).
 */
export function ChipSelect(props: ChipSelectProps) {
  const { label, description, options, searchable, searchPlaceholder } = props;
  const { colors } = useTheme();
  const isMulti = props.mode === 'multi';
  const [query, setQuery] = useState('');

  const selected = new Set(
    isMulti
      ? props.value.map(key)
      : props.value === '' || props.value == null
      ? []
      : [key(props.value)],
  );

  const toggle = (id: string | number) => {
    const k = key(id);
    if (props.mode === 'multi') {
      if (selected.has(k)) {
        props.onChange(props.value.filter(v => key(v) !== k));
        return;
      }
      if (props.max != null && props.value.length >= props.max) {
        return;
      }
      props.onChange([...props.value, id]);
      return;
    }
    props.onChange(selected.has(k) ? '' : k);
  };

  // Selected chips always stay visible so they can be removed.
  const q = query.trim().toLowerCase();
  const visible = q
    ? options.filter(
        o => selected.has(key(o.id)) || o.name.toLowerCase().includes(q),
      )
    : options;
  const noMatches = !!q && !options.some(o => o.name.toLowerCase().includes(q));
  const atMax =
    props.mode === 'multi' &&
    props.max != null &&
    props.value.length >= props.max;

  const line = withAlpha(colors.foreground, 0.14);

  return (
    <View style={styles.wrap}>
      {label || description ? (
        <View style={styles.head}>
          {label ? (
            <Text style={[styles.label, { color: colors.foreground }]}>
              {label}
            </Text>
          ) : null}
          {description ? (
            <Text style={[styles.description, { color: colors.muted }]}>
              {description}
            </Text>
          ) : null}
        </View>
      ) : null}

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
                backgroundColor: colors.background,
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

      <View
        style={styles.chips}
        accessibilityRole={isMulti ? undefined : 'radiogroup'}
        accessibilityLabel={label}
      >
        {visible.map(option => {
          const active = selected.has(key(option.id));
          const blocked = !active && atMax;
          return (
            <Pressable
              key={key(option.id)}
              onPress={() => toggle(option.id)}
              accessibilityRole={isMulti ? 'checkbox' : 'radio'}
              accessibilityState={{
                checked: active,
                disabled: blocked,
              }}
              style={({ pressed }) => [
                styles.chip,
                active
                  ? { backgroundColor: colors.foreground }
                  : {
                      borderColor: line,
                      backgroundColor: withAlpha(colors.foreground, 0.04),
                    },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: active
                      ? colors.background
                      : withAlpha(colors.foreground, 0.78),
                  },
                ]}
              >
                {option.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {noMatches ? (
        <Text style={[styles.description, { color: colors.muted }]}>
          {strings.signup.noMatches(query.trim())}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  head: { gap: 4 },
  label: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  description: { fontFamily: fonts.body.regular, fontSize: 13, lineHeight: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38,
    // Breathing room when a long name wraps to 2+ lines (single-line chips
    // are still 38pt tall: 18 line + 16 padding < 38).
    paddingVertical: 8,
    paddingHorizontal: 14,
    maxWidth: '100%',
    // Half the single-line height: a pill on one line, a softly rounded
    // box (not a stretched capsule) when the text wraps.
    borderRadius: 19,
    borderWidth: 1,
    borderColor: 'transparent',
    justifyContent: 'center',
  },
  chipText: { fontFamily: fonts.body.semibold, fontSize: 14, lineHeight: 18 },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  searchWrap: { justifyContent: 'center' },
  searchIcon: { position: 'absolute', left: 12, zIndex: 1 },
  search: {
    minHeight: 40,
    paddingHorizontal: 36,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 12,
    fontFamily: fonts.body.regular,
    fontSize: 14,
  },
  searchClear: {
    position: 'absolute',
    right: 0,
    width: 36,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
