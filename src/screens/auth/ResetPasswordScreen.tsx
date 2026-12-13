import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Input,
  type InputHandle,
  OtpInput,
  ScreenHeader,
  Text,
  showToast,
} from '../../components/common';
import { FieldLabel } from '../signup/SignupLayout';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { EMAIL_REGEX, PASSWORD_MIN } from '../../constants/signup';
import { withAlpha } from '../../utils/color';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import {
  useLogout,
  usePasswordReset,
} from '../../store/slices/authSlice/AuthHooks';

const t = strings.resetPassword;
const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

type Step = 'email' | 'code';
type Errors = Partial<
  Record<'email' | 'otp' | 'password' | 'confirm' | 'form', string>
>;

/** "atul@gmail.com" → "at••@gmail.com" for the "we sent a code to" line. */
function maskEmail(email: string) {
  const [name, domain] = email.split('@');
  if (!domain) {
    return email;
  }
  const shown = name.slice(0, Math.min(2, name.length));
  return `${shown}${'•'.repeat(
    Math.max(name.length - shown.length, 1),
  )}@${domain}`;
}

/**
 * Change / forgot password with an emailed code — the web
 * ForgotPasswordModal flow:
 *   1. Email → `POST api/forgot-password` sends a 6-digit code.
 *   2. Code + new password → `POST api/change-password`.
 * Signed in (from Settings) the email is the account email. A reset signs
 * out every session on the server, so the user logs in again afterwards.
 */
