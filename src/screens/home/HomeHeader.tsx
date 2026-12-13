import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AppLogo, Header, Text } from '../../components/common';
import { fonts, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import type { ExploreFeedTab } from '../../store/types/exploreTypes';

type Props = {
  feed: ExploreFeedTab;
  onSwitchFeed: (feed: ExploreFeedTab) => void;
};

/**
 * Home header: [S logo + tauday] ……… [other feed label]
 *
 * The muted label names the feed you're NOT on; tapping it switches.
 */
export function HomeHeader({ feed, onSwitchFeed }: Props) {
  const { colors } = useTheme();
  const otherFeed: ExploreFeedTab =
    feed === 'for_you' ? 'following' : 'for_you';
  const otherLabel =
    otherFeed === 'following' ? strings.home.following : strings.home.forYou;

  return (
    <Header
      left={<AppLogo height={26} withName style={styles.logo} />}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${strings.home.switchTo} ${otherLabel}`}
          hitSlop={8}
          onPress={() => onSwitchFeed(otherFeed)}
          style={({ pressed }) => [styles.switch, pressed && styles.pressed]}
        >
          <Text style={[styles.switchLabel, { color: colors.muted }]}>
            {otherLabel}
          </Text>
        </Pressable>
      }
    />
  );
}

// Header has 4pt side padding; these line both ends up with the 16pt
// content edge used by the feed.
const styles = StyleSheet.create({
  logo: { marginLeft: spacing.md },
  switch: { marginRight: spacing.md },
  switchLabel: {
    fontFamily: fonts.body.bold,
    fontSize: 16,
  },
  pressed: { opacity: 0.5 },
});
