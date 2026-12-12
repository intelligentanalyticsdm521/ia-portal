// lib/stellaPayroll.ts - STELLA Payroll: the words, the types and the small rules the screens share.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html, approved by Brandon 7 Dec 2026 ("payroll
// mockup approved. Proceed with your recommendations"), built row for row. The words are the
// mockup's. The data is oliver-api routes/stellaPayrollAddon.js (/ledger/payroll/stella) and
// routes/payEstimate.js (/pay-estimate/payroll-draft).
//
// Check is DROPPED (decision D7, 7 Dec 2026): IDA AI provides payroll and works the taxes out with its own
// engine. Each person sets up their own pay (details, SSN, W-4s or W-9, bank) in the crew app's Pay area
// (decision D5). Still waiting: moving money (Plaid Transfer), deposits (EFTPS, Iowa) and filing; each place
// says so in words. Pay estimate folded into STELLA Payroll as "Start a payroll run" (decision D6).
//
// STELLA Payroll plans (mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, approved 7 Dec 2026, D15 + D16):
// three plans (Essentials, Growth, Authority), IDA's own bank and payroll tax setup, the Payroll Checker, faster
// deposits, the payroll review, the guided switch, extra checks and final pay. Their shapes and rules are in
// lib/stellaPayrollPlans.ts; the server sends those screens' words.
import type { OverviewPlanFields, ReviewPlanFields, PlanKey } from "./stellaPayrollPlans";

export const PAYROLL_ROUTES = {
  run: "/app/services/stella_payroll_runs?view=run",
  people: "/app/services/stella_payroll_runs?view=people",
  taxes: "/app/services/stella_payroll_runs?view=taxes",
  timeOff: "/app/services/stella_payroll_runs?view=time_off",
  runs: "/app/services/stella_payroll_runs",
  // Decision D6: the Pay estimate is STELLA Payroll's "Start a payroll run" (the old OLIVER address redirects here).
  payEstimate: "/app/services/stella_pay_estimate",
  startRun: "/app/services/stella_pay_estimate",
  planPricing: "/app/settings/plan-pricing",
  draft: (id: string) => `/app/services/stella_payroll_runs?view=run&draft=${encodeURIComponent(id)}`,
} as const;

/** The views of the Payroll runs address (no new catalog page: the rows share stella_payroll_runs' plan answer). */
// Time off (paid time off, mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 decision 1): Payroll > Time off is a view too.
// "setup" (Payroll setup menu row, Brandon 8 Dec 2026) opens the same screen as Run payroll: the setup steps while setup is not finished.
export type PayrollView = "run" | "setup" | "people" | "taxes" | "review" | "time_off";
export const payrollViewFrom = (v: string | null): PayrollView | null => (v === "run" || v === "setup" || v === "people" || v === "taxes" || v === "review" || v === "time_off" ? v : null);

/** The Payroll pages as the Ledger & Reporting Dashboard's Payroll card lists them: the menu's own rows and words, in the menu's order (so one click lands on any of them). PURE. */
export function payrollDashboardLinks(d: Pick<PayrollOverviewData, "addon" | "setup" | "plan"> | null | undefined): Array<{ label: string; to: string }> {
  if (!d?.addon) return [];
  const rows: Array<{ label: string; to: string }> = [{ label: "Start a payroll run", to: PAYROLL_ROUTES.payEstimate }];
  if (d.setup?.all_done === false) rows.push({ label: "Payroll setup", to: `${PAYROLL_ROUTES.runs}?view=setup` });
  rows.push({ label: "Run payroll", to: PAYROLL_ROUTES.run });
  // Codex payroll r4 (9 Dec 2026): the extra check and the old payroll are one click from the Payroll landing, no draft run first.
  if (d.setup?.all_done !== false) rows.push({ label: "Extra check", to: `${PAYROLL_ROUTES.run}&extra=1` });
  if (d.plan?.key === "authority") rows.push({ label: "Bring in your old payroll", to: `${PAYROLL_ROUTES.run}&step=switch` });
  // Payroll r15 (Codex r14 effort): straight to the totals sheet of the first person still missing totals (the page picks who).
  if (d.plan?.key === "authority") rows.push({ label: "Enter last year's totals", to: `${PAYROLL_ROUTES.run}&step=switch&pane=found&totals=first` });
  rows.push({ label: "Payroll runs", to: PAYROLL_ROUTES.runs },
    { label: "People", to: PAYROLL_ROUTES.people }, { label: "Taxes & forms", to: PAYROLL_ROUTES.taxes }, { label: "Time off", to: PAYROLL_ROUTES.timeOff });
  if (d.plan?.key === "authority") rows.push({ label: "Payroll review", to: `${PAYROLL_ROUTES.runs}?view=review` });
  return rows;
}

