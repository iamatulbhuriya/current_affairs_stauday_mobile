import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';

import { signupApis } from './signupApi';
import { clearSignupPasswords } from './signupPasswordStore';
import { isSuccess } from '../../../utils/reduxHelper';
import { setProfileState } from '../profileSlice/profileSlice';
import { CAT_MAX } from '../../../constants/signup';
import type {
  SignupApiError,
  SignupDraft,
  SignupErrors,
  SignupField,
  SignupOptions,
  SignupPayload,
} from '../../types/signupTypes';

type SignupState = SignupDraft & {
  /** Field errors; shared so a server error can send you back to a step. */
  errors: SignupErrors;
  options: SignupOptions;
  optionsLoaded: boolean;
  optionsLoading: boolean;
  checking: boolean;
  submitting: boolean;
};

const emptyDraft: SignupDraft = {
  fullName: '',
  username: '',
  email: '',
  gender: '',
  state: '',
  languageIds: [],
  categoryIds: [],
  examIds: [],
};

const initialState: SignupState = {
  ...emptyDraft,
  errors: {},
  options: { categories: [], exams: [], subcategories: [] },
  optionsLoaded: false,
  optionsLoading: false,
  checking: false,
  submitting: false,
};

/**
 * The server answers `{ error: "…", status: "DUPLICATE_EMAIL" }` (and
 * `email_available` / `username_available` from the check endpoint).
 */
function readSignupError(err: any): SignupApiError {
  const data = err?.response?.data ?? err?.data;
  return {
    message:
      (typeof data?.error === 'string' && data.error) ||
      (typeof data?.message === 'string' && data.message) ||
      'Something went wrong',
    code: typeof data?.status === 'string' ? data.status : '',
    emailAvailable: data?.email_available,
    usernameAvailable: data?.username_available,
  };
}

//  ------------------------ Options (GET api/signup/options) ------------------------
export const getSignupOptionsAction = createAsyncThunk<
  SignupOptions,
  void,
  { rejectValue: SignupApiError }
>('signup/getSignupOptionsAction', async (_, { rejectWithValue }) => {
  try {
    const response: any = await signupApis.getSignupOptionsApi();
    if (!isSuccess(response)) {
      return rejectWithValue(readSignupError(response));
    }
    const data = response.data?.data ?? response.data;
    const cats: any[] = Array.isArray(data?.categories) ? data.categories : [];
    // Exam choices come from post_exams (fallback for older APIs).
    const exams: any[] = Array.isArray(data?.post_exams)
      ? data.post_exams
      : Array.isArray(data?.popular_exams)
      ? data.popular_exams
      : [];
    const subs: any[] = Array.isArray(data?.subcategories)
      ? data.subcategories
      : [];
    return {
      categories: cats.map(c => ({
        id: Number(c.id),
        name: String(c.name_eng || c.name || `Category ${c.id}`).trim(),
      })),
      exams: exams.map(e => ({
        id: Number(e.id),
        name: String(e.name_eng || e.name || `Exam ${e.id}`).trim(),
        state: e.state ?? null,
      })),
      subcategories: subs,
    };
  } catch (err) {
    return rejectWithValue(readSignupError(err));
  }
});

//  ------------------------ Step 1 check (POST api/signup/check) ------------------------
export const checkSignupAction = createAsyncThunk<
  void,
  { email: string; username: string },
  { rejectValue: SignupApiError }
>('signup/checkSignupAction', async (payload, { rejectWithValue }) => {
  try {
    const response: any = await signupApis.checkSignupApi(payload);
    if (!isSuccess(response)) {
      return rejectWithValue(readSignupError(response));
    }
  } catch (err) {
    return rejectWithValue(readSignupError(err));
  }
});

//  ------------------------ Create account (POST api/signup) ------------------------
/** On success the user is signed in right away (same as web). */
export const signupAction = createAsyncThunk<
  any,
  SignupPayload,
  { rejectValue: SignupApiError }
>('signup/signupAction', async (payload, { rejectWithValue, dispatch }) => {
  try {
    const response: any = await signupApis.signupApi(payload);
    if (!isSuccess(response)) {
      return rejectWithValue(readSignupError(response));
    }
    const body = response.data;
    const token = body?.access_token ?? body?.token;
    if (!token) {
      return rejectWithValue({
        message: body?.message || 'Signup failed',
        code: '',
      });
    }
    dispatch(
      setProfileState({
        userProfile: body?.user ?? {},
        access_token: token,
        refresh_token: body?.refresh_token ?? '',
      }),
    );
    clearSignupPasswords();
    return body;
  } catch (err) {
    return rejectWithValue(readSignupError(err));
  }
});

const signupSlice = createSlice({
  name: 'signup',
  initialState,
  reducers: {
    patchSignupDraft(state, action: PayloadAction<Partial<SignupDraft>>) {
      Object.assign(state, action.payload);
    },
    setSignupErrors(state, action: PayloadAction<SignupErrors>) {
      state.errors = action.payload;
    },
    addSignupErrors(state, action: PayloadAction<SignupErrors>) {
      state.errors = { ...state.errors, ...action.payload };
    },
    clearSignupError(state, action: PayloadAction<SignupField>) {
      delete state.errors[action.payload];
    },
    /** Add exam-related categories (web: mergeSignupCategories). */
    mergeSignupCategories(state, action: PayloadAction<number[]>) {
      state.categoryIds = [
        ...new Set([...state.categoryIds, ...action.payload]),
      ].slice(0, CAT_MAX);
    },
    resetSignupDraft(state) {
      Object.assign(state, emptyDraft);
      state.errors = {};
    },
  },
  extraReducers: builder => {
    builder
      .addCase(getSignupOptionsAction.pending, state => {
        state.optionsLoading = true;
      })
      .addCase(getSignupOptionsAction.fulfilled, (state, action) => {
        state.optionsLoading = false;
        state.optionsLoaded = true;
        state.options = action.payload;
      })
      .addCase(getSignupOptionsAction.rejected, state => {
        // Empty lists → those steps are skipped, so signup is never blocked.
        state.optionsLoading = false;
      })
      .addCase(checkSignupAction.pending, state => {
        state.checking = true;
      })
      .addCase(checkSignupAction.fulfilled, state => {
        state.checking = false;
      })
      .addCase(checkSignupAction.rejected, state => {
        state.checking = false;
      })
      .addCase(signupAction.pending, state => {
        state.submitting = true;
      })
      .addCase(signupAction.fulfilled, state => {
        // Draft is done; keep the loaded options for next time.
        Object.assign(state, emptyDraft);
        state.errors = {};
        state.submitting = false;
      })
      .addCase(signupAction.rejected, state => {
        state.submitting = false;
      });
  },
});

export const {
  patchSignupDraft,
  setSignupErrors,
  addSignupErrors,
  clearSignupError,
  mergeSignupCategories,
  resetSignupDraft,
} = signupSlice.actions;

export default signupSlice.reducer;
