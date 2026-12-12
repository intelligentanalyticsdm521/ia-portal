/**
 * payrollRuns - the pure half of ARGUS payroll connections (approved by Brandon 16 Nov 2026, all 14
 * Recommended answers; walks/MOCKUP_ARGUS_PAYROLL_CONNECTIONS_2026-11-16.html, scope
 * SCOPE_ARGUS_PAYROLL_INTEGRATIONS_2026-11-16). Brandon's later change: the runs live in STELLA's own
 * Payroll section (STELLA > Payroll > Payroll runs, beside Pay estimate), not in Ledger.
 *
 * Every word an owner reads on the Payroll page (ARGUS > Connections > Integrations > Payroll), the
 * Integrations card, STELLA > Payroll > Payroll runs, one run, and the Inbox's payroll suggestion is
 * here, so the words are pinned by tests (test/payroll-connections-screens.test.mjs); the pages are
 * layout. oliver-api routes/stellaPayroll.js and routes/stellaMatch.js answer the data.
 *
 * The Payroll page tells four states apart, as the QuickBooks card does (lib/quickbooksConnection.ts):
 *   not_set_up       IDA is waiting on Gusto's approval: Connect is greyed with the reason
 *   not_connected    Connect Gusto works
 *   connected        a green Connected
 *   needs_reconnect  amber with Reconnect Gusto; never a green tick over a dead connection
 */

import { localDayIso } from "./localDay";

export type ConnectionState = "not_set_up" | "not_connected" | "connected" | "needs_reconnect";

/**
 * Who is looking (oliver-api lib/stellaPayroll.js payrollViewer). A consultant working in the business
 * follows the Pay estimate's rule (Brandon 16 Nov 2026), through the SAME switch, "Let my consultant
 * see pay" (Settings > OLIVER > Team Access): always read only; with it off every amount arrives as
 * null and shows "Hidden", with PAY_HIDDEN_NOTE.
 */
export interface PayrollViewer { consultant: boolean; pay_hidden: boolean; can_write: boolean }
export const OWNER_VIEWER: PayrollViewer = Object.freeze({ consultant: false, pay_hidden: false, can_write: true });
/** The Pay estimate's own words (lib/payEstimate.ts PAY_WORDS.payHidden), so the switch reads the same everywhere. */
export const PAY_HIDDEN_NOTE = "Pay amounts are hidden. This business has not let its consultant see pay; the owner can turn it on in Settings > OLIVER > Team Access.";
export const CONSULTANT_READ_ONLY_NOTE = "Read only: you are working in this business as its consultant. Importing, posting and matching payroll is for the business's own team.";
export const HIDDEN = "Hidden";
export type RunStatus = "ready" | "posted" | "reversed" | "skipped";
export type PayrollPart = "net" | "tax" | "net_and_tax" | "deductions" | "other";

export interface PayrollConnection {
  provider: string;
  label: string;
  configured: boolean;
  state: ConnectionState;
  not_set_up_reason: string | null;
  company_name: string | null;
  environment: string | null;
  connected_at: string | null;
  last_sync_at: string | null;
  last_error: string | null;
}

export interface AccountPick { coa_account_id: string | null; code: string | null; name: string | null; default_code: string; is_default: boolean }
export type AccountSlot = "wages" | "taxes" | "benefits" | "reimbursements" | "liabilities";

export interface PayrollOverview {
  year: number;
  connections: PayrollConnection[];
  other_services: { key: string; label: string; asked: boolean }[];
  accounts: Record<AccountSlot, AccountPick>;
  bank: { coa_account_id: string; code: string | null; name: string | null } | null;
  missing_accounts: AccountSlot[];
  totals: { gross_pay: number; employer_taxes: number; still_owed: number; waiting: number; runs_this_year: number };
  waiting: { payroll_run_id: string; pay_date: string; hand_booked: number }[];
  last_source: string | null;
  viewer?: PayrollViewer;
}

