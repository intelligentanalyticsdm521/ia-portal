// components/stella/StellaPayrollPlans.tsx - the STELLA Payroll plans window (Compare plans).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 1 (approved by Brandon 7 Dec 2026), row for row:
//   screen 2  Compare the three plans: SPARK's three-package cards (components/spark/SparkLeadsCards), none picked
//             until tapped; on a phone one plan at a time with Essentials | Growth | Authority buttons; the price line
//             under them; "How deposits and the penalty promise work"
//   screen 3  How deposits and the penalty promise work: two panes, "When your team is paid" | "Penalty promise"
//   screen 4  Confirm the plan: "Add STELLA Payroll Growth", four lines, two notes, Back to plans / Add and set up payroll
// A business that already has STELLA Payroll opens the same window from "Change plan": moving up starts right away,
// moving down next month (decision 6), and the server's own sentence says which happened.
// Every word on the cards, the deposits panes and the confirm window is the server's (GET /ledger/payroll/stella/plans,
// /quote?plan=); writes are POST /add { plan } and PUT /plan { plan }.
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";
import { usePayrollApi } from "../../hooks/usePayrollApi";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { stellaPayrollChanged } from "../../hooks/useStellaPayroll";
import { IadmModal } from "../IadmModal";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PAYROLL_WORDS as W, PAYROLL_ROUTES, confirmLines, type PayrollQuote } from "../../lib/stellaPayroll";
import { PLAN_WORDS as PW, planTotalWords, penaltyLead, type PlanCard, type PlanKey, type PlansData } from "../../lib/stellaPayrollPlans";