/** The first person (matched to People) whose year so far has no totals yet: the one "Enter last year's totals" opens. PURE. */
export function firstMissingTotals<T extends { worker_id?: string | null; totals_lines?: ReadonlyArray<unknown> | null }>(people: ReadonlyArray<T>): T | null {
  return people.find((p) => p.worker_id && !p.totals_lines?.length) ?? null;
}

/** People > Pay earlier this year: the thirteen boxes in three short sections, each with its one-line help (Codex 8 Dec 2026). */
/** "What IDA needs" rows use one vocabulary, three words (payroll r11): Have it (read), Optional (helps IDA check, can skip), Need it (everything else). */
export const NEED_LEGEND = "Have it = IDA read it. Need it = upload before your first payroll; you can save now. Optional = only if you want it.";
export function needStatusWord(n: { status?: string; group?: string; blocks_save?: boolean }): "Have it" | "Need it" | "Optional" {
  if (n.status === "read") return "Have it";
  // A row that only offers to replace what IDA already has is Optional (r12); it is Need it only when saving is blocked without it.
  if (n.group === "replace") return n.blocks_save ? "Need it" : "Optional";
  return n.group === "optional" ? "Optional" : "Need it";
}
/** What a Need it row is for and the next step, in a few words (payroll r12). */
export const NEED_NEXT: Record<string, string> = {
  payroll_register: "Need it: each person's pay, for W-2s. Upload the payroll register.",
  ytd_summary: "Need it: year-to-date taxes for W-2s. Upload the year-to-date summary.",
};
export const NEED_NEXT_FALLBACK = "Need it: IDA uses it for your W-2s. Upload this report.";
export const OPENING_GROUPS: ReadonlyArray<{ title: string; words: string; fields: ReadonlyArray<readonly [string, string, string | null]> }> = [
  { title: "Pay and tax held back", words: "From the old payroll's year-to-date report.", fields: [
    ["gross_wages", "Gross wages", null], ["federal_income_tax", "Federal income tax withheld", null], ["social_security_tax", "Social security withheld", null],
    ["medicare_tax", "Medicare withheld", null], ["iowa_income_tax", "Iowa income tax withheld", null]] },
  { title: "Wages each tax is figured on", words: "Left blank, each is the same as gross wages.", fields: [
    ["social_security_wages", "Social security wages", null], ["medicare_wages", "Medicare wages", null], ["futa_wages", "FUTA wages", "Federal unemployment tax (FUTA) wages."],
    ["iowa_unemployment_wages", "Iowa unemployment wages", null]] },
  { title: "W-2 boxes and pay taken before tax", words: "Only if the report shows them.", fields: [
    ["federal_income_wages", "Federal taxable wages (W-2 box 1)", "Left blank, IDA uses gross wages less 401(k)."], ["iowa_income_wages", "Iowa wages (W-2 box 16)", "Left blank, IDA uses box 1."],
    ["retirement_401k", "401(k) taken from pay", null],
    ["futa_exempt_wages", "FUTA-exempt wages (section 125)", "Pay taken out before tax under a section 125 plan (for example health premiums). The federal unemployment tax does not count it. Leave blank if there is none."]] },
];

/** Payroll runs, top row: the open payroll (or the next payday) with its one button, so the owner never goes through Run payroll to find it. PURE. */
export function nextRunRow(d: Pick<PayrollOverviewData, "addon" | "setup" | "draft" | "next_payroll" | "first_payday"> | null | undefined): null | { title: string; sub: string | null; label: string; to: string; open: boolean } {
  if (!d?.addon || !d.setup?.all_done) return null;
  if (d.draft) return { title: `Payroll for ${longDay(d.draft.pay_date)}`, sub: "This payroll is waiting for you.", label: "Open it", to: PAYROLL_ROUTES.draft(d.draft.payroll_draft_id), open: true };
  return { title: d.next_payroll?.words || `Your next payday is ${longDay(d.first_payday)}.`, sub: null, label: PAYROLL_START_RUN, to: PAYROLL_ROUTES.payEstimate, open: false };
}
const PAYROLL_START_RUN = "Start a payroll run";