export interface RunTotals {
  gross: number; employee_taxes: number; employer_taxes: number; employee_deductions: number;
  employer_contributions: number; reimbursements: number; net_pay: number; total_cost: number; liability: number;
  net_debit: number; tax_debit: number; company_debit: number; kept_back: number; reconciles: boolean;
  /** The report's net pay already holds the reimbursements (oliver-api lib/stellaPayroll.js runTotals). */
  net_includes_reimbursements?: boolean;
}

export interface PayrollRun {
  payroll_run_id: string;
  provider: string;
  external_id?: string | null;
  source_label: string | null;
  status: RunStatus;
  pay_date: string;
  period_start: string | null;
  period_end: string | null;
  debit_date: string | null;
  gross_pay: number; employee_taxes: number; employer_taxes: number; employee_deductions: number;
  employer_contributions: number; reimbursements: number; net_pay: number;
  deduction_label: string | null;
  processed_at: string | null;
  posted_at: string | null;
  people?: number;
  totals: RunTotals;
  bank: { expected: number; matched: number; paid: number; still_owed: number };
  hand_booked?: number;
}

export interface BankLine {
  transaction_id: string; payroll_part: PayrollPart | null; amount: number; posted_date: string;
  description: string | null; settlement_name: string | null; settlement_code: string | null;
}

export interface RunPerson {
  payroll_run_line_id: string; payroll_person_id: string | null; display_name: string; hours: number | null;
  gross_pay: number; employee_taxes: number; employee_deductions: number; net_pay: number;
  email: string | null; oliver_worker_id: string | null; matched_by: "email" | "owner" | null; worker_name: string | null;
}

export interface RunDetail {
  run: PayrollRun;
  entry: { code: string | null; name: string | null; debit: number; credit: number; void?: boolean; preview?: boolean }[];
  bank_lines: BankLine[];
  hand_booked: { transaction_id: string; posted_date: string; description: string | null; amount: number; account_code: string | null; account_name: string | null }[];
  people: RunPerson[];
  pay_estimate_ready: boolean;
  viewer?: PayrollViewer;
}

export interface PayrollPerson {
  payroll_person_id: string; provider: string; display_name: string; email: string | null;
  oliver_worker_id: string | null; matched_by: "email" | "owner" | null; worker_name: string | null;
}

export interface PayrollSuggestion {
  payroll_run_id: string; pay_date: string; part: PayrollPart;
  employee_taxes: number; employer_taxes: number; net_debit: number; tax_debit: number;
}

// -- addresses ------------------------------------------------------------------------------------

/** ARGUS > Connections > Integrations > Payroll. */
export const PAYROLL_CONNECTION_ROUTE = "/app/services/argus/payroll";
/** STELLA > Payroll > Payroll runs (Brandon's later change: STELLA's own Payroll section). */
export const PAYROLL_RUNS_ROUTE = "/app/services/stella_payroll_runs";
export const PAYROLL_RUNS_KEY = "stella_payroll_runs";
/** The catalog keys the gates read: import on every STELLA plan; Gusto on Standard and up. */
export const PAYROLL_RUNS_FEATURE = "stella_payroll_runs";
export const PAYROLL_CONNECTION_FEATURE = "stella_payroll_connection";
export const runRoute = (id: string) => `${PAYROLL_RUNS_ROUTE}?run=${encodeURIComponent(id)}`;

// -- numbers and dates ----------------------------------------------------------------------------

export function money(n: number | null | undefined): string {
  // null is an amount the server took out (a consultant without "Let my consultant see pay").
  if (n === null) return HIDDEN;
  const v = Number(n || 0);
  const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${v < 0 ? "-" : ""}$${s}`;
}

/** "+$98.00" / "-$12.00" / "$0.00" for the Difference column. */
export function signedMoney(n: number): string {
  const c = Math.round(Number(n || 0) * 100);
  if (c === 0) return "$0.00";
  return `${c > 0 ? "+" : "-"}${money(Math.abs(c) / 100)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parts = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) } : null;
};
/** The owner's own day for a stored time: a timestamp is read on the browser's clock, not cut at its UTC date
 * (a run posted at 6 PM Central read "8 Dec" on 7 Dec, 7 Dec 2026); a plain date stays as it is. PURE. */
