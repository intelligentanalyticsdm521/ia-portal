// PeriodClosePage — replaces the "P5" scaffold in StellaLedgerShellPages.
//
// Closing a month locks every entry and transaction dated inside it. The
// correct way to fix something afterwards is an adjusting entry, not an edit —
// which is precisely why the lock exists and why reopening is deliberate,
// audited, and never silent.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Unlock, AlertTriangle } from "lucide-react";
import { StellaShell, STELLA_RASPBERRY, STELLA_PETAL, fmtMoney } from "../StellaShell";
import { FilterBar } from "../../../components/oliver/ui";
import { ConfirmDialog, type ConfirmAsk } from "../../../components/ConfirmDialog";
import { closeAnywayAskFor } from "./monthEndClosedNote";
import { MONTH_END_WORDS, monthEndRoute, periodPills, periodsFor, reopenAsk, closeReadiness, periodIsClosed, type PeriodFilter, type CloseReadiness, type MonthEndData } from "./monthEndWords";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { businessDayIso, addDaysIso, monthEndIso } from "../../../lib/businessDates";
import {
  DbCard, DbError, DbLoading, DbButton, DbInput, DbField, DbTable,
  DbEmpty, DbNotice, useNotice, Pill, DbModal,
} from "../dbmanager/DbManagerKit";

type Period = {
  accounting_period_id: string; period_start: string; period_end: string;
  status: string; closed_at: string | null; notes: string | null;
};

/**
 * The month before the business's this month. D-DATE-UTC-STELLA (20 Nov 2026): it was the UTC
 * month, so at 7 PM Central on 30 Nov the form offered to close November, still running. PURE given the zone.
 */
function lastMonth(today: string = businessDayIso()) {
  const end = addDaysIso(`${today.slice(0, 7)}-01`, -1);
  return { start: `${end.slice(0, 7)}-01`, end: monthEndIso(end) };
}

// RR-s2.2 (28 Nov 2026): Settings > STELLA > Period Close stays as a door; it opens Month end.
export function StellaPeriodClosePage() {
  return (
    <StellaShell title="Period Close" subtitle="Close a month so the books stop moving, and keep a record of when, by whom, and why.">
      <div data-tour="stella-period-close-moved" style={{ background: "#fff", border: `1px solid ${STELLA_PETAL}`, borderRadius: 12, padding: "18px 20px" }}>
        <div style={{ fontSize: 13, color: "#0B1C24", marginBottom: 12 }}>{MONTH_END_WORDS.movedClose.text}</div>
        <Link to={monthEndRoute("close")} style={{ display: "inline-flex", alignItems: "center", minHeight: 36, padding: "7px 13px", fontSize: 12, fontWeight: 600, borderRadius: 6, background: STELLA_RASPBERRY, color: "#fff", textDecoration: "none" }}>
          {MONTH_END_WORDS.movedClose.button}
        </Link>
      </div>
    </StellaShell>
  );
}

