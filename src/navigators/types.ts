import type { QuizPost } from '../store/types/exploreTypes';
import type { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import type {
  CompositeScreenProps,
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** Root stack: splash, auth screens + the main tab navigator. */
export type RootStackParamList = {
  /** Launch screen: routes to Login or MainTabs based on saved token. */
  Splash: undefined;
  /** `fromSplash` makes the screen fade in instead of sliding. */
  Login: { fromSplash?: boolean } | undefined;
  /** Signup flow: its own stack, one screen per step (see SignupStack). */
  Signup: NavigatorScreenParams<SignupStackParamList> | undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> & { fromSplash?: boolean };
  /** Reusable in-app browser. `title` is shown in the header. */
  WebView: { url: string; title?: string };
  /** Opened from the Profile header (no longer a tab). */
  Progress: undefined;
  /** Saved topics, questions and posts (from Profile). */
  Bookmarks: undefined;
  /** Account and app settings (from the Profile header). */
  Settings: undefined;
  /** Name, username, email, gender, state (web /settings/profile). */
  EditProfile: undefined;
  /** Languages, exams and categories for For You (web /settings/feed-preferences). */
  FeedPreferences: undefined;
  /** Forgot / change password with an emailed code (web ForgotPasswordModal). */
  ResetPassword: { email?: string } | undefined;
  /** The user's draft posts (web Settings → Draft posts). */
  Drafts: undefined;
  /** Support email, feedback and privacy links (web /contact). */
  Contact: undefined;
  /** Feedback form (web /feedback). */
  Feedback: undefined;
  /** "Post a quiz" (from the center + tab; web /explore/compose). */
  CreatePost: { post?: QuizPost } | undefined;
};

/** Signup steps, in order (web: 4-step /signup page). */
export type SignupStackParamList = {
  SignupAccount: undefined;
  SignupAbout: undefined;
  SignupPreferences: undefined;
  SignupExams: undefined;
};

/** Bottom tabs shown after login. */
export type MainTabParamList = {
  Home: undefined;
  Explore: undefined;
  /** Never shown: tapping it opens the CreatePost screen instead. */
  Post: undefined;
  Leaderboard: undefined;
  Profile: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

/** Signup steps can move between steps and also reach root routes. */
export type SignupStackScreenProps<T extends keyof SignupStackParamList> =
  CompositeScreenProps<
    NativeStackScreenProps<SignupStackParamList, T>,
    RootStackScreenProps<keyof RootStackParamList>
  >;

/** Tab screens can navigate within the tabs and also to root stack routes. */
export type MainTabScreenProps<T extends keyof MainTabParamList> =
  CompositeScreenProps<
    NativeBottomTabScreenProps<MainTabParamList, T>,
    RootStackScreenProps<keyof RootStackParamList>
  >;

// Lets useNavigation() be typed without passing generics everywhere.
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