const ACCENT = PRODUCT_COLORS.stella;
const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const filled = "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50";
const seg = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-semibold ${on ? "text-white" : "border-gray-300 bg-white text-gray-700"}`;

type Pane = "plans" | "deposits" | "confirm";

export function StellaPayrollPlans({ open, onClose, tierName, monthlyUsd, show }: {
  open: boolean; onClose: () => void;
  /** The STELLA plan's name and monthly price, when the opener knows them (Plan & Pricing): the confirm window's "On STELLA Standard" and bill line. */
  tierName?: string | null; monthlyUsd?: number | null;
  /** The plan to show first on a phone ("See Growth", "See Authority"). */
  show?: PlanKey;
}) {
  const api = useStellaApi();
  const { send } = usePayrollApi();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [data, setData] = useState<PlansData | null>(null);
  const [pane, setPane] = useState<Pane>("plans");
  const [depositsTab, setDepositsTab] = useState<0 | 1>(0);
  const [picked, setPicked] = useState<PlanKey | null>(null);
  const [shown, setShown] = useState<PlanKey>(show || "essentials");
  const [quote, setQuote] = useState<PayrollQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try { setData(await api.get<PlansData>("/ledger/payroll/stella/plans")); }
    catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); }
  }, [api]);
  useEffect(() => { if (open && api.ready) void load(); }, [open, api.ready, load]);
  useEffect(() => { if (open) { setPane("plans"); setPicked(null); setNote(null); setShown(show || "essentials"); } }, [open, show]);

  if (!open) return null;
  const added = !!data?.current;
  const card = data?.plans.find((p) => p.key === picked) || null;

  const pick = async (p: PlanCard) => {
    setPicked(p.key); setShown(p.key); setNote(null);
    if (added) return; // a plan change is confirmed on the line under the cards
    setQuote(null); setPane("confirm");
    try {
      const q = `?plan=${p.key}${monthlyUsd && monthlyUsd > 0 ? `&stella_monthly_cents=${Math.round(monthlyUsd * 100)}` : ""}`;
      setQuote(await api.get<PayrollQuote>(`/ledger/payroll/stella/quote${q}`));
    } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); setPane("plans"); }
  };
  const add = async () => {
    if (!picked) return;
    setBusy(true); setNote(null);
    try {
      await send("POST", "/ledger/payroll/stella/add", { plan: picked });
      stellaPayrollChanged();
      onClose();
      navigate(PAYROLL_ROUTES.run);
    } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const change = async () => {
    if (!picked) return;
    setBusy(true); setNote(null);
    try {
      const r = await send("PUT", "/ledger/payroll/stella/plan", { plan: picked });
      stellaPayrollChanged();
      setPicked(null);
      await load();
      setNote({ ok: true, text: r.message || "Saved." });
    } catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  if (pane === "confirm") {
    return (
      <IadmModal open onClose={onClose} product="stella" size="confirm" eyebrow={"PLAN & PRICING"}
        title={quote?.title || `${W.confirmTitle}${card ? ` ${card.name}` : ""}`} subtitle={tierName ? `On STELLA ${tierName}` : undefined}
        footer={(
          <div className="flex flex-wrap gap-2">
            <button type="button" className={outline} onClick={() => setPane("plans")} data-tour="payroll-plan-back">{PW.backToPlans}</button>
            <button type="button" className={filled} style={{ background: ACCENT }} disabled={busy || !quote} onClick={add} data-stella-payroll-confirm data-tour="payroll-plan-add">{busy ? "Working…" : W.confirmAddAndSetUp}</button>
          </div>
        )}>
        <div className="space-y-3 px-5 py-4" data-stella-payroll-confirm-body data-tour="payroll-plan-confirm">
          {quote ? (
            <>
              <dl className="divide-y divide-gray-100 rounded-md border border-gray-200">
                {confirmLines(quote).map((l) => (
                  <div key={l.k} className={`flex justify-between gap-3 px-3 py-2 text-sm ${"total" in l && l.total ? "font-semibold" : ""}`}><dt className="text-gray-600">{l.k}</dt><dd className="tabular-nums text-gray-900">{l.v}</dd></div>
                ))}
              </dl>
              <p className="text-xs text-gray-700">{quote.words.nothing_now}</p>
              <p className="text-xs text-gray-500">{quote.words.next}</p>
            </>
          ) : <p className="text-xs text-gray-500">Working out your price…</p>}
          {note && <p className={`text-xs ${note.ok ? "text-emerald-700" : "text-red-700"}`} role="status">{note.text}</p>}
        </div>
      </IadmModal>
    );
  }

  if (pane === "deposits" && data) {
    return (
      <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="STELLA PAYROLL" title={data.deposits.title || PW.depositsLink}
        footer={<button type="button" className={outline} onClick={() => setPane("plans")} data-tour="payroll-deposits-back">{PW.backToPlans}</button>}>
        <div className="space-y-3 px-5 py-4" data-tour="payroll-deposits-window">
          <div role="tablist" className="flex flex-wrap gap-2" data-tour="payroll-deposits-tabs">
            {PW.depositsTabs.map((t, i) => (
              <button key={t} type="button" role="tab" aria-selected={depositsTab === i} className={seg(depositsTab === i)} style={depositsTab === i ? { background: ACCENT, borderColor: ACCENT } : undefined}
                onClick={() => setDepositsTab(i as 0 | 1)} data-deposits-tab={i === 0 ? "paid" : "penalty"}>{t}</button>
            ))}
          </div>
          {depositsTab === 0 ? (
            <div className="space-y-2" data-deposits-pane="paid">
              <div className="grid gap-2 md:grid-cols-3">
                {data.deposits.rows.map((r) => (
                  <div key={r.plan} className="rounded-lg border border-gray-200 p-3" data-deposits-row={r.plan}>
                    <div className="text-xs font-bold uppercase tracking-wide" style={{ color: ACCENT }}>{r.title}</div>
                    <div className="mt-1 text-lg font-bold text-gray-900">{r.big}</div>
                    <p className="mt-1 text-xs text-gray-600">{r.words}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-700">{data.deposits.faster_words}</p>
              <div className="rounded-lg border border-gray-200 p-3" data-deposits-promise>
                <div className="text-xs font-bold uppercase tracking-wide" style={{ color: ACCENT }}>{PW.depositsTabs[1]}</div>
                <p className="mt-1 text-xs text-gray-700">{penaltyLead(data.penalty.words)}</p>
                {data.penalty.cap_words && <p className="mt-1 text-xs font-semibold text-gray-900">{data.penalty.cap_words}</p>}
                <button type="button" className="mt-1 text-xs font-semibold underline" style={{ color: ACCENT }} onClick={() => setDepositsTab(1)} data-deposits-promise-more>Read the whole promise</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2" data-deposits-pane="penalty">
              <div className="text-sm font-semibold text-gray-900">{data.penalty.title}</div>
              <p className="text-xs text-gray-700">{data.penalty.words}</p>
              {data.penalty.cap_words && <p className="text-xs font-semibold text-gray-900" data-penalty-cap>{data.penalty.cap_words}</p>}
            </div>
          )}
        </div>
      </IadmModal>
    );
  }

  const cards = data?.plans || [];
  const visible = isPhone ? cards.filter((p) => p.key === shown) : cards;
  return (
    <IadmModal open onClose={onClose} product="stella" size="lg" eyebrow="STELLA PAYROLL" title={PW.plansTitle} subtitle={data?.sub}
      footer={<button type="button" className={outline} onClick={onClose}>Close</button>}>
      <div className="space-y-3 px-5 py-4" data-tour="payroll-plans-window">
        {!data && !note && <p className="text-xs text-gray-500">Loading the plans…</p>}
        {data && isPhone && (
          <div role="tablist" className="flex flex-wrap gap-2" data-tour="payroll-plans-switch">
            {cards.map((p) => (
              <button key={p.key} type="button" role="tab" aria-selected={shown === p.key} className={seg(shown === p.key)} style={shown === p.key ? { background: ACCENT, borderColor: ACCENT } : undefined}
                onClick={() => setShown(p.key)} data-plan-switch={p.key}>{p.name}</button>
            ))}
          </div>
        )}
        {data && (
          <div className={isPhone ? "grid gap-3" : "grid gap-3 md:grid-cols-3"} data-tour="payroll-plan-cards">
            {visible.map((p) => {
              const sel = picked === p.key;
              const mine = data.current === p.key;
              const canPick = !mine || !!data.pending;
              return (
                <div key={p.key} role="group" aria-label={p.name} data-plan-card={p.key} data-picked={sel ? "1" : "0"} onClick={() => { if (canPick && !busy) void pick(p); }}
                  className={`flex flex-col rounded-xl border-2 bg-white p-4 text-left transition ${sel ? "shadow-md" : "border-gray-200 hover:border-gray-300"} ${canPick ? "cursor-pointer" : ""}`}
                  style={sel || mine ? { borderColor: ACCENT } : undefined}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-base font-bold text-gray-900">{p.name}</div>
                    {mine && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-white" style={{ background: ACCENT }}>{PW.yourPlan}</span>}
                  </div>
                  <div className="mt-1 text-sm font-bold text-gray-900">{p.price_words}</div>
                  <div className="mt-1 text-xs font-semibold" style={{ color: ACCENT }}>{p.you_words}</div>
                  <ul className="mt-3 flex-1 space-y-1">
                    {p.lines.map((l, i) => (
                      <li key={i} className="flex gap-1.5 text-[12px] text-gray-700"><span style={{ color: ACCENT }}>✓</span>
                        <span>{l.bold && <b className="text-gray-900">{l.bold}</b>}{l.bold && l.text && !/^[:,.]/.test(l.text) ? " " : ""}{l.text}</span></li>
                    ))}
                  </ul>
                  <button type="button" disabled={!canPick || busy} aria-pressed={sel} data-tour={`payroll-plan-pick-${p.key}`}
                    onClick={(e) => { e.stopPropagation(); void pick(p); }}
                    className={`mt-3 rounded-md py-1.5 text-center text-sm font-semibold disabled:opacity-60 ${sel ? "text-white" : "border border-gray-300 text-gray-700"}`}
                    style={sel ? { background: ACCENT } : undefined}>{sel ? PW.picked : p.pick_label}</button>
                </div>
              );
            })}
          </div>
        )}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-100 bg-gray-50 px-3 py-2" data-tour="payroll-plans-total">
            <span className="text-xs text-gray-800" data-plan-total>{planTotalWords(card, data.people)}</span>
            <button type="button" className="text-xs font-semibold underline" style={{ color: ACCENT }} onClick={() => setPane("deposits")} data-tour="payroll-plans-deposits-link">{PW.depositsLink}</button>
          </div>
        )}
        {data && added && card && (
          <div className="flex flex-wrap items-center gap-2" data-plan-change>
            <button type="button" className={filled} style={{ background: ACCENT }} disabled={busy} onClick={change} data-tour="payroll-plan-change-confirm">{busy ? "Working…" : card.pick_label}</button>
            <span className="text-xs text-gray-600">{data.change_words}</span>
          </div>
        )}
        {data?.pending && <p className="text-xs text-gray-700" data-plan-pending>{data.pending.words}</p>}
        {data && <p className="text-[11px] text-gray-500">{data.person_words}</p>}
        {note && <p className={`text-xs ${note.ok ? "text-emerald-700" : "text-red-700"}`} role="status" data-plan-note>{note.text}</p>}
      </div>
    </IadmModal>
  );
}

export default StellaPayrollPlans;
