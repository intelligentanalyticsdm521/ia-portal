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
//
// THE AUTOMATIC WAY (Brandon approved 19 Nov 2026, knowledge-base walks\MOCKUP_QBO_AUTO_MOVE_2026-11-19.html):
// step 1 gains "How do you want to bring it over?" (Connect QuickBooks / Upload files), the consent
// box, the reading screen, "What we read", and on step 4 "QuickBooks is still connected (read only)"
// with Disconnect. The check, Bring it all in and the totals are the screens above, fed by the read
// (source=quickbooks). The Connect card shows only when the server says it is available
// (GET <base>/qbo: IA's Intuit app has keys); until then this page is the files-only page, unchanged.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMsal } from "@azure/msal-react";
import { Upload, CheckCircle2, AlertTriangle, Copy, X, Link2 } from "lucide-react";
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
  dayBefore, qboWays, qboConsent, qboReadLines, qboReadLineLabel, qboReadLineCount, readAtTime, QBO_READING, whatWeReadRows,
  QBO_WHAT_WE_READ, qboReadAs, qboRowReadAt, qboTaxIdNote, QBO_TAX_ID_DROP, QBO_TEN99_NOTE, QBO_BANK_STILL_TYPED,
  qboBringInSentence, qboConnectedLine, qboProblem, tickedKinds, QBO_CONNECT_OFF, type QboStatus,
} from "./moveQboWords";

// ── what the server answers ──────────────────────────────────────────────────

