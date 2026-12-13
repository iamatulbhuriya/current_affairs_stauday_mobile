/**
 * Signup passwords live only in memory (web: signupPasswordStore) — never
 * in Redux, so they can't end up in persisted state or debugging tools.
 * Kept across the step screens; cleared on success or when abandoned.
 */
let passwords = { password: '', confirmPassword: '' };

export const readSignupPasswords = () => passwords;

export const writeSignupPasswords = (next: Partial<typeof passwords>) => {
  passwords = { ...passwords, ...next };
};

export const clearSignupPasswords = () => {
  passwords = { password: '', confirmPassword: '' };
};
