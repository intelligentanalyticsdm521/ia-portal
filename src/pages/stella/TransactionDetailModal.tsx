// TransactionDetailModal — row-click detail for Ledger transactions.
//
// Founder edict: all detail opens in the IadmModal standard — this calls
// IadmModal directly with the semantic "info" size (1200 × 80vh fixed canvas,
// the OLIVER CustomerModal pattern; see IadmModal docblock) with the STELLA
// product accent. Used by StellaTransactionsPage and StellaLedgerInboxPage.
//
// Editable: account (COA select), memo, date, reimbursable designation, and
// (2026-08-13 Unit Economics build) the JOB tag — an optional, clearable
// select over OLIVER's jobs (fetched once per open via useOliverApi; options
// show "job_number — title"). Tagged expenses become DIRECT job costs in the
// allocation engine; untagged overhead spreads by revenue share.
// Actions: Mark reimbursed (PATCH reimbursed_at=now), Void (confirm() then
// PATCH status:'void'), "This is a personal expense" — offered on the same rule
// as the Inbox row (can_mark_personal: money out, and money in from a card set
// as personal) and done AT ONCE, no browser box (2 Oct 2026): it PATCHes
// status:'personal', the window stays open saying so, and "Add back to
// business books" right there is the undo (personal rows lock like void).
// Save (PATCH the edited fields). The caller reloads its list when
// onClose(changed=true) fires.
import { useCallback, useEffect, useRef, useState } from "react";
import { useStellaApi } from "../../hooks/useStellaApi";
import { MatchPanel } from "./MatchPanel";
import { useOliverApi } from "../../hooks/useOliverApi";
import { IadmModal } from "../../components/IadmModal";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { RecordWindowFooter } from "../../components/RecordWindowFooter";
import { STELLA_RASPBERRY, STELLA_PETAL, fmtMoney } from "./StellaShell";
import { jobOptionLabel, type CoaAccount, type JobLite } from "./RecordTransactionModal";
// STELLA pack 1, item 9 — split an existing register line (this modal is also
// what the Inbox opens, so splitting works from the review queue too).
import { SplitEditor, emptySplit, splitsReady, splitsForApi, type SplitLine } from "./SplitEditor";
// 23 Oct 2026: a transaction's tags, added and taken off right here (TagsTab.tsx).
import { TransactionTags } from "./TagsTab";
import { canMarkPersonal } from "./inboxBulk";
import { CoaPicker } from "./CoaPicker";
import { shownStatus } from "./transactionsRows";

/** Minimal row shape the modal needs — Transactions rows satisfy it directly;
 *  Inbox items are mapped into it by the caller. */
export interface DetailTxn {
  transaction_id: string;
  posted_date: string | null;
  counterparty_name?: string | null;
  description?: string | null;
  memo?: string | null;
  amount_signed: number | string;
  coa_account_id?: string | null;
  status?: string | null;
  raw_source?: string | null;
  source_account?: string | null;
  is_reimbursable?: boolean | number | null;
  reimbursed_at?: string | null;
  job_id?: string | null;
  job_number?: string | null;
  job_title?: string | null;
  /** inflow | outflow — from the row when it has one, else from the amount's sign. */
  direction?: string | null;
  /** The Inbox's rule for Personal (true/false or a 1/0 BIT); absent → money out only. */
  can_mark_personal?: boolean | number | null;
}

const STATUS_PILL: Record<string, { bg: string; color: string }> = {
  categorized: { bg: "#D1FAE5", color: "#047857" },
  needs_categorization: { bg: "#FEF3C7", color: "#92400E" },
  flagged: { bg: "#FEE2E2", color: "#991B1B" },
  reconciled: { bg: "#E0E7FF", color: "#3730A3" },
  void: { bg: "#F1F5F9", color: "#64748B" },
  // Personal (migration 157) — excluded from the books entirely; slate pill.
  personal: { bg: "#F1F5F9", color: "#475569" },
};

function toNum(v: number | string | null | undefined): number {
  const n = typeof v === "string" ? Number(v) : v ?? 0;
  return Number.isFinite(n as number) ? (n as number) : 0;
}

function fmtDate(d?: string | null) {
  if (!d) return "—";
  const [y, mo, day] = String(d).slice(0, 10).split("-").map(Number);
  if (y && mo && day) return new Date(y, mo - 1, day).toLocaleDateString();
  return new Date(d).toLocaleDateString();
}

