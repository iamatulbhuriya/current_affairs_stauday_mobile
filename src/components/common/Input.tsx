import React, { useState, type ComponentRef, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Text } from './Text';
import { EyeIcon, EyeOffIcon } from '../../assets/icons/SvgIcons/EyeIcon';
import { strings } from '../../constants/strings';
import { MAX_FONT_SCALE, sizes, useTheme } from '../../theme';

export type InputHandle = ComponentRef<typeof TextInput>;

export type InputProps = Omit<TextInputProps, 'ref'> & {
  ref?: Ref<InputHandle>;
  /**
   * Shown under the field in the danger color.
   * Fields with `secureTextEntry` get a show/hide eye toggle automatically.
   */
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Input({
  ref,
  error,
  containerStyle,
  style,
  onFocus,
  onBlur,
  secureTextEntry,
  ...rest
}: InputProps) {
  const { colors, typography, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = !!secureTextEntry;

  const borderColor = focused ? colors.muted : colors.fieldBorder;

  return (
    <View style={containerStyle}>
      <View style={styles.field}>
        <TextInput
          ref={ref}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          placeholderTextColor={colors.muted}
          selectionColor={colors.foreground}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            typography.body,
            styles.input,
            {
              backgroundColor: colors.fieldBg,
              borderColor,
              borderRadius: radius.lg,
              color: colors.foreground,
            },
            isPassword && styles.inputWithToggle,
            style,
          ]}
          secureTextEntry={isPassword && !passwordVisible}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setPasswordVisible(prev => !prev)}
            style={styles.toggle}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible
                ? strings.common.hidePassword
                : strings.common.showPassword
            }
          >
            {passwordVisible ? (
              <EyeOffIcon color={colors.muted} />
            ) : (
              <EyeIcon color={colors.muted} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text
          style={[typography.small, styles.error, { color: colors.danger }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: sizes.controlMd,
    borderWidth: 1,
    paddingHorizontal: 16,
    // lineHeight + vertical padding misaligns text on iOS; height handles it.
    lineHeight: undefined,
  },
  field: { justifyContent: 'center' },
  inputWithToggle: { paddingRight: 48 },
  toggle: {
    position: 'absolute',
    right: 0,
    height: '100%',
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { marginTop: 6, marginLeft: 4 },
});
