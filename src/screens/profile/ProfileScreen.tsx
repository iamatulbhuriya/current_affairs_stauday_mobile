import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { FlatList, Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  EmptyState,
  Header,
  HeaderIconButton,
  HEADER_ICON_SIZE,
  showToast,
  Tabs,
  Text,
  type TabItem,
} from '../../components/common';
import { fonts, sizes, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import type { MainTabScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import { SettingsIcon } from '../../assets/icons/SvgIcons/SettingsIcon';
import { StatsIcon } from '../../assets/icons/SvgIcons/StatsIcon';
import {
  getVerifiedVariant,
  VerifiedIcon,
} from '../../assets/icons/SvgIcons/VerifiedIcon';

const AVATAR_SIZE = sizes.avatarLg - 10; // 70
const FALLBACK_AVATAR_COLOR = '#B02D5C';

type ContentTab = 'posts';

// TODO: replace with the real post type once the posts API exists.
type Post = { id: string };

export default function ProfileScreen({
  navigation,
}: MainTabScreenProps<'Profile'>) {
  const { colors, typography } = useTheme();
  const { userProfile, profileStats, isAdmin, refreshProfile } = useProfile();

  // Refresh in the background every time Profile is shown; the cached
  // (persisted) profile stays on screen meanwhile.
  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [refreshProfile]),
  );

  // Progress is "coming soon" for non-admins (web: lockedForNonAdmin).
  const onProgressPress = () => {
    if (isAdmin) {
      navigation.navigate('Progress');
    } else {
      showToast(strings.common.featureComingSoon(strings.profile.progress));
    }
  };

  const username = userProfile?.username ?? '';
  const displayName = userProfile?.full_name || username;
  const initial = (displayName || '?').charAt(0).toUpperCase();
  const verifiedVariant = getVerifiedVariant(userProfile);

  // Add more tabs here (e.g. replies, media) as the features land.
  const contentTabs: TabItem<ContentTab>[] = [
    { key: 'posts', label: strings.profile.postsTab },
  ];
  const [activeTab, setActiveTab] = useState<ContentTab>('posts');

  // Counts from GET api/users/{username} (0 until first loaded).
  const stats = [
    { label: strings.profile.posts, value: profileStats?.posts_count ?? 0 },
    {
      label: strings.profile.followers,
      value: profileStats?.followers_count ?? 0,
    },
    {
      label: strings.profile.following,
      value: profileStats?.following_count ?? 0,
    },
  ];

  // TODO: load the user's posts for `activeTab`.
  const posts: Post[] = [];

  const shortcuts = [
    {
      label: strings.profile.drafts,
      onPress: () => navigation.navigate('Drafts'),
    },
    {
      label: strings.profile.bookmarks,
      onPress: () => navigation.navigate('Bookmarks'),
    },
    {
      label: strings.profile.achievements,
      onPress: () =>
        showToast(
          strings.common.featureComingSoon(strings.profile.achievements),
        ),
    },
  ];

  // Everything above the posts scrolls with the list, header included.
  const listHeader = (
    <>
      <Header
        left={
          <View
            // Web dims locked items to 40%.
            style={!isAdmin && styles.locked}
          >
            <HeaderIconButton
              accessibilityLabel={
                isAdmin
                  ? strings.profile.progress
                  : `${strings.profile.progress} (${strings.common.comingSoon})`
              }
              icon={
                <StatsIcon size={HEADER_ICON_SIZE} color={colors.foreground} />
              }
              onPress={onProgressPress}
            />
          </View>
        }
        right={
          <HeaderIconButton
            accessibilityLabel={strings.profile.settings}
            icon={
              <SettingsIcon size={HEADER_ICON_SIZE} color={colors.foreground} />
            }
            onPress={() => navigation.navigate('Settings')}
          />
        }
      />
      {/* Top section: profile info, actions and content tabs */}
      <View style={styles.section}>
        {/* Avatar + stats */}
        <View style={styles.topRow}>
          {/* Avatar with name + handle centered beneath it */}
          <View style={styles.identity}>
            {userProfile?.profile_url ? (
              <Image
                source={{ uri: userProfile.profile_url }}
                style={[styles.avatar, { borderColor: colors.border }]}
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor:
                      userProfile?.profile_color || FALLBACK_AVATAR_COLOR,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
            )}
            {/* Name (+ verified badge) and handle */}
            <View style={styles.nameRow}>
              <Text
                style={[
                  typography.bodyBold,
                  styles.nameText,
                  { color: colors.foreground },
                ]}
                numberOfLines={1}
              >
                {displayName}
              </Text>
              {verifiedVariant ? (
                <VerifiedIcon variant={verifiedVariant} size={15} />
              ) : null}
            </View>
            {username ? (
              <Text
                style={[
                  typography.small,
                  styles.centerText,
                  { color: colors.muted },
                ]}
                numberOfLines={1}
              >
                @{username}
              </Text>
            ) : null}
          </View>

          <View style={styles.stats}>
            {stats.map((stat, index) => (
              <View
                key={stat.label}
                style={[
                  styles.stat,
                  index > 0 && {
                    borderLeftWidth: StyleSheet.hairlineWidth,
                    borderLeftColor: colors.border,
                  },
                ]}
              >
                <Text style={[typography.title, { color: colors.foreground }]}>
                  {stat.value}
                </Text>
                <Text
                  style={[typography.small, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {stat.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Button
          title={strings.profile.editProfile}
          variant="muted"
          size="sm"
          style={styles.editButton}
          onPress={() => navigation.navigate('EditProfile')}
        />

        <View style={styles.shortcuts}>
          {shortcuts.map(item => (
            <Button
              key={item.label}
              title={item.label}
              variant="muted"
              size="sm"
              style={styles.shortcut}
              onPress={item.onPress}
            />
          ))}
        </View>

        {/* Content tabs (bottom edge of the top section) */}
        <Tabs
          tabs={contentTabs}
          activeKey={activeTab}
          onChange={setActiveTab}
          style={styles.tabs}
        />
      </View>
    </>
  );

  const listEmpty = (
    <EmptyState
      title={strings.profile.emptyTitle}
      description={strings.profile.emptySubtitle}
    />
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      <FlatList
        data={posts}
        keyExtractor={item => item.id}
        // TODO: render a post card once the post design exists.
        renderItem={() => null}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  locked: { opacity: 0.4 },
  flex: { flex: 1 },
  // flexGrow lets the empty state fill and center in the leftover space.
  listContent: { flexGrow: 1, paddingBottom: spacing.xxl },
  // Tabs sit flush at the bottom, so no bottom padding.
  section: { paddingHorizontal: sizes.screenPadding },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.xs,
  },
  // Wide enough for most names, narrow enough to leave room for stats.
  identity: { alignItems: 'center', maxWidth: 120 },
  centerText: { textAlign: 'center' },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  // No fixed lineHeight: Poppins' natural line box is balanced around its
  // letters, so the initial centers vertically; a forced lineHeight shifts it.
  avatarText: {
    color: '#FFFFFF',
    fontFamily: fonts.heading.medium,
    fontSize: 42,
    textAlign: 'center',
    includeFontPadding: false, // Android: drop extra top/bottom padding
  },
  // Same height as the avatar so the stats line up with its center.
  stats: {
    flex: 1,
    height: AVATAR_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  nameText: { flexShrink: 1, textAlign: 'center' },
  editButton: { marginTop: spacing.md },
  shortcuts: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  shortcut: { flex: 1, paddingHorizontal: spacing.xs },
  // Section padding already insets the tabs horizontally.
  tabs: { marginTop: spacing.md },
});
