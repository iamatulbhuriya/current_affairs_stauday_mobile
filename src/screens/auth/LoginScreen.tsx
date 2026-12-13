import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { Button, Input, type InputHandle, Text } from '../../components/common';
import { strings } from '../../constants/strings';
import type { RootStackScreenProps } from '../../navigators/types';
import { useLogin } from '../../store/slices/authSlice/AuthHooks';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';

interface LoginScreenProps {
  navigation: RootStackScreenProps<'Login'>['navigation'];
}

const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const { login } = useLogin();
  const { updateProfile } = useProfile();
  const [loading, setLoading] = useState(false);
  const { colors, typography } = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{
    identifier?: string;
    password?: string;
    /** Error returned by the login API (e.g. invalid credentials). */
    form?: string;
  }>({});
  const passwordRef = useRef<InputHandle>(null);

  const validate = () => {
    const nextErrors: typeof errors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = strings.login.identifierRequired;
    }
    if (!password) {
      nextErrors.password = strings.login.passwordRequired;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleIdentifierChange = (text: string) => {
    setIdentifier(text);
    if (errors.identifier || errors.form) {
      setErrors(prev => ({ ...prev, identifier: undefined, form: undefined }));
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (errors.password || errors.form) {
      setErrors(prev => ({ ...prev, password: undefined, form: undefined }));
    }
  };

  const handleLogin = async () => {
    if (!validate()) {
      return;
    }
    try {
      setLoading(true);
      const trimmedIdentifier = identifier.trim();
      const response = await login({
        identifier: trimmedIdentifier,
        password,
        email: trimmedIdentifier,
      });
      console.log('response login', response);
      setLoading(false);
      if (response?.access_token) {
        await updateProfile({
          userProfile: response?.user ?? {},
          access_token: response?.access_token,
          refresh_token: response?.refresh_token ?? '',
        });
        navigation.replace('MainTabs', { screen: 'Home' });
      } else {
        setErrors({ form: response?.message ?? strings.login.genericError });
      }
    } catch (error: any) {
      // unwrap() throws the { message, status } from normalizeErrorResponse.
      setErrors({ form: error?.message ?? strings.login.genericError });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    // Pre-fill the email when that's what they typed to log in.
    const typed = identifier.trim();
    navigation.navigate('ResetPassword', {
      email: typed.includes('@') ? typed : undefined,
    });
  };

  const handleCreateAccount = () => {
    navigation.navigate('Signup', { screen: 'SignupAccount' });
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.container}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[typography.h2, { color: colors.foreground }]}>
          {strings.login.title}
        </Text>

        <View style={styles.form}>
          <Input
            placeholder={strings.login.identifierPlaceholder}
            value={identifier}
            onChangeText={handleIdentifierChange}
            error={errors.identifier}
            containerStyle={styles.inputSpacing}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <Input
            ref={passwordRef}
            placeholder={strings.login.passwordPlaceholder}
            value={password}
            onChangeText={handlePasswordChange}
            error={errors.password}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={handleLogin}
          />

          <Button
            title={strings.login.forgotPassword}
            variant="link"
            onPress={handleForgotPassword}
            style={styles.forgot}
            textStyle={typography.small}
          />

          {errors.form ? (
            <Text
              style={[
                typography.small,
                styles.formError,
                { color: colors.danger },
              ]}
            >
              {errors.form}
            </Text>
          ) : null}

          <Button
            title={strings.login.submit}
            onPress={handleLogin}
            loading={loading}
          />

          <View style={styles.divider}>
            <View
              style={[styles.dividerLine, { backgroundColor: colors.muted }]}
            />
            <Text style={[typography.body, { color: colors.muted }]}>
              {strings.login.or}
            </Text>
            <View
              style={[styles.dividerLine, { backgroundColor: colors.muted }]}
            />
          </View>

          <Button
            title={strings.login.createAccount}
            variant="link"
            onPress={handleCreateAccount}
          />
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  form: { marginTop: 32, gap: 8 },
  inputSpacing: { marginBottom: 8 },
  formError: { textAlign: 'center', marginBottom: 4 },
  forgot: { alignSelf: 'flex-end', marginBottom: 8 },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginVertical: 16,
  },
  dividerLine: { width: 48, height: 1, opacity: 0.25 },
});
