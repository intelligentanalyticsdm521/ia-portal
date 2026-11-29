// stellaSetupSteps — the six "Finish setting up" steps on STELLA's Dashboard,
// and the rule that ticks each one from the business's own data. (They sat on
// Ledger → Overview until 2 Oct 2026; Brandon put cross-feature setup on the
// Dashboard, so the Ledger's own overview no longer draws them.)
//
// Brandon, 1 Oct 2026: "STELLA is the only section that doesn't have its own
// overview. All the rest have a main overview with the key points; this is
// helpful for things like 'Finish Setup' that I need to do for STELLA to
// connect my accounts through Plaid."
//
// Every step ticks itself from something the API already says — nobody ticks
// a box by hand:
//   1 Connect your bank and card   GET /ledger/plaid/status itemCount > 0, and
//                                  no connection on GET /ledger/plaid/items
//                                  that needs attention (2 Oct 2026 review: a
//                                  broken feed still read "Connected — new
//                                  transactions come in on their own")
//   2 Mark your personal card      GET /ledger/plaid/items  any is_personal_card
//   3 Confirm your chart of accounts  the owner's "This list is right" on
//                                  Ledger → Chart of Accounts (POST
//                                  /ledger/coa/confirm, read back from GET
//                                  /ledger/audit-log entity_table
//                                  stella.coa_chart action update —
//                                  Brandon, 19 Oct 2026: "there is no save or
//                                  approve so I can't check that off"), or
//                                  GET /ledger/coa — an account edited
//                                  (updated_at is only ever set by a saved edit)
//                                  or added after the chart was first set up
//   4 Set your sales-tax rate      GET /ledger/tax-rates   any active rate
//   5 Review your first statement  GET /ledger/transactions — any booked row
//                                  (status categorized or reconciled)
//   6 Give your accountant access  GET /tenant-users — anyone with the
//                                  Accountant role (Settings → Team Access;
//                                  they see the books and reports, not the
//                                  bank links or settings), or an accountant
//                                  pack download recorded by the API (GET
//                                  /ledger/audit-log, entity_table
//                                  stella.accountant_pack, action export —
//                                  2 Oct 2026 review: it was this browser's
//                                  localStorage only, so a second browser
//                                  showed it undone), or one remembered on
//                                  this browser from before the API kept a
//                                  record (markPackDownloaded). Until 19 Oct
//                                  2026 the step was "Accountant pack" alone;
//                                  Brandon: "I'm not really sure what I'm
//                                  supposed to do here … I should just be able
//                                  to add my accountant, right?"
//
// An input that could not be read arrives as null and its step stays not-done
// with its ordinary sentence: a reminder, never a false tick.
//
// One import (the broken-connection rule, shared with the Bank page's pill) —
// test/stella-overview-setup walks every rule.
import { plaidItemNeedsAttention } from "../../lib/plaidConnectError";

export interface PlaidStatusInput {
  configured: boolean;
  itemCount: number;
  /** Statement-import lines added this month (oliver-api, STELLA Free 13 Nov 2026); absent on an older API. */
  importedThisMonth?: number | null;
}
export interface PlaidItemInput {
  is_personal_card?: boolean | number | null;
  /** 'active' | 'login_required' | 'error' (oliver-api lib/plaidSync.js). */
  status?: string | null;
  error_code?: string | null;
}
export interface CoaAccountInput {
  created_at?: string | null;
  updated_at?: string | null;
}
export interface TaxRateInput {
  is_active?: boolean | number | null;
}