export type PlanFile = {
  file_name: string; kind: string | null; read_as: string | null; how?: string | null; rows: number;
  what_will_happen: string | null; status: "ready" | "look" | "not_in_plan"; look: string | null;
  unplaced: string[]; left_out: { row?: number; name?: string | null; reason?: string }[]; first_rows?: string[][];
  summary?: Record<string, number> | null;
  /** Read from QuickBooks (the automatic way) rather than from a file. */
  source?: "quickbooks"; read_at?: string | null; qbo_failed?: boolean;
  /** How many records a QuickBooks row holds (a skipped category is not one). */
  records?: number;
};
export type Plan = {
  scope?: MoveScope; start_date: string; day_before: string; mid_year: boolean; files: PlanFile[];
  bank: { coa_account_id: string; name: string; book_balance: number | null } | null;
  missing: { kind: string; report: string }[]; ready: boolean; sentence: string;
  source?: "files" | "quickbooks"; quickbooks?: { company_name?: string | null; read_at?: string | null; left_out?: string[] } | null;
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
type Move = { move_id: string; start_date: string; statement_balance: number | null; uncleared: { item_date: string; who: string | null; amount: number }[]; result?: { source?: string; quickbooks?: { company_name?: string | null } | null } | null } | null;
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
  // The automatic way: the connection and its read; which way in the owner picked; the consent box;
  // the word Intuit's callback came back with; "Leave past invoices out".
  const [qbo, setQbo] = useState<QboStatus | null>(null);
  const [way, setWay] = useState<"connect" | "files">("connect");
  const [qboView, setQboView] = useState(false);
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [leavePast, setLeavePast] = useState(false);
  const [disconnected, setDisconnected] = useState(false);
  const [pickKind, setPickKind] = useState<string | null>(null);
  const qboOn = !!qbo?.available;
  const qboRead = qbo?.connected && qbo.read?.status === "done";
  const source: "files" | "quickbooks" = qboOn && way === "connect" && qboRead ? "quickbooks" : "files";

  const loadQbo = useCallback(async () => {
    try {
      const s = await api.get<QboStatus>("/qbo");
      setQbo(s);
      return s;
    } catch { setQbo({ available: false, connected: false }); return null; }
  }, [api]);

  // Back from Intuit: ?qbo_move=connected | error&code=... (never a token); the word, then a clean address.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const word = url.searchParams.get("qbo_move");
    if (!word) return;
    if (word === "error") setProblem(url.searchParams.get("code") || "connect_failed");
    else setQboView(true);
    url.searchParams.delete("qbo_move"); url.searchParams.delete("code");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);

  // While QuickBooks is being read, ask every 2 seconds (the read runs on the server; leaving is fine).
  useEffect(() => {
    if (qbo?.read?.status !== "reading") return;
    const t = window.setInterval(() => { void loadQbo(); }, 2000);
    return () => window.clearInterval(t);
  }, [qbo?.read?.status, loadQbo]);

  useEffect(() => {
    if (scope !== "full" || !ledger.ready) return;
    ledger.get<{ opening: unknown | null }>("/ledger/opening-balance").then((r) => setHasOpening(!!r?.opening)).catch(() => setHasOpening(false));
  }, [scope, ledger]);

  const loadTotals = useCallback(async () => {
    try { setTotals(await api.get<Totals>("/totals")); } catch (e) { setError(errorSentence(e)); }
  }, [api]);

  useEffect(() => {
    if (!api.ready || loaded) return;
    api.get<Move>("").then(async (m) => {
      setMove(m);
      if (m) { setStart(m.start_date); setStep(4); void loadTotals(); }
      const s = await loadQbo();
      if (!m && s?.connected && s.read && s.read.status !== "none") {
        // A read stands (or is running): show it, as of its own start date.
        if (s.read.start_date) setStart(s.read.start_date);
        setQboView(true);
      }
      setLoaded(true);
    }).catch((e) => { setError(errorSentence(e)); setLoaded(true); });
  }, [api, loaded, loadTotals, loadQbo]);

  const form = useCallback((list: File[], extra: Record<string, string> = {}) => {
    const fd = new FormData();
    for (const f of list) fd.append("files", f, f.name);
    fd.append("start_date", start);
    fd.append("choices", JSON.stringify(choices));
    for (const [k, v] of Object.entries(extra)) fd.append(k, v);
    return fd;
  }, [start, choices]);

  const runCheck = useCallback(async (list: File[], picks: Choices = choices, src: "files" | "quickbooks" = source) => {
    if (!list.length && src !== "quickbooks") { setPlan(null); setStep(1); return; }
    setBusy("check"); setError(null);
    try {
      const fd = new FormData();
      for (const f of list) fd.append("files", f, f.name);
      fd.append("start_date", start);
      fd.append("choices", JSON.stringify(picks));
      if (src === "quickbooks") {
        fd.append("source", "quickbooks");
        fd.append("leave_out", JSON.stringify(leavePast ? ["invoice_list"] : []));
      }
      setPlan(await api.upload<Plan>("/check", fd));
      setQboView(false);
      setStep(2);
    } catch (e) { setError(errorSentence(e)); } finally { setBusy(null); }
  }, [api, start, choices, source, leavePast]);

  // ── the automatic way ──
  async function goToIntuit() {
    setBusy("connect"); setError(null);
    try {
      const r = await api.post<{ url: string }>("/qbo/connect", { start_date: start });
      if (r?.url) window.location.assign(r.url);
    } catch (e) { setError(errorSentence(e)); setBusy(null); }
  }
  async function readAgain(kinds?: string[]) {
    setBusy("read"); setError(null); setProblem(null); setPlan(null);
    try {
      const s = await api.post<QboStatus>("/qbo/read", { start_date: start, ...(kinds ? { kinds } : {}) });
      setQbo(s); setQboView(true); setStep(1);
    } catch (e) {
      const code = (e as { body?: { code?: string } })?.body?.code;
      if (code === "qbo_needs_reconnect") setProblem(code); else setError(errorSentence(e));
    } finally { setBusy(null); }
  }
  async function differentCompany() {
    setBusy("disconnect"); setError(null);
    try { await api.post("/qbo/disconnect", { reason: "different_company" }); await loadQbo(); setQboView(false); setConsent(true); }
    catch (e) { setError(errorSentence(e)); } finally { setBusy(null); }
  }
  async function disconnectQbo() {
    setBusy("disconnect"); setError(null);
    try { await api.post("/qbo/disconnect", { reason: "owner" }); await loadQbo(); setDisconnected(true); }
    catch (e) { setError(errorSentence(e)); } finally { setBusy(null); }
  }
  function chooseFiles() { setWay("files"); setQboView(false); setProblem(null); }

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
      if (source === "quickbooks") { extra.source = "quickbooks"; extra.leave_out = JSON.stringify(leavePast ? ["invoice_list"] : []); }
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
      await loadQbo();
    } catch (e) { setError(errorSentence(e)); } finally { setBusy(null); }
  }

  async function act(fn: () => Promise<unknown>) {
    setError(null);
    try { await fn(); await loadTotals(); } catch (e) { setError(errorSentence(e)); }
  }

  if (!loaded) return <DbLoading />;

  const showQbo = step === 1 && qboOn && qboView && !!qbo?.connected && !!qbo.read && qbo.read.status !== "none";
  const prob = qboProblem(problem);

  return (
    <div data-tour="move-qbo" data-move-scope={scope}>
      <MoveSteps step={showQbo && qbo?.read?.status === "done" ? 2 : step} />
      {error && <Banner tone="bad">{error}</Banner>}
      {prob && step < 3 && (
        <QboProblemCard problem={prob} onConnect={() => { setProblem(null); setConsent(true); }} onFiles={chooseFiles} />
      )}
      {undone && <UndoneCard result={undone} onClose={() => setUndone(null)} />}

      {step === 1 && !showQbo && (
        <MoveStartView
          scope={scope} start={start} onStart={(d) => { setStart(d); setPlan(null); }}
          fileNames={files.map((f) => f.name)} onFiles={addFiles} onRemove={removeFile}
          busy={busy === "check"} onCheck={files.length ? () => runCheck(files, choices, "files") : undefined}
          ways={qboOn ? {
            way, connected: !!qbo?.connected, company: qbo?.company_name || null, busy: busy != null,
            onConnect: () => { setWay("connect"); setConsent(true); },
            onReadAgain: () => { setWay("connect"); void readAgain(); },
            onFiles: chooseFiles,
          } : undefined}
        />
      )}

      {showQbo && qbo && (
        <QboReadView
          scope={scope} status={qbo} start={start} busy={busy} leavePast={leavePast}
          onLeavePast={() => setLeavePast(!leavePast)}
          onReadAgain={(kinds) => readAgain(kinds)} onDifferent={differentCompany}
          onUploadInstead={(kind) => { setWay("connect"); setPickKind(kind); }}
          onCheck={() => { setWay("connect"); void runCheck(files, choices, "quickbooks"); }}
          onReconnect={() => setConsent(true)}
        />
      )}
      {pickKind && <HiddenPicker onFiles={(l) => { setPickKind(null); addFiles(l); }} onCancel={() => setPickKind(null)} />}

      {consent && (
        <QboConsentModal scope={scope} start={start} busy={busy === "connect"} onCancel={() => setConsent(false)} onGo={goToIntuit} />
      )}

      {(step === 2 || step === 3) && plan && (
        <MoveCheckView
          scope={scope} plan={plan} choices={choices} busy={busy}
          onChangeDate={() => setStep(1)} onChoose={choose} onRemove={removeFile} onFiles={addFiles}
          statement={statement} onStatement={setStatement} uncleared={uncleared} onUncleared={setUncleared}
          onBringIn={bringItIn} replacesOpening={hasOpening && plan.files.some((f) => f.kind === "trial_balance" && f.status !== "not_in_plan")}
          onReadOneAgain={(kind) => readAgain([kind])}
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
          qboLine={qboOn && move?.result?.source === "quickbooks" ? (
            qbo?.connected
              ? <QboConnectedLine company={qbo.company_name || move?.result?.quickbooks?.company_name || null} start={totals.start_date} busy={busy === "disconnect"} onDisconnect={disconnectQbo} />
              : disconnected ? <Banner tone="plain">{qboConnectedLine(null, totals.start_date).done}</Banner> : null
          ) : null}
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

export type MoveWays = {
  way: "connect" | "files"; connected: boolean; company: string | null; busy?: boolean;
  onConnect: () => void; onReadAgain: () => void; onFiles: () => void;
};

export function MoveStartView({ scope, start, onStart, fileNames, onFiles, onRemove, busy, onCheck, ways }: {
  scope: MoveScope; start: string; onStart: (d: string) => void; fileNames: string[];
  onFiles: (f: FileList | File[] | null) => void; onRemove: (name: string) => void; busy?: boolean; onCheck?: () => void;
  /** The automatic way (approved 19 Nov 2026): given only when Connect QuickBooks is available. */
  ways?: MoveWays;
}) {
  const steps = qboFileSteps(start, scope);
  const ticked = tickedKinds(fileNames);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(copyStepsText(start, scope)); setCopied(true); window.setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  }
  return (
    <>
      {ways ? <WaysCard scope={scope} ways={ways} /> : <WaysOff scope={scope} />}

      <DbCard title="When do your books start in IDA?">
        <div data-tour="move-qbo-start" style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-end" }}>
          <div style={{ width: 180 }}>
            <DbField label="Books start on">
              <DbInput type="date" value={start} onChange={(e) => onStart(e.target.value)} aria-label="Books start on" />
            </DbField>
          </div>
          <div style={{ ...sub, flex: "1 1 260px" }}>{startDateHelp(start, scope, !!ways && ways.way === "connect")}</div>
        </div>
      </DbCard>

      {(!ways || ways.way === "files") && <DbCard
        title="Get these files from QuickBooks Online"
        actions={<button type="button" style={linkBtn} onClick={copy} data-tour="move-qbo-copy"><Copy size={12} style={{ verticalAlign: -2, marginRight: 4 }} />{copied ? "Copied" : "Copy steps"}</button>}
      >
        <ol data-tour="move-qbo-files" data-checklist-grid style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 6 }}>
          {steps.map((f, i) => {
            const got = ticked.has(f.kind);
            return (
            <li key={f.kind} data-file-kind={f.kind} data-ticked={got ? "yes" : "no"} style={{ display: "flex", gap: 8, alignItems: "flex-start", border: "1px solid #F1F5F9", borderRadius: 8, padding: "6px 8px", minWidth: 0 }}>
              <span aria-label={got ? "Dropped" : `File ${i + 1}`} style={{ flexShrink: 0, width: 18, height: 18, borderRadius: 999, background: got ? "#15803D" : "#FDF1F7", color: got ? "#fff" : STELLA_RASPBERRY, fontSize: 10, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{got ? "✓" : i + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>{f.report} {f.note && <span style={{ ...faint, fontWeight: 400 }}>{f.note}</span>}</div>
                <div style={{ fontSize: 10, color: "#5A7A8A", marginTop: 1, lineHeight: 1.3 }}>{f.path} <span style={{ ...faint, whiteSpace: "nowrap" }}>{f.when}</span></div>
              </div>
            </li>
            );
          })}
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
      </DbCard>}
    </>
  );
}

// ── the automatic way: screens 1 to 4 of MOCKUP_QBO_AUTO_MOVE_2026-11-19 ─────

const qbBadge: React.CSSProperties = { display: "inline-grid", placeItems: "center", width: 30, height: 30, borderRadius: 8, background: "#E2E8F0", color: "#334155", fontWeight: 800, fontSize: 11, flex: "none" };

/** Connect QuickBooks is not on for this business: both ways still show up top, the first one plainly off. */
export function WaysOff({ scope }: { scope: MoveScope }) {
  const w = qboWays(scope);
  const tile: React.CSSProperties = { border: "1px solid #E2E8F0", borderRadius: 10, padding: "9px 12px", display: "flex", gap: 10, alignItems: "center", background: "#fff", minWidth: 0 };
  return (
    <DbCard title={w.title}>
      <div data-tour="move-qbo-ways" data-ways-off style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 8 }}>
        <div data-way="connect" aria-disabled="true" style={{ ...tile, opacity: 0.75 }}>
          <span style={qbBadge}>QB</span>
          <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 13 }}>{w.connect.title}</div><div style={faint}>{QBO_CONNECT_OFF}</div></div>
        </div>
        <div data-way="files" style={{ ...tile, border: `1.5px solid ${STELLA_RASPBERRY}` }}>
          <span style={{ ...qbBadge, background: "#F1F5F9" }}><Upload size={13} /></span>
          <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 13 }}>{w.files.title}</div><div style={faint}>{w.files.sub}</div></div>
        </div>
      </div>
    </DbCard>
  );
}

