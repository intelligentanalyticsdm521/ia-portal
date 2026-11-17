// MoveFromQuickBooks - the "Move from QuickBooks" tab (Ledger & Reporting > Ledger > Accounting,
// the new FIRST tab) and, for a business with Invoicing & Administration and no Ledger & Reporting,
// the same page inside Import from another system (Q1).
//
// Brandon approved 18 Nov 2026 with every question on its Recommended answer
// (knowledge-base walks\MOCKUP_QUICKBOOKS_SWITCH_2026-11-17.html, version 2). Built row for row
// against that mockup's screens 2, 3 and 4 (memory feedback_build_matches_approved_mockup):
//
//   1 Start date and files   "When do your books start in IDA?" + "Get these files from QuickBooks
//                             Online" (Intuit's paths, Copy steps) + the drop
//   2 Check                  every file read and checked at once, nothing written: "Your file / We
//                             read it as / What will happen", a file opens only when it needs you;
//                             the bank card (statement balance, checks and deposits not cleared)
//   3 Bring it in            the one button, double-click safe (one move id per move)
//   4 Do the totals match?   the five checks, "For your accountant", "What came over", the
//                             carried-over invoices with "Start reminders", Undo the move
//
// Words live in moveQboWords.ts (a test reads them); the server is oliver-api lib/qboMove.js.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMsal } from "@azure/msal-react";
import { Upload, CheckCircle2, AlertTriangle, Copy, X } from "lucide-react";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { useActiveAccount } from "../../../auth/useAccessToken";
import { useClientTenantIdOverride } from "../../../lib/clientTenantContext";
import { stellaUpload } from "../../../lib/stellaApi";
import { STELLA_RASPBERRY, STELLA_PETAL } from "../stellaTheme";
import { STELLA_SETUP_ROUTES } from "../stellaSetupSteps";
import { DbCard, DbButton, DbInput, DbSelect, DbField, Pill, DbModal, DbLoading } from "../dbmanager/DbManagerKit";
import {
  MOVE_STEPS, KIND_LABELS, kindsFor, qboFileSteps, copyStepsText, startDateHelp, suggestedStartDate,
  usDate, shortDate, money, bankSentence, parseUnclearedPaste, verdictWords, cameOverRows,
  errorSentence, newMoveId, UNCONFIRMED_WARNING, REPLACES_WARNING, type MoveScope, type UnclearedLine, type CameOver,
} from "./moveQboWords";

// ── what the server answers ──────────────────────────────────────────────────

export type PlanFile = {
  file_name: string; kind: string | null; read_as: string | null; how?: string | null; rows: number;
  what_will_happen: string | null; status: "ready" | "look" | "not_in_plan"; look: string | null;
  unplaced: string[]; left_out: { row?: number; name?: string | null; reason?: string }[]; first_rows?: string[][];
};
export type Plan = {
  scope?: MoveScope; start_date: string; day_before: string; mid_year: boolean; files: PlanFile[];
  bank: { coa_account_id: string; name: string; book_balance: number | null } | null;
  missing: { kind: string; report: string }[]; ready: boolean; sentence: string;
};
export type Check = {
  key: string; title: string; amount: number | string | null; detail: string; verdict: string; note?: string | null;
  figures?: Record<string, number | null>;
  differences?: { account: string | null; quickbooks_name?: string | null; quickbooks: number; ida: number | null; reason?: string }[];
  left_out?: { row?: number; name?: string | null; reason?: string; file?: string }[];
};
export type Totals = {
  scope?: MoveScope; as_of: string; start_date: string; checks: Check[]; passing: number; of: number; all_match: boolean;
  sentence: string; note_for_accountant: string | null;
  carried_over_invoices: { count: number; owed: number; reminders_off: number };
  came_over: CameOver[]; undo: { available: boolean; reason?: string; sentence?: string; until?: string };
};
type Move = { move_id: string; start_date: string; statement_balance: number | null; uncleared: { item_date: string; who: string | null; amount: number }[] } | null;
type UndoResult = { removed: { what: string; count: number }[]; kept: { what: string; name: string; reason: string }[] };
type Choices = Record<string, { kind?: string; columns?: Record<string, string> }>;

// ── the API, on Ledger & Reporting or on Invoicing only ─────────────────────

function useMoveApi(scope: MoveScope) {
  const stella = useStellaApi();
  const oliver = useOliverApi();
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantOverride = useClientTenantIdOverride();
  const base = scope === "oliver" ? "/imports/move" : "/ledger/move";
  return useMemo(() => {
    const api = scope === "oliver" ? oliver : stella;
    return {
      ready: scope === "oliver" ? !!account : stella.ready,
      get: <T,>(p: string) => api.get<T>(`${base}${p}`),
      post: <T,>(p: string, body?: unknown) => api.post<T>(`${base}${p}`, body ?? {}),
      put: <T,>(p: string, body: unknown) => api.put<T>(`${base}${p}`, body),
      upload: async <T,>(p: string, form: FormData): Promise<T> => {
        if (scope === "oliver") return oliver.uploadClient<T>(`${base}${p}`, form);
        if (!account) throw new Error("Sign in again to bring your files in.");
        const r = await stellaUpload<{ data: T }>(instance, account, `${base}${p}`, form, tenantOverride);
        return r.data;
      },
    };
  }, [scope, stella, oliver, instance, account, tenantOverride, base]);
}

// ── the page ────────────────────────────────────────────────────────────────

