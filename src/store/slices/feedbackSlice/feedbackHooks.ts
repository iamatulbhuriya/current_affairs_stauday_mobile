import { useCallback, useState } from 'react';
import { normalizeErrorResponse } from '../../../utils/reduxHelper';
import { feedbackApi, type CreateFeedbackPayload } from './feedbackApi';

/** Send feedback (Settings → Send feedback). No Redux state needed. */
export const useSendFeedback = () => {
  const [sending, setSending] = useState(false);

  /** Resolves with the response body; rejects with `{ message }`. */
  const send = useCallback(async (payload: CreateFeedbackPayload) => {
    setSending(true);
    try {
      const response = await feedbackApi.createFeedbackApi(payload);
      return response?.data;
    } catch (err) {
      throw normalizeErrorResponse(err);
    } finally {
      setSending(false);
    }
  }, []);

  return { send, sending };
};
