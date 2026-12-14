import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '../../components/common';
import { useTheme } from '../../theme';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';

/** How long the finished logo stays on screen before routing (ms). */
const HOLD_AFTER_ANIMATION = 1000;

type SplashScreenProps = RootStackScreenProps<'Splash'>;

const SplashScreen: React.FC<SplashScreenProps> = ({ navigation }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Store is rehydrated by PersistGate before this renders, so a saved
  // token from a previous session is already available here.
  const { access_token } = useProfile();

  // Route once the logo entrance has finished + a short hold.
  const [logoDone, setLogoDone] = useState(false);
  const onLogoAnimationEnd = useCallback(() => setLogoDone(true), []);

  useEffect(() => {
    if (!logoDone) {
      return;
    }
    const timer = setTimeout(() => {
      if (access_token) {
        navigation.replace('MainTabs', { screen: 'Home', fromSplash: true });
      } else {
        navigation.replace('Login', { fromSplash: true });
      }
    }, HOLD_AFTER_ANIMATION);
    return () => clearTimeout(timer);
  }, [logoDone, access_token, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Same logo as the Home header: "C" mark + "urrent Affairs". */}
      <AppLogo
        height={44}
        withName
        animated
        onAnimationEnd={onLogoAnimationEnd}
      />
      {/* Loader pinned near the bottom, logo stays centered. */}
      <ActivityIndicator
        style={[styles.loader, { bottom: insets.bottom + 32 }]}
        color={colors.muted}
        size="small"
      />
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: { position: 'absolute' },
});