export function MoveFromQuickBooks({ scope = "full" }: { scope?: MoveScope }) {
  const api = useMoveApi(scope);
  const [loaded, setLoaded] = useState(false);
  const [move, setMove] = useState<Move>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [start, setStart] = useState(suggestedStartDate());
  const [files, setFiles] = useState<File[]>([]);
  const [choices, setChoices] = useState<Choices>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [statement, setStatement] = useState("");
  const [uncleared, setUncleared] = useState<UnclearedLine[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [undone, setUndone] = useState<UndoResult | null>(null);
  // Gate D 10b row 10: opening balances already posted are replaced by the move's trial balance.
  const [hasOpening, setHasOpening] = useState(false);
  const ledger = useStellaApi();
  const moveId = useRef(newMoveId());

  useEffect(() => {
    if (scope !== "full" || !ledger.ready) return;
    ledger.get<{ opening: unknown | null }>("/ledger/opening-balance").then((r) => setHasOpening(!!r?.opening)).catch(() => setHasOpening(false));
  }, [scope, ledger]);

  const loadTotals = useCallback(async () => {
    try { setTotals(await api.get<Totals>("/totals")); } catch (e) { setError(errorSentence(e)); }
  }, [api]);

  useEffect(() => {
    if (!api.ready || loaded) return;
    api.get<Move>("").then((m) => {
      setMove(m);
      if (m) { setStart(m.start_date); setStep(4); void loadTotals(); }
      setLoaded(true);
    }).catch((e) => { setError(errorSentence(e)); setLoaded(true); });
  }, [api, loaded, loadTotals]);

  const form = useCallback((list: File[], extra: Record<string, string> = {}) => {
    const fd = new FormData();
    for (const f of list) fd.append("files", f, f.name);
    fd.append("start_date", start);
    fd.append("choices", JSON.stringify(choices));
    for (const [k, v] of Object.entries(extra)) fd.append(k, v);
    return fd;
  }, [start, choices]);

  const runCheck = useCallback(async (list: File[], picks: Choices = choices) => {
    if (!list.length) { setPlan(null); setStep(1); return; }
    setBusy("check"); setError(null);
    try {
      const fd = new FormData();
      for (const f of list) fd.append("files", f, f.name);
      fd.append("start_date", start);
      fd.append("choices", JSON.stringify(picks));
      setPlan(await api.upload<Plan>("/check", fd));
      setStep(2);
    } catch (e) { setError(errorSentence(e)); } finally { setBusy(null); }
  }, [api, start, choices]);

  function addFiles(list: FileList | File[] | null) {
    const incoming = Array.from(list || []);
    if (!incoming.length) return;
    // A file dropped again replaces the one with the same name.
    const next = [...files.filter((f) => !incoming.some((n) => n.name === f.name)), ...incoming];
    setFiles(next);
    void runCheck(next);
  }

  function removeFile(name: string) {
    const next = files.filter((f) => f.name !== name);
    const picks = { ...choices }; delete picks[name];
    setFiles(next); setChoices(picks);
    void runCheck(next, picks);
  }

  function choose(name: string, patch: { kind?: string; column?: [string, string] }) {
    const cur = choices[name] || {};
    const nextFor = { ...cur, ...(patch.kind !== undefined ? { kind: patch.kind || undefined } : {}),
      ...(patch.column ? { columns: { ...(cur.columns || {}), [patch.column[0]]: patch.column[1] } } : {}) };
    const picks = { ...choices, [name]: nextFor };
    setChoices(picks);
    void runCheck(files, picks);
  }

  async function bringItIn() {
    setBusy("bring"); setError(null); setStep(3);
    try {
      const lines = uncleared.filter((u) => u.date && Number(u.amount));
      const extra: Record<string, string> = { move_id: moveId.current };
      if (statement.trim() !== "") extra.statement_balance = String(Number(statement.replace(/[$,]/g, "")));
      if (lines.length) extra.uncleared = JSON.stringify(lines.map((u) => ({ date: u.date, who: u.who, amount: Number(u.amount) })));
      const r = await api.upload<{ move: Move }>("/bring-in", form(files, extra));
      setMove(r.move); setStep(4); setTotals(null);
      await loadTotals();
    } catch (e) { setError(errorSentence(e)); setStep(2); } finally { setBusy(null); }
  }

  async function undo() {
    setBusy("undo"); setError(null);
    try {
      const r = await api.post<{ undo: UndoResult }>("/undo");
      setUndone(r.undo); setMove(null); setTotals(null); setPlan(null); setFiles([]); setChoices({});
      setStatement(""); setUncleared([]); moveId.current = newMoveId(); setStep(1);
    } catch (e) { setError(errorSentence(e)); } finally { setBusy(null); }
  }

  async function act(fn: () => Promise<unknown>) {
    setError(null);
    try { await fn(); await loadTotals(); } catch (e) { setError(errorSentence(e)); }
  }

  if (!loaded) return <DbLoading />;

  return (
    <div data-tour="move-qbo" data-move-scope={scope}>
      <MoveSteps step={step} />
      {error && <Banner tone="bad">{error}</Banner>}
      {undone && <UndoneCard result={undone} onClose={() => setUndone(null)} />}

      {step === 1 && (
        <MoveStartView
          scope={scope} start={start} onStart={(d) => { setStart(d); setPlan(null); }}
          fileNames={files.map((f) => f.name)} onFiles={addFiles} onRemove={removeFile}
          busy={busy === "check"} onCheck={files.length ? () => runCheck(files) : undefined}
        />
      )}

      {(step === 2 || step === 3) && plan && (
        <MoveCheckView
          scope={scope} plan={plan} choices={choices} busy={busy}
          onChangeDate={() => setStep(1)} onChoose={choose} onRemove={removeFile} onFiles={addFiles}
          statement={statement} onStatement={setStatement} uncleared={uncleared} onUncleared={setUncleared}
          onBringIn={bringItIn} replacesOpening={hasOpening && plan.files.some((f) => f.kind === "trial_balance" && f.status !== "not_in_plan")}
        />
      )}

      {step === 4 && !totals && <DbLoading />}
      {step === 4 && totals && (
        <MoveTotalsView
          scope={scope} totals={totals} busy={busy}
          onExplain={(check, note) => act(() => api.post("/explain", { check, note }))}
          onStatement={(v) => act(() => api.put("/bank", { statement_balance: v }))}
          onStartReminders={() => act(() => api.post("/reminders/start"))}
          onUndo={undo}
        />
      )}
    </div>
  );
}

// ── pieces ──────────────────────────────────────────────────────────────────

const faint: React.CSSProperties = { fontSize: 11, color: "#94A3B8", lineHeight: 1.5 };
const sub: React.CSSProperties = { fontSize: 12, color: "#5A7A8A", lineHeight: 1.55 };
const linkBtn: React.CSSProperties = { background: "transparent", border: 0, padding: 0, color: STELLA_RASPBERRY, fontSize: 12, fontWeight: 600, cursor: "pointer" };
const th: React.CSSProperties = { textAlign: "left", fontSize: 11, color: "#5A7A8A", fontWeight: 600, padding: "6px 8px", borderBottom: `1px solid ${STELLA_PETAL}`, whiteSpace: "nowrap" };
const td: React.CSSProperties = { fontSize: 12, color: "#0B1C24", padding: "7px 8px", borderBottom: "1px solid #F1F5F9", verticalAlign: "top" };

function Banner({ tone, children, action }: { tone: "ok" | "warn" | "bad" | "plain" | "brand"; children: React.ReactNode; action?: React.ReactNode }) {
  const t = {
    ok: { background: "#ECFDF3", border: "1px solid #A6F4C5", color: "#05603A" },
    warn: { background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E" },
    bad: { background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B" },
    plain: { background: "#F8FAFC", border: "1px solid #E2E8F0", color: "#334155" },
    brand: { background: "#FDF1F7", border: `1px solid ${STELLA_PETAL}`, color: "#0B1C24" },
  }[tone];
  return (
    <div style={{ ...t, borderRadius: 8, padding: "10px 12px", fontSize: 12, lineHeight: 1.55, marginBottom: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ flex: "1 1 260px" }}>{children}</div>
      {action}
    </div>
  );
}

export function MoveSteps({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <div data-tour="move-qbo-steps" role="list" aria-label="Move from QuickBooks steps" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
      {MOVE_STEPS.map((label, i) => {
        const n = i + 1;
        const on = n === step, done = n < step;
        return (
          <span key={label} role="listitem" aria-current={on ? "step" : undefined} data-step={n} data-state={on ? "on" : done ? "done" : "todo"}
            style={{
              fontSize: 11, fontWeight: 600, padding: "5px 10px", borderRadius: 999,
              background: on ? STELLA_RASPBERRY : done ? "#ECFDF3" : "#F1F5F9",
              color: on ? "#fff" : done ? "#027A48" : "#64748B",
            }}>
            {done && <CheckCircle2 size={11} style={{ verticalAlign: -1, marginRight: 4 }} />}{label}
          </span>
        );
      })}
    </div>
  );
}

function DropZone({ onFiles, busy, compact = false }: { onFiles: (f: FileList | File[] | null) => void; busy?: boolean; compact?: boolean }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      data-tour="move-qbo-drop"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}
      style={{
        border: `2px dashed ${over ? STELLA_RASPBERRY : STELLA_PETAL}`, borderRadius: 10, background: over ? "#FDF1F7" : "#FCFAFB",
        padding: compact ? "10px 12px" : "18px 14px", textAlign: "center", fontSize: 12, color: "#334155", marginTop: 12,
      }}
    >
      <input ref={input} type="file" multiple accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        style={{ display: "none" }} data-tour="move-qbo-file-input"
        onChange={(e) => { onFiles(e.target.files); e.currentTarget.value = ""; }} />
      <b>Drop all your files here</b>, Excel or CSV, in any order. We work out which is which.
      <div style={{ marginTop: 8 }}>
        <DbButton onClick={() => input.current?.click()} disabled={busy} dataTour="move-qbo-choose">
          <Upload size={12} style={{ verticalAlign: -2, marginRight: 4 }} />{busy ? "Checking…" : "Choose files"}
        </DbButton>
      </div>
    </div>
  );
}

// ── screen 2 of the mockup: step 1 ──────────────────────────────────────────

export function MoveStartView({ scope, start, onStart, fileNames, onFiles, onRemove, busy, onCheck }: {
  scope: MoveScope; start: string; onStart: (d: string) => void; fileNames: string[];
  onFiles: (f: FileList | File[] | null) => void; onRemove: (name: string) => void; busy?: boolean; onCheck?: () => void;
}) {
  const steps = qboFileSteps(start, scope);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(copyStepsText(start, scope)); setCopied(true); window.setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  }
  return (
    <>
      <DbCard title="When do your books start in IDA?">
        <div data-tour="move-qbo-start" style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-end" }}>
          <div style={{ width: 180 }}>
            <DbField label="Books start on">
              <DbInput type="date" value={start} onChange={(e) => onStart(e.target.value)} aria-label="Books start on" />
            </DbField>
          </div>
          <div style={{ ...sub, flex: "1 1 260px" }}>{startDateHelp(start, scope)}</div>
        </div>
      </DbCard>

      <DbCard
        title="Get these files from QuickBooks Online"
        actions={<button type="button" style={linkBtn} onClick={copy} data-tour="move-qbo-copy"><Copy size={12} style={{ verticalAlign: -2, marginRight: 4 }} />{copied ? "Copied" : "Copy steps"}</button>}
      >
        <ol data-tour="move-qbo-files" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
          {steps.map((f, i) => (
            <li key={f.kind} data-file-kind={f.kind} style={{ display: "flex", gap: 10, alignItems: "flex-start", border: "1px solid #F1F5F9", borderRadius: 8, padding: "8px 10px" }}>
              <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: 999, background: "#FDF1F7", color: STELLA_RASPBERRY, fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>{f.report} {f.note && <span style={{ ...faint, fontWeight: 400 }}>{f.note}</span>}</div>
                <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 2 }}>{f.path}</div>
              </div>
              <span style={{ ...faint, whiteSpace: "nowrap" }}>{f.when}</span>
            </li>
          ))}
        </ol>
        <DropZone onFiles={onFiles} busy={busy} />
        {fileNames.length > 0 && (
          <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {fileNames.map((n) => (
              <span key={n} style={{ fontSize: 11, background: "#F1F5F9", borderRadius: 999, padding: "3px 4px 3px 10px", display: "inline-flex", alignItems: "center", gap: 4 }}>
                {n}
                <button type="button" aria-label={`Remove ${n}`} onClick={() => onRemove(n)} style={{ background: "transparent", border: 0, cursor: "pointer", color: "#64748B", padding: 2 }}><X size={11} /></button>
              </span>
            ))}
            {onCheck && <DbButton variant="ghost" onClick={onCheck} disabled={busy}>Check them</DbButton>}
          </div>
        )}
        <div style={{ ...faint, marginTop: 8 }}>You can drop more later. Nothing comes over until step 3.</div>
      </DbCard>
    </>
  );
}

