import React from 'react';
import { OLIVER_API_BASE } from '../../../../lib/oliverApi';

/**
 * The Shop's fee sentence on a plan surface (Brandon, 22 Oct 2026): the TOTAL
 * per sale at each ARION plan ("Pro: 2.9% + 45¢ per sale · Business: 2.9% +
 * 30¢ per sale"), from oliver-api's public /public/fees (shop.summary), with
 * "See full fee terms" to /fees, the only page that splits it into our fee and
 * Stripe's. Never our share here. Says nothing when the numbers cannot be read.
 * Gifts follow (gifts.summary, "Gifts, every plan: 2.9% + 35¢ per gift"): one
 * fee on every plan since 13 Nov 2026 (Brandon).
 */
export function ShopFeeTotals({ style }: { style?: React.CSSProperties }) {
  const [summary, setSummary] = React.useState<string | null>(null);
  const [gifts, setGifts] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true;
    fetch(`${OLIVER_API_BASE}/public/fees`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive) { setSummary(j?.data?.shop?.summary || null); setGifts(j?.data?.gifts?.summary || null); } })
      .catch(() => { /* the card still says what to buy */ });
    return () => { alive = false; };
  }, []);
  if (!summary) return null;
  return (
    <p data-shop-fee-totals style={{ margin: 0, fontSize: 13, color: '#475569', ...style }}>
      {summary}.{gifts ? ` ${gifts}.` : ''} <a href="/fees" target="_blank" rel="noopener" style={{ color: '#0369A1', fontWeight: 600 }}>See full fee terms</a>
    </p>
  );
}

export default ShopFeeTotals;