export const PAYROLL_WORDS = {
  footer: "Payroll services provided by IDA AI",
  startRunTitle: "Start a payroll run",
  startRunSub: "What each person earned this pay period, from their hours on your jobs and their rate. Look it over, then start payroll; nothing is paid until you approve.",
  getHelp: "Get payroll help",
  // Plan & Pricing (screens 1 and 2)
  addonName: "STELLA Payroll",
  addonNew: "New",
  addonPrice: "From $40 a month",
  addonBlurb: "IDA pays your team and contractors, pays and files your payroll taxes, and posts every payroll to your books. Three plans:",
  addButton: "Add STELLA Payroll",
  whatsIncluded: "What's included",
  notOnFree: "Not on Free",
  seePaidPlans: "See paid plans",
  comingSoon: "Coming soon",
  addedSettingUp: "Added · setting up",
  addedOn: "On",
  openSetup: "Open setup",
  openRunPayroll: "Open Run payroll",
  confirmTitle: "Add STELLA Payroll",
  confirmToday: "Today",
  confirmFromPayday: "From your first payday",
  confirmEachPerson: "Each person paid in a month",
  confirmAddAndSetUp: "Add and set up payroll",
  cancel: "Cancel",
  included: [
    "Pay employees (hourly, salary, per job) and contractors from your Pay estimate.",
    "Federal, state and local payroll taxes held back, paid and filed for you.",
    "W-2s and 1099-NECs filed and delivered each January.",
    "Every payroll posts to your books and matches its own bank debit.",
    "Pay stubs for each person by text and email.",
  ],
  // Run payroll / setup (screen 3)
  setupTitle: "Set up payroll",
  setupSub: "Five steps. You can leave and come back; what you entered is kept.",
  setupFoot: "Run payroll opens when your bank is linked and Form 8655 and the agreement are signed.",
  bankTitle: "Bank and payroll taxes",
  bankStep: "Step 2 of 5 · IDA pays your team and your payroll taxes from here.",
  backToSetup: "Back to setup",
  // People (screen 5)
  peopleTitle: "People",
  peopleSub: "From your OLIVER Team. Change names, pay type and rate in OLIVER > Team > Workers.",
  sendReminders: (n: number) => `Send reminders (${n})`,
  employees: "Employees (W-2)",
  contractors: "Contractors (1099)",
  peopleFoot: "What payroll needs. You add: date of birth, start date and home address (Payroll details). Each person adds in the crew app's Pay area: Social Security number, W-4 and Iowa W-4 (contractors: W-9) and their bank or paper check.",
  neverStored: "Social Security numbers are kept encrypted and only the last 4 digits ever show. Bank accounts are linked by the person signing in to their own bank; nobody sees the account number.",
  invite: "Invite to set up pay",
  inviteAgain: "Invite again",
  payOnly: "Office staff: the crew app shows Pay only",
  earlierPay: "Pay earlier this year",
  personTabs: ["Pay stubs", "Tax forms", "Payroll details"] as const,
  // Pay estimate (screens 7 and 8)
  startPayroll: "Start payroll from these hours",
  startLead: "STELLA Payroll",
  startBody: "Look over the hours, then start payroll; nothing is paid until you approve.",
  createDraft: "Create the draft",
  taxesNext: "IDA works out the taxes on the next screen.",
  beforeTaxes: "Before taxes",
  // Review and approve (screen 9)
  changeHours: "Change hours or pay",
  approve: "Approve payroll",
  deleteDraft: "Delete draft",
  theMoney: "The money",
  yourBank: "Your bank",
  inYourBooks: (d: string) => `In your books on ${d}`,
  workedOutByIda: "Worked out by IDA",
  // Taxes & forms (screen 17)
  taxesTitle: "Taxes & forms",
  taxesSub: "IDA pays and files these for you.",
  openEftps: "Enroll at EFTPS to view",
  letter: "A letter from the IRS or your state? Press Get payroll help: Ask IDA first, then IDA support.",
  // Get payroll help (screen 18)
  helpPayroll: "Payroll questions",
  helpPayrollBody: "Pay, taxes, forms, a tax letter, someone not paid. Ask IDA answers first, from your own payroll.",
  helpAsk: "Ask IDA",
  helpStillStuck: "Still stuck? Send it to IDA support",
  helpQuick: ["Someone wasn't paid", "Wrong amount", "A tax letter came", "Change a payday"],
  helpApp: "Signing in, menus, your books",
  helpAppBody: "IDA support, or ask IDA.",
  helpContact: "Contact IDA support",
  helpAskIda: "Ask IDA",
  notConnected: "Moving money and filing are not connected yet (bank transfers, IRS and Iowa deposits, tax forms). This opens once they are; nothing was sent and nothing was paid.",
} as const;

