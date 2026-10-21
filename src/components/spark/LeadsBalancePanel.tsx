/**
 * LeadsBalancePanel — what a business has to run lead searches with, and the
 * two ways to get more (New B2B Lead Search, right-hand column).
 *
 * Brandon, 21 Oct 2026: leads are hard-capped and never charged per run. A
 * search past what is left is stopped, and the owner is offered
 *   "Upgrade to <next package> (<N> a month)"   (never past the top package)
 *   "Buy one-time leads at $<price> each"      (extra leads, 12 months each)
 * both one click into an OLIVER checkout. The leads change only after the
 * upgrade or purchase has gone through, so this panel never adds anything
 * itself: it opens the checkout, and the balance is read again on the way back.
 *
 * The balance lines are the strip's LEAD GEN hover, one per bucket:
 * "300/300 monthly leads · resets November 1", "0/1,000 extra leads · expires October 1, 2027".
 */
import { useState } from "react";
import { Loader2, Sparkles, TrendingUp } from "lucide-react";
import { useAppState } from "../../app/AppState";
import { useAccessToken } from "../../auth/useAccessToken";
import { useBillingViewer } from "../../hooks/useBillingViewer";
import { buyOneTimeLeads, upgradeLeadsPackage } from "../../lib/billingApi";
import { leaveForCheckout } from "../../lib/leaveForCheckout";
import {
  fmtUsd, leadsBucketLines, oneTimeLabel, suggestedOneTime, upgradeLabel,
  type LeadGenCredits, type LeadsOffers,
} from "../../lib/leadgenBilling";
import { SWITCH_TO_OWN_BUSINESS } from "../../lib/productAccess";

export function LeadsBalancePanel({ credits, offers, short, onChanged }: {
  credits: LeadGenCredits;
  offers: LeadsOffers | null;
  /** how many leads the search on the form is past what is left (0 = it fits) */
  short: number;
  onChanged?: () => void;
}) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const viewer = useBillingViewer();
  const [buying, setBuying] = useState(false);
  const [qty, setQty] = useState<number>(() => suggestedOneTime(short, offers));
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const lines = leadsBucketLines(credits);
  const up = upgradeLabel(offers);
  const one = oneTimeLabel(offers);
  const canBuy = viewer === "admin";
  const min = Number(offers?.one_time?.min) || 10;
  const max = Number(offers?.one_time?.max) || 5000;
  const price = Number(offers?.one_time?.price_cents) || 0;

  async function run(kind: string, fn: (token: string, tenantId: string) => Promise<void>) {
    if (!activeTenantId) return;
    setBusy(kind); setMsg(null);
    try {
      const t = await getToken();
      await fn(t.accessToken, activeTenantId);
    } catch (e) {
      setMsg({ tone: "bad", text: e instanceof Error && e.message ? e.message : "That did not go through. Nothing was bought. Try again in a minute." });
    } finally { setBusy(null); }
  }

  const onUpgrade = () => run("upgrade", async (token, tenantId) => {
    const r = await upgradeLeadsPackage({ token, tenantId, pkg: offers!.upgrade!.package });
    if (r?.url) { leaveForCheckout(r.url); return; }
    setMsg({ tone: "ok", text: r?.message || "Your Leads package is upgraded." });
    onChanged?.();
  });

  const onBuy = () => run("buy", async (token, tenantId) => {
    const r = await buyOneTimeLeads({ token, tenantId, leads: qty });
    if (r?.url) { leaveForCheckout(r.url); return; }
    setMsg({ tone: r?.mode === "owner" ? "ok" : "bad", text: r?.message || "The checkout did not open. Try again in a minute." });
  });

  const left = Math.max(0, Number(credits.remaining) || 0);
  const total = Math.max(0, Number(credits.included) || 0);
  const pct = total > 0 ? Math.min(100, Math.round(((total - left) / total) * 100)) : 0;
  const barColor = pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-4" data-testid="leads-balance">
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">Your leads</div>
      <div className="flex items-baseline gap-1.5 mb-2">
        <span className="text-2xl font-bold text-slate-900 tabular-nums">{left.toLocaleString()}</span>
        <span className="text-xs text-slate-500">left of {total.toLocaleString()}</span>
      </div>
      {total > 0 && (
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden mb-2">
          <div className={`h-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
        </div>
      )}
      {lines.length > 0 ? (
        <ul className="space-y-0.5 text-[11px] text-slate-600" data-testid="leads-buckets">
          {lines.map((l) => <li key={l}>{l}</li>)}
        </ul>
      ) : (
        <p className="text-[11px] text-slate-500">No leads yet. Add a SPARK Leads package or buy one-time leads to run a search.</p>
      )}

      {short > 0 && (
        <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900" data-testid="leads-over-cap" role="status">
          This search is {short.toLocaleString()} lead{short === 1 ? "" : "s"} past what you have. Nothing is ever charged per search:
          {up ? " upgrade your package or buy one-time leads." : " buy one-time leads."} Your leads change once the purchase has gone through.
        </p>
      )}

      {!canBuy ? (
        <p className="mt-3 text-[11px] text-slate-500" data-testid="leads-buy-viewer-note">
          {viewer === "viewing_client" ? SWITCH_TO_OWN_BUSINESS : "Only a business admin can buy leads. Ask an admin on your team."}
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-1.5">
          {up && (
            <button type="button" onClick={onUpgrade} disabled={!!busy} data-leads-control="upgrade"
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d95e2b] disabled:opacity-50">
              {busy === "upgrade" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrendingUp className="h-3.5 w-3.5" />} {up}
            </button>
          )}
          {one ? (
            !buying ? (
              <button type="button" onClick={() => { setBuying(true); setQty(suggestedOneTime(short, offers)); }} disabled={!!busy} data-leads-control="buy"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> {one}
              </button>
            ) : (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5" data-leads-buy-form>
                <label className="text-[11px] text-slate-600 flex items-center justify-between gap-2">
                  <span>One-time leads (good for 12 months)</span>
                  <input type="number" min={min} max={max} step={10} value={qty} aria-label="How many one-time leads"
                    onChange={(e) => setQty(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="w-20 rounded border border-slate-300 px-1.5 py-1 text-right text-xs tabular-nums" />
                </label>
                <p className="mt-1 text-[11px] text-slate-700" data-leads-buy-total>
                  {qty.toLocaleString()} × {fmtUsd(price)} = <span className="font-semibold">{fmtUsd(qty * price)}</span>
                </p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={onBuy} disabled={!!busy || qty < min || qty > max} data-leads-control="buy-checkout"
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                    {busy === "buy" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} {busy === "buy" ? "Opening checkout…" : "Go to checkout"}
                  </button>
                  <button type="button" onClick={() => setBuying(false)} disabled={!!busy}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700">Not now</button>
                </div>
                {(qty < min || qty > max) && <p className="mt-1 text-[11px] text-rose-700">Choose from {min.toLocaleString()} to {max.toLocaleString()} leads.</p>}
              </div>
            )
          ) : offers ? (
            <p className="text-[11px] text-slate-500" data-testid="leads-not-for-sale">One-time leads aren&apos;t for sale just yet. Contact us and we&apos;ll add them for you.</p>
          ) : null}
        </div>
      )}
      {msg && <p className={`mt-2 text-[11px] ${msg.tone === "ok" ? "text-emerald-700" : "text-rose-700"}`} role="status">{msg.text}</p>}
    </div>
  );
}

export default LeadsBalancePanel;
