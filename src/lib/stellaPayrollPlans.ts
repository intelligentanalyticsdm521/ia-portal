// lib/stellaPayrollPlans.ts - STELLA Payroll plans: the shapes the server sends and the few small rules the screens share.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, approved by Brandon 7 Dec 2026 (decisions D15 and D16),
// built row for row. The server (oliver-api /ledger/payroll/stella...) sends screen-ready words: the screens draw
// them and never re-word them. What is here: the types of each answer, the addresses, and pure helpers a test can run.
//
// Plans: Essentials $40 + $5, Growth $65 + $7, Authority $95 + $9 a person paid (D15).

export type PlanKey = "essentials" | "growth" | "authority";
export const PLAN_KEYS: readonly PlanKey[] = ["essentials", "growth", "authority"];
export type ItemStatus = "done" | "waiting" | "needs_you" | "done_by_ida";

export const PLAN_ROUTES = {
  bank: "/app/services/stella_payroll_runs?view=run&step=bank",
  bankItem: (item: string) => `/app/services/stella_payroll_runs?view=run&step=bank&item=${encodeURIComponent(item)}`,
  guidedSwitch: "/app/services/stella_payroll_runs?view=run&step=switch",
  review: "/app/services/stella_payroll_runs?view=review",
  forecasts: "/app/services/stella_payroll_runs?view=review&tab=forecasts",
  extraCheck: "/app/services/stella_payroll_runs?view=run&extra=1",
} as const;

/** Step 2's panes (the address's &item=): each of the owner's four rows opens its own. Iowa numbers share the unemployment pane. */
export type BankItem = "bank" | "sign" | "iowa_withholding" | "iowa_unemployment";
export function bankItemFrom(v: string | null): BankItem | null {
  if (v === "iowa_numbers") return "iowa_unemployment";
  return v === "bank" || v === "sign" || v === "iowa_withholding" || v === "iowa_unemployment" ? v : null;
}

/** The few words the portal owns (buttons the mockup names that no answer carries, and what shows before an answer arrives). */
export const PLAN_WORDS = {
  comparePlans: "Compare plans",
  changePlan: "Change plan",
  plansTitle: "STELLA Payroll plans",
  pickFirst: "Pick a plan to see your price.",
  picked: "Picked ✓",
  yourPlan: "Your plan",
  depositsLink: "How deposits and the penalty promise work",
  depositsTabs: ["When your team is paid", "Penalty promise"] as const,
  backToPlans: "Back to plans",
  // What shows on the row before the plans answer arrives (the mockup's own words).
  fromWords: "From $40 a month",
  blurb: "IDA pays your team and contractors, pays and files your payroll taxes, and posts every payroll to your books. Three plans:",
  rowLines: [
    { name: "Essentials", words: "$40 + $5 a person · everything to run payroll" },
    { name: "Growth", words: "$65 + $7 a person · + IDA Payroll Checker, next-day deposits" },
    { name: "Authority", words: "$95 + $9 a person · + same-day deposits, forecasts, quarterly review, guided switch" },
  ],
  personWords: "\"A person\" = each person paid that month, employees and contractors.",
  bankTitle: "Bank and payroll taxes",
  bankSub: "Step 2 of 5 · IDA pays your team and your payroll taxes from here.",
  back: "Back",
  copy: "Copy",
  copied: "Copied",
  sign: "Sign",
  save: "Save",
  looksRight: "Looks right",
  undoAnswer: "Change my answer",
  extraCheck: "Extra check",
  extraCheckReview: "Prepare check for review",
  notPaidYet: "Nothing is paid yet. You'll review the check before it's sent.",
  startRun: "Start a payroll run",
  payrollReview: "Payroll review",
  reviewTabs: ["Review", "Forecasts"] as const,
  recommendations: "Recommendations",
  forecastLegend: "Striped = forecast from your schedule.",
  booksAndBank: "Books and bank",
  nextQuestion: "Next question",
  lastDay: "Last day worked",
  finalPay: "Final pay",
  finalPayStarts: "Saving this starts their final pay: IDA works out what is owed through the last day, and you pick how it is paid, on the next payroll or now as an extra check. Nothing is paid until you approve it.",
  printStub: "Print the stub",
  saveBackToReview: "Save and back to review",
  turnBackOn: "Turn back on",
  pause: "Pause",
  stillStuck: "Still stuck? Send it to IDA support",
} as const;

