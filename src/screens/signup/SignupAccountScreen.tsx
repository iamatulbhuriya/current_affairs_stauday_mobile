import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Input, type InputHandle, Text } from '../../components/common';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { URLS } from '../../constants/urls';
import type { SignupStackScreenProps } from '../../navigators/types';
import { useSignup } from '../../store/slices/signupSlice/signupHooks';
import {
  readSignupPasswords,
  writeSignupPasswords,
} from '../../store/slices/signupSlice/signupPasswordStore';
import { FieldLabel, SignupLayout } from './SignupLayout';

/** Step 1 — Account: name, username, email, password (+ server check). */
export default function SignupAccountScreen({
  navigation,
}: SignupStackScreenProps<'SignupAccount'>) {
  const { colors } = useTheme();
  const signup = useSignup();
  const { errors, clearError, loadOptions, optionsLoaded } = signup;
  const [formError, setFormError] = useState('');

  // Passwords stay out of Redux (see signupPasswordStore).
  const [password, setPassword] = useState(
    () => readSignupPasswords().password,
  );
  const [confirmPassword, setConfirmPassword] = useState(
    () => readSignupPasswords().confirmPassword,
  );

  const usernameRef = useRef<InputHandle>(null);
  const emailRef = useRef<InputHandle>(null);
  const passwordRef = useRef<InputHandle>(null);
  const confirmRef = useRef<InputHandle>(null);

  // Fetch the pickers' options early so later steps open ready.
  useEffect(() => {
    if (!optionsLoaded) {
      loadOptions();
    }
  }, [optionsLoaded, loadOptions]);

  const onNext = async () => {
    setFormError('');
    if (!signup.validateStep(0)) {
      return;
    }
    const result = await signup.checkAccount();
    if (result === true) {
      navigation.navigate('SignupAbout');
    } else if (result) {
      setFormError(result);
    }
  };

  const footer = (
    <View style={styles.footer}>
      <Text style={[styles.footerText, { color: colors.muted }]}>
        {strings.signup.haveAccount}{' '}
        <Text
          style={[styles.link, { color: colors.foreground }]}
          onPress={() => navigation.navigate('Login')}
          accessibilityRole="link"
        >
          {strings.signup.logIn}
        </Text>
      </Text>
      <Text style={[styles.agree, { color: colors.muted }]}>
        {strings.signup.agreePrefix}
        <Text
          style={[styles.link, { color: colors.foreground }]}
          onPress={() =>
            navigation.navigate('WebView', {
              url: URLS.privacyPolicy,
              title: strings.webView.privacyPolicy,
            })
          }
          accessibilityRole="link"
        >
          {strings.signup.privacyPolicy}
        </Text>
        .
      </Text>
    </View>
  );

  return (
    <SignupLayout
      step={0}
      onNext={onNext}
      busy={signup.checking}
      formError={formError}
      footer={footer}
    >
      <View>
        <FieldLabel
          label={strings.signup.fullName}
          hint={strings.signup.fullNameHint}
        />
        <Input
          placeholder={strings.signup.fullNamePlaceholder}
          value={signup.fullName}
          onChangeText={v => {
            signup.patchDraft({ fullName: v });
            if (errors.fullName) {
              clearError('fullName');
            }
          }}
          error={errors.fullName}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => usernameRef.current?.focus()}
        />
      </View>

      <View>
        <FieldLabel
          label={strings.signup.username}
          hint={strings.signup.usernameHint}
        />
        <Input
          ref={usernameRef}
          placeholder={strings.signup.usernamePlaceholder}
          value={signup.username}
          onChangeText={v => {
            // Same as web: no spaces, lowercase.
            signup.patchDraft({ username: v.replace(/\s/g, '').toLowerCase() });
            if (errors.username) {
              clearError('username');
            }
          }}
          error={errors.username}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="username-new"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
      </View>

      <View>
        <FieldLabel
          label={strings.signup.email}
          hint={strings.signup.emailHint}
        />
        <Input
          ref={emailRef}
          placeholder={strings.signup.emailPlaceholder}
          value={signup.email}
          onChangeText={v => {
            signup.patchDraft({ email: v });
            if (errors.email) {
              clearError('email');
            }
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
      </View>

      <View>
        <FieldLabel
          label={strings.signup.password}
          hint={strings.signup.passwordHint}
        />
        <Input
          ref={passwordRef}
          placeholder={strings.signup.passwordPlaceholder}
          value={password}
          onChangeText={v => {
            setPassword(v);
            writeSignupPasswords({ password: v });
            if (errors.password) {
              clearError('password');
            }
            if (errors.confirmPassword && v === confirmPassword) {
              clearError('confirmPassword');
            }
          }}
          error={errors.password}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
      </View>

      <View>
        <FieldLabel
          label={strings.signup.confirmPassword}
          hint={strings.signup.confirmPasswordHint}
        />
        <Input
          ref={confirmRef}
          placeholder={strings.signup.confirmPasswordPlaceholder}
          value={confirmPassword}
          onChangeText={v => {
            setConfirmPassword(v);
            writeSignupPasswords({ confirmPassword: v });
            if (errors.confirmPassword) {
              clearError('confirmPassword');
            }
          }}
          error={errors.confirmPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={onNext}
        />
      </View>
    </SignupLayout>
  );
}

const styles = StyleSheet.create({
  footer: { marginTop: 24, gap: 10, alignItems: 'center' },
  footerText: {
    fontFamily: fonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  agree: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  link: { fontFamily: fonts.body.bold, textDecorationLine: 'underline' },
});
