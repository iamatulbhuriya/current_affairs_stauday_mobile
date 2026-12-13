import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header, Text } from '../../components/common';
import { useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import type { MainTabScreenProps } from '../../navigators/types';

export default function LeaderboardScreen(
  _props: MainTabScreenProps<'Leaderboard'>,
) {
  const { colors, typography } = useTheme();

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      <Header title={strings.leaderboard.title} />
      {/* TODO: leaderboard list once the API is available. */}
      <View style={styles.center}>
        <Text style={[typography.small, { color: colors.muted }]}>
          {strings.leaderboard.comingSoon}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
