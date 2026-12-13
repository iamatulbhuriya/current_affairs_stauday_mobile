import { apiInterceptor } from '../../axios/axiosInterceptor';

/** Server feedback types (web `FeedbackType`). */
export type FeedbackType =
  | 'feature_request'
  | 'bug_report'
  | 'content_issue'
  | 'other';

/** `POST api/feedback` body (web `CreateFeedbackPayload`). */
export type CreateFeedbackPayload = {
  email: string;
  feedback: string;
  feedback_type: FeedbackType;
  user_id?: number;
  user_name?: string;
  /** 1–5 */
  rating?: number;
};

/** 201 → `{ message, … }`; 400 → `{ error }`. */
const createFeedbackApi = (payload: CreateFeedbackPayload) =>
  apiInterceptor.post('api/feedback', payload);

export const feedbackApi = { createFeedbackApi };