/** Screen 1: "How do you want to bring it over?" Connect QuickBooks (recommended) or Upload files. */
export function WaysCard({ scope, ways }: { scope: MoveScope; ways: MoveWays }) {
  const w = qboWays(scope);
  const card = (on: boolean): React.CSSProperties => ({
    border: `1.5px solid ${on ? STELLA_RASPBERRY : "#E2E8F0"}`, boxShadow: on ? "0 0 0 3px rgba(194,54,127,.12)" : undefined,
    borderRadius: 10, padding: 13, display: "flex", flexDirection: "column", gap: 7, background: "#fff", minWidth: 0,
  });
  const ul: React.CSSProperties = { margin: 0, paddingLeft: 17, fontSize: 12, color: "#334155", display: "flex", flexDirection: "column", gap: 2 };
  return (
    <DbCard title={w.title}>
      <div data-tour="move-qbo-ways" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 10 }}>
        <div data-way="connect" style={card(ways.way === "connect")}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 700, fontSize: 14, flexWrap: "wrap" }}>
            <span style={qbBadge}>QB</span>{w.connect.title} <Pill tone="brand">{w.connect.badge}</Pill>
          </div>
          <div style={sub}>{ways.connected ? w.connect.connected(ways.company) : w.connect.sub}</div>
          {!ways.connected && <ul style={ul}>{w.connect.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {ways.connected
              ? <DbButton onClick={ways.onReadAgain} disabled={ways.busy} dataTour="move-qbo-read-again">{w.connect.readAgain}</DbButton>
              : <DbButton onClick={ways.onConnect} disabled={ways.busy} dataTour="move-qbo-connect"><Link2 size={12} style={{ verticalAlign: -2, marginRight: 4 }} />{w.connect.button}</DbButton>}
          </div>
          <div style={faint}>{w.connect.desktop}</div>
        </div>
        <div data-way="files" style={card(ways.way === "files")}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 700, fontSize: 14 }}>
            <span style={{ ...qbBadge, background: "#F1F5F9" }}><Upload size={13} /></span>{w.files.title}
          </div>
          <div style={sub}>{w.files.sub}</div>
          <ul style={ul}>{w.files.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
          <div><DbButton variant="ghost" onClick={ways.onFiles} dataTour="move-qbo-upload-files">{w.files.button}</DbButton></div>
        </div>
      </div>
    </DbCard>
  );
}

