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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  EmptyState,
  ScreenHeader,
  Text,
  showToast,
} from '../../components/common';
import { QuizPostCard } from '../../components/quiz/QuizPostCard';
import { openShareQuiz } from '../../components/share/ShareQuizModal';
import {
  CheckCircleIcon,
  EditIcon,
  TrashIcon,
} from '../../assets/icons/SvgIcons/PostMenuIcons';
import { fonts, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';
import { withAlpha } from '../../utils/color';
import type { RootStackScreenProps } from '../../navigators/types';
import {
  useDraftPosts,
  useQuizPostActions,
} from '../../store/slices/exploreSlice/exploreHooks';
import type { QuizPost } from '../../store/types/exploreTypes';

const t = strings.drafts;

/**
 * Draft posts — the web Settings → Draft posts page: the user's quizzes
 * saved as draft (`api/explore/feed?status=draft`), each with Edit,
 * Publish and Delete. Publishing or deleting removes it from the list.
 */
export default function DraftsScreen({
  navigation,
}: RootStackScreenProps<'Drafts'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const list = useDraftPosts();
  const { refresh, loadMore } = list;
  const actions = useQuizPostActions();
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Spinner at the top only for pull-to-refresh.
  const [pulling, setPulling] = useState(false);
  useEffect(() => {
    if (!list.loading) {
      setPulling(false);
    }
  }, [list.loading]);

  const onEdit = useCallback(
    (post: QuizPost) => navigation.navigate('CreatePost', { post }),
    [navigation],
  );

  const onPublish = useCallback(
    async (post: QuizPost) => {
      setBusyId(post.id);
      try {
        await actions.activatePost(post);
        showToast(t.published);
      } catch (err: any) {
        // Usually a missing exam / explanation: offer to finish it.
        Alert.alert(t.publishFailed, err?.message, [
          { text: strings.common.cancel, style: 'cancel' },
          { text: t.edit, onPress: () => onEdit(post) },
        ]);
      } finally {
        setBusyId(null);
      }
    },
    [actions, onEdit],
  );

  const onDelete = useCallback(
    (post: QuizPost) => {
      Alert.alert(t.deleteTitle, t.deleteBody, [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: t.delete,
          style: 'destructive',
          onPress: async () => {
            setBusyId(post.id);
            try {
              await actions.deletePost(post.id);
              showToast(t.deleted);
            } catch (err: any) {
              showToast(err?.message || t.deleteFailed);
            } finally {
              setBusyId(null);
            }
          },
        },
      ]);
    },
    [actions],
  );

  const onShare = useCallback((post: QuizPost) => openShareQuiz(post), []);
  // Drafts can't be voted on.
  const noop = useCallback(() => {}, []);

  const line = withAlpha(colors.foreground, 0.12);

  const renderItem = useCallback<ListRenderItem<QuizPost>>(
    ({ item }) => {
      const busy = busyId === item.id;
      return (
        <View style={[styles.item, { borderBottomColor: line }]}>
          <QuizPostCard
            post={item}
            categoryName={item.categoryName}
            isAuthor
            onSelectOption={noop}
            onShare={onShare}
          />
          <View style={styles.actions}>
            <ActionButton
              label={t.edit}
              icon="edit"
              onPress={() => onEdit(item)}
              disabled={busy}
            />
            <ActionButton
              label={t.publish}
              primary
              icon="publish"
              onPress={() => onPublish(item)}
              disabled={busy}
              loading={busy}
            />
            <Pressable
              onPress={() => onDelete(item)}
              disabled={busy}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t.delete}
              style={({ pressed }) => [
                styles.iconButton,
                { borderColor: line },
                pressed && styles.pressed,
              ]}
            >
              <TrashIcon size={18} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      );
    },
    [busyId, line, colors.danger, noop, onShare, onEdit, onPublish, onDelete],
  );

  let empty: React.ReactNode;
  if (!list.loaded || (list.loading && !pulling)) {
    empty = (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.muted} />
      </View>
    );
  } else if (list.error) {
    empty = (
      <EmptyState
        title={strings.home.errorTitle}
        description={list.error}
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
  } else {
    empty = (
      <EmptyState
        title={t.emptyTitle}
        description={t.emptyBody}
        action={
          <Button
            title={t.create}
            size="sm"
            onPress={() => navigation.navigate('CreatePost')}
          />
        }
      />
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t.title} bordered />
      <FlatList
        data={list.posts}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListHeaderComponent={
          list.posts.length ? (
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              {t.subtitle}
            </Text>
          ) : undefined
        }
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={() => {
              setPulling(true);
              refresh();
            }}
            tintColor={colors.muted}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={<>{empty}</>}
        ListFooterComponent={
          list.loadingMore ? (
            <ActivityIndicator style={styles.footer} color={colors.muted} />
          ) : undefined
        }
      />
    </View>
  );
}

/** Pill button under a draft (Edit / Publish). */
function ActionButton({
  label,
  icon,
  onPress,
  primary,
  disabled,
  loading,
}: {
  label: string;
  icon: 'edit' | 'publish';
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const { colors } = useTheme();
  const color = primary ? colors.background : colors.foreground;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: loading }}
      style={({ pressed }) => [
        styles.actionButton,
        primary
          ? { backgroundColor: colors.foreground }
          : {
              borderWidth: 1,
              borderColor: withAlpha(colors.foreground, 0.12),
            },
        disabled && !loading && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <>
          {icon === 'edit' ? (
            <EditIcon size={18} color={color} />
          ) : (
            <CheckCircleIcon size={18} color={color} />
          )}
          <Text style={[styles.actionText, { color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  subtitle: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    fontFamily: fonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  item: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  actionButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionText: { fontFamily: fonts.body.bold, fontSize: 14 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingVertical: spacing.lg },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
});
