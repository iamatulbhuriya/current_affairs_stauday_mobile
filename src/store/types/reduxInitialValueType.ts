import { userProfileType } from './apiResponceType';

/** Profile counts from GET api/users/{username}. */
export type profileStatsType = {
  posts_count: number;
  followers_count: number;
  following_count: number;
};
export type reduxInitialValueType = {
  userProfile: userProfileType | undefined;
  profileApiLoading: boolean;
  access_token: string | undefined;
  refresh_token: string | undefined;
  /** Cached (persisted) so Profile shows the last counts right away. */
  profileStats: profileStatsType | undefined;
};
