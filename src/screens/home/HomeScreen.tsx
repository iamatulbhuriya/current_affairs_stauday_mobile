import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  RefreshControl,
  View,
  StyleSheet,
  type ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  EmptyState,
  HEADER_HEIGHT,
  OptionsSheet,
  showToast,
  type SheetAction,
} from '../../components/common';
import { LinkIcon } from '../../assets/icons/SvgIcons/LinkIcon';
import { BookmarkIcon } from '../../assets/icons/SvgIcons/BookmarkIcon';
import {
  CheckCircleIcon,
  EditIcon,
  FlagIcon,
  TrashIcon,
} from '../../assets/icons/SvgIcons/PostMenuIcons';
import { HomeHeader } from './HomeHeader';
import { QuizPostCard } from '../../components/quiz/QuizPostCard';
import { AnswerSheet } from '../../components/quiz/AnswerSheet';
import { ReportSheet } from '../../components/report/ReportSheet';
import { spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { openShareQuiz } from '../../components/share/ShareQuizModal';
import type { MainTabScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import {
  useExploreFeed,
  useQuizPostActions,
} from '../../store/slices/exploreSlice/exploreHooks';
import { useReport } from '../../store/slices/reportSlice/reportHooks';
import type { ExploreFeedTab, QuizPost } from '../../store/types/exploreTypes';

/**
 * Home = the quiz feed, like the web home page ("For You" / "Following").
 * Data comes from `api/explore/feed/current-affairs` (Current Affairs only) through the explore slice.
 */
export default function HomeScreen({ navigation }: MainTabScreenProps<'Home'>) {
  const { colors } = useTheme();
  const { userProfile } = useProfile();
  const [tab, setTab] = useState<ExploreFeedTab>('for_you');
  const feed = useExploreFeed(tab);
  const { posts, refresh, loadMore } = feed;
  const actions = useQuizPostActions();

  // Reload whenever the feed is switched (Following changes as you follow).
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Only pull-to-refresh shows the top spinner; other loads use the
  // centered/footer spinners.
  const [pulling, setPulling] = useState(false);
  useEffect(() => {
    if (!feed.loading) {
      setPulling(false);
    }
  }, [feed.loading]);
  const onPullToRefresh = useCallback(() => {
    setPulling(true);
    refresh();
  }, [refresh]);

  const showError = useCallback(() => {
    Alert.alert(strings.login.genericError);
  }, []);

  const onSelectOption = useCallback(
    (post: QuizPost, optionId: string) => {
      if (post.userSelectedOptionId == null) {
        actions.vote(post.id, optionId);
      }
    },
    [actions],
  );

  const onToggleSave = useCallback(
    (post: QuizPost) => {
      actions.toggleSave(post.id, !post.isSaved);
    },
    [actions],
  );

  // Follow state applies to every post by the same author.
  const onFollow = useCallback(
    (post: QuizPost) => {
      if (post.authorId != null) {
        actions.toggleFollow(post.authorId, !post.isFollowingAuthor);
      }
    },
    [actions],
  );

  const onShare = useCallback((post: QuizPost) => {
    openShareQuiz(post);
  }, []);

  // Post options (⋯) — the sheet reads the live post so labels stay current.
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const menuPost = posts.find(p => p.id === menuPostId);
  const onMorePress = useCallback((post: QuizPost) => {
    setMenuPostId(post.id);
  }, []);
  const closeMenu = useCallback(() => setMenuPostId(null), []);

  // "Show answer" opens the Answer bottom sheet.
  const [answerPostId, setAnswerPostId] = useState<string | null>(null);
  const answerPost = posts.find(p => p.id === answerPostId) ?? null;
  const onShowAnswer = useCallback((post: QuizPost) => {
    setAnswerPostId(post.id);
  }, []);
  const closeAnswer = useCallback(() => setAnswerPostId(null), []);

  const onDelete = useCallback(
    (post: QuizPost) => {
      Alert.alert(strings.quizPost.deleteTitle, strings.quizPost.deleteBody, [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.quizPost.delete,
          style: 'destructive',
          onPress: () => {
            actions.deletePost(post.id).catch(showError);
          },
        },
      ]);
    },
    [actions, showError],
  );

  // Report (⋯ → Report) opens the report form — POST api/reports.
  const { submitReport } = useReport();
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const onReport = useCallback((post: QuizPost) => {
    setReportPostId(post.id);
  }, []);
  const closeReport = useCallback(() => setReportPostId(null), []);
  const onSubmitReport = useCallback(
    async (reason: string) => {
      if (!reportPostId) {
        return;
      }
      try {
        await submitReport('POST', Number(reportPostId), reason);
      } catch (err: any) {
        Alert.alert(strings.report.failed, err?.message);
        throw err;
      }
      showToast(strings.report.submitted);
      // A reported post drops out of the feed.
      actions.hidePost(reportPostId);
    },
    [reportPostId, submitReport, actions],
  );

  const onActivate = useCallback(
    (post: QuizPost) => {
      actions.activatePost(post).catch(showError);
    },
    [actions, showError],
  );

  // Same items and order as the web post menu.
  const menuGroups = useMemo<SheetAction[][]>(() => {
    if (!menuPost) {
      return [];
    }
    const isAuthor =
      userProfile?.id != null && userProfile.id === menuPost.authorId;
    const common: SheetAction[] = [
      {
        key: 'share-link',
        label: strings.quizPost.shareLink,
        renderIcon: color => <LinkIcon size={22} color={color} />,
        onPress: () => onShare(menuPost),
      },
      {
        key: 'save',
        label: menuPost.isSaved
          ? strings.quizPost.unsave
          : strings.quizPost.save,
        renderIcon: color => (
          <BookmarkIcon size={22} filled={menuPost.isSaved} color={color} />
        ),
        onPress: () => onToggleSave(menuPost),
      },
    ];

    if (!isAuthor) {
      return [
        common,
        [
          {
            key: 'report',
            label: strings.quizPost.report,
            destructive: true,
            renderIcon: color => <FlagIcon size={22} color={color} />,
            onPress: () => onReport(menuPost),
          },
        ],
      ];
    }

    const manage: SheetAction[] = [
      {
        key: 'edit',
        label: strings.quizPost.edit,
        renderIcon: color => <EditIcon size={22} color={color} />,
        onPress: () => navigation.navigate('CreatePost', { post: menuPost }),
      },
    ];
    if (menuPost.status === 'draft') {
      manage.push({
        key: 'activate',
        label: strings.quizPost.activate,
        renderIcon: color => <CheckCircleIcon size={22} color={color} />,
        onPress: () => onActivate(menuPost),
      });
    }
    return [
      common,
      manage,
      [
        {
          key: 'delete',
          label: strings.quizPost.delete,
          destructive: true,
          renderIcon: color => <TrashIcon size={22} color={color} />,
          onPress: () => onDelete(menuPost),
        },
      ],
    ];
  }, [
    menuPost,
    userProfile?.id,
    onShare,
    onToggleSave,
    onReport,
    onActivate,
    onDelete,
    navigation,
  ]);

  const renderItem = useCallback<ListRenderItem<QuizPost>>(
    ({ item }) => (
      <QuizPostCard
        post={item}
        categoryName={item.categoryName}
        isAuthor={userProfile?.id != null && userProfile.id === item.authorId}
        onSelectOption={onSelectOption}
        onToggleSave={onToggleSave}
        onFollow={onFollow}
        onShare={onShare}
        onShowAnswer={onShowAnswer}
        onMorePress={onMorePress}
      />
    ),
    [
      userProfile?.id,
      onSelectOption,
      onToggleSave,
      onFollow,
      onShare,
      onShowAnswer,
      onMorePress,
    ],
  );

  const isFollowingTab = tab === 'following';

  const listEmpty = useMemo(() => {
    if (!feed.loaded || (feed.loading && !pulling)) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.muted} />
        </View>
      );
    }
    if (feed.error) {
      return (
        <EmptyState
          title={strings.home.errorTitle}
          description={feed.error}
          action={
            <Button
              title={strings.home.retry}
              variant="muted"
              size="sm"
              onPress={refresh}
            />
          }
        />
      );
    }
    return (
      <EmptyState
        title={
          isFollowingTab
            ? strings.home.emptyFollowingTitle
            : strings.home.emptyForYouTitle
        }
        description={
          isFollowingTab
            ? strings.home.emptyFollowingSubtitle
            : strings.home.emptyForYouSubtitle
        }
      />
    );
  }, [
    feed.loaded,
    feed.loading,
    feed.error,
    pulling,
    isFollowingTab,
    colors.muted,
    refresh,
  ]);

  // Collapsing header: slides away while scrolling down, back on any
  // scroll up. diffClamp tracks scroll *direction* within 0..HEADER_HEIGHT;
  // the first clamp ignores iOS pull-down bounce (negative offsets).
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useMemo(
    () =>
      Animated.diffClamp(
        scrollY.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
          extrapolateLeft: 'clamp',
        }),
        0,
        HEADER_HEIGHT,
      ).interpolate({
        inputRange: [0, HEADER_HEIGHT],
        outputRange: [0, -HEADER_HEIGHT],
      }),
    [scrollY],
  );
  const headerOpacity = useMemo(
    () =>
      headerTranslateY.interpolate({
        inputRange: [-HEADER_HEIGHT, 0],
        outputRange: [0, 1],
      }),
    [headerTranslateY],
  );
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      {/* Clips the header as it slides up under the status bar. */}
      <View style={styles.clip}>
        <Animated.FlatList
          data={posts}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          // Keep the refresh spinner / scroll indicator below the header.
          scrollIndicatorInsets={{ top: HEADER_HEIGHT }}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={onPullToRefresh}
              tintColor={colors.muted}
              progressViewOffset={HEADER_HEIGHT}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={
            feed.loadingMore ? (
              <ActivityIndicator style={styles.footer} color={colors.muted} />
            ) : undefined
          }
        />
        <Animated.View
          style={[
            styles.header,
            {
              backgroundColor: colors.background,
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          <HomeHeader feed={tab} onSwitchFeed={setTab} />
        </Animated.View>
      </View>
      <AnswerSheet post={answerPost} onClose={closeAnswer} />
      <ReportSheet
        visible={reportPostId != null}
        label={strings.report.thisPost}
        placeholder={strings.report.postPlaceholder}
        onClose={closeReport}
        onSubmit={onSubmitReport}
      />
      <OptionsSheet
        visible={menuPost != null}
        onClose={closeMenu}
        groups={menuGroups}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  clip: { flex: 1, overflow: 'hidden' },
  // Room for the overlaid header at the top of the list.
  listContent: {
    flexGrow: 1,
    paddingTop: HEADER_HEIGHT,
    paddingBottom: spacing.xxl,
  },
  header: { position: 'absolute', top: 0, left: 0, right: 0 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingVertical: spacing.lg },
});
