// components/billing/ArgusPlanCardDetails.tsx - the ARGUS card on Plan & Pricing > Your products (16 Nov 2026).
//
// getida.ai Pricing v5 (approved 15 Nov 2026, walks/MOCKUP_GETIDA_PRICING_v5_2026-11-15.html, the ARGUS tab),
// in the card: the plan the business has (its own ARGUS plan, or the level its products' Pro or Business plan
// includes), then See plans: Monthly / Yearly (10% off yearly) and the four plans, Free with every IDA account,
// Standard 3 workflows, Pro 10 (included with any Pro plan), Business 50 and the ARGUS agent (included with any
// Business plan), each with its price from the catalog (oliver-api GET /signup/catalog?product=argus, IA's Stripe
// "ARGUS - <Plan>" prices) and Choose ARGUS <Plan> (POST /billing/change: the payment page for a new plan, or
// the change on the subscription it is on). A paid plan can move to ARGUS Free at the end of its period.
import { useEffect, useState } from "react";
import { useAccessToken } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { changePlan, type BillingChangeBody, type BillingChangeResult } from "../../lib/billingApi";
import { fetchSignupCatalog, type OliverPlan } from "../../lib/signupCheckout";
import { leaveForCheckout } from "../../lib/leaveForCheckout";
import { formatLongDate } from "../../lib/productAccess";
import { PRODUCT_COLORS } from "../../config/productTheme";
import {
  argusLevel, argusCurrentLine, argusPriceWords, argusLimitLines, argusRowState, argusChooseWords, argusMoveToFreeConfirm, usd,
  ARGUS_INCLUDED_NOTE, ARGUS_YEARLY_SAVES,
} from "../../lib/argusPlans";

const ACCENT = PRODUCT_COLORS.argus;
const TIER_NAME: Record<string, string> = { lite: "Free", standard: "Standard", pro: "Pro", business: "Business" };

type Row = { product: string; tier?: string | null; monthly_usd?: number; current_period_end?: string | null; cancel_at_period_end?: boolean; status?: string };

export interface ArgusCardDeps {
  catalog: (cycle: "monthly" | "annual") => Promise<{ plans?: OliverPlan[] }>;
  change: (body: BillingChangeBody) => Promise<BillingChangeResult>;
}

/** The card, wired to the catalog and the billing API. */
export function ArgusPlanCardDetails(props: { sub: Row | undefined; rows: Row[]; isOwner: boolean; canBill: boolean; onChanged: () => void }) {
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();
  const deps: ArgusCardDeps = {
    catalog: (cycle) => fetchSignupCatalog("argus", cycle) as Promise<{ plans?: OliverPlan[] }>,
    change: async (body) => {
      if (!activeTenantId) throw new Error("Choose a business first.");
      const t = await getToken();
      return changePlan({ token: t.accessToken, tenantId: activeTenantId, body });
    },
  };
  return <ArgusPlanCardView {...props} deps={deps} />;
}