export function TransactionDetailModal({
  txn,
  coa,
  onClose,
}: {
  txn: DetailTxn;
  /** Optional pre-fetched COA (Transactions passes its own); fetched when omitted. */
  coa?: CoaAccount[];
  onClose: (changed: boolean) => void;
}) {
  const { get, patch, del, ready } = useStellaApi();
  const oliver = useOliverApi();

  // COA for the account select — caller's list when given, else one fetch on open.
  const [fetchedCoa, setFetchedCoa] = useState<CoaAccount[] | null>(null);
  useEffect(() => {
    if (coa || !ready) return;
    let cancelled = false;
    get<CoaAccount[]>("/ledger/coa")
      .then((rows) => { if (!cancelled) setFetchedCoa(rows || []); })
      .catch(() => { if (!cancelled) setFetchedCoa([]); });
    return () => { cancelled = true; };
  }, [coa, get, ready]);
  const accounts = coa ?? fetchedCoa ?? [];

  // OLIVER jobs for the Job tag select — one fetch per open. null = failed /
  // not loaded; the select then falls back to the row's own job echo so an
  // existing tag never disappears from view.
  const [jobs, setJobs] = useState<JobLite[] | null>(null);
  useEffect(() => {
    if (!oliver.ready) return;
    let cancelled = false;
    oliver.get<JobLite[]>("/jobs?per_page=100")
      .then((rows) => { if (!cancelled) setJobs(rows || []); })
      .catch(() => { if (!cancelled) setJobs(null); });
    return () => { cancelled = true; };
    // oliver has a stable identity (useMemo in the hook) — this runs once per open.
  }, [oliver]);

  // Editable state, seeded from the row.
  const [coaAccountId, setCoaAccountId] = useState(txn.coa_account_id || "");
  const [jobId, setJobId] = useState(txn.job_id || "");
  const [memo, setMemo] = useState(txn.memo || "");
  // The memo as the books hold it. A match or an undo rewrites it on the server, so it moves with them;
  // "unsaved changes" means what the owner typed, never what a match wrote (D-MATCH-CLOSE-ASKS-UNSAVED,
  // found clicking 29 Nov 2026: Pay this bill, then Close, asked "Leave with unsaved changes?").
  const [bookMemo, setBookMemo] = useState(txn.memo || "");
  const [postedDate, setPostedDate] = useState(() => (txn.posted_date ? String(txn.posted_date).slice(0, 10) : ""));
  const [isReimbursable, setIsReimbursable] = useState(!!txn.is_reimbursable);
  const [reimbursedAt, setReimbursedAt] = useState<string | null>(txn.reimbursed_at || null);
  // Walkthrough finding (Brandon, 2026-08-13): Mark reimbursed saves instantly
  // via PATCH, but the modal never SAID so — a disabled "Save changes" button
  // afterwards read as "can't save". This note makes instant saves explicit.
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [status, setStatus] = useState(txn.status || "needs_categorization");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // Track "did anything PATCH" so backdrop/Esc close still reloads the list.
  const changedRef = useRef(false);
  const { isPhone } = useBreakpoint();
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);

  // Splits (pack 1, item 9). Loaded from the row's own detail endpoint, which
  // returns them with the transaction — a second round trip here is how a
  // three-category charge ends up displayed as one category.
  const [splitting, setSplitting] = useState(false);
  const [splits, setSplits] = useState<SplitLine[]>([emptySplit(), emptySplit()]);
  const [loadedSplitCount, setLoadedSplitCount] = useState(0);
  // What the splits were when they arrived, so "dirty" means CHANGED and not
  // merely "a split exists". Without it the Save button is lit on every open of
  // an already-split row.
  const initialSplitsJson = useRef("[]");
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    get<{ splits?: { coa_account_id: string; amount: number; job_id: string | null; memo: string | null }[] }>(
      `/ledger/transactions/${txn.transaction_id}`,
    )
      .then((r) => {
        if (cancelled) return;
        const rows = r?.splits || [];
        setLoadedSplitCount(rows.length);
        if (rows.length >= 2) {
          const mapped = rows.map((x) => ({
            coa_account_id: x.coa_account_id,
            amount: String(Number(x.amount)),
            job_id: x.job_id || "",
            memo: x.memo || "",
          }));
          setSplits(mapped);
          initialSplitsJson.current = JSON.stringify(splitsForApi(mapped));
          setSplitting(true);
        }
      })
      .catch(() => { /* the modal still works without the split detail */ });
    return () => { cancelled = true; };
  }, [get, ready, txn.transaction_id]);

  const amount = toNum(txn.amount_signed);
  const isExpense = amount < 0;
  // Personal follows the same rule as the Inbox row's own Personal button.
  const personalAllowed = canMarkPersonal({
    direction: txn.direction || (isExpense ? "outflow" : "inflow"),
    can_mark_personal: txn.can_mark_personal,
  });
  const isVoid = status === "void";
  // A bank line: from a connected account, a statement import, or typed in.
  const isBankLine = ["plaid", "bank_import", "manual"].includes(String(txn.raw_source || "manual"));
  // Owed to you, all time (Brandon, 19 Oct 2026: "it doesn't say 'hey now you
  // have $500 for reimbursement'") — read on open and after every mark.
  const [owed, setOwed] = useState<number | null>(null);
  const loadOwed = useCallback(async () => {
    try {
      const today = new Date();
      const d = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const ov = await get<{ owedToYou?: number }>(`/ledger/overview?from=2000-01-01&to=${d}`);
      setOwed(Number(ov?.owedToYou ?? 0));
    } catch {
      setOwed(null);
    }
  }, [get]);
  useEffect(() => {
    if (ready && isExpense) void loadOwed();
  }, [ready, isExpense, loadOwed]);
  // Personal (Brandon's walkthrough, 2026-08-13): the expense is excluded from
  // the business books entirely — fields lock like void, but an "Add back to
  // business books" action reverses it.
  const isPersonal = status === "personal";
  const locked = isVoid || isPersonal;
  // Splitting counts as a change even when no other field moved: it changes what
  // the journal says about this charge.
  const splitDirty = splitting !== loadedSplitCount >= 2
    || (splitting && JSON.stringify(splitsForApi(splits)) !== initialSplitsJson.current);
  const dirty =
    coaAccountId !== (txn.coa_account_id || "") ||
    jobId !== (txn.job_id || "") ||
    memo !== bookMemo ||
    postedDate !== (txn.posted_date ? String(txn.posted_date).slice(0, 10) : "") ||
    isReimbursable !== !!txn.is_reimbursable ||
    splitDirty;
  // Save is refused while a split does not add up, rather than sending it and
  // letting the database refuse — the person needs to see WHICH number is wrong.
  const saveBlocked = splitting && !splitsReady(splits, amount);

  const close = () => onClose(changedRef.current);

  async function save() {
    setBusy("save");
    setErr(null);
    try {
      const apiSplits = splitting ? splitsForApi(splits) : [];
      // The register row's account follows the largest split, so the list never
      // shows a blank category for a fully split charge. An empty array UN-splits.
      const primary = apiSplits.length
        ? apiSplits.slice().sort((a, b) => b.amount - a.amount)[0].coa_account_id
        : coaAccountId || null;
      await patch(`/ledger/transactions/${txn.transaction_id}`, {
        coa_account_id: primary,
        job_id: jobId || null,
        memo: memo.trim() || null,
        posted_date: postedDate || null,
        is_reimbursable: isReimbursable,
        // Sent whenever the split state changed at all — including [] to clear.
        ...(splitDirty ? { splits: apiSplits } : {}),
      });
      changedRef.current = true;
      onClose(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function markReimbursed() {
    setBusy("reimburse");
    setErr(null);
    try {
      const now = new Date().toISOString();
      // Include is_reimbursable so marking works even when the designation was
      // just toggled in this modal and not separately saved yet.
      await patch(`/ledger/transactions/${txn.transaction_id}`, { is_reimbursable: true, reimbursed_at: now });
      setReimbursedAt(now);
      setSavedNote("Marked reimbursed and saved: it no longer counts toward Owed to you.");
      changedRef.current = true;
      void loadOwed();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not mark this reimbursed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function undoReimbursed() {
    setBusy("reimburse");
    setErr(null);
    try {
      await patch(`/ledger/transactions/${txn.transaction_id}`, { reimbursed_at: null });
      setReimbursedAt(null);
      setSavedNote("Reimbursement reopened and saved: it counts toward Owed to you again.");
      changedRef.current = true;
      void loadOwed();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not update the reimbursement. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  // At once — no browser box. The window stays open and says so, and the
  // "Add back to business books" button it now shows is the undo.
  async function markPersonal() {
    setBusy("personal");
    setErr(null);
    try {
      await patch(`/ledger/transactions/${txn.transaction_id}`, { status: "personal" });
      setStatus("personal");
      setSavedNote("Marked personal: it's out of your business books and every report. Changed your mind? Press Add back to business books.");
      changedRef.current = true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not mark this personal. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function addBackToBooks() {
    setBusy("personal");
    setErr(null);
    try {
      // Verify finding: a personal row with NO account must go back to the
      // Inbox review queue, not straight to 'categorized' — otherwise it sits
      // account-less forever with nothing prompting categorization. A line
      // that was flagged when this window opened goes back to flagged.
      //
      // 2 Oct 2026 (STELLA verifier, NEW-1): the target is decided by the
      // category that is SAVED on the line, never by a pick in this window
      // that was not saved. Pick → Personal → Add back used to send
      // "categorized" for a line with no saved category; the server answered
      // 200, posted nothing, and the line left the Inbox into no report. The
      // server now refuses that too (category_required); this keeps the
      // window from asking for it.
      const saved = txn.coa_account_id || "";
      const target = txn.status === "flagged" ? "flagged" : saved ? "categorized" : "needs_categorization";
      await patch(`/ledger/transactions/${txn.transaction_id}`, { status: target });
      setStatus(target);
      changedRef.current = true;
      onClose(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not add this back. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  // BASE-10: the app's own question box, never the browser's.
  function voidTxn() {
    setAsk({
      title: "Void this transaction?",
      body: "It stays in the ledger for audit but drops out of every report.",
      confirmLabel: "Yes, void it",
      onConfirm: () => void runVoid(),
    });
  }
  async function runVoid() {
    setBusy("void");
    setErr(null);
    try {
      await patch(`/ledger/transactions/${txn.transaction_id}`, { status: "void" });
      setStatus("void");
      changedRef.current = true;
      onClose(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Void failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  // Delete is MANUAL-entries only (Brandon 2026-08-14: a test expense marked
  // reimbursed is bad accounting — it should be deletable). Imported rows keep
  // Void/Personal: deleting a bank/OLIVER row would just re-import on sync.
  const isDeletable = txn.raw_source === "manual" || txn.raw_source === "recurring_template";
  function deleteTxn() {
    setAsk({
      title: "Delete this manual entry for good?",
      body: "Unlike Void, it leaves no trace in the ledger. Use this for test entries and mistakes that never really happened.",
      confirmLabel: "Yes, delete it",
      onConfirm: () => void runDelete(),
    });
  }
  async function runDelete() {
    setBusy("delete");
    setErr(null);
    try {
      await del(`/ledger/transactions/${txn.transaction_id}`);
      changedRef.current = true;
      onClose(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Delete failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  // The header never says "categorized" beside no account or a placeholder one (Codex 8 Dec 2026, Shell Oil).
  const shown = shownStatus(status, coaAccountId, accounts.find((a) => a.coa_account_id === coaAccountId)?.name);
  const pill = STATUS_PILL[shown] || STATUS_PILL.needs_categorization;
  const optionFor = (a: CoaAccount) => (
    <option key={a.coa_account_id} value={a.coa_account_id}>
      {a.code ? `${a.code}: ${a.name}` : a.name}
    </option>
  );
  const activeAccounts = accounts.filter((a) => a.is_active !== false && a.is_active !== 0);

  // The Match box (19 Oct 2026; money out since 28 Nov): for a bank line, never one that is itself
  // waiting to be paid back, nor money in from a personal card. One element, placed by screen size.
  const matchBox = !locked && isBankLine && !(isReimbursable && !reimbursedAt) && !(!isExpense && personalAllowed) ? (
    <MatchPanel
      transactionId={txn.transaction_id}
      kind={isExpense ? "reimbursement" : "deposit"}
      onChanged={() => {
        setSavedNote(null); changedRef.current = true; void loadOwed();
        // The header's status follows a match or an undo (it read "needs categorization" on a line
        // that had just been matched; found clicking, 28 Nov 2026).
        get<{ status?: string; memo?: string | null }>(`/ledger/transactions/${txn.transaction_id}`).then((t) => {
        if (t?.status) setStatus(t.status);
        // The memo a match wrote comes and goes with it; one the owner is typing is left alone.
        setMemo((cur) => (cur === bookMemo || cur.startsWith("The bank's copy of ") ? (t?.memo || "") : cur));
        setBookMemo(t?.memo || "");
      }).catch(() => {});
      }}
    />
  ) : null;

  return (
    <IadmModal
      open
      onClose={close}
      product="stella"
      size="info"
      title={txn.counterparty_name || txn.description || "Transaction"}
      subtitle={`${fmtDate(txn.posted_date)} · ${amount >= 0 ? "+" : "−"}${fmtMoney(Math.abs(amount))}`}
      // BASE-12: the header's right side is the line's status.
      headerActions={
        <span data-tour="stella-txn-status" style={{ display: "inline-block", padding: "4px 10px", borderRadius: 99, background: pill.bg, color: pill.color, fontSize: 11, fontWeight: 600 }}>
          {shown.replace(/_/g, " ")}
        </span>
      }
      // BASE-15: changes that are not saved are asked about before the window closes. save() closes the
      // window itself when it works, so the question never closes it a second time.
      dirty={dirty && !locked && busy == null}
      onSaveBeforeClose={saveBlocked ? undefined : async () => { await save(); return false; }}
      footer={
        // BASE-11 and BASE-14: Delete and Void on the left as red-outline buttons, Save changes as the one
        // accent button, two ghost buttons beside it. Every action the old footer had is here
        // (test/ledger-window-parity.test.mjs): Delete (manual entries), Void, This is a personal expense,
        // Add back to business books, Close, Save changes, and the line saying why Save is off.
        <RecordWindowFooter
          product="stella"
          note={saveBlocked ? (
            // The reason Save is off is TEXT beside the button, not a tooltip: a tooltip on a disabled
            // button often never fires, and "greyed out with no explanation" is the complaint that follows.
            <span style={{ fontSize: 11, color: "#B91C1C", alignSelf: "center", marginRight: 4 }}>
              The split lines have to add up to the charge.
            </span>
          ) : null}
          actions={[
            { key: "save", tone: "accent", tour: "stella-txn-save", onClick: () => void save(), disabled: busy != null || !dirty || locked || saveBlocked,
              label: busy === "save" ? "Saving\u2026" : saveBlocked ? "Split does not add up" : !dirty && savedNote ? "Saved \u2713" : "Save changes" },
            { key: "close", label: "Close", closes: true, disabled: busy != null },
            !isVoid && !isPersonal && personalAllowed && { key: "personal", onClick: () => void markPersonal(), disabled: busy != null,
              label: busy === "personal" ? "Updating\u2026" : isExpense ? "This is a personal expense" : "This is personal",
              title: "Take this out of your business books: it stays on the bank record but leaves every report and total" },
            isPersonal && { key: "add-back", onClick: () => void addBackToBooks(), disabled: busy != null,
              label: busy === "personal" ? "Updating\u2026" : "Add back to business books", title: "Bring this expense back into your business books and reports" },
            !isVoid && !isPersonal && isDeletable && { key: "delete", tone: "danger", onClick: deleteTxn, disabled: busy != null,
              label: busy === "delete" ? "Deleting\u2026" : "Delete", title: "Manual entry: safe to delete permanently (test entries, mistakes)" },
            !isVoid && !isPersonal && { key: "void", tone: "danger", onClick: voidTxn, disabled: busy != null,
              label: busy === "void" ? "Voiding\u2026" : "Void",
              title: isDeletable ? "Keep the row for audit but drop it from every report" : "Imported rows can't be deleted (they'd re-import on the next sync): Void keeps the record and drops it from every report" },
          ]}
        />
      }
    >
      <ConfirmDialog ask={ask} product="stella" onClose={() => setAsk(null)} z={60} />
      {/* BASE-13: summary first, then the form across the window's width in two columns (it was one 720 px
          strip in a 1200 px window). One row if it fits, else one column; an empty column takes no room. */}
      <style>{`.stella-txn-col:empty{display:none}`}</style>
      <div data-tour="stella-txn-body" style={{ padding: "20px 24px", display: "grid", gap: 16 }}>
        {/* Headline strip — amount + status */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ fontSize: 26, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: amount >= 0 ? "#047857" : "#0B1C24" }}>
            {amount >= 0 ? "+" : "−"}{fmtMoney(Math.abs(amount))}
          </div>
        </div>

        {/* On a phone the Match box sits with the line, right under the amount: it is why the owner opened
            a line that is already in the books (N-PHONE-MATCH-BOX-BELOW-FORM, 28 Nov 2026). */}
        {isPhone && matchBox}
        <div data-record-columns style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div className="stella-txn-col" style={{ flex: "1 1 420px", minWidth: 0, display: "grid", gap: 16, alignContent: "start" }}>
        {/* Fields */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div>
            <div style={fLabel}>Counterparty</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#0B1C24", padding: "7px 0" }}>
              {txn.counterparty_name || txn.description || "—"}
            </div>
          </div>
          <label>
            <span style={fLabel}>Date</span>
            <input type="date" style={fInput} value={postedDate} onChange={(e) => setPostedDate(e.target.value)} disabled={locked} />
          </label>
          <label>
            <span style={fLabel}>Account</span>
            <CoaPicker inputStyle={fInput} accounts={activeAccounts} value={coaAccountId} onChange={setCoaAccountId}
              disabled={locked || splitting} emptyLabel="Uncategorized" placeholder="Uncategorized: type to find an account (fuel, rent…)"
              preferredType={Number(txn.amount_signed) >= 0 ? "revenue" : "expense"} ariaLabel="Search accounts" />
            {splitting && (
              <span style={{ display: "block", fontSize: 10, color: "#94A3B8", marginTop: 3, lineHeight: 1.4 }}>
                This charge is split: the accounts are on the split lines below.
              </span>
            )}
          </label>
          <div>
            <div style={fLabel}>Source</div>
            <div style={{ fontSize: 12, color: "#5A7A8A", padding: "7px 0", textTransform: txn.source_account ? "none" : "capitalize" }}>
              {txn.source_account || (txn.raw_source || "manual").replace(/_/g, " ")}
            </div>
          </div>
          <label>
            <span style={fLabel}>Job (for margins)</span>
            <select style={fInput} value={jobId} onChange={(e) => setJobId(e.target.value)} disabled={locked}>
              <option value="">No job</option>
              {/* Keep an existing tag visible even when the jobs fetch failed
                  or the job fell outside the first page. */}
              {jobId && !(jobs || []).some((j) => j.id === jobId) && (
                <option value={jobId}>
                  {txn.job_number ? `${txn.job_number}: ${txn.job_title || "Tagged job"}` : txn.job_title || "Tagged job"}
                </option>
              )}
              {(jobs || []).map((j) => (
                <option key={j.id} value={j.id}>{jobOptionLabel(j)}</option>
              ))}
            </select>
            <span style={{ display: "block", fontSize: 10, color: "#94A3B8", marginTop: 3, lineHeight: 1.4 }}>
              Tagged expenses count as direct job cost in Unit Economics margins.
            </span>
          </label>
        </div>
        <div style={{ marginBottom: 12 }}>
          <button
            type="button"
            data-tour="stella-detail-split"
            disabled={locked}
            onClick={() => {
              if (!splitting) {
                // Seed line one with the account and amount already on the row,
                // so the first thing to type is the SECOND category.
                setSplits([
                  { coa_account_id: coaAccountId, amount: String(Math.abs(amount)), job_id: jobId, memo: "" },
                  { coa_account_id: "", amount: "", job_id: "", memo: "" },
                ]);
              }
              setSplitting(!splitting);
            }}
            style={{
              padding: "5px 9px", fontSize: 11, fontWeight: 600,
              color: locked ? "#94A3B8" : STELLA_RASPBERRY, background: "#fff",
              border: `1px solid ${STELLA_PETAL}`, borderRadius: 6,
              cursor: locked ? "not-allowed" : "pointer",
            }}
          >
            {splitting ? "Use one account instead" : "Split across accounts"}
          </button>
          <span style={{ display: "block", fontSize: 10, color: "#94A3B8", marginTop: 4, lineHeight: 1.4 }}>
            One charge, several accounts. It stays one line on your register, so it still matches your statement.
          </span>
        </div>
        {splitting && (
          <div style={{ marginBottom: 12 }}>
            <SplitEditor
              lines={splits}
              onChange={setSplits}
              target={amount}
              accounts={accounts}
              jobs={jobs || []}
              disabled={locked || busy != null}
            />
          </div>
        )}
        <label>
          <span style={fLabel}>Memo</span>
          <textarea rows={2} style={{ ...fInput, resize: "vertical" }} placeholder="Optional note" value={memo} onChange={(e) => setMemo(e.target.value)} disabled={locked} />
        </label>
        <div data-tour="stella-txn-detail-tags">
          <span style={fLabel}>Tags</span>
          <TransactionTags transactionId={txn.transaction_id} />
        </div>

        </div>
        <div className="stella-txn-col" style={{ flex: "1 1 420px", minWidth: 0, display: "grid", gap: 16, alignContent: "start" }}>
        {/* Reimbursement — expense rows only */}
        {isExpense && !locked && (
          <div
            data-tour="stella-reimburse-box"
            style={{
              border: `1px solid ${isReimbursable ? STELLA_RASPBERRY : STELLA_PETAL}`,
              background: isReimbursable ? "#FDF1F7" : "#fff",
              borderRadius: 8,
              padding: "12px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", flex: 1, minWidth: 240 }}>
              <input
                type="checkbox"
                checked={isReimbursable}
                onChange={(e) => { setIsReimbursable(e.target.checked); setSavedNote(null); }}
                style={{ marginTop: 2 }}
                disabled={!!reimbursedAt}
              />
              <span>
                <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>Needs reimbursement</span>
                <span style={{ display: "block", fontSize: 11, color: "#5A7A8A", marginTop: 2, lineHeight: 1.45 }}>
                  {reimbursedAt
                    ? `Reimbursed ${fmtDate(reimbursedAt)}. Saved automatically: no need to press Save.`
                    : isReimbursable
                      ? "Paid personally: counts toward the Owed to you total until marked reimbursed. Mark reimbursed saves instantly."
                      : "Turn on if this was paid with a personal card or cash."}
                </span>
                {owed !== null && (
                  <span data-tour="stella-owed-now" style={{ display: "block", fontSize: 11, fontWeight: 600, color: owed > 0 ? STELLA_RASPBERRY : "#047857", marginTop: 4 }}>
                    {owed > 0 ? `Owed to you now: $${owed.toFixed(2)} across every line waiting to be paid back.` : "Nothing is waiting to be paid back right now."}
                  </span>
                )}
              </span>
            </label>
            {isReimbursable && (
              reimbursedAt ? (
                <button type="button" onClick={undoReimbursed} disabled={busy != null} style={ghostBtn}>
                  {busy === "reimburse" ? "Updating…" : "Undo reimbursed"}
                </button>
              ) : (
                <button
                  type="button"
                  data-tour="stella-mark-reimbursed"
                  onClick={markReimbursed}
                  disabled={busy != null}
                  style={{ ...ghostBtn, background: STELLA_RASPBERRY, color: "#fff", border: `1px solid ${STELLA_RASPBERRY}` }}
                >
                  {busy === "reimburse" ? "Updating…" : "Mark reimbursed"}
                </button>
              )
            )}
          </div>
        )}

        {/* Match this bank line to the rows it settles (19 Oct 2026): money out to
            the open reimbursable lines, money in to booked customer payments.
            Not for a line that is itself waiting to be paid back, nor money in
            from a personal card (that is the owner paying the card). */}
        {!isPhone && matchBox}

        </div>
        </div>

        {savedNote && !err && (
          <div style={{ padding: 10, fontSize: 12, background: "#ECFDF5", color: "#047857", border: "1px solid #A7F3D0", borderRadius: 6 }}>
            ✓ {savedNote}
          </div>
        )}
        {err && (
          <div style={{ padding: 10, fontSize: 12, background: "#FEF2F2", color: "#991B1B", border: "1px solid #FECACA", borderRadius: 6 }}>
            {err}
          </div>
        )}
      </div>
    </IadmModal>
  );
}

const fLabel: React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.4 };
const fInput: React.CSSProperties = { width: "100%", padding: "7px 10px", fontSize: 12, border: "1px solid #FCE8F2", borderRadius: 6, background: "#fff", color: "#0B1C24" };
const ghostBtn: React.CSSProperties = { padding: "6px 12px", fontSize: 12, fontWeight: 600, borderRadius: 6, border: "1px solid #FCE8F2", background: "#fff", color: "#0B1C24", cursor: "pointer" };
