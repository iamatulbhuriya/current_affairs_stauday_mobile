import React from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, ScreenHeader, Text, showToast } from '../../components/common';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { SUPPORT_EMAIL, URLS } from '../../constants/urls';
import type { RootStackScreenProps } from '../../navigators/types';

const t = strings.contact;

/**
 * Contact us — the web `/contact` page as cards: email support (opens the
 * mail app, or copies the address), product feedback (native form) and
 * privacy & account links.
 */
export default function ContactScreen({
  navigation,
}: RootStackScreenProps<'Contact'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const copyEmail = (message: string = t.copied) => {
    Clipboard.setString(SUPPORT_EMAIL);
    showToast(message);
  };

  const sendEmail = async () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      t.emailSubject,
    )}`;
    try {
      await Linking.openURL(url);
    } catch {
      // No mail app (e.g. simulator): at least give them the address.
      copyEmail(t.noMailApp);
    }
  };

  const openWeb = (url: string, title: string) =>
    navigation.navigate('WebView', { url, title });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t.title} bordered />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {t.subtitle}
        </Text>

        <Card title={t.emailTitle} body={t.emailBody}>
          <Text
            selectable
            style={[styles.email, { color: colors.foreground }]}
            onLongPress={() => copyEmail()}
          >
            {SUPPORT_EMAIL}
          </Text>
          <View style={styles.buttons}>
            <Button
              title={t.emailButton}
              size="sm"
              style={styles.button}
              onPress={sendEmail}
            />
            <Button
              title={t.copy}
              variant="secondary"
              size="sm"
              style={styles.button}
              onPress={() => copyEmail()}
            />
          </View>
        </Card>

        <Card title={t.feedbackTitle} body={t.feedbackBody}>
          <Button
            title={t.feedbackButton}
            size="sm"
            style={styles.button}
            onPress={() => navigation.navigate('Feedback')}
          />
        </Card>

        <Card title={t.privacyTitle} body={t.privacyBody}>
          <View style={styles.buttons}>
            <Button
              title={t.privacyPolicy}
              variant="secondary"
              size="sm"
              style={styles.button}
              onPress={() => openWeb(URLS.privacyPolicy, t.privacyPolicy)}
            />
            <Button
              title={t.dataDeletion}
              variant="secondary"
              size="sm"
              style={styles.button}
              onPress={() => openWeb(URLS.dataDeletion, t.dataDeletion)}
            />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

/** One contact block: title, description, actions. */
function Card({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.cardTitle, { color: colors.foreground }]}
      >
        {title}
      </Text>
      <Text style={[styles.cardBody, { color: colors.muted }]}>{body}</Text>
      <View style={styles.cardActions}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 14 },
  subtitle: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  card: { padding: 16, borderWidth: 1, borderRadius: 16, gap: 6 },
  cardTitle: { fontFamily: fonts.body.bold, fontSize: 16, lineHeight: 22 },
  cardBody: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  cardActions: { marginTop: 8, gap: 10 },
  email: { fontFamily: fonts.body.semibold, fontSize: 15 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: { paddingHorizontal: 16, alignSelf: 'flex-start' },
});
