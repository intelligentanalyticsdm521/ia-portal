// MatchPanel — match one bank line to the rows it settles (19 Oct 2026).
//
// Brandon pays business costs with a personal card, OLIVER pays the business
// account, and he transfers from the business account to himself to cover the
// card. Two bank lines were counted twice: the transfer out (the lines it
// paid back already credit the books when marked reimbursed) and the deposit
// in (OLIVER's payments are already income rows). This panel ties the bank
// line to those rows so each dollar is counted once:
//
//   money out  "A reimbursement to you?"  -> the open "needs reimbursement"
//              lines; matched ones are paid back on the transfer's date and
//              the transfer is booked to Owner's Equity.
//   money in   "Already in your books?"   -> booked customer payments near the
//              deposit; matched ones move to Undeposited Funds and the deposit
//              is booked there.
//
//   payroll    (16 Nov 2026, ARGUS payroll connections, approved; mockup screen 7) money out that
//              equals a posted payroll run's net pay or tax debit: "This looks like your payroll
//              paid ..." with Match to payroll / Not this. Suggested only; the owner confirms
//              (question 10). The line is booked to Payroll Liabilities, so the wages are counted
//              once, from the run.
//
// oliver-api routes/stellaMatch.js:
//   GET  /ledger/transactions/:id/match-candidates   (payroll: the suggestion or the run it is matched to)
//   POST /ledger/transactions/:id/match   { transaction_ids } | { payroll_run_id }
//   POST /ledger/transactions/:id/unmatch
import { useCallback, useEffect, useMemo, useState } from "react";
import { useStellaApi } from "../../hooks/useStellaApi";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { matchIntro, selectionWords, type MatchKind, matchedTitle, unitsOf, selectedNet } from "./matchWords";
import { SUGGESTION, suggestionWords, payrollMatchedTitle, type PayrollSuggestion, type PayrollPart } from "../../lib/payrollRuns";
// G1 (28 Nov 2026): money out that is a bill payment already recorded, a receipt already booked, or pays
// an open bill. Same box, more sections; the reimbursement section is the fourth question, unchanged.
import { MONEY_OUT_WORDS, type MoneyOutData } from "./matchMoneyOutWords";
import { MoneyOutMatched, MoneyOutSections, type MoneyOutSend } from "./MatchMoneyOut";

export type { MatchKind } from "./matchWords";

export interface MatchCandidate {
  transaction_id: string;
  posted_date: string;
  amount: number;
  direction?: string | null;
  /** A Stripe fee row riding with this payment's id (19 Oct 2026): ticked with it, taken off its amount. */
  rides_with?: string | null;
  description?: string | null;
  memo?: string | null;
  counterparty_name?: string | null;
  account_name?: string | null;
}

export interface MatchCandidates {
  kind: MatchKind;
  amount: number;
  can_match: boolean;
  reason: { code: string; message: string } | null;
  candidates: MatchCandidate[];
  suggested: string[];
  matched: MatchCandidate[];
  /** What a match settled beside the rows: a processing fee on a deposit, a draw on a transfer. */
  settled?: { fee: number; draw: number } | null;
  /** Money out only: the payroll run it is matched to, or the one it most likely pays. */
  payroll?: {
    matched: { payroll_run_id: string; pay_date: string; part: PayrollPart | null } | null;
    suggestion: PayrollSuggestion | null;
  } | null;
  /** Money out only (G1): what it is matched to, or what it could already be in the books as. */
  money_out?: MoneyOutData | null;
}

const money = (n: number) => `$${Math.abs(n).toFixed(2)}`;
const fmtDate = (d?: string | null) => {
  if (!d) return "";
  const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
  return y && m && day ? new Date(y, m - 1, day).toLocaleDateString() : String(d).slice(0, 10);
};

