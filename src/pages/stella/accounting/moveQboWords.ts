// moveQboWords.ts - the words and the rules of "Move from QuickBooks" (no React, no fetching,
// so a test can reach every sentence: test/move-from-quickbooks.test.mjs).
//
// Brandon approved 18 Nov 2026 with every question on its Recommended answer
// (knowledge-base walks\MOCKUP_QUICKBOOKS_SWITCH_2026-11-17.html, version 2;
// scopes-and-research\SCOPE_QUICKBOOKS_SWITCH_2026-11-17.md). The screen is
// MoveFromQuickBooks.tsx; the server is oliver-api lib/qboMove.js through
// /ledger/move (Ledger & Reporting) or /imports/move (Invoicing & Administration only, Q1).
//
// The QuickBooks steps are Intuit's own words from its help pages (scope section 3).

/** "full" = Ledger & Reporting (STELLA) and Invoicing; "oliver" = Invoicing & Administration only (Q1). */
export type MoveScope = "full" | "oliver";

export const MOVE_ROUTES = {
  /** Ledger & Reporting > Ledger > Accounting > Move from QuickBooks. */
  stella: "/app/services/stella_ledger_accounting?tab=move",
  /** Invoicing & Administration only: the same page inside Import from another system. */
  oliver: "/app/services/oliver_customer_import?move=quickbooks",
} as const;

export const MOVE_STEPS = ["1 Start date and files", "2 Check", "3 Bring it in", "4 Do the totals match?"] as const;

/** The line on both Dashboards' Finish setting up (screen 1). */
export const MOVE_LINE = {
  title: "Moving from QuickBooks?",
  full: "Bring your customers, vendors, products, open invoices, unpaid bills and balances over in one go. About 20 minutes.",
  oliver: "Bring your customers, products and open invoices over in one go. About 10 minutes.",
  button: "Move from QuickBooks (upload files)",
} as const;

/** Codex 8 Dec: the way in from QuickBooks Online's Integrations page, with both methods side by side. */
export const MOVE_FROM_INTEGRATION = {
  title: "Moving your books from QuickBooks?",
  lead: "You do not have to wait for the Connect QuickBooks button. Move from QuickBooks works with files, starting today.",
  withConnect: "Automatic: press Connect QuickBooks and choose I'm moving my books to STELLA. This is available once Intuit approves IDA's app.",
  withFiles: "With files: open Move from QuickBooks, run the QuickBooks reports it lists, and upload them. It checks the totals before it brings anything in.",
  button: "Move from QuickBooks",
} as const;

/** The Import from another system page's QuickBooks choice (screen 5, Q2). */
export const IMPORT_POINTER = {
  text: "Use Move from QuickBooks: it brings everything in the right order, your vendors, bills and balances too, and checks the totals.",
  textOliver: "Use Move from QuickBooks: it brings your customers, products and open invoices in the right order and checks the totals.",
  after: "You can still bring just this one list from here.",
} as const;

