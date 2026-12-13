import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../../reduxHook';
import {
  addSignupErrors,
  checkSignupAction,
  clearSignupError,
  getSignupOptionsAction,
  mergeSignupCategories,
  patchSignupDraft,
  resetSignupDraft,
  setSignupErrors,
  signupAction,
} from './signupSlice';
import {
  clearSignupPasswords,
  readSignupPasswords,
} from './signupPasswordStore';
import {
  CAT_MAX,
  CAT_MIN,
  EMAIL_REGEX,
  EXAM_MAX,
  EXAM_MIN,
  filterExamsByState,
  LANG_MAX,
  LANG_MIN,
  PASSWORD_LETTER_REGEX,
  PASSWORD_MIN,
  PASSWORD_SPECIAL_REGEX,
  USERNAME_REGEX,
} from '../../../constants/signup';
import { strings } from '../../../constants/strings';
import type {
  SignupDraft,
  SignupErrors,
  SignupField,
} from '../../types/signupTypes';

/** The four steps, in order (one screen each). */
export type SignupStep = 0 | 1 | 2 | 3;

/** Draft, options and actions for the signup screens. */
export const useSignup = () => {
  const dispatch = useAppDispatch();
  const signup = useAppSelector(state => state.signup);

  // National exams + exams of the state picked on step 2 (web: same).
  const examOptions = useMemo(
    () =>
      filterExamsByState(signup.options.exams, signup.state).map(
        ({ id, name }) => ({ id, name }),
      ),
    [signup.options.exams, signup.state],
  );

  const patchDraft = useCallback(
    (patch: Partial<SignupDraft>) => dispatch(patchSignupDraft(patch)),
    [dispatch],
  );
  const clearError = useCallback(
    (field: SignupField) => dispatch(clearSignupError(field)),
    [dispatch],
  );
  const addErrors = useCallback(
    (errors: SignupErrors) => dispatch(addSignupErrors(errors)),
    [dispatch],
  );
  const loadOptions = useCallback(() => {
    dispatch(getSignupOptionsAction());
  }, [dispatch]);
  const mergeCategories = useCallback(
    (ids: number[]) => dispatch(mergeSignupCategories(ids)),
    [dispatch],
  );

  /** Client-side checks for one step; sets the errors. */
  const validateStep = useCallback(
    (step: SignupStep): boolean => {
      const t = strings.signup.errors;
      const err: SignupErrors = {};
      if (step === 0) {
        const { password, confirmPassword } = readSignupPasswords();
        const name = signup.fullName.trim();
        const handle = signup.username.trim().toLowerCase();
        if (!name) {
          err.fullName = t.fullNameRequired;
        } else if (name.length < 2) {
          err.fullName = t.fullNameShort;
        }
        if (!handle) {
          err.username = t.usernameRequired;
        } else if (!USERNAME_REGEX.test(handle)) {
          err.username = t.usernameInvalid;
        }
        if (!signup.email.trim()) {
          err.email = t.emailRequired;
        } else if (!EMAIL_REGEX.test(signup.email.trim())) {
          err.email = t.emailInvalid;
        }
        if (!password) {
          err.password = t.passwordRequired;
        } else if (password.length < PASSWORD_MIN) {
          err.password = t.passwordShort;
        } else if (!PASSWORD_LETTER_REGEX.test(password)) {
          err.password = t.passwordNoLetter;
        } else if (!PASSWORD_SPECIAL_REGEX.test(password)) {
          err.password = t.passwordNoSpecial;
        }
        if (!confirmPassword) {
          err.confirmPassword = t.confirmRequired;
        } else if (password !== confirmPassword) {
          err.confirmPassword = t.passwordMismatch;
        }
      }
      if (step === 1) {
        if (!signup.gender) {
          err.gender = t.genderRequired;
        }
        if (!signup.state) {
          err.state = t.stateRequired;
        }
      }
      if (step === 2) {
        const n = signup.languageIds.length;
        if (n < LANG_MIN || n > LANG_MAX) {
          err.languages = t.languages(LANG_MIN, LANG_MAX);
        }
        // Nothing to pick from → skip, so signup is never blocked.
        const catMin = signup.options.categories.length ? CAT_MIN : 0;
        const c = signup.categoryIds.length;
        if (c < catMin || c > CAT_MAX) {
          err.categories = t.categories(CAT_MIN, CAT_MAX);
        }
      }
      if (step === 3) {
        const examMin = examOptions.length ? EXAM_MIN : 0;
        const e = signup.examIds.length;
        if (e < examMin || e > EXAM_MAX) {
          err.exams = t.exams(EXAM_MIN, EXAM_MAX);
        }
      }
      dispatch(setSignupErrors(err));
      return Object.keys(err).length === 0;
    },
    [dispatch, signup, examOptions.length],
  );

  /**
   * Step 1 → server check for a free email / username.
   * Returns true when free; otherwise sets field errors (or returns the
   * message for a general error).
   */
  const checkAccount = useCallback(async (): Promise<true | string> => {
    try {
      await dispatch(
        checkSignupAction({
          email: signup.email.trim(),
          username: signup.username.trim().toLowerCase(),
        }),
      ).unwrap();
      return true;
    } catch (e: any) {
      const t = strings.signup.errors;
      const next: SignupErrors = {};
      if (e?.emailAvailable === false || e?.code === 'DUPLICATE_EMAIL') {
        next.email = t.emailTaken;
      }
      if (e?.usernameAvailable === false || e?.code === 'DUPLICATE_USERNAME') {
        next.username = t.usernameTaken;
      }
      if (e?.code === 'INVALID_EMAIL') {
        next.email = e.message;
      }
      if (e?.code === 'INVALID_USERNAME') {
        next.username = e.message;
      }
      if (next.email || next.username) {
        dispatch(addSignupErrors(next));
        return '';
      }
      return e?.message || t.checkFailed;
    }
  }, [dispatch, signup.email, signup.username]);

  /** Final submit. Resolves with the response; rejects with the error. */
  const submit = useCallback(
    () =>
      dispatch(
        signupAction({
          full_name: signup.fullName.trim(),
          username: signup.username.trim().toLowerCase(),
          email: signup.email.trim(),
          password: readSignupPasswords().password,
          gender: signup.gender,
          state: signup.state,
          language_ids: signup.languageIds,
          category_ids: signup.categoryIds,
          exam_ids: signup.examIds,
        }),
      ).unwrap(),
    [dispatch, signup],
  );

  /** Leave the flow without signing up (draft + passwords cleared). */
  const discard = useCallback(() => {
    clearSignupPasswords();
    dispatch(resetSignupDraft());
  }, [dispatch]);

  return {
    ...signup,
    examOptions,
    patchDraft,
    clearError,
    addErrors,
    loadOptions,
    mergeCategories,
    validateStep,
    checkAccount,
    submit,
    discard,
  };
};

/** Which step a server error code belongs to (web: same mapping). */
export function stepForSignupError(
  code: string,
): { step: SignupStep; field: SignupField } | null {
  switch (code) {
    case 'INVALID_EMAIL':
    case 'DUPLICATE_EMAIL':
      return { step: 0, field: 'email' };
    case 'INVALID_USERNAME':
    case 'DUPLICATE_USERNAME':
      return { step: 0, field: 'username' };
    case 'INVALID_PASSWORD':
      return { step: 0, field: 'password' };
    case 'INVALID_GENDER':
      return { step: 1, field: 'gender' };
    case 'INVALID_STATE':
      return { step: 1, field: 'state' };
    case 'INVALID_LANGUAGES':
      return { step: 2, field: 'languages' };
    case 'INVALID_CATEGORIES':
      return { step: 2, field: 'categories' };
    case 'INVALID_EXAMS':
      return { step: 3, field: 'exams' };
    default:
      return null;
  }
}
