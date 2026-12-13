import React, { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from './Text';
import { fonts, useTheme } from '../../theme';
import { withAlpha } from '../../utils/color';

export type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  length?: number;
  error?: string;
  autoFocus?: boolean;
  accessibilityLabel?: string;
};

/**
 * One-time-code field drawn as separate digit boxes. A single hidden
 * TextInput does the typing, so paste and SMS/email code autofill
 * (`oneTimeCode`) work, and backspace moves naturally.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  error,
  autoFocus,
  accessibilityLabel,
}: OtpInputProps) {
  const { colors } = useTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <View>
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={styles.boxes}
        accessible={false}
      >
        {Array.from({ length }, (_, i) => {
          const digit = value[i] ?? '';
          const active = focused && i === activeIndex;
          return (
            <View
              key={i}
              style={[
                styles.box,
                {
                  backgroundColor: colors.fieldBg,
                  borderColor: error
                    ? colors.danger
                    : active
                    ? colors.foreground
                    : colors.fieldBorder,
                },
                active && styles.boxActive,
              ]}
            >
              <Text style={[styles.digit, { color: colors.foreground }]}>
                {digit}
              </Text>
            </View>
          );
        })}
      </Pressable>
      {/* Invisible input over the boxes: receives typing, paste, autofill. */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={text =>
          onChange(text.replace(/\D/g, '').slice(0, length))
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus={autoFocus}
        caretHidden
        accessibilityLabel={accessibilityLabel}
        style={styles.hiddenInput}
        selectionColor={withAlpha(colors.foreground, 0)}
      />
      {error ? (
        <Text
          style={[styles.error, { color: colors.danger }]}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', gap: 8 },
  box: {
    flex: 1,
    maxWidth: 52,
    height: 56,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderWidth: 2 },
  digit: { fontFamily: fonts.heading.bold, fontSize: 22 },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.015,
    color: 'transparent',
  },
  error: {
    marginTop: 6,
    marginLeft: 4,
    fontFamily: fonts.body.regular,
    fontSize: 13,
  },
});
