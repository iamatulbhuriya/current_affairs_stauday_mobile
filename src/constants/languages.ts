/** Quiz languages, same ids/titles as the web. */
export const LANGUAGES = [
  { id: 1, title: 'English' },
  { id: 2, title: 'Hindi' },
  { id: 3, title: 'Bengali' },
  { id: 4, title: 'Telugu' },
  { id: 5, title: 'Marathi' },
  { id: 6, title: 'Tamil' },
  { id: 7, title: 'Gujarati' },
  { id: 8, title: 'Kannada' },
  { id: 9, title: 'Malayalam' },
  { id: 10, title: 'Punjabi' },
  { id: 11, title: 'Odia' },
  { id: 12, title: 'Assamese' },
  { id: 13, title: 'Urdu' },
] as const;

/** Language title for an id (web: falls back to English). */
export const languageName = (id?: number | null) =>
  LANGUAGES.find(l => l.id === id)?.title ?? 'English';
