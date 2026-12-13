import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../components/common';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { withAlpha } from '../../utils/color';
import type { SignupStep } from '../../store/slices/signupSlice/signupHooks';

type Props = {
  step: SignupStep;
  children: React.ReactNode;
  /** Primary button: "Next", or "Create account" on the last step. */
  onNext: () => void;
  /** Shows a spinner in the primary button and blocks both buttons. */
  busy?: boolean;
  /** General (non-field) error shown above the buttons. */
  formError?: string;
  /** Extra content under the form (e.g. "Already have an account?"). */
  footer?: React.ReactNode;
  /** The "Back" button next to Next (shown from step 2). */
  onBack?: () => void;
};

/**
 * Content of one signup step: step title + description → fields → pinned
 * Back / Next bar (rides above the keyboard). The header and the progress
 * bar are drawn once by `SignupStack`, above every step.
 */
export function SignupLayout({
  step,
  children,
  onNext,
  busy = false,
  formError,
  footer,
  onBack,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const steps = strings.signup.steps;
  const info = steps[step];
  const isLast = step === steps.length - 1;
  const lineColor = withAlpha(colors.foreground, 0.12);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stepIntro}>
          <Text
            style={[styles.stepTitle, { color: colors.foreground }]}
            accessibilityRole="header"
          >
            {info.title}
          </Text>
          <Text style={[styles.stepText, { color: colors.muted }]}>
            {info.description}
          </Text>
        </View>

        <View style={styles.panel}>{children}</View>

        {footer}
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ opened: insets.bottom }}>
        <View
          style={[
            styles.actions,
            {
              paddingBottom: insets.bottom + 12,
              backgroundColor: colors.background,
              borderTopColor: lineColor,
            },
          ]}
        >
          {formError ? (
            <Text
              style={[styles.formError, { color: colors.danger }]}
              accessibilityRole="alert"
            >
              {formError}
            </Text>
          ) : null}
          <View style={styles.buttons}>
            {step > 0 ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={onBack}
                style={({ pressed }) => [
                  styles.backBtn,
                  { borderColor: lineColor },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.btnText, { color: colors.foreground }]}>
                  {strings.signup.back}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: busy, busy }}
              disabled={busy}
              onPress={onNext}
              style={({ pressed }) => [
                styles.nextBtn,
                {
                  backgroundColor: colors.foreground,
                  shadowColor: colors.foreground,
                },
                busy && styles.busy,
                pressed && styles.pressed,
              ]}
            >
              {busy ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <Text style={[styles.btnText, { color: colors.background }]}>
                  {isLast ? strings.signup.createAccount : strings.signup.next}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

/** Label + hint above a field (web: fieldLabel / fieldHint). */
export function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.fieldHead}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
        {label}
      </Text>
      {hint ? (
        <Text style={[styles.fieldHint, { color: colors.muted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** Bordered box around a chip picker (web: prefBlock). */
export function PrefBlock({
  children,
  error,
}: {
  children: React.ReactNode;
  error?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.prefBlock,
        {
          borderColor: error
            ? colors.danger
            : withAlpha(colors.foreground, 0.12),
          backgroundColor: withAlpha(colors.foreground, 0.05),
        },
      ]}
    >
      {children}
      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

export function FieldError({ message }: { message: string }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[styles.fieldError, { color: colors.danger }]}
      accessibilityRole="alert"
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  stepIntro: { gap: 6, marginBottom: 16 },
  stepTitle: {
    fontFamily: fonts.heading.bold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.3,
  },
  stepText: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  panel: { gap: 16 },
  fieldHead: { gap: 2, marginBottom: 8 },
  fieldLabel: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  fieldHint: { fontFamily: fonts.body.regular, fontSize: 13, lineHeight: 18 },
  prefBlock: { gap: 10, padding: 14, borderWidth: 1, borderRadius: 16 },
  fieldError: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  formError: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  buttons: { flexDirection: 'row', gap: 10 },
  backBtn: {
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  btnText: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  busy: { opacity: 0.55 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
});
