/**
 * lib/propertyMeasure/geometry.ts — how big a drawn shape is, and the quote
 * line it becomes (Measure the property, SPARK Sales Authority; Brandon,
 * 22 Oct 2026). PURE.
 *
 * MIRRORS oliver-api lib/propertyMeasure/geometry.js and shapes.js
 * (lineForShape); both suites run test/fixtures/property-measure-cases.json,
 * which is byte-identical in the two repos, so the number on the map is the
 * number the API saves and the number on the quote. Points are
 * [longitude, latitude].
 */

export type LngLat = [number, number];
export type Geometry =
  | { type: "Polygon"; coordinates: LngLat[][] }
  | { type: "LineString"; coordinates: LngLat[] };
export type Measure =
  | { kind: "area"; sq_ft: number; acres: number }
  | { kind: "length"; linear_ft: number }
  | { kind: "none" };
export type Unit = "sq_ft" | "acres" | "linear_ft";

const WGS84_RADIUS_M = 6378137;
const MEAN_RADIUS_M = 6371008.8;
export const SQ_FT_PER_SQ_M = 10.763910416709722;
export const FT_PER_M = 1 / 0.3048;
export const SQ_FT_PER_ACRE = 43560;
export const UNITS: Record<Unit, string> = { sq_ft: "sq ft", acres: "acres", linear_ft: "linear ft" };

const rad = (d: number) => (Number(d) * Math.PI) / 180;
const okPts = (r: unknown): LngLat[] => (Array.isArray(r) ? (r as LngLat[]).filter((p) => Array.isArray(p) && p.length >= 2) : []);

export function ringAreaSqM(ring: LngLat[]): number {
  const pts = okPts(ring);
  const n0 = pts.length;
  if (n0 < 3) return 0;
  const closed = pts[0][0] === pts[n0 - 1][0] && pts[0][1] === pts[n0 - 1][1];
  const p = closed ? pts.slice(0, -1) : pts;
  const n = p.length;
  if (n < 3) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const lower = p[(i + n - 1) % n];
    const middle = p[i];
    const upper = p[(i + 1) % n];
    total += (rad(upper[0]) - rad(lower[0])) * Math.sin(rad(middle[1]));
  }
  return Math.abs((total * WGS84_RADIUS_M * WGS84_RADIUS_M) / 2);
}

export function polygonAreaSqM(rings: LngLat[][]): number {
  if (!Array.isArray(rings) || !rings.length) return 0;
  const [outer, ...holes] = rings;
  return Math.max(0, ringAreaSqM(outer) - holes.reduce((s, h) => s + ringAreaSqM(h), 0));
}

