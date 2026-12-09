// StellaLedgerInboxPage — Ledger → Inbox.
//
// The needs-review queue (status IN needs_categorization / flagged) — the core
// bookkeeping UX. Reads GET /ledger/inbox kept whole (getFull) so the real
// total in pagination.total is the number on screen, 100 rows a page with the
// shared Pager (Previous / "101-200 of 305" / Next), as Invoices pages (BASE-6,
// 29 Nov 2026; it was "Show N more", which kept adding to one long list).
//
// One line at a time: every needs_categorization row carries an inline
// SEARCHABLE category picker (Brandon's walkthrough, 2026-08-13: "a search
// option in the ledger inbox so you can easily find an account") plus a
// one-tap "Categorize" that PATCHes /ledger/transactions/:id with
// { coa_account_id, status: 'categorized' }. "Personal" PATCHes
// { status: 'personal' } at once — no browser box — and the line that says so
// carries Undo, which PATCHes the line back to the status it had
// (undoPersonalBody in inboxBulk.ts).
//
// Many at once (the owner, 2 Oct 2026: "I'd like to be able to once a week go
// in and just hit bulk assign button and it allows me to check multiple items
// then assign it to a category or personal item"): "Bulk assign" turns on
// selection mode — a checkbox per row, shift-click for a range, "Select all N
// shown", and one bar (InboxBulkBar) with "Assign N to this category" and
// "Mark N personal". Each is sent as POST /ledger/transactions/bulk, 50 lines
// a request with the bar counting how far it has got; the answer is said in
// one line (in the sticky bar, so it is on screen wherever the owner has
// scrolled) from the per-row reasons, the list reloads, and selection mode
// stays on for the next batch. The bar is the shared BulkBar (BASE-16, 29 Nov
// 2026): in the page flow above the list, never sticky over it.
//
// Never a dead control: if there are no categories, or they failed to load,
// the row says so in words with the way to the categories page — never a
// greyed picker with no reason. Row click opens the TransactionDetailModal
// (outside selection mode) so a line can be memo'd / split / voided.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";
import { DataTable, EmptyState, Button, FilterBar, Pager, type Column } from "../../components/oliver/ui";
import { CheckCircle2, ListChecks } from "lucide-react";
import { StellaShell, STELLA_RASPBERRY, STELLA_PETAL, fmtMoney } from "./StellaShell";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { CoaPicker } from "./CoaPicker";
import { INBOX_WORDS, CLOSED_MONTH_WORDS } from "./inboxWords";
import { readAllRows, needsReviewLines, NEEDS_REVIEW_ROUTE, TXN_PAGE } from "./transactionsRows";
import { monthEndRoute } from "./accounting/monthEndWords";
import { TransactionDetailModal, type DetailTxn } from "./TransactionDetailModal";
import type { CoaAccount } from "./RecordTransactionModal";
import { CategoryNote, InboxBulkBar } from "./InboxBulkBar";
import {
  INBOX_MATCH_BUTTON, INBOX_ONE_CLICK_TITLE, INBOX_MATCHING, INBOX_UNDO_MATCH, INBOX_UNMATCHING, inboxMatchedWords, inboxUnmatchedWords, oneClickMatchBody,
  type MoneyOutData,
} from "./matchMoneyOutWords";
import { LearnedRulesWindow } from "./LearnedRulesWindow";
import { learnedLinkLabel, transferButtonTitle, transferDoneWords, type TransferHint } from "./learnedRulesWords";
import { STELLA_SETUP_ROUTES } from "./stellaSetupSteps";
import {
  INBOX_PAGE_SIZE, EMPTY_SELECTION, MONEY_IN_PERSONAL_RULE,
  canMarkPersonal, plainReason, personalSplit, assignSplit, assignSkipRule,
  clickRow, selectAllShown, allShownSelected, selectedShown,
  sendBulk, bulkResultSentence, queueLine, shownNote, pageAfterRead,
  readInboxEnvelope, undoPersonalBody, categoryProblem,
  approveTargets, approveLabel, approveBody, suggestionTitle, monthList,
  type BulkAction, type InboxSelection,
} from "./inboxBulk";

// GET /ledger/inbox row — raw stella.[transaction] columns (subset we use).
interface InboxItem {
  transaction_id: string;
  posted_date: string;
  description: string | null;
  memo: string | null;
  amount_signed: number | string;
  direction: string; // inflow | outflow
  status: string; // needs_categorization | flagged
  coa_account_id: string | null;
  raw_source?: string | null;
  /** Where the line came from, in words: "Capital One · Venture X ••7800", "Statement file · personal card" (19 Oct 2026). */
  source_account?: string | null;
  trust_flags?: string[] | null;
  is_reimbursable?: boolean | number | null;
  reimbursed_at?: string | null;
  // True for money out; for money in only when the line came from a bank
  // connection the owner marked as a personal card. (A SQL BIT: true/false or 1/0.)
  can_mark_personal?: boolean | number | null;
  // STELLA pack 2, item 3 — what the ledger LEARNED from the owner correcting
  // rows like this one before. A suggestion, never an answer: nothing is
  // applied until somebody presses Categorize, because setting the category is
  // what puts the line in the books.
  /** G1 (28 Nov 2026): this money-out bank line is surely already in the books (a bill payment, a receipt). */
  /** The line's date is in a month the owner closed (the server reads the closed periods). */
  in_closed_period?: boolean | null;
  match_hint?: { kind: "bill_payment" | "receipt" | "pay_bill"; label: string; /** false: it looks like this one but STELLA is not sure, so the button opens the line */ sure?: boolean } | null;
  /** RR-s6.2 (28 Nov 2026): a payment to a card, or a move between own accounts: never offered an expense. */
  transfer_hint?: TransferHint | null;
  suggestion?: {
    /** A learned Personal rule (19 Oct 2026): approve marks the line personal. */
    personal?: boolean;
    coa_account_id: string | null;
    coa_code: string | null;
    account_name: string | null;
    confidence: number;
    matched_on: string;
    matched_value: string;
    hit_count: number;
    source: string;
    why: string;
  } | null;
}

