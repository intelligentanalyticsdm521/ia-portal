// lib/sparkUsageRefresh.ts - "SPARK's usage changed, read it again" (D-USAGE-STRIP-STALE-AFTER-SAVE,
// 17 Nov 2026). The usage strip at the top of every SPARK page (components/spark/UsageChip.tsx,
// "CONTACTS n / 500") and the contacts banner (SparkCapacityBanner) read LUMEN /api/v1/usage once when
// the page opens, so after New contact > Save contact the strip kept the old number until a reload
// (found clicking the Plan limits walk on DEV, Walk PL SPARK Free 395). A page that adds or removes
// contacts calls refreshSparkUsage(); every reader subscribed here reads /api/v1/usage again. PURE (no
// React): a counter and its listeners.

type Listener = () => void;
let version = 0;
const listeners = new Set<Listener>();

/** Ask every usage reader on the page to read /api/v1/usage again. */
export function refreshSparkUsage(): void {
  version += 1;
  listeners.forEach((l) => l());
}

/** The number of refreshes asked so far (a hook's dependency). */
export function sparkUsageVersion(): number {
  return version;
}

export function subscribeSparkUsage(l: Listener): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
