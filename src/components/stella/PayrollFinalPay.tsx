// components/stella/PayrollFinalPay.tsx - "Last day worked" on a worker's record window, and the final pay prompt.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 7 screen 2 (approved by Brandon 7 Dec 2026, D14):
// Invoicing & Administration > Team > Workers > the person > Last day worked. When the owner sets a last day and
// the business has STELLA Payroll, IDA asks how to pay the final pay and says the Iowa deadline (the next regular
// payday): the rows, the total, the paid-time-off policy question and hours, the two choices (on the next payroll,
// or now as an extra check), the crew app line, Later / Set final pay.
// A business without STELLA Payroll sees nothing new on the Workers window (the server answers on: false).
// The words are the server's (GET /ledger/payroll/stella/people/:id/final-pay?last_day=).
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";
import { usePayrollApi } from "../../hooks/usePayrollApi";
import { useStellaPayroll } from "../../hooks/useStellaPayroll";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PLAN_WORDS as PW, safeAppRoute, type FinalPayData } from "../../lib/stellaPayrollPlans";

const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const filled = "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50";
const ACCENT = PRODUCT_COLORS.stella;
const fill = { background: ACCENT, borderColor: ACCENT };

/**
 * Codex payroll r4 (9 Dec 2026, final-pay BROKEN): a NEW last day plus the worker form's Save went back to the list with
 * no final-pay step, though the form promised one. The inline step registers here while its last day is unsaved; the
 * worker form's Save calls it after saving the worker: the last day is saved and the final-pay step stays open, in view,
 * for the owner to pick how it is paid. Resolves true when it took over (the form then stays open).
 */
const pendingLastDay = new Map<string, () => Promise<boolean>>();
export async function commitPendingLastDay(workerId: string): Promise<boolean> {
  const fn = pendingLastDay.get(String(workerId));
  return fn ? fn() : false;
}

/** Top of the Workers record window, next to the name (payroll r9, Codex r8 final-pay layout 3): End employment. It shows only the Last day worked
 *  pane (the last-day box first, then the final pay panel) so nobody scrolls a long profile; the same button, now Back to profile, returns.
 *  Draws nothing without STELLA Payroll. */
export function WorkerEndEmployment({ ending, onToggle }: { ending: boolean; onToggle: () => void }) {
  const overview = useStellaPayroll(useEffectiveTenantId());
  if (!overview?.addon) return null;
  return (
    <button type="button" className={outline} onClick={onToggle} aria-pressed={ending} data-tour="worker-end-employment" data-end-employment>
      {ending ? "Back to profile" : "End employment"}
    </button>
  );
}

