import React from 'react';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type Theme as NavigationTheme,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { useTheme } from '../theme';
import SplashScreen from '../screens/splash/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import WebViewScreen from '../screens/webview/WebViewScreen';
import MainTabs from './MainTabs';
import ProgressScreen from '../screens/progresss/ProgressScreen';
import BookmarksScreen from '../screens/bookmarks/BookmarksScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import EditProfileScreen from '../screens/settings/EditProfileScreen';
import FeedPreferencesScreen from '../screens/settings/FeedPreferencesScreen';
import ContactScreen from '../screens/contact/ContactScreen';
import FeedbackScreen from '../screens/feedback/FeedbackScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import DraftsScreen from '../screens/drafts/DraftsScreen';
import CreatePostScreen from '../screens/createPost/CreatePostScreen';
import SignupStack from './SignupStack';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Fade in when arriving from the splash screen (it passes `fromSplash`);
 * every other navigation to the screen keeps the default slide.
 */
const fadeFromSplash = ({
  route,
}: {
  route: { params?: { fromSplash?: boolean } };
}): NativeStackNavigationOptions => ({
  headerShown: false,
  animation: route.params?.fromSplash ? 'fade' : 'default',
});

export default function RootStack() {
  const { isDark, colors } = useTheme();

  // Map the app palette onto React Navigation's theme so screen
  // backgrounds and headers match light/dark mode.
  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme: NavigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        // Every screen draws its own <ScreenHeader /> (or none).
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen
          name="Splash"
          component={SplashScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={fadeFromSplash}
        />
        <Stack.Screen name="Signup" component={SignupStack} />
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={fadeFromSplash}
        />
        <Stack.Screen name="Progress" component={ProgressScreen} />
        <Stack.Screen name="Bookmarks" component={BookmarksScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen
          name="FeedPreferences"
          component={FeedPreferencesScreen}
        />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        <Stack.Screen name="Drafts" component={DraftsScreen} />
        <Stack.Screen name="Contact" component={ContactScreen} />
        <Stack.Screen name="Feedback" component={FeedbackScreen} />
        <Stack.Screen name="CreatePost" component={CreatePostScreen} />
        <Stack.Screen name="WebView" component={WebViewScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
