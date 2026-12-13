import { apiInterceptor } from '../../axios/axiosInterceptor';
import type { SubmitReportPayload } from '../../types/reportTypes';

const submitReport = (payload: SubmitReportPayload) =>
  apiInterceptor.post('api/reports', payload);

export const reportApi = {
  submitReport,
};
