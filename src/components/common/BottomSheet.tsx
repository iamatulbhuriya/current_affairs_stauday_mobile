import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Modal,
  Platform,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';

export type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Called after the close animation finishes (sheet fully gone). */
  onDismissed?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

const OPEN_MS = 260;
const CLOSE_MS = 200;
/** Drag distance / speed that dismisses the sheet. */
const DISMISS_DY = 100;
const DISMISS_VY = 1;

/**
 * Base bottom sheet: dimmed backdrop, rounded sheet with a drag handle,
 * spring in, slide out. Tap outside, swipe down or Android back to close.
 * Keeps showing its last content while animating out.
 */
export function BottomSheet({
  visible,
  onClose,
  onDismissed,
  children,
  style,
}: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();

  // Stay mounted (with the last content) through the close animation.
  const [mounted, setMounted] = useState(visible);
  const shownChildren = useRef(children);
  if (visible) {
    shownChildren.current = children;
  }

  // Lift the sheet above the keyboard (the modal window isn't resized).
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    if (!mounted) {
      return;
    }
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, e =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [mounted]);

  const translateY = useRef(new Animated.Value(screenHeight)).current;
  const backdrop = useRef(new Animated.Value(0)).current;
  const onDismissedRef = useRef(onDismissed);
  onDismissedRef.current = onDismissed;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.setValue(screenHeight);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: OPEN_MS,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 220,
          mass: 0.9,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 0,
          duration: CLOSE_MS,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: screenHeight,
          duration: CLOSE_MS,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setMounted(false);
        onDismissedRef.current?.();
      });
    }
    // Only react to open/close; the other values are stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // PanResponder is created once; read the latest onClose through a ref.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Swipe down to dismiss; springs back if the drag is short.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        translateY.setValue(Math.max(0, g.dy));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > DISMISS_DY || g.vy > DISMISS_VY) {
          onCloseRef.current();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 22,
            stiffness: 260,
          }).start();
        }
      },
    }),
  ).current;

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.sheetBackdrop, opacity: backdrop },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={strings.common.close}
        />
      </Animated.View>

      <Animated.View
        {...pan.panHandlers}
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            backgroundColor: colors.sheetSurface,
            paddingBottom:
              keyboardHeight > 0
                ? keyboardHeight + spacing.md
                : Math.max(insets.bottom, spacing.lg),
            maxHeight: screenHeight * 0.9,
            transform: [{ translateY }],
          },
          style,
        ]}
      >
        <View style={styles.handleArea}>
          <View style={[styles.handle, { backgroundColor: colors.muted }]} />
        </View>
        {shownChildren.current}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.modal,
    borderTopRightRadius: radius.modal,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  handleArea: { alignItems: 'center', paddingTop: spacing.sm },
  handle: { width: 36, height: 4, borderRadius: 2, opacity: 0.5 },
});
