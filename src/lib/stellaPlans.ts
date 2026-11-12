// lib/stellaPlans.ts - STELLA Free and the STELLA plan words, pure.
//
// Brandon approved the mockup on 12 Nov 2026 ("3&4 are approved"; 3 = STELLA Free):
// knowledge-base/scopes-and-research/SCOPE_STELLA_FREE_2026-11-13.md and
// walks/MOCKUP_STELLA_FREE_2026-11-13.html. STELLA Free is the STELLA plan key `lite`:
// $0, no card, real books, bank data by statement import. Automatic bank sync is the
// $9.99 a month add-on on Free (one bank login, every account behind it; up to 3) and
// is included from Standard. A paid plan that ends drops to Free, never off.
//
// The prices come from oliver-api /signup/catalog?product=stella (Stripe); nothing here
// holds a paid plan's amount except the fallback sentence the "no STELLA yet" card
// reads before the catalog answers. Every string here is shown to the owner: no em
// dashes, American spelling, never "tenant" or "credits" (test/stella-free.test.mjs).
import type { OliverPlan } from "./signupCheckout";

export type StellaPlanKey = "lite" | "standard" | "pro" | "business";
export type Cycle = "monthly" | "annual";

/** "$1,079.89". PURE. */
export function money(n: number): string {
  return `$${(Math.round(n * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** The sign-up step's header line (mockup section 1). */
export const STELLA_SIGNUP_SUB = "Start free, or pick a plan. Change any time.";
/** The Free card's amount: "$0" + this. */
export const STELLA_FREE_AMOUNT_NOTE = "forever, no card";
export const STELLA_FREE_BUTTON = "Start STELLA Free";
export const STELLA_PAID_BUTTON = "Continue to payment";
export const STELLA_FREE_NOTE = "No card needed. Add bank sync or a paid plan any time.";
export const STELLA_PAID_NOTE = "You'll see the full price on the payment page before anything is charged.";

/** A plan's monthly and yearly amounts from the catalog (0 for Free; null = no such price). PURE. */
export function stellaPlanAmounts(p: Pick<OliverPlan, "monthly_usd" | "pricing" | "free"> | null | undefined): { monthly: number | null; annual: number | null } {
  if (!p) return { monthly: null, annual: null };
  if (p.free) return { monthly: 0, annual: 0 };
  const m = p.pricing?.monthly_usd ?? p.monthly_usd ?? null;
  const y = p.pricing?.annual_usd ?? null;
  return { monthly: typeof m === "number" ? m : null, annual: typeof y === "number" ? y : null };
}

/** True when the plan is STELLA Free (free flag, or the plan key lite). PURE. */
export function isStellaFree(p: { key?: string | null; free?: boolean | null } | null | undefined): boolean {
  return !!p && (p.free === true || String(p.key || "").toLowerCase() === "lite");
}

export interface StellaTotal {
  /** "STELLA Free", "STELLA Pro". */
  label: string;
  free: boolean;
  /** The amount charged each cycle (the full yearly amount on yearly). */
  amount: number;
  /** "Each month" / "Each year". */
  cycleWords: string;
  /** Yearly only: "That is $89.99 a month. Monthly would be $99.99 a month." */
  yearlyNote: string | null;
  /** The plan has the price this cycle needs. */
  available: boolean;
}

/** The total box under the four cards, for the plan picked (mockup render()). PURE. */
export function stellaPlanTotal(plans: OliverPlan[] | null | undefined, key: string, cycle: Cycle): StellaTotal {
  const p = (plans || []).find((x) => x.key === key) || null;
  const free = isStellaFree(p) || key === "lite";
  const { monthly, annual } = stellaPlanAmounts(p);
  const yearly = cycle === "annual";
  const cycleWords = yearly ? "Each year" : "Each month";
  const label = `STELLA ${p?.name || (free ? "Free" : key.charAt(0).toUpperCase() + key.slice(1))}`;
  if (free) return { label: "STELLA Free", free: true, amount: 0, cycleWords, yearlyNote: null, available: true };
  const amount = yearly ? annual : monthly;
  if (amount == null) return { label, free: false, amount: 0, cycleWords, yearlyNote: null, available: false };
  const yearlyNote = yearly && monthly != null ? `That is ${money(amount / 12)} a month. Monthly would be ${money(monthly)} a month.` : null;
  return { label, free: false, amount, cycleWords, yearlyNote, available: true };
}

/** A paid card's price line: "$49.99" + " a month", and on yearly "billed yearly, $539.89 a year". PURE. */
export function stellaCardPrice(p: OliverPlan, cycle: Cycle): { amount: string; per: string; billed: string } {
  if (isStellaFree(p)) return { amount: "$0", per: ` ${STELLA_FREE_AMOUNT_NOTE}`, billed: "" };
  const { monthly, annual } = stellaPlanAmounts(p);
  if (cycle === "annual" && annual != null) return { amount: money(annual / 12), per: " a month", billed: `billed yearly, ${money(annual)} a year` };
  return { amount: monthly != null ? money(monthly) : "-", per: " a month", billed: "" };
}

/* ── Plan & Pricing > Your products > STELLA (mockup section 3) ──────────── */

/** The card's one line under the product name (was "Ledger & reporting" with a dash). */
export const STELLA_CARD_DESC = "Ledger and reporting: books and reports";

/** "Bank data: statement import. 214 lines imported this month." PURE. */
export function stellaFreeBankLine(importedThisMonth: number | null | undefined): string {
  const n = Number(importedThisMonth);
  if (!Number.isFinite(n) || importedThisMonth == null) return "Bank data: statement import.";
  return `Bank data: statement import. ${n.toLocaleString("en-US")} ${n === 1 ? "line" : "lines"} imported this month.`;
}
export const STELLA_FREE_PAID_PILL = "Standard and up";
export const STELLA_FREE_PAID_LINE = "Automatic bank sync, Unit Economics and custom reports.";
export const STELLA_SEE_PAID_PLANS = "See paid plans";
export const STELLA_HIDE_PLANS = "Hide plans";
export const STELLA_PICK_PAID_SENTENCE = "Pick a plan. You'll see the price before you pay.";
export const STELLA_KEEP_FREE_ADD = "Or keep Free and add:";
export const STELLA_BANK_SYNC_ADD = "Add automatic bank sync, $9.99 a month";
export const STELLA_COMING_SOON = "Coming soon";
export const STELLA_SEE_OTHER_PLANS = "See other plans";
export const STELLA_MOVE_TO_FREE = "Move to STELLA Free";
export const STELLA_START_FREE = "Start STELLA Free";
export const STELLA_SEE_PLANS = "See plans";
export const STELLA_NONE_SENTENCE =
  "Start free: import your bank statements, keep your books and run your reports. Or pick a plan from $49.99 a month with automatic bank sync.";

/** "STELLA Standard, $49.99 a month" (the in-card picker's buttons). PURE. */
export function stellaPickWords(name: string, monthly: number | null | undefined): string | null {
  return typeof monthly === "number" && monthly > 0 ? `STELLA ${name}, ${money(monthly)} a month` : null;
}

/** "Renews December 3, 2026. 2 banks connected." (the second sentence only when known). PURE. */
export function stellaBanksConnected(count: number | null | undefined): string | null {
  const n = Number(count);
  if (count == null || !Number.isFinite(n) || n <= 0) return null;
  return `${n} ${n === 1 ? "bank" : "banks"} connected.`;
}

/** The confirm under "Move to STELLA Free" (mockup, Q3). PURE. */
export function stellaMoveToFreeConfirm(dateText: string | null, bankCount: number | null | undefined): string {
  const when = dateText ? `Moves to Free on ${dateText}.` : "Moves to Free when this billing period ends.";
  const n = Number(bankCount);
  if (bankCount != null && n === 0) return `${when} Your books, reports and files stay.`;
  const banks = bankCount != null && Number.isFinite(n) && n > 0
    ? `Your ${n} bank ${n === 1 ? "connection disconnects" : "connections disconnect"} then, unless you add bank sync for $9.99 a month.`
    : "Your bank connections disconnect then, unless you add bank sync for $9.99 a month.";
  return `${when} Your books, reports and files stay. ${banks}`;
}
export const STELLA_YES_MOVE = "Yes, move to Free";
/** "Keep Standard". */
export const stellaKeepTier = (tierName: string) => `Keep ${tierName}`;
/** What the card says once the move is booked, when the API sent no sentence. PURE. */
export function stellaMovedSentence(dateText: string | null): string {
  return dateText ? `STELLA moves to Free on ${dateText}. Until then nothing changes.` : "STELLA moves to Free when this billing period ends. Until then nothing changes.";
}

/* ── Settings > Bank and card accounts on Free (mockup section 4) ────────── */

export const STELLA_BANK_FREE_PILL = "Free plan";
export const STELLA_BANK_FREE_SENTENCE =
  "On Free, bring your bank data in by importing a statement. Automatic bank sync connects your bank once and new lines arrive by themselves.";
export const STELLA_IMPORT_STATEMENT = "Import a statement";
export const STELLA_BANK_INCLUDED = "Included with STELLA Standard and up.";
export const STELLA_COMPARE_PLANS = "Compare plans";
export const STELLA_STRIPE_LOCK_TITLE = "Stripe: fees and payouts";
export const STELLA_STRIPE_LOCK_LINE = "Gross, fees and net from your Stripe payouts, booked by themselves. Comes with STELLA Standard.";
export const STELLA_PLAN_PRICING_PATH = "/app/settings/plan-pricing";

/** A Standard-and-up part named once, in a card that reads it on Free (Overview, Dashboard). PURE. */
export function stellaLockLine(what: string, needs: string | null | undefined): string {
  const plan = needs && String(needs).trim() ? String(needs).trim() : "STELLA Standard";
  return `${what} comes with ${plan}.`;
}
