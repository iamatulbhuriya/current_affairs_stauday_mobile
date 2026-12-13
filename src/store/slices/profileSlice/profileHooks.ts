import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../../reduxHook';
import { userProfileType } from '../../types/apiResponceType';
import {
  deleteAccountAction,
  getProfileAction,
  getPublicProfileAction,
  setPreferredLanguage as setPreferredLanguageAction,
  setProfileState,
  updateProfileAction,
} from './profileSlice';
import type { UpdateProfilePayload } from './profileApi';

export const useProfile = () => {
  const dispatch = useAppDispatch();
  const { userProfile, profileApiLoading, access_token, profileStats } =
    useAppSelector(state => state.profile);
  // Same rule as the web: admins can open features that are still
  // "coming soon" for everyone else (Explore, Leaderboard, Progress).
  const isAdmin = userProfile?.user_type === 'admin';

  const getProfile = useCallback(
    async () => await dispatch(getProfileAction()).unwrap(),
    [dispatch],
  );

  /**
   * Background refresh for the Profile screen: latest user details, then
   * the counts for the (possibly updated) username. Errors are ignored —
   * the cached profile stays on screen.
   */
  const refreshProfile = useCallback(async () => {
    let username = userProfile?.username;
    try {
      const body = await dispatch(getProfileAction()).unwrap();
      const fresh = body?.data?.user ?? body?.user ?? body?.data ?? body;
      username = fresh?.username ?? username;
    } catch {
      // keep cached profile
    }
    if (username) {
      dispatch(getPublicProfileAction(username));
    }
  }, [dispatch, userProfile?.username]);

  const setPreferredLanguage = useCallback(
    (lang: 'en' | 'hi') => dispatch(setPreferredLanguageAction(lang)),
    [dispatch],
  );

  /** Resolves on success; rejects with `{ message }` on failure. */
  const deleteAccount = useCallback(
    async () => await dispatch(deleteAccountAction()).unwrap(),
    [dispatch],
  );

  /** Save Edit profile. Resolves `{ message, user }`; rejects `{ message, code }`. */
  const saveProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      const body = await dispatch(updateProfileAction(payload)).unwrap();
      // Counts on the Profile screen are looked up by username.
      const username = body?.user?.username;
      if (username) {
        dispatch(getPublicProfileAction(username));
      }
      return body;
    },
    [dispatch],
  );

  const updateProfile = async (payload: {
    userProfile: userProfileType;
    access_token: string;
    refresh_token: string;
  }) => await dispatch(setProfileState(payload));

  return {
    userProfile,
    profileApiLoading,
    access_token,
    profileStats,
    isAdmin,
    getProfile,
    refreshProfile,
    updateProfile,
    saveProfile,
    setPreferredLanguage,
    deleteAccount,
  };
};
