import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Animated,
  BackHandler,
  Easing,
  PermissionsAndroid,
  PixelRatio,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import RNShare from 'react-native-share';
import {
  CameraRoll,
  iosRequestReadWriteGalleryPermission,
} from '@react-native-camera-roll/camera-roll';
import Clipboard from '@react-native-clipboard/clipboard';
import { Text } from '../common/Text';
import { showToast } from '../common/Toast';
import { fonts, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { quizPostUrl, SITE_LABEL } from '../../constants/urls';
import { languageName } from '../../constants/languages';
import type { QuizPost } from '../../store/types/exploreTypes';
import { htmlToPlainText } from '../../utils/html';
import { IMAGE_H, IMAGE_W, ShareQuizImage } from './ShareQuizImage';

/** Web `ShareQuizModal` colors (`--sq-*`). */
const SQ = {
  light: {
    surface: '#ffffff',
    text: '#111111',
    muted: '#6b6b6b',
    border: '#e6e6e6',
    secondary: '#f2f2f2',
    primary: '#000000',
    onPrimary: '#ffffff',
  },
  dark: {
    surface: '#141414',
    text: '#ffffff',
    muted: '#9a9a9a',
    border: '#2a2a2a',
    secondary: '#232323',
    primary: '#ffffff',
    onPrimary: '#000000',
  },
};

/**
 * Make sure we may write to Photos. On iOS the save also reads the new
 * asset back, so it needs library access (limited is enough), not just
 * add-only. Android 10+ needs nothing; older versions need storage.
 */
async function ensurePhotosPermission(): Promise<boolean> {
  if (Platform.OS === 'ios') {
    const status = await iosRequestReadWriteGalleryPermission();
    return status === 'granted' || status === 'limited';
  }
  if (Number(Platform.Version) < 29) {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  return true;
}

function showPhotosDenied() {
  Alert.alert(
    strings.shareQuiz.photosDeniedTitle,
    strings.shareQuiz.photosDeniedBody,
    [
      { text: strings.shareQuiz.cancel, style: 'cancel' },
      {
        text: strings.shareQuiz.openSettings,
        onPress: () => Linking.openSettings(),
      },
    ],
  );
}

/** Same message as the web share. */
function shareText(post: QuizPost, url: string) {
  const n = post.options.length;
  const hint =
    n > 0
      ? `${n} options. Pick yours and see the answer!\n\n`
      : 'Pick your answer and see how you did!\n\n';
  return `Can you solve this quiz?\n\n"${htmlToPlainText(
    post.question,
  )}"\n\n${hint}Play here: ${url}\n\nQuiz by ${post.authorName} on Stauday`;
}

let openRef: ((post: QuizPost) => void) | null = null;

/**
 * Open the "Share quiz" modal (web: `useShareQuiz().openShare`).
 * Posts without a share link show an error toast, like the web.
 */
export function openShareQuiz(post: QuizPost) {
  if (!post.shareSlug) {
    showToast(strings.shareQuiz.noLink);
    return;
  }
  openRef?.(post);
}

/**
 * Host for the share modal. Mount once near the app root, inside the
 * toast host so "Link copied" toasts show above it.
 */
export function ShareQuizProvider({ children }: { children: React.ReactNode }) {
  const [post, setPost] = useState<QuizPost | null>(null);
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    openRef = setPost;
    return () => {
      openRef = null;
    };
  }, []);

  // Web overlay: fades in over 0.22s.
  useEffect(() => {
    if (!post) {
      return;
    }
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [post, fade]);

  const close = useCallback(() => {
    Animated.timing(fade, {
      toValue: 0,
      duration: 160,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => setPost(null));
  }, [fade]);

  useEffect(() => {
    if (!post) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [post, close]);

  return (
    <>
      {children}
      {post ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
          <ShareQuizCard post={post} onClose={close} />
        </Animated.View>
      ) : null}
    </>
  );
}

function ShareQuizCard({
  post,
  onClose,
}: {
  post: QuizPost;
  onClose: () => void;
}) {
  const { isDark } = useTheme();
  const c = isDark ? SQ.dark : SQ.light;
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();

  const url = quizPostUrl(post.shareSlug ?? post.id);
  const fileName = `stauday-quiz-${post.shareSlug || post.id}`;

  // Card: min(100%, 460) wide with 16px overlay padding; preview is 3:4
  // and fits what's left after header + buttons (web: 94vh − 250).
  const cardW = Math.min(winW - 32, 460);
  const maxPreviewH = Math.min(
    winH - insets.top - insets.bottom - 32 - 250,
    560,
    ((cardW - 40) * 4) / 3,
  );
  const previewH = Math.max(maxPreviewH, 200);
  const previewW = (previewH * 3) / 4;

  // The image is laid out so one canvas pixel is one device pixel, which
  // makes the capture exactly 1080×1440; the preview just scales it.
  const k = 1 / PixelRatio.get();
  const previewScale = previewW / (IMAGE_W * k);

  const imageRef = useRef<ComponentRef<typeof View>>(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const fileRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);

  const capture = useCallback(async () => {
    if (fileRef.current) {
      return fileRef.current;
    }
    const uri = await captureRef(imageRef, {
      format: 'png',
      result: 'tmpfile',
      width: IMAGE_W,
      height: IMAGE_H,
      fileName,
    });
    fileRef.current = uri.startsWith('file://') ? uri : `file://${uri}`;
    return fileRef.current;
  }, [fileName]);

  const copyLink = useCallback(() => {
    try {
      Clipboard.setString(url);
      showToast(strings.shareQuiz.linkCopied);
    } catch {
      showToast(strings.shareQuiz.copyFailed);
    }
  }, [url]);

  const onShare = async () => {
    setBusy(true);
    const message = shareText(post, url);
    try {
      let file: string | null = null;
      try {
        file = await capture();
      } catch {
        file = null;
      }
      await RNShare.open({
        message,
        ...(file ? { url: file, type: 'image/png', filename: fileName } : null),
        failOnCancel: false,
      });
    } catch {
      copyLink();
    } finally {
      setBusy(false);
    }
  };

  const onSaveImage = async () => {
    setBusy(true);
    try {
      if (!(await ensurePhotosPermission())) {
        showPhotosDenied();
        return;
      }
      const file = await capture();
      await CameraRoll.saveAsset(file, { type: 'photo' });
      showToast(strings.shareQuiz.imageSaved);
    } catch {
      showToast(strings.shareQuiz.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  const canUseImage = ready && !busy;

  return (
    <View style={styles.overlay}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={strings.shareQuiz.close}
      />
      <View
        style={[styles.card, { width: cardW, backgroundColor: c.surface }]}
        accessibilityViewIsModal
      >
        <View style={styles.header}>
          <View>
            <Text
              style={[styles.title, { color: c.text }]}
              accessibilityRole="header"
            >
              {strings.shareQuiz.title}
            </Text>
            <Text style={[styles.subtitle, { color: c.muted }]}>
              {strings.shareQuiz.subtitle}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={strings.shareQuiz.close}
            hitSlop={6}
            style={({ pressed }) => [
              styles.close,
              { borderColor: c.border },
              pressed && styles.pressed,
            ]}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M6 6l12 12M18 6L6 18"
                stroke={c.text}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>
        </View>

        {/* Preview: the real image, scaled to fit. */}
        <View
          style={[styles.preview, { width: previewW, height: previewH }]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={strings.shareQuiz.previewLabel}
        >
          <View
            style={[
              styles.previewInner,
              { transform: [{ scale: previewScale }] },
            ]}
          >
            <ShareQuizImage
              ref={imageRef}
              k={k}
              question={post.question}
              options={post.options}
              authorName={post.authorName}
              authorColor={post.authorColor}
              categoryName={post.categoryName}
              languageName={languageName(post.languageId)}
              siteLabel={SITE_LABEL}
              onReady={onReady}
            />
          </View>
          {!ready ? (
            <View style={[StyleSheet.absoluteFill, styles.loading]}>
              <ActivityIndicator color="#a0a0a0" />
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          <ActionButton
            label={strings.shareQuiz.share}
            icon="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
            bg={c.primary}
            fg={c.onPrimary}
            disabled={!canUseImage}
            onPress={onShare}
          />
          <View style={styles.secondaryRow}>
            <ActionButton
              label={strings.shareQuiz.saveImage}
              icon="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14"
              bg={c.secondary}
              fg={c.text}
              disabled={!canUseImage}
              onPress={onSaveImage}
              flex
            />
            <ActionButton
              label={strings.shareQuiz.copyLink}
              icon="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1 1M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1-1"
              bg={c.secondary}
              fg={c.text}
              onPress={copyLink}
              flex
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function ActionButton({
  label,
  icon,
  bg,
  fg,
  disabled,
  onPress,
  flex,
}: {
  label: string;
  icon: string;
  bg: string;
  fg: string;
  disabled?: boolean;
  onPress: () => void;
  flex?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        flex && styles.flex,
        { backgroundColor: bg },
        disabled ? styles.disabled : pressed && styles.pressed,
      ]}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d={icon}
          stroke={fg}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(16,16,16,0.7)',
  },
  card: {
    gap: 16,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 24 },
    elevation: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: { fontFamily: fonts.heading.bold, fontSize: 18, lineHeight: 24 },
  subtitle: {
    marginTop: 2,
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    alignSelf: 'center',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0b0b0f',
  },
  previewInner: {
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'top left',
  },
  loading: { alignItems: 'center', justifyContent: 'center' },
  actions: { gap: 10 },
  secondaryRow: { flexDirection: 'row', gap: 10 },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 20 },
  flex: { flex: 1 },
  pressed: { opacity: 0.9 },
  disabled: { opacity: 0.5 },
});
