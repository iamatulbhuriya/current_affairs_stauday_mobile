/** "Post a quiz" rules — same as the web PostQuizModal. */
export const POST_MIN_OPTIONS = 2;
export const POST_MAX_OPTIONS = 4;
export const POST_MAX_EXAMS = 5;

/**
 * Categories whose posts apply to every exam (no exam picker).
 * Keep in sync with the web `allExamsCategory.ts` / server exploreHelpers.
 */
const ALL_EXAMS_CATEGORY_NAMES = [
  'current affairs',
  'current affair',
  'important days & dates',
  'important days and dates',
  'important days & date',
  'important days',
  'sports & games',
  'sports and games',
  'sport & games',
  'sports & game',
];

export function isAllExamsCategoryName(name?: string | null): boolean {
  const normalized = String(name ?? '')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return ALL_EXAMS_CATEGORY_NAMES.includes(normalized);
}

const CURRENT_AFFAIRS_CATEGORY_NAMES = ['current affairs', 'current affair'];

/** New posts default to this category (CA Stauday is a current-affairs app). */
export function isCurrentAffairsCategoryName(name?: string | null): boolean {
  const normalized = String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return CURRENT_AFFAIRS_CATEGORY_NAMES.includes(normalized);
}
