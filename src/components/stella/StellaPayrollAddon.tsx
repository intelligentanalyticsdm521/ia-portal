// components/stella/StellaPayrollAddon.tsx - the STELLA Payroll row on Plan & Pricing > Your products > STELLA card.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html (approved by Brandon 7 Dec 2026):
//   screen 1  STELLA's add-ons are bought on the STELLA card (bank sync already lives there); STELLA Payroll is a
//             second row. A STELLA Free business sees "Not on Free" and "See paid plans" (decision D5: any paid plan).
//   screen 2  the same confirm window every add-on uses, with decision 1: nothing is charged while setting up; the
//             $39 starts with the first payday; $6 for each person paid in a month.
// Adding it charges nothing (oliver-api POST /ledger/payroll/stella/add); the bill is worked out after the 1st of
// each month from the people paid (lib/payrollBilling.js). Until launch (D8: pay dates from 1 April 2027) the
// row reads "Coming soon": the API's launch switch says whether it is on sale.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useStellaPayroll, stellaPayrollChanged } from "../../hooks/useStellaPayroll";
import { IadmModal } from "../IadmModal";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PAYROLL_WORDS as W, PAYROLL_ROUTES, confirmLines, type PayrollQuote } from "../../lib/stellaPayroll";

const ACCENT = PRODUCT_COLORS.stella;
const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const filled = "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50";

/** The Add-ons block of the STELLA card. `free`: STELLA Free (not on Free); `tierName`/`monthlyUsd`: the paid plan. */
export function StellaPayrollAddon({ free, tierName, monthlyUsd, canBill, onSeePaidPlans }: {
  free: boolean; tierName: string; monthlyUsd: number | null; canBill: boolean; onSeePaidPlans?: () => void;
}) {
  const api = useStellaApi();
  const navigate = useNavigate();
  const businessId = useEffectiveTenantId();
  const overview = useStellaPayroll(businessId);
  const [quote, setQuote] = useState<PayrollQuote | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [included, setIncluded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!api.ready) return;
    let alive = true;
    const q = monthlyUsd && monthlyUsd > 0 ? `?stella_monthly_cents=${Math.round(monthlyUsd * 100)}` : "";
    api.get<PayrollQuote>(`/ledger/payroll/stella/quote${q}`).then((d) => { if (alive) setQuote(d); }).catch(() => { if (alive) setQuote(null); });
    return () => { alive = false; };
  }, [api, monthlyUsd]);

  const add = async () => {
    setBusy(true); setNote(null);
    try {
      await api.post("/ledger/payroll/stella/add", {});
      stellaPayrollChanged();
      setConfirming(false);
      navigate(PAYROLL_ROUTES.run);
    } catch (e) { setNote(apiErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const added = overview?.addon || null;
  const onSale = !!(quote?.on_sale ?? overview?.on_sale);
  return (
    <div className="mt-3 space-y-2 border-t border-gray-100 pt-3" data-stella-addons>
      <div className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Add-ons</div>
      <div className="rounded-md border p-2.5" style={{ borderColor: `${ACCENT}55` }} data-stella-payroll-addon={added ? added.status : free ? "free" : onSale ? "on_sale" : "coming_soon"}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-gray-900">{W.addonName} <span className="ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${ACCENT}1A`, color: ACCENT }}>{W.addonNew}</span></span>
          <span className="text-sm font-bold text-gray-900">{W.addonPrice}</span>
        </div>
        <p className="mt-1 text-xs text-gray-600">{W.addonPerPerson} {W.addonBlurb}</p>
        {added ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{added.status === "on" ? W.addedOn : W.addedSettingUp}</span>
            <button type="button" className={filled} style={{ background: ACCENT }} onClick={() => navigate(PAYROLL_ROUTES.run)} data-stella-payroll-open>{added.status === "on" ? W.openRunPayroll : W.openSetup}</button>
          </div>
        ) : free ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-bold text-gray-500">{W.notOnFree}</span>
            {canBill && onSeePaidPlans && <button type="button" className={outline} onClick={onSeePaidPlans} data-stella-payroll-see-paid>{W.seePaidPlans}</button>}
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {canBill && (onSale
              ? <button type="button" className={filled} style={{ background: ACCENT }} onClick={() => { setConfirming(true); setNote(null); }} data-stella-payroll-add>{W.addButton}</button>
              : <button type="button" disabled className={`${outline} opacity-80`} data-stella-payroll-coming-soon>{W.addButton} · {W.comingSoon}</button>)}
            <button type="button" className={outline} onClick={() => setIncluded((v) => !v)} data-stella-payroll-included>{W.whatsIncluded}</button>
          </div>
        )}
        {included && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-gray-600">{W.included.map((x) => <li key={x}>{x}</li>)}</ul>}
        {quote && !added && <p className="mt-2 text-[11px] text-gray-500">{quote.words.example}</p>}
        {note && <p className="mt-2 text-xs text-red-700">{note}</p>}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-gray-100 p-2.5" data-stella-addon-bank-sync>
        <span className="text-sm font-semibold text-gray-900">Bank sync</span>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{free ? "Add-on" : "On your plan"}</span>
        <p className="w-full text-xs text-gray-600">Automatic bank lines from your banks.</p>
      </div>
      {confirming && quote && (
        <IadmModal open onClose={() => setConfirming(false)} product="stella" size="confirm" eyebrow={"PLAN & PRICING"} title={W.confirmTitle} subtitle={`On STELLA ${tierName}`}
          footer={(
            <div className="flex flex-wrap gap-2">
              <button type="button" className={outline} onClick={() => setConfirming(false)}>{W.cancel}</button>
              <button type="button" className={filled} style={{ background: ACCENT }} disabled={busy} onClick={add} data-stella-payroll-confirm>{busy ? "Working…" : W.confirmAddAndSetUp}</button>
            </div>
          )}>
          <div className="space-y-3 px-5 py-4" data-stella-payroll-confirm-body>
            <dl className="divide-y divide-gray-100 rounded-md border border-gray-200">
              {confirmLines(quote).map((l) => (
                <div key={l.k} className={`flex justify-between gap-3 px-3 py-2 text-sm ${"total" in l && l.total ? "font-semibold" : ""}`}><dt className="text-gray-600">{l.k}</dt><dd className="tabular-nums text-gray-900">{l.v}</dd></div>
              ))}
            </dl>
            <p className="text-xs text-gray-700">{quote.words.nothing_now}</p>
            <p className="text-xs text-gray-500">{quote.words.next}</p>
            {note && <p className="text-xs text-red-700">{note}</p>}
          </div>
        </IadmModal>
      )}
    </div>
  );
}

export default StellaPayrollAddon;
