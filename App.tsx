/**
 * @format
 */

import { StatusBar } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootStack from './src/navigators/RootStack';
import { ThemeProvider, useTheme } from './src/theme';
import { ConfettiProvider, ToastProvider } from './src/components/common';
import { ShareQuizProvider } from './src/components/share/ShareQuizModal';

function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <ThemeProvider>
          <ToastProvider>
            <ConfettiProvider>
              <ShareQuizProvider>
                <AppContent />
              </ShareQuizProvider>
            </ConfettiProvider>
          </ToastProvider>
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { isDark } = useTheme();

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <RootStack />
    </>
  );
}

export default App;
