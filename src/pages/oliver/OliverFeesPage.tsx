// OliverFeesPage — standalone, fully transparent processing-fee breakdown.
//
// THIS page is the only place fee NUMBERS appear (Brandon, 21 Oct 2026:
// marketing surfaces say "OLIVER Payments — free. Fees apply on payments
// received." and link "See fees" here). Stripe's rate is shown as Stripe's,
// ours as ours, never blended into one number that reads as ours. Data is
// live from oliver-api GET /tier-limits/fees (lib/iaFee.js feeBreakdown).
// 18 Nov 2026 (Brandon, pricing v12.75): the rates are marketed ALL-IN. Each
// plan leads with the all-in rate per card payment (Stripe's inside), then our
// part and Stripe's part beside it. No plan has a cap, so the cap column and
// the cap words are gone.
import { useEffect, useState } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { tierDisplayName } from "../../lib/tierLabels";
import { BRAND } from "../../config/brand";
import { ourFeeCell, allInWords, type AllInFee } from "../../lib/publicFees";

interface FeeBreakdown {
  tier: string;
  allIn?: AllInFee;
  stripe: { percent: number; flat: number; note: string };
  ia: { percent: number; flat: number; cap: number | null; note: string };
  blendedCard: { percent: number; flat: number; label: string };
  feeTerms?: string;
}

// "lite" renders as "Payments" (free since 21 Oct 2026).
const tierLabel = (tier: string) => tierDisplayName("oliver", tier) || tier;