export function ownerDay(stamp: string | Date): string {
  const s = stamp instanceof Date ? stamp.toISOString() : String(stamp);
  if (!/T\d/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s.slice(0, 10) : localDayIso(d);
}

/** "13 Nov 2026". */
export function dayMonthYear(iso: string | null | undefined): string {
  const p = parts(iso);
  return p ? `${p.d} ${MONTHS[p.mo - 1]} ${p.y}` : "";
}
/** "13 Nov". */
export function dayMonth(iso: string | null | undefined): string {
  const p = parts(iso);
  return p ? `${p.d} ${MONTHS[p.mo - 1]}` : "";
}
/** "10 to 23 Nov" (same month), "27 Oct to 9 Nov", with the year when asked: "27 Oct to 9 Nov 2026". */
export function periodWords(start: string | null | undefined, end: string | null | undefined, withYear = false): string {
  const a = parts(start), b = parts(end);
  if (!a && !b) return "";
  if (!a || !b) return withYear ? dayMonthYear(start || end) : dayMonth(start || end);
  const tail = withYear ? ` ${b.y}` : "";
  if (a.y === b.y && a.mo === b.mo) return `${a.d} to ${b.d} ${MONTHS[b.mo - 1]}${tail}`;
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.mo - 1]} ${a.y} to ${b.d} ${MONTHS[b.mo - 1]}${tail || ` ${b.y}`}`;
  return `${a.d} ${MONTHS[a.mo - 1]} to ${b.d} ${MONTHS[b.mo - 1]}${tail}`;
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Today 9:15 AM", else "13 Nov 9:15 AM". */
export function checkedWords(at: string | null | undefined, now: Date = new Date()): string {
  if (!at) return "Not yet";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "Not yet";
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  return sameDay ? `Today ${time}` : `${d.getDate()} ${MONTHS[d.getMonth()]} ${time}`;
}

const todayIso = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

// -- the Integrations card (screen 1; its label and sentence are lib/argusSettings.ts CONNECTIONS_CARDS) --

/** The card's state line: "✓ Connected: Gusto", the amber reconnect line, or nothing. */
export function cardStateWords(connections: PayrollConnection[] | null | undefined): { text: string; tone: "ok" | "warn" } | null {
  const c = (connections || []).find((x) => x.state === "connected" || x.state === "needs_reconnect");
  if (!c) return null;
  return c.state === "connected" ? { text: `✓ Connected: ${c.label}`, tone: "ok" } : { text: `Needs reconnect: ${c.label}`, tone: "warn" };
}

// -- the Payroll page (screens 2 and 3) -----------------------------------------------------------

export const PAYROLL_PAGE = Object.freeze({
  back: "Integrations",
  title: "Payroll",
  intro: "IDA reads your payroll runs and posts them to STELLA. Read only: nothing in your payroll service changes, and IDA never pays anyone.",
  chooseTitle: "Which payroll service do you use?",
  chooseSub: "Pick one. You can switch later; runs already in your books stay.",
  gustoSentence: "Sign in to Gusto and pick your company. New runs post on their own. About a minute.",
  connect: (label: string) => `Connect ${label}`,
  importTitle: "Any payroll service: import a payroll report",
  importSentence: "Download the payroll report from your payroll service (CSV or Excel) and drop it here. Works with ADP, Paychex, QuickBooks Payroll, OnPay, Rippling, Square Payroll and others.",
  importButton: "Import a report",
  othersTitle: "ADP RUN, Paychex Flex, QuickBooks Payroll, OnPay, Rippling, Square Payroll",
  othersSentence: "Not connected automatically yet. Tell us which one you use and we will let you know when it is ready. Until then, import the report.",
  tellUs: "Tell us I use this",
  told: (label: string) => `We will let you know when ${label} is ready.`,
  notSetUpFallback: "Gusto is not set up yet: IDA is waiting on Gusto's approval. Import a report until then.",
  connectNeeds: (needs: string) => `The automatic Gusto connection needs ${needs}. Import a report on any plan.`,
  connectedTitle: (label: string) => `Payroll: ${label}`,
  connectedSub: (label: string) => `Each payroll run posts to STELLA on its pay date: wages, employer taxes, and what you owe until the bank debits clear it. One direction only: nothing in IDA changes anything in ${label}.`,
  connectedPill: "✓ Connected",
  reconnectPill: "Needs reconnect",
  companyLabel: (label: string) => `${label} company`,
  runsRead: "Runs read",
  runsReadWords: (n: number) => `${n} this year`,
  lastChecked: "Last checked",
  paidFrom: "Payroll is paid from",
  checkNow: "↻ Check now",
  disconnect: "Disconnect",
  reconnect: (label: string) => `Reconnect ${label}`,
  accountsTitle: "Where each run posts",
  accountsSub: "From your STELLA chart of accounts. Change one and the runs post again with it.",
  peopleTitle: "People",
  peopleSub: "Linked to your OLIVER workers by email. Link the rest once.",
  peopleIn: (label: string) => `In ${label}`,
  oliverWorker: "OLIVER worker",
  byEmail: "by email",
  linkToWorker: "Link to a worker",
  addToTeam: "Add to OLIVER Team",
  officeStaff: "Office staff can stay unlinked.",
  showReads: "Show what IDA reads",
  hideReads: "Hide what IDA reads",
  readFrom: (label: string) => `Read from ${label}`,
  neverRead: "Never read, never sent",
  noStella: "Payroll runs post to STELLA. Add STELLA to this business (any plan, Free included) to bring payroll in.",
});

export const SLOT_ORDER: readonly AccountSlot[] = Object.freeze(["wages", "taxes", "benefits", "reimbursements", "liabilities"]);
export const SLOT_LABEL: Readonly<Record<AccountSlot, string>> = Object.freeze({
  wages: "Gross pay",
  taxes: "Employer taxes",
  benefits: "Employer benefits",
  reimbursements: "Reimbursements",
  liabilities: "Owed until paid",
});

/** What IDA reads, and what it never reads or sends (the collapsed list, screen 3). */
export function readsList(label: string): { reads: string[]; never: string[] } {
  return {
    reads: [
      "Each payroll run: pay date, pay period, gross pay, employee and employer taxes, deductions, benefits, reimbursements, net pay",
      "Each person on the run: name, work email, their own amounts",
      "When a run is processed, paid, changed or reversed",
    ],
    never: [
      "Social Security numbers, bank account numbers, home addresses",
      `Anything from IDA back into ${label}: it only ever goes one way`,
      "IDA never starts, changes or pays a payroll",
    ],
  };
}

/** The amber words of a connection that stopped working (never a green tick over it). */
export function reconnectWords(c: PayrollConnection): string {
  const company = c.company_name || "your company";
  const since = c.last_sync_at ? ` on ${dayMonth(ownerDay(c.last_sync_at))}` : "";
  const why = c.last_error ? `: ${c.last_error.replace(/\.$/, "")}` : "";
  return `${c.label} stopped answering for ${company}${since}${why}. Reconnect to keep runs coming in. Nothing already in your books changes.`;
}

/** "Luis Ortega" + "by email" for a linked person, or null when not linked. */
export function linkWords(p: { worker_name: string | null; matched_by: string | null; oliver_worker_id: string | null }): { name: string; how: string | null } | null {
  if (!p.oliver_worker_id) return null;
  return { name: p.worker_name || "OLIVER worker", how: p.matched_by === "email" ? PAYROLL_PAGE.byEmail : null };
}

// -- STELLA > Payroll > Payroll runs (screen 4) ---------------------------------------------------

export const RUNS_PAGE = Object.freeze({
  title: "Payroll runs",
  connectionLink: "Payroll connection",
  importButton: "Import a report",
  grossTile: (y: number) => `Gross pay, ${y}`,
  taxesTile: (y: number) => `Employer taxes, ${y}`,
  owedTile: "Still owed (2300)",
  waitingTile: "Waiting for you",
  review: "Review",
  filters: [
    { key: "all", label: "All" },
    { key: "posted", label: "Posted" },
    { key: "ready", label: "Ready to post" },
    { key: "bank_not_matched", label: "Bank not matched" },
  ] as const,
  columns: ["Pay date", "Pay period", "People", "Gross pay", "Employer taxes", "Total cost", "Books", "Bank"] as const,
  empty: "No payroll runs yet. Import your payroll service's report, or connect Gusto under ARGUS > Connections > Integrations > Payroll.",
});

/** The subtitle: where the runs come from and when they were last read. */
export function runsSubtitle(connections: PayrollConnection[] | null | undefined, lastSource: string | null, now: Date = new Date()): string {
  const c = (connections || []).find((x) => x.state === "connected" || x.state === "needs_reconnect");
  if (c) return `From ${c.label}, checked ${checkedWords(c.last_sync_at, now).replace(/^Today/, "today")}.`;
  if (lastSource) return `From your ${lastSource} reports.`;
  return "From your payroll service's reports.";
}

/** "1 run" / "3 runs". */
export const runsWords = (n: number) => plural(n, "run");

/**
 * The blue note over the table: the runs waiting for the owner, and the bank lines already booked by
 * hand that "Post and match" uses instead of adding the wages twice (question 8).
 */
export function waitingNote(waiting: { hand_booked: number }[], connected: boolean): { lead: string; rest: string | null } | null {
  const n = waiting.length;
  if (!n) return null;
  const lead = connected
    ? `${plural(n, "run")} from before you connected ${n === 1 ? "is" : "are"} ready to post.`
    : `${plural(n, "run")} ${n === 1 ? "is" : "are"} ready to post.`;
  const lines = waiting.reduce((s, w) => s + Number(w.hand_booked || 0), 0);
  const rest = lines
    ? `${plural(lines, "bank line")} from ${n === 1 ? "that pay date are" : "those pay dates are"} already booked to Wages & Salaries; "Post and match" uses them instead of adding the wages twice.`
    : null;
  return { lead, rest };
}

/** The Books column: "Posted, dated 27 Nov" for a run whose pay date is still ahead. */
export function booksWords(run: Pick<PayrollRun, "status" | "pay_date">, now: Date = new Date()): { text: string; tone: "ok" | "warn" | "plain" } {
  if (run.status === "posted") {
    return run.pay_date > todayIso(now) ? { text: `Posted, dated ${dayMonth(run.pay_date)}`, tone: "ok" } : { text: "Posted", tone: "ok" };
  }
  if (run.status === "ready") return { text: "Ready to post", tone: "warn" };
  if (run.status === "reversed") return { text: "Reversed", tone: "plain" };
  return { text: "Left out", tone: "plain" };
}

/** The Bank column (and the phone card's shorter form). */
export function bankWords(run: Pick<PayrollRun, "status" | "pay_date" | "debit_date" | "bank" | "hand_booked">, now: Date = new Date(), short = false): { text: string; tone: "ok" | "wait" | "faint" } {
  if (run.status === "ready") {
    const n = Number(run.hand_booked || 0);
    return n ? { text: short ? `${plural(n, "line")} by hand` : `${plural(n, "line")} booked by hand`, tone: "faint" } : { text: "Not in your books yet", tone: "faint" };
  }
  if (run.status !== "posted") return { text: "", tone: "faint" };
  const { expected, matched } = run.bank;
  const due = run.debit_date || run.pay_date;
  if (matched === 0 && due >= todayIso(now)) return { text: `Debit due ${dayMonth(due)}`, tone: "faint" };
  if (!expected) return { text: short ? "Bank: nothing to match" : "Nothing to match", tone: "faint" };
  return { text: short ? `Bank ${matched} of ${expected}` : `${matched} of ${expected} matched`, tone: matched >= expected ? "ok" : "wait" };
}

/** A paper extra check or final pay IDA posted as a run (provider "ida", external id extra_check:<id>): it has no pay
 *  period, so the list says "Extra check" or "Final pay" in its place (mockup: "shows in Payroll runs as Extra check"). */
export function isExtraCheckRun(run: Pick<PayrollRun, "provider" | "source_label"> & { external_id?: string | null }): boolean {
  return run.provider === "ida" && /^extra_check:/i.test(String(run.external_id || ""));
}

/** The phone card's second line: "27 Oct to 9 Nov • 3 people". */
export function phoneLine(run: Pick<PayrollRun, "period_start" | "period_end" | "people"> & Partial<Pick<PayrollRun, "provider" | "source_label" | "external_id">>): string {
  const p = run.provider && isExtraCheckRun(run as PayrollRun) ? run.source_label : periodWords(run.period_start, run.period_end);
  const n = Number(run.people || 0);
  return [p, n ? plural(n, "person", "people") : null].filter(Boolean).join(" • ");
}

// -- one run (screens 5 and 6) --------------------------------------------------------------------

export const RUN_PAGE = Object.freeze({
  title: (payDate: string) => `Payroll paid ${dayMonthYear(payDate)}`,
  inBooks: "In your books",
  account: "Account",
  debit: "Debit",
  credit: "Credit",
  balanced: "Balanced",
  paidFromBank: "Paid from the bank",
  matched: "matched",
  stillOwed: "still owed",
  notMatchedYet: "not matched yet",
  matchedNote: (owed: number) =>
    `Each matched line moves its amount off 2300; it is not counted as wages a second time.${owed > 0 ? ` The ${money(owed)} stays on 2300 until you record paying it.` : ""}`,
  recordPayment: (label: string) => `Record the ${label} payment`,
  peopleTitle: "People on this run",
  peopleColumns: ["Person", "Hours", "Gross", "Taxes withheld", "Deductions", "Net pay"] as const,
  estimateColumns: ["Pay estimate", "Difference"] as const,
  oliverWorker: "OLIVER worker",
  /** Under the payroll name: "OLIVER worker" (the mockup) when the names match, "OLIVER worker: Marcus Webb" when the
   *  payroll service calls the person something else (walk 18 Nov 2026: "Test Crew One" linked to Marcus Webb). */
  linkedTo: (displayName: string, workerName: string | null): string => {
    const w = (workerName || "").trim();
    return w && w.toLowerCase() !== String(displayName || "").trim().toLowerCase() ? `OLIVER worker: ${w}` : "OLIVER worker";
  },
  notLinked: "Not linked to a worker",
  noEstimate: "No estimate",
  // screen 6
  notInBooks: "Not in your books yet.",
  handBookedWarn: (gross: number) => `You already booked these bank lines by hand. Posting the run on top of them would put ${money(gross)} of wages in your books twice.`,
  handColumns: ["Bank line", "Booked to today", "Amount", "After \"Post and match\""] as const,
  afterMatch: "Matched to this run",
  postAndMatch: "Post and match",
  postWithout: "Post without matching",
  leaveOut: "Leave it out of my books",
  post: "Post",
  back: "Payroll runs",
});

/** The run's subtitle: "Pay period 27 Oct to 9 Nov 2026. From Gusto. Posted 11 Nov when Gusto processed it." */
export function runSubtitle(run: Pick<PayrollRun, "period_start" | "period_end" | "provider" | "source_label" | "status" | "posted_at" | "processed_at">): string {
  const bits: string[] = [];
  const p = periodWords(run.period_start, run.period_end, true);
  if (p) bits.push(`Pay period ${p}.`);
  const label = run.source_label || (run.provider === "gusto" ? "Gusto" : "your payroll report");
  bits.push(run.provider === "import" ? `From ${label} (an imported report).` : `From ${label}.`);
  if (run.status === "posted") {
    const when = run.processed_at || run.posted_at;
    const day = when ? dayMonth(ownerDay(when)) : "";
    if (run.provider !== "import" && run.processed_at) bits.push(`Posted ${day} when ${label} processed it.`);
    else if (day) bits.push(`Posted ${day}.`);
  }
  if (run.status === "reversed") bits.push(`${label} reversed it, so its entry is void and it is out of your books.`);
  if (run.status === "skipped") bits.push("Left out of your books.");
  return bits.join(" ");
}

/** The ready run's subtitle: "Gross $6,000.00, employer taxes $570.00, total cost $6,570.00. Not in your books yet." */
export function readySubtitle(t: RunTotals): string {
  return `Gross ${money(t.gross)}, employer taxes ${money(t.employer_taxes)}, total cost ${money(t.total_cost)}. ${RUN_PAGE.notInBooks}`;
}

/** "Gross $6,240.00 less employee taxes $1,123.20 and deductions $112.00 = net pay $5,004.80." */
export function formulaWords(t: RunTotals): string {
  // Walk 17 Nov 2026: a report whose net pay holds the reimbursements said "... = net pay $2,443.08"
  // where the sum is $2,418.08; the reimbursements are named when they are in net pay.
  const plus = t.net_includes_reimbursements && t.reimbursements ? `, plus reimbursements ${money(t.reimbursements)}` : "";
  return `Gross ${money(t.gross)} less employee taxes ${money(t.employee_taxes)} and deductions ${money(t.employee_deductions)}${plus} = net pay ${money(t.net_pay)}.`;
}

/** "11 Nov: GUSTO NET 1113 ••4410". */
export function bankLineLabel(l: Pick<BankLine, "posted_date" | "description">): string {
  return `${dayMonth(l.posted_date)}: ${l.description || "Bank line"}`;
}

/**
 * The rows of "Paid from the bank": each matched line, then what the service has not been seen to pay
 * (a net or tax debit not matched yet) and what stays owed (the deductions the owner pays).
 */
export function bankRows(run: Pick<PayrollRun, "totals" | "deduction_label" | "bank">, lines: BankLine[]): { label: string; amount: number; state: "matched" | "owed" | "waiting" }[] {
  const rows: { label: string; amount: number; state: "matched" | "owed" | "waiting" }[] = lines.map((l) => ({ label: bankLineLabel(l), amount: l.amount, state: "matched" }));
  const covered = new Set<string>();
  for (const l of lines) {
    if (l.payroll_part === "net_and_tax") { covered.add("net"); covered.add("tax"); } else if (l.payroll_part) covered.add(l.payroll_part);
  }
  const t = run.totals;
  if (t.net_debit > 0 && !covered.has("net")) rows.push({ label: "Net pay debit", amount: t.net_debit, state: "waiting" });
  if (t.tax_debit > 0 && !covered.has("tax")) rows.push({ label: "Taxes debit", amount: t.tax_debit, state: "waiting" });
  const owedDeductions = Math.max(0, Math.round((run.bank.still_owed - (covered.has("net") ? 0 : t.net_debit) - (covered.has("tax") ? 0 : t.tax_debit)) * 100) / 100);
  if (owedDeductions > 0) rows.push({ label: run.deduction_label ? `${run.deduction_label.trim()} deduction, paid by you` : "Deductions, paid by you", amount: owedDeductions, state: "owed" });
  return rows;
}

/** "401(k)" when the service named it, else "deductions" (as in "Record the deductions payment"). */
export const deductionLabel = (label: string | null | undefined) => (label && label.trim() ? label.trim() : "deductions");

/** The words under "Post and match": wages from the run, the lines clear 2300, the deductions stay owed. */
export function afterPostWords(t: RunTotals, handBooked: { amount: number }[]): string {
  const n = handBooked.length;
  const paid = handBooked.reduce((s, l) => s + Number(l.amount || 0), 0);
  const owed = Math.round((t.liability - paid) * 100) / 100;
  const lines = n === 2 ? "the two bank lines clear" : n === 1 ? "the bank line clears" : `the ${n} bank lines clear`;
  return `Wages and taxes then come from the run (with each person's amounts); ${lines} 2300 instead.${owed > 0 ? ` ${money(owed)} of deductions stays owed until you record paying it.` : ""}`;
}

