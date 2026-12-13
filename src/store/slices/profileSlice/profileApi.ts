import { apiInterceptor } from '../../axios/axiosInterceptor';

/** Signed-in user's details (web: `getUserDetails` → GET /user/me). */
const getProfileApi = () => apiInterceptor.get('user/me');

/**
 * Public profile with counts (web profile page:
 * GET /api/users/{username} → `{ user: { posts_count, … } }`).
 */
const getPublicProfileApi = (username: string) =>
  apiInterceptor.get(`api/users/${encodeURIComponent(username)}`);

/** Fields the Edit profile screen can change (web: PUT /api/profile). */
export type UpdateProfilePayload = {
  full_name: string;
  username: string;
  email: string;
  gender: string;
  state: string;
};

/** Save profile details. 200 → `{ message, user }`. */
const updateProfileApi = (payload: UpdateProfilePayload) =>
  apiInterceptor.put('api/profile', payload);

/** Ids behind the For You feed (web: /settings/feed-preferences). */
export type FeedPreferences = {
  language_ids: number[];
  category_ids: number[];
  exam_ids: number[];
};

/** `{ preferences: FeedPreferences }` */
const getPreferencesApi = () => apiInterceptor.get('api/preferences');

/** 200 → `{ message, preferences, user }`; 400 → `{ error, status }`. */
const updatePreferencesApi = (payload: FeedPreferences) =>
  apiInterceptor.put('api/preferences', payload);

/** Permanently delete the signed-in account (web: DELETE /api/account). */
const deleteAccountApi = () => apiInterceptor.delete('api/account', {});

export const profileApi = {
  getProfileApi,
  getPublicProfileApi,
  updateProfileApi,
  getPreferencesApi,
  updatePreferencesApi,
  deleteAccountApi,
};
