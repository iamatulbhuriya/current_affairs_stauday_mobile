import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { profileApi, type UpdateProfilePayload } from './profileApi';
import { isSuccess, normalizeErrorResponse } from '../../../utils/reduxHelper';
import { userProfileType } from '../../types/apiResponceType';
import {
  profileStatsType,
  reduxInitialValueType,
} from '../../types/reduxInitialValueType';

const initialState: reduxInitialValueType = {
  userProfile: undefined,
  profileApiLoading: false,
  access_token: undefined,
  refresh_token: undefined,
  profileStats: undefined,
};

/** Pull the user object out of `{ data }`, `{ user }` or a bare user. */
function readUser(body: any): Partial<userProfileType> | undefined {
  const user = body?.data?.user ?? body?.user ?? body?.data ?? body;
  return user && typeof user === 'object' && user.id != null ? user : undefined;
}

const toCount = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

//  ------------------------ Own profile (GET user/me) ------------------------
export const getProfileAction = createAsyncThunk<any, void>(
  'profile/getProfileAction',
  async (_, { rejectWithValue }: any) => {
    try {
      const response: any = await profileApi.getProfileApi();
      if (isSuccess(response)) {
        return response.data;
      }
      return rejectWithValue(normalizeErrorResponse(response));
    } catch (err: any) {
      console.log('getProfileAction error', err?.message, err?.response?.data);
      return rejectWithValue(normalizeErrorResponse(err));
    }
  },
);

//  ------------------------ Counts (GET api/users/{username}) ------------------------
export const getPublicProfileAction = createAsyncThunk<any, string>(
  'profile/getPublicProfileAction',
  async (username, { rejectWithValue }: any) => {
    try {
      const response: any = await profileApi.getPublicProfileApi(username);
      if (isSuccess(response)) {
        return response.data;
      }
      return rejectWithValue(normalizeErrorResponse(response));
    } catch (err: any) {
      console.log(
        'getPublicProfileAction error',
        err?.message,
        err?.response?.data,
      );
      return rejectWithValue(normalizeErrorResponse(err));
    }
  },
);

//  ------------------------ Update profile (PUT api/profile) ------------------------
/** Rejects with `{ message, code }`; `code` is the server's `status`
 * (e.g. DUPLICATE_USERNAME, INVALID_EMAIL) so errors land on a field. */
export type UpdateProfileError = { message: string; code: string };

export const updateProfileAction = createAsyncThunk<
  any,
  UpdateProfilePayload,
  { rejectValue: UpdateProfileError }
>('profile/updateProfileAction', async (payload, { rejectWithValue }) => {
  try {
    const response: any = await profileApi.updateProfileApi(payload);
    if (isSuccess(response)) {
      return response.data;
    }
    throw response;
  } catch (err: any) {
    const data = err?.response?.data ?? err?.data;
    return rejectWithValue({
      message:
        (typeof data?.error === 'string' && data.error) ||
        normalizeErrorResponse(err).message,
      code: typeof data?.status === 'string' ? data.status : '',
    });
  }
});

//  ------------------------ Delete account (DELETE api/account) ------------------------
export const deleteAccountAction = createAsyncThunk<any, void>(
  'profile/deleteAccountAction',
  async (_, { rejectWithValue }: any) => {
    try {
      const response: any = await profileApi.deleteAccountApi();
      if (isSuccess(response)) {
        return response.data;
      }
      return rejectWithValue(normalizeErrorResponse(response));
    } catch (err: any) {
      return rejectWithValue(normalizeErrorResponse(err));
    }
  },
);

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfileState: (state, action) => {
      state.userProfile = action.payload.userProfile;
      state.access_token = action.payload.access_token;
      state.refresh_token = action.payload.refresh_token;
    },
    /** New tokens from `api/auth/refresh` (used by the axios interceptor). */
    setTokens: (state, action) => {
      state.access_token = action.payload.access_token;
      if (action.payload.refresh_token) {
        state.refresh_token = action.payload.refresh_token;
      }
    },
    /** Local app language, same as the web (`en` | `hi`). */
    setPreferredLanguage: (state, action: { payload: 'en' | 'hi' }) => {
      if (state.userProfile) {
        state.userProfile.preferred_language = action.payload;
      }
    },
    resetProfileState: state => {
      state.userProfile = undefined;
      state.access_token = undefined;
      state.refresh_token = undefined;
      state.profileStats = undefined;
    },
  },
  extraReducers: builder => {
    builder.addCase(getProfileAction.pending, state => {
      state.profileApiLoading = true;
    });
    builder.addCase(getProfileAction.fulfilled, (state, action) => {
      state.profileApiLoading = false;
      const user = readUser(action.payload);
      // Merge so fields the endpoint doesn't return are kept.
      if (user) {
        state.userProfile = {
          ...(state.userProfile ?? {}),
          ...user,
        } as userProfileType;
      }
    });
    builder.addCase(getProfileAction.rejected, state => {
      state.profileApiLoading = false;
    });

    builder.addCase(updateProfileAction.fulfilled, (state, action) => {
      const user = readUser(action.payload);
      if (user && state.userProfile) {
        // Keep the local app language (web: same).
        state.userProfile = {
          ...state.userProfile,
          ...user,
          preferred_language: state.userProfile.preferred_language,
        } as userProfileType;
      }
    });

    builder.addCase(getPublicProfileAction.fulfilled, (state, action) => {
      const user: any = readUser(action.payload);
      if (!user) {
        return;
      }
      const stats: profileStatsType = {
        posts_count: toCount(user.posts_count),
        followers_count: toCount(user.followers_count),
        following_count: toCount(user.following_count),
      };
      state.profileStats = stats;
    });
  },
});

export const {
  setProfileState,
  setTokens,
  setPreferredLanguage,
  resetProfileState,
} = profileSlice.actions;
export default profileSlice.reducer;
