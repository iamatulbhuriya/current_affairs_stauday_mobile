import { apiInterceptor } from '../../axios/axiosInterceptor';

export const loginApiRequest = (payload: any) => {
  console.log('loginApiRequest', payload);
  return apiInterceptor.post('api/login', payload);
};

/**
 * POST /api/logout. The server just acknowledges (token optional, always
 * 200); the client is responsible for discarding its tokens.
 */
export const logoutApiRequest = () => apiInterceptor.post('api/logout', {});

/** Email a 6-digit reset code. 200 / 404 (no account) / 429 / 503. */
export const forgotPasswordApiRequest = (payload: { email: string }) =>
  apiInterceptor.post('api/forgot-password', payload);

/**
 * Verify the code and set a new password. 400 `INVALID_OTP` /
 * `OTP_EXPIRED` / `OTP_LOCKED`. Signs out every session (no new token).
 */
export const resetPasswordApiRequest = (payload: {
  email: string;
  otp: string;
  password: string;
}) => apiInterceptor.post('api/change-password', payload);

export const AuthApisRequests = {
  loginApiRequest,
  logoutApiRequest,
  forgotPasswordApiRequest,
  resetPasswordApiRequest,
};