export interface PlanPending { key: PlanKey; name: string; from: string; words: string }
export interface OverviewPlan {
  key: PlanKey; name: string; base_cents: number; per_person_cents: number; price_words: string;
  features: { checker: boolean; next_day: boolean; same_day: boolean; review: boolean; guided_switch: boolean };
  pending: PlanPending | null; support_words: string;
}
export interface BankTaxItem { key: string; n: number; title: string; words: string; status: ItemStatus; status_words: string; action: string | null }
export interface BankAndTaxes {
  items: BankTaxItem[]; done_count: number; waiting_count: number; needs_you_count: number; total: number;
  summary: string; required_done: boolean; unlock_words: string; eftps_url: string;
}
export interface FasterDeposits {
  title: string; on: boolean; status_words: string; lead: string;
  reserve: { title: string; words: string; amount: number | null; status: null | "requested" | "held" | "returning"; status_words: string | null; button: string | null };
  clean: { title: string; words: string; done: number; needed: number; progress_words: string };
}
export interface OverviewTiming {
  kind: "standard" | "next_day" | "same_day"; plan_kind: string; approve_banking_days: number; cutoff_words: string | null; words: string;
  faster: FasterDeposits | null;
}
export interface OverviewPlanFields {
  plan?: OverviewPlan | null;
  bank_and_taxes?: BankAndTaxes | null;
  timing?: OverviewTiming | null;
  next_payroll?: null | { pay_date: string; approve_by: string; words: string };
  support?: { first_words: string; then_words: string; reply_words: string };
  settings?: { pto_payout_on_final_pay: boolean | null };
}

// ── Plans (part 1) ───────────────────────────────────────────────────────────────────────────
export interface PlanCard {
  key: PlanKey; name: string; base_cents: number; per_person_cents: number; price_words: string; monthly_cents: number;
  you_words: string; lines: Array<{ bold: string | null; text: string }>; pick_label: string; change: null | "upgrade" | "downgrade";
  /** Contract gap (optional): the line under the cards once this plan is picked. The portal builds it when absent. */
  total_words?: string;
}
export interface PlansData {
  on_sale: boolean; people: number; sub: string; current: PlanKey | null; pending: PlanPending | null;
  plans: PlanCard[]; row_lines: Array<{ name: string; words: string }>; from_words: string; blurb: string; person_words: string; change_words: string;
  deposits: { title: string; rows: Array<{ plan: string; title: string; big: string; words: string }>; faster_words: string };
  penalty: { title: string; words: string; cap_words: string | null };
}
export interface PlanQuote {
  on_sale: boolean; today_cents: number; base_cents: number; per_person_cents: number; example_people: number;
  example_monthly_cents: number; stella_bill_after_cents: number | null; plan?: PlanKey; plan_name?: string; title?: string;
  words: { nothing_now: string; next: string; example?: string };
}

// ── Bank and payroll taxes (part 2) ──────────────────────────────────────────────────────────
export interface BankSynced { account_id: string; raw_plaid_item_id: string; name: string; mask: string | null; institution: string | null; words: string }
export interface BankData {
  title: string; sub: string; plaid: "plaid" | "not_here"; not_here_words: string | null;
  linked: null | { name: string; mask: string | null; institution: string | null; linked_at: string; words: string };
  synced: BankSynced[]; another: { title: string; words: string }; consent_words: string; statement_words: string;
}
export interface AuthorizationData {
  title: string; sub: string; rows: Array<{ k: string; v: string }>; view_form_label: string; form_path: string;
  terms_title: string; terms: string[];
  agreement: { version: string; title: string; read_label: string; sections: Array<{ title: string; body: string }> };
  signer: { name: string; title: string }; title_options: string[]; checkbox_words: string; business_name: string; record_words: string;
  can_sign: boolean; cannot_words: string | null;
  signed: null | { signer_name: string; signer_title: string; signed_at: string; signed_words: string; ip_address: string | null; fax_status: string | null; fax_words: string | null };
}
export interface IowaStep { n: number; text: string; copy: null | { label: string; value: string; sample: boolean } }
export interface IowaAccess {
  title: string; sub: string; status: ItemStatus; status_words: string; steps: IowaStep[]; open: { label: string; url: string };
  did_label: string; undo_label: string; did_words: string | null; not_ready_words: string | null;
  paper: { words: string; how_label: string; how_words: string };
}
export interface IowaNumberField { key: "withholding_permit" | "unemployment_account" | "rate_percent"; label: string; masked?: string | null; value?: number | null; hint: string }
export interface IowaData {
  withholding: IowaAccess; unemployment: IowaAccess;
  numbers: { saved: boolean; status: ItemStatus; status_words: string; fields: IowaNumberField[] };
}

