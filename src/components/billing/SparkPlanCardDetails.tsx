// components/billing/SparkPlanCardDetails.tsx - the SPARK card on Plan & Pricing > Your products.
//
// Approved 12 Nov 2026 (SCOPE_SPARK_PLANS_SIGNUP_2026-11-12, mockup section 3). Three states:
//   a paying business   "Pro" + "25k volume"; "25k volume $59.99 + Pro $49.99"  $109.98 a month;
//                       this month's emails / contacts / texts against the pack's amounts
//   a Free business     "Free" + "$0"; emails / contacts against 1,000 / 500; replies go to its own
//                       email; the inbox and texting come with a paid plan; "See paid plans"
//   no SPARK yet        start free (500 contacts, 1,000 emails) or a volume from $19.99 a month;
//                       "Start SPARK Free" (no card, no checkout) and "See plans"
// The card's badge, renewal line, Remove / Keep and the payment-page button stay the hub's own.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useAccessToken } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { changePlan, type ProductSubscription } from "../../lib/billingApi";
import { money, num, sparkPlanLabel } from "../../lib/sparkPlans";
import { brandColor } from "../../config/brand";

const PLAN_PATH = "/app/services/spark_usage";

interface SparkUsage {
  plan?: string | null;
  usage: { emails_sent: number; sms_sent: number; contacts_count: number };
  limits: { emails_per_month: number; sms_per_month: number; contacts_max: number };
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="text-xs tabular-nums" data-spark-meter={label}>
      <div className="flex justify-between gap-2"><span className="text-gray-600">{label}</span><span className="text-gray-900">{num(used)} of {num(limit)}</span></div>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-gray-200"><i className="block h-full" style={{ width: `${pct}%`, background: brandColor("#EF6C33") }} /></div>
    </div>
  );
}

/** "SPARK - Standard 25k" + "SPARK - Pro" -> "25k volume $59.99 + Pro $49.99". PURE. */
export function sparkPriceBreakdown(sub: Pick<ProductSubscription, "items" | "volume"> | null | undefined): string | null {
  const items = sub?.items || [];
  const vol = items.find((i) => /^SPARK - Standard\b/i.test(i.name));
  const tier = items.find((i) => /^SPARK - (Pro|Business)\b/i.test(i.name));
  if (!vol) return null;
  const v = sub?.volume || (vol.name.match(/(\d+(?:\.\d+)?[km])\b/i)?.[1] || "").toLowerCase();
  const parts = [`${v ? `${v} volume ` : ""}${money(vol.monthly_usd)}`];
  if (tier) parts.push(`${tier.name.replace(/^SPARK - /i, "")} ${money(tier.monthly_usd)}`);
  return parts.join(" + ");
}

export function SparkPlanCardDetails({ sub, isOwner, canBill, onChanged }: {
  sub: ProductSubscription | undefined;
  isOwner: boolean;
  canBill: boolean;
  onChanged: () => void;
}) {
  const { get, ready } = useSparkApi();
  const oliver = useOliverApi();
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();
  const [usage, setUsage] = useState<SparkUsage | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const active = !!sub;
  const free = active && String(sub?.tier || "").toLowerCase() === "lite";

  // This month's usage (LUMEN), only when the business has SPARK. Never blocks the card.
  useEffect(() => {
    if (!active || !ready) return;
    let cancelled = false;
    get<{ data: SparkUsage }>("/api/v1/usage").then((r) => { if (!cancelled) setUsage(r?.data || null); }).catch(() => {});
    return () => { cancelled = true; };
  }, [active, ready, get]);

  // Free: replies go to the business's own email (its support address, else its main one).
  useEffect(() => {
    if (!free || !oliver.ready) return;
    let cancelled = false;
    oliver.get<{ email?: string; supportEmail?: string | null }>("/settings")
      .then((s) => { if (!cancelled) setReplyTo(String(s?.supportEmail || s?.email || "").trim() || null); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [free, oliver]);

  if (isOwner) return null;

  if (!active) {
    return (
      <div className="mt-3 space-y-2" data-spark-card="none">
        <p className="text-xs text-gray-600">Start free with 500 contacts and 1,000 emails a month, or pick a volume from $19.99 a month. You'll see the price before you pay.</p>
        <div className="flex flex-col gap-1.5">
          {canBill && (
            <button type="button" disabled={busy} data-spark-start-free
              onClick={async () => {
                if (!activeTenantId) return;
                setBusy(true); setNote(null);
                try {
                  const tk = await getToken();
                  const r = await changePlan({ token: tk.accessToken, tenantId: activeTenantId, body: { product: "spark", billing_cycle: "monthly", plan: "lite" } });
                  setNote(r.message || "Done.");
                  onChanged();
                } catch (e) {
                  setNote(e instanceof Error && e.message ? e.message : "SPARK Free could not be started. Try again in a minute.");
                } finally { setBusy(false); }
              }}
              className="inline-flex items-center justify-center rounded-md bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25] disabled:opacity-50">
              {busy ? "Working…" : "Start SPARK Free"}
            </button>
          )}
          <Link to={PLAN_PATH} className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">See plans</Link>
          {note && <p className="text-xs text-gray-600">{note}</p>}
        </div>
      </div>
    );
  }

  if (free) {
    return (
      <div className="mt-3 space-y-2" data-spark-card="free">
        <div className="flex items-baseline gap-2">
          <span className="inline-block rounded-md bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">Free</span>
          <span className="text-sm font-bold text-gray-900">$0</span>
        </div>
        {usage && (
          <div className="space-y-1.5">
            <Meter label="Emails this month" used={usage.usage.emails_sent} limit={usage.limits.emails_per_month} />
            <Meter label="Contacts" used={usage.usage.contacts_count} limit={usage.limits.contacts_max} />
          </div>
        )}
        <p className="text-xs text-gray-600">{replyTo ? `Replies go to ${replyTo}.` : "Replies go to your own email address."}</p>
        <p className="text-xs text-gray-500"><span className="mr-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-bold text-gray-500">Paid plans</span>Conversations inbox and texting come with a paid plan.</p>
      </div>
    );
  }

  const breakdown = sparkPriceBreakdown(sub);
  const label = sparkPlanLabel(sub?.tier, sub?.volume || null);
  const [tierWord, volWord] = label.includes(", ") ? label.split(", ") : [label, null];
  return (
    <div className="mt-3 space-y-2" data-spark-card="paid">
      <div className="flex flex-wrap items-baseline gap-2">
        {tierWord && <span className="inline-block rounded-md bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">{tierWord}</span>}
        {volWord && <span className="text-xs text-gray-500">{volWord} volume</span>}
      </div>
      {sub && sub.monthly_usd > 0 && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {breakdown && <span className="text-xs text-gray-500">{breakdown}</span>}
          <span className="text-sm font-bold text-gray-900 tabular-nums">{money(sub.monthly_usd)}<span className="text-xs font-normal text-gray-500"> a month</span></span>
        </div>
      )}
      {usage && (
        <div className="space-y-1.5">
          <Meter label="Emails this month" used={usage.usage.emails_sent} limit={usage.limits.emails_per_month} />
          <Meter label="Contacts" used={usage.usage.contacts_count} limit={usage.limits.contacts_max} />
          {usage.limits.sms_per_month > 0 && <Meter label="Texts this month" used={usage.usage.sms_sent} limit={usage.limits.sms_per_month} />}
        </div>
      )}
    </div>
  );
}

export default SparkPlanCardDetails;