export default function ResetPasswordScreen({
  navigation,
  route,
}: RootStackScreenProps<'ResetPassword'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { userProfile, access_token } = useProfile();
  const { logout } = useLogout();
  const { sendCode, reset, sending, resetting } = usePasswordReset();

  const signedIn = !!access_token && !!userProfile?.email;
  const accountEmail = signedIn ? userProfile!.email : '';

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(accountEmail || route.params?.email || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [cooldown, setCooldown] = useState(0);
  const confirmRef = useRef<InputHandle>(null);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = setInterval(() => setCooldown(c => Math.max(c - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const clear = (...keys: (keyof Errors)[]) => {
    if (keys.some(k => errors[k])) {
      setErrors(prev => {
        const next = { ...prev };
        keys.forEach(k => delete next[k]);
        return next;
      });
    }
  };

  const trimmedEmail = email.trim();

  const onSendCode = async (resend = false) => {
    if (sending || (resend && cooldown > 0)) {
      return;
    }
    if (!trimmedEmail) {
      setErrors({ email: t.emailRequired });
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrors({ email: t.emailInvalid });
      return;
    }
    setErrors({});
    try {
      await sendCode(trimmedEmail);
      setStep('code');
      setCooldown(RESEND_SECONDS);
      if (resend) {
        setOtp('');
        showToast(t.codeResent);
      }
    } catch (err: any) {
      const message = err?.message || t.sendFailed;
      // "No account found" belongs to the email field.
      setErrors(
        err?.code === 'NOT_FOUND' || err?.code === 'INVALID_EMAIL'
          ? { email: message }
          : { form: message },
      );
    }
  };

  const onReset = async () => {
    if (resetting) {
      return;
    }
    const next: Errors = {};
    if (!otp) {
      next.otp = t.otpRequired;
    } else if (otp.length !== OTP_LENGTH) {
      next.otp = t.otpLength;
    }
    if (!password) {
      next.password = t.passwordRequired;
    } else if (password.length < PASSWORD_MIN) {
      next.password = t.passwordShort(PASSWORD_MIN);
    }
    if (!confirm) {
      next.confirm = t.confirmRequired;
    } else if (confirm !== password) {
      next.confirm = t.mismatch;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }

    try {
      await reset({ email: trimmedEmail, otp, password });
      if (signedIn) {
        // The server signed out every session: clear this one and log in.
        await logout({ callApi: false });
        showToast(t.successLogin);
      } else {
        showToast(t.success);
      }
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (err: any) {
      const message = err?.message || t.resetFailed;
      if (err?.code === 'OTP_LOCKED' || err?.code === 'OTP_EXPIRED') {
        // The code is gone: clear it so they request a new one.
        setOtp('');
        setCooldown(0);
        setErrors({ otp: message });
      } else if (err?.code === 'INVALID_OTP') {
        setErrors({ otp: message });
      } else if (err?.code === 'INVALID_PASSWORD') {
        setErrors({ password: message });
      } else {
        setErrors({ form: message });
      }
    }
  };

  const backToEmail = () => {
    setStep('email');
    setOtp('');
    setPassword('');
    setConfirm('');
    setErrors({});
  };

  const busy = step === 'email' ? sending : resetting;
  const line = withAlpha(colors.foreground, 0.12);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={signedIn ? t.titleChange : t.titleForgot}
        // On the code step, back returns to the email step first.
        onBack={step === 'code' ? backToEmail : undefined}
        bordered
      />

      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Email · 2. Code */}
        <View style={styles.steps}>
          {(['email', 'code'] as Step[]).map((s, i) => {
            const active = step === s;
            return (
              <View
                key={s}
                style={[
                  styles.stepChip,
                  active
                    ? { backgroundColor: colors.foreground }
                    : [styles.stepChipIdle, { borderColor: line }],
                ]}
              >
                <Text
                  style={[
                    styles.stepText,
                    { color: active ? colors.background : colors.muted },
                  ]}
                >
                  {`${i + 1}. ${s === 'email' ? t.stepEmail : t.stepCode}`}
                </Text>
              </View>
            );
          })}
        </View>

        {step === 'email' ? (
          <>
            <Text style={[styles.hint, { color: colors.muted }]}>
              {signedIn ? t.emailHintSignedIn : t.emailHint}
            </Text>
            <View>
              <FieldLabel label={t.email} />
              <Input
                value={email}
                onChangeText={v => {
                  setEmail(v);
                  clear('email', 'form');
                }}
                // Signed in: the code always goes to the account email.
                editable={!signedIn}
                style={signedIn ? styles.readOnly : undefined}
                placeholder={strings.signup.emailPlaceholder}
                error={errors.email}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                autoFocus={!signedIn && !email}
                returnKeyType="send"
                onSubmitEditing={() => onSendCode()}
              />
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.hint, { color: colors.muted }]}>
              {t.codeHint}{' '}
              <Text style={[styles.hintStrong, { color: colors.foreground }]}>
                {maskEmail(trimmedEmail)}
              </Text>
              {t.codeHintEnd}
            </Text>

            <View>
              <FieldLabel label={t.otp} />
              <OtpInput
                value={otp}
                onChange={v => {
                  setOtp(v);
                  clear('otp', 'form');
                }}
                length={OTP_LENGTH}
                error={errors.otp}
                autoFocus
                accessibilityLabel={t.otp}
              />
              <View style={styles.resendRow}>
                {cooldown > 0 ? (
                  <Text style={[styles.hint, { color: colors.muted }]}>
                    {t.resendIn(cooldown)}
                  </Text>
                ) : (
                  <Pressable
                    onPress={() => onSendCode(true)}
                    disabled={sending}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.link, { color: colors.foreground }]}>
                      {sending ? t.sending : t.resend}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View>
              <FieldLabel label={t.newPassword} />
              <Input
                value={password}
                onChangeText={v => {
                  setPassword(v);
                  clear('password', 'form');
                }}
                placeholder={t.newPasswordPlaceholder(PASSWORD_MIN)}
                secureTextEntry
                error={errors.password}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmRef.current?.focus()}
              />
            </View>

            <View>
              <FieldLabel label={t.confirmPassword} />
              <Input
                ref={confirmRef}
                value={confirm}
                onChangeText={v => {
                  setConfirm(v);
                  clear('confirm', 'form');
                }}
                placeholder={t.confirmPassword}
                secureTextEntry
                error={errors.confirm}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={onReset}
              />
            </View>

            {signedIn ? (
              <Text style={[styles.hint, { color: colors.muted }]}>
                {t.signOutNote}
              </Text>
            ) : null}
          </>
        )}

        {errors.form ? (
          <Text
            style={[styles.formError, { color: colors.danger }]}
            accessibilityRole="alert"
          >
            {errors.form}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={step === 'email' ? () => onSendCode() : onReset}
          style={({ pressed }) => [
            styles.submit,
            { backgroundColor: colors.foreground },
            busy && styles.busy,
            pressed && styles.pressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={[styles.submitText, { color: colors.background }]}>
              {step === 'email' ? t.sendCode : t.reset}
            </Text>
          )}
        </Pressable>

        {step === 'code' && !signedIn ? (
          <Pressable
            onPress={backToEmail}
            hitSlop={8}
            accessibilityRole="button"
            style={styles.secondary}
          >
            <Text style={[styles.link, { color: colors.muted }]}>
              {t.differentEmail}
            </Text>
          </Pressable>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 18 },
  steps: { flexDirection: 'row', gap: 8 },
  stepChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stepChipIdle: { borderWidth: 1 },
  stepText: { fontFamily: fonts.body.semibold, fontSize: 13 },
  hint: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  hintStrong: { fontFamily: fonts.body.bold },
  readOnly: { opacity: 0.6 },
  resendRow: { marginTop: 12, alignItems: 'flex-start' },
  link: { fontFamily: fonts.body.semibold, fontSize: 14 },
  formError: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  submit: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  busy: { opacity: 0.55 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  secondary: { alignSelf: 'center', paddingVertical: 4 },
});