// ── Payroll Checker and faster deposits (parts 3 and 4), on the draft ───────────────────────
export interface Finding {
  finding_id: string; rule: string; rule_label: string; headline: string; detail: string;
  answer: null | "looks_right" | "fix_it" | "fixed"; answer_words: string | null; fix: null | { label: string; route: string };
}
export interface CheckerData {
  state: "on" | "upsell" | "off"; upsell: null | { words: string; button: string }; title: string; answered_words: string;
  total: number; answered: number; left: number; findings: Finding[];
}
export interface FastBlock {
  title: string; words: string;
  choices: Array<{ n: number; key: "check_again" | "move_payday"; title: string; words: string; button: string }>;
  paydays: Array<{ pay_date: string; words: string }>;
  reserve: { words: string; button: string };
}
export interface ReviewPlanFields {
  plan?: { key: PlanKey; name: string };
  timing?: { kind: string; words: string; approve_by: string; approve_by_words: string };
  checker?: CheckerData;
  approve?: { label: string; blocked: boolean; blocked_words: string | null };
  fast_block?: FastBlock | null;
  final_pay?: Record<string, { label: string; words: string }>;
}
export interface DeductionRow { deduction_id: string; kind: string; name: string; amount_words: string; tax_words: string; status: "on" | "paused"; paused_words: string | null; this_payday: number | null }
export interface DeductionKind { key: string; label: string; tax_words: string; takes: "amount" | "percent" | "either" }
export interface Deductions { title: string; sub: string; can_edit: boolean; rows: DeductionRow[]; kinds: DeductionKind[] }
export interface ReserveData {
  title: string; rows: Array<{ k: string; v: string }>; notes: Array<{ title: string; words: string }>; amount: number | null;
  status: string | null; status_words: string | null; can_request: boolean; cannot_words: string | null; confirm_label: string;
  connected: boolean; not_connected_words: string | null;
}

// ── Payroll review and forecasts (part 5) ────────────────────────────────────────────────────
export interface LockedCard { title: string; words: string; button: string }
export interface Tile2 { big: string; small: string }
export interface ReviewReport {
  locked: boolean | LockedCard | null;
  /** Contract gap (optional): the contract names `locked` twice (the yes/no and the card). The card is read from either. */
  locked_card?: LockedCard | null;
  quarters?: Array<{ start: string; label: string }>; quarter?: { start: string; label: string };
  title?: string; by_words?: string; talk?: { label: string; message: string }; empty_words?: string | null;
  tiles?: Tile2[]; sections?: Array<{ title: string; words: string }>;
  recommendations?: Array<{ n: number; title: string; words: string; talk: null | { label: string; message: string } }>;
  words_source?: "code" | "ida"; usage_words?: string | null; can_write?: boolean; write_label?: string;
}
export interface ForecastBar { label: string; hours: number; forecast: boolean }
export interface ForecastData {
  locked: boolean | LockedCard | null; locked_card?: LockedCard | null;
  updated_words?: string; talk?: { label: string; message: string }; empty_words?: string | null;
  tiles?: Tile2[]; bank_words?: string | null;
  /** Where payroll cash comes from when the schedule cannot price a payday (the average of the last payrolls), in plain words. */
  basis_words?: string | null;
  overtime?: { title: string; bars: ForecastBar[]; note: string | null };
  labor_per_job?: Tile2 | null;
}

