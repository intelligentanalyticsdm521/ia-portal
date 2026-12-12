// lib/stellaPayrollTimeOff.ts - STELLA Payroll paid time off: the routes, the shapes and the small rules its screens share.
//
// Decision D13 (7 Dec 2026) and the mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html, approved by Brandon 7 Dec 2026
// with the recommended answer on all 5 cards (D17), built row for row:
//   part 1  Ledger & Reporting > Payroll > Time off: Rules | Paid holidays | Balances | Requests (read-only)
//   part 3  Invoicing & Administration > Team > Time off requests (+ Home "Needs you"): approve and move the jobs in one
//           step; Off days and paid holidays on Jobs > Schedule; booking someone who is off asks first
//   part 4  Run payroll > Review and approve: time off lines on the People card; the final-pay window fills unused hours
//           from the balance (Team > Workers > a person > Last day worked)
// The crew app (part 2 and the stub) is the crew app's. The words are the server's where it sends them
// (oliver-api routes/payrollTimeOff.js, routes/teamTimeOff.js).

export const TIME_OFF_ROUTES = {
  page: "/app/services/stella_payroll_runs?view=time_off",
  tab: (t: TimeOffTab) => `/app/services/stella_payroll_runs?view=time_off&tab=${t}`,
  requests: "/app/services/oliver_workers?view=time_off",
  schedule: "/app/services/oliver_schedule",
} as const;
export const TIME_OFF_API = {
  page: "/ledger/payroll/stella/time-off",
  rules: "/ledger/payroll/stella/time-off/rules",
  rule: (id: string) => `/ledger/payroll/stella/time-off/rules/${encodeURIComponent(id)}`,
  suggested: "/ledger/payroll/stella/time-off/suggested",
  holidays: "/ledger/payroll/stella/time-off/holidays",
  person: (id: string) => `/ledger/payroll/stella/time-off/people/${encodeURIComponent(id)}`,
  adjust: (id: string) => `/ledger/payroll/stella/time-off/people/${encodeURIComponent(id)}/adjust`,
  requests: "/team/time-off/requests",
  approvePlan: (id: string) => `/team/time-off/requests/${encodeURIComponent(id)}/approve`,
  decline: (id: string) => `/team/time-off/requests/${encodeURIComponent(id)}/decline`,
  week: (start: string) => `/team/time-off/week?start=${encodeURIComponent(start)}`,
  offCheck: (workerId: string, q: { jobId?: string; date?: string }) =>
    `/team/time-off/off-check?worker_id=${encodeURIComponent(workerId)}${q.date ? `&date=${encodeURIComponent(q.date)}` : `&job_id=${encodeURIComponent(q.jobId || "")}`}`,
  needsYou: "/team/time-off/needs-you",
} as const;

export type TimeOffTab = "rules" | "holidays" | "balances" | "requests";
export const TIME_OFF_TABS: ReadonlyArray<{ key: TimeOffTab; label: string }> = [
  { key: "rules", label: "Rules" }, { key: "holidays", label: "Paid holidays" }, { key: "balances", label: "Balances" }, { key: "requests", label: "Requests" },
];
export const timeOffTabFrom = (v: string | null): TimeOffTab => (v === "holidays" || v === "balances" || v === "requests" ? v : "rules");

export const TIME_OFF_WORDS = {
  title: "Time off",
  sub: "Your rules, paid holidays and everyone's balances",
  addRule: "Add a rule",
  addRuleSub: "Takes effect on the next payroll",
  changeRule: "Change",
  close: "Close",
  cancel: "Cancel",
  saveRule: "Save rule",
  name: "Name",
  whoFor: "Who it's for",
  paidAs: "Paid as",
  paidAsRegular: "Their regular rate",
  howEarned: "How it's earned",
  cap: "Most anyone can have",
  capHint: "Earning stops at the cap.",
  carry: "Carries over to next year",
  carryHint: "The rest resets on 1 Jan.",
  wait: "New hires start earning after",
  payout: "Pay unused hours at final pay. Turn this on only if your written policy says so. IDA adds it to final pay automatically.",
  rulesHeading: "Rules",
  ruleCol: "Rule",
  whoCol: "Who · How it's earned",
  holidaysTitle: (y: number) => `Paid holidays for ${y}`,
  addDay: "Add a day",
  saveHolidays: "Save paid holidays",
  notPaid: "not paid",
  balancesPerson: "Person",
  adjust: "Adjust a balance",
  adjustTitle: "Adjust a balance",
  adjustNew: "New balance (hours)",
  adjustWhy: "Why (kept in the person's history)",
  adjustStarting: "This is a starting balance from the old payroll",
  history: "History",
  openRequests: "Open Time off requests",
  // part 3
  requestsTitle: "Time off requests",
  sayNo: "Say no",
  seeJobs: "See the jobs",
  approve: "Approve",
  back: "Back",
  whoOff: "Who's off",
  bookAnyway: "Book anyway",
  footer: "Payroll services provided by IDA AI",
} as const;