export function lineLengthM(points: LngLat[]): number {
  const p = okPts(points);
  let total = 0;
  for (let i = 1; i < p.length; i++) {
    const [lon1, lat1] = p[i - 1];
    const [lon2, lat2] = p[i];
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    total += 2 * MEAN_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  return total;
}

export function measureGeometry(geometry: Geometry | null | undefined): Measure {
  if (geometry?.type === "Polygon") {
    const sqFt = polygonAreaSqM(geometry.coordinates) * SQ_FT_PER_SQ_M;
    return { kind: "area", sq_ft: Math.round(sqFt), acres: Math.round((sqFt / SQ_FT_PER_ACRE) * 100) / 100 };
  }
  if (geometry?.type === "LineString") {
    return { kind: "length", linear_ft: Math.round(lineLengthM(geometry.coordinates) * FT_PER_M) };
  }
  return { kind: "none" };
}

export function quantityIn(geometry: Geometry, unit: Unit): number | null {
  const m = measureGeometry(geometry);
  if (m.kind === "area" && unit === "sq_ft") return m.sq_ft;
  if (m.kind === "area" && unit === "acres") return m.acres;
  if (m.kind === "length" && unit === "linear_ft") return m.linear_ft;
  return null;
}

export function defaultUnit(geometry: Geometry | null | undefined): Unit {
  return geometry?.type === "LineString" ? "linear_ft" : "sq_ft";
}

/** The words a measure prints: "42,300 sq ft (0.97 acres)" or "310 linear ft". */
export function measureWords(m: Measure): string {
  if (m.kind === "area") return `${m.sq_ft.toLocaleString("en-US")} sq ft (${m.acres.toLocaleString("en-US")} acres)`;
  if (m.kind === "length") return `${m.linear_ft.toLocaleString("en-US")} linear ft`;
  return "";
}

/** The pricing types; each is the line's cadence in the proposal's money model. */
export const PRICING_TYPES: Record<string, { label: string; cadence: string | null }> = {
  once: { label: "One time", cadence: null },
  per_push: { label: "Per push", cadence: "per push" },
  per_inch: { label: "Per inch", cadence: "per inch" },
  per_visit: { label: "Per visit", cadence: "per visit" },
  per_application: { label: "Per application", cadence: "per application" },
  per_month: { label: "Per month", cadence: "per month" },
  seasonal: { label: "Per season", cadence: "per season" },
};

export interface ShapePricing {
  unit: Unit;
  rate: number | null;
  pricing_type: string;
  offering_id?: string | null;
  price_id?: string | null;
  /** The rate is per this many units (a rate "per 1,000 sq ft" has per = 1000). */
  per: number;
}

export interface MeasuredShape {
  id: string;
  name: string;
  kind: string;
  source: string;
  kept: boolean;
  geometry: Geometry;
  measure?: Measure;
  pricing?: ShapePricing | null;
  on_lot?: boolean | null;
}

export interface MeasuredLine {
  name: string;
  quantity: number;
  unit_price: number;
  unit_label: string;
  cadence: string | null;
  offering_id: string | null;
  price_id: string | null;
  measured: { quantity: number; unit: Unit };
}

/** Is a rate whole cents? */
const inCents = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

/** A kept shape → its quote line (oliver-api shapes.js lineForShape). PURE. */
export function lineForShape(shape: MeasuredShape | null | undefined): MeasuredLine | null {
  if (!shape || shape.kept === false) return null;
  const pr: ShapePricing = shape.pricing || { unit: defaultUnit(shape.geometry), rate: null, pricing_type: "once", per: 1 };
  const q = quantityIn(shape.geometry, pr.unit);
  if (q === null) return null;
  let per = pr.per > 0 ? pr.per : 1;
  let rate = pr.rate ?? 0;
  // OLIVER's money columns hold whole cents (oliver.quote_line_item.unit_price is
  // DECIMAL(18,2)), so a rate finer than a cent ($0.004 a sq ft) would be cut to
  // $0.00 when an accepted proposal becomes a quote. Such a rate goes on the line
  // per 1,000 units instead ($4.00 per 1,000 sq ft): the same money, in cents.
  if (!inCents(rate) && inCents(rate * 1000)) { rate = Math.round(rate * 1000 * 100) / 100; per *= 1000; }
  const quantity = Math.round((q / per) * 1000) / 1000;
  const type = PRICING_TYPES[pr.pricing_type] || PRICING_TYPES.once;
  const unitWords = per === 1 ? `per ${UNITS[pr.unit].replace(/s$/, "")}` : `per ${per.toLocaleString("en-US")} ${UNITS[pr.unit]}`;
  return {
    name: shape.name,
    quantity,
    unit_price: rate,
    unit_label: `${unitWords} (${q.toLocaleString("en-US")} ${UNITS[pr.unit]} measured)`,
    cadence: type.cadence,
    offering_id: pr.offering_id || null,
    price_id: pr.price_id || null,
    measured: { quantity: q, unit: pr.unit },
  };
}

export function ringCentroid(ring: LngLat[]): LngLat | null {
  const pts = okPts(ring);
  if (!pts.length) return null;
  const closed = pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
  const p = closed ? pts.slice(0, -1) : pts;
  return [p.reduce((s, x) => s + x[0], 0) / p.length, p.reduce((s, x) => s + x[1], 0) / p.length];
}
