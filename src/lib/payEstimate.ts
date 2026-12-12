// lib/payEstimate.ts - the Pay estimate's shapes and screen words (PURE; pinned by
// test/pay-estimate-screens.test.mjs). OLIVER > Team > Pay estimate and STELLA > Payroll > Pay
// estimate (approved by Brandon 16 Nov 2026, walks/MOCKUP_PAY_ESTIMATE_2026-11-16.html; scope
// scopes-and-research/SCOPE_PAY_ESTIMATE_2026-11-16.md). The numbers come from oliver-api
// (lib/payEstimate.js); this file only words them.

export type LineSource = "crew" | "office" | "logged" | "span" | "scheduled" | "none" | "check";
export interface PayLine {
  /** Per job only: the job is finished (completed, invoiced or paid), what it pays, and why. */
  finished?: boolean;
  job_pay?: number;
  job_why?: string | null;
  assignment_id: string;
  job_id: string;
  job_number: string | null;
  title: string;
  work_date: string | null;
  hours: number;
  counted: boolean;
  source: LineSource;
  source_words: string;
  check: "over_12" | "crosses_midnight" | "taken_off" | null;
  scheduled_hours: number | null;
  span_hours: number | null;
  why: string | null;
}
export interface OvertimeLine { week_start: string; week_hours: number; over_hours: number; premium_rate: number; amount: number; removed: boolean; label: string; detail: string }
export interface ExtraLine { line_id: string; kind: "bonus" | "reimbursement" | "other"; amount: number; note: string | null; label: string; created_at?: string }
export type PayType = "hourly" | "per_job" | "salary";
export interface PayPerson {
  worker_id: string;
  /** Brandon 16 Nov 2026: "for the pay type it would be set per employee by the client". */
  pay_type?: PayType;
  pay_type_words?: string;
  pay_basis?: string | null;
  missing_pay_words?: string | null;
  name: string;
  first_name: string;
  type: "employee" | "contractor";
  salaried: boolean;
  rate: number | null;
  no_rate: boolean;
  hours: number;
  pay_from_hours: number | null;
  extras_total: number;
  estimated: number | null;
  needs_look: number;
  lines: PayLine[];
  overtime: OvertimeLine[];
  extras: ExtraLine[];
  status: "open" | "paid";
  locked: boolean;
  payment: { amount: number; paid_on: string; method: string; method_words: string; recorded_by_name: string | null } | null;
  changed_since_recorded?: boolean;
}
export interface PayPeriod { start: string; end: string; label: string; prev: string; next: string; finished: boolean; next_period: { start: string; end: string; label: string } }
export interface PaySide { hours: number; pay_from_hours: number; extras: number; estimated: number }
export interface PayEstimate {
  period: PayPeriod;
  settings: { cadence: Cadence; anchor_date: string; overtime_on: boolean };
  time_zone: string;
  people: PayPerson[];
  totals: { all: number; employees: PaySide; contractors: PaySide; hours: number; jobs: number; needs_look: number };
  has_stella?: boolean;
  /** STELLA Payroll's banner for this period (oliver-api routes/payEstimate.js payrollBanner; approved 7 Dec 2026). */
  stella_payroll?: import("./stellaPayroll").PayEstimatePayroll | null;
  interest?: { on_list: boolean; email?: string; asked_by?: string | null; asked_at?: string };
  business_name?: string | null;
  can_change?: boolean;
  read_only?: boolean;
  /** A consultant working in the business, and the business has not let them see pay: no amounts. */
  pay_hidden?: boolean;
}
export interface BankSide {
  account: string;
  account_found: boolean;
  recorded: Array<{ worker_id: string; name: string; amount: number; paid_on: string; method: string; method_words: string }>;
  lines: Array<{ transaction_id: string; posted_date: string; description: string; amount: number; moved_in: boolean }>;
  /** Lines the owner said are not this period's ("Not this period"), so they can be put back. */
  moved_out?: Array<{ transaction_id: string; posted_date: string; description: string; amount: number }>;
  status: "nothing" | "adds_up" | "does_not_add_up";
  recorded_total: number;
  bank_total: number;
  difference: number;
  words: string;
  explained: { note: string; at: string; by: string | null } | null;
}
export interface BankCheck {
  period: PayPeriod;
  bank_period: { start: string; end: string; label: string };
  sides: { employees: BankSide; contractors: BankSide };
  reasons: string[];
}

