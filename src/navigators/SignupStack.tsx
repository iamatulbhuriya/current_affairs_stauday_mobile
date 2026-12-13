import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppLogo, ScreenHeader, Text } from '../components/common';
import { fonts, useTheme } from '../theme';
import { strings } from '../constants/strings';
import { withAlpha } from '../utils/color';
import type { SignupStackParamList } from './types';
import SignupAccountScreen from '../screens/signup/SignupAccountScreen';
import SignupAboutScreen from '../screens/signup/SignupAboutScreen';
import SignupPreferencesScreen from '../screens/signup/SignupPreferencesScreen';
import SignupExamsScreen from '../screens/signup/SignupExamsScreen';

const Stack = createNativeStackNavigator<SignupStackParamList>();

/** Same timing as the web's step track fill (220ms ease). */
const FILL_MS = 220;

/**
 * Signup flow: its own stack with one screen per step. The header and the
 * 4-part progress bar live here, above the screens, so they stay put
 * while the step content slides between screens.
 */
export default function SignupStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      initialRouteName="SignupAccount"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
      layout={renderSignupLayout}
    >
      <Stack.Screen name="SignupAccount" component={SignupAccountScreen} />
      <Stack.Screen name="SignupAbout" component={SignupAboutScreen} />
      <Stack.Screen
        name="SignupPreferences"
        component={SignupPreferencesScreen}
      />
      <Stack.Screen name="SignupExams" component={SignupExamsScreen} />
    </Stack.Navigator>
  );
}

type SignupLayoutProps = Parameters<
  NonNullable<React.ComponentProps<typeof Stack.Navigator>['layout']>
>[0];

/** Navigator layout: header + progress above whichever step is showing. */
function renderSignupLayout({
  children,
  state,
  navigation,
}: SignupLayoutProps) {
  return (
    <SignupFrame step={state.index} onBack={() => navigation.goBack()}>
      {children}
    </SignupFrame>
  );
}

function SignupFrame({
  step,
  onBack,
  children,
}: {
  step: number;
  onBack: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {/* On step 1, back leaves the flow (to Login). */}
      <ScreenHeader title={<AppLogo height={24} withName />} onBack={onBack} />
      <StepProgress step={step} />
      <View style={styles.flex}>{children}</View>
    </View>
  );
}

/** One bar per step, filled up to the current one (web: `.steps`). */
function StepProgress({ step }: { step: number }) {
  const { colors } = useTheme();
  const steps = strings.signup.steps;
  const progress = useRef(new Animated.Value(step)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: step,
      duration: FILL_MS,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [step, progress]);

  const current = steps[Math.min(step, steps.length - 1)];

  return (
    <View
      style={styles.steps}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={strings.signup.progressLabel}
      accessibilityValue={{
        min: 1,
        max: steps.length,
        now: step + 1,
        text: `${step + 1}/${steps.length}, ${current.label}`,
      }}
    >
      {steps.map((item, index) => (
        <View key={item.label} style={styles.stepItem}>
          <View
            style={[
              styles.track,
              { backgroundColor: withAlpha(colors.foreground, 0.12) },
            ]}
          >
            <Animated.View
              style={[
                styles.fill,
                {
                  backgroundColor: colors.foreground,
                  transform: [
                    {
                      // Bar i is full once progress reaches i.
                      scaleX: progress.interpolate({
                        inputRange: [index - 1, index],
                        outputRange: [0, 1],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              { color: index === step ? colors.foreground : colors.muted },
            ]}
          >
            {index + 1}. {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  steps: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 18,
  },
  stepItem: { flex: 1, gap: 6, minWidth: 0 },
  track: { height: 3, borderRadius: 999, overflow: 'hidden' },
  fill: { flex: 1, transformOrigin: 'left' },
  label: { fontFamily: fonts.body.bold, fontSize: 12, lineHeight: 16 },
});
