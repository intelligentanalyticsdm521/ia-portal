// components/billing/StellaPlanCardDetails.tsx - the STELLA card on Plan & Pricing > Your products.
//
// Approved 12 Nov 2026 (SCOPE_STELLA_FREE_2026-11-13 section 3; mockup
// walks/MOCKUP_STELLA_FREE_2026-11-13.html section 3). Three states, row for row:
//   a Free business    "Free" $0; "Bank data: statement import. N lines imported this month.";
//                      "Standard and up" Automatic bank sync, Unit Economics and custom reports;
//                      "See paid plans" opens the plans here (Standard / Pro / Business, each to
//                      its checkout) and "Or keep Free and add:" the bank sync add-on
//   a paying business  tier + "$49.99 a month"; "N banks connected."; "See other plans";
//                      "Move to STELLA Free" with its confirm (Q3: at the end of the period the
//                      business drops to Free; books, reports and files stay; bank connections
//                      disconnect unless the add-on); the hub keeps Payment method & invoices and
//                      the renewal line + Remove STELLA (ProductPlanStatus)
//   no STELLA yet      the start-free sentence, "Start STELLA Free" (no card, no checkout) and
//                      "See plans"
import { useEffect, useState } from "react";
import { useAccessToken } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { useStellaApi } from "../../hooks/useStellaApi";
import { changePlan, type ProductSubscription } from "../../lib/billingApi";
import { formatLongDate } from "../../lib/productAccess";
import { tierDisplayName } from "../../lib/tierLabels";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { CatalogPlanPicker } from "./CatalogPlanPicker";
import { StellaBankSyncAddon } from "../stella/StellaBankSyncAddon";
// STELLA Payroll (approved 7 Dec 2026, MOCKUP_STELLA_PAYROLL_CHECK screens 1 and 2): a second add-on row on this card.
import { StellaPayrollAddon } from "../stella/StellaPayrollAddon";
import {
  money, stellaFreeBankLine, stellaPickWords, stellaBanksConnected, stellaMoveToFreeConfirm, stellaMovedSentence, stellaKeepTier,
  STELLA_FREE_PAID_PILL, STELLA_FREE_PAID_LINE, STELLA_SEE_PAID_PLANS, STELLA_HIDE_PLANS, STELLA_PICK_PAID_SENTENCE,
  STELLA_KEEP_FREE_ADD, STELLA_SEE_OTHER_PLANS, STELLA_MOVE_TO_FREE, STELLA_YES_MOVE, STELLA_START_FREE, STELLA_SEE_PLANS,
  STELLA_NONE_SENTENCE,
} from "../../lib/stellaPlans";

const ACCENT = PRODUCT_COLORS.stella;

interface PlaidStatus { configured?: boolean; itemCount?: number; imported_this_month?: number | null }