export type Cadence = "weekly" | "biweekly" | "semimonthly" | "monthly";
export const CADENCE_OPTIONS: Array<{ value: Cadence; label: string }> = [
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every two weeks" },
  { value: "semimonthly", label: "Twice a month (1st to 15th, 16th to end of month)" },
  { value: "monthly", label: "Monthly" },
];
/** The short name in the period bar's dropdown ("Every two weeks"). */
export const cadenceShort = (c: Cadence) => (c === "semimonthly" ? "Twice a month" : CADENCE_OPTIONS.find((o) => o.value === c)?.label || "Every two weeks");

export const METHOD_OPTIONS = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "zelle", label: "Zelle" },
  { value: "check", label: "Check" },
  { value: "cash", label: "Cash" },
  { value: "payroll_service", label: "Payroll service" },
  { value: "other", label: "Other" },
] as const;
export const EXTRA_KIND_OPTIONS = [
  { value: "bonus", label: "Bonus" },
  { value: "reimbursement", label: "Reimbursement" },
  { value: "other", label: "Other" },
] as const;

/** The words on the page, in one place (the approved mockup's, verbatim). */
export const PAY_WORDS = {
  title: "Pay estimate",
  subtitle: "What each person earned this pay period, from their hours on your jobs and their rate.",
  estimateLead: "This is an estimate.",
  estimateBody: "IDA does not pay anyone, hold back taxes or file anything. Employee amounts are before taxes. Check the hours, then pay your team the way you do today.",
  payrollLead: "We're building STELLA Payroll.",
  payrollBody: "Paying your team, holding back and filing taxes, all in IDA. We're working on making this better.",
  letMeKnow: "Let me know when it's ready",
  onListLead: "You're on the list.",
  takeMeOff: "Take me off the list",
  exportCsv: "Export CSV",
  recordPaid: "Record who was paid",
  periodSettings: "Pay period settings",
  employees: "Employees (W-2)",
  employeesNote: "Amounts are before taxes. Taxes are not estimated.",
  contractors: "Contractors (1099)",
  contractorsNote: "Their 1099 counts what you really paid them (your bank lines in STELLA), never this estimate.",
  contractorsFoot: "Contractors never get overtime here. A worker with no rate shows \"Add a rate\" instead of an amount.",
  lockNote: "Recording who was paid locks these numbers. \"Reopen\" unlocks them, and that is recorded here too.",
  recordFoot: "How: Bank transfer, Zelle, Check, Cash, Payroll service, Other. Leave a person blank if you did not pay them this period.",
  kindsFoot: "Kinds: Bonus, Reimbursement, Other. Overtime is added for you (and can be removed).",
  overtimeRule: "Add time-and-a-half for employees over 40 hours in a week. Federal rule only. Your state may differ (California also counts over 8 hours in a day).",
  whyReasonsLead: "Why it may not add up.",
  whyReasons: "A payroll service's one debit usually also holds the taxes it pays for you and its fee. Those belong in Payroll Taxes and in a fee category, not in Wages & Salaries. Other reasons: a payment you did not record here, a bank line not yet categorized, or a payment that landed in another pay period.",
  neverChanges: "IDA never changes either side by itself. \"Explained\" asks for a note and keeps it with the period.",
  addsUpMeans: "\"Adds up\" means within $1.00. Your books and taxes come from the bank lines; what you recorded is only the list of who got what.",
  ten99Note: "Their 1099s count these bank lines (the real payments), never what you recorded here.",
  stellaSub: "From your OLIVER Team. Read only here: change hours and pay in OLIVER.",
  openInOliver: "Open in OLIVER",
  // Brandon's answers, 16 Nov 2026.
  notThisPeriod: "Not this period",
  countAnother: "Count a line from another date",
  countItHere: "Count it here",
  pickerNote: "Bank lines in this account from other dates (this pay period and the one after the next). Count one here when it was paid early or late.",
  movedOutLead: "Not counted in this pay period:",
  payHidden: "Pay amounts are hidden. This business has not let its consultant see pay; the owner can turn it on in Settings > OLIVER > Team Access.",
  consultantTitle: "Your consultant and pay",
  consultantSwitch: "Let my consultant see pay on Pay estimate (rates and amounts, read only)",
  consultantNote: "Off: your consultant sees hours and where they came from, never rates or amounts. On: they also see rates and pay so they can compare people's pay with their work. Either way they can never change anything. Every change of this switch is recorded.",
} as const;

