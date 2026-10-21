// "Your subscriptions" on Settings > Plan & Pricing: every subscription the
// business has had, active and cancelled (Brandon, 20 Oct 2026: "They should
// be able to see their full history of subscriptions"). Wording in
// lib/subscriptionHistory.ts; rows from oliver-api GET /billing/subscriptions.
import {
  periodLine, priceLine, sortHistory, stateWord,
  type HistoryState, type SubscriptionHistoryRow,
} from "../lib/subscriptionHistory";

const BADGE: Record<HistoryState, string> = {
  active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  ending: "bg-amber-50 text-amber-700 border border-amber-200",
  past_due: "bg-red-50 text-red-700 border border-red-200",
  unpaid: "bg-red-50 text-red-700 border border-red-200",
  payment_incomplete: "bg-amber-50 text-amber-700 border border-amber-200",
  paused: "bg-amber-50 text-amber-700 border border-amber-200",
  ended: "bg-gray-100 text-gray-600 border border-gray-200",
  other: "bg-gray-100 text-gray-600 border border-gray-200",
};

export function SubscriptionHistoryList({ rows, loading }: { rows: SubscriptionHistoryRow[] | undefined; loading: boolean }) {
  if (loading) return null;
  const list = sortHistory(rows || []);
  if (!list.length) {
    return (
      <div className="mt-3 rounded-md border bg-gray-50 p-4 text-sm text-gray-600" data-subscription-history="empty">
        No subscriptions yet.
      </div>
    );
  }
  return (
    <ul className="mt-3 divide-y rounded-lg border bg-white" data-subscription-history="list">
      {list.map((r) => (
        <li key={r.subscription_id} className="p-4" data-subscription-row={r.state}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-sm font-semibold text-gray-900">{priceLine(r)}</div>
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${BADGE[r.state] || BADGE.other}`}>
              {stateWord(r.state)}
            </span>
          </div>
          {periodLine(r) && <div className="mt-0.5 text-xs text-gray-500">{periodLine(r)}</div>}
          {r.products.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {r.products.map((p) => (
                <span key={p} className="inline-block rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700">{p}</span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default SubscriptionHistoryList;