export const METHOD_CHOICES = [
  { key: "per_hour_worked", title: "Per hour worked", words: "hr for every", tail: "hours worked. Overtime hours count." },
  { key: "per_payroll", title: "Per payroll", words: "A set number of hours each payday." },
  { key: "yearly", title: "All at once each year", words: "On 1 Jan or on each person's start date." },
  { key: "unlimited", title: "Unlimited", words: "Never runs out; IDA still counts what's used." },
] as const;
export type Method = (typeof METHOD_CHOICES)[number]["key"];
export const WHO_CHOICES = [
  { key: "everyone", label: "Everyone" }, { key: "hourly", label: "Hourly crew" }, { key: "salaried", label: "Salaried" },
] as const;

export interface RuleWords { who_line: string; who_words: string; how_words: string; detail: string }
export interface TimeOffRule {
  rule_id?: string; name: string; applies_to: "everyone" | "hourly" | "salaried"; method: Method; earn_hours: number | null; per_hours: number | null;
  yearly_on: "jan1" | "start_date" | null; cap_hours: number | null; carry_over_hours: number | null; wait_days: number; payout_on_final_pay: boolean; words?: RuleWords;
}
export interface HolidayDay { key: string; name: string; date: string; observed: boolean; paid: boolean; custom: boolean; when: string }
export interface BalanceRule { rule_id: string; name: string; unlimited: boolean; left: number; earned: number; used: number; carried: number; left_words: string }
export interface BalancePerson { worker_id: string; name: string; tags: string[]; rules: BalanceRule[]; line: string; sub: string }
export interface TimeOffData {
  viewer: { can_write: boolean; pay_hidden: boolean };
  today: string; year: number;
  rules: TimeOffRule[];
  suggested: null | { rules: TimeOffRule[]; title: string; words: string; save_label: string; blank_label: string };
  rules_saved_at: string | null;
  iowa_words: string;
  holidays: { year: number; counts: boolean; heading: string; days: HolidayDay[]; not_paid_line: string; who_words: string; note: string | null; saved_at: string | null;
    settings: { holiday_hours: number; holiday_wait_hourly_days: number; holiday_wait_salaried_days: number } };
  balances: { heading: string; columns: string[]; people: BalancePerson[]; adjust_label: string; adjust_words: string };
  requests: { words: string; open_label: string; route: string; waiting: number; list: Array<{ request_id: string; name: string; dates: string; hours: string; status: string; status_words: string; note: string | null }> };
  footer: string;
}
export interface PersonHistory {
  person: { worker_id: string; name: string }; row: BalancePerson;
  rules: Array<{ rule_id: string; name: string; unlimited: boolean; left: number }>;
  history: Array<{ entry_id: string; date: string; rule: string; kind: string; kind_words: string; hours: number; reason: string | null; by: string | null }>;
}
// part 3
export interface RequestCard {
  request_id: string; worker_id: string; name: string; first_name: string; status: string; status_words: string; title: string; hours_words: string; note: string | null;
  jobs_words: string | null; jobs: Array<{ job_id: string; title: string; day: string }>; approve_label: string; answered_words: string | null; start_date: string; end_date: string;
}
export interface RequestsData { on: boolean; title?: string; sub?: string; words?: string; waiting: RequestCard[]; answered: RequestCard[]; can_answer?: boolean; decline_label?: string; see_jobs_label?: string; payroll_words?: string }
export interface MoveLine { job_id: string; title: string; day: string; day_words: string; line: string; time_words?: string | null; options: Array<{ key: string; label: string; after?: string }>; pick: string }
export interface ApprovePlan { request: RequestCard; title: string; sub: string; moves: MoveLine[]; pay_words: string; after_words: string; back_label: string; approve_label: string; minimal_words: string }
export interface WeekData {
  title: string; week_words: string; start: string; prev: string; next: string; note: string | null;
  days: Array<{ date: string; label: string; holiday: string | null }>;
  people: Array<{ worker_id: string; name: string; cells: Array<{ date: string; state: "off" | "holiday" | "jobs" | "free"; words: string; jobs: number }> }>;
}
export interface OffCheck { off: boolean; day?: string | null; kind?: string; holiday?: boolean; name?: string; words?: string }
export interface NeedsYouTimeOff { waiting: number; title?: string; route?: string; open_label?: string; words?: string | null; items?: Array<{ request_id: string; words: string }> }

