import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../components/common';
import { useTheme } from '../../theme';
import type { MainTabScreenProps } from '../../navigators/types';

export default function ExploreScreen(_props: MainTabScreenProps<'Explore'>) {
  const { colors, typography } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[typography.h3, { color: colors.foreground }]}>Explore</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
