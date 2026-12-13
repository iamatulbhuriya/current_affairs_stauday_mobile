import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { AuthApisRequests } from './AuthApi';
import { isSuccess, normalizeErrorResponse } from '../../../utils/reduxHelper';
import { resetProfileState } from '../profileSlice/profileSlice';

const initialState: any = {
  loginApiError: undefined,
  loginApiLoading: false,
  loginApiResponse: undefined,
  logoutLoading: false,
};

/** Don't let a slow network hold the user on the Settings screen. */
const LOGOUT_API_TIMEOUT_MS = 4000;

//  ------------------------ For Login Action ------------------------
export const loginAction = createAsyncThunk<any, any>(
  'auth/loginAction',
  async (params: any, { rejectWithValue }: any) => {
    try {
      console.log('loginAction', params);
      let response: any = await AuthApisRequests.loginApiRequest(params);
      console.log('loginAction response', response);
      if (isSuccess(response)) {
        return response.data;
      } else {
        const normalizedError = normalizeErrorResponse(response);
        return rejectWithValue(normalizedError);
      }
    } catch (err: any) {
      console.log('loginAction error', err?.message, err?.response?.data);
      const normalizedError = normalizeErrorResponse(err);
      return rejectWithValue(normalizedError);
    }
  },
);

//  ------------------------ For Logout Action ------------------------
/**
 * Same as the web logout: tell the server (best effort), then drop the
 * tokens + user and reset every slice. The persisted `profile` is
 * rewritten empty, so the session doesn't come back on next launch.
 * Pass `{ callApi: false }` when the account no longer exists (deleted).
 */
export const logoutAction = createAsyncThunk<
  void,
  { callApi?: boolean } | void
>('auth/logoutAction', async (params, { dispatch }) => {
  if (params?.callApi !== false) {
    try {
      // Sent while the token is still in the store.
      await Promise.race([
        AuthApisRequests.logoutApiRequest(),
        new Promise<void>(resolve =>
          setTimeout(resolve, LOGOUT_API_TIMEOUT_MS),
        ),
      ]);
    } catch {
      // Server always succeeds; offline / errors must not block logout.
    }
  }
  dispatch(resetProfileState());
  dispatch({ type: 'app/logout' });
});

const authenticationSlice = createSlice({
  name: 'authentication',
  initialState,
  reducers: {
    resetLoginApiResponse(state) {
      state.loginApiError = undefined;
      state.loginApiResponse = undefined;
    },
  },
  extraReducers: builder => {
    builder.addCase(loginAction.pending, state => {
      state.loginApiLoading = true;
      state.loginApiResponse = undefined;
      state.loginApiError = undefined;
    });
    builder.addCase(loginAction.fulfilled, (state, action) => {
      state.loginApiLoading = false;
      state.loginApiResponse = action?.payload?.data;
      state.userDetails = action?.payload?.data;
    });
    builder.addCase(loginAction.rejected, (state, action: any) => {
      state.loginApiLoading = false;
      state.loginApiError = action?.payload?.data;
      state.loginApiResponse = undefined;
    });
    builder.addCase(logoutAction.pending, state => {
      state.logoutLoading = true;
    });
    builder.addCase(logoutAction.fulfilled, state => {
      state.logoutLoading = false;
    });
    builder.addCase(logoutAction.rejected, state => {
      state.logoutLoading = false;
    });
  },
});

export const { resetLoginApiResponse } = authenticationSlice.actions;

export default authenticationSlice.reducer;
