/** External links used across the app. */
export const URLS = {
  privacyPolicy: 'https://stauday.com/privacy-policy',
  contact: 'https://stauday.com/contact',
  feedback: 'https://stauday.com/feedback',
  dataDeletion: 'https://stauday.com/data-deletion',
} as const;

/** Public link to a quiz post, same as the web's share link. */
export const quizPostUrl = (shareSlugOrId: string) =>
  `https://stauday.com/explore/post/${shareSlugOrId}`;

/** Support inbox (web LEGAL_CONTACT_EMAIL). */
export const SUPPORT_EMAIL = 'support@stauday.com';

export type UrlKey = keyof typeof URLS;

/** Host shown on share images ("Answer on stauday.com"). */
export const SITE_LABEL = 'stauday.com';
