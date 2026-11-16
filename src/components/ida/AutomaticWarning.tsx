/**
 * AutomaticWarning: whenever someone switches any IDA action from Ask me first to automatic, this asks
 * first (Brandon, 16 Nov 2026): "IDA AI can make mistakes. We always recommend reviewing before anything
 * is posted or sent." with Keep reviewing / Turn on anyway. Both answers go to the Audit Log (platform-api
 * POST /audit/log); Turn on anyway goes ahead only once its record is written. Words and the rules for
 * "goes automatic" in lib/automaticWarning.ts.
 *
 *   <AutomaticWarningProvider>   mounted once around the app (components/AppShell.tsx)
 *   const confirmAutomatic = useConfirmAutomatic();
 *   if (!(await confirmAutomatic({ what: "ARION - Social", kind: "job", id: "arion_social" }))) return;
 *
 * Outside the provider (a screen rendered on its own) the hook still asks, with the browser's own confirm
 * box and the same words, and still writes the record.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useAccessToken } from "../../auth/useAccessToken";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { AUTOMATIC_WARNING, AUTOMATIC_WORDS as W, auditBody, type AutomaticChange } from "../../lib/automaticWarning";

type Confirm = (change: AutomaticChange) => Promise<boolean>;

const Ctx = createContext<Confirm | null>(null);

/** Writes one Audit Log row with the person's own token. Throws when it was not written. */
function useAuditWriter() {
  const { activeAccount, getToken } = useAccessToken();
  const tenantId = useEffectiveTenantId();
  const { pathname } = useLocation();
  return useCallback(async (change: AutomaticChange, answer: "anyway" | "keep") => {
    if (!activeAccount || !tenantId) throw new Error("not signed in");
    const r = await getToken();
    const base = String(import.meta.env.VITE_PLATFORM_API_BASE_URL || "").replace(/\/+$/, "");
    const res = await fetch(`${base}/audit/log`, {
      method: "POST",
      headers: { Authorization: `Bearer ${r.accessToken}`, "Content-Type": "application/json", "x-tenant-key": tenantId },
      body: JSON.stringify(auditBody(change, answer, pathname)),
    });
    if (!res.ok) throw new Error(`audit ${res.status}`);
  }, [activeAccount, getToken, tenantId, pathname]);
}

interface Open { change: AutomaticChange; resolve: (yes: boolean) => void }

export function AutomaticWarningProvider({ children }: { children: ReactNode }) {
  const write = useAuditWriter();
  const [open, setOpen] = useState(null as Open | null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null as string | null);
  const openRef = useRef<Open | null>(null);
  const confirm = useCallback<Confirm>((change) => new Promise<boolean>((resolve) => {
    openRef.current?.resolve(false);
    const o = { change, resolve };
    openRef.current = o;
    setProblem(null);
    setOpen(o);
  }), []);
  const finish = (yes: boolean) => {
    const o = openRef.current;
    openRef.current = null;
    setOpen(null);
    setBusy(false);
    o?.resolve(yes);
  };
  const keep = () => {
    const o = openRef.current;
    if (o) void write(o.change, "keep").catch((e) => console.warn("[automatic warning] keep reviewing not recorded", e));
    finish(false);
  };
  const anyway = async () => {
    const o = openRef.current;
    if (!o) return;
    setBusy(true);
    setProblem(null);
    try {
      await write(o.change, "anyway");
      finish(true);
    } catch {
      setBusy(false);
      setProblem(W.notRecorded);
    }
  };
  return (
    <Ctx.Provider value={confirm}>
      {children}
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" data-automatic-warning-backdrop>
          <div role="dialog" aria-modal="true" aria-labelledby="automatic-warning-title"
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" data-automatic-warning>
            <h2 id="automatic-warning-title" className="text-base font-semibold text-slate-900">{W.title}</h2>
            <p className="mt-2 text-sm text-slate-800" data-automatic-warning-words>{AUTOMATIC_WARNING}</p>
            <p className="mt-2 text-sm text-slate-600">{W.what(open.change.what)}</p>
            {problem && <p className="mt-2 text-sm text-red-700" role="alert">{problem}</p>}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button type="button" autoFocus onClick={keep} disabled={busy}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white" data-automatic-keep>{W.keep}</button>
              <button type="button" onClick={() => void anyway()} disabled={busy}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700" data-automatic-anyway>{W.anyway}</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

/** Ask before a piece of work goes automatic. true = Turn on anyway (and it was recorded). */
export function useConfirmAutomatic(): Confirm {
  const ctx = useContext(Ctx);
  const write = useAuditWriter();
  return useMemo<Confirm>(() => ctx ?? (async (change) => {
    const yes = typeof window !== "undefined" && window.confirm(`${AUTOMATIC_WARNING}\n\n${W.what(change.what)}\n\nOK = ${W.anyway}, Cancel = ${W.keep}`);
    if (!yes) { void write(change, "keep").catch(() => {}); return false; }
    try { await write(change, "anyway"); return true; } catch { window.alert(W.notRecorded); return false; }
  }), [ctx, write]);
}