export interface SetupStep { key: string; n: number; title: string; done: boolean; words: string; action: string }
export interface PayrollOverviewData extends OverviewPlanFields {
  on_sale: boolean;
  provider: { name: string; connected: boolean; line: string };
  addon: null | { status: "setting_up" | "on"; added_at: string; added_by_name: string | null; payday_offset_days: number; earlier_pay: "none" | "yes" | null; switch_saved?: boolean; pay_schedule_confirmed: boolean; first_payday: string | null; iowa_ui_rate_percent?: number | null; plan?: PlanKey | null };
  today: string;
  setup?: { steps: SetupStep[]; all_done: boolean; done_count: number; foot_words?: string };
  first_payday?: string;
  schedule_words?: string;
  people?: { total: number; ready: number };
  draft?: null | { payroll_draft_id: string; status: string; pay_date: string; period_start: string };
}
export interface PayrollQuote {
  plan?: PlanKey; plan_name?: string; title?: string;
  on_sale: boolean; today_cents: number; base_cents: number; per_person_cents: number; example_people: number;
  example_monthly_cents: number; stella_bill_after_cents: number | null;
  words: { nothing_now: string; next: string; example?: string };
}
export interface PayrollPerson {
  worker_id: string; name: string; first_name: string; type: "employee" | "contractor"; pay_type: string; pay_words: string | null;
  status: "ready" | "paid_not_finished" | "blocked"; words: string; needs: string[]; needs_words: string | null;
  payment_method?: string; setup_link_sent_at: string | null; has_email: boolean; has_phone: boolean;
}
/** What the person did in the crew app's Pay area (never a number: the SSN shows masked). */
export interface PersonSetup {
  pay_only: boolean; invite_sent_at: string | null; invite_accepted_at: string | null; legal_name: string | null;
  tin_masked: string | null; tin_kind: "ssn" | "ein" | null;
  federal_w4: null | { form_year: number; signed_at: string }; iowa_w4: null | { form_year: number; signed_at: string }; w9: null | { form_year: number; signed_at: string };
  payment_method: "direct_deposit" | "paper_check" | null; bank_words: string | null; e_delivery: "electronic" | "paper" | null;
  opening: null | Record<string, number | string | null>; year: number;
  ytd: null | { social_security_wages: number; medicare_wages: number; futa_wages: number; iowa_unemployment_wages: number };
  crew_pay_words: string;
}
export interface PersonDetails {
  worker_id: string; type: string; birth_date: string | null; start_date: string | null;
  home_address_line1: string; home_city: string; home_state: string; home_postal_code: string;
  updated_at: string | null; updated_by_name: string | null;
}
export interface DraftLine {
  worker_id: string; display_name: string; worker_type: "employee" | "contractor"; pay_type: string;
  regular_hours: number; regular_rate: number | null; overtime_hours: number; overtime_rate: number | null;
  salary_amount: number; piece_amount: number; piece_jobs: number; hours_worked: number; bonus: number; reimbursement: number;
  other_pay: number; contractor_payment: number; gross_pay: number; total?: number; words?: string; estimated: number | null;
  employee_taxes?: number | null; employer_taxes?: number | null; net_pay?: number | null; payment_method: string | null;
  // Paid time off (mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 part 4 screen 1): approved time off and paid holidays on the line,
  // "Includes vacation 6.50 hr $156.00 (approved 28 Jun) · holiday 8.00 hr $192.00" (or why a holiday is not paid yet).
  pto_hours?: number; pto_amount?: number; holiday_hours?: number; holiday_amount?: number; time_off_words?: string | null;
}
export interface DraftPlan {
  period: { start: string; end: string; label: string }; pay_date: string; debit_date: string; approve_by: string;
  title: string; sub: string; lines: DraftLine[];
  totals: { gross_employees: number; contractor_pay: number; reimbursements: number; before_taxes: number; employees: number; contractors: number; people: number };
  blockers: Array<{ kind: string; count: number; button: string; words: string }>;
  can_be_paid: string;
}
export interface ReviewData extends ReviewPlanFields {
  draft: { payroll_draft_id: string; status: string; status_words: string; period_start: string; period_end: string; pay_date: string;
    approve_by: string | null; debit_date: string | null; created_on: string | null; approved_on: string | null; approved_by_name: string | null; lines: DraftLine[] };
  review: { taxes_known: boolean; gross_employees: number; employee_taxes: number | null; net_pay: number | null; contractor_pay: number; reimbursements: number;
    employer_taxes: number | null; before_taxes: number; total_cost: number | null; team_gets: number | null; leaves_bank: number;
    bank: null | { name: string; mask: string | null; current: number; as_of: string | null; after: number; enough: boolean; taxes_left_out: boolean } };
  taxes_note: string | null;
  tax_lines?: Array<{ key: string; words: string; amount: number }>;
  people_words: string;
  can_be_paid: string;
  books: { rows: Array<{ code: string; name: string; debit: number | null; credit: number | null }>; balanced: boolean; date: string };
  steps: Array<{ key: string; title: string; words: string; done: boolean }>;
}
export interface TaxesData {
  last_payday: null | { pay_date: string; employee_taxes: number | null; employer_taxes: number | null };
  coming_up: Array<{ key: string; title: string; due: string; due_words: string; words: string }>;
  filed_forms: unknown[] | null; filed_note: string | null; irs_words: string; eftps_url: string; outside_words: string;
  eftps_label?: string; eftps_words?: string; letter_words?: string;
}
/** What the Pay estimate's GET says about STELLA Payroll for the period on screen. */
export interface PayEstimatePayroll {
  state: "not_on_sale" | "can_add" | "setting_up" | "on";
  pay_date?: string; approve_by?: string; debit_date?: string; words?: string;
  draft?: null | { payroll_draft_id: string; status: string };
  blocked?: boolean; button?: string;
}

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const at = (d: string) => { const [y, m, dd] = d.slice(0, 10).split("-").map(Number); return { y, m, dd, w: new Date(Date.UTC(y, m - 1, dd, 12)).getUTCDay() }; };
/** "Fri 9 Apr 2027" */
export function longDay(d: string | null | undefined): string { if (!d) return ""; const x = at(d); return `${DOW[x.w]} ${x.dd} ${MON[x.m - 1]} ${x.y}`; }
/** "Wed 7 Apr" */
export function dayNoYear(d: string | null | undefined): string { if (!d) return ""; const x = at(d); return `${DOW[x.w]} ${x.dd} ${MON[x.m - 1]}`; }
/** "9 Apr" */
export function dayMonth(d: string | null | undefined): string { if (!d) return ""; const x = at(d); return `${x.dd} ${MON[x.m - 1]}`; }
export function money(n: number | null | undefined): string {
  const v = Math.round(Number(n ?? 0) * 100) / 100;
  return `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export const dollars = (cents: number | null | undefined) => money(Number(cents || 0) / 100);
/** "$65" for a whole-dollar price (the mockup's confirm window), else "$65.50". */
export const wholeDollars = (cents: number | null | undefined) => (Number(cents || 0) % 100 === 0 ? `$${(Number(cents || 0) / 100).toLocaleString("en-US")}` : dollars(cents));
/** "7,391.00" (the books table has no dollar sign, as the mockup). */
export const plain = (n: number | null | undefined) => (n == null ? "" : Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
/** "••4410" */
export const masked = (m: string | null | undefined) => (m ? `••${m}` : "");

/** The People page's two lists, in the mockup's order. */
export function splitPeople(people: PayrollPerson[]) {
  return { employees: people.filter((p) => p.type === "employee"), contractors: people.filter((p) => p.type === "contractor") };
}
/** "Hourly $32.00/hr · direct deposit" */
export function personLine(p: PayrollPerson): string {
  const kind = p.pay_type === "salary" ? "Salary" : p.pay_type === "per_job" ? "Per job" : "Hourly";
  const how = p.status === "ready" ? (p.payment_method === "paper_check" ? "paper check" : "direct deposit") : null;
  return [`${kind}${p.pay_words ? ` ${p.pay_words}` : ""}`, how, p.status !== "ready" ? p.needs_words : null].filter(Boolean).join(" · ");
}
export const statusTone = (s: PayrollPerson["status"]) => (s === "ready" ? "ok" : s === "blocked" ? "bad" : "warn");

/** The confirm window's lines (screen 2). `stellaMonthly` is the STELLA plan's monthly price, when known. */
export function confirmLines(q: PayrollQuote) {
  return [
    { k: PAYROLL_WORDS.confirmToday, v: dollars(q.today_cents) },
    { k: PAYROLL_WORDS.confirmFromPayday, v: `${wholeDollars(q.base_cents)} a month` },
    { k: PAYROLL_WORDS.confirmEachPerson, v: wholeDollars(q.per_person_cents) },
    ...(q.stella_bill_after_cents != null ? [{ k: `Your STELLA bill after that (${q.example_people} ${q.example_people === 1 ? "person" : "people"})`, v: `${dollars(q.stella_bill_after_cents)} a month`, total: true }] : []),
  ];
}