/** "2026-10-31" -> "10/31/2026". */
export function usDate(iso: string | null | undefined): string {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[2]}/${m[3]}/${m[1]}` : String(iso || "");
}

/** "2026-10-31" -> "10/31". */
export function shortDate(iso: string | null | undefined): string {
  const m = String(iso || "").match(/^\d{4}-(\d{2})-(\d{2})/);
  return m ? `${m[1]}/${m[2]}` : String(iso || "");
}

/** The day before a YYYY-MM-DD date. */
export function dayBefore(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Q4: the page suggests the first day of the current month. */
export function suggestedStartDate(today: Date = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
}

export function isMidYear(start: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(start) && !start.endsWith("-01-01");
}

/** The help line beside "Books start on". */
export function startDateHelp(start: string, scope: MoveScope, connect = false): string {
  const before = usDate(dayBefore(start));
  // The automatic way (19 Nov 2026 mockup, screen 1): IDA reads as of the day before; no reports to run.
  const base = connect
    ? `Pick the first day of the month after the last month you reconciled in QuickBooks. Everything IDA reads is as of the day before: ${before}.`
    : `Pick the first day of the month after the last month you reconciled in QuickBooks. Run every QuickBooks report below as of the day before: ${before}.`;
  if (scope === "full" && isMidYear(start)) {
    return `${base} This is mid-year, so this year's income and expense so far come over too (they make this year's Profit and Loss whole).`;
  }
  return base;
}

export type QboFileStep = { kind: string; report: string; path: string; when: string; note?: string; optional?: boolean };

/** The nine QuickBooks Online files (three for an Invoicing-only business), with Intuit's paths. */
export function qboFileSteps(start: string, scope: MoveScope): QboFileStep[] {
  const day = usDate(dayBefore(start));
  const shortDay = shortDate(dayBefore(start));
  const year = (dayBefore(start) || start).slice(0, 4);
  const all: QboFileStep[] = [
    { kind: "accounts", report: "Account List", path: "Reports > Standard reports > Account List > Export/Print > Export to Excel", when: "any date" },
    { kind: "customers", report: "Customer Contact List", path: "Reports > Standard reports > Customer Contact List > Export > Export to Excel", when: "any date", note: "(we split the Full Name and the one-cell Billing Address for you)" },
    { kind: "vendors", report: "Vendor Contact List", path: "Reports > Standard reports > Vendor Contact List > Customize > Columns: tick the address and 1099 columns > Apply > Export > Export to Excel", when: "any date" },
    { kind: "products", report: "Product/Service List", path: "Reports > Standard reports > Product/Service List > Export > Export to Excel", when: "any date" },
    { kind: "open_invoices", report: "Open Invoices", path: `Reports > Standard reports > Open Invoices, as of ${day} > Export to Excel`, when: `as of ${shortDay}` },
    { kind: "unpaid_bills", report: "Unpaid Bills", path: `Reports > Standard reports > Unpaid Bills, as of ${day} > Export to Excel`, when: `as of ${shortDay}` },
    { kind: "trial_balance", report: "Trial Balance", path: `Reports > Standard reports > Trial Balance, 01/01/${year} to ${day} > Export to Excel`, when: `as of ${shortDay}` },
    { kind: "ten99", report: "1099 Transactions detail report", path: `Reports > Standard reports > 1099 Transactions detail report, this year to ${day} > Export to Excel`, when: "this year", note: "(only if you pay contractors)", optional: true },
    { kind: "invoice_list", report: "Invoice List", path: "Reports > Standard reports > Invoice List, all dates > Export to Excel", when: "all dates", note: "(optional: past invoices show on each customer, never as income)", optional: true },
  ];
  return scope === "oliver" ? all.filter((f) => ["customers", "products", "open_invoices"].includes(f.kind)) : all;
}

/** What a file name says it is, per file kind (lower case, words split on - and _). */
const FILE_NAME_WORDS: Record<string, string[]> = {
  accounts: ["account list", "chart of accounts"], customers: ["customer"], vendors: ["vendor"], products: ["product", "service list"],
  open_invoices: ["open invoice"], unpaid_bills: ["unpaid bill"], trial_balance: ["trial balance"], ten99: ["1099"], invoice_list: ["invoice list"],
};

/** Which of the file kinds already have a dropped file (by the name it carries); each one gets its tick in the checklist. */
export function tickedKinds(fileNames: string[]): Set<string> {
  const names = fileNames.map((n) => n.toLowerCase().replace(/[_\-.]+/g, " "));
  const out = new Set<string>();
  for (const [kind, words] of Object.entries(FILE_NAME_WORDS)) if (names.some((n) => words.some((x) => n.includes(x)))) out.add(kind);
  return out;
}

/** Where Connect QuickBooks is not available (his 18 Nov rule: no Connect card): one plain line that files are the way in today. */
export const QBO_FILES_ONLY_LINE = "Upload your QuickBooks files below. A direct QuickBooks connection isn't available yet.";

/** The checklist's two groups (Codex nov r3, effort): what the move needs, and what only some businesses use. */
export const QBO_NEEDED = "Needed";
export const QBO_OPTIONAL = "Only if you use it";
export function groupFileSteps(steps: QboFileStep[]): Array<{ title: string; steps: QboFileStep[] }> {
  const need = steps.filter((f) => !f.optional);
  const opt = steps.filter((f) => f.optional);
  return [{ title: QBO_NEEDED, steps: need }, ...(opt.length ? [{ title: QBO_OPTIONAL, steps: opt }] : [])];
}

/** The one line over the file list: "7 needed · 2 if you use them", and how many needed ones are dropped once any is. */
export function fileListSummary(steps: QboFileStep[], ticked: Set<string>): string {
  const need = steps.filter((f) => !f.optional);
  const opt = steps.length - need.length;
  const got = need.filter((f) => ticked.has(f.kind)).length;
  return `${need.length} needed${opt ? ` · ${opt} if you use ${opt === 1 ? "it" : "them"}` : ""}${got ? ` · ${got} of ${need.length} dropped` : ""}`;
}

/** "Copy steps": the list as plain text for the clipboard. */
export function copyStepsText(start: string, scope: MoveScope): string {
  return qboFileSteps(start, scope).map((f, i) => `${i + 1}. ${f.report}${f.note ? ` ${f.note}` : ""}: ${f.path} (${f.when})`).join("\n");
}

/** What each kind of file is read as (the "We read it as" choices; lib/qboFiles.js QBO_KINDS). */
export const KIND_LABELS: Record<string, string> = {
  accounts: "Chart of accounts",
  customers: "Customers",
  vendors: "Vendors",
  products: "Products and services",
  open_invoices: "What customers owed",
  unpaid_bills: "What you owed",
  trial_balance: "Balances",
  ten99: "Paid to contractors this year",
  invoice_list: "Past invoices",
};

export function kindsFor(scope: MoveScope): string[] {
  return scope === "oliver" ? ["customers", "products", "open_invoices"] : Object.keys(KIND_LABELS);
}

export type UnclearedLine = { date: string; who: string; amount: string };

/** Money as $1,234.56 (a negative as -$1,234.56). */
export function money(v: number | null | undefined): string {
  const n = Number(v || 0);
  return `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const cents = (v: number) => Math.round(v * 100);

