import { apiInterceptor } from '../../axios/axiosInterceptor';
import type { SignupPayload } from '../../types/signupTypes';

/** Categories, exams and exam→category links for the pickers. */
const getSignupOptionsApi = () => apiInterceptor.get('api/signup/options');

/** Is the email / username free? 409 with `*_available: false` if not. */
const checkSignupApi = (payload: { email: string; username: string }) =>
  apiInterceptor.post('api/signup/check', payload);

/** Create the account. 201 → `{ access_token, user, … }`. */
const signupApi = (payload: SignupPayload) =>
  apiInterceptor.post('api/signup', payload);

export const signupApis = { getSignupOptionsApi, checkSignupApi, signupApi };
