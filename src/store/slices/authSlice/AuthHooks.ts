import { useAppDispatch, useAppSelector } from '../../reduxHook';
import { useCallback, useState } from 'react';
import { AuthApisRequests } from './AuthApi';
import { loginAction, logoutAction } from './AuthSlice';
import { RootState } from '../../store';
import { signInPayloadType } from '../../types/payloadType';

export const useLogin = () => {
  const dispatch = useAppDispatch();
  const { loginApiLoading, loginApiResponse, loginApiError } = useAppSelector(
    (state: RootState) => state.auth,
  );

  const login = async (payload: signInPayloadType) =>
    await dispatch(loginAction(payload)).unwrap();

  return {
    login,
    loginApiLoading,
    loginApiResponse,
    loginApiError,
  };
};

/** Logout (web: Settings → Logout). Resolves once the session is cleared. */
export const useLogout = () => {
  const dispatch = useAppDispatch();
  const logoutLoading: boolean = useAppSelector(
    (state: RootState) => !!state.auth.logoutLoading,
  );

  const logout = useCallback(
    async (options?: { callApi?: boolean }) =>
      await dispatch(logoutAction(options)).unwrap(),
    [dispatch],
  );

  return { logout, logoutLoading };
};

/** `{ message, code }` from `{ error, status }` (code = server status). */
export type PasswordResetError = { message: string; code: string };

function readResetError(err: any): PasswordResetError {
  const data = err?.response?.data ?? err?.data;
  const message =
    (typeof data?.error === 'string' && data.error) ||
    (typeof data?.message === 'string' && data.message) ||
    (err?.message === 'Network Error' ? err.message : '') ||
    'Something went wrong';
  return { message, code: typeof data?.status === 'string' ? data.status : '' };
}

/**
 * Forgot / change password with an emailed code (web ForgotPasswordModal):
 * `sendCode(email)` then `reset({ email, otp, password })`.
 * Both reject with `{ message, code }`.
 */
export const usePasswordReset = () => {
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);

  const sendCode = useCallback(async (email: string) => {
    setSending(true);
    try {
      const response = await AuthApisRequests.forgotPasswordApiRequest({
        email,
      });
      return response?.data;
    } catch (err) {
      throw readResetError(err);
    } finally {
      setSending(false);
    }
  }, []);

  const reset = useCallback(
    async (payload: { email: string; otp: string; password: string }) => {
      setResetting(true);
      try {
        const response = await AuthApisRequests.resetPasswordApiRequest(
          payload,
        );
        return response?.data;
      } catch (err) {
        throw readResetError(err);
      } finally {
        setResetting(false);
      }
    },
    [],
  );

  return { sendCode, reset, sending, resetting };
};