export function MatchPanel({ transactionId, kind, onChanged }: {
  transactionId: string;
  /** Money out is a reimbursement, money in a deposit. */
  kind: MatchKind;
  /** Something was written (a match, an undo). */
  onChanged: (note: string) => void;
}) {
  const { get, post, ready } = useStellaApi();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<MatchCandidates | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [notThis, setNotThis] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const d = await get<MatchCandidates>(`/ledger/transactions/${transactionId}/match-candidates`);
      setData(d);
      setPicked(new Set(d?.suggested || []));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't read the lines. Try again.");
    }
  }, [get, transactionId]);

  // A line that is already matched shows its rows without being asked.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    get<MatchCandidates>(`/ledger/transactions/${transactionId}/match-candidates`)
      .then((d) => { if (!cancelled) { setData(d); setPicked(new Set(d?.suggested || [])); if (d?.matched?.length) setOpen(true); } })
      .catch(() => { /* the box still offers the button; the click reads again */ });
    return () => { cancelled = true; };
  }, [get, ready, transactionId]);

  // Payments less the Stripe fees riding with them: what the bank shows.
  const selectedTotal = useMemo(() => selectedNet(data?.candidates || [], picked), [data, picked]);
  const units = useMemo(() => unitsOf(data?.candidates || []), [data]);

  async function match() {
    setBusy(true);
    setErr(null);
    try {
      const r = await post<{ message?: string }>(`/ledger/transactions/${transactionId}/match`, { transaction_ids: [...picked] });
      const note = r?.message || "Matched.";
      setDone(note);
      onChanged(note);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't match. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function matchPayroll(runId: string) {
    setBusy(true);
    setErr(null);
    try {
      const r = await post<{ message?: string }>(`/ledger/transactions/${transactionId}/match`, { payroll_run_id: runId });
      const note = r?.message || "Matched.";
      setDone(note);
      onChanged(note);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't match. Try again.");
    } finally {
      setBusy(false);
    }
  }

  /** A money-out match: recorded bill payments, a booked receipt, or pay an open bill from this line. */
  async function matchMoneyOut(body: MoneyOutSend) {
    setBusy(true);
    setErr(null);
    try {
      const r = await post<{ message?: string }>(`/ledger/transactions/${transactionId}/match`, body);
      const note = r?.message || "Matched.";
      setDone(note);
      onChanged(note);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't match. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function unmatch() {
    setBusy(true);
    setErr(null);
    try {
      const r = await post<{ message?: string }>(`/ledger/transactions/${transactionId}/unmatch`, {});
      const note = r?.message || "Match undone.";
      setDone(note);
      onChanged(note);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't undo the match. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const intro = matchIntro(kind);
  const matched = data?.matched || [];
  const isMatched = matched.length > 0;
  const payrollMatched = data?.payroll?.matched || null;
  const suggestion = !notThis && !isMatched && !payrollMatched ? data?.payroll?.suggestion || null : null;
  const words = data ? selectionWords(kind, selectedTotal, data.amount) : null;

  // A unit is a payment with the fee rows that ride with it: one tick for all of them.
  const row = (c: MatchCandidate, tick: boolean, fees: MatchCandidate[] = []) => (
    <li key={c.transaction_id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderBottom: `1px solid ${STELLA_PETAL}`, flexWrap: "wrap" }}>
      {tick && (
        <input
          type="checkbox"
          checked={picked.has(c.transaction_id)}
          onChange={(e) => {
            const next = new Set(picked);
            const ids = [c.transaction_id, ...fees.map((f) => f.transaction_id)];
            if (e.target.checked) ids.forEach((id) => next.add(id)); else ids.forEach((id) => next.delete(id));
            setPicked(next);
          }}
          disabled={busy}
        />
      )}
      <span style={{ fontSize: 11, color: "#5A7A8A", width: 78, flexShrink: 0 }}>{fmtDate(c.posted_date)}</span>
      <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {c.counterparty_name || c.description || c.memo || "No description"}
        {c.account_name ? <span style={{ color: "#5A7A8A" }}> · {c.account_name}</span> : null}
      </span>
      <span style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24", fontVariantNumeric: "tabular-nums" }}>{money(c.amount)}</span>
      {fees.map((f) => (
        <span key={f.transaction_id} data-testid="riding-fee" style={{ flexBasis: "100%", display: "flex", justifyContent: "space-between", paddingLeft: tick ? 118 : 88, fontSize: 11, color: "#5A7A8A" }}>
          <span>less {f.description || "Stripe fee"}</span>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>− {money(f.amount)}</span>
        </span>
      ))}
    </li>
  );

  if (data?.money_out?.matched) {
    return <MoneyOutMatched matched={data.money_out.matched} busy={busy} onUndo={unmatch} done={done} err={err} />;
  }

  // Money out, not matched yet, and the server read the books for it: the box asks the wider question.
  const out = kind === "reimbursement" && !isMatched && data?.can_match ? data.money_out || null : null;

  // The reimbursement list the box always had: reason, empty words, tick list, running total, Match.
  const pickList = (
    <>
      {data && !data.can_match && data.reason && (
        <div style={{ fontSize: 12, color: "#92400E", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 6, padding: "8px 10px" }}>{data.reason.message}</div>
      )}
      {data && data.can_match && data.candidates.length === 0 && (
        <div style={{ fontSize: 12, color: "#5A7A8A" }}>
          {kind === "deposit"
            ? "No booked customer payments within 45 days before this deposit are waiting to be matched."
            : "No lines are waiting to be paid back. Mark a line Needs reimbursement first, from its own window."}
        </div>
      )}
      {data && data.can_match && data.candidates.length > 0 && (
        <>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 240, overflowY: "auto" }}>{units.map((u) => row(u.head, true, u.fees))}</ul>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <span data-tour="stella-match-sum" style={{ fontSize: 12, color: words?.exact ? "#047857" : "#5A7A8A", fontWeight: words?.exact ? 600 : 400 }}>{words?.text}</span>
            <button
              type="button"
              data-tour="stella-match-go"
              onClick={match}
              disabled={busy || !words?.exact}
              style={{
                fontSize: 12, fontWeight: 600, padding: "7px 14px", borderRadius: 6,
                border: `1px solid ${STELLA_RASPBERRY}`, background: STELLA_RASPBERRY, color: "#fff",
                cursor: busy || !words?.exact ? "not-allowed" : "pointer", opacity: busy || !words?.exact ? 0.6 : 1,
              }}
            >
              {busy ? "Matching…" : "Match"}
            </button>
          </div>
        </>
      )}
      {!data && !err && <div style={{ fontSize: 12, color: "#5A7A8A" }}>Reading the lines…</div>}
    </>
  );

  if (payrollMatched) {
    return (
      <div data-tour="stella-match-box" data-match-kind="payroll"
        style={{ border: `1px solid ${STELLA_RASPBERRY}`, background: "#FDF1F7", borderRadius: 8, padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24", flex: 1, minWidth: 200 }}>{payrollMatchedTitle(payrollMatched.pay_date, payrollMatched.part)}</span>
        <button type="button" data-tour="stella-match-undo" onClick={unmatch} disabled={busy}
          style={{ fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_PETAL}`, background: "#fff", color: "#0B1C24", cursor: "pointer" }}>
          {busy ? "Working\u2026" : "Undo match"}
        </button>
        {done && !err && <div style={{ flexBasis: "100%", fontSize: 12, color: "#047857" }}>{"\u2713"} {done}</div>}
        {err && <div style={{ flexBasis: "100%", fontSize: 12, color: "#B91C1C" }}>{err}</div>}
      </div>
    );
  }

  return (
    <div
      data-tour="stella-match-box"
      style={{
        border: `1px solid ${isMatched ? STELLA_RASPBERRY : STELLA_PETAL}`,
        background: isMatched ? "#FDF1F7" : "#fff",
        borderRadius: 8, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <span>
          <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>
            {isMatched ? matchedTitle(kind, matched, data?.settled) : out ? MONEY_OUT_WORDS.title : intro.title}
          </span>
          {!isMatched && <span style={{ display: "block", fontSize: 11, color: "#5A7A8A", marginTop: 2, lineHeight: 1.45 }}>{out ? MONEY_OUT_WORDS.help : intro.help}</span>}
        </span>
        {!isMatched && !open && !out && (
          <button
            type="button"
            data-tour="stella-match-find"
            onClick={() => { setOpen(true); if (!data) void load(); }}
            style={{ fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_RASPBERRY}`, background: "#fff", color: STELLA_RASPBERRY, cursor: "pointer" }}
          >
            {intro.button}
          </button>
        )}
        {isMatched && (
          <button type="button" data-tour="stella-match-undo" onClick={unmatch} disabled={busy}
            style={{ fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_PETAL}`, background: "#fff", color: "#0B1C24", cursor: "pointer" }}>
            {busy ? "Working…" : "Undo match"}
          </button>
        )}
      </div>

      {isMatched && (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{matched.map((c) => row(c, false))}</ul>
      )}

      {suggestion && data && (() => {
        const w = suggestionWords(suggestion, data.amount);
        return (
          <div data-tour="stella-match-payroll" data-match-kind="payroll"
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", background: "#FDF1F7", border: `1px solid ${STELLA_PETAL}`, borderRadius: 8, padding: "10px 12px" }}>
            <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 200 }}><b>{w.lead}</b> {w.detail}</span>
            <span style={{ display: "flex", gap: 6 }}>
              <button type="button" data-tour="stella-match-payroll-go" onClick={() => matchPayroll(suggestion.payroll_run_id)} disabled={busy}
                style={{ fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_RASPBERRY}`, background: STELLA_RASPBERRY, color: "#fff", cursor: "pointer" }}>
                {busy ? "Matching\u2026" : SUGGESTION.match}
              </button>
              <button type="button" onClick={() => setNotThis(true)} disabled={busy}
                style={{ fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_PETAL}`, background: "#fff", color: "#0B1C24", cursor: "pointer" }}>
                {SUGGESTION.notThis}
              </button>
            </span>
          </div>
        );
      })()}

      {out && data && (
        <MoneyOutSections data={out} amount={data.amount} busy={busy} onSend={matchMoneyOut}>
          {/* The fourth question: the reimbursement match the box always had, every control kept. */}
          <div data-tour="stella-match-reimbursement" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 6 }}>
            <span>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>{intro.title}</span>
              <span style={{ display: "block", fontSize: 11, color: "#5A7A8A", marginTop: 2, lineHeight: 1.45 }}>{intro.help}</span>
            </span>
            {!open && (
              <button type="button" data-tour="stella-match-find" onClick={() => setOpen(true)}
                style={{ fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_RASPBERRY}`, background: "#fff", color: STELLA_RASPBERRY, cursor: "pointer" }}>
                {intro.button}
              </button>
            )}
          </div>
          {open && pickList}
        </MoneyOutSections>
      )}

      {!isMatched && open && !out && pickList}

      {done && !err && <div style={{ fontSize: 12, color: "#047857" }}>✓ {done}</div>}
      {err && <div style={{ fontSize: 12, color: "#B91C1C" }}>{err}</div>}
    </div>
  );
}