/** Pay type (Brandon, 16 Nov 2026: "set per employee by the client"). A contractor is never on a salary. */
export const PAY_TYPE_OPTIONS: Array<{ value: PayType; label: string; help: string }> = [
  { value: "hourly", label: "Hourly", help: "Hours on your jobs x the rate. Overtime for employees." },
  { value: "per_job", label: "Per job", help: "A flat amount for each finished job, or a percent of the job's invoice total." },
  { value: "salary", label: "Salary", help: "A fixed amount each pay period. No overtime. Employees only." },
];
/** The pay type a worker of this type may have (contractors: Hourly or Per job). */
export const payTypesFor = (workerType: string) => PAY_TYPE_OPTIONS.filter((o) => !(workerType === "contractor" && o.value === "salary"));
/** The Workers list's pay cell: "$28.00/hr", "$150.00 per job", "10% of the invoice", "$1,800.00 a pay period". */
export function workerPayWords(w: { pay_type?: string | null; hourly_rate?: number | null; pay_per_job_mode?: string | null;
  pay_per_job_amount?: number | null; pay_per_job_percent?: number | null; pay_salary_amount?: number | null }): string | null {
  const t = w.pay_type || "hourly";
  if (t === "salary") return Number(w.pay_salary_amount) > 0 ? `${money(Number(w.pay_salary_amount))} a pay period` : null;
  if (t === "per_job") {
    if (w.pay_per_job_mode === "percent") return Number(w.pay_per_job_percent) > 0 ? `${Number(w.pay_per_job_percent)}% of the invoice` : null;
    return Number(w.pay_per_job_amount) > 0 ? `${money(Number(w.pay_per_job_amount))} per job` : null;
  }
  return Number(w.hourly_rate) > 0 ? `${money(Number(w.hourly_rate))}/hr` : null;
}
/** The Adjust drawer's amount field for the person's pay type. */
export function payAmountField(p: Pick<PayPerson, "pay_type" | "rate"> & { pay?: { per_job_mode?: string; per_job_amount?: number | null; per_job_percent?: number | null; salary_amount?: number | null } }): { label: string; value: string } {
  const pay = p.pay || {};
  if (p.pay_type === "salary") return { label: "Salary for a pay period", value: pay.salary_amount != null ? Number(pay.salary_amount).toFixed(2) : "" };
  if (p.pay_type === "per_job") {
    return pay.per_job_mode === "percent"
      ? { label: "Percent of each job's invoice", value: pay.per_job_percent != null ? String(Number(pay.per_job_percent)) : "" }
      : { label: "Amount per finished job", value: pay.per_job_amount != null ? Number(pay.per_job_amount).toFixed(2) : "" };
  }
  return { label: "Hourly rate", value: p.rate != null ? p.rate.toFixed(2) : "" };
}

