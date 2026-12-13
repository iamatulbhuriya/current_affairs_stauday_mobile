import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { reportApi } from './reportApi';
import { isSuccess, normalizeErrorResponse } from '../../../utils/reduxHelper';
import type { SubmitReportPayload } from '../../types/reportTypes';

type ApiError = { message: string; status?: number };

type ReportState = {
  submitReportLoading: boolean;
  submitReportError?: string;
};

const initialState: ReportState = {
  submitReportLoading: false,
  submitReportError: undefined,
};

//  ------------------------ Submit report ------------------------
export const submitReportAction = createAsyncThunk<
  unknown,
  SubmitReportPayload,
  { rejectValue: ApiError }
>('report/submitReport', async (payload, { rejectWithValue }) => {
  try {
    const response = await reportApi.submitReport(payload);
    if (isSuccess(response)) {
      return response.data;
    }
    return rejectWithValue(normalizeErrorResponse(response));
  } catch (err: any) {
    console.log('submitReport error', err?.message, err?.response?.data);
    return rejectWithValue(normalizeErrorResponse(err));
  }
});

const reportSlice = createSlice({
  name: 'report',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(submitReportAction.pending, state => {
        state.submitReportLoading = true;
        state.submitReportError = undefined;
      })
      .addCase(submitReportAction.fulfilled, state => {
        state.submitReportLoading = false;
      })
      .addCase(submitReportAction.rejected, (state, action) => {
        state.submitReportLoading = false;
        state.submitReportError = action.payload?.message;
      });
  },
});

export default reportSlice.reducer;
