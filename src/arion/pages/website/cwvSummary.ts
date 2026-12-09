// Core Web Vitals summary counts that agree with their source (Codex phone regrade, 9 Dec 2026).
// A lab speed test cannot measure INP (Interaction to Next Paint): it needs real Chrome visitors.
// When Google's real-visitor answer says so, the summary counts only the metrics that were measured
// and names the missing one, instead of saying "all 3 pass".

export type CwvMetric = { key: string; label: string; value: number | null };

export function inpNeedsVisitors(cwv: any): boolean {
  if (!cwv || cwv.status !== 'ok') return false;
  return cwv.source === 'lab' && cwv.metrics?.inp?.p75 == null;
}

export function cwvCounts(
  metrics: CwvMetric[],
  band: (key: string, v: number | null) => string,
  cwv: any,
) {
  const skipInp = inpNeedsVisitors(cwv);
  const counted = metrics.filter((m) => m.value != null && !(skipInp && m.key === 'inp'));
  const goodCount = counted.filter((m) => band(m.key, m.value) === 'Good').length;
  const measuredCount = counted.length;
  return {
    goodCount,
    measuredCount,
    totalCount: metrics.length,
    missingNote: skipInp ? 'INP needs real visitors' : '',
    skipInp,
  };
}