/** Screen 2: what IDA reads and never does, before leaving for Intuit's own sign-in. */
export function QboConsentModal({ scope, start, busy, onCancel, onGo }: { scope: MoveScope; start: string; busy?: boolean; onCancel: () => void; onGo: () => void }) {
  const c = qboConsent(scope, start);
  const ul: React.CSSProperties = { margin: 0, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 2 };
  return (
    <DbModal title={c.title} onClose={onCancel} width={480}>
      <div data-tour="move-qbo-consent" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={sub}>{c.sub}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: 10, fontSize: 12, color: "#0B1C24" }}>
          <div><b style={{ display: "block", marginBottom: 3 }}>{c.readsTitle}</b><ul style={ul}>{c.reads.map((r) => <li key={r}>{r}</li>)}</ul></div>
          <div><b style={{ display: "block", marginBottom: 3 }}>{c.neverTitle}</b><ul style={ul}>{c.never.map((r) => <li key={r}>{r}</li>)}</ul></div>
        </div>
        <div style={faint}>{c.faint}</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <DbButton variant="ghost" onClick={onCancel}>{c.cancel}</DbButton>
          <DbButton onClick={onGo} disabled={busy} dataTour="move-qbo-continue">{busy ? "Opening QuickBooks…" : c.go}</DbButton>
        </div>
      </div>
    </DbModal>
  );
}

