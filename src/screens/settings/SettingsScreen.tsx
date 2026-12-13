import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  OptionsSheet,
  ScreenHeader,
  Text,
  showToast,
} from '../../components/common';
import { ChevronRightIcon } from '../../assets/icons/SvgIcons/ChevronRightIcon';
import { CheckIcon } from '../../assets/icons/SvgIcons/CheckIcon';
import { fonts, radius, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { URLS } from '../../constants/urls';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import { useLogout } from '../../store/slices/authSlice/AuthHooks';

/** Danger red, same as the web's text-red-600 / dark:text-red-400. */
const DANGER_LIGHT = '#DC2626';
const DANGER_DARK = '#F87171';

type Lang = 'en' | 'hi';
const LANG_NAME: Record<Lang, string> = {
  en: strings.settings.english,
  hi: strings.settings.hindi,
};

type Props = RootStackScreenProps<'Settings'>;

/**
 * Settings, matching the web `/settings` page: one card of rows
 * (language, links, logout, delete account) separated by dividers.
 */
export default function SettingsScreen({ navigation }: Props) {
  const { colors, isDark, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { userProfile, setPreferredLanguage, deleteAccount } = useProfile();
  const { logout, logoutLoading } = useLogout();
  const danger = isDark ? DANGER_DARK : DANGER_LIGHT;

  const language: Lang = userProfile?.preferred_language === 'hi' ? 'hi' : 'en';
  const [langOpen, setLangOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const chooseLanguage = (lang: Lang) => {
    setPreferredLanguage(lang);
    showToast(strings.settings.languageSet(LANG_NAME[lang]));
  };

  const goToLogin = () =>
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });

  const doLogout = async (message: string, callApi = true) => {
    await logout({ callApi });
    showToast(message);
    goToLogin();
  };

  const confirmLogout = () =>
    Alert.alert(
      strings.settings.logoutConfirmTitle,
      strings.settings.logoutConfirmBody,
      [
        { text: strings.settings.cancel, style: 'cancel' },
        {
          text: strings.settings.logoutConfirm,
          onPress: () => doLogout(strings.settings.loggedOut),
        },
      ],
    );

  const confirmDelete = () =>
    Alert.alert(
      strings.settings.deleteTitle,
      strings.settings.deleteConfirmBody,
      [
        { text: strings.settings.cancel, style: 'cancel' },
        {
          text: strings.settings.deleteButton,
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteAccount();
              // Account is gone; just clear the session.
              await doLogout(strings.settings.deleted, false);
            } catch (e: any) {
              showToast(e?.message || strings.settings.deleteFailed);
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );

  const openWeb = (url: string, title: string) =>
    navigation.navigate('WebView', { url, title });

  const divider = (
    <View style={[styles.divider, { backgroundColor: colors.border }]} />
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={strings.settings.title} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
      >
        <Text
          style={[typography.body, styles.subtitle, { color: colors.muted }]}
        >
          {strings.settings.subtitle}
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Row
            title={strings.settings.languageTitle}
            body={strings.settings.languageBody}
            onPress={() => setLangOpen(true)}
            trailing={
              <View style={styles.valueRow}>
                <Text style={[typography.body, { color: colors.muted }]}>
                  {LANG_NAME[language]}
                </Text>
                <ChevronRightIcon size={18} color={colors.muted} />
              </View>
            }
          />
          {divider}
          <Row
            title={strings.settings.editProfileTitle}
            body={strings.settings.editProfileBody}
            onPress={() => navigation.navigate('EditProfile')}
          />
          {divider}
          <Row
            title={strings.settings.feedTitle}
            body={strings.settings.feedBody}
            onPress={() => navigation.navigate('FeedPreferences')}
          />
          {divider}
          <Row
            title={strings.settings.draftsTitle}
            body={strings.settings.draftsBody}
            onPress={() => navigation.navigate('Drafts')}
          />
          {divider}
          <Row
            title={strings.settings.passwordTitle}
            body={strings.settings.passwordBody}
            onPress={() => navigation.navigate('ResetPassword')}
          />
          {divider}
          <Row
            title={strings.settings.contactTitle}
            body={strings.settings.contactBody}
            onPress={() => navigation.navigate('Contact')}
          />
          {divider}
          <Row
            title={strings.settings.feedbackTitle}
            body={strings.settings.feedbackBody}
            onPress={() => navigation.navigate('Feedback')}
          />
          {divider}
          <Row
            title={strings.settings.privacyTitle}
            body={strings.settings.privacyBody}
            onPress={() =>
              openWeb(URLS.privacyPolicy, strings.settings.privacyTitle)
            }
          />
          {divider}
          <Row
            title={strings.settings.dataDeletionTitle}
            body={strings.settings.dataDeletionBody}
            onPress={() =>
              openWeb(URLS.dataDeletion, strings.settings.dataDeletionTitle)
            }
          />
          {divider}
          <Row
            title={strings.settings.logoutTitle}
            body={strings.settings.logoutBody}
            trailing={
              <PillButton
                label={strings.settings.logoutButton}
                color={colors.foreground}
                loading={logoutLoading}
                onPress={confirmLogout}
              />
            }
          />
          {divider}
          <Row
            title={strings.settings.deleteTitle}
            titleColor={danger}
            body={strings.settings.deleteBody}
            trailing={
              <PillButton
                label={
                  deleting
                    ? strings.settings.deleting
                    : strings.settings.deleteButton
                }
                color={danger}
                loading={deleting}
                onPress={confirmDelete}
              />
            }
          />
        </View>

        <OptionsSheet
          visible={langOpen}
          onClose={() => setLangOpen(false)}
          groups={[
            (['en', 'hi'] as Lang[]).map(lang => ({
              key: lang,
              label: LANG_NAME[lang],
              renderIcon: color =>
                lang === language ? (
                  <CheckIcon size={20} color={color} />
                ) : null,
              onPress: () => chooseLanguage(lang),
            })),
          ]}
        />
      </ScrollView>
    </View>
  );
}

/** Title + description on the left; chevron (link rows) or a control. */
function Row({
  title,
  body,
  titleColor,
  onPress,
  trailing,
}: {
  title: string;
  body: string;
  titleColor?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
}) {
  const { colors, typography } = useTheme();
  const content = (
    <>
      <View style={styles.rowText}>
        <Text
          style={[styles.rowTitle, { color: titleColor ?? colors.foreground }]}
        >
          {title}
        </Text>
        <Text
          style={[typography.small, styles.rowBody, { color: colors.muted }]}
        >
          {body}
        </Text>
      </View>
      {trailing ?? <ChevronRightIcon size={18} color={colors.muted} />}
    </>
  );
  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={body}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

/** Outlined button used for Logout / Delete account (web: bordered). */
function PillButton({
  label,
  color,
  loading,
  onPress,
}: {
  label: string;
  color: string;
  loading?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!loading, busy: !!loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : null}
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md },
  subtitle: { marginBottom: spacing.md },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  divider: { height: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: fonts.body.semibold, fontSize: 17, lineHeight: 22 },
  rowBody: { marginTop: 2 },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pillText: { fontFamily: fonts.body.medium, fontSize: 15, lineHeight: 20 },
  pressed: { opacity: 0.7 },
});