export interface StellaSetupInputs {
  plaidStatus: PlaidStatusInput | null;
  plaidItems: PlaidItemInput[] | null;
  coa: CoaAccountInput[] | null;
  taxRates: TaxRateInput[] | null;
  /** How many transactions are booked (categorized + reconciled); null = unknown. */
  bookedCount: number | null;
  /** When the owner pressed "This list is right" on the chart (the newest audit row); null = never, or unreadable. */
  coaConfirmedAt?: string | null;
  /** How many people hold the Accountant role (GET /tenant-users); null = unreadable (a non-admin cannot list them). */
  accountantCount?: number | null;
  accountantPackDownloaded: boolean;
  /** STELLA Free (13 Nov 2026): automatic bank sync is decided "not in your plan" (catalog
   *  stella_bank_sync), so step 1 is Import a statement and the connected-card step is left out. */
  bankSyncLocked?: boolean;
}

export interface StellaSetupStep {
  key: "bank" | "personal_card" | "coa" | "sales_tax" | "first_statement" | "accountant_access";
  label: string;
  /** One plain sentence. */
  detail: string;
  done: boolean;
  route: string;
  /** Where the link goes, in the words of the nav. */
  linkLabel: string;
}

export const STELLA_SETUP_ROUTES = {
  bank: "/app/services/stella_settings_bank",
  // 28 Nov 2026: bank reconciliation (where the statement import lives) moved to Month end.
  statementImport: "/app/services/stella_ledger_accounting?view=month_end&step=reconcile",
  coa: "/app/services/stella_ledger_coa",
  salesTax: "/app/services/stella_settings_sales_tax",
  inbox: "/app/services/stella_ledger_inbox",
  // Insights > Reports, More reports (16 Nov 2026; the old ?open=accountant_pack still lands there).
  accountantPack: "/app/services/stella_ledger_reports?report=more:accountant_pack",
  // OLIVER's Team Access page is where the Accountant role is given; one
  // page serves OLIVER and STELLA (oliver-api lib/accountantRole.js).
  teamAccess: "/app/services/oliver_team_access",
} as const;

/** An account created this long after the first one was added later, by someone — not by the first setup. */
export const COA_ADDED_LATER_MS = 10 * 60 * 1000;

const BANK_LINK = "Settings → Bank and card accounts";

export function bankStep(status: PlaidStatusInput | null, items: PlaidItemInput[] | null = null): StellaSetupStep {
  const count = Number(status?.itemCount || 0);
  const broken = (Array.isArray(items) ? items : []).filter((i) => plaidItemNeedsAttention(i)).length;
  const done = count > 0;
  // Automatic connection not switched on here (dev, or before keys): the way
  // in is a statement import, and the step says so rather than pointing at a
  // greyed-out button. The tick still follows itemCount — a connection already
  // on file is a connection.
  if (status && !status.configured) {
    return {
      key: "bank",
      label: "Connect your bank and card",
      detail: done
        ? `${count} ${count === 1 ? "connection is" : "connections are"} on file, but automatic bank connection isn't switched on yet: use + Record → Import a statement for new transactions.`
        : "Automatic bank connection isn't switched on yet: use + Record → Import a statement to bring your transactions in.",
      done,
      // 19 Oct 2026: a statement file goes straight into the Inbox from the
      // + Record menu (ImportStatementModal); the reconciliation import stays
      // for reconciling.
      route: STELLA_SETUP_ROUTES.inbox,
      linkLabel: "Ledger → Inbox",
    };
  }
  // A connection that stopped working is not a finished step: the Bank page
  // shows "Connection needs attention" on it, and this says the same.
  if (broken > 0) {
    return {
      key: "bank",
      label: "Connect your bank and card",
      detail: broken === 1
        ? "A bank connection needs attention, so new transactions from it aren't coming in."
        : `${broken} bank connections need attention, so new transactions from them aren't coming in.`,
      done: false,
      route: STELLA_SETUP_ROUTES.bank,
      linkLabel: BANK_LINK,
    };
  }
  return {
    key: "bank",
    label: "Connect your bank and card",
    detail: done
      ? `Connected (${count} ${count === 1 ? "connection" : "connections"}): new transactions come in on their own.`
      : "Link your business bank account and card so transactions come in on their own.",
    done,
    route: STELLA_SETUP_ROUTES.bank,
    linkLabel: BANK_LINK,
  };
}

