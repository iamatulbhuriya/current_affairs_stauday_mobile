import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';
import {
  ChipSelect,
  Input,
  type InputHandle,
  ScreenHeader,
  SelectField,
  Text,
  showToast,
} from '../../components/common';
import { FieldError, FieldLabel } from '../signup/SignupLayout';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import {
  EMAIL_REGEX,
  GENDER_OPTIONS,
  INDIAN_STATES,
  USERNAME_REGEX,
} from '../../constants/signup';
import { withAlpha } from '../../utils/color';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';

const t = strings.editProfile;
const e = strings.signup.errors;

/** Same fallback as the Profile screen avatar. */
const FALLBACK_AVATAR_COLOR = '#B02D5C';

type Field = 'fullName' | 'username' | 'email' | 'gender' | 'state';
type FieldErrors = Partial<Record<Field, string>>;

/** Server error code (`status`) → the field it belongs to. */
function fieldForError(code: string, message: string): Field | null {
  switch (code) {
    case 'DUPLICATE_USERNAME':
    case 'INVALID_USERNAME':
      return 'username';
    case 'DUPLICATE_EMAIL':
    case 'INVALID_EMAIL':
      return 'email';
    case 'INVALID_GENDER':
      return 'gender';
    case 'INVALID_STATE':
      return 'state';
    case 'INVALID_NAME':
    case 'REQUIRED_FIELD': {
      const msg = message.toLowerCase();
      return msg.includes('username')
        ? 'username'
        : msg.includes('email')
        ? 'email'
        : 'fullName';
    }
    default:
      return null;
  }
}

/**
 * Edit profile — the web `/settings/profile` page: avatar preview, full
 * name, @username, email, gender and state. Saves with `PUT api/profile`.
 */