// ── screen 3 of the mockup: check, then bring it in ─────────────────────────

const pillFor = (f: PlanFile) =>
  f.status === "ready" ? <Pill tone="good">Ready</Pill> : f.status === "not_in_plan" ? <Pill tone="neutral">Left out</Pill> : <Pill tone="warn">Look</Pill>;

export function MoveCheckView({
  scope, plan, choices, busy, onChangeDate, onChoose, onRemove, onFiles,
  statement, onStatement, uncleared, onUncleared, onBringIn, replacesOpening = false,
}: {
  scope: MoveScope; plan: Plan; choices: Choices; busy: string | null; onChangeDate: () => void;
  onChoose: (name: string, patch: { kind?: string; column?: [string, string] }) => void; onRemove: (name: string) => void;
  onFiles: (f: FileList | File[] | null) => void;
  statement: string; onStatement: (v: string) => void; uncleared: UnclearedLine[]; onUncleared: (v: UnclearedLine[]) => void;
  onBringIn: () => void;
  /** Opening balances are already posted and a trial balance is in the drop (Gate D 10b row 10). */
  replacesOpening?: boolean;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState(false);
  const [rowsOf, setRowsOf] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const isOpen = (f: PlanFile) => open[f.file_name] ?? f.status === "look";
  const readable = plan.files.some((f) => f.kind && f.status !== "not_in_plan");
  return (
    <>
      <Banner tone="plain" action={<DbButton variant="ghost" onClick={onChangeDate} dataTour="move-qbo-change-date">Change date</DbButton>}>
        Books start on <b>{usDate(plan.start_date)}</b>. Nothing has come over yet: this is what will happen.
      </Banner>

      <DbCard>
        <div style={{ overflowX: "auto" }} data-tour="move-qbo-check">
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead><tr><th style={th}>Your file</th><th style={th}>We read it as</th><th style={th}>What will happen</th><th style={th}></th></tr></thead>
            <tbody>
              {plan.files.map((f) => (
                <FileRow key={f.file_name} f={f} scope={scope} open={isOpen(f)} onToggle={() => setOpen({ ...open, [f.file_name]: !isOpen(f) })}
                  picking={picking === f.file_name} onPick={() => setPicking(picking === f.file_name ? null : f.file_name)}
                  pickedKind={choices[f.file_name]?.kind} columnChoice={(h) => choices[f.file_name]?.columns?.[h] || ""}
                  onChoose={(patch) => { setPicking(null); onChoose(f.file_name, patch); }}
                  showRows={rowsOf === f.file_name} onRows={() => setRowsOf(rowsOf === f.file_name ? null : f.file_name)}
                  onRemove={() => onRemove(f.file_name)} />
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ ...faint, marginTop: 8 }}>Dropped a file by mistake, or we guessed it wrong? Click &quot;We read it as&quot; to change it.</div>
        <div data-move-unconfirmed style={{ marginTop: 6, fontSize: 11, color: "#92400E", lineHeight: 1.5 }}>{UNCONFIRMED_WARNING}</div>
        {plan.missing.length > 0 && (
          <div style={{ ...faint, marginTop: 4 }} data-move-missing>
            Not here yet: {plan.missing.map((m) => m.report).join(", ")}. Drop them below, or bring the rest in without them.
          </div>
        )}
        <DropZone onFiles={onFiles} busy={busy === "check"} compact />
      </DbCard>

      {scope === "full" && plan.bank && plan.bank.book_balance !== null && (
        <BankCard bank={plan.bank as { name: string; book_balance: number }} dayBeforeIso={plan.day_before}
          statement={statement} onStatement={onStatement} uncleared={uncleared} onUncleared={onUncleared} />
      )}

      {replacesOpening && <Banner tone="warn">{REPLACES_WARNING}</Banner>}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end", alignItems: "center" }}>
        <span style={faint}>{plan.sentence}</span>
        <DbButton onClick={() => setConfirming(true)} disabled={!readable || busy != null} dataTour="move-qbo-bring-in">
          {busy === "bring" ? "Bringing it in…" : "Bring it all in"}
        </DbButton>
      </div>

      {/* Gate D 10b row 11: one confirm for the whole move. */}
      {confirming && (
        <DbModal title="Bring it all in" onClose={() => setConfirming(false)}>
          <div style={sub} data-move-confirm>
            Everything below comes over together, with your books starting on <b>{usDate(plan.start_date)}</b>:
            <ul style={{ margin: "8px 0 0 16px", padding: 0 }}>
              {plan.files.filter((f) => f.kind && f.status !== "not_in_plan" && f.what_will_happen).map((f) => (
                <li key={f.file_name}><b>{f.read_as}</b>: {f.what_will_happen}</li>
              ))}
            </ul>
            <div style={{ marginTop: 8 }}>{plan.sentence} Undo the move takes back what nothing uses yet, until that month is closed.</div>
            {replacesOpening && <div style={{ marginTop: 8, color: "#92400E" }}>{REPLACES_WARNING}</div>}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
            <DbButton variant="ghost" onClick={() => setConfirming(false)}>Cancel</DbButton>
            <DbButton onClick={() => { setConfirming(false); onBringIn(); }} dataTour="move-qbo-confirm">Bring it all in</DbButton>
          </div>
        </DbModal>
      )}
    </>
  );
}

function FileRow({ f, scope, open, onToggle, picking, onPick, pickedKind, columnChoice, onChoose, showRows, onRows, onRemove }: {
  f: PlanFile; scope: MoveScope; open: boolean; onToggle: () => void; picking: boolean; onPick: () => void; pickedKind?: string;
  columnChoice: (header: string) => string; onChoose: (patch: { kind?: string; column?: [string, string] }) => void;
  showRows: boolean; onRows: () => void; onRemove: () => void;
}) {
  const readAs = f.read_as ? `${f.read_as}, ${f.rows.toLocaleString()} ${f.rows === 1 ? "row" : "rows"}` : "We could not tell";
  const leftOut = (f.left_out || []).filter((x) => x.reason);
  return (
    <>
      <tr data-file={f.file_name} data-status={f.status} style={{ background: open && f.status === "look" ? "#FFFDF5" : undefined }}>
        <td style={td}><button type="button" onClick={onToggle} style={{ ...linkBtn, color: "#0B1C24", fontWeight: 500 }}>{f.file_name}</button></td>
        <td style={td}>
          {picking ? (
            <DbSelect value={pickedKind || f.kind || ""} onChange={(e) => onChoose({ kind: e.target.value })} aria-label={`What ${f.file_name} is`} style={{ maxWidth: 220 }}>
              <option value="">Let IDA work it out</option>
              {Object.keys(KIND_LABELS).map((k) => (
                <option key={k} value={k} disabled={!kindsFor(scope).includes(k) && scope === "oliver"}>{KIND_LABELS[k]}</option>
              ))}
            </DbSelect>
          ) : (
            <button type="button" onClick={onPick} style={{ ...linkBtn, color: "#0B1C24", fontWeight: 400, textAlign: "left", textDecoration: "underline dotted" }} title="Change what this file is">
              {readAs}
            </button>
          )}
        </td>
        <td style={td}>{f.what_will_happen || f.look || ""}</td>
        <td style={{ ...td, whiteSpace: "nowrap" }}>{pillFor(f)}</td>
      </tr>
      {open && f.status !== "not_in_plan" && (
        <tr data-file-detail={f.file_name}>
          <td colSpan={4} style={{ ...td, background: "#FFFDF5" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {f.look && f.unplaced.length === 0 && <div style={{ fontSize: 12, color: "#92400E" }}>{f.look}</div>}
              {f.unplaced.length > 0 && (
                <>
                  <div style={{ fontSize: 12 }}>
                    <b>{f.unplaced.length === 1 ? "One column we could not place:" : `${f.unplaced.length} columns we could not place:`}</b>{" "}
                    {f.unplaced.map((h) => `"${h}"`).join(", ")}. <span style={faint}>Not used columns are never lost; they stay in your file.</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {f.unplaced.map((h) => (
                      <div key={h} style={{ width: 220 }}>
                        <DbField label={`${h} goes to`}>
                          <DbSelect value={columnChoice(h)} onChange={(e) => onChoose({ column: [h, e.target.value] })}>
                            <option value="">Choose…</option>
                            <option value="tags">Tags</option>
                            <option value="notes">Notes</option>
                            <option value="none">Not used</option>
                          </DbSelect>
                        </DbField>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {leftOut.length > 0 && (
                <div style={{ fontSize: 12, color: "#B42318" }} data-left-out>
                  {leftOut.slice(0, 50).map((x) => `${x.row ? `Row ${x.row}` : x.name || "A row"}: ${x.reason}.`.replace(/\.\.$/, ".")).join(" · ")}
                </div>
              )}
              <div style={{ display: "flex", gap: 14 }}>
                {(f.first_rows?.length || 0) > 0 && <button type="button" style={linkBtn} onClick={onRows}>{showRows ? "Hide the rows" : "See the first 20 rows as we read them"}</button>}
                <button type="button" style={linkBtn} onClick={onRemove}>Remove this file</button>
              </div>
              {showRows && f.first_rows && (
                <div style={{ overflowX: "auto", border: "1px solid #E2E8F0", borderRadius: 6 }}>
                  <table style={{ borderCollapse: "collapse", fontSize: 11 }}>
                    <tbody>
                      {f.first_rows.slice(0, 21).map((r, i) => (
                        <tr key={i} style={{ background: i === 0 ? "#F8FAFC" : undefined }}>
                          {r.map((c, j) => <td key={j} style={{ padding: "4px 8px", borderBottom: "1px solid #F1F5F9", whiteSpace: "nowrap", fontWeight: i === 0 ? 600 : 400 }}>{c}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function BankCard({ bank, dayBeforeIso, statement, onStatement, uncleared, onUncleared }: {
  bank: { name: string; book_balance: number }; dayBeforeIso: string; statement: string; onStatement: (v: string) => void;
  uncleared: UnclearedLine[]; onUncleared: (v: UnclearedLine[]) => void;
}) {
  const [pasting, setPasting] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const stmt = statement.trim() === "" ? null : Number(statement.replace(/[$,]/g, ""));
  const lines = uncleared.filter((u) => u.date && Number.isFinite(Number(u.amount)) && Number(u.amount) !== 0).map((u) => ({ amount: Number(u.amount) }));
  const verdict = bankSentence(bank.book_balance, lines, stmt);
  const set = (i: number, patch: Partial<UnclearedLine>) => onUncleared(uncleared.map((u, n) => (n === i ? { ...u, ...patch } : u)));
  return (
    <DbCard title={`Your bank on ${usDate(dayBeforeIso)}`}>
      <div data-tour="move-qbo-bank">
        <div style={sub}>From your trial balance, QuickBooks had <b>{money(bank.book_balance)}</b> in {bank.name}. Your bank statement for {shortDate(dayBeforeIso)} says:</div>
        <div style={{ maxWidth: 220, margin: "8px 0 12px" }}>
          <DbField label="Statement ending balance">
            <DbInput inputMode="decimal" placeholder="$0.00" value={statement} onChange={(e) => onStatement(e.target.value)} aria-label="Statement ending balance" />
          </DbField>
        </div>
        <div style={sub}>Checks and deposits that had not cleared your bank by {shortDate(dayBeforeIso)} (QuickBooks: Reports &gt; Reconciliation Reports; it cannot export, so add them here or paste them):</div>
        <div style={{ overflowX: "auto", marginTop: 6 }}>
          <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 420 }}>
            <thead><tr><th style={th}>Date</th><th style={th}>Who</th><th style={{ ...th, textAlign: "right" }}>Amount</th><th style={th}></th></tr></thead>
            <tbody>
              {uncleared.map((u, i) => (
                <tr key={i}>
                  <td style={td}><DbInput type="date" value={u.date} onChange={(e) => set(i, { date: e.target.value })} aria-label="Date" /></td>
                  <td style={td}><DbInput value={u.who} placeholder="Check 2214, Valley Supply Co" onChange={(e) => set(i, { who: e.target.value })} aria-label="Who" /></td>
                  <td style={{ ...td, width: 130 }}><DbInput inputMode="decimal" value={u.amount} placeholder="-1180.00" onChange={(e) => set(i, { amount: e.target.value })} aria-label="Amount (a check is negative)" style={{ textAlign: "right" }} /></td>
                  <td style={{ ...td, width: 30 }}><button type="button" aria-label="Remove this line" style={{ background: "transparent", border: 0, cursor: "pointer", color: "#64748B" }} onClick={() => onUncleared(uncleared.filter((_, n) => n !== i))}><X size={12} /></button></td>
                </tr>
              ))}
              <tr><td colSpan={4} style={td}>
                <button type="button" style={linkBtn} onClick={() => onUncleared([...uncleared, { date: dayBeforeIso, who: "", amount: "" }])} data-tour="move-qbo-add-line">+ Add a line</button>
                {" "}&nbsp;{" "}
                <button type="button" style={linkBtn} onClick={() => setPasting(true)}>Paste from the report</button>
              </td></tr>
            </tbody>
          </table>
        </div>
        <div style={{ ...faint, marginTop: 4 }}>A check is a negative amount; a deposit is positive.</div>
        {verdict && <div style={{ marginTop: 10 }}><Banner tone={verdict.ok ? "ok" : "warn"}>{verdict.text}</Banner></div>}
      </div>
      {pasting && (
        <DbModal title="Paste from the Reconciliation report" onClose={() => setPasting(false)}>
          <div style={sub}>Copy the rows of checks and deposits that had not cleared from QuickBooks&apos; Reconciliation report and paste them here, one per line: the date, who, and the amount.</div>
          <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={6} aria-label="Rows from the report"
            style={{ width: "100%", marginTop: 8, fontSize: 12, padding: 8, borderRadius: 7, border: `1px solid ${STELLA_PETAL}` }} />
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 10 }}>
            <DbButton variant="ghost" onClick={() => setPasting(false)}>Cancel</DbButton>
            <DbButton onClick={() => { const add = parseUnclearedPaste(pasteText); onUncleared([...uncleared, ...add]); setPasteText(""); setPasting(false); }}>Add these lines</DbButton>
          </div>
        </DbModal>
      )}
    </DbCard>
  );
}

// ── screen 4 of the mockup: do the totals match? ────────────────────────────

export function MoveTotalsView({ scope, totals, busy, onExplain, onStatement, onStartReminders, onUndo }: {
  scope: MoveScope; totals: Totals; busy: string | null;
  onExplain: (check: string, note: string | null) => void; onStatement: (v: number) => void;
  onStartReminders: () => void; onUndo: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const rows = cameOverRows(totals.came_over, totals.start_date);
  const lists = totals.checks.find((c) => c.key === "lists");
  const leftOut = lists?.left_out || [];
  const co = totals.carried_over_invoices;
  return (
    <>
      <Banner tone={totals.all_match ? "ok" : "warn"}>
        <b>{totals.sentence}</b>{totals.note_for_accountant ? " One note for your accountant below." : ""}
      </Banner>

      <div data-tour="move-qbo-totals" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 12 }}>
        {totals.checks.map((c) => <CheckTile key={c.key} c={c} scope={scope} onExplain={onExplain} onStatement={onStatement} />)}
      </div>

      {totals.note_for_accountant && (
        <Banner tone="warn" action={<Link to={STELLA_SETUP_ROUTES.teamAccess}><DbButton variant="ghost">Give your accountant access</DbButton></Link>}>
          <b>For your accountant:</b> {totals.note_for_accountant}
        </Banner>
      )}

      <DbCard title="What came over">
        <div style={{ overflowX: "auto" }} data-tour="move-qbo-came-over">
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
            <thead><tr><th style={th}>What</th><th style={{ ...th, textAlign: "right" }}>Added</th><th style={{ ...th, textAlign: "right" }}>Matched</th><th style={{ ...th, textAlign: "right" }}>Left out</th><th style={th}>Where to see it</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} data-came-over={r.key}>
                  <td style={td}>{r.what}</td>
                  <td style={{ ...td, textAlign: "right" }}>{r.added}</td>
                  <td style={{ ...td, textAlign: "right" }}>{r.matched}</td>
                  <td style={{ ...td, textAlign: "right", color: Number(r.leftOut) > 0 ? "#B42318" : undefined }}>{r.leftOut}</td>
                  <td style={td}>
                    {r.links.map((l, i) => <span key={l.route}>{i > 0 ? " · " : ""}<Link to={l.route} style={{ color: STELLA_RASPBERRY, fontWeight: 600 }}>{l.label}</Link></span>)}
                    {r.key === "customers" && Number(r.leftOut) > 0 && leftOut.length > 0 && (
                      <> · <button type="button" style={linkBtn} onClick={() => setLeftOpen(!leftOpen)}>The {r.leftOut} left out</button></>
                    )}
                    {r.note && <span style={faint}>{r.note}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {leftOpen && leftOut.length > 0 && (
          <ul style={{ margin: "8px 0 0 16px", padding: 0, fontSize: 12, color: "#B42318" }}>
            {leftOut.map((x, i) => <li key={i}>{x.file ? `${x.file}, ` : ""}{x.row ? `row ${x.row}` : x.name || "a row"}: {x.reason}</li>)}
          </ul>
        )}
      </DbCard>

      {co.count > 0 && (
        <DbCard title={`${co.count} carried-over ${co.count === 1 ? "invoice" : "invoices"}, ${money(co.owed)} owed`}>
          <div data-tour="move-qbo-reminders">
            <div style={sub}>
              Your customers can pay these through IDA&apos;s pay link today. When one is paid, it clears what that customer owed; it is not counted as new income.{" "}
              <b>{co.reminders_off > 0 ? "Reminders are off for these." : "Reminders are on for these."}</b>
            </div>
            {co.reminders_off > 0 && (
              <div style={{ marginTop: 10 }}>
                <DbButton onClick={onStartReminders} disabled={busy != null} dataTour="move-qbo-start-reminders">
                  Start reminders for {co.reminders_off === co.count ? `these ${co.count}` : `the ${co.reminders_off} still off`}
                </DbButton>
              </div>
            )}
          </div>
        </DbCard>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", alignItems: "center" }} data-tour="move-qbo-undo">
        <span style={faint}>
          Undo the move removes what came over from QuickBooks that nothing else uses yet. Anything you have already used stays, and we list it.{" "}
          {totals.undo.available ? totals.undo.sentence : totals.undo.reason}
        </span>
        <DbButton variant="ghost" onClick={() => setConfirming(true)} disabled={!totals.undo.available || busy != null}>Undo the move</DbButton>
      </div>

      {confirming && (
        <DbModal title="Undo the move" onClose={() => setConfirming(false)}>
          <div style={sub}>
            This removes what came over from QuickBooks that nothing else uses yet: the opening balances, the carried-over invoices and bills nobody has paid in IDA, and the customers, vendors, products and accounts nothing uses. Anything you have already used stays, and we list it.
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
            <DbButton variant="ghost" onClick={() => setConfirming(false)} disabled={busy != null}>Cancel</DbButton>
            <DbButton variant="danger" onClick={() => { setConfirming(false); onUndo(); }} disabled={busy != null}>{busy === "undo" ? "Undoing…" : "Undo the move"}</DbButton>
          </div>
        </DbModal>
      )}
    </>
  );
}

const FIGURE_WORDS: Record<string, string> = {
  ida_receivables: "IDA receivables", carried_over_invoices: "Carried-over invoices", quickbooks_open_invoices: "QuickBooks open invoices",
  trial_balance: "Trial balance", ida_payables: "IDA payables", carried_over_bills: "Carried-over bills", quickbooks_unpaid_bills: "QuickBooks unpaid bills",
  ida_book_balance: "IDA balance", uncleared: "Not yet cleared", ida_less_uncleared: "IDA balance less not cleared", statement: "Your statement",
};

function CheckTile({ c, scope, onExplain, onStatement }: { c: Check; scope: MoveScope; onExplain: (check: string, note: string | null) => void; onStatement: (v: number) => void }) {
  const v = verdictWords(c.verdict);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const [stmt, setStmt] = useState("");
  const ok = ["matches", "explained", "accounted_for"].includes(c.verdict);
  const amount = typeof c.amount === "number" ? money(c.amount) : c.amount ?? "";
  return (
    <div data-check={c.key} data-verdict={c.verdict} style={{ border: `1px solid ${ok ? "#A6F4C5" : "#FDE68A"}`, background: ok ? "#F6FEF9" : "#FFFDF5", borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", gap: 4 }}>
      <small style={{ fontSize: 11, color: "#5A7A8A" }}>{c.title}</small>
      <b style={{ fontSize: 18, color: "#0B1C24" }}>{amount || (c.key === "bank" ? "Not typed yet" : "")}</b>
      <small style={{ fontSize: 11, color: "#5A7A8A", lineHeight: 1.45 }}>{c.detail}</small>
      <span><Pill tone={v.tone}>{v.label}</Pill></span>
      {c.verdict === "differs" && c.figures && (
        <ul style={{ margin: "4px 0 0 14px", padding: 0, fontSize: 11, color: "#334155" }}>
          {Object.entries(c.figures).filter(([, x]) => x !== null && x !== undefined).map(([k, x]) => <li key={k}>{FIGURE_WORDS[k] || k}: {money(x as number)}</li>)}
        </ul>
      )}
      {c.verdict === "differs" && (c.differences || []).length > 0 && (
        <ul style={{ margin: "4px 0 0 14px", padding: 0, fontSize: 11, color: "#334155" }}>
          {(c.differences || []).slice(0, 12).map((d, i) => (
            <li key={i}>{d.quickbooks_name || d.account}: QuickBooks {money(d.quickbooks)}, IDA {d.ida === null ? (d.reason || "not in your chart of accounts") : money(d.ida)}</li>
          ))}
        </ul>
      )}
      {c.verdict === "needs_statement" && scope === "full" && (
        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
          <DbInput inputMode="decimal" placeholder="Statement ending balance" value={stmt} onChange={(e) => setStmt(e.target.value)} aria-label="Statement ending balance" />
          <DbButton onClick={() => { const n = Number(stmt.replace(/[$,]/g, "")); if (Number.isFinite(n) && stmt.trim()) onStatement(n); }}>Save</DbButton>
        </div>
      )}
      {c.verdict === "explained" && c.note && (
        <div style={{ fontSize: 11, color: "#334155" }}>
          Your note: {c.note} <button type="button" style={{ ...linkBtn, fontSize: 11 }} onClick={() => onExplain(c.key, null)}>Clear</button>
        </div>
      )}
      {c.verdict === "differs" && c.key !== "lists" && (
        writing ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
            <DbInput placeholder="Why they differ (your accountant reads this)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Why they differ" />
            <div style={{ display: "flex", gap: 6 }}>
              <DbButton onClick={() => { if (note.trim()) { onExplain(c.key, note.trim()); setWriting(false); } }}>Save</DbButton>
              <DbButton variant="ghost" onClick={() => setWriting(false)}>Cancel</DbButton>
            </div>
          </div>
        ) : (
          <button type="button" style={{ ...linkBtn, fontSize: 11, textAlign: "left" }} onClick={() => setWriting(true)}><AlertTriangle size={11} style={{ verticalAlign: -1, marginRight: 3 }} />Mark the difference explained</button>
        )
      )}
    </div>
  );
}

function UndoneCard({ result, onClose }: { result: UndoResult; onClose: () => void }) {
  return (
    <DbCard title="The move is undone" actions={<button type="button" style={linkBtn} onClick={onClose}>Close</button>}>
      <div data-move-undone style={sub}>
        {result.removed.length > 0 && <div>Removed: {result.removed.map((r) => `${r.count} ${r.what}`).join(", ")}.</div>}
        {result.kept.length > 0 ? (
          <>
            <div style={{ marginTop: 6 }}>Kept, because something already uses it:</div>
            <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>
              {result.kept.map((k, i) => <li key={i}>{k.what} {k.name}: {k.reason}</li>)}
            </ul>
          </>
        ) : <div style={{ marginTop: 6 }}>Nothing had to be kept.</div>}
      </div>
    </DbCard>
  );
}

