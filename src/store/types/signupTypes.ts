/** Signup flow types (web: SignupPageClient + signupDraftSlice). */

export type GenderValue = 'male' | 'female' | 'other' | 'prefer_not_to_say';

/** Fields that can carry a validation / server error. */
export type SignupField =
  | 'fullName'
  | 'username'
  | 'email'
  | 'password'
  | 'confirmPassword'
  | 'gender'
  | 'state'
  | 'languages'
  | 'categories'
  | 'exams';

export type SignupErrors = Partial<Record<SignupField, string>>;

export type SignupOption = { id: number; name: string };
export type SignupExamOption = SignupOption & { state: string | null };
export type SignupSubcategory = {
  category_id?: number | null;
  exam_id?: number | null;
};

export type SignupOptions = {
  categories: SignupOption[];
  exams: SignupExamOption[];
  subcategories: SignupSubcategory[];
};

export type SignupDraft = {
  fullName: string;
  username: string;
  email: string;
  gender: GenderValue | '';
  /** Indian state code, e.g. "MP" (stored as users.state). */
  state: string;
  languageIds: number[];
  categoryIds: number[];
  examIds: number[];
};

/** POST api/signup body (same as the web `SignupPayload`). */
export type SignupPayload = {
  full_name: string;
  username: string;
  email: string;
  password: string;
  gender: string;
  state: string;
  language_ids: number[];
  category_ids: number[];
  exam_ids: number[];
};

/** Rejected value of the signup thunks. */
export type SignupApiError = {
  message: string;
  /** Server code from `{ status: "DUPLICATE_EMAIL" }` etc. */
  code: string;
  emailAvailable?: boolean;
  usernameAvailable?: boolean;
};