/** The Period Close screen itself, every control kept; drawn by STELLA > Month end > Close the month. */
export function PeriodCloseBody({ onChanged, ready }: { onChanged?: () => void; ready?: CloseReadiness } = {}) {
  const api = useStellaApi();
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  // RR-s4.2: "Periods you closed", with the reopened ones behind their own pill.
  const [filter, setFilter] = useState<PeriodFilter>("closed");
  const [rows, setRows] = useState<Period[] | null>(null);
  const [tb, setTb] = useState<{ debit: number; credit: number; balanced: boolean; difference: number } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, showNotice] = useNotice();
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => { const m = lastMonth(); return { period_start: m.start, period_end: m.end, notes: "" }; });

  const load = useCallback(() => {
    if (!api.ready) return;
    api.get<Period[]>("/ledger/periods").then(setRows).catch(setError);
    api.get<{ totals: typeof tb }>("/ledger/trial-balance?basis=cash").then((r) => setTb(r.totals)).catch(() => setTb(null));
  }, [api]);
  useEffect(() => { load(); }, [load]);

  // D-CODEX-CLOSE-DIALOG-NO-LIST (7 Dec 2026): the dialog lists what is left for the dates IN ITS From and To
  // boxes, read for those dates, not for the month the page happened to open on. A month already closed, or a
  // different range picked, used to show no list at all although the Tour says the dialog lists what is left.
  const [rangeData, setRangeData] = useState<MonthEndData | null>(null);
  useEffect(() => {
    if (!closing || !api.ready) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.period_start) || !/^\d{4}-\d{2}-\d{2}$/.test(form.period_end) || form.period_end < form.period_start) { setRangeData(null); return; }
    let live = true;
    api.get<MonthEndData>(`/ledger/month-end?start=${form.period_start}&end=${form.period_end}`)
      .then((d) => { if (live) setRangeData(d); }).catch(() => { if (live) setRangeData(null); });
    return () => { live = false; };
  }, [api, closing, form.period_start, form.period_end]);
  const dialogReady: CloseReadiness | undefined = rangeData
    ? closeReadiness(rangeData, tb, periodIsClosed(rangeData.period, rows))
    : ready;

  /** Close the period; with things still left, ask once more first (Close anyway). */
  function close() {
    if (dialogReady && dialogReady.safe === false) { setAsk({ ...closeAnywayAskFor(dialogReady.month, dialogReady.items), onConfirm: () => void runClose() }); return; }
    void runClose();
  }
  async function runClose() {
    setBusy(true); setError(null);
    try {
      const r = await api.post<{ entries_locked: number; transactions_locked: number }>("/ledger/periods/close", {
        period_start: form.period_start, period_end: form.period_end, notes: form.notes.trim() || null,
      });
      showNotice(`Closed: ${r.entries_locked} entries and ${r.transactions_locked} transactions locked.`);
      setClosing(false); setFilter("closed"); load(); onChanged?.();
    } catch (e) {
      const d = (e as { details?: string })?.details;
      setError(d ? { message: d } : e);
    } finally { setBusy(false); }
  }

  // RR-s4.2: Reopen asks in the app's own box.
  function reopen(p: Period) {
    setAsk({ ...reopenAsk(p), onConfirm: () => void runReopen(p) });
  }
  async function runReopen(p: Period) {
    setBusy(true); setError(null);
    try {
      await api.post(`/ledger/periods/${p.accounting_period_id}/reopen`, {});
      showNotice("Period reopened.");
      load(); onChanged?.();
    } catch (e) { setError(e); } finally { setBusy(false); }
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        {/* The Tour's hook is on a wrapper: DbButton does not pass data-tour to its button (the "Close a
            period" stop had no ring; found running the Tour, 28 Nov 2026). */}
        <span data-tour="stella-close-period" style={{ display: "inline-flex" }}>
        <DbButton onClick={() => setClosing(true)}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Lock size={13} /> Close a period</span>
        </DbButton>
        </span>
      </div>
      <DbNotice text={notice} />
      <DbError error={error} />

      {/* 7 Dec 2026: "Safe to close" is said ONLY when nothing is left (Brandon: it read Safe while lines were
          still uncategorized). What is left, with a button each, is on this page's top card and in the dialog. */}
      {tb && !tb.balanced && (
        <div style={{
          display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 16, padding: "11px 13px", borderRadius: 8,
          background: tb.balanced ? "#ECFDF3" : "#FEF3F2",
          border: `1px solid ${tb.balanced ? "#A6F4C5" : "#FDA29B"}`,
        }}>
          <AlertTriangle size={15} color="#B42318" style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 11, color: tb.balanced ? "#027A48" : "#B42318", lineHeight: 1.5 }}>
            Your ledger is out by {fmtMoney(Math.abs(tb.difference))}. STELLA will refuse to close a period over an
            unbalanced ledger: closing would freeze the mistake in place. Check the Trial Balance first.
          </div>
        </div>
      )}

      <DbCard title={MONTH_END_WORDS.periodsTitle}>
        {rows && rows.length > 0 && (
          <div data-tour="stella-periods-filter">
            <FilterBar pills={periodPills(rows)} activePill={filter} onPillChange={(k) => setFilter(k as PeriodFilter)} />
          </div>
        )}
        {!rows ? <DbLoading /> : (
          <DbTable
            columns={[
              { key: "period", label: "Period" },
              { key: "state", label: "Status" },
              { key: "closed_at", label: "Closed", type: "datetime" },
              { key: "notes", label: "Notes" },
              { key: "action", label: "" },
            ]}
            rows={periodsFor(rows, filter).map((p) => ({
              ...p,
              period: `${String(p.period_start).slice(0, 10)} → ${String(p.period_end).slice(0, 10)}`,
              state: p.status === "closed" ? <Pill tone="good">closed</Pill> : <Pill tone="warn">open</Pill>,
              action: p.status === "closed"
                ? <DbButton variant="ghost" onClick={() => reopen(p)} disabled={busy}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Unlock size={12} /> Reopen</span>
                  </DbButton>
                : null,
            })) as never}
            empty={rows.length > 0
              ? <DbEmpty title={filter === "closed" ? "No period is closed right now" : "No period was reopened"} reason={filter === "closed" ? "The ones you reopened are under Reopened." : "A period you reopen shows here until you close it again."} />
              : <DbEmpty
                  title="No periods closed yet"
                  reason="Once a month is reconciled and reviewed, close it so nothing shifts underneath your reports."
                />}
          />
        )}
      </DbCard>

      {closing && (
        <DbModal title="Close a period" onClose={() => setClosing(false)} width={460}>
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ fontSize: 11, color: "#5A7A8A", lineHeight: 1.55 }}>
              Everything dated inside this range is locked. To correct something afterwards, post an adjusting entry: 
              that is how the change stays visible instead of quietly rewriting history.
            </div>
            {dialogReady && (
              <div data-tour="stella-close-dialog-left" style={{ fontSize: 12, lineHeight: 1.55 }}>
                {dialogReady.closed ? (
                  <div data-close-status="closed" style={{ color: "#0B1C24" }}>{dialogReady.month} is already closed and locked. Pick another range in From and To, or reopen it first under Periods you closed (below).</div>
                ) : dialogReady.safe ? (
                  <div data-close-status="safe" style={{ color: "#047857", fontWeight: 700 }}>Safe to close {dialogReady.month}: nothing is left.</div>
                ) : dialogReady.safe === false ? (
                  <div data-close-status="left" style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "9px 11px", color: "#92400E" }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>Still to do for {dialogReady.month}:</div>
                    {dialogReady.items.map((it) => (
                      <div key={it.key} style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", padding: "3px 0" }}>
                        <span>{it.text}</span>
                        <Link to={it.route} onClick={() => setClosing(false)} style={{ fontWeight: 700, color: STELLA_RASPBERRY, whiteSpace: "nowrap" }}>{it.button}</Link>
                      </div>
                    ))}
                    <div style={{ marginTop: 6 }}>{dialogReady.ifYouCloseAnyway}</div>
                  </div>
                ) : null}
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <DbField label="From"><DbInput type="date" value={form.period_start} onChange={(e) => setForm({ ...form, period_start: e.target.value })} /></DbField>
              <DbField label="To"><DbInput type="date" value={form.period_end} onChange={(e) => setForm({ ...form, period_end: e.target.value })} /></DbField>
            </div>
            <DbField label="Notes" hint="Optional: what was reviewed before closing?">
              <DbInput value={form.notes} maxLength={1000} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </DbField>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <DbButton onClick={close} disabled={busy || !form.period_start || !form.period_end}>
                {busy ? "Closing…" : dialogReady && dialogReady.safe === false ? "Close anyway" : "Close the period"}
              </DbButton>
              <DbButton variant="ghost" onClick={() => setClosing(false)}>Cancel</DbButton>
            </div>
          </div>
        </DbModal>
      )}
      <ConfirmDialog ask={ask} product="stella" onClose={() => setAsk(null)} z={1100} />
    </>
  );
}