// ── pure helpers ─────────────────────────────────────────────────────────────────────────────────────────────────
/** The rule window's form from a rule (or the defaults for Add a rule). PURE. */
export function ruleForm(r?: Partial<TimeOffRule> | null) {
  return {
    name: r?.name ?? "", applies_to: (r?.applies_to ?? "everyone") as TimeOffRule["applies_to"], method: (r?.method ?? "per_hour_worked") as Method,
    earn_hours: r?.earn_hours == null ? (r?.method === "yearly" ? "40" : r?.method === "per_payroll" ? "" : "1") : String(r.earn_hours),
    per_hours: r?.per_hours == null ? "30" : String(r.per_hours),
    yearly_on: (r?.yearly_on ?? "jan1") as "jan1" | "start_date",
    cap_hours: r?.cap_hours == null ? "" : String(r.cap_hours), carry_over_hours: r?.carry_over_hours == null ? "" : String(r.carry_over_hours),
    wait_days: r?.wait_days == null ? "0" : String(r.wait_days), payout_on_final_pay: !!r?.payout_on_final_pay,
  };
}
export type RuleForm = ReturnType<typeof ruleForm>;
/** The body the server checks (blank fields are sent as null: no cap, all carries over). PURE. */
export function ruleBody(f: RuleForm) {
  const n = (v: string) => (v.trim() === "" ? null : Number(v));
  return {
    name: f.name.trim(), applies_to: f.applies_to, method: f.method,
    earn_hours: f.method === "unlimited" ? null : n(f.earn_hours), per_hours: f.method === "per_hour_worked" ? n(f.per_hours) : null,
    yearly_on: f.method === "yearly" ? f.yearly_on : null,
    cap_hours: f.method === "unlimited" ? null : n(f.cap_hours), carry_over_hours: f.method === "unlimited" ? null : n(f.carry_over_hours),
    wait_days: n(f.wait_days) ?? 0, payout_on_final_pay: f.payout_on_final_pay,
  };
}
/** "Hourly crew (4 people)": the people count from the server's who words, for the window. PURE. */
export const whoCount = (who: string) => (who.match(/\((\d+) (?:person|people)\)/)?.[1] ?? null);
/** The Monday of a date's week (YYYY-MM-DD), for the schedule's Who's off card. PURE. */
export function mondayOf(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  const dow = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() + (dow === 0 ? -6 : 1 - dow));
  return d.toISOString().slice(0, 10);
}
/** The answer to "book someone who is off?": a 409 worker_off carries the words. PURE. */
export function offWordsFromError(e: unknown): string | null {
  const any = e as { status?: number; body?: unknown; message?: string; data?: unknown; response?: { status?: number } } | null;
  const text = typeof any?.message === "string" ? any.message : "";
  try {
    const j = JSON.parse(text);
    if (j?.error === "worker_off") return String(j.message || "");
  } catch { /* not JSON */ }
  const body = (any?.body || any?.data) as { error?: string; message?: string } | undefined;
  if (body?.error === "worker_off") return String(body.message || "");
  if (/worker_off/.test(text)) return text.replace(/^.*worker_off[^A-Za-z]*/, "") || text;
  return null;
}