// ── IDA-guided switch (part 6) ───────────────────────────────────────────────────────────────
export interface SwitchNeed { group?: "needed" | "optional" | "replace"; group_words?: string; replace_csv?: boolean; blocks_save?: boolean; blocks_words?: string; key: string; title: string; status: "read" | "needed" | "unreadable"; status_words: string; file: null | { file_id: string; name: string }; words: string; how: string | null }
export interface SwitchPerson { key: string; name: string; tag: string | null; status: "matched" | "differs" | "who" | "not_in_old"; status_words: string; amounts_words: string; words: string | null; worker_id?: string | null;
  /** Every year-so-far total IDA read for a matched person, in the words of People > Pay earlier this year (contract gap: absent from an older server). */
  totals_lines?: Array<{ label: string; value: string }> }
export interface SwitchQuestion { key: string; n: number; total: number; title: string; saw_words: string; options: Array<{ value: string; title: string; words: string }>; answer: string | null; next_words: string | null }
export interface SwitchData {
  locked: boolean; locked_words: string | null; title: string; sub: string; provider: string | null; provider_why?: string | null; year_so_far?: { title: string; words: string; summary: string | null; next: { worker_id: string; name: string } | null; people: Array<{ worker_id: string; name: string; has_totals?: boolean }> }; providers: Array<{ key: string; name: string }>;
  drop: { title: string; words: string; button: string }; needs_title: string; needs: SwitchNeed[];
  other_files: Array<{ file_id: string; name: string; status_words: string }>;
  can_see_found: boolean; found_label: string;
  found: null | { title: string; sub: string; need_count: number; need_words: string | null; people: SwitchPerson[]; tax_history: { title: string; words: string } };
  questions: SwitchQuestion[]; answer_label: string | null; can_save: boolean; save_label: string; saved: boolean; saved_words: string | null;
  // Paid time off (mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 "Nothing dropped" row 6): the balances the reports carry.
  time_off?: null | { title: string; words: string; rows: Array<{ name: string; matched: boolean; done: boolean; words: string; note: string | null }>; can_use: boolean; use_label: string; route: string };
}

// ── Extra check and final pay (part 7) ───────────────────────────────────────────────────────
export interface ExtraMethod { key: "direct_deposit" | "paper_check"; title: string; words: string; needs_check_number: boolean }
export interface ExtraCheckNew {
  title: string; sub: string;
  people: Array<{ worker_id: string; name: string; type: string; pay_type: string; rate: number | null }>;
  reasons: Array<{ key: string; label: string }>; paydays: Array<{ pay_date: string; label: string }>;
  preview: null | { line_words: string; gross: number; taxes: number | null; net: number | null; taxes_words: string; net_words: string; taxes_note: string | null; methods: ExtraMethod[] };
}
export interface ExtraCheck {
  extra_check_id: string; worker_id: string; name: string; reason: string; reason_words: string; for_pay_date: string; line_words: string;
  gross: number; taxes: number; net: number; method: string; method_words: string; check_number: string | null;
  status: "draft" | "recorded" | "approved" | "paid"; status_words: string; pay_date: string | null; approve_by: string | null; created_on: string | null;
  is_final_pay: boolean; stub_path: string | null; words: string | null;
  /** A paper check posts to the books like any payroll: the run it landed as, its status, and the words. */
  payroll_run_id?: string | null; books_status?: "posted" | "ready" | "reversed" | "skipped" | null; books_words?: string | null;
}
export interface ExtraCheckForm { worker_id: string; reason: string; for_pay_date: string; hours: string; rate: string; amount: string; method: string; check_number: string }
export interface FinalPayData {
  on: boolean; title?: string; sub?: string; deadline_words?: string; pay_date?: string; pay_date_words?: string; default_choice?: "next_payroll" | "extra_check"; rows?: Array<{ k: string; v: string }>; total?: { k: string; v: string };
  /** Said when the final pay works out to $0.00: what to pick next. */
  zero_words?: string | null;
  pto?: { policy_pays: boolean | null; ask_policy_words?: string; hours: number | null; hours_label: string; hint: string;
    // Tracked paid time off (mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 part 4 screen 3): the rows come from each rule's balance;
    // a typed number overrides them, with a reason.
    tracked?: boolean; balance_hours?: number; overridden?: boolean; override_reason?: string | null; reason_label?: string };
  /** `disabled`: an extra check waits until the last day has passed (its words say so). */
  choices?: Array<{ key: "next_payroll" | "extra_check"; title: string; words: string; disabled?: boolean }>;
  crew_words?: string; later_label?: string; set_label?: string;
  saved?: null | { last_day_worked: string; choice: string; choice_words: string };
  extra_check_route?: string;
}

