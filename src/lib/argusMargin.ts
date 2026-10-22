// lib/argusMargin.ts — the founder margin page's words for numbers (22 Oct
// 2026, the real-cost peg). Pure, so node --test reads them
// (test/argus-margin-page.test.mjs).

export function money(n: number | null | undefined, digits = 4): string {
  return n == null || !Number.isFinite(n) ? "—" : `$${n.toFixed(digits)}`;
}

export function pct(n: number | null | undefined): string {
  return n == null || !Number.isFinite(n) ? "—" : `${(n * 100).toFixed(1)}%`;
}

/** Red under the floor, amber under the aim, green at or above it. */
export function marginTone(n: number | null | undefined, floor = 0.5, aim = 0.6): string {
  if (n == null || !Number.isFinite(n)) return "text-slate-400";
  return n < floor ? "text-red-700" : n < aim ? "text-amber-700" : "text-emerald-700";
}
