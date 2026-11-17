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
export function startDateHelp(start: string, scope: MoveScope): string {
  const before = usDate(dayBefore(start));
  const base = `Pick the first day of the month after the last month you reconciled in QuickBooks. Run every QuickBooks report below as of the day before: ${before}.`;
  if (scope === "full" && isMidYear(start)) {
    return `${base} This is mid-year, so this year's income and expense so far come over too (they make this year's Profit and Loss whole).`;
  }
  return base;
}

export type QboFileStep = { kind: string; report: string; path: string; when: string; note?: string };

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
    { kind: "ten99", report: "1099 Transactions detail report", path: `Reports > Standard reports > 1099 Transactions detail report, this year to ${day} > Export to Excel`, when: "this year", note: "(only if you pay contractors)" },
    { kind: "invoice_list", report: "Invoice List", path: "Reports > Standard reports > Invoice List, all dates > Export to Excel", when: "all dates", note: "(optional: past invoices show on each customer, never as income)" },
  ];
  return scope === "oliver" ? all.filter((f) => ["customers", "products", "open_invoices"].includes(f.kind)) : all;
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
