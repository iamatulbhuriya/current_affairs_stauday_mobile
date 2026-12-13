import React, { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  createNativeBottomTabNavigator,
  type NativeBottomTabIcon,
  type NativeBottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs/unstable';
import { useTheme } from '../theme';
import { showToast } from '../components/common';
import { useProfile } from '../store/slices/profileSlice/profileHooks';
import HomeScreen from '../screens/home/HomeScreen';
import ExploreScreen from '../screens/explor/ExploreScreen';
import LeaderboardScreen from '../screens/leaderboard/LeaderboardScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import { strings } from '../constants/strings';
import type { MainTabParamList } from './types';

// Native tab bar: UITabBarController on iOS (Liquid Glass on iOS 26+ when
// built with Xcode 26+), BottomNavigationView on Android.
const Tab = createNativeBottomTabNavigator<MainTabParamList>();

type ImageSource = Extract<NativeBottomTabIcon, { type: 'image' }>['source'];

/**
 * The native tab bar can't draw react-native-svg components, so its icons
 * ship as @1x/@2x/@3x PNGs in src/assets/icons/tabs (black on transparent).
 * They're tinted with tabBarActive/InactiveTintColor.
 */
function imageIcon(
  outline: ImageSource,
  filled: ImageSource,
): NativeBottomTabNavigationOptions['tabBarIcon'] {
  return ({ focused }) => ({
    type: 'image',
    source: focused ? filled : outline,
  });
}

const icons = {
  home: imageIcon(
    require('../assets/icons/tabs/home.png'),
    require('../assets/icons/tabs/home-filled.png'),
  ),
  search: imageIcon(
    require('../assets/icons/tabs/search.png'),
    require('../assets/icons/tabs/search-filled.png'),
  ),
  leaderboard: imageIcon(
    require('../assets/icons/tabs/leaderboard.png'),
    require('../assets/icons/tabs/leaderboard-filled.png'),
  ),
  plus: imageIcon(
    require('../assets/icons/tabs/plus.png'),
    require('../assets/icons/tabs/plus-filled.png'),
  ),
  user: imageIcon(
    require('../assets/icons/tabs/user.png'),
    require('../assets/icons/tabs/user-filled.png'),
  ),
};

/** The center "+" tab never shows a screen; it opens CreatePost. */
const NoScreen = () => null;

export default function MainTabs() {
  const { colors, fonts } = useTheme();
  const { isAdmin } = useProfile();
  // MainTabs is a root-stack screen, so this navigates the root stack.
  const rootNavigation = useNavigation();

  // Explore + Leaderboard are "coming soon" for non-admins, like the web
  // bottom nav: the tab can't be selected and a toast says so.
  const lockedListeners = useCallback(
    (title: string) => ({
      tabPress: () => {
        if (!isAdmin) {
          showToast(strings.common.featureComingSoon(title));
        }
      },
    }),
    [isAdmin],
  );

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        // Each tab screen draws its own custom header.
        headerShown: false,
        tabBarActiveTintColor: colors.navLinkActive,
        tabBarInactiveTintColor: colors.navLink,
        // Ignored on iOS 26+ (glass adapts to content); used on Android / iOS ≤18.
        tabBarStyle: { backgroundColor: colors.card },
        tabBarLabelStyle: { fontFamily: fonts.body.semibold },
        // iOS 26+: tab bar shrinks while scrolling down.
        tabBarMinimizeBehavior: 'onScrollDown',
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: strings.tabs.home, tabBarIcon: icons.home }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{
          title: strings.tabs.explore,
          tabBarIcon: icons.search,
          tabBarSelectionEnabled: isAdmin,
        }}
        listeners={lockedListeners(strings.tabs.explore)}
      />
      <Tab.Screen
        name="Post"
        component={NoScreen}
        options={{
          title: strings.tabs.post,
          tabBarIcon: icons.plus,
          // Stay on the current tab; open the compose screen on top.
          tabBarSelectionEnabled: false,
        }}
        listeners={{ tabPress: () => rootNavigation.navigate('CreatePost') }}
      />
      <Tab.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          title: strings.tabs.leaderboard,
          tabBarIcon: icons.leaderboard,
          tabBarSelectionEnabled: isAdmin,
        }}
        listeners={lockedListeners(strings.tabs.leaderboard)}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: strings.tabs.profile, tabBarIcon: icons.user }}
      />
    </Tab.Navigator>
  );
}
