export type userProfileType = {
  id: number;
  full_name: string;
  username: string;
  email: string;
  user_type: string;
  is_verified: boolean;
  gender: string;
  state: string;
  language_preference: string;
  preferred_language: string;
  profile_url: string | null;
  profile_color: string;
  streak_count: number;
  streak: number;
  xp: number;
  total_quizzes_taken: number;
  weekly_xp: number;
  weekly_daily_points: number;
  last_quiz_attempt_date: string | null;
  created_at: string;
}