/**
 * The bank card's sentence (Q7, mockup version 2): books + an uncleared check = the statement.
 * A check written but not cleared: the bank still has the money (statement higher than the books).
 * A deposit not yet in the bank: the statement is lower. Amounts: a check negative, a deposit positive.
 * Returns null until the statement balance is typed.
 */
export function bankSentence(book: number, lines: { amount: number }[], statement: number | null): { ok: boolean; text: string } | null {
  if (statement === null || !Number.isFinite(statement)) return null;
  const checks = lines.filter((l) => l.amount < 0);
  const deposits = lines.filter((l) => l.amount > 0);
  const checkSum = -checks.reduce((s, l) => s + l.amount, 0);
  const depositSum = deposits.reduce((s, l) => s + l.amount, 0);
  const expected = book + checkSum - depositSum;
  const parts = [`${money(book)} in your books`];
  if (checks.length) parts.push(`plus the ${money(checkSum)} ${checks.length === 1 ? "check that has" : "checks that have"} not left the bank yet`);
  if (deposits.length) parts.push(`less the ${money(depositSum)} ${deposits.length === 1 ? "deposit that has" : "deposits that have"} not reached the bank yet`);
  const lhs = `${parts.join(" ")} = ${money(expected)}`;
  if (cents(expected) === cents(statement)) {
    return { ok: true, text: `${lhs}, the same as your statement. Your first bank reconciliation in IDA will tie.` };
  }
  return { ok: false, text: `${lhs}; your statement says ${money(statement)}, ${money(Math.abs(expected - statement))} apart. Check the checks and deposits that had not cleared.` };
}

/** "Paste from the report": one line per item, date, who, amount (tabs or commas). */
export function parseUnclearedPaste(text: string): UnclearedLine[] {
  const out: UnclearedLine[] = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const cells = (line.includes("\t") ? line.split("\t") : line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)).map((c) => c.replace(/^"|"$/g, "").trim()).filter((c) => c !== "");
    const date = cells.find((c) => /^\d{1,2}\/\d{1,2}\/\d{2,4}$|^\d{4}-\d{2}-\d{2}$/.test(c));
    const amountCell = [...cells].reverse().find((c) => /^\(?-?\$?[\d,]+(\.\d{1,2})?\)?$/.test(c));
    if (!date || !amountCell) continue;
    const neg = /^\(.*\)$/.test(amountCell) || amountCell.startsWith("-");
    const n = Number(amountCell.replace(/[()$,-]/g, ""));
    if (!Number.isFinite(n) || n === 0) continue;
    const who = cells.filter((c) => c !== date && c !== amountCell).join(" ").trim();
    out.push({ date: toIso(date), who, amount: String(neg ? -n : n) });
  }
  return out;
}

