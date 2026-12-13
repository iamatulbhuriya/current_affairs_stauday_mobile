import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius, spacing, useTheme } from '../../theme';
import { Text } from './Text';

type ToastOptions = {
  /** How long it stays on screen (ms). */
  duration?: number;
};

type ToastState = { id: number; message: string; duration: number };

const DEFAULT_DURATION = 2500;
/** Sits above the bottom tab bar, like Threads / Instagram. */
const BOTTOM_OFFSET = 64;
const SLIDE_DISTANCE = 24;

let showRef: ((message: string, options?: ToastOptions) => void) | null = null;

/**
 * Show a short Threads-style toast from anywhere (screens, hooks, thunks).
 * Needs <ToastProvider> mounted once near the app root.
 */
export function showToast(message: string, options?: ToastOptions) {
  showRef?.(message, options);
}

/**
 * Renders the toast host. A new toast replaces the current one.
 * Springs up + fades in, waits, then slides down + fades out.
 * Tap to dismiss early.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const hide = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setToast(null);
      }
    });
  }, [progress]);

  const show = useCallback((message: string, options?: ToastOptions) => {
    nextId.current += 1;
    setToast({
      id: nextId.current,
      message,
      duration: options?.duration ?? DEFAULT_DURATION,
    });
  }, []);

  useEffect(() => {
    showRef = show;
    return () => {
      showRef = null;
    };
  }, [show]);

  // Animate in whenever a new toast arrives, then schedule the hide.
  useEffect(() => {
    if (!toast) {
      return;
    }
    AccessibilityInfo.announceForAccessibility(toast.message);
    progress.stopAnimation();
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      damping: 18,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
    hideTimer.current = setTimeout(hide, toast.duration);
    return () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
    };
  }, [toast, progress, hide]);

  return (
    <>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.host,
            {
              bottom: insets.bottom + BOTTOM_OFFSET,
              opacity: progress,
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [SLIDE_DISTANCE, 0],
                  }),
                },
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Pressable
            accessibilityRole="alert"
            onPress={hide}
            style={[styles.toast, { backgroundColor: colors.toastBg }]}
          >
            <Text
              style={[styles.message, { color: colors.toastText }]}
              numberOfLines={2}
            >
              {toast.message}
            </Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
  },
  toast: {
    alignSelf: 'stretch',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  message: { fontFamily: fonts.body.semibold, fontSize: 15, lineHeight: 20 },
});