interface Notice {
  tone: "ok" | "problem";
  text: string;
  /** A line just marked Personal — the notice offers Undo for it. */
  undo?: InboxItem;
  /** A line just matched in one press: the notice offers Undo (POST unmatch). */
  unmatch?: InboxItem;
}

const STATUS_PILL: Record<string, { bg: string; color: string; label: string }> = {
  needs_categorization: { bg: "#FEF3C7", color: "#92400E", label: "Uncategorized" },
  flagged: { bg: "#FEE2E2", color: "#991B1B", label: "Flagged" },
};

const FILTER_PILLS = [
  { key: "all", label: "All" },
  { key: "needs_categorization", label: "Uncategorized" },
  { key: "flagged", label: "Flagged" },
];

function fmtDate(d?: string | null) {
  if (!d) return "—";
  const [y, mo, day] = String(d).slice(0, 10).split("-").map(Number);
  if (y && mo && day) return new Date(y, mo - 1, day).toLocaleDateString();
  return new Date(d).toLocaleDateString();
}

function toNum(v: number | string | null | undefined): number {
  const n = typeof v === "string" ? Number(v) : v ?? 0;
  return Number.isFinite(n as number) ? (n as number) : 0;
}

function sentenceOf(e: unknown, fallback: string): string {
  return plainReason(e) || fallback;
}

function leftLine(n: number): string {
  return n <= 0 ? "Inbox zero: all caught up." : `${n} left to review.`;
}