function toIso(d: string): string {
  const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return d;
  const y = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${y}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

/** A verdict as the pill says it. */
export function verdictWords(v: string): { label: string; tone: "good" | "warn" | "bad" | "neutral" | "brand" } {
  switch (v) {
    case "matches": return { label: "Matches", tone: "good" };
    case "explained": return { label: "Explained", tone: "brand" };
    case "accounted_for": return { label: "Accounted for", tone: "good" };
    case "needs_statement": return { label: "Needs your statement", tone: "warn" };
    case "no_file": return { label: "No file", tone: "neutral" };
    default: return { label: "Differs", tone: "bad" };
  }
}

export type CameOver = { kind: string; read_as?: string | null; file_name?: string | null; summary?: Record<string, number> | null; left_out?: number };
export type CameOverRow = { key: string; what: string; added: string; matched: string; leftOut: string; links: { label: string; route: string }[]; note?: string };

/** "What came over" on screen 4, one row per file that came over, in the move's order. */
export function cameOverRows(rows: CameOver[], startDate: string): CameOverRow[] {
  const order = Object.keys(KIND_LABELS);
  const n = (v: unknown) => (v === undefined || v === null ? "" : String(v));
  return [...rows].filter((r) => order.includes(r.kind)).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).map((r) => {
    const s = r.summary || {};
    const left = n(r.left_out ?? s.left_out ?? 0);
    switch (r.kind) {
      case "accounts": return { key: r.kind, what: "Accounts", added: n(s.added), matched: n((s.built_in || 0) + (s.already_here || 0)), leftOut: "0", links: [{ label: "Chart of Accounts", route: "/app/services/stella_ledger_coa" }] };
      case "customers": return { key: r.kind, what: "Customers", added: n(s.added), matched: n(s.matched), leftOut: left, links: [{ label: "Contacts", route: "/app/services/oliver_contacts" }] };
      case "vendors": return { key: r.kind, what: "Vendors", added: n(s.added), matched: n(s.matched), leftOut: left, links: [{ label: "Vendors & Customers", route: "/app/services/stella_ledger_vendors" }] };
      case "products": return { key: r.kind, what: "Products and services", added: n(s.added), matched: n(s.matched), leftOut: left, links: [{ label: "Products & Services", route: "/app/services/oliver_catalog" }] };
      case "open_invoices": return { key: r.kind, what: "Open invoices (carried over)", added: n(s.carried_over), matched: "0", leftOut: left, links: [{ label: "Invoices", route: "/app/services/oliver_invoices" }] };
      case "unpaid_bills": return { key: r.kind, what: "Unpaid bills (carried over)", added: n(s.carried_over), matched: "0", leftOut: left, links: [{ label: "Bills", route: "/app/services/stella_bills" }] };
      case "trial_balance": return { key: r.kind, what: `Opening balances, ${usDate(startDate)}`, added: "1 entry", matched: "", leftOut: n(s.left_out || ""), links: [{ label: "Opening Balances", route: "/app/services/stella_ledger_accounting?tab=opening" }] };
      case "ten99": return { key: r.kind, what: "Paid to contractors this year", added: `${n(s.vendors)} vendors`, matched: "", leftOut: "", links: [{ label: "Vendors & Customers", route: "/app/services/stella_ledger_vendors" }] };
      case "invoice_list": return { key: r.kind, what: "Invoice history", added: n(s.rows), matched: "", leftOut: "", links: [], note: `${n(s.history)} history, never income · ${n(s.after)} normal invoices` };
      default: return { key: r.kind, what: KIND_LABELS[r.kind] || r.kind, added: "", matched: "", leftOut: left, links: [] };
    }
  });
}

/**
 * Gate D (scope section 10a row 5): the old page's "Check the preview." warning, ported until
 * Intuit's test-drive exports confirm each QuickBooks layout (T-EXPORTS). Remove it then.
 */