/** The pay estimate's Difference for one person (gross paid less the estimate), or null when there is none. */
export function estimateDifference(gross: number, estimate: number | null | undefined): number | null {
  if (estimate === null || estimate === undefined) return null;
  return Math.round((Number(gross) - Number(estimate)) * 100) / 100;
}

// -- the Inbox suggestion (screen 7) --------------------------------------------------------------

export const SUGGESTION = Object.freeze({ match: "Match to payroll", notThis: "Not this" });

/** "This looks like your payroll paid 30 Oct 2026" + "(taxes debit: employee $1,064.60 + employer $577.60 = $1,642.20)". */
export function suggestionWords(s: PayrollSuggestion, amount: number): { lead: string; detail: string } {
  const lead = `This looks like your payroll paid ${dayMonthYear(s.pay_date)}`;
  let detail: string;
  if (s.part === "tax") detail = `(taxes debit: employee ${money(s.employee_taxes)} + employer ${money(s.employer_taxes)} = ${money(s.tax_debit)})`;
  else if (s.part === "net") detail = `(net pay debit: ${money(s.net_debit)})`;
  else if (s.part === "net_and_tax") detail = `(net pay ${money(s.net_debit)} + taxes ${money(s.tax_debit)} = ${money(amount)})`;
  else detail = `(deductions you pay: ${money(amount)})`;
  return { lead, detail };
}

