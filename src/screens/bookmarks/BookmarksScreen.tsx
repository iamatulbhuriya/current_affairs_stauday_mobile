import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';
import {
  EmptyState,
  HtmlText,
  ScreenHeader,
  Tabs,
  Text,
  type TabItem,
} from '../../components/common';
import { QuizPostCard } from '../../components/quiz/QuizPostCard';
import { BookmarkIcon } from '../../assets/icons/SvgIcons/BookmarkIcon';
import { fonts, radius, sizes, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import type { RootStackScreenProps } from '../../navigators/types';
import { useProfile } from '../../store/slices/profileSlice/profileHooks';
import {
  useBookmarkActions,
  useBookmarks,
} from '../../store/slices/bookmarkSlice/bookmarkHooks';
import { pickLang } from '../../store/slices/bookmarkSlice/bookmarkMapper';
import {
  useQuizPostActions,
  useSavedPosts,
} from '../../store/slices/exploreSlice/exploreHooks';
import type {
  BookmarkEntry,
  BookmarkQuestion,
  BookmarkTopic,
  BookmarkType,
} from '../../store/types/bookmarkTypes';
import type { QuizPost } from '../../store/types/exploreTypes';
import { openShareQuiz } from '../../components/share/ShareQuizModal';

type BookmarkTab = 'topics' | 'questions' | 'posts';

const TABS: TabItem<BookmarkTab>[] = [
  { key: 'topics', label: strings.bookmarks.topics },
  { key: 'questions', label: strings.bookmarks.questions },
  { key: 'posts', label: strings.bookmarks.posts },
];

/**
 * Bookmarks, like the web page: Topics · Questions (`api/bookmarks`) and
 * Posts (saved quiz posts, `api/explore/saved`).
 */
export default function BookmarksScreen(
  _props: RootStackScreenProps<'Bookmarks'>,
) {
  const { colors } = useTheme();
  const [tab, setTab] = useState<BookmarkTab>('topics');

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={strings.bookmarks.title} />
      <Tabs tabs={TABS} activeKey={tab} onChange={setTab} />
      {tab === 'posts' ? (
        <SavedPostsList />
      ) : (
        <BookmarkList
          key={tab}
          type={tab === 'topics' ? 'TOPIC' : 'QUESTION'}
        />
      )}
    </View>
  );
}

// ------------------------ Topics / Questions ------------------------

function BookmarkList({ type }: { type: BookmarkType }) {
  const { colors } = useTheme();
  const { userProfile } = useProfile();
  const lang = userProfile?.preferred_language;
  const list = useBookmarks(type);
  const { refresh, loadMore } = list;
  const { removeBookmark } = useBookmarkActions();
  const pull = usePullToRefresh(refresh, list.loading);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const onRemove = useCallback(
    (itemId: number) => {
      removeBookmark(type, itemId).catch(err => {
        // 404 = already removed on the server (the slice drops it too).
        if (err?.status !== 404) {
          Alert.alert(strings.bookmarks.removeFailed, err?.message);
        }
      });
    },
    [removeBookmark, type],
  );

  const renderItem = useCallback<
    ListRenderItem<BookmarkEntry<BookmarkTopic | BookmarkQuestion>>
  >(
    ({ item }) => {
      const removing = list.removing.includes(item.item_id);
      return type === 'TOPIC' ? (
        <TopicRow
          topic={item.item as BookmarkTopic}
          lang={lang}
          removing={removing}
          onRemove={() => onRemove(item.item_id)}
        />
      ) : (
        <QuestionRow
          question={item.item as BookmarkQuestion}
          lang={lang}
          removing={removing}
          onRemove={() => onRemove(item.item_id)}
        />
      );
    },
    [type, lang, list.removing, onRemove],
  );

  const isTopics = type === 'TOPIC';

  return (
    <FlatList
      data={list.items as BookmarkEntry<BookmarkTopic | BookmarkQuestion>[]}
      keyExtractor={item => String(item.bookmark_id)}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={pull.onRefresh}
          tintColor={colors.muted}
        />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={
        <ListEmpty
          loading={!list.loaded || (list.loading && !pull.refreshing)}
          error={list.error}
          title={
            isTopics
              ? strings.bookmarks.emptyTopicsTitle
              : strings.bookmarks.emptyQuestionsTitle
          }
          description={
            isTopics
              ? strings.bookmarks.emptyTopicsSubtitle
              : strings.bookmarks.emptyQuestionsSubtitle
          }
        />
      }
      ListFooterComponent={<ListFooter loading={list.loadingMore} />}
    />
  );
}

type RowProps = { lang?: string; removing: boolean; onRemove: () => void };

