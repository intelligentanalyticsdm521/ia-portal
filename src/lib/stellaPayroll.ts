// lib/stellaPayroll.ts - STELLA Payroll on Check: the words, the types and the small rules the screens share.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html, approved by Brandon 7 Dec 2026 ("payroll
// mockup approved. Proceed with your recommendations"), built row for row. The words are the
// mockup's. The data is oliver-api routes/stellaPayrollAddon.js (/ledger/payroll/stella) and
// routes/payEstimate.js (/pay-estimate/payroll-draft).
//
// What waits for Check (nothing here calls Check): the bank and tax setup (Company Onboard), each
// person's own setup (Employee / Contractor Onboard), Check's tax numbers on Review and approve,
// approving, pay stubs, tax forms and filed forms. Until then each place says so in words.

export const PAYROLL_ROUTES = {
  run: "/app/services/stella_payroll_runs?view=run",
  people: "/app/services/stella_payroll_runs?view=people",
  taxes: "/app/services/stella_payroll_runs?view=taxes",
  runs: "/app/services/stella_payroll_runs",
  payEstimate: "/app/services/oliver_pay_estimate",
  planPricing: "/app/settings/plan-pricing",
  draft: (id: string) => `/app/services/stella_payroll_runs?view=run&draft=${encodeURIComponent(id)}`,
} as const;

/** The views of the Payroll runs address (no new catalog page: the rows share stella_payroll_runs' plan answer). */
export type PayrollView = "run" | "people" | "taxes";
export const payrollViewFrom = (v: string | null): PayrollView | null => (v === "run" || v === "people" || v === "taxes" ? v : null);

export const PAYROLL_WORDS = {
  footer: "Payroll services provided by Check",
  getHelp: "Get payroll help",
  // Plan & Pricing (screens 1 and 2)
  addonName: "STELLA Payroll",
  addonNew: "New",
  addonPrice: "$39 a month",
  addonPerPerson: "+ $6 for each person paid that month (employees and contractors).",
  addonBlurb: "Pay your team and contractors; taxes held back, paid and filed for you; W-2s and 1099-NECs. Every payroll posts to your books.",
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
  setupFoot: "Run payroll opens here when all five are done. Until then OLIVER's Pay estimate works as it does today.",
  bankTitle: "Bank account and payroll taxes",
  bankStep: "Step 2 of 5",
  backToSetup: "Back to setup",
  bankParts: ["Terms", "Company details", "Bank account", "Tax setup", "Filing authorization"],
  bankNext: "Next: Tax setup asks for your federal EIN and your state withholding and unemployment account numbers and rates. Filing authorization asks you to sign Form 8655 so taxes can be filed for you.",
  // People (screen 5)
  peopleTitle: "People",
  peopleSub: "From your OLIVER Team. Change names, pay type and rate in OLIVER > Team > Workers.",
  sendReminders: (n: number) => `Send reminders (${n})`,
  employees: "Employees (W-2)",
  contractors: "Contractors (1099)",
  peopleFoot: "What Check needs. Employees: date of birth, start date, home address, Social Security number, W-4, bank for direct deposit. Contractors: person or business, address, SSN or EIN, W-9.",
  neverStored: "IDA never stores Social Security numbers or bank account numbers; Check holds them.",
  personTabs: ["Pay stubs", "Tax forms", "Payroll details"] as const,
  // Pay estimate (screens 7 and 8)
  startPayroll: "Start payroll from these hours",
  startLead: "STELLA Payroll",
  startBody: "Check the hours, then start payroll; nothing is paid until you approve.",
  createDraft: "Create the draft",
  taxesNext: "Taxes are worked out by Check on the next screen.",
  beforeTaxes: "Before taxes",
  // Review and approve (screen 9)
  changeHours: "Change hours or pay",
  approve: "Approve payroll",
  deleteDraft: "Delete draft",
  theMoney: "The money",
  yourBank: "Your bank",
  inYourBooks: (d: string) => `In your books on ${d}`,
  workedOutByCheck: "Worked out by Check",
  // Taxes & forms (screen 17)
  taxesTitle: "Taxes & forms",
  taxesSub: "Check pays and files these for you.",
  openEftps: "Open EFTPS",
  letter: "A letter from the IRS or your state? Get payroll help: the specialists answer it.",
  // Get payroll help (screen 18)
  helpPayroll: "Payroll questions",
  helpPayrollBody: "Pay, taxes, forms, a tax letter, someone not paid. STELLA Payroll specialists answer.",
  helpAsk: "Ask a payroll question",
  helpQuick: ["Someone wasn't paid", "Wrong amount", "A tax letter came", "Change a payday"],
  helpApp: "Signing in, menus, your books",
  helpAppBody: "IDA support, or ask IDA.",
  helpContact: "Contact IDA support",
  helpAskIda: "Ask IDA",
  notConnected: "STELLA Payroll is not connected to Check yet. This opens once it is; nothing was sent and nothing was paid.",
} as const;

