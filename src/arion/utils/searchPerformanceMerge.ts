// The All view of SEO > Search Performance (ARION navigation, 22 Oct 2026):
// Google Search Console and Bing as one answer. Pure, so the test runner imports it.

export type Row = Record<string, any>;
const num = (v: any) => (v == null || v === '' || Number.isNaN(Number(v)) ? 0 : Number(v));
const posOf = (r: Row) => r.position ?? r.avgPosition ?? r.avg_position;

/**
 * Google + Bing as one answer (SEO > Search Performance, "All"): clicks and
 * impressions add up, click-through is worked out again from the totals, and
 * the average position is weighted by impressions. Rows with the same query,
 * page, date, device or country are added together.
 */
export function mergeSearchPerformance(google: Row | null, bing: Row | null): Row | null {
  if (!google && !bing) return null;
  if (!bing) return google;
  if (!google) return bing;
  const sumRows = (a: Row[] = [], b: Row[] = [], key: (r: Row) => string) => {
    const by = new Map<string, Row>();
    for (const r of [...a, ...b]) {
      const k = key(r);
      if (!k) continue;
      const cur = by.get(k) || { ...r, clicks: 0, impressions: 0, _posWeight: 0 };
      const imp = num(r.impressions);
      cur.clicks = num(cur.clicks) + num(r.clicks);
      cur.impressions = num(cur.impressions) + imp;
      if (posOf(r) != null) cur._posWeight = num(cur._posWeight) + num(posOf(r)) * (imp || 1);
      cur._posImp = num(cur._posImp) + (posOf(r) != null ? (imp || 1) : 0);
      by.set(k, cur);
    }
    return [...by.values()].map((r): Row => {
      const { _posWeight, _posImp, ...rest } = r;
      return {
        ...rest,
        ctr: rest.impressions > 0 ? (rest.clicks / rest.impressions) * 100 : 0,
        position: _posImp > 0 ? _posWeight / _posImp : null,
        avgPosition: undefined, avg_position: undefined,
      };
    }).sort((x, y) => num(y.clicks) - num(x.clicks) || num(y.impressions) - num(x.impressions));
  };
  const gs = google.summary || {}, bs = bing.summary || {};
  const impressions = num(gs.impressions) + num(bs.impressions);
  const clicks = num(gs.clicks) + num(bs.clicks);
  const gi = num(gs.impressions), bi = num(bs.impressions);
  const avgPosition = gi + bi > 0 && (gs.avgPosition != null || bs.avgPosition != null)
    ? (num(gs.avgPosition) * gi + num(bs.avgPosition) * bi) / (gi + bi)
    : null;
  const gb = google.breakdowns || {}, bb = bing.breakdowns || {};
  return {
    summary: { impressions, clicks, ctr: impressions > 0 ? (clicks / impressions) * 100 : 0, avgPosition },
    breakdowns: {
      queries: sumRows(gb.queries, bb.queries, (r) => String(r.query || '').toLowerCase()),
      pages: sumRows(gb.pages, bb.pages, (r) => String(r.page || r.url || '')),
      dates: sumRows(gb.dates, bb.dates, (r) => String(r.date || '')).sort((x, y) => String(x.date).localeCompare(String(y.date))),
      devices: sumRows(gb.devices, bb.devices, (r) => String(r.device || '').toUpperCase()),
      countries: sumRows(gb.countries, bb.countries, (r) => String(r.country || '').toUpperCase()),
    },
  };
}
