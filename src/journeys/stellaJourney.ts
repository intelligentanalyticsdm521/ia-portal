// stellaJourney.ts — STELLA (Ledger & Reporting) walkthrough.
//
// Steps are GENERATED from the live STELLA nav (pageGuide.ts) exactly like
// the SPARK/OLIVER/ARION journeys, so page coverage can never drift; teaching
// copy per page lives in content/stellaPages.ts. Gated IA Insights surfaces
// have no authored copy on purpose —
// buildPageSteps skips them rather than touring locked screens.
//
// ONE hand-appended step: "Bank and card accounts" lives under the SETTINGS
// nav (key stella_settings_bank — moved out of the Ledger group per the
// 2026-07-30 nav decision), so the nav-driven generator can't reach it from
// SUB_NAV_CONFIGS.stella. It's still core curriculum (connect + the
// personal-card switch), so it's appended here with the same step shape.
//
// The interactive mode (31 Oct 2026) carries four exercises, in menu order:
// Import a statement up to the file (Dashboard, stopped before Import), open a
// report's tabs (Insights, read-only), categorize one Inbox line, and "Record
// your first expense with me" (Transactions: record a small test expense, mark
// it paid personally, mark it reimbursed, delete it). None touches bank
// connections or real payment rails.
//
// STELLA Free (13 Nov 2026, SCOPE_STELLA_FREE_2026-11-13): the Dashboard step
// says Free imports first and explains the locked pages once; the Bank step
// below points at the Free panel (Import a statement, the bank sync add-on)
// when the Connect button is not there.
import type { Journey, JourneyStep } from "./types";
import { PRODUCT_COLORS } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { STELLA_PAGES } from "./content/stellaPages";

const BANK_ROUTE = "/app/services/stella_settings_bank";

const BANK_STEP: JourneyStep = {
  id: "stella.stella_settings_bank",
  label: "Bank and card accounts",
  sectionLabel: "Settings",
  route: BANK_ROUTE,
  keywords: ["bank", "connect bank", "card", "personal card", "plaid", "accounts"],
  explain: {
    title: "Bank and card accounts: bring your bank lines in",
    body:
      "Everything so far works with manual entry and statement imports. Connecting your bank and cards brings new lines in by themselves, queued in the Inbox for a one-tap review: it comes with STELLA Standard and up, and on STELLA Free it is the bank sync add-on. This page lives under Settings because you set it up once.",
    targetSelector: `a[href='${BANK_ROUTE}']`,
    placement: "right",
  },
  onPage: [
    {
      title: "Connect a bank or card",
      body:
        "Connect a bank or card opens your bank's own secure sign-in: your credentials go to your bank, never to STELLA, and connecting is yours to do there. If the button is grayed out, bank connections aren't switched on for your account yet; bring transactions in with + Record, Import a statement on the Inbox instead. On STELLA Free the page shows Free plan instead: Import a statement, and Add automatic bank sync (a monthly add-on: one bank login, every account behind it), which comes with STELLA Standard and up.",
      targetSelector: '[data-tour="stella-bank-connect"], [data-stella-bank-free]',
      placement: "left",
    },
    {
      title: "The personal-card switch",
      body:
        "For the card you personally own but sometimes use for the business: flip its switch and new charges arrive flagged 'needs reimbursement', rolling into Owed to you until you pay yourself back. Purely personal charges can be excluded from the books entirely.",
      targetSelector: '[data-tour="stella-bank-personal"]',
      placement: "top",
    },
    {
      title: "Each connection's accounts",
      body:
        "Under Connected accounts, each bank login lists the accounts behind it. In your books switches one on or off, Sync now pulls the latest lines, and Disconnect stops new lines coming in. New lines wait in the Inbox for you to categorize.",
      targetSelector: '[data-tour="stella-bank-accounts"]',
      placement: "top",
    },
  ],
  // No doIt on purpose — connecting a live bank is not a practice exercise.
};

const MONTH_END_ROUTE = "/app/services/stella_ledger_accounting?view=month_end";

/** The Month end page itself (8 Dec 2026): Explain this page on its 1 Review step opened the Accounting tour (QuickBooks, journal entries). */
const MONTH_END_STEP: JourneyStep = {
  id: "stella.stella_month_end",
  label: "Month end",
  sectionLabel: "Month end",
  route: MONTH_END_ROUTE,
  keywords: ["month end", "close the month", "review", "close"],
  explain: {
    title: "Month end: Review, Reconcile, Close",
    body:
      "Month end is three steps in order. Review: every bank line from the month has a category. Reconcile: each account matches its bank statement. Close: the month is locked so nobody changes its numbers by accident. The top card says what is still left.",
    targetSelector: '[data-tour="stella-month-end-purpose"]',
    placement: "bottom",
  },
  onPage: [
    {
      title: "The three steps",
      body: "1 Review says how many bank lines from the month still need a category. 2 Reconcile lists your bank and card accounts. 3 Close locks the month. Each tab says what is left on it.",
      targetSelector: '[data-tour="stella-month-end-steps"]',
      placement: "bottom",
    },
  ],
};

/** The Month end overview stop goes just before its Reconcile row. */
function withMonthEnd(steps: JourneyStep[]): JourneyStep[] {
  const at = steps.findIndex((x) => x.id === "stella.stella_month_end_reconcile");
  return at < 0 ? [...steps, MONTH_END_STEP] : [...steps.slice(0, at), MONTH_END_STEP, ...steps.slice(at)];
}

export const STELLA_JOURNEY: Journey = {
  product: "stella",
  productLabel: "Ledger & Reporting",
  accent: PRODUCT_COLORS.stella,
  tourId: "journey_stella_tour_v1",
  interactiveId: "journey_stella_interactive_v1",
  tourTitle: "Ledger & Reporting: Tour",
  interactiveTitle: "Ledger & Reporting: Self Guided",
  oneLiner: "Bring a statement in, read a report, clear an Inbox line, then record and reimburse your first expense",
  steps: withMonthEnd(buildPageSteps("stella", STELLA_PAGES)).concat(BANK_STEP),
};