/** Screens 3 and 4: reading (a line per kind ticking to a count), then "What we read". */
export function QboReadView({ scope, status, start, busy, leavePast, onLeavePast, onReadAgain, onDifferent, onUploadInstead, onCheck, onReconnect }: {
  scope: MoveScope; status: QboStatus; start: string; busy: string | null; leavePast: boolean; onLeavePast: () => void;
  onReadAgain: (kinds?: string[]) => void; onDifferent: () => void; onUploadInstead: (kind: string) => void; onCheck: () => void; onReconnect: () => void;
}) {
  const read = status.read!;
  const asOf = read.as_of || dayBefore(read.start_date || start);
  if (read.status === "reading" || (read.status === "failed" && !read.summary)) {
    const lines = qboReadLines(status, scope);
    const done = lines.filter((l) => l.state === "done" || l.state === "failed").length;
    const p = read.progress;
    const throttled = !Array.isArray(p) && !!p?.throttled && read.status === "reading";
    const failed = read.status === "failed";
    return (
      <DbCard>
        <div data-tour="move-qbo-reading" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>{QBO_READING.title(status.company_name)}</div>
              <div style={sub}>{QBO_READING.sub(asOf)}</div>
            </div>
            {failed ? <Pill tone="warn">Look</Pill> : <Pill tone="brand">{QBO_READING.reading}</Pill>}
          </div>
          <div style={{ height: 6, borderRadius: 99, background: "#F1F5F9", overflow: "hidden" }}>
            <i style={{ display: "block", height: "100%", width: `${Math.round((done / lines.length) * 100)}%`, background: STELLA_RASPBERRY, transition: "width .3s" }} />
          </div>
          <div role="list">
            {lines.map((l, i) => (
              <div key={l.kind} role="listitem" data-read-line={l.kind} data-state={l.state}
                style={{ display: "grid", gridTemplateColumns: "22px 1fr auto", gap: 8, alignItems: "center", padding: "7px 0", borderTop: i ? "1px solid #F1F5F9" : 0, fontSize: 12.5 }}>
                <span>{l.state === "done" ? <CheckCircle2 size={16} color="#047857" /> : l.state === "failed" ? <AlertTriangle size={15} color="#B54708" /> : <span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 99, background: l.state === "reading" ? STELLA_PETAL : "#E2E8F0" }} />}</span>
                <span>{qboReadLineLabel(l.kind, asOf)}</span>
                <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{l.state === "done" ? qboReadLineCount(l.kind, l.count) : l.state === "reading" ? "reading" : l.state === "failed" ? (l.note || "") : ""}</span>
              </div>
            ))}
          </div>
          {throttled && <div style={faint}>{QBO_READING.throttled}</div>}
          {failed && (
            <Banner tone="warn" action={status.status === "needs_reconnect"
              ? <DbButton onClick={onReconnect}>Reconnect</DbButton>
              : <DbButton onClick={() => onReadAgain()} disabled={busy != null}>{QBO_WHAT_WE_READ.readAgain}</DbButton>}>
              {read.error || QBO_WHAT_WE_READ.readFailed}
            </Banner>
          )}
        </div>
      </DbCard>
    );
  }
  const rows = whatWeReadRows(status, scope);
  const anyFailed = rows.some((r) => r.failed);
  return (
    <>
      {/* A later read failed: say so above the last good read (which the check still uses). */}
      {read.status === "failed" && (
        <Banner tone="warn" action={status.status === "needs_reconnect"
          ? <DbButton onClick={onReconnect}>Reconnect</DbButton>
          : <DbButton onClick={() => onReadAgain()} disabled={busy != null}>{QBO_WHAT_WE_READ.readAgain}</DbButton>}>
          {read.error || QBO_WHAT_WE_READ.readFailed}
        </Banner>
      )}
      <Banner tone="ok" action={
        <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <DbButton variant="ghost" onClick={() => onReadAgain()} disabled={busy != null} dataTour="move-qbo-read-again">{busy === "read" ? "Reading…" : QBO_WHAT_WE_READ.readAgain}</DbButton>
          <button type="button" style={{ ...linkBtn, color: "#1D4ED8", textDecoration: "underline" }} onClick={onDifferent} disabled={busy != null}>{QBO_WHAT_WE_READ.different}</button>
        </span>
      }>
        <b>{QBO_WHAT_WE_READ.bannerLead(readAtTime(read.read_at))}</b> {QBO_WHAT_WE_READ.banner(status.company_name, asOf)}
      </Banner>
      <DbCard title={QBO_WHAT_WE_READ.title}>
        <div style={{ overflowX: "auto" }} data-tour="move-qbo-what-we-read">
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead><tr><th style={th}>{QBO_WHAT_WE_READ.columns[0]}</th><th style={{ ...th, textAlign: "right" }}>{QBO_WHAT_WE_READ.columns[1]}</th><th style={th}>{QBO_WHAT_WE_READ.columns[2]}</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.kind} data-read-kind={r.kind} data-failed={r.failed ? "1" : undefined}>
                  <td style={td}>{r.what}</td>
                  <td style={{ ...td, textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{r.kind === "invoice_list" && leavePast ? "" : r.howMany}</td>
                  <td style={td}>
                    {r.failed ? (
                      <span style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <span style={{ color: "#92400E" }}><Pill tone="warn">Look</Pill> {r.failed}</span>
                        <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <DbButton variant="ghost" onClick={() => onReadAgain([r.kind])} disabled={busy != null}>{QBO_WHAT_WE_READ.readOneAgain}</DbButton>
                          <DbButton variant="ghost" onClick={() => onUploadInstead(r.kind)}>{QBO_WHAT_WE_READ.uploadInstead}</DbButton>
                        </span>
                      </span>
                    ) : r.kind === "invoice_list" ? (
                      <>{leavePast ? QBO_WHAT_WE_READ.leftOut : r.from}{" "}<button type="button" style={{ ...linkBtn, color: "#1D4ED8", textDecoration: "underline" }} onClick={onLeavePast} data-tour="move-qbo-leave-past">{leavePast ? QBO_WHAT_WE_READ.bringBack : QBO_WHAT_WE_READ.leaveOut}</button></>
                    ) : r.from}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
          <DbButton onClick={onCheck} disabled={busy != null} dataTour="move-qbo-check-them">{busy === "check" ? "Checking…" : QBO_WHAT_WE_READ.check}</DbButton>
          <span style={faint}>{QBO_WHAT_WE_READ.checkNote}{anyFailed ? " A part that could not be read shows Look in the check until it is read again or its file is dropped." : ""}</span>
        </div>
      </DbCard>
    </>
  );
}

