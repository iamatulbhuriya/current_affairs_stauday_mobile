import type { SignupStep } from '../../store/slices/signupSlice/signupHooks';

/** Route for each signup step, in order. */
export const SIGNUP_ROUTES = [
  'SignupAccount',
  'SignupAbout',
  'SignupPreferences',
  'SignupExams',
] as const;

export type SignupRoute = (typeof SIGNUP_ROUTES)[number];

export const routeForStep = (step: SignupStep): SignupRoute =>
  SIGNUP_ROUTES[step];
