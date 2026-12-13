import type { GenderValue } from '../store/types/signupTypes';

/** Validation rules — same as the web signup. */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;
export const PASSWORD_MIN = 6;
/** At least one letter (any case). */
export const PASSWORD_LETTER_REGEX = /[A-Za-z]/;
/** At least one special character: anything not a letter, digit or space. */
export const PASSWORD_SPECIAL_REGEX = /[^A-Za-z0-9\s]/;

export const LANG_MIN = 1;
export const LANG_MAX = 2;
export const CAT_MIN = 3;
export const CAT_MAX = 8;
export const EXAM_MIN = 1;
export const EXAM_MAX = 3;

export const GENDER_OPTIONS: { id: GenderValue; name: string }[] = [
  { id: 'male', name: 'Male' },
  { id: 'female', name: 'Female' },
  { id: 'other', name: 'Other' },
  { id: 'prefer_not_to_say', name: 'Prefer not to say' },
];

/** Indian states & UTs — `code` is stored as users.state (same as web). */
export const INDIAN_STATES: { code: string; name: string }[] = [
  { code: 'AN', name: 'Andaman and Nicobar Islands' },
  { code: 'AP', name: 'Andhra Pradesh' },
  { code: 'AR', name: 'Arunachal Pradesh' },
  { code: 'AS', name: 'Assam' },
  { code: 'BR', name: 'Bihar' },
  { code: 'CH', name: 'Chandigarh' },
  { code: 'CT', name: 'Chhattisgarh' },
  { code: 'DN', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: 'DL', name: 'Delhi' },
  { code: 'GA', name: 'Goa' },
  { code: 'GJ', name: 'Gujarat' },
  { code: 'HR', name: 'Haryana' },
  { code: 'HP', name: 'Himachal Pradesh' },
  { code: 'JK', name: 'Jammu and Kashmir' },
  { code: 'JH', name: 'Jharkhand' },
  { code: 'KA', name: 'Karnataka' },
  { code: 'KL', name: 'Kerala' },
  { code: 'LA', name: 'Ladakh' },
  { code: 'LD', name: 'Lakshadweep' },
  { code: 'MP', name: 'Madhya Pradesh' },
  { code: 'MH', name: 'Maharashtra' },
  { code: 'MN', name: 'Manipur' },
  { code: 'ML', name: 'Meghalaya' },
  { code: 'MZ', name: 'Mizoram' },
  { code: 'NL', name: 'Nagaland' },
  { code: 'OD', name: 'Odisha' },
  { code: 'PY', name: 'Puducherry' },
  { code: 'PB', name: 'Punjab' },
  { code: 'RJ', name: 'Rajasthan' },
  { code: 'SK', name: 'Sikkim' },
  { code: 'TN', name: 'Tamil Nadu' },
  { code: 'TS', name: 'Telangana' },
  { code: 'TR', name: 'Tripura' },
  { code: 'UP', name: 'Uttar Pradesh' },
  { code: 'UK', name: 'Uttarakhand' },
  { code: 'WB', name: 'West Bengal' },
];

/** National exams (no state) plus exams of the given state (web helper). */
export function filterExamsByState<T extends { state?: string | null }>(
  exams: T[],
  userState: string | null | undefined,
): T[] {
  const code = userState?.trim().toUpperCase();
  if (!code) {
    return exams;
  }
  return exams.filter(e => !e.state || e.state.toUpperCase() === code);
}

/** Unique positive ids, capped at `max` (web `clampSelect`). */
export function clampSelect(next: (string | number)[], max: number): number[] {
  const ids = next
    .map(id => parseInt(String(id), 10))
    .filter(id => Number.isFinite(id) && id > 0);
  return [...new Set(ids)].slice(0, max);
}
