import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenHeader, Text } from '../../components/common';
import { useTheme } from '../../theme';
import type { RootStackScreenProps } from '../../navigators/types';
import { strings } from '../../constants/strings';

export default function ProgressScreen(
  _props: RootStackScreenProps<'Progress'>,
) {
  const { colors, typography } = useTheme();

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={strings.progress.title} />
      <View style={styles.container}>
        <Text style={[typography.small, { color: colors.muted }]}>
          {strings.common.comingSoon}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
