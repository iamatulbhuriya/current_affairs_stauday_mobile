import React, { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../theme';
import { Button, ScreenHeader, Text } from '../../components/common';
import { strings } from '../../constants/strings';
import type { RootStackScreenProps } from '../../navigators/types';

// react-native-webview declares `WebView<P = undefined>`; with TS 6,
// `WebViewProps & undefined` collapses to `never`, so pin P explicitly.
type WebViewHandle = WebView<object>;

/**
 * Reusable in-app browser. Open it from anywhere with:
 *   navigation.navigate('WebView', { url: URLS.privacyPolicy, title: strings.webView.privacyPolicy })
 */
export default function WebViewScreen({
  route,
}: RootStackScreenProps<'WebView'>) {
  const { url, title } = route.params;
  const { colors, typography } = useTheme();
  const webViewRef = useRef<WebViewHandle>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const retry = () => {
    setFailed(false);
    setLoading(true);
    webViewRef.current?.reload();
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={title} bordered />
      <View style={styles.flex}>
        {failed ? (
          <View style={styles.center}>
            <Text
              style={[
                typography.body,
                styles.errorText,
                { color: colors.muted },
              ]}
            >
              {strings.webView.loadError}
            </Text>
            <Button
              title={strings.webView.retry}
              variant="secondary"
              onPress={retry}
            />
          </View>
        ) : null}

        <WebView<object>
          ref={webViewRef}
          source={{ uri: url }}
          style={[
            styles.flex,
            { backgroundColor: colors.background },
            failed && styles.hidden,
          ]}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onError={() => setFailed(true)}
          onHttpError={() => setFailed(true)}
          startInLoadingState={false}
          pullToRefreshEnabled
          allowsBackForwardNavigationGestures
        />

        {loading && !failed ? (
          <View
            style={[StyleSheet.absoluteFill, styles.center]}
            pointerEvents="none"
          >
            <ActivityIndicator color={colors.foreground} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  errorText: { textAlign: 'center' },
});