// ── Pure helpers ─────────────────────────────────────────────────────────────────────────────
/** The pill's colour for a step-2 status. */
export const itemTone = (s: ItemStatus | string | null | undefined): "ok" | "warn" | "stella" | "plain" =>
  s === "done" || s === "done_by_ida" ? "ok" : s === "waiting" ? "warn" : s === "needs_you" ? "stella" : "plain";

/** The signature checkbox's words from the server's template: {name}, {title} and {business} filled from the fields. */
export function checkboxWords(template: string, who: { name: string; title: string; business: string }): string {
  const or = (v: string, blank: string) => (v.trim() ? v.trim() : blank);
  return String(template || "")
    .replace(/\{name\}/g, or(who.name, "(your name)"))
    .replace(/\{title\}/g, or(who.title, "(your title)"))
    .replace(/\{business\}/g, or(who.business, "your business"));
}

const usd = (cents: number) => `$${(Number(cents || 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Under the plan cards once one is picked: "Growth for 6 people: $107.00 a month, from your first payday." (the mockup's line). */
export function planTotalWords(card: Pick<PlanCard, "name" | "monthly_cents" | "total_words"> | null | undefined, people: number): string {
  if (!card) return PLAN_WORDS.pickFirst;
  if (card.total_words) return card.total_words;
  return `${card.name} for ${people} ${people === 1 ? "person" : "people"}: ${usd(card.monthly_cents)} a month, from your first payday.`;
}

/** Plan & Pricing, under "Combined monthly subtotal": STELLA Payroll is billed on its own (after the 1st, from the people paid), so the subtotal leaves it out and says so, with the plan's own "You: ..." line. PURE. */
export function payrollSubtotalNote(card: Pick<PlanCard, "name" | "price_words" | "you_words"> | null | undefined, people: number): string | null {
  if (!card) return null;
  const who = `${people} ${people === 1 ? "person" : "people"}`;
  return `STELLA Payroll is not in this subtotal. It is billed on its own, after the 1st of each month, from the people paid: ${card.name}, ${card.price_words}. ${card.you_words} for ${who}.`;
}

/** The penalty promise's first sentence, so "When your team is paid" answers both questions on one screen. PURE. */
export function penaltyLead(words: string | null | undefined): string {
  const t = String(words || "").trim();
  const m = t.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : t;
}

/** What moving one plan down takes away, in the plan cards' own words: the current card's lines, less its "Everything in ..." line. PURE. */
export function downgradeLoses(plans: readonly PlanCard[] | null | undefined, current: PlanKey | null | undefined): { to: PlanCard; lines: PlanCard["lines"] } | null {
  if (!plans || !current) return null;
  const at = PLAN_KEYS.indexOf(current);
  const here = plans.find((p) => p.key === current);
  const to = at > 0 ? plans.find((p) => p.key === PLAN_KEYS[at - 1]) : undefined;
  if (!here || !to) return null;
  const lines = here.lines.filter((l) => !(l.bold == null && /^Everything in /i.test(l.text)));
  return lines.length ? { to, lines } : null;
}

/** The lock card of a Payroll review / Forecasts answer (the contract sends `locked` as the yes/no and as the card). */
export function lockedCard(d: { locked: boolean | LockedCard | null; locked_card?: LockedCard | null } | null | undefined): LockedCard | null {
  if (!d) return null;
  if (d.locked && typeof d.locked === "object") return d.locked;
  if (d.locked_card) return d.locked_card;
  return d.locked === true ? { title: "Payroll review is on Authority", words: "The quarterly payroll review and forecasts come with the Authority plan.", button: "See Authority" } : null;
}

/** The address of GET extra-checks/new for what is typed so far (empty fields are left off). */
export function extraCheckQuery(f: Partial<ExtraCheckForm>): string {
  const q = new URLSearchParams();
  for (const k of ["worker_id", "reason", "for_pay_date", "hours", "rate", "amount", "method"] as const) {
    const v = String(f[k] ?? "").trim();
    if (v) q.set(k, v);
  }
  const s = q.toString();
  return `/ledger/payroll/stella/extra-checks/new${s ? `?${s}` : ""}`;
}
/** What is still missing before Review can be pressed, in the order the fields are. PURE. */
export function extraCheckLeft(f: ExtraCheckForm): string[] {
  const n = (v: string) => (v.trim() === "" ? null : Number(v));
  const hours = n(f.hours), rate = n(f.rate), amount = n(f.amount);
  const paid = (hours != null && hours > 0 && rate != null && rate > 0) || (amount != null && amount > 0);
  const out: string[] = [];
  if (!f.worker_id) out.push("who it is for");
  if (!f.reason) out.push("why");
  if (!paid) out.push("the hours and rate, or an amount above $0.00");
  if (!f.method) out.push("how it is paid");
  else if (f.method === "paper_check" && !f.check_number.trim()) out.push("the check number");
  return out;
}

/** The live checklist under the extra check form: every requirement, done or not (extraCheckLeft is the same rule, only the missing ones). PURE. */
export function extraCheckChecklist(f: ExtraCheckForm): Array<{ key: string; label: string; done: boolean }> {
  const left = new Set(extraCheckLeft(f));
  const rows = [
    { key: "who", label: "Who it is for", miss: "who it is for" },
    { key: "why", label: "Why", miss: "why" },
    { key: "amount", label: "The hours and rate, or an amount above $0.00", miss: "the hours and rate, or an amount above $0.00" },
    { key: "method", label: "How it is paid", miss: "how it is paid" },
  ].map((r) => ({ key: r.key, label: r.label, done: !left.has(r.miss) }));
  if (f.method === "paper_check") rows.push({ key: "check_number", label: "The check number", done: !left.has("the check number") });
  return rows;
}

/** What POST extra-checks takes: numbers as numbers, the check number only for a paper check. */
export function extraCheckBody(f: ExtraCheckForm): Record<string, unknown> {
  const num = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? undefined : Number(v));
  const body: Record<string, unknown> = { worker_id: f.worker_id, reason: f.reason, for_pay_date: f.for_pay_date, method: f.method };
  if (num(f.hours) !== undefined) body.hours = num(f.hours);
  if (num(f.rate) !== undefined) body.rate = num(f.rate);
  if (num(f.amount) !== undefined) body.amount = num(f.amount);
  if (f.method === "paper_check" && f.check_number.trim()) body.check_number = f.check_number.trim();
  return body;
}

/** The tallest bar is the whole height; a bar with hours never draws as nothing. */
export function barHeights(bars: ForecastBar[], full = 120): number[] {
  const max = Math.max(0, ...bars.map((b) => Number(b.hours) || 0));
  return bars.map((b) => (max <= 0 ? 0 : Math.max(Number(b.hours) > 0 ? 3 : 0, Math.round(((Number(b.hours) || 0) / max) * full))));
}

/** An in-app route the server sent ("Fix it", the extra check from final pay): only the portal's own /app addresses are followed. */
export function safeAppRoute(route: string | null | undefined): string | null {
  const r = String(route || "");
  return /^\/app\/[A-Za-z0-9_\-/?=&%.]*$/.test(r) ? r : null;
}

/** The API's machine code on a thrown error ("checker_unanswered", "balance_short", "plaid_not_configured"). */
export function errorCode(e: unknown): string | null {
  const b = (e as { body?: { error?: unknown } } | null)?.body;
  return b && typeof b.error === "string" ? b.error : null;
}

/** The menu's question for the Payroll review row: only a business on Authority (the plan's review feature). PURE. */
export const payrollReviewShown = (d: { addon?: unknown; plan?: OverviewPlan | null } | null | undefined): boolean =>
  !!d?.addon && (d?.plan?.features?.review === true || d?.plan?.key === "authority");
