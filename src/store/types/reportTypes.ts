/** Report types, mirroring the Stauday web app (`api/reports`). */

/** What is being reported (web: ReportItemType). */
export type ReportItemType = 'TOPIC' | 'QUESTION' | 'POST';

/** Web: ReportKind — the app only sends reports. */
export type ReportKind = 'REPORT' | 'FEEDBACK';

/** Body of `POST api/reports`. */
export type SubmitReportPayload = {
  item_type: ReportItemType;
  item_id: number;
  kind: ReportKind;
  /** Free text from the user. */
  reason: string;
};