function TopicRow({
  topic,
  lang,
  removing,
  onRemove,
}: RowProps & {
  topic: BookmarkTopic;
}) {
  const { colors } = useTheme();
  const title = pickLang(lang, topic.title_eng, topic.title_hi);
  const description = pickLang(
    lang,
    topic.description_eng,
    topic.description_hi,
  );
  const timer = topic.timer ?? 0;
  const meta = [
    timer > 0 ? strings.bookmarks.minutes(timer) : strings.bookmarks.noTimer,
    topic.year ? String(topic.year) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Row removing={removing} onRemove={onRemove}>
      <Text
        style={[styles.title, { color: colors.foreground }]}
        numberOfLines={2}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={[styles.description, { color: colors.muted }]}
          numberOfLines={2}
        >
          {description}
        </Text>
      ) : null}
      <Text style={[styles.meta, { color: colors.muted }]}>{meta}</Text>
    </Row>
  );
}

function QuestionRow({
  question,
  lang,
  removing,
  onRemove,
}: RowProps & {
  question: BookmarkQuestion;
}) {
  const { colors } = useTheme();
  const text = pickLang(lang, question.question_eng, question.question_hi);

  return (
    <Row removing={removing} onRemove={onRemove}>
      <HtmlText
        html={text}
        style={[styles.question, { color: colors.foreground }]}
      />
      {question.year ? (
        <Text style={[styles.meta, { color: colors.muted }]}>
          {String(question.year)}
        </Text>
      ) : null}
    </Row>
  );
}

/** Card with content on the left and a filled bookmark (remove) on the right. */
function Row({
  removing,
  onRemove,
  children,
}: {
  removing: boolean;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.rowContent}>{children}</View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.bookmarks.remove}
        disabled={removing}
        hitSlop={8}
        onPress={onRemove}
        style={({ pressed }) => [
          styles.removeBtn,
          pressed && { backgroundColor: colors.buttonMuted },
        ]}
      >
        {removing ? (
          <ActivityIndicator size="small" color={colors.muted} />
        ) : (
          <BookmarkIcon size={sizes.icon} filled color={colors.foreground} />
        )}
      </Pressable>
    </View>
  );
}

// ------------------------ Posts ------------------------

function SavedPostsList() {
  const { colors } = useTheme();
  const { userProfile } = useProfile();
  const list = useSavedPosts();
  const { refresh, loadMore } = list;
  const actions = useQuizPostActions();
  const pull = usePullToRefresh(refresh, list.loading);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const onSelectOption = useCallback(
    (post: QuizPost, optionId: string) => {
      if (post.userSelectedOptionId == null) {
        actions.vote(post.id, optionId);
      }
    },
    [actions],
  );
  // Unsaving removes the post from this list.
  const onToggleSave = useCallback(
    (post: QuizPost) => {
      actions.toggleSave(post.id, !post.isSaved);
    },
    [actions],
  );
  const onShare = useCallback((post: QuizPost) => {
    openShareQuiz(post);
  }, []);

  const renderItem = useCallback<ListRenderItem<QuizPost>>(
    ({ item }) => (
      <QuizPostCard
        post={item}
        categoryName={item.categoryName}
        isAuthor={userProfile?.id != null && userProfile.id === item.authorId}
        onSelectOption={onSelectOption}
        onToggleSave={onToggleSave}
        onShare={onShare}
      />
    ),
    [userProfile?.id, onSelectOption, onToggleSave, onShare],
  );

  return (
    <FlatList
      data={list.posts}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.postsContent}
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={pull.onRefresh}
          tintColor={colors.muted}
        />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={
        <ListEmpty
          loading={!list.loaded || (list.loading && !pull.refreshing)}
          error={list.error}
          title={strings.bookmarks.emptyPostsTitle}
          description={strings.bookmarks.emptyPostsSubtitle}
        />
      }
      ListFooterComponent={<ListFooter loading={list.loadingMore} />}
    />
  );
}

// ------------------------ Shared bits ------------------------

/** Spinner only for pull-to-refresh (other loads use their own spinners). */
function usePullToRefresh(refresh: () => void, loading: boolean) {
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    if (!loading) {
      setRefreshing(false);
    }
  }, [loading]);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refresh();
  }, [refresh]);
  return { refreshing, onRefresh };
}

function ListEmpty({
  loading,
  error,
  title,
  description,
}: {
  loading: boolean;
  error?: string;
  title: string;
  description: string;
}) {
  const { colors } = useTheme();
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.muted} />
      </View>
    );
  }
  return error ? (
    <EmptyState title={strings.home.errorTitle} description={error} />
  ) : (
    <EmptyState title={title} description={description} />
  );
}

function ListFooter({ loading }: { loading: boolean }) {
  const { colors } = useTheme();
  return loading ? (
    <ActivityIndicator style={styles.footer} color={colors.muted} />
  ) : null;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: {
    flexGrow: 1,
    gap: spacing.sm,
    padding: sizes.screenPadding,
  },
  postsContent: { flexGrow: 1, paddingBottom: spacing.xxl },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingVertical: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
  },
  rowContent: { flex: 1, gap: spacing.xs },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.body.bold, fontSize: 15, lineHeight: 21 },
  description: { fontFamily: fonts.body.regular, fontSize: 13, lineHeight: 18 },
  question: { fontFamily: fonts.body.semibold, fontSize: 15, lineHeight: 21 },
  meta: { fontFamily: fonts.body.semibold, fontSize: 12 },
});