export interface SetupStep { key: string; n: number; title: string; done: boolean; words: string; action: string }
export interface PayrollOverviewData {
  on_sale: boolean;
  provider: { name: string; connected: boolean; line: string };
  addon: null | { status: "setting_up" | "on"; added_at: string; added_by_name: string | null; payday_offset_days: number; earlier_pay: "none" | "yes" | null; pay_schedule_confirmed: boolean; first_payday: string | null };
  today: string;
  setup?: { steps: SetupStep[]; all_done: boolean; done_count: number };
  first_payday?: string;
  schedule_words?: string;
  people?: { total: number; ready: number };
  draft?: null | { payroll_draft_id: string; status: string; pay_date: string; period_start: string };
}
export interface PayrollQuote {
  on_sale: boolean; today_cents: number; base_cents: number; per_person_cents: number; example_people: number;
  example_monthly_cents: number; stella_bill_after_cents: number | null;
  words: { nothing_now: string; next: string; example: string };
}
export interface PayrollPerson {
  worker_id: string; name: string; first_name: string; type: "employee" | "contractor"; pay_type: string; pay_words: string | null;
  status: "ready" | "paid_not_finished" | "blocked"; words: string; needs: string[]; needs_words: string | null;
  payment_method?: string; setup_link_sent_at: string | null; has_email: boolean; has_phone: boolean;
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
}
export interface DraftPlan {
  period: { start: string; end: string; label: string }; pay_date: string; debit_date: string; approve_by: string;
  title: string; sub: string; lines: DraftLine[];
  totals: { gross_employees: number; contractor_pay: number; reimbursements: number; before_taxes: number; employees: number; contractors: number; people: number };
  blockers: Array<{ kind: string; count: number; button: string; words: string }>;
  can_be_paid: string;
}
export interface ReviewData {
  draft: { payroll_draft_id: string; status: string; status_words: string; period_start: string; period_end: string; pay_date: string;
    approve_by: string | null; debit_date: string | null; created_on: string | null; approved_on: string | null; approved_by_name: string | null; lines: DraftLine[] };
  review: { taxes_known: boolean; gross_employees: number; employee_taxes: number | null; net_pay: number | null; contractor_pay: number; reimbursements: number;
    employer_taxes: number | null; before_taxes: number; total_cost: number | null; team_gets: number | null; leaves_bank: number;
    bank: null | { name: string; mask: string | null; current: number; as_of: string | null; after: number; enough: boolean; taxes_left_out: boolean } };
  taxes_note: string | null;
  people_words: string;
  can_be_paid: string;
  books: { rows: Array<{ code: string; name: string; debit: number | null; credit: number | null }>; balanced: boolean; date: string };
  steps: Array<{ key: string; title: string; words: string; done: boolean }>;
}
export interface TaxesData {
  last_payday: null | { pay_date: string; employee_taxes: number | null; employer_taxes: number | null };
  coming_up: Array<{ key: string; title: string; due: string; due_words: string; words: string }>;
  filed_forms: unknown[] | null; filed_note: string | null; irs_words: string; eftps_url: string; outside_words: string;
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
/** "$39" for a whole-dollar price (the mockup's confirm window), else "$39.50". */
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