/** The Workers record window's section. Draws nothing until the server says STELLA Payroll is on for this business. */
export function WorkerLastDay({ workerId, focusOnOpen }: { workerId: string; focusOnOpen?: boolean }) {
  const { get, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const navigate = useNavigate();
  // STELLA Payroll added? The menu's own cached answer; the person's saved last day comes from the final-pay read.
  const overview = useStellaPayroll(useEffectiveTenantId());
  const path = `/ledger/payroll/stella/people/${encodeURIComponent(workerId)}/final-pay`;
  const [info, setInfo] = useState<FinalPayData | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  // End employment opens this pane with the last-day box first, ready to type in.
  useEffect(() => { if (focusOnOpen) sectionRef.current?.querySelector<HTMLInputElement>("input[type=date]")?.focus({ preventScroll: true }); }, [focusOnOpen, info]);
  /** The last day as the window opened: Cancel puts it back in one press. */
  const [originalDay, setOriginalDay] = useState<string | null>(null);
  const [day, setDay] = useState("");
  const [prompt, setPrompt] = useState<FinalPayData | null>(null);
  const [choice, setChoice] = useState<"next_payroll" | "extra_check" | "">("");
  const [policy, setPolicy] = useState<boolean | null>(null);
  const [hours, setHours] = useState("");
  // Tracked time off (D13): the hours come from the balance; a typed number is an override and needs a reason.
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await get<FinalPayData>(path);
      setInfo(d);
      const was = d?.saved?.last_day_worked ? String(d.saved.last_day_worked).slice(0, 10) : "";
      setDay(was);
      setOriginalDay((o) => (o === null ? was : o));
    } catch { setInfo(null); }
  }, [get, path]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  // The worked-out lines follow the paid-time-off answer and hours as they are typed (the rows and the total only).
  const promptOpen = !!prompt;
  const tracked = !!prompt?.pto?.tracked;
  useEffect(() => {
    if (!promptOpen || !day || (policy == null && !tracked)) return undefined;
    const t = window.setTimeout(() => {
      const q = new URLSearchParams({ last_day: day });
      if (!tracked && policy != null) q.set("policy_pays", String(policy));
      if ((tracked || policy) && hours.trim() !== "" && !Number.isNaN(Number(hours))) q.set("pto_hours", hours.trim());
      if (tracked) q.set("pto_reason", reason);
      get<FinalPayData>(`${path}?${q.toString()}`).then((d) => { if (d?.on) setPrompt((p) => (p ? { ...p, rows: d.rows, total: d.total, zero_words: d.zero_words ?? null } : p)); }).catch(() => {});
    }, 400);
    return () => window.clearTimeout(t);
  }, [promptOpen, day, policy, hours, reason, tracked, get, path]);

  // An unsaved last day with its step open: the worker form's Save saves the day and keeps the step open.
  const savedDay = info?.saved?.last_day_worked ? String(info.saved.last_day_worked).slice(0, 10) : "";
  const unsaved = !!prompt && !!day && day !== savedDay;
  useEffect(() => {
    if (!unsaved) { pendingLastDay.delete(String(workerId)); return undefined; }
    pendingLastDay.set(String(workerId), async () => {
      try {
        const r = await send<FinalPayData>("PUT", path, { last_day_worked: day, choice: "later" });
        setInfo((i) => ({ ...(i || { on: true }), ...(r.data || {}), on: true }));
        setNote({ ok: true, text: "Last day saved. Pick how to pay the final pay below, then Set final pay." });
        window.setTimeout(() => document.querySelector('[data-final-pay-inline]')?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
        return true;
      } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); return true; }
    });
    return () => { pendingLastDay.delete(String(workerId)); };
  }, [unsaved, day, workerId, path, send]);

  const on = !!overview?.addon || !!info?.on;
  if (!on) return null;

  const ask = async (lastDay: string) => {
    setDay(lastDay); setNote(null);
    if (!lastDay) return;
    setBusy(true);
    try {
      const d = await get<FinalPayData>(`${path}?last_day=${encodeURIComponent(lastDay)}`);
      if (!d?.on) return;
      setPrompt(d);
      setChoice((d.saved?.choice === "next_payroll" || d.saved?.choice === "extra_check") ? d.saved.choice : (d.default_choice || ""));
      setPolicy(d.pto?.policy_pays ?? null);
      // Tracked: the box holds only a typed override (empty = IDA's number from the balance).
      setHours(d.pto?.tracked ? (d.pto.overridden ? String(d.pto.hours ?? "") : "") : d.pto?.hours == null ? "" : String(d.pto.hours));
      setReason(d.pto?.override_reason || "");
    } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const put = async (pick: "next_payroll" | "extra_check" | "later") => {
    setBusy(true); setNote(null);
    try {
      const body: Record<string, unknown> = { last_day_worked: day, choice: pick };
      if (prompt?.pto?.tracked) {
        if (hours.trim() !== "" && !Number.isNaN(Number(hours))) { body.pto_hours = Number(hours); body.pto_reason = reason; }
      } else {
        if (policy != null) body.policy_pays = policy;
        if (policy && hours.trim() !== "" && !Number.isNaN(Number(hours))) body.pto_hours = Number(hours);
      }
      const r = await send<FinalPayData>("PUT", path, body);
      setPrompt(null);
      setInfo((i) => ({ ...(i || { on: true }), ...(r.data || {}), on: true }));
      setNote({ ok: true, text: r.message || "Saved." });
      const to = pick === "extra_check" ? safeAppRoute(r.data?.extra_check_route) : null;
      if (to) navigate(to);
    } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  /** Cancel: the last day goes back to what it was when the window opened (one press, no Clear + Save), and the panel closes. */
  const cancel = async () => {
    const was = originalDay || "";
    const nowSaved = info?.saved?.last_day_worked ? String(info.saved.last_day_worked).slice(0, 10) : "";
    setNote(null);
    if (nowSaved !== was) {
      setBusy(true);
      try {
        const r = await send<FinalPayData>("PUT", path, { last_day_worked: was || null });
        setInfo((i) => ({ ...(i || { on: true }), ...(was ? (r.data || {}) : { saved: null }), on: true }));
        setNote({ ok: true, text: was ? "Back to the last day it was." : "Last day removed: it is back to how it was." });
      } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); setBusy(false); return; }
      setBusy(false);
    }
    setDay(was); setPrompt(null);
  };
  const clear = async () => {
    setBusy(true); setNote(null);
    try { const r = await send<FinalPayData>("PUT", path, { last_day_worked: null }); setDay(""); setPrompt(null); setInfo((i) => ({ ...(i || { on: true }), saved: null })); setNote({ ok: true, text: r.message || "Last day cleared." }); }
    catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  const p = prompt;
  return (
    <section ref={sectionRef} className="mt-6 space-y-3 pt-4 border-t border-gray-200" data-tour="worker-last-day">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-oliver-teal">{PW.lastDay}</h3>
        <p className="text-xs text-slate-500 mt-1">When someone leaves, set their last day. IDA asks how to pay their final pay.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" value={day} disabled={busy} aria-label={PW.lastDay} onChange={(e) => { const v = e.target.value; setDay(v); /* a year still being typed (0002, 0020) is not a last day yet */ if (/^(19|20)\d\d-\d\d-\d\d$/.test(v)) void ask(v); else if (!v) { setPrompt(null); } }}
          className="rounded-lg ring-1 ring-gray-300 px-3 py-2 text-sm" data-tour="worker-last-day-date" />
        {day && <button type="button" className={outline} disabled={busy} onClick={() => void ask(day)} data-tour="worker-final-pay-open">{PW.finalPay}</button>}
        {info?.saved && <button type="button" className={outline} disabled={busy} onClick={clear} data-tour="worker-last-day-clear">Clear</button>}
      </div>
      {info?.saved?.choice_words && <p className="text-xs text-slate-700" data-final-pay-saved>{info.saved.choice_words}</p>}
      {note && <p className={`text-xs ${note.ok ? "text-emerald-700" : "text-red-700"}`} role="status">{note.text}</p>}
      {p && (
        <div className="space-y-3 rounded-lg border-2 p-4" style={{ borderColor: ACCENT }} data-final-pay-inline>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: ACCENT }}>STELLA PAYROLL</div>
            <div className="text-sm font-semibold text-gray-900">{p.title || PW.finalPay}</div>
            {p.sub && <div className="text-xs text-gray-600">{p.sub}</div>}
          </div>
          <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-800" data-final-pay-starts>{PW.finalPayStarts}</p>
          <div className="space-y-3" data-tour="worker-final-pay-window">
            {p.pay_date_words && <p className="rounded-md bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-900" data-final-pay-date>{p.pay_date_words}</p>}
            {p.deadline_words && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800" data-final-pay-deadline>{p.deadline_words}</p>}
            <dl className="divide-y divide-gray-100 rounded-md border border-gray-200">
              {(p.rows || []).map((x) => <div key={x.k} className="flex flex-wrap justify-between gap-3 px-3 py-2 text-sm"><dt className="text-gray-600">{x.k}</dt><dd className="tabular-nums text-gray-900">{x.v}</dd></div>)}
              {p.total && <div className="flex flex-wrap justify-between gap-3 px-3 py-2 text-sm font-semibold"><dt className="text-gray-700">{p.total.k}</dt><dd className="tabular-nums text-gray-900">{p.total.v}</dd></div>}
            </dl>
            {p.zero_words && <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-700" data-final-pay-zero>{p.zero_words}</p>}
            {p.pto?.tracked && (
              <div className="space-y-2 rounded-md border border-gray-200 p-3" data-tour="worker-final-pay-pto" data-final-pay-tracked>
                <p className="text-xs text-gray-600">{p.pto.hint}</p>
                <div className="flex flex-wrap gap-3">
                  <label className="flex flex-col gap-1 text-xs text-gray-700">
                    <span className="font-semibold">{p.pto.hours_label}</span>
                    <input inputMode="decimal" value={hours} placeholder={String(p.pto.balance_hours ?? "")} onChange={(e) => setHours(e.target.value)} className="w-32 rounded-lg ring-1 ring-gray-300 px-3 py-2 text-sm" data-tour="worker-final-pay-pto-hours" />
                  </label>
                  {hours.trim() !== "" && (
                    <label className="flex min-w-0 flex-1 basis-48 flex-col gap-1 text-xs text-gray-700">
                      <span className="font-semibold">{p.pto.reason_label}</span>
                      <input value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-lg ring-1 ring-gray-300 px-3 py-2 text-sm" data-tour="worker-final-pay-pto-reason" />
                    </label>
                  )}
                </div>
              </div>
            )}
            {p.pto && !p.pto.tracked && (
              <div className="space-y-2 rounded-md border border-gray-200 p-3" data-tour="worker-final-pay-pto">
                {p.pto.policy_pays == null && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-800">
                    <span className="flex-1 basis-48">{p.pto.ask_policy_words}</span>
                    <button type="button" className={policy === true ? filled : outline} style={policy === true ? fill : undefined} aria-pressed={policy === true} onClick={() => setPolicy(true)}>Yes</button>
                    <button type="button" className={policy === false ? filled : outline} style={policy === false ? fill : undefined} aria-pressed={policy === false} onClick={() => setPolicy(false)}>No</button>
                  </div>
                )}
                {policy && (
                  <label className="flex flex-col gap-1 text-xs text-gray-700">
                    <span className="font-semibold">{p.pto.hours_label}</span>
                    <input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} className="w-32 rounded-lg ring-1 ring-gray-300 px-3 py-2 text-sm" data-tour="worker-final-pay-pto-hours" />
                    <span className="text-gray-500">{p.pto.hint}</span>
                  </label>
                )}
              </div>
            )}
            <div role="radiogroup" aria-label="How to pay the final pay" className="space-y-2" data-tour="worker-final-pay-choices">
              {(p.choices || []).map((c) => (
                <label key={c.key} className={`flex items-start gap-2 rounded-md border border-gray-200 p-3 ${c.disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`} style={choice === c.key ? { borderColor: ACCENT } : undefined} data-final-pay-choice={c.key} data-final-pay-choice-disabled={c.disabled ? "1" : undefined}>
                  <input type="radio" name="final-pay-choice" className="mt-1" checked={choice === c.key} disabled={!!c.disabled} onChange={() => setChoice(c.key)} />
                  <span><b className="block text-sm text-gray-900">{c.title}</b><span className="block text-xs text-gray-600">{c.words}</span></span>
                </label>
              ))}
            </div>
            {p.crew_words && <p className="text-xs text-gray-500">{p.crew_words}</p>}
            {note && !note.ok && <p className="text-xs text-red-700" role="alert">{note.text}</p>}
          </div>
          <div className="text-xs text-slate-700" data-final-pay-stage>Nothing is paid yet. You'll review the check before it's sent.</div>
          <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3" data-final-pay-actions>
                <button type="button" className={outline} disabled={busy} onClick={() => void cancel()} data-tour="worker-final-pay-later" data-final-pay-cancel>{p.later_label || "Cancel"}</button>
                <button type="button" className={filled} style={fill} disabled={busy || !choice} onClick={() => choice && put(choice)} data-tour="worker-final-pay-set">{p.set_label || "Prepare final pay for review"}</button>
                {/* Codex final-pay (8 Dec 2026): Set final pay was grey with no reason. */}
                {!choice && <span className="self-center text-xs text-slate-500" data-final-pay-left>Pick how to pay it, then Prepare final pay for review. Cancel puts the last day back as it was.</span>}
              </div>
        </div>
      )}
    </section>
  );
}

export default WorkerLastDay;
