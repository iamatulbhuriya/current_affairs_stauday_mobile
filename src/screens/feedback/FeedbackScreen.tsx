import React, { useEffect, useState } from 'react';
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
  Input,
  ScreenHeader,
  SelectField,
  Text,
  showToast,
} from '../../components/common';
import { StarIcon } from '../../assets/icons/SvgIcons/StarIcon';
import { FieldLabel } from '../signup/SignupLayout';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { EMAIL_REGEX } from '../../constants/signup';
import { URLS } from '../../constants/urls';
import { withAlpha } from '../../utils/color';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import { useSendFeedback } from '../../store/slices/feedbackSlice/feedbackHooks';
import type { FeedbackType } from '../../store/slices/feedbackSlice/feedbackApi';

const t = strings.feedback;
const MIN_MESSAGE = 10;
/** Rating star color (web: amber). */
const STAR_COLOR = '#F5B301';

const TYPE_OPTIONS = (Object.keys(t.types) as FeedbackType[]).map(id => ({
  id,
  name: t.types[id],
}));

/**
 * Send feedback — the web `/feedback` form: account email (read-only),
 * optional name, type, 1–5 star rating and a message (10+ characters).
 * Posts to `POST api/feedback`.
 */
export default function FeedbackScreen({
  navigation,
}: RootStackScreenProps<'Feedback'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { userProfile } = useProfile();
  const { send, sending } = useSendFeedback();

  const accountEmail = userProfile?.email?.trim() ?? '';
  const [email, setEmail] = useState(accountEmail);
  const [name, setName] = useState(userProfile?.full_name?.trim() ?? '');
  const [type, setType] = useState<FeedbackType>('feature_request');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const resolvedEmail = (accountEmail || email).trim();
  const messageLength = message.trim().length;
  const canSubmit =
    EMAIL_REGEX.test(resolvedEmail) && messageLength >= MIN_MESSAGE && !sending;

  // Don't lose a half-written message by accident.
  usePreventRemove(messageLength > 0 && !sent, ({ data }) => {
    Alert.alert(
      strings.createPost.discardTitle,
      strings.createPost.discardBody,
      [
        { text: strings.createPost.keepEditing, style: 'cancel' },
        {
          text: strings.createPost.discard,
          style: 'destructive',
          onPress: () => navigation.dispatch(data.action),
        },
      ],
    );
  });

  useEffect(() => {
    if (sent) {
      navigation.goBack();
    }
  }, [sent, navigation]);

  const onSubmit = async () => {
    if (!canSubmit) {
      return;
    }
    try {
      await send({
        email: resolvedEmail,
        feedback: message.trim(),
        feedback_type: type,
        user_id: userProfile?.id,
        user_name: name.trim() || undefined,
        rating,
      });
      showToast(t.sent);
      setSent(true);
    } catch (err: any) {
      showToast(err?.message || t.failed);
    }
  };

  const line = withAlpha(colors.foreground, 0.12);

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
        <View style={styles.intro}>
          <Text
            accessibilityRole="header"
            style={[styles.heading, { color: colors.foreground }]}
          >
            {t.heading}
          </Text>
          <Text style={[styles.body, { color: colors.muted }]}>
            {t.subtitle}
          </Text>
        </View>

        <View>
          <FieldLabel label={t.email} />
          <Input
            value={accountEmail || email}
            onChangeText={setEmail}
            // Signed-in users always send from their account email.
            editable={!accountEmail}
            style={accountEmail ? styles.readOnly : undefined}
            placeholder={strings.signup.emailPlaceholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
          />
        </View>

        <View>
          <FieldLabel label={t.name} />
          <Input
            value={name}
            onChangeText={setName}
            placeholder={t.namePlaceholder}
            autoComplete="name"
            autoCapitalize="words"
          />
        </View>

        <SelectField
          label={t.type}
          placeholder={t.selectType}
          options={TYPE_OPTIONS}
          value={type}
          onChange={v => setType(v as FeedbackType)}
        />

        <View>
          <FieldLabel label={t.rating} />
          <View style={styles.stars} accessibilityRole="radiogroup">
            {[1, 2, 3, 4, 5].map(value => (
              <Pressable
                key={value}
                onPress={() => setRating(value)}
                hitSlop={4}
                accessibilityRole="radio"
                accessibilityState={{ checked: rating === value }}
                accessibilityLabel={t.star(value, t.ratingLabels[value])}
                style={({ pressed }) => [
                  styles.star,
                  pressed && styles.pressed,
                ]}
              >
                <StarIcon
                  size={32}
                  color={value <= rating ? STAR_COLOR : colors.muted}
                  filled={value <= rating}
                />
              </Pressable>
            ))}
            <Text style={[styles.ratingLabel, { color: colors.muted }]}>
              {t.ratingLabels[rating]}
            </Text>
          </View>
        </View>

        <View>
          <FieldLabel label={t.message} />
          <Input
            value={message}
            onChangeText={setMessage}
            placeholder={t.messagePlaceholder}
            multiline
            textAlignVertical="top"
            style={styles.message}
            accessibilityLabel={t.message}
          />
          <Text
            style={[
              styles.count,
              {
                color:
                  messageLength > 0 && messageLength < MIN_MESSAGE
                    ? colors.danger
                    : colors.muted,
              },
            ]}
          >
            {t.messageCount(messageLength, MIN_MESSAGE)}
          </Text>
        </View>

        <Text style={[styles.note, { color: colors.muted }]}>
          {t.note}{' '}
          <Text
            accessibilityRole="link"
            onPress={() =>
              navigation.navigate('WebView', {
                url: URLS.privacyPolicy,
                title: strings.contact.privacyPolicy,
              })
            }
            style={[styles.link, { color: colors.foreground }]}
          >
            {t.privacyLink}
          </Text>
        </Text>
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
            accessibilityState={{ disabled: !canSubmit, busy: sending }}
            disabled={!canSubmit}
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.submit,
              { backgroundColor: colors.foreground },
              !canSubmit && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            {sending ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={[styles.submitText, { color: colors.background }]}>
                {t.submit}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 18 },
  intro: { gap: 6 },
  heading: {
    fontFamily: fonts.heading.bold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  body: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  readOnly: { opacity: 0.6 },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  star: { padding: 2 },
  ratingLabel: {
    marginLeft: 8,
    fontFamily: fonts.body.semibold,
    fontSize: 14,
  },
  message: { minHeight: 140, paddingTop: 12 },
  count: {
    marginTop: 6,
    marginLeft: 4,
    fontFamily: fonts.body.regular,
    fontSize: 12,
  },
  note: { fontFamily: fonts.body.regular, fontSize: 12, lineHeight: 18 },
  link: { fontFamily: fonts.body.semibold, textDecorationLine: 'underline' },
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
  pressed: { opacity: 0.85 },
});