/** The fixed rules card on Pay period settings (screen 6). */
export const HOURS_RULES: Array<[string, string]> = [
  ["1. Hours logged on the job", "Counted"],
  ["2. Else the job's start and finish times", "Counted, unless over 12 hours"],
  ["3. Else the scheduled time", "Only when you click \"Use\""],
  ["A worker taken off the job", "Not counted"],
  ["A job's day", "Start day, else finish day, else scheduled day"],
];

/** Money, or "Hidden" when the business has not let its consultant see pay. */
export const moneyOrHidden = (n: number | null | undefined, hidden?: boolean) => (hidden ? "Hidden" : money(n));

export function money(n: number | null | undefined): string {
  const v = Math.round(Number(n ?? 0) * 100) / 100;
  return `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export const hrs = (n: number | null | undefined) => Number(n ?? 0).toFixed(2);

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Mon 2 Nov" from YYYY-MM-DD. */
export function dayWords(d: string | null | undefined): string {
  if (!d) return "";
  const [y, m, dd] = d.split("-").map(Number);
  return `${DOW[new Date(Date.UTC(y, m - 1, dd, 12)).getUTCDay()]} ${dd} ${MON[m - 1]}`;
}
/** "18 Nov" */
export function shortDay(d: string | null | undefined): string {
  if (!d) return "";
  const [, m, dd] = d.split("-").map(Number);
  return `${dd} ${MON[m - 1]}`;
}
/** "16 Nov 2026" from an instant. */
export function dateWords(at: string | null | undefined): string {
  if (!at) return "";
  const d = new Date(at);
  return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
}

/** The status pill: "Open" or "Paid $640.00, 18 Nov". */
export function statusWords(p: Pick<PayPerson, "status" | "payment">): string {
  return p.status === "paid" && p.payment ? `Paid ${money(p.payment.amount)}, ${shortDay(p.payment.paid_on)}` : "Open";
}
export const needsLookWords = (n: number) => (n === 1 ? "1 line needs a look" : `${n} lines need a look`);
export const jobLabel = (l: Pick<PayLine, "job_number" | "title">) => [l.job_number, l.title].filter(Boolean).join(" ");

/** The "Let me know" banner after pressing it (screen 5). */
export function onListWords(i: { email?: string; asked_by?: string | null; asked_at?: string }): string {
  const who = i.asked_by ? ` by ${i.asked_by}` : "";
  return `We'll email ${i.email || "you"} when STELLA Payroll is ready. Asked ${dateWords(i.asked_at)}${who}.`;
}

/** Side by side rows for the bank check table: recorded on the left, bank lines on the right. */
export function sideBySide(side: BankSide): Array<{ left?: BankSide["recorded"][number]; right?: BankSide["lines"][number] }> {
  const n = Math.max(side.recorded.length, side.lines.length);
  return Array.from({ length: n }, (_, i) => ({ left: side.recorded[i], right: side.lines[i] }));
}
export const recordedWords = (r: BankSide["recorded"][number]) => `${r.name}, ${shortDay(r.paid_on)}, ${r.method_words.toLowerCase()}`;
export const bankLineWords = (l: BankSide["lines"][number]) => `${shortDay(l.posted_date)} · ${l.description}${l.moved_in ? " (moved here by hand)" : ""}`;

/** The default "You paid" amount in the record dialog: the estimate, else blank. */
export const defaultPaid = (p: PayPerson) => (p.payment ? p.payment.amount.toFixed(2) : p.estimated != null ? p.estimated.toFixed(2) : "");

/** The "Do they add up?" heading names both periods: what was recorded for the run's period, and the bank dates it is compared with (pay leaves the bank after the period ends). PURE. */
export function addsUpHeading(check: Pick<BankCheck, "period" | "bank_period">): string {
  return `Do they add up? Recorded for ${check.period.label}, next to the bank lines dated ${check.bank_period.label} (pay for a period leaves the bank after it ends)`;
}