export const UNCONFIRMED_WARNING =
  "Check the preview. These QuickBooks layouts come from Intuit's help pages and are not yet confirmed against a real QuickBooks export: read What will happen for each file, and open its first 20 rows if anything looks off.";

/** Gate D (10b row 10): bringing a trial balance in replaces opening balances already posted. */
export const REPLACES_WARNING =
  "Bringing it in REPLACES the opening balances you already have (Accounting > Opening Balances). Two sets would double every balance, so the old one is removed in the same step.";

/** The best plain sentence out of an API error (the move answers { error, code }). */
export function errorSentence(e: unknown): string {
  const any = e as { body?: { error?: unknown; details?: unknown }; details?: unknown; message?: string } | null;
  if (any?.body && typeof any.body.error === "string" && any.body.error.trim()) return any.body.error;
  if (typeof any?.details === "string" && any.details.trim()) return any.details;
  const msg = String(any?.message || e || "");
  const at = msg.indexOf("{");
  if (at >= 0) {
    try {
      const j = JSON.parse(msg.slice(at));
      if (typeof j?.error === "string") return j.error;
    } catch { /* not JSON */ }
  }
  return msg || "Something went wrong. Try again.";
}

/** A fresh move id (one per move: it is what makes a double click bring it in once). */
export function newMoveId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/* ═══════════════ The automatic way: Connect QuickBooks (approved 19 Nov 2026) ═══════════════
 * knowledge-base walks\MOCKUP_QBO_AUTO_MOVE_2026-11-19.html, scopes-and-research\
 * SCOPE_QBO_AUTO_MOVE_2026-11-19.md. The server is oliver-api /ledger/move/qbo (or /imports/move/qbo):
 * lib/qboMoveConnection.js and lib/stellaQboRead.js. The Connect card shows only when the server
 * says Connect is available (IA's Intuit app has keys; question 2): until then this page is the
 * files-only page above, unchanged. */

/** What GET /move/qbo answers. */
export type QboReadLine = { kind: string; state: "waiting" | "reading" | "done" | "failed"; count?: unknown; note?: string };
export type QboKindSummary = { count?: number; total?: number; inactive?: number; ten99?: number; tin_last4?: number };
export type QboStatus = {
  available: boolean; connected: boolean; status?: "connected" | "needs_reconnect"; company_name?: string | null;
  environment?: string; scope?: MoveScope; moved?: boolean;
  read?: {
    status: "none" | "reading" | "done" | "failed"; start_date: string | null; started_at?: string | null; read_at?: string | null;
    error?: string | null; progress?: { lines?: QboReadLine[]; throttled?: boolean } | QboReadLine[]; as_of?: string | null;
    summary?: Record<string, QboKindSummary | null> | null;
    errors?: Record<string, string>;
  };
};

/** Step 1's choice, screen 1 of the mockup. */
export function qboWays(scope: MoveScope) {
  return {
    title: "How do you want to bring it over?",
    connect: {
      title: "Connect QuickBooks",
      badge: "Recommended",
      sub: "IDA reads your QuickBooks Online company for you: no exports. About 5 minutes.",
      bullets: [
        "Sign in to QuickBooks and pick your company",
        scope === "oliver"
          ? "IDA reads your customers, products and services, and open invoices"
          : "IDA reads your accounts, customers, vendors, products, invoices, bills and balances",
        "Nothing comes over until you press Bring it all in",
      ],
      button: "Connect QuickBooks",
      connected: (company: string | null | undefined) => `Connected to ${company || "your QuickBooks company"}`,
      readAgain: "Read again",
      desktop: "QuickBooks Online only. Using QuickBooks Desktop? Upload files.",
    },
    files: {
      title: "Upload files",
      sub: scope === "oliver"
        ? "Export three reports from QuickBooks and drop them here. Use this for QuickBooks Desktop, or if you'd rather not connect."
        : "Export nine reports from QuickBooks and drop them here. Use this for QuickBooks Desktop, or if you'd rather not connect.",
      bullets: ["We list each report with QuickBooks' menu path and date", "Drop them in any order; we work out which is which"],
      button: "Upload files",
    },
  };
}