/**
 * Step 1 on STELLA Free (SCOPE_STELLA_FREE_2026-11-13: "Finish setup step 1 = Import a statement").
 * Done once bank lines are in: a statement imported this month, a connection on file, or
 * anything already booked.
 */
export function importStatementStep(status: PlaidStatusInput | null, bookedCount: number | null): StellaSetupStep {
  const imported = Number(status?.importedThisMonth || 0);
  const done = imported > 0 || Number(status?.itemCount || 0) > 0 || Number(bookedCount || 0) > 0;
  return {
    key: "bank",
    label: "Import a statement",
    detail: done
      ? "Your bank lines are in. Import the next statement when your bank sends it."
      : "Download a statement from your bank (PDF, CSV or OFX), then use + Record > Import a statement. Automatic bank sync comes with STELLA Standard, or as a $9.99 a month add-on.",
    done,
    route: STELLA_SETUP_ROUTES.inbox,
    linkLabel: "+ Record > Import a statement",
  };
}

export function personalCardStep(items: PlaidItemInput[] | null): StellaSetupStep {
  const list = Array.isArray(items) ? items : [];
  const done = list.some((i) => !!i.is_personal_card);
  return {
    key: "personal_card",
    label: "Mark your personal card",
    detail: done
      ? "Your personal card is marked: its business charges add up under Owed to you."
      : list.length === 0
        ? "Once your cards are connected, turn on the personal-card switch on any card that's your own."
        : "If one of your connected cards is your own, turn on its personal-card switch so you can pay yourself back.",
    done,
    route: STELLA_SETUP_ROUTES.bank,
    linkLabel: BANK_LINK,
  };
}

/** The chart has been made the business's own: an account edited, or one added after the first setup. */
export function coaMadeOwn(coa: CoaAccountInput[] | null): boolean {
  if (!Array.isArray(coa) || coa.length === 0) return false;
  if (coa.some((a) => !!a.updated_at)) return true;
  const times = coa.map((a) => Date.parse(String(a.created_at ?? ""))).filter((t) => Number.isFinite(t));
  if (times.length < 2) return false;
  const first = Math.min(...times);
  return times.some((t) => t - first > COA_ADDED_LATER_MS);
}

/** "Confirmed 19 Oct 2026" — the chip on the Chart of Accounts page, from the audit row's time. */
export function coaConfirmedWords(confirmedAt: string | null | undefined): string | null {
  const t = Date.parse(String(confirmedAt ?? ""));
  if (!Number.isFinite(t)) return null;
  return `Confirmed ${new Date(t).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}`;
}

export function coaStep(coa: CoaAccountInput[] | null, confirmedAt: string | null | undefined = null): StellaSetupStep {
  const confirmed = Number.isFinite(Date.parse(String(confirmedAt ?? "")));
  const done = confirmed || coaMadeOwn(coa);
  const empty = Array.isArray(coa) && coa.length === 0;
  return {
    key: "coa",
    label: "Confirm your chart of accounts",
    detail: confirmed
      ? "Confirmed: the list is right as it stands; rename, add or hide accounts any time."
      : done
        ? "You've made the list your own."
        : empty
          ? "Set up the categories your money is sorted into: the standard set for a service business is one click."
          : "Look over the categories your money is sorted into, then press This list is right (or rename, add or hide any that don't fit).",
    done,
    route: STELLA_SETUP_ROUTES.coa,
    linkLabel: "Ledger → Chart of Accounts",
  };
}

export function salesTaxStep(rates: TaxRateInput[] | null): StellaSetupStep {
  const active = (Array.isArray(rates) ? rates : []).filter((r) => r.is_active === undefined || r.is_active === null || !!r.is_active);
  const done = active.length > 0;
  return {
    key: "sales_tax",
    label: "Set your sales-tax rate",
    detail: done
      ? `${active.length === 1 ? "Your rate is" : `${active.length} rates are`} set: keep ${active.length === 1 ? "it" : "them"} current when the rate changes.`
      : "Enter the sales-tax rate you charge so invoices and your sales-tax total come out right.",
    done,
    route: STELLA_SETUP_ROUTES.salesTax,
    linkLabel: "Settings → Sales tax",
  };
}