/** The Match panel's title once a line is matched to a run. */
export function payrollMatchedTitle(payDate: string, part: PayrollPart | null): string {
  const what = part === "net" ? "net pay" : part === "tax" ? "payroll taxes" : part === "net_and_tax" ? "net pay and payroll taxes" : part === "deductions" ? "deductions you paid" : "payroll";
  return `Matched to your payroll paid ${dayMonthYear(payDate)} (${what}): it clears Payroll Liabilities and is not counted as wages again.`;
}

// -- Import a report ------------------------------------------------------------------------------

export const IMPORT_WORDS = Object.freeze({
  title: "Import a payroll report",
  intro: "Download the payroll report from your payroll service as CSV or Excel, then choose it here. Nothing is added until you press Import.",
  where: [
    "Gusto: Reports, the payroll report (or a custom report broken down by employee), Download, CSV.",
    "ADP RUN: Reports > Payroll > Payroll Summary for the pay periods, Export to Excel.",
    "Any other service: its payroll register or summary as CSV or Excel. You say which column is which once.",
  ],
  choose: "Choose the file",
  serviceName: "Which payroll service is this from?",
  mapTitle: "Which column holds each amount?",
  mapSub: "We remember this for the next file with the same columns.",
  pickColumn: "Pick a column",
  preview: "Check it",
  import: "Import",
  cancel: "Cancel",
  will: { post: "Will post", ready: "Ready to post (bank lines already booked by hand)", skip: "Already imported" } as const,
  columns: ["Pay date", "Pay period", "People", "Gross pay", "Employer taxes", "Total cost", "What happens"] as const,
});

/** The fields the column picker asks for, required first. */
export const MAP_FIELDS: readonly { field: string; label: string; required: boolean }[] = Object.freeze([
  { field: "pay_date", label: "Check date (pay date)", required: true },
  { field: "gross_pay", label: "Gross pay", required: true },
  { field: "employee_taxes", label: "Employee taxes", required: true },
  { field: "employer_taxes", label: "Employer taxes", required: true },
  { field: "net_pay", label: "Net pay", required: true },
  { field: "employee_deductions", label: "Employee deductions", required: false },
  { field: "employer_contributions", label: "Employer contributions", required: false },
  { field: "reimbursements", label: "Reimbursements", required: false },
  { field: "name", label: "Employee name", required: false },
  { field: "email", label: "Work email", required: false },
  { field: "hours", label: "Hours", required: false },
  { field: "period_start", label: "Pay period start", required: false },
  { field: "period_end", label: "Pay period end", required: false },
]);

/** Is the picked mapping enough to read the file? */
export function mappingComplete(m: Record<string, string>): boolean {
  return MAP_FIELDS.filter((f) => f.required).every((f) => Boolean(m[f.field]));
}