/** The consent box before leaving IDA (screen 2; question 10: an Invoicing-only business reads three things). */
export function qboConsent(scope: MoveScope, startIso: string) {
  const d = shortDate(dayBefore(startIso));
  return {
    title: "Connect QuickBooks",
    sub: "IDA reads your QuickBooks Online company once, for your move. It changes nothing in QuickBooks.",
    readsTitle: "What IDA reads",
    reads: scope === "oliver"
      ? ["Your company name", "Customers", "Products and services", `Invoices open on ${d}`]
      : ["Your company name", "Chart of accounts", "Customers and vendors", "Products and services", `Invoices and bills (open on ${d}, and past invoices)`, "This year's payments to 1099 contractors", `Your trial balance on ${d}`],
    neverTitle: "Never",
    never: ["Changes or deletes anything in QuickBooks", "Payroll", "Your bank sign-in", "Your QuickBooks password (you type it on Intuit's page, not ours)"],
    faint: "A QuickBooks admin has to approve this. You can disconnect any time; after your move IDA disconnects by itself.",
    cancel: "Cancel",
    go: "Continue to QuickBooks",
  };
}

/** The reading screen's line for each kind (screen 3). */
export function qboReadLineLabel(kind: string, asOfIso: string | null): string {
  const d = shortDate(asOfIso || "");
  switch (kind) {
    case "company": return "Your company";
    case "accounts": return "Chart of accounts";
    case "customers": return "Customers";
    case "vendors": return "Vendors";
    case "products": return "Products and services";
    case "open_invoices": return `What customers owed on ${d}`;
    case "unpaid_bills": return `What you owed on ${d}`;
    case "trial_balance": return `Balances on ${d}`;
    case "ten99": return "Paid to contractors this year";
    case "invoice_list": return "Past invoices";
    default: return KIND_LABELS[kind] || kind;
  }
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** The count on a reading line, once it is read: "58 accounts", "212", "18 invoices". */
export function qboReadLineCount(kind: string, count: unknown): string {
  if (kind === "company") return typeof count === "string" ? count : "";
  const s = (count && typeof count === "object" ? count : {}) as QboKindSummary;
  const n = Number(s.count || 0);
  switch (kind) {
    case "accounts": return plural(n, "account", "accounts");
    case "open_invoices": return plural(n, "invoice", "invoices");
    case "unpaid_bills": return plural(n, "bill", "bills");
    case "trial_balance": return plural(n, "account", "accounts");
    case "ten99": return plural(n, "vendor", "vendors");
    default: return n.toLocaleString("en-US");
  }
}

/** The reading lines in the order the screen shows them (the company first), from what the server sent. */
export function qboReadLines(status: QboStatus, scope: MoveScope): QboReadLine[] {
  const p = status.read?.progress;
  const lines = Array.isArray(p) ? p : p?.lines || [];
  const order = ["company", ...kindsFor(scope)];
  return order.map((k) => lines.find((l) => l.kind === k) || { kind: k, state: "waiting" as const });
}

/** "10:42 AM" from an ISO time. */
export function readAtTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export const QBO_READING = {
  title: (company: string | null | undefined) => `Reading ${company || "your company"} from QuickBooks`,
  sub: (asOfIso: string) => `As of ${usDate(asOfIso)}, the day before your books start. You can leave this page; it keeps going.`,
  throttled: "QuickBooks asked us to wait a minute. Still reading; you don't need to do anything.",
  reading: "Reading",
  done: "Done",
};

export type WhatWeReadRow = { kind: string; what: string; howMany: string; from: string; failed?: string };

/** "What we read" (screen 4): one row per kind, from the read's summary. */
export function whatWeReadRows(status: QboStatus, scope: MoveScope): WhatWeReadRow[] {
  const read = status.read;
  const asOf = read?.as_of || (read?.start_date ? dayBefore(read.start_date) : "");
  const d = shortDate(asOf);
  const year = asOf.slice(0, 4);
  const s = read?.summary || {};
  const out: WhatWeReadRow[] = [];
  for (const k of kindsFor(scope)) {
    const x = (s[k] || {}) as QboKindSummary;
    const n = Number(x.count || 0);
    const failed = read?.errors?.[k];
    const row = (what: string, howMany: string, from: string) => { out.push({ kind: k, what, howMany: failed ? "" : howMany, from, ...(failed ? { failed } : {}) }); };
    switch (k) {
      case "accounts": row("Chart of accounts", plural(n, "account", "accounts"), "Your accounts list"); break;
      case "customers": row("Customers", n.toLocaleString("en-US"), `Active customers, with their billing address${x.inactive ? `; ${x.inactive} inactive with invoices` : ""}`); break;
      case "vendors": row("Vendors", n.toLocaleString("en-US"), `Active vendors; ${Number(x.ten99 || 0)} marked for 1099`); break;
      case "products": row("Products and services", n.toLocaleString("en-US"), "Your products and services list"); break;
      case "open_invoices": row(`What customers owed on ${d}`, `${plural(n, "invoice", "invoices")}, ${money(x.total || 0)}`, `Accounts receivable aging detail, as of ${usDate(asOf)}`); break;
      case "unpaid_bills": row(`What you owed on ${d}`, `${plural(n, "bill", "bills")}, ${money(x.total || 0)}`, `Accounts payable aging detail, as of ${usDate(asOf)}`); break;
      case "trial_balance": row(`Balances on ${d}`, plural(n, "account", "accounts"), `Trial balance, 01/01/${year} to ${usDate(asOf)}`); break;
      case "ten99": row("Paid to contractors this year", `${plural(n, "vendor", "vendors")}, ${money(x.total || 0)}`, "Bill payments and checks to your 1099 vendors (QuickBooks has no 1099 report to read)"); break;
      case "invoice_list": row("Past invoices", n.toLocaleString("en-US"), "Every invoice, all dates"); break;
    }
  }
  return out;
}

export const QBO_WHAT_WE_READ = {
  bannerLead: (time: string) => `Read from QuickBooks${time ? ` at ${time}` : ""}:`,
  banner: (company: string | null | undefined, asOfIso: string) => `${company || "Your company"}, as of ${usDate(asOfIso)}. Nothing has come over yet.`,
  readAgain: "Read again",
  different: "Use a different QuickBooks company",
  title: "What we read",
  columns: ["What", "How many", "From QuickBooks"] as const,
  leaveOut: "Leave past invoices out",
  bringBack: "Bring past invoices in",
  leftOut: "Left out: your past invoices stay in QuickBooks.",
  check: "Check them",
  checkNote: "The check writes nothing.",
  readOneAgain: "Read this one again",
  uploadInstead: "Upload this file instead",
  readFailed: "QuickBooks could not be read. Read again, or upload files.",
};

/** "We read it as" for a row read from QuickBooks (screen 5): "Chart of accounts, 58 accounts". */
export function qboReadAs(kind: string | null, rows: number, dayBeforeIso: string): string {
  const d = shortDate(dayBeforeIso);
  switch (kind) {
    case "accounts": return `Chart of accounts, ${plural(rows, "account", "accounts")}`;
    case "customers": return `Customers, ${rows.toLocaleString("en-US")}`;
    case "vendors": return `Vendors, ${rows.toLocaleString("en-US")}`;
    case "products": return `Products and services, ${rows.toLocaleString("en-US")}`;
    case "open_invoices": return `What customers owed on ${d}, ${plural(rows, "invoice", "invoices")}`;
    case "unpaid_bills": return `What you owed on ${d}, ${plural(rows, "bill", "bills")}`;
    case "trial_balance": return `Balances on ${d}, ${plural(rows, "account", "accounts")}`;
    case "ten99": return "Paid to contractors this year";
    case "invoice_list": return `Past invoices, ${rows.toLocaleString("en-US")}`;
    default: return kind ? KIND_LABELS[kind] || kind : "";
  }
}

/** The check's first column says when it was read, unless the row already names its date. */
export function qboRowReadAt(fileName: string, readAt: string | null | undefined): string {
  if (/as of|this year|all dates/i.test(fileName)) return "";
  const t = readAtTime(readAt);
  return t ? `read ${t}` : "";
}

/** Question 5, on the check's Vendors row: `n` vendors with the last four, of `of` marked for 1099. */
export function qboTaxIdNote(n: number, of: number = n): string {
  const tail = `"Tax ID ends" and those four digits; the 1099 worksheet asks for the full number (or sends a W-9 request).`;
  if (of > n) return `QuickBooks shares only the last four digits. Of the ${of} vendors marked for 1099, ${n} ${n === 1 ? "comes" : "come"} over as ${tail}`;
  return n === 1
    ? `QuickBooks shares only the last four digits. The vendor marked for 1099 comes over as ${tail}`
    : `QuickBooks shares only the last four digits. The ${n} vendors marked for 1099 come over as ${tail}`;
}
export const QBO_TAX_ID_DROP = "Or drop your Vendor Contact List file to fill them all";
/** Question 4, on the check's 1099 row. */
export const QBO_TEN99_NOTE = { before: "To use QuickBooks' own 1099 report instead, ", link: "drop that file here", after: "." };
/** Under the bank card (screen 5): the uncleared lines are still typed. */
export const QBO_BANK_STILL_TYPED = "Still typed, as today: QuickBooks does not yet tell IDA which checks had cleared the bank on a date.";

type PlanLike = { start_date: string; files: { kind: string | null; status: string; summary: Record<string, number> | null }[]; quickbooks?: { read_at?: string | null } | null };

/** The Bring it all in confirm for a move read from QuickBooks (screen 6). */
export function qboBringInSentence(plan: PlanLike): string {
  const f = (k: string) => plan.files.find((x) => x.kind === k && x.status !== "not_in_plan")?.summary || null;
  const parts: string[] = [];
  const acc = f("accounts"); if (acc) parts.push(plural(Number(acc.rows || 0), "account", "accounts"));
  const cus = f("customers"); if (cus) parts.push(plural(Number(cus.added || 0) + Number(cus.matched || 0), "customer", "customers"));
  const ven = f("vendors"); if (ven) parts.push(plural(Number(ven.added || 0) + Number(ven.matched || 0), "vendor", "vendors"));
  const pro = f("products"); if (pro) parts.push(`${Number(pro.added || 0) + Number(pro.matched || 0)} products and services`);
  const oi = f("open_invoices"); if (oi) parts.push(plural(Number(oi.carried_over || 0), "carried-over invoice", "carried-over invoices"));
  const ub = f("unpaid_bills"); if (ub) parts.push(plural(Number(ub.carried_over || 0), "carried-over bill", "carried-over bills"));
  if (f("trial_balance")) parts.push(`the opening entry dated ${usDate(plan.start_date)}`);
  const il = f("invoice_list"); if (il) parts.push(plural(Number(il.rows || 0), "past invoice", "past invoices"));
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}` : parts.join("");
  const month = new Date(`${plan.start_date}T00:00:00Z`).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  const time = readAtTime(plan.quickbooks?.read_at);
  return `IDA adds what was read from QuickBooks${time ? ` at ${time}` : ""}: ${list}. You can undo the move until ${month} is closed.`;
}

/** Step 4's connection line (question 3). */
export function qboConnectedLine(company: string | null | undefined, startIso: string) {
  const month = new Date(`${startIso}T00:00:00Z`).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  return {
    title: "QuickBooks is still connected (read only)",
    sub: `${company ? `${company}. ` : ""}IDA disconnects by itself when Undo the move closes (after ${month} is closed).`,
    button: "Disconnect QuickBooks",
    done: "QuickBooks is disconnected. IDA can no longer read it.",
  };
}

/** Screen 7: when something goes wrong, plain words and always a way on. `code` is the callback's or the server's. */
export function qboProblem(code: string | null | undefined): { title: string; text: string; connect?: boolean; files?: boolean; reconnect?: boolean } | null {
  switch (code) {
    case "cancelled": return { title: "Cancelled at Intuit", text: "You didn't finish connecting, so nothing was read.", connect: true, files: true };
    case "not_admin": return { title: "Not a QuickBooks admin", text: "QuickBooks says a company admin has to approve this. Ask your QuickBooks admin to connect, or upload files.", files: true };
    case "qbo_needs_reconnect":
    case "needs_reconnect": return { title: "Connection expired", text: "QuickBooks needs you to sign in again before IDA can read.", reconnect: true };
    case "connect_failed": return { title: "Could not connect", text: "QuickBooks could not finish connecting, so nothing was read. Try again, or upload files.", connect: true, files: true };
    case "not_available": return { title: "Not available yet", text: "Connect QuickBooks is not available yet. Upload files instead.", files: true };
    default: return null;
  }
}