export function StellaPlanCardDetails({ sub, state, isOwner, canBill, onChanged }: {
  sub: ProductSubscription | undefined;
  /** The hub's card state (planCardLine): the start-free state shows only for "never". */
  state: string;
  isOwner: boolean;
  canBill: boolean;
  onChanged: () => void;
}) {
  const { get, ready } = useStellaApi();
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();
  const [status, setStatus] = useState<PlaidStatus | null>(null);
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const active = !!sub;
  const tier = String(sub?.tier || "").toLowerCase();
  const free = active && tier === "lite";

  // The bank line: imports this month (Free) or connections (paid). Never blocks the card.
  useEffect(() => {
    if (!active || !ready) return;
    let cancelled = false;
    get<PlaidStatus>("/ledger/plaid/status").then((s) => { if (!cancelled) setStatus(s || null); }).catch(() => {});
    return () => { cancelled = true; };
  }, [active, ready, get]);

  if (isOwner) return null;

  const toFree = async () => {
    if (!activeTenantId) return;
    setBusy(true); setNote(null);
    try {
      const tk = await getToken();
      const r = await changePlan({ token: tk.accessToken, tenantId: activeTenantId, body: { product: "stella", billing_cycle: "monthly", plan: "lite" } });
      setConfirming(false);
      setNote(r.message || (free ? "You're on STELLA Free." : stellaMovedSentence(formatLongDate(sub?.current_period_end || null))));
      onChanged();
    } catch (e) {
      setNote(e instanceof Error && e.message ? e.message : "That did not go through. Nothing was changed. Try again in a minute.");
    } finally { setBusy(false); }
  };

  const picker = (sentence: string, withAddon: boolean) => (
    <CatalogPlanPicker
      product="stella" label="STELLA" accent={ACCENT} plain
      sentence={sentence}
      buttonWords={(p) => (p.key === tier ? null : stellaPickWords(p.name, p.pricing?.monthly_usd ?? p.monthly_usd))}
      after={withAddon ? (
        <div className="mt-2 flex flex-col gap-1.5" data-stella-keep-free>
          <span className="text-xs text-slate-700">{STELLA_KEEP_FREE_ADD}</span>
          <StellaBankSyncAddon />
        </div>
      ) : undefined}
      onDone={(m) => { setPicking(false); setNote(m); onChanged(); }}
    />
  );
  const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
  const filled = "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50";

  if (!active) {
    if (state !== "never") return null; // ended / held: the hub's line and Re-subscribe say it
    return (
      <div className="mt-3 space-y-2" data-stella-card="none">
        <p className="text-xs text-gray-600">{STELLA_NONE_SENTENCE}</p>
        <div className="flex flex-col gap-1.5">
          {canBill && (
            <button type="button" disabled={busy} data-stella-start-free onClick={toFree} className={filled} style={{ background: ACCENT }}>
              {busy ? "Working…" : STELLA_START_FREE}
            </button>
          )}
          {canBill && (
            <button type="button" onClick={() => setPicking((v) => !v)} className={outline} data-stella-see-plans>{STELLA_SEE_PLANS}</button>
          )}
          {picking && picker(STELLA_PICK_PAID_SENTENCE, false)}
          {note && <p className="text-xs text-gray-600" data-plan-message>{note}</p>}
        </div>
      </div>
    );
  }

  if (free) {
    return (
      <div className="mt-3 space-y-2" data-stella-card="free">
        <div className="flex items-baseline gap-2">
          <span className="inline-block rounded-md bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">Free</span>
          <span className="text-sm font-bold text-gray-900">$0</span>
        </div>
        <p className="text-xs text-gray-600" data-stella-bank-line>{stellaFreeBankLine(status?.imported_this_month)}</p>
        <p className="text-xs text-gray-500">
          <span className="mr-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-bold text-gray-500">{STELLA_FREE_PAID_PILL}</span>
          {STELLA_FREE_PAID_LINE}
        </p>
        {canBill && (
          <div className="flex flex-col gap-1.5">
            <button type="button" onClick={() => setPicking((v) => !v)} className={filled} style={{ background: ACCENT }} data-stella-see-paid>
              {picking ? STELLA_HIDE_PLANS : STELLA_SEE_PAID_PLANS}
            </button>
            {picking && picker(STELLA_PICK_PAID_SENTENCE, true)}
          </div>
        )}
        {note && <p className="text-xs text-emerald-700" data-plan-message>{note}</p>}
        <StellaPayrollAddon free tierName="Free" monthlyUsd={null} canBill={canBill} onSeePaidPlans={() => setPicking(true)} />
      </div>
    );
  }

  const tierName = tierDisplayName("stella", tier) || "your plan";
  const renews = formatLongDate(sub?.current_period_end || null);
  const ending = !!sub?.cancel_at_period_end || sub?.next_change?.kind === "ends" || (sub?.next_change?.kind === "tier" && String(sub?.next_change?.to_tier || "").toLowerCase() === "lite");
  return (
    <div className="mt-3 space-y-2" data-stella-card="paid">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="inline-block rounded-md bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">{tierName}</span>
        {sub && sub.monthly_usd > 0 && (
          <span className="text-sm font-bold text-gray-900 tabular-nums">{money(sub.monthly_usd)}<span className="text-xs font-normal text-gray-500"> a month</span></span>
        )}
      </div>
      {stellaBanksConnected(status?.itemCount) && <p className="text-xs text-gray-600">{stellaBanksConnected(status?.itemCount)}</p>}
      {canBill && (
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={() => setPicking((v) => !v)} className={outline} data-stella-see-other>{STELLA_SEE_OTHER_PLANS}</button>
          {picking && picker(STELLA_PICK_PAID_SENTENCE, false)}
          {!ending && !confirming && (
            <button type="button" onClick={() => { setConfirming(true); setNote(null); }} className={outline} data-stella-move-free>{STELLA_MOVE_TO_FREE}</button>
          )}
          {confirming && (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5" data-stella-move-free-confirm>
              <p className="text-xs text-amber-900">{stellaMoveToFreeConfirm(renews, status ? Number(status.itemCount || 0) : null)}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={toFree} disabled={busy} className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50" data-stella-move-free-yes>
                  {busy ? "Working…" : STELLA_YES_MOVE}
                </button>
                <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={outline}>{stellaKeepTier(tierName)}</button>
              </div>
            </div>
          )}
        </div>
      )}
      {note && <p className="text-xs text-emerald-700" data-plan-message>{note}</p>}
      <StellaPayrollAddon free={false} tierName={tierName} monthlyUsd={sub && sub.monthly_usd > 0 ? sub.monthly_usd : null} canBill={canBill} />
    </div>
  );
}

export default StellaPlanCardDetails;
