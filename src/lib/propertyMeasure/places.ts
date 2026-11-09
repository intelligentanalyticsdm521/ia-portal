// src/lib/propertyMeasure/places.ts — the address matches Measure lists.
//
// 3 Nov 2026 (clicked on production): "3800 Merle Hay Rd, Des Moines, IA"
// listed "Merle Hay Mall, 3800 Merle Hay Road, Des Moines, IA 50310" three
// times, because the geocoder answers once per mapped building at the same
// address. Rows that read the same are one choice to the person picking, so
// the list keeps the first of each.

/** One row per label and county, first one kept, order unchanged. PURE. */
export function uniquePlaces<T extends { label?: string | null; county?: string | null; state?: string | null }>(list: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const p of Array.isArray(list) ? list : []) {
    const key = [p?.label, p?.county, p?.state].map((x) => String(x ?? "").trim().toLowerCase().replace(/\s+/g, " ")).join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}