export function firstStatementStep(bookedCount: number | null): StellaSetupStep {
  const done = Number(bookedCount || 0) > 0;
  return {
    key: "first_statement",
    label: "Review your first statement",
    detail: done
      ? "Transactions are being booked: keep the Inbox clear as new ones arrive."
      : "Go through the transactions waiting in the Inbox and give each one a category.",
    done,
    route: STELLA_SETUP_ROUTES.inbox,
    linkLabel: "Ledger → Inbox",
  };
}

/**
 * Step 6. The accountant is given the Accountant role (they sign in and pull
 * what they need: the books, the reports, the pack; never the bank links or
 * settings). A pack download also counts — an accountant who only takes a
 * yearly file has been served.
 */
export function accountantAccessStep(accountantCount: number | null | undefined, packDownloaded: boolean): StellaSetupStep {
  const n = Number(accountantCount || 0);
  const invited = n > 0;
  const done = invited || !!packDownloaded;
  return {
    key: "accountant_access",
    label: "Give your accountant access",
    detail: invited
      ? `${n === 1 ? "Your accountant has" : `${n} accountants have`} the Accountant role: they see the books and reports, not your bank links or settings.`
      : packDownloaded
        ? "Pack downloaded, or give your accountant the Accountant role under Team Access so they pull what they need themselves."
        : "Invite your accountant under Settings → Team Members, then give them the Accountant role under Team Access; they see the books and reports (and can download the accountant pack), not your bank links or settings.",
    done,
    route: invited || !packDownloaded ? STELLA_SETUP_ROUTES.teamAccess : STELLA_SETUP_ROUTES.accountantPack,
    linkLabel: invited || !packDownloaded ? "Settings → Team Access" : "Reports → Accountant pack",
  };
}

/** The six steps, in order. */
export function stellaSetupSteps(i: StellaSetupInputs): StellaSetupStep[] {
  // STELLA Free with no connection on file: Import a statement first, no connected-card step.
  const free = !!i.bankSyncLocked && Number(i.plaidStatus?.itemCount || 0) === 0;
  return [
    free ? importStatementStep(i.plaidStatus, i.bookedCount) : bankStep(i.plaidStatus, i.plaidItems),
    ...(free ? [] : [personalCardStep(i.plaidItems)]),
    coaStep(i.coa, i.coaConfirmedAt ?? null),
    salesTaxStep(i.taxRates),
    firstStatementStep(i.bookedCount),
    accountantAccessStep(i.accountantCount ?? null, i.accountantPackDownloaded),
  ];
}

export function allStepsDone(steps: StellaSetupStep[]): boolean {
  return steps.length > 0 && steps.every((s) => s.done);
}

// ── Accountant pack: remembered on this browser ────────────────────────────
// Since 2 Oct 2026 the export route records every download (stella.audit_log)
// and that record is what ticks step 6 on every browser. This local note is
// kept as a second signal: a download made before the API kept a record is
// still a download.

export interface PackStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function packKey(businessId: string | null | undefined): string {
  return `stella_accountant_pack_downloaded:${businessId || "self"}`;
}

export function markPackDownloaded(storage: PackStorage | null | undefined, businessId: string | null | undefined, now: number): void {
  if (!storage) return;
  try {
    storage.setItem(packKey(businessId), String(now));
  } catch {
    /* blocked storage — the step simply stays a reminder */
  }
}

export function packDownloaded(storage: PackStorage | null | undefined, businessId: string | null | undefined): boolean {
  if (!storage) return false;
  try {
    return !!storage.getItem(packKey(businessId));
  } catch {
    return false;
  }
}
