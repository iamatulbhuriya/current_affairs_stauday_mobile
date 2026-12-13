import { apiInterceptor } from '../../axios/axiosInterceptor';
import type {
  CreateExplorePostPayload,
  ExploreFeedTab,
} from '../../types/exploreTypes';

export type GetExploreFeedParams = {
  tab: ExploreFeedTab;
  page?: number;
  limit?: number;
};

/** Home feed: Current Affairs posts only. Same params/response as `api/explore/feed`. */
const getExploreFeed = (params: GetExploreFeedParams) =>
  apiInterceptor.get('api/explore/feed/current-affairs', { params });

/** The user's saved posts (Bookmarks → Posts). */
const getSavedExplorePosts = (params: { page: number; limit: number }) =>
  apiInterceptor.get('api/explore/saved', { params });

/** The signed-in user's drafts (web: Settings → Draft posts). */
const getDraftPosts = (params: { page: number; limit: number }) =>
  apiInterceptor.get('api/explore/feed', {
    params: { status: 'draft', ...params },
  });

/** Post a quiz (web: /explore/compose). 201 → `{ message, post }`. */
const createExplorePost = (payload: CreateExplorePostPayload) =>
  apiInterceptor.post('api/explore/posts', payload);

/** Every category (drafts included), for the compose category picker. */
const getCategories = () => apiInterceptor.get('api/category');

/** Exams a post can be tagged with (separate from popular exams). */
const getPostExams = () => apiInterceptor.get('api/post-exam');

const updateExplorePost = (payload: Record<string, unknown>) =>
  apiInterceptor.put('api/explore/posts', payload);

const deleteExplorePost = (payload: { id: number }) =>
  apiInterceptor.delete('api/explore/posts', { params: payload });

const voteExplorePost = (payload: { post_id: number; option_id: string }) =>
  apiInterceptor.post('api/explore/votes', payload);

const saveExplorePost = (payload: { post_id: number }) =>
  apiInterceptor.post('api/explore/saved', payload);

const unsaveExplorePost = (payload: { post_id: number }) =>
  apiInterceptor.delete('api/explore/saved', { params: payload });

const followExploreUser = (payload: { following_id: number }) =>
  apiInterceptor.post('api/explore/follows', payload);

const unfollowExploreUser = (payload: { following_id: number }) =>
  apiInterceptor.delete('api/explore/follows', { params: payload });

export const exploreApi = {
  getExploreFeed,
  getSavedExplorePosts,
  getDraftPosts,
  createExplorePost,
  getCategories,
  getPostExams,
  updateExplorePost,
  deleteExplorePost,
  voteExplorePost,
  saveExplorePost,
  unsaveExplorePost,
  followExploreUser,
  unfollowExploreUser,
};
