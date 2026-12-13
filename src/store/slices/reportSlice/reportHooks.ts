import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../../reduxHook';
import type { ReportItemType } from '../../types/reportTypes';
import { submitReportAction } from './reportSlice';

/** Submit a report (`POST api/reports`) for a post / question / topic. */
export const useReport = () => {
  const dispatch = useAppDispatch();
  const { submitReportLoading, submitReportError } = useAppSelector(
    state => state.report,
  );

  /** Resolves on success; rejects with `{ message, status }`. */
  const submitReport = useCallback(
    (itemType: ReportItemType, itemId: number, reason: string) =>
      dispatch(
        submitReportAction({
          item_type: itemType,
          item_id: itemId,
          kind: 'REPORT',
          reason: reason.trim(),
        }),
      ).unwrap(),
    [dispatch],
  );

  return { submitReport, submitReportLoading, submitReportError };
};