/** Screen 7: when something goes wrong, the plain words and a way on. */
function QboProblemCard({ problem, onConnect, onFiles }: { problem: NonNullable<ReturnType<typeof qboProblem>>; onConnect: () => void; onFiles: () => void }) {
  return (
    <div data-qbo-problem={problem.title} style={{ background: "#fff", border: "1px solid #E2E8F0", borderLeft: "3px solid #F59E0B", borderRadius: 8, padding: 11, fontSize: 12, display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
      <div style={{ fontSize: 10.5, textTransform: "uppercase", fontWeight: 800, letterSpacing: ".05em", color: "#64748B" }}>{problem.title}</div>
      <div>{problem.text}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {(problem.connect || problem.reconnect) && <DbButton onClick={onConnect}>{problem.reconnect ? "Reconnect" : "Connect QuickBooks"}</DbButton>}
        {problem.files && <DbButton variant="ghost" onClick={onFiles}>Upload files</DbButton>}
      </div>
    </div>
  );
}

/** Opens the file picker once (for "Upload this file instead" and "drop that file here"). */
function HiddenPicker({ onFiles, onCancel }: { onFiles: (f: FileList | null) => void; onCancel: () => void }) {
  const input = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const cancel = () => onCancel();
    el.addEventListener("cancel", cancel);
    el.click();
    return () => el.removeEventListener("cancel", cancel);
  }, [onCancel]);
  return <input ref={input} type="file" accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style={{ display: "none" }} onChange={(e) => onFiles(e.target.files)} />;
}

/** Step 4 (question 3): the read-only connection, and Disconnect. */
export function QboConnectedLine({ company, start, busy, onDisconnect }: { company: string | null; start: string; busy?: boolean; onDisconnect: () => void }) {
  const w = qboConnectedLine(company, start);
  return (
    <div data-tour="move-qbo-connection" style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", border: "1px solid #E2E8F0", borderRadius: 10, padding: "11px 13px", background: "#fff", marginBottom: 12 }}>
      <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={qbBadge}>QB</span>
        <span><b style={{ fontSize: 13 }}>{w.title}</b><br /><span style={sub}>{w.sub}</span></span>
      </span>
      <DbButton variant="ghost" onClick={onDisconnect} disabled={busy} dataTour="move-qbo-disconnect">{busy ? "Disconnecting…" : w.button}</DbButton>
    </div>
  );
}

// ── screen 3 of the mockup: check, then bring it in ─────────────────────────

const pillFor = (f: PlanFile) =>
  f.status === "ready" ? <Pill tone="good">Ready</Pill> : f.status === "not_in_plan" ? <Pill tone="neutral">Left out</Pill> : <Pill tone="warn">Look</Pill>;