/** The card itself (the catalog and the change handed in, so a test can render it). */
export function ArgusPlanCardView({ sub, rows, isOwner, canBill, onChanged, deps }: {
  sub: Row | undefined; rows: Row[]; isOwner: boolean; canBill: boolean; onChanged: () => void; deps: ArgusCardDeps;
}) {
  const [open, setOpen] = useState(false);
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  const [plans, setPlans] = useState<OliverPlan[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setPlans(null); setErr(null);
    deps.catalog(cycle)
      .then((c) => { if (!cancelled) setPlans(c?.plans || []); })
      .catch(() => { if (!cancelled) { setPlans([]); setErr("The plans could not be loaded just now. Try again in a minute."); } });
    return () => { cancelled = true; };
    // deps is rebuilt each render by the wrapper; the cycle and opening are what ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cycle]);

  if (isOwner) return null;

  const ownTier = String(sub?.tier || "lite").toLowerCase();
  const others = rows.filter((r) => r.product !== "argus" && r.status !== "canceled");
  const level = argusLevel(ownTier, others);
  const paid = !!sub && ownTier !== "lite" && (sub.monthly_usd || 0) > 0;
  const renews = formatLongDate(sub?.current_period_end || null);
  const ending = !!sub?.cancel_at_period_end;

  async function choose(plan: string) {
    setBusy(plan); setErr(null); setNote(null);
    try {
      const r = await deps.change({ product: "argus", plan, billing_cycle: cycle });
      if (r?.url) { leaveForCheckout(r.url); return; }
      setNote(r?.message || `ARGUS ${TIER_NAME[plan] || plan} is on your plan.`);
      setConfirming(false);
      onChanged();
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : "That did not go through. Nothing was changed. Try again in a minute.");
    } finally { setBusy(null); }
  }

  const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
  return (
    <div className="mt-3 space-y-2" data-argus-card={level.tier}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="inline-block rounded-md bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">{TIER_NAME[level.tier]}</span>
        {paid && !level.via && sub && <span className="text-sm font-bold text-gray-900 tabular-nums">{usd(sub.monthly_usd)}<span className="text-xs font-normal text-gray-500"> a month</span></span>}
        {!paid && !level.via && <span className="text-sm font-bold text-gray-900">$0</span>}
      </div>
      <p className="text-xs text-gray-600" data-argus-current>{argusCurrentLine(level)}</p>
      {canBill && (
        <button type="button" onClick={() => setOpen((v) => !v)} className={outline} data-argus-see-plans>{open ? "Hide plans" : "See plans"}</button>
      )}
      {open && (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5" data-argus-plans>
          <div className="mb-2 inline-flex overflow-hidden rounded-md border border-gray-300 text-xs" role="group" aria-label="Billing period">
            {(["monthly", "annual"] as const).map((c) => (
              <button key={c} type="button" onClick={() => setCycle(c)} aria-pressed={cycle === c} data-argus-cycle={c}
                className={`px-2.5 py-1 font-semibold ${cycle === c ? "text-white" : "bg-white text-gray-700"}`} style={cycle === c ? { background: ACCENT, color: "#1a2400" } : undefined}>
                {c === "monthly" ? "Monthly" : "Yearly"}
              </button>
            ))}
          </div>
          <span className="ml-2 text-[11px] text-gray-500">{ARGUS_YEARLY_SAVES}</span>
          {plans === null && <p className="text-xs text-slate-500">Loading the plans…</p>}
          <div className="mt-1 flex flex-col divide-y">
            {(plans || []).map((p) => {
              const lines = argusLimitLines(p);
              const st = argusRowState(p.key, level, ownTier);
              const price = argusPriceWords(p, cycle);
              return (
                <div key={p.key} className="flex flex-wrap items-center justify-between gap-2 py-2" data-argus-plan={p.key}>
                  <div className="min-w-0 flex-[1_1_10rem]">
                    <div className="text-xs font-bold text-gray-900">ARGUS {p.name} <span className="font-semibold tabular-nums" data-argus-price>{price}</span></div>
                    <div className="text-[11px] text-gray-600">{lines.limit}</div>
                    {lines.included && <div className="text-[11px] text-gray-500">{lines.included}</div>}
                    {(p.coming_soon || []).map((c) => <div key={c} className="text-[11px] text-gray-500">{c}: coming soon</div>)}
                  </div>
                  {st === "current" && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700" data-argus-state="current">Your plan</span>}
                  {st === "included" && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700" data-argus-state="included">Included</span>}
                  {st === "choose" && price && (
                    <button type="button" disabled={!!busy} onClick={() => choose(p.key)} data-argus-choose={p.key}
                      className="rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50" style={{ background: ACCENT, color: "#1a2400" }}>
                      {busy === p.key ? "Opening…" : argusChooseWords(p.name)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-1 text-[11px] text-gray-500">{ARGUS_INCLUDED_NOTE}</p>
          {paid && !ending && !confirming && (
            <button type="button" onClick={() => setConfirming(true)} className={`${outline} mt-2`} data-argus-move-free>Move to ARGUS Free</button>
          )}
          {confirming && (
            <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-2.5" data-argus-move-free-confirm>
              <p className="text-xs text-amber-900">{argusMoveToFreeConfirm(TIER_NAME[ownTier] || "your plan", renews)}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" disabled={!!busy} onClick={() => choose("lite")} className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" data-argus-move-free-yes>Yes, move to Free</button>
                <button type="button" onClick={() => setConfirming(false)} className={outline}>Keep ARGUS {TIER_NAME[ownTier]}</button>
              </div>
            </div>
          )}
        </div>
      )}
      {note && <p className="text-xs text-emerald-700" data-plan-message>{note}</p>}
      {err && <p className="text-xs text-red-700" role="alert">{err}</p>}
    </div>
  );
}

export default ArgusPlanCardDetails;
