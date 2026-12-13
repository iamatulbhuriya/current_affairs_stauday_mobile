import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch } from '../../reduxHook';
import { profileApi, type FeedPreferences } from './profileApi';
import { getProfileAction } from './profileSlice';
import { getSignupOptionsAction } from '../signupSlice/signupSlice';
import { getExploreFeedAction } from '../exploreSlice/exploreSlice';
import { normalizeErrorResponse } from '../../../utils/reduxHelper';
import type { SignupOptions } from '../../types/signupTypes';

const toIds = (value: unknown): number[] =>
  Array.isArray(value)
    ? value.map(Number).filter(id => Number.isFinite(id) && id > 0)
    : [];

/**
 * Feed preferences screen data: the choices (same lists as signup) plus
 * the saved picks, and a `save` that also reloads the For You feed.
 */
export const useFeedPreferences = () => {
  const dispatch = useAppDispatch();
  const [options, setOptions] = useState<SignupOptions | null>(null);
  const [saved, setSaved] = useState<FeedPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [opts, prefsRes] = await Promise.all([
        dispatch(getSignupOptionsAction()).unwrap(),
        profileApi.getPreferencesApi(),
      ]);
      const prefs = prefsRes?.data?.preferences;
      setOptions(opts);
      setSaved({
        language_ids: toIds(prefs?.language_ids),
        category_ids: toIds(prefs?.category_ids),
        exam_ids: toIds(prefs?.exam_ids),
      });
    } catch (err: any) {
      setLoadError(err?.message || normalizeErrorResponse(err).message);
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  /** Resolves with the response body; rejects with `{ message }`. */
  const save = useCallback(
    async (payload: FeedPreferences) => {
      setSaving(true);
      try {
        const response = await profileApi.updatePreferencesApi(payload);
        setSaved(payload);
        // New picks change For You; also pick up any user changes.
        dispatch(getExploreFeedAction({ tab: 'for_you', page: 1 }));
        dispatch(getProfileAction());
        return response?.data;
      } catch (err: any) {
        throw normalizeErrorResponse(err);
      } finally {
        setSaving(false);
      }
    },
    [dispatch],
  );

  return { options, saved, loading, loadError, reload: load, saving, save };
};