export function MoveCheckView({
  scope, plan, choices, busy, onChangeDate, onChoose, onRemove, onFiles,
  statement, onStatement, uncleared, onUncleared, onBringIn, replacesOpening = false, onReadOneAgain,
}: {
  scope: MoveScope; plan: Plan; choices: Choices; busy: string | null; onChangeDate: () => void;
  onChoose: (name: string, patch: { kind?: string; column?: [string, string] }) => void; onRemove: (name: string) => void;
  onFiles: (f: FileList | File[] | null) => void;
  statement: string; onStatement: (v: string) => void; uncleared: UnclearedLine[]; onUncleared: (v: UnclearedLine[]) => void;
  onBringIn: () => void;
  /** Opening balances are already posted and a trial balance is in the drop (Gate D 10b row 10). */
  replacesOpening?: boolean;
  /** The automatic way: "Read this one again" on a part QuickBooks did not answer. */
  onReadOneAgain?: (kind: string) => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState(false);
  const [rowsOf, setRowsOf] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const isOpen = (f: PlanFile) => open[f.file_name] ?? f.status === "look";
  const readable = plan.files.some((f) => f.kind && f.status !== "not_in_plan");
  const fromQbo = plan.source === "quickbooks";
  const [picker, setPicker] = useState(false);
  return (
    <>
      <Banner tone="plain" action={<DbButton variant="ghost" onClick={onChangeDate} dataTour="move-qbo-change-date">Change date</DbButton>}>
        Books start on <b>{usDate(plan.start_date)}</b>. Nothing has come over yet: this is what will happen.
      </Banner>

      <DbCard>
        <div style={{ overflowX: "auto" }} data-tour="move-qbo-check">
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead><tr><th style={th}>{fromQbo ? "From QuickBooks" : "Your file"}</th><th style={th}>We read it as</th><th style={th}>What will happen</th><th style={th}></th></tr></thead>
            <tbody>
              {plan.files.map((f) => (
                <FileRow key={f.file_name} f={f} scope={scope} open={isOpen(f)} onToggle={() => setOpen({ ...open, [f.file_name]: !isOpen(f) })}
                  picking={picking === f.file_name} onPick={() => setPicking(picking === f.file_name ? null : f.file_name)}
                  pickedKind={choices[f.file_name]?.kind} columnChoice={(h) => choices[f.file_name]?.columns?.[h] || ""}
                  onChoose={(patch) => { setPicking(null); onChoose(f.file_name, patch); }}
                  showRows={rowsOf === f.file_name} onRows={() => setRowsOf(rowsOf === f.file_name ? null : f.file_name)}
                  onRemove={() => onRemove(f.file_name)} dayBeforeIso={plan.day_before}
                  onReadOneAgain={onReadOneAgain} onPickFile={() => setPicker(true)} />
              ))}
            </tbody>
          </table>
        </div>
        {/* The files path's notes; what QuickBooks sent is not a guessed file layout. */}
        {!fromQbo && <div style={{ ...faint, marginTop: 8 }}>Dropped a file by mistake, or we guessed it wrong? Click &quot;We read it as&quot; to change it.</div>}
        {!fromQbo && <div data-move-unconfirmed style={{ marginTop: 6, fontSize: 11, color: "#92400E", lineHeight: 1.5 }}>{UNCONFIRMED_WARNING}</div>}
        {plan.missing.length > 0 && (
          <div style={{ ...faint, marginTop: 4 }} data-move-missing>
            Not here yet: {plan.missing.map((m) => m.report).join(", ")}. Drop them below, or bring the rest in without them.
          </div>
        )}
        {!fromQbo && <DropZone onFiles={onFiles} busy={busy === "check"} compact />}
        {picker && <HiddenPicker onFiles={(l) => { setPicker(false); onFiles(l); }} onCancel={() => setPicker(false)} />}
      </DbCard>

      {scope === "full" && plan.bank && plan.bank.book_balance !== null && (
        <BankCard bank={plan.bank as { name: string; book_balance: number }} dayBeforeIso={plan.day_before}
          statement={statement} onStatement={onStatement} uncleared={uncleared} onUncleared={onUncleared}
          note={fromQbo ? QBO_BANK_STILL_TYPED : undefined} />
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
            {fromQbo ? qboBringInSentence({ start_date: plan.start_date, files: plan.files.map((f) => ({ kind: f.kind, status: f.status, summary: f.summary || null })), quickbooks: plan.quickbooks }) : (<>
            Everything below comes over together, with your books starting on <b>{usDate(plan.start_date)}</b>:
            <ul style={{ margin: "8px 0 0 16px", padding: 0 }}>
              {plan.files.filter((f) => f.kind && f.status !== "not_in_plan" && f.what_will_happen).map((f) => (
                <li key={f.file_name}><b>{f.read_as}</b>: {f.what_will_happen}</li>
              ))}
            </ul>
            <div style={{ marginTop: 8 }}>{plan.sentence} Undo the move takes back what nothing uses yet, until that month is closed.</div>
            </>)}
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

function FileRow({ f, scope, open, onToggle, picking, onPick, pickedKind, columnChoice, onChoose, showRows, onRows, onRemove, dayBeforeIso = "", onReadOneAgain, onPickFile }: {
  f: PlanFile; scope: MoveScope; open: boolean; onToggle: () => void; picking: boolean; onPick: () => void; pickedKind?: string;
  columnChoice: (header: string) => string; onChoose: (patch: { kind?: string; column?: [string, string] }) => void;
  showRows: boolean; onRows: () => void; onRemove: () => void;
  dayBeforeIso?: string; onReadOneAgain?: (kind: string) => void; onPickFile?: () => void;
}) {
  const qb = f.source === "quickbooks";
  const readAs = qb ? qboReadAs(f.kind, f.records ?? f.rows, dayBeforeIso) : f.read_as ? `${f.read_as}, ${f.rows.toLocaleString()} ${f.rows === 1 ? "row" : "rows"}` : "We could not tell";
  const leftOut = (f.left_out || []).filter((x) => x.reason);
  const readAt = qb ? qboRowReadAt(f.file_name, f.read_at) : "";
  const tinNote = qb && f.kind === "vendors" && Number(f.summary?.tin_last4 || 0) > 0 ? qboTaxIdNote(Number(f.summary?.tin_last4), Number(f.summary?.ten99 || 0)) : null;
  // The values of a column QuickBooks sent that we could not place ("Residential, Commercial").
  const sample = (h: string) => {
    const head = f.first_rows?.[0] || [];
    const i = head.indexOf(h);
    if (i < 0) return "";
    const vals = [...new Set((f.first_rows || []).slice(1).map((r) => String(r[i] || "").trim()).filter(Boolean))].slice(0, 3);
    return vals.length ? ` (${vals.join(", ")})` : "";
  };
  return (
    <>
      <tr data-file={f.file_name} data-status={f.status} style={{ background: open && f.status === "look" ? "#FFFDF5" : undefined }}>
        <td style={td}>
          <button type="button" onClick={onToggle} style={{ ...linkBtn, color: "#0B1C24", fontWeight: qb ? 600 : 500, textAlign: "left" }}>{f.file_name}</button>
          {readAt && <small style={{ display: "block", fontSize: 10.5, color: "#94A3B8" }}>{readAt}</small>}
        </td>
        <td style={td}>
          {qb ? <span>{readAs}</span> : picking ? (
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
        <td style={td}>
          {f.what_will_happen || f.look || ""}
          {tinNote && (
            <div data-qbo-tax-id style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "8px 10px", marginTop: 6, fontSize: 11.5, color: "#78350F" }}>
              <b>Tax IDs:</b> {tinNote} {onPickFile && <button type="button" style={{ ...linkBtn, fontSize: 11.5, color: "#1D4ED8", textDecoration: "underline" }} onClick={onPickFile}>{QBO_TAX_ID_DROP}</button>}
            </div>
          )}
          {qb && f.kind === "ten99" && !f.qbo_failed && (
            <div data-qbo-ten99 style={{ ...faint, marginTop: 4 }}>
              {QBO_TEN99_NOTE.before}{onPickFile ? <button type="button" style={{ ...linkBtn, fontSize: 11, color: "#1D4ED8", textDecoration: "underline" }} onClick={onPickFile}>{QBO_TEN99_NOTE.link}</button> : QBO_TEN99_NOTE.link}{QBO_TEN99_NOTE.after}
            </div>
          )}
        </td>
        <td style={{ ...td, whiteSpace: "nowrap" }}>{pillFor(f)}</td>
      </tr>
      {open && f.status !== "not_in_plan" && (
        <tr data-file-detail={f.file_name}>
          <td colSpan={4} style={{ ...td, background: "#FFFDF5" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {f.look && f.unplaced.length === 0 && <div style={{ fontSize: 12, color: "#92400E" }}>{f.look}</div>}
              {f.unplaced.length > 0 && (
                <>
                  {qb ? (
                    <div style={{ fontSize: 12 }}>
                      {f.unplaced.map((h) => <span key={h}><b>QuickBooks&apos; &quot;{h}&quot;</b>{sample(h)} goes to the choice below. </span>)}
                    </div>
                  ) : (
                  <div style={{ fontSize: 12 }}>
                    <b>{f.unplaced.length === 1 ? "One column we could not place:" : `${f.unplaced.length} columns we could not place:`}</b>{" "}
                    {f.unplaced.map((h) => `"${h}"`).join(", ")}. <span style={faint}>Not used columns are never lost; they stay in your file.</span>
                  </div>
                  )}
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
                  {leftOut.slice(0, 50).map((x) => `${qb && x.name ? x.name : x.row ? `Row ${x.row}` : x.name || "A row"}: ${x.reason}.`.replace(/\.\.$/, ".")).join(" · ")}
                </div>
              )}
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                {(f.first_rows?.length || 0) > 0 && <button type="button" style={linkBtn} onClick={onRows}>{showRows ? "Hide the rows" : qb ? "See the first 20 as we read them" : "See the first 20 rows as we read them"}</button>}
                {qb && f.qbo_failed && f.kind && onReadOneAgain && <button type="button" style={linkBtn} onClick={() => onReadOneAgain(f.kind as string)}>{QBO_WHAT_WE_READ.readOneAgain}</button>}
                {qb && f.qbo_failed && onPickFile && <button type="button" style={linkBtn} onClick={onPickFile}>{QBO_WHAT_WE_READ.uploadInstead}</button>}
                {!qb && <button type="button" style={linkBtn} onClick={onRemove}>Remove this file</button>}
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

function BankCard({ bank, dayBeforeIso, statement, onStatement, uncleared, onUncleared, note }: {
  bank: { name: string; book_balance: number }; dayBeforeIso: string; statement: string; onStatement: (v: string) => void;
  uncleared: UnclearedLine[]; onUncleared: (v: UnclearedLine[]) => void;
  /** The automatic way: why the uncleared lines are still typed. */
  note?: string;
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
                  <td style={td}><DbInput value={u.who} placeholder="Check number and payee name" onChange={(e) => set(i, { who: e.target.value })} aria-label="Who" /></td>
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
        {note && <div style={{ ...faint, marginTop: 6 }} data-qbo-bank-note>{note}</div>}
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

export function MoveTotalsView({ scope, totals, busy, onExplain, onStatement, onStartReminders, onUndo, qboLine = null }: {
  scope: MoveScope; totals: Totals; busy: string | null;
  onExplain: (check: string, note: string | null) => void; onStatement: (v: number) => void;
  onStartReminders: () => void; onUndo: () => void;
  /** The automatic way (question 3): "QuickBooks is still connected (read only)" under the checks. */
  qboLine?: React.ReactNode;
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

      {qboLine}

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