export function OliverFeesPage() {
  const { get, ready } = useOliverApi();
  const [rows, setRows] = useState<FeeBreakdown[]>([]);
  const [mine, setMine] = useState<FeeBreakdown | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        // useOliverApi.get already strips the { data: … } envelope
        // (oliverApi.ts:128). Reading res.data here returned undefined and
        // rendered an empty table — the page looked blank in production even
        // though the endpoint was fine. Kept tolerant of both shapes.
        const res = await get<FeeBreakdown[] | { data: FeeBreakdown[] }>("/tier-limits/fees");
        const list = Array.isArray(res) ? res : (res?.data ?? []);
        if (!cancelled) setRows(list);
        // Which row is THIS tenant on — so the table can mark "Your plan".
        const own = await get<FeeBreakdown>("/tier-limits/my-fees").catch(() => null);
        if (!cancelled && own) setMine(own);
      } catch (err) { if (!cancelled) setError(err); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [get, ready]);

  const money = (n: number) => `$${n.toFixed(2)}`;

  return (
    <OliverPageWrapper
      title="Processing fees"
      subtitle="What each card payment costs in all, plan by plan, and how it splits"
      error={error}
      loading={loading}
    >
      {rows.find((r) => r.tier === "lite")?.feeTerms && (
        <div className="card mb-4 border-l-4 border-l-[#FEC82C]" data-payments-fee-terms>
          <div className="px-4 py-3 text-sm text-slate-800">
            {rows.find((r) => r.tier === "lite")?.feeTerms}
          </div>
        </div>
      )}

      <div className="card mb-4">
        <div className="card-hdr">
          <div>
            <div className="card-ttl">How card processing is charged</div>
            <div className="card-sub">
              Each card payment you collect costs one rate in all. Inside it are
              Stripe's own card processing, charged by Stripe, and our part. No
              caps. Your plan's monthly price is on Plan &amp; Pricing.
            </div>
          </div>
        </div>
        <div className="px-4 pb-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600 border-b border-slate-200">
                <th className="py-2 pr-3 font-semibold">Plan</th>
                <th className="py-2 px-3 font-semibold">Per card payment, in all</th>
                <th className="py-2 px-3 font-semibold">Our part</th>
                <th className="py-2 pl-3 font-semibold">Stripe's part (charged by Stripe)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.tier}
                  className={`border-b border-slate-100 align-top ${
                    mine && r.tier === mine.tier ? "bg-sky-50/70" : ""
                  }`}
                >
                  <td className="py-3 pr-3 font-semibold text-slate-800">
                    {tierLabel(r.tier)}
                    {mine && r.tier === mine.tier && (
                      <span className="ml-2 inline-block px-2 py-0.5 rounded bg-[#1A7DB5] text-white text-[10px] font-semibold align-middle">
                        YOUR PLAN
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-800" data-fee-all-in>
                    <div className="font-semibold">{allInWords(r)}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    <div className="font-medium">{ourFeeCell(r.ia)}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{r.ia.note}</div>
                  </td>
                  <td className="py-3 pl-3 text-slate-700">
                    <div className="font-medium">{r.stripe.percent}% + {money(r.stripe.flat)}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{r.stripe.note}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {mine && (
        <div className="card mb-4">
          <div className="card-hdr">
            <div>
              <div className="card-ttl">What you pay today</div>
              <div className="card-sub">
                Your account is on the {tierLabel(mine.tier)} plan.
              </div>
            </div>
          </div>
          <div className="px-4 pb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded border-2 border-[#1A7DB5] p-3 bg-sky-50/50" data-fee-all-in-mine>
              <div className="text-[11px] uppercase tracking-wide text-[#1A7DB5]">
                Per card payment, in all
              </div>
              <div className="text-lg font-bold text-slate-800 mt-1">{allInWords(mine)}</div>
              <div className="text-[11px] text-slate-500 mt-1">No cap</div>
            </div>
            <div className="rounded border border-slate-200 p-3">
              <div className="text-[11px] uppercase tracking-wide text-slate-500">Our part</div>
              <div className="text-lg font-bold text-slate-800 mt-1">{ourFeeCell(mine.ia)}</div>
              <div className="text-[11px] text-slate-500 mt-1">{mine.ia.note}</div>
            </div>
            <div className="rounded border border-slate-200 p-3">
              <div className="text-[11px] uppercase tracking-wide text-slate-500">Stripe's part</div>
              <div className="text-lg font-bold text-slate-800 mt-1">
                {mine.stripe.percent}% + {money(mine.stripe.flat)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Stripe's standard US card rate, charged by Stripe, not by us</div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-hdr">
          <div>
            <div className="card-ttl">Fee terms</div>
            <div className="card-sub">How and when each portion is charged.</div>
          </div>
        </div>
        <div className="px-4 pb-4 text-xs text-slate-600 leading-relaxed space-y-3">
          <div>
            <div className="font-semibold text-slate-800 mb-1">Stripe processing fee</div>
            Charged by Stripe directly to your connected Stripe account at their
            standard US card rate, and deducted from each payment before payout.
            {BRAND.platformName} does not set, receive, or control this amount.
            Rates for non-US cards, currency conversion, chargebacks, and
            alternative payment methods are set by Stripe and may differ: see
            your Stripe dashboard for the authoritative schedule.
          </div>
          <div>
            <div className="font-semibold text-slate-800 mb-1">
              {BRAND.platformName} platform fee
            </div>
            Collected at the time the customer pays, as a Stripe Connect
            application fee on the same transaction: there is no separate
            invoice and nothing is billed to you later. There is no cap: the
            rate is the same on every payment, whatever its size. Plans with no
            platform fee are charged nothing on top of Stripe. A payment link
            keeps the rate in effect when it was sent.
          </div>
          <div>
            <div className="font-semibold text-slate-800 mb-1">Refunds and disputes</div>
            Refunding a payment returns the customer's money but does not
            return the processing fees already charged on it. Stripe's fee is
            governed by your Stripe agreement and is generally not returned on a
            refund, and Stripe may charge a separate dispute fee; those amounts
            are between you and Stripe. The {BRAND.platformName} platform fee
            on a refunded transaction is likewise retained.
          </div>
          <div>
            <div className="font-semibold text-slate-800 mb-1">Plan changes</div>
            The platform fee follows your current plan. If you change plans, the
            new rate applies to transactions processed from that point forward;
            transactions already completed are not repriced. This page always
            reflects the rate in effect for your account right now.
          </div>
          <div className="pt-1 border-t border-slate-100 text-slate-500">
            Founder and platform-owner accounts transact on the platform account
            directly and are charged no platform fee.
          </div>
        </div>
      </div>
    </OliverPageWrapper>
  );
}

export default OliverFeesPage;