export default function EditProfileScreen({
  navigation,
}: RootStackScreenProps<'EditProfile'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { userProfile, saveProfile } = useProfile();

  const initial = {
    fullName: userProfile?.full_name ?? '',
    username: userProfile?.username ?? '',
    email: userProfile?.email ?? '',
    gender: userProfile?.gender ?? '',
    state: userProfile?.state ?? '',
  };
  const [fullName, setFullName] = useState(initial.fullName);
  const [username, setUsername] = useState(initial.username);
  const [email, setEmail] = useState(initial.email);
  const [gender, setGender] = useState(initial.gender);
  const [stateCode, setStateCode] = useState(initial.state);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const usernameRef = useRef<InputHandle>(null);
  const emailRef = useRef<InputHandle>(null);

  const hasChanges =
    fullName.trim() !== initial.fullName.trim() ||
    username.trim().toLowerCase() !== initial.username.trim().toLowerCase() ||
    email.trim() !== initial.email.trim() ||
    gender !== initial.gender ||
    stateCode !== initial.state;

  // Ask before dropping unsaved edits (back button, swipe).
  usePreventRemove(hasChanges && !saved, ({ data }) => {
    Alert.alert(t.discardTitle, t.discardBody, [
      { text: t.keepEditing, style: 'cancel' },
      {
        text: t.discard,
        style: 'destructive',
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });

  useEffect(() => {
    if (saved) {
      navigation.goBack();
    }
  }, [saved, navigation]);

  const stateOptions = useMemo(
    () => INDIAN_STATES.map(s => ({ id: s.code, name: s.name })),
    [],
  );

  const clearError = (field: Field) => {
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = () => {
    const next: FieldErrors = {};
    const name = fullName.trim();
    const handle = username.trim().toLowerCase();
    const mail = email.trim();
    if (!name) {
      next.fullName = e.fullNameRequired;
    } else if (name.length < 2) {
      next.fullName = e.fullNameShort;
    }
    if (!handle) {
      next.username = e.usernameRequired;
    } else if (!USERNAME_REGEX.test(handle)) {
      next.username = e.usernameInvalid;
    }
    if (!mail) {
      next.email = e.emailRequired;
    } else if (!EMAIL_REGEX.test(mail)) {
      next.email = e.emailInvalid;
    }
    if (!gender) {
      next.gender = e.genderRequired;
    }
    if (!stateCode) {
      next.state = e.stateRequired;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSave = async () => {
    if (saving || !hasChanges || !validate()) {
      return;
    }
    setSaving(true);
    try {
      const body = await saveProfile({
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim(),
        gender,
        state: stateCode,
      });
      showToast(body?.message || t.saved);
      setSaved(true);
    } catch (err: any) {
      const message: string = err?.message || t.failed;
      const field = fieldForError(err?.code ?? '', message);
      if (field) {
        setErrors(prev => ({ ...prev, [field]: message }));
      } else {
        showToast(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const avatarLetter = (fullName.trim() || username.trim() || email.trim())
    .charAt(0)
    .toUpperCase();
  const line = withAlpha(colors.foreground, 0.12);
  const disabled = saving || !hasChanges;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t.title} bordered />

      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {t.subtitle}
        </Text>

        {/* Live preview of name + handle */}
        <View style={[styles.identity, { borderColor: line }]}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor:
                  userProfile?.profile_color || FALLBACK_AVATAR_COLOR,
              },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={styles.avatarText}>{avatarLetter || '?'}</Text>
          </View>
          <View style={styles.flex}>
            <Text
              numberOfLines={1}
              style={[styles.identityName, { color: colors.foreground }]}
            >
              {fullName.trim() || t.yourName}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.identityHandle, { color: colors.muted }]}
            >
              @{username.trim() || strings.signup.usernamePlaceholder}
            </Text>
          </View>
        </View>

        <View>
          <FieldLabel label={strings.signup.fullName} hint={t.fullNameHint} />
          <Input
            placeholder={t.fullNamePlaceholder}
            value={fullName}
            onChangeText={v => {
              setFullName(v);
              clearError('fullName');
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
          <FieldLabel label={strings.signup.username} hint={t.usernameHint} />
          <View>
            <Input
              ref={usernameRef}
              placeholder={strings.signup.usernamePlaceholder}
              value={username}
              onChangeText={v => {
                setUsername(v.replace(/\s/g, '').toLowerCase());
                clearError('username');
              }}
              error={errors.username}
              style={styles.usernameInput}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            {/* "@" sits inside the field, before the handle. */}
            <View style={styles.atWrap} pointerEvents="none">
              <Text style={[styles.at, { color: colors.muted }]}>@</Text>
            </View>
          </View>
        </View>

        <View>
          <FieldLabel label={strings.signup.email} />
          <Input
            ref={emailRef}
            placeholder={strings.signup.emailPlaceholder}
            value={email}
            onChangeText={v => {
              setEmail(v);
              clearError('email');
            }}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="done"
          />
        </View>

        <View>
          <ChipSelect
            label={strings.signup.gender}
            options={GENDER_OPTIONS}
            value={gender}
            onChange={v => {
              // Gender is required: ignore taps that would clear it.
              if (v) {
                setGender(v);
                clearError('gender');
              }
            }}
          />
          {errors.gender ? <FieldError message={errors.gender} /> : null}
        </View>

        <SelectField
          label={strings.signup.state}
          hint={t.stateHint}
          placeholder={t.selectState}
          searchable
          searchPlaceholder={t.searchStates}
          options={stateOptions}
          value={stateCode || null}
          onChange={v => {
            setStateCode(String(v));
            clearError('state');
          }}
          error={errors.state}
        />
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ opened: insets.bottom }}>
        <View
          style={[
            styles.actions,
            {
              paddingBottom: insets.bottom + 12,
              backgroundColor: colors.background,
              borderTopColor: line,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled, busy: saving }}
            disabled={disabled}
            onPress={onSave}
            style={({ pressed }) => [
              styles.submit,
              { backgroundColor: colors.foreground },
              disabled && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            {saving ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={[styles.submitText, { color: colors.background }]}>
                {t.save}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const AVATAR = 56;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 18 },
  subtitle: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderRadius: 16,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontFamily: fonts.heading.medium,
    fontSize: 26,
    includeFontPadding: false,
  },
  identityName: { fontFamily: fonts.body.bold, fontSize: 16, lineHeight: 22 },
  identityHandle: {
    fontFamily: fonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  usernameInput: { paddingLeft: 34 },
  // Same height as the input, so "@" stays centered on the text line.
  atWrap: {
    position: 'absolute',
    left: 16,
    top: 0,
    height: 48,
    justifyContent: 'center',
  },
  at: { fontFamily: fonts.body.semibold, fontSize: 16 },
  actions: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  submit: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
});
