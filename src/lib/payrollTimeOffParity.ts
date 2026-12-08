// lib/payrollTimeOffParity.ts - Gate D for STELLA Payroll paid time off (WORK_PROCESS section 9: a change never drops a
// feature). The approved mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html (Brandon, 7 Dec 2026, recommended on all 5
// cards, D17) has a "Nothing dropped" table: what exists today for time off on review/1117 and where each piece goes.
// Every row of that table is here, word for word, with what happens to it (same = kept as is, gains = something new on it,
// changes = works differently) and markers (a data-tour hook, a route or a word in the code) that
// test/payroll-time-off-parity.test.mjs asserts are still in src. A marker disappearing fails the test.
// The oliver-api side of each row is pinned by oliver-api test/payroll-time-off-1208.test.mjs.
// Zero imports, so the node test runner reads it as it is.

export type TimeOffParityStatus = "same" | "gains" | "changes";
export interface TimeOffParityRow {
  n: number;
  /** The "Today" column. */
  today: string;
  /** The "Where" column. */
  where: string;
  status: TimeOffParityStatus;
  /** The "What happens" column. */
  what: string;
  markers: ReadonlyArray<{ file: string; text: string }>;
}

export const NOTHING_DROPPED_ROWS = 6;

export const PAYROLL_TIME_OFF_PARITY: readonly TimeOffParityRow[] = Object.freeze([
  { n: 1, today: "Pay types \"PTO\" and \"Holiday\" on a payroll (D3)", where: "Run payroll → same", status: "gains",
    what: "Filled from approved requests and the holiday list; can still be typed by Change hours or pay.",
    markers: [
      { file: "pages/stella/payroll/StellaRunPayrollPage.tsx", text: "data-tour=\"payroll-review-time-off\"" },
      { file: "pages/stella/payroll/StellaRunPayrollPage.tsx", text: "data-tour=\"payroll-change-hours-open\"" },
      { file: "pages/oliver/StellaPayrollStart.tsx", text: "l.time_off_words" },
    ] },
  { n: 2, today: "Final pay: unused paid time off typed by the owner", where: "Workers → Last day worked → same window", status: "changes",
    what: "Filled from the balance; typing stays as an override with a reason.",
    markers: [
      { file: "components/stella/PayrollFinalPay.tsx", text: "data-final-pay-tracked" },
      { file: "components/stella/PayrollFinalPay.tsx", text: "data-tour=\"worker-final-pay-pto-reason\"" },
      { file: "components/stella/PayrollFinalPay.tsx", text: "data-tour=\"worker-final-pay-pto-hours\"" },
      { file: "components/stella/PayrollFinalPay.tsx", text: "data-tour=\"worker-last-day\"" },
    ] },
  { n: 3, today: "\"Pay unused time at final pay\" setting", where: "→ each rule on Payroll > Time off", status: "changes",
    what: "One switch per rule (vacation yes, sick no), not one for the business.",
    markers: [
      { file: "pages/stella/payroll/StellaPayrollTimeOffPage.tsx", text: "data-tour=\"time-off-rule-payout\"" },
      { file: "lib/stellaPayrollTimeOff.ts", text: "payout_on_final_pay" },
      // A business with no time-off rules keeps the old question in the same window (nothing taken away from it).
      { file: "components/stella/PayrollFinalPay.tsx", text: "p.pto.ask_policy_words" },
    ] },
  { n: 4, today: "Crew app Pay tab (stubs, W-2s, bank, W-4)", where: "Crew app > Pay → same", status: "gains",
    what: "A Time off card and Ask for time off.",
    // The crew app's own repo pins its card (oliver-employee-portal test/time-off-card.test.mjs); here, the Portal's link to it.
    markers: [{ file: "lib/stellaPayrollTimeOff.ts", text: "requests: \"/team/time-off/requests\"" }] },
  { n: 5, today: "OLIVER schedule week view", where: "Jobs > Schedule → same", status: "gains",
    what: "Off days and paid holidays; a warning before booking someone who is off.",
    markers: [
      { file: "pages/oliver/OliverSchedulePage.tsx", text: "<WhoIsOffWeek" },
      { file: "pages/oliver/OliverSchedulePage.tsx", text: "offOnNewDay(get, jobId, dateYmd)" },
      { file: "components/oliver/TimeOffSchedule.tsx", text: "data-tour=\"schedule-who-off\"" },
      { file: "components/oliver/AssignWorkerPanel.tsx", text: "confirm_off: true" },
      { file: "components/oliver/customer/JobDetailPanel.tsx", text: "confirm_off: true" },
      { file: "pages/oliver/OliverDispatchPage.tsx", text: "confirm_off: true" },
    ] },
  { n: 6, today: "Guided switch (Authority): old payroll reports", where: "Run payroll > 5. Pay earlier this year → same", status: "gains",
    what: "Reads starting balances too when the old report has them.",
    markers: [
      { file: "pages/stella/payroll/PayrollSwitchPage.tsx", text: "data-switch-time-off" },
      { file: "pages/stella/payroll/StellaPayrollTimeOffPage.tsx", text: "data-tour=\"time-off-adjust\"" },
    ] },
]);