/** The inbox row's category box: the shared CoaPicker (type fuel, rent, payroll), compact on a computer. */
function CoaCombobox({ accounts, direction, value, onChange, disabled }: { accounts: CoaAccount[]; direction: string; value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const { isPhone } = useBreakpoint();
  return (
    <CoaPicker accounts={accounts} value={value} onChange={onChange} disabled={disabled}
      preferredType={direction === "inflow" ? "revenue" : "expense"}
      width={isPhone ? "100%" : 220} placeholder="Search categories… (fuel, rent)" />
  );
}

export function StellaLedgerInboxPage() {
  const { get, getFull, patch, post, ready } = useStellaApi();
  // Phone (mobile app scope; the audit's top priority): one card per line with
  // the category picker, Categorize and Personal on the card (DataTable cards).
  const { isPhone } = useBreakpoint();
  const [rows, setRows] = useState<InboxItem[]>([]);
  // pagination.total from the API — the real size of the queue, not what is loaded.
  const [total, setTotal] = useState(0);
  const [coa, setCoa] = useState<CoaAccount[]>([]);
  const [coaState, setCoaState] = useState<"loading" | "ok" | "failed">("loading");
  const [loading, setLoading] = useState(true);
  // The page of the queue on screen (BASE-6): 100 lines a page.
  const [page, setPage] = useState(1);
  const [error, setError] = useState<unknown>(null);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [approving, setApproving] = useState(false);
  // One press: every shown line with a suggestion is applied the way you would
  // have pressed it (a category, or Personal); the rest stay for you.
  const approveAll = async () => {
    const targets = approveTargets(filtered);
    if (!targets.length) return;
    const wholeInbox = filter === "all" && !search.trim();
    setApproving(true);
    try {
      const r = await post<{ message?: string; categorized?: number; personal?: number; refused?: number; left?: number }>(
        "/ledger/inbox/apply-suggestions", approveBody(targets, wholeInbox));
      setNotice({ tone: r?.refused ? "problem" : "ok", text: r?.message || "Approved." });
      await loadPage(page);
    } catch (e) {
      setNotice({ tone: "problem", text: sentenceOf(e, "The suggestions couldn't be approved. Please try again.") });
    } finally {
      setApproving(false);
    }
  };
  const [detail, setDetail] = useState<InboxItem | null>(null);
  // Per-row pending category pick for the inline quick-categorize combobox.
  const [picks, setPicks] = useState<Record<string, string>>({});
  // Plain text filter over the inbox rows themselves (counterparty/description).
  const [search, setSearch] = useState("");
  // Selection mode ("Bulk assign").
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<InboxSelection>(EMPTY_SELECTION);
  const [bulkCoa, setBulkCoa] = useState("");
  const [askPersonal, setAskPersonal] = useState(false);
  const [bulkBusy, setBulkBusy] = useState<BulkAction | null>(null);
  const [bulkProgress, setBulkProgress] = useState<{ sent: number; total: number } | null>(null);

  // Pre-select what we learned, so accepting a suggestion is ONE press and
  // disagreeing with it is a normal change of the same picker. A suggestion
  // that had to be typed out again would teach nobody anything.
  const preselect = useCallback((page: InboxItem[]) => {
    setPicks((prev) => {
      const next = { ...prev };
      for (const r of page) {
        if (r.suggestion?.coa_account_id && !r.suggestion.personal && !next[r.transaction_id]) next[r.transaction_id] = r.suggestion.coa_account_id;
      }
      return next;
    });
  }, []);

  // When the queue is empty, count the lines Transactions shows as needing a category, so the two screens agree.
  const [elsewhere, setElsewhere] = useState(0);
  useEffect(() => {
    if (!ready || loading || rows.length) { setElsewhere(0); return; }
    let alive = true;
    (async () => {
      try {
        const [txns, accounts] = await Promise.all([
          readAllRows((offset) => get<Array<{ status: string | null; coa_account_id: string | null }>>(`/ledger/transactions?limit=${TXN_PAGE}&offset=${offset}`)),
          get<CoaAccount[]>("/ledger/coa").catch(() => [] as CoaAccount[]),
        ]);
        const names = new Map((accounts || []).map((a) => [a.coa_account_id, a.name] as const));
        if (alive) setElsewhere(needsReviewLines(txns || [], (id) => names.get(id)).length);
      } catch { if (alive) setElsewhere(0); }
    })();
    return () => { alive = false; };
  }, [ready, loading, rows.length, get]);

  const inboxPage = useCallback(
    async (offset: number) =>
      readInboxEnvelope<InboxItem>(await getFull<unknown>(`/ledger/inbox?limit=${INBOX_PAGE_SIZE}&offset=${offset}`)),
    [getFull]
  );

  // Read one page of the queue. When the lines on it were all just cleared (a
  // batch, Approve all), show the last page there still is.
  const loadPage = useCallback(async (asked: number) => {
    setLoading(true);
    setError(null);
    try {
      let p = Math.max(1, asked);
      let got = await inboxPage((p - 1) * INBOX_PAGE_SIZE);
      const back = pageAfterRead(p, got);
      if (back != null) {
        p = back;
        got = await inboxPage((p - 1) * INBOX_PAGE_SIZE);
      }
      setRows(got.rows);
      setTotal(Math.max(got.total, got.rows.length));
      setPage(p);
      preselect(got.rows);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [inboxPage, preselect]);

  useEffect(() => {
    if (ready) loadPage(1);
  }, [ready, loadPage]);

  // Categories once per page — feed every row's picker, the bulk bar, AND the
  // detail modal (which skips its own fetch when handed a list). The API
  // creates the standard categories on this first read for a business that
  // never had any.
  const loadCoa = useCallback(async () => {
    setCoaState("loading");
    try {
      setCoa((await get<CoaAccount[]>("/ledger/coa")) || []);
      setCoaState("ok");
    } catch {
      setCoa([]);
      setCoaState("failed");
    }
  }, [get]);

  useEffect(() => {
    if (ready) loadCoa();
  }, [ready, loadCoa]);

  const filtered = useMemo(() => {
    let out = rows;
    if (filter !== "all") out = out.filter((r) => (r.status || "needs_categorization") === filter);
    const q = search.trim().toLowerCase();
    if (q) {
      out = out.filter(
        (r) =>
          (r.description || "").toLowerCase().includes(q) ||
          (r.memo || "").toLowerCase().includes(q)
      );
    }
    return out;
  }, [rows, filter, search]);

  const shownIds = useMemo(() => filtered.map((r) => r.transaction_id), [filtered]);
  const picked = useMemo(() => selectedShown(filtered, sel), [filtered, sel]);
  const personal = useMemo(() => personalSplit(picked), [picked]);

  const activeCoa = useMemo(
    () => coa.filter((a) => a.is_active !== false && a.is_active !== 0),
    [coa]
  );
  // One category for a pick that mixes money in and out: the lines going the
  // other way from an income/expense category are left out, and counted.
  const bulkCoaType = activeCoa.find((a) => a.coa_account_id === bulkCoa)?.type ?? null;
  const assign = useMemo(() => assignSplit(picked, bulkCoaType), [picked, bulkCoaType]);
  const pickerProblem = categoryProblem({
    loading: coaState === "loading",
    failed: coaState === "failed",
    count: activeCoa.length,
  });
  const categoryNote = pickerProblem ? (
    <CategoryNote problem={pickerProblem} onRetry={coaState === "failed" ? loadCoa : undefined} />
  ) : null;

  // A line that leaves the queue on screen; the total follows it.
  function dropRow(id: string) {
    setRows((prev) => prev.filter((x) => x.transaction_id !== id));
    setTotal((t) => Math.max(0, t - 1));
    setSel((s) => {
      if (!s.ids.has(id)) return s;
      const ids = new Set(s.ids);
      ids.delete(id);
      return { ids, anchor: s.anchor };
    });
  }

  // RR-s6.2: one press books a transfer to the account the money moved to (never an expense). When
  // STELLA cannot tell which account, the press opens the line so the owner picks.
  async function markTransfer(r: InboxItem) {
    const hint = r.transfer_hint;
    if (!hint) return;
    if (!hint.coa_account_id) { setDetail(r); return; }
    setBusy(r.transaction_id);
    try {
      await patch(`/ledger/transactions/${r.transaction_id}`, { coa_account_id: hint.coa_account_id, status: "categorized" });
      dropRow(r.transaction_id);
      setNotice({ tone: "ok", text: `${transferDoneWords(r.description, hint)} ${leftLine(total - 1)}` });
    } catch (e) {
      setNotice({ tone: "problem", text: sentenceOf(e, "That line couldn't be marked as a transfer. Please try again.") });
    } finally {
      setBusy(null);
    }
  }

  // RR-s6.3: "What STELLA learned", the standard window, opened from a link beside Edit categories.
  const [learnedOpen, setLearnedOpen] = useState(false);
  const [learnedCount, setLearnedCount] = useState<number | null>(null);
  const loadLearnedCount = useCallback(() => {
    get<unknown[]>("/ledger/learned-rules").then((rows) => setLearnedCount(Array.isArray(rows) ? rows.length : null)).catch(() => setLearnedCount(null));
  }, [get]);
  useEffect(() => { if (ready) loadLearnedCount(); }, [ready, loadLearnedCount]);

  async function categorize(r: InboxItem) {
    const coaAccountId = picks[r.transaction_id];
    if (!coaAccountId) return;
    setBusy(r.transaction_id);
    try {
      await patch(`/ledger/transactions/${r.transaction_id}`, {
        coa_account_id: coaAccountId,
        status: "categorized",
      });
      const category = activeCoa.find((a) => a.coa_account_id === coaAccountId);
      dropRow(r.transaction_id);
      setNotice({
        tone: "ok",
        text: `Categorized "${r.description || "transaction"}" as ${category?.name || "that category"}. ${leftLine(total - 1)}`,
      });
      setPicks((prev) => {
        const { [r.transaction_id]: _gone, ...rest } = prev;
        return rest;
      });
    } catch (e) {
      setNotice({ tone: "problem", text: sentenceOf(e, "That line couldn't be categorized. Please try again.") });
    } finally {
      setBusy(null);
    }
  }

  // "Personal" (Brandon's walkthrough, 2026-08-13) — exclude a personal charge
  // from the books in one tap, at once: no browser box. The line that says so
  // offers Undo, so a slip costs one more press instead of a question every time.
  async function markPersonal(r: InboxItem) {
    setBusy(r.transaction_id);
    try {
      await patch(`/ledger/transactions/${r.transaction_id}`, { status: "personal" });
      dropRow(r.transaction_id);
      setNotice({
        tone: "ok",
        text: `Marked "${r.description || "transaction"}" personal: it's out of your books. ${leftLine(total - 1)}`,
        undo: r,
      });
    } catch (e) {
      setNotice({ tone: "problem", text: sentenceOf(e, "That line couldn't be marked personal. Please try again.") });
    } finally {
      setBusy(null);
    }
  }

  // Undo puts the line back exactly as it was: its old status (marking a line
  // personal leaves its "needs reimbursement" flag alone, so that is all).
  async function undoPersonal(r: InboxItem) {
    setBusy(r.transaction_id);
    try {
      await patch(`/ledger/transactions/${r.transaction_id}`, undoPersonalBody(r));
      setNotice({ tone: "ok", text: `"${r.description || "That line"}" is back in your inbox.` });
      await loadPage(page);
    } catch (e) {
      setNotice({ tone: "problem", text: `We couldn't put it back: ${sentenceOf(e, "please try again")}` });
    } finally {
      setBusy(null);
    }
  }

  // Brandon 8 Dec 2026: a line STELLA is sure of (match_hint, from its own ranking) matches in one press, Undo right after.
  // The press asks for the same best match the window shows and sends the same body its button sends; with no single
  // best match, or any refusal, the line opens in its window as it always did.
  async function matchOnePress(r: InboxItem) {
    if (r.match_hint?.sure === false) { setDetail(r); return; }
    setBusy(r.transaction_id);
    try {
      const cand = await get<{ can_match?: boolean; money_out?: MoneyOutData | null }>(`/ledger/transactions/${r.transaction_id}/match-candidates`);
      const body = cand?.money_out?.matched ? null : oneClickMatchBody(cand?.money_out?.best);
      if (!body) { setBusy(null); setDetail(r); return; }
      const res = await post<{ message?: string }>(`/ledger/transactions/${r.transaction_id}/match`, body);
      dropRow(r.transaction_id);
      setNotice({ tone: "ok", text: `${res?.message || inboxMatchedWords(r.description, "")} ${leftLine(total - 1)}`.replace(/\s+/g, " ").trim(), unmatch: r });
    } catch {
      setDetail(r);
    } finally {
      setBusy(null);
    }
  }

  async function undoMatch(r: InboxItem) {
    setBusy(r.transaction_id);
    try {
      await post(`/ledger/transactions/${r.transaction_id}/unmatch`, {});
      setNotice({ tone: "ok", text: inboxUnmatchedWords(r.description) });
      await loadPage(page);
    } catch (e) {
      setNotice({ tone: "problem", text: `We couldn't put it back: ${sentenceOf(e, "please try again")}` });
    } finally {
      setBusy(null);
    }
  }

  async function runBulk(action: BulkAction) {
    const targets = action === "personal" ? personal.eligible : assign.eligible;
    const skipped = action === "personal" ? personal.skipped : assign.skipped;
    const skippedWhy = action === "personal" ? MONEY_IN_PERSONAL_RULE : assignSkipRule(assign.skippedSide);
    if (!targets.length) return;
    if (action === "categorize" && !bulkCoa) return;
    const categoryName = action === "categorize"
      ? activeCoa.find((a) => a.coa_account_id === bulkCoa)?.name || null
      : null;
    // The dates name the months a closed-period refusal falls in.
    const datesById = new Map(targets.map((r) => [r.transaction_id, r.posted_date]));
    setAskPersonal(false);
    setBulkBusy(action);
    setBulkProgress({ sent: 0, total: targets.length });
    setNotice(null);
    // POST /ledger/transactions/bulk, 50 lines a request, counted on the bar;
    // only ever the category picked in the bar, never a suggestion.
    const { answer, unsent } = await sendBulk(post, action, targets.map((r) => r.transaction_id), bulkCoa,
      (sent, all) => setBulkProgress({ sent, total: all }));
    // Red whenever something did not go through, so a refusal is noticed.
    setNotice({
      tone: answer.done > 0 && !answer.failed && !unsent ? "ok" : "problem",
      text: bulkResultSentence({ action, categoryName, answer, skipped, skippedWhy, unsent, datesById }),
    });
    // Selection mode stays on for the next batch; the picks start fresh.
    setSel(EMPTY_SELECTION);
    setBulkBusy(null);
    setBulkProgress(null);
    await loadPage(page);
  }

  function toggle(r: InboxItem, shift: boolean) {
    setSel((s) => clickRow(s, shownIds, r.transaction_id, shift));
  }

  function startSelecting() {
    setSelecting(true);
    setSel(EMPTY_SELECTION);
    setAskPersonal(false);
  }

  function stopSelecting() {
    setSelecting(false);
    setSel(EMPTY_SELECTION);
    setAskPersonal(false);
  }

  const columns: Column<InboxItem>[] = [
    {
      key: "posted_date",
      header: "Date",
      phone: "hide",
      // BASE-7 (28 Nov 2026): click the heading to sort.
      sortable: true,
      sortAccessor: (r) => String(r.posted_date || "").slice(0, 10),
      render: (r) => <span style={{ fontSize: 11, color: "#0B1C24" }}>{fmtDate(r.posted_date)}</span>,
    },
    {
      key: "description",
      header: "Description",
      phone: "title",
      render: (r) => (
        <div>
          {isPhone && <div style={{ fontSize: 12, fontWeight: 500, color: "#5A7A8A" }}>{fmtDate(r.posted_date)}</div>}
          <div style={{ fontSize: isPhone ? 15 : 12, fontWeight: 600, color: "#0B1C24" }}>{r.description || "—"}</div>
          {r.source_account && <div data-source-account="1" style={{ fontSize: 10, color: "#5A7A8A" }}>{r.source_account}</div>}
          {r.memo && <div style={{ fontSize: 10, color: "#94A3B8" }}>{r.memo}</div>}
        </div>
      ),
    },
    {
      key: "amount_signed",
      header: "Amount",
      align: "right",
      phone: "amount",
      sortable: true,
      sortAccessor: (r) => toNum(r.amount_signed),
      render: (r) => {
        const n = toNum(r.amount_signed);
        return (
          <span style={{ fontSize: 12, fontWeight: 600, color: n >= 0 ? "#047857" : "#0B1C24", fontVariantNumeric: "tabular-nums" }}>
            {n >= 0 ? "+" : "−"}
            {fmtMoney(Math.abs(n))}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Reason",
      phone: "status",
      render: (r) => {
        const p = STATUS_PILL[r.status] || STATUS_PILL.needs_categorization;
        return (
          <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 99, background: p.bg, color: p.color, fontSize: 11, fontWeight: 600 }}>
            {p.label}
          </span>
        );
      },
    },
    {
      key: "suggestion",
      header: "What we think",
      render: (r) =>
        r.match_hint ? (
          <span data-tour="stella-inbox-match-hint" style={{ fontSize: 11, fontWeight: 600, color: STELLA_RASPBERRY, lineHeight: 1.35 }}>{r.match_hint.label}</span>
        ) : r.transfer_hint ? (
          <span data-tour="stella-inbox-transfer-hint" style={{ fontSize: 11, fontWeight: 600, color: "#0B1C24", lineHeight: 1.35 }}>{r.transfer_hint.label}</span>
        ) : r.suggestion ? (
          <span
            title={suggestionTitle(r.suggestion)}
            style={{ display: "inline-flex", flexDirection: "column", gap: 1 }}
          >
            <span style={{ fontSize: 11, fontWeight: 600, color: r.suggestion.personal ? "#92400E" : STELLA_RASPBERRY }}>
              {r.suggestion.personal ? "Personal" : r.suggestion.account_name || "—"}
            </span>
            <span style={{ fontSize: 10, color: "#94A3B8" }}>{r.suggestion.why}</span>
          </span>
        ) : (
          <span style={{ fontSize: 11, color: "#CBD5E1" }}>—</span>
        ),
    },
  ];

  // Outside selection mode each row carries its own controls. In selection
  // mode the one bar above the table does the work, so the rows stay quiet and
  // "What we think" is the last column — what you select by.
  if (!selecting) {
    columns.push({
      key: "categorize",
      header: "Quick categorize",
      align: "right",
      phone: "full",
      // stopPropagation so the inline controls don't ALSO open the row's
      // detail modal (rows are clickable — see onRowClick below).
      render: (r) => {
        if (r.status !== "needs_categorization") {
          return <span style={{ fontSize: 11, color: "#94A3B8" }}>Open to review</span>;
        }
        // A line in a closed month offers nothing that would be refused: it says the month is closed and where
        // to reopen it (D-CODEX-INBOX-MATCH-CLOSED-MONTH, 7 Dec 2026).
        if (r.in_closed_period) {
          return (
            <div data-inbox-closed-month style={{ display: "grid", gap: 4, justifyItems: isPhone ? "stretch" : "end", textAlign: isPhone ? "left" : "right", maxWidth: 260 }} onClick={(e) => e.stopPropagation()} title={CLOSED_MONTH_WORDS.title}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#92400E", lineHeight: 1.35 }}>{CLOSED_MONTH_WORDS.note(monthList([r.posted_date]).text)}</span>
              <span style={{ fontSize: 10, color: "#5A7A8A", lineHeight: 1.4 }}>{CLOSED_MONTH_WORDS.what}</span>
              <Link to={monthEndRoute("close")} style={{ fontSize: 11, fontWeight: 700, color: STELLA_RASPBERRY }}>{CLOSED_MONTH_WORDS.button}</Link>
            </div>
          );
        }
        // G1 decision 6: a line that is already in the books offers Match (it opens the line's window,
        // where the Match box shows the answer), never a category: a category would count it twice.
        if (r.match_hint) {
          return (
            <div style={{ display: "flex", justifyContent: isPhone ? "stretch" : "flex-end" }} onClick={(e) => e.stopPropagation()}>
              <Button data-tour="stella-inbox-match" variant="secondary" size="sm" title={INBOX_ONE_CLICK_TITLE}
                style={isPhone ? { minHeight: 44, width: "100%", justifyContent: "center", fontSize: 14 } : undefined}
                disabled={busy === r.transaction_id} onClick={() => void matchOnePress(r)}>
                {busy === r.transaction_id ? INBOX_MATCHING : r.match_hint.sure === false ? "Review the match" : INBOX_MATCH_BUTTON}
              </Button>
            </div>
          );
        }
        // RR-s6.2: a transfer offers "Mark as a transfer" in place of a category. Open the line for
        // anything else (Personal, Void and the category picker are all in its window).
        if (r.transfer_hint) {
          return (
            <div style={{ display: "flex", justifyContent: isPhone ? "stretch" : "flex-end" }} onClick={(e) => e.stopPropagation()}>
              <Button data-tour="stella-inbox-transfer" variant="secondary" size="sm" title={transferButtonTitle(r.transfer_hint)}
                style={isPhone ? { minHeight: 44, width: "100%", justifyContent: "center", fontSize: 14 } : undefined}
                disabled={busy === r.transaction_id} onClick={() => void markTransfer(r)}>
                {busy === r.transaction_id ? "Saving\u2026" : r.transfer_hint.button}
              </Button>
            </div>
          );
        }
        const personalOk = canMarkPersonal(r);
        return (
          <div
            data-tour="stella-inbox-quick-categorize"
            style={isPhone
              ? { display: "grid", gridTemplateColumns: "1fr auto", gap: 8, alignItems: "start" }
              : { display: "flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }}
            onClick={(e) => e.stopPropagation()}
          >
            {categoryNote ?? (
              <>
                <div style={isPhone ? { gridColumn: "1 / -1" } : undefined}>
                  <CoaCombobox
                    accounts={activeCoa}
                    direction={r.direction}
                    value={picks[r.transaction_id] || ""}
                    onChange={(id) => setPicks((prev) => ({ ...prev, [r.transaction_id]: id }))}
                    disabled={busy === r.transaction_id}
                  />
                </div>
                <Button
                  data-tour="stella-inbox-categorize"
                  variant="secondary"
                  size="sm"
                  style={isPhone ? { minHeight: 44, width: "100%", justifyContent: "center", fontSize: 14 } : undefined}
                  onClick={() => categorize(r)}
                  disabled={busy === r.transaction_id || !picks[r.transaction_id]}
                  title={picks[r.transaction_id] ? INBOX_WORDS.categorizeTitle : INBOX_WORDS.categorizeFirst}
                >
                  <CheckCircle2 size={11} color="#059669" /> {busy === r.transaction_id ? "Saving…" : "Categorize"}
                </Button>
              </>
            )}
            {/* Always rendered so row actions align (Brandon's walkthrough
                note, 2026-08-14) — greyed out where "personal" doesn't apply,
                with the reason in WORDS under it: a tooltip on a disabled
                button often never shows, and never on a phone. */}
            <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
              <button
                type="button"
                onClick={() => personalOk && markPersonal(r)}
                disabled={!personalOk || busy === r.transaction_id}
                title={personalOk ? INBOX_WORDS.personalTitle : undefined}
                style={{
                  padding: isPhone ? "0 16px" : "5px 10px", minHeight: isPhone ? 44 : undefined,
                  fontSize: isPhone ? 14 : 11, fontWeight: 600, borderRadius: 6,
                  whiteSpace: "nowrap",
                  border: personalOk ? "1px solid #CBD5E1" : "1px solid #E2E8F0",
                  background: personalOk ? "#fff" : "#F8FAFC",
                  color: personalOk ? "#475569" : "#CBD5E1",
                  cursor: personalOk ? "pointer" : "not-allowed",
                }}
              >
                Personal
              </button>
              {!personalOk && (
                <span data-personal-why="1" style={{ fontSize: 10, color: "#5A7A8A", maxWidth: 170, textAlign: "right", lineHeight: 1.35 }}>
                  Money in is personal only from a card set as personal under{" "}
                  <Link to={STELLA_SETUP_ROUTES.bank} style={{ color: STELLA_RASPBERRY, fontWeight: 600 }}>
                    Bank and card accounts
                  </Link>
                </span>
              )}
            </span>
          </div>
        );
      },
    });
  }

  // Map an inbox item onto the DetailTxn shape the shared modal expects.
  function toDetailTxn(r: InboxItem): DetailTxn {
    return {
      transaction_id: r.transaction_id,
      posted_date: r.posted_date,
      counterparty_name: r.description,
      memo: r.memo,
      amount_signed: r.amount_signed,
      coa_account_id: r.coa_account_id,
      status: r.status,
      raw_source: r.raw_source,
      is_reimbursable: r.is_reimbursable,
      reimbursed_at: r.reimbursed_at,
      // The detail window offers Personal on the same rule as the row.
      direction: r.direction,
      can_mark_personal: r.can_mark_personal,
    };
  }

  const bulkDirection = picked.length && picked.every((r) => r.direction === "inflow") ? "inflow" : "outflow";
  const filterLabel = filter === "all" ? null : FILTER_PILLS.find((p) => p.key === filter)?.label || null;
  const note = shownNote({ search, filterLabel, shown: filtered.length, loaded: rows.length, otherPages: total > rows.length });
  const noticeBox = notice ? (
    <div
      role="status"
      style={{
        display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
        padding: "10px 14px", fontSize: 12, lineHeight: 1.5, borderRadius: 8,
        ...(notice.tone === "ok"
          ? { background: "#FDF1F7", color: "#882659", border: `1px solid ${STELLA_RASPBERRY}33` }
          : { background: "#FEF2F2", color: "#991B1B", border: "1px solid #FECACA" }),
      }}
    >
      <span style={{ flex: 1, minWidth: 200 }}>{notice.text}</span>
      {notice.undo && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => notice.undo && undoPersonal(notice.undo)}
          disabled={busy === notice.undo.transaction_id}
        >
          {busy === notice.undo.transaction_id ? "Putting it back…" : "Undo"}
        </Button>
      )}
      {notice.unmatch && (
        <Button variant="secondary" size="sm" data-tour="stella-inbox-undo-match" onClick={() => notice.unmatch && void undoMatch(notice.unmatch)} disabled={busy === notice.unmatch.transaction_id}>
          {busy === notice.unmatch.transaction_id ? INBOX_UNMATCHING : INBOX_UNDO_MATCH}
        </Button>
      )}
    </div>
  ) : null;

  return (
    <StellaShell
      title="Inbox"
      subtitle={INBOX_WORDS.subtitle}
      showRecord
      onRecorded={() => {
        loadPage(page);
        setNotice({ tone: "ok", text: "Recorded." });
      }}
      error={error}
      loading={loading && !rows.length}
    >
      {/* In selection mode the answer is said inside the sticky bar instead,
          so it is on screen wherever the owner has scrolled to. */}
      {noticeBox && !selecting && <div style={{ marginBottom: 12 }}>{noticeBox}</div>}

      {/* 7 Dec 2026: what this page is for, in plain words (Brandon: "If I'm confused clients will be confused"). */}
      <div data-tour="stella-inbox-purpose" data-inbox-purpose="1"
        style={{ marginBottom: 12, padding: "11px 14px", borderRadius: 8, background: "#FDF1F7", border: `1px solid ${STELLA_PETAL}`, fontSize: isPhone ? 14 : 12, lineHeight: 1.55, color: "#0B1C24" }}>
        <div style={{ fontWeight: 700, marginBottom: 2 }}>{INBOX_WORDS.purposeTitle}</div>
        <div>{INBOX_WORDS.purpose}</div>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, color: "#334155" }}>
          {INBOX_WORDS.how.map((h) => <li key={h}>{h}</li>)}
        </ul>
      </div>

      {!rows.length && !loading ? (
        <>
          {elsewhere > 0 && (
            <div data-inbox-elsewhere style={{ marginBottom: 12, padding: "11px 14px", borderRadius: 8, background: "#FEF3C7", border: "1px solid #F59E0B", fontSize: isPhone ? 14 : 12, color: "#92400E" }}>
              <b>{elsewhere} {elsewhere === 1 ? "line has" : "lines have"} no real category yet</b>, so Transactions shows {elsewhere === 1 ? "it" : "them"} as needing a category.{" "}
              <Link to={NEEDS_REVIEW_ROUTE} style={{ color: STELLA_RASPBERRY, fontWeight: 700, textDecoration: "underline" }} data-tour="stella-inbox-needs-link">See {elsewhere === 1 ? "it" : "them"} in Transactions</Link>
            </div>
          )}
          <EmptyState
            title={elsewhere > 0 ? "The queue is empty" : "Inbox zero"}
            description={elsewhere > 0 ? "Nothing new is waiting here. The lines above are already in your books without a real category." : "Nothing needs review right now. New transactions from bank feeds, receipts, and recurring templates will queue up here for a quick categorize."}
          />
        </>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by counterparty or description…"
              aria-label="Search inbox transactions"
              style={{ width: isPhone ? "100%" : 300, maxWidth: "100%", padding: isPhone ? "10px 12px" : "7px 10px", fontSize: isPhone ? 16 : 12, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6, color: "#0B1C24" }}
            />
            {note && (
              <span data-shown-note="1" style={{ fontSize: 11, color: "#5A7A8A" }}>
                {note}
              </span>
            )}
            <span style={{ flex: 1 }} />
            <span data-queue-count="1" style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>
              {queueLine(total, rows.length)}
            </span>
            <Link to={STELLA_SETUP_ROUTES.coa} style={{ fontSize: 12, fontWeight: 600, color: STELLA_RASPBERRY }}>
              Edit categories
            </Link>
            <button type="button" data-tour="stella-inbox-learned" onClick={() => setLearnedOpen(true)}
              style={{ background: "none", border: "none", padding: 0, minHeight: 24, fontSize: 12, fontWeight: 600, color: STELLA_RASPBERRY, cursor: "pointer" }}>
              {learnedLinkLabel(learnedCount)}
            </button>
            {!selecting && (
              <Button data-tour="stella-inbox-approve" variant="secondary" size="sm" onClick={approveAll} disabled={approving || approveTargets(filtered).length === 0} loading={approving}>
                {approving ? "Approving…" : approveLabel(approveTargets(filtered).length, filter === "all" && !search.trim())}
              </Button>
            )}
            {!selecting && (
              <Button data-tour="stella-inbox-bulk-assign" variant="primary" size="sm" style={{ background: STELLA_RASPBERRY }} onClick={startSelecting}>
                <ListChecks size={12} /> Bulk assign
              </Button>
            )}
          </div>
          <FilterBar pills={FILTER_PILLS} activePill={filter} onPillChange={setFilter} />
          {selecting && (
            <InboxBulkBar
              shownCount={filtered.length}
              selectedCount={picked.length}
              allSelected={allShownSelected(sel, shownIds)}
              onSelectAll={() => setSel((s) => selectAllShown(s, shownIds))}
              onClear={() => { setSel(EMPTY_SELECTION); setAskPersonal(false); }}
              onDone={stopSelecting}
              picker={
                categoryNote ?? (
                  <CoaCombobox
                    accounts={activeCoa}
                    direction={bulkDirection}
                    value={bulkCoa}
                    onChange={setBulkCoa}
                    disabled={bulkBusy !== null}
                  />
                )
              }
              categoryPicked={!!bulkCoa && !pickerProblem}
              onAssign={() => runBulk("categorize")}
              assignEligible={assign.eligible.length}
              assignSkipped={assign.skipped}
              assignSkippedSide={assign.skippedSide}
              moneyIn={assign.moneyIn}
              moneyOut={assign.moneyOut}
              personalEligible={personal.eligible.length}
              personalSkipped={personal.skipped}
              asking={askPersonal}
              onAskPersonal={() => setAskPersonal(true)}
              onConfirmPersonal={() => runBulk("personal")}
              onCancelPersonal={() => setAskPersonal(false)}
              busy={bulkBusy}
              progress={bulkProgress}
              result={noticeBox}
            />
          )}
          {/* Shift-click picks a range; it must not also paint text. */}
          <div style={selecting ? { userSelect: "none" } : undefined}>
            <DataTable
              rows={filtered}
              columns={columns}
              rowKey={(r) => r.transaction_id}
              onRowClick={(r, e) => (selecting ? toggle(r, e.shiftKey) : setDetail(r))}
              selectedIds={selecting ? sel.ids : undefined}
              onSelectionChange={selecting ? (ids) => setSel((s) => ({ ids, anchor: s.anchor })) : undefined}
              onRowCheckboxClick={(r, e) => toggle(r, e.shiftKey)}
              emptyMessage={search.trim() ? "No inbox rows match your search." : "Nothing to review in this filter."}
              emptyAction={!search.trim() ? (
                <span style={{ display: "inline-flex", gap: 14, flexWrap: "wrap", fontSize: 12, fontWeight: 600 }} data-inbox-empty-paths>
                  <Link to="/app/services/stella_ledger_transactions" style={{ color: STELLA_RASPBERRY }} data-inbox-see-all-lines>See all bank lines</Link>
                  <Link to={STELLA_SETUP_ROUTES.bank} style={{ color: STELLA_RASPBERRY }} data-inbox-connect-bank>Connect a bank</Link>
                </span>
              ) : undefined}
            />
          </div>
          {/* BASE-6 (29 Nov 2026): the shared pager, as on Invoices; the queue line above keeps the total. */}
          <Pager page={page} total={total} perPage={INBOX_PAGE_SIZE} onPage={(p) => void loadPage(p)}
            prevTitle="The lines before these" nextTitle="The next lines to review" testId="inbox-pager" />
        </>
      )}

      {learnedOpen && <LearnedRulesWindow onClose={() => { setLearnedOpen(false); loadLearnedCount(); }} onChanged={() => { void loadPage(page); }} />}
      {detail && (
        <TransactionDetailModal
          txn={toDetailTxn(detail)}
          coa={coa.length ? coa : undefined}
          onClose={(changed) => {
            setDetail(null);
            if (changed) loadPage(page);
          }}
        />
      )}
    </StellaShell>
  );
}
