/**
 * lib/propertyMeasure/mercator.ts — the map's arithmetic (Measure the property,
 * 22 Oct 2026). PURE. Web Mercator "world pixels" at a zoom: the world is
 * 256 × 2^zoom pixels square, x east from the antimeridian, y south from the
 * top. One tile is 256 × 256. No map library: the measuring map is a few tiles
 * and an SVG, and the same arithmetic draws the exhibit picture.
 */
import type { LngLat } from "./geometry";

export const TILE = 256;

export interface TileSource {
  provider: "esri" | "mapbox" | "osm";
  token?: string | null;
  attribution: string;
}

export function worldSize(zoom: number): number {
  return TILE * 2 ** zoom;
}

/** [lon, lat] → world pixels at `zoom`. */
export function project([lon, lat]: LngLat, zoom: number): [number, number] {
  const s = worldSize(zoom);
  const sin = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return [((lon + 180) / 360) * s, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s];
}

/** World pixels at `zoom` → [lon, lat]. */
export function unproject([x, y]: [number, number], zoom: number): LngLat {
  const s = worldSize(zoom);
  const lon = (x / s) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / s;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [lon, lat];
}

/**
 * The tile picture's address. Esri World Imagery when an ArcGIS Location
 * Platform key is set (Google is out: its terms forbid tracing outlines from
 * its satellite map, 2 Nov 2026), else Mapbox satellite with a public token,
 * else OpenStreetMap. Esri's tile path is zoom/row/column (y before x).
 */
export function tileUrl(src: TileSource, z: number, x: number, y: number): string {
  const n = 2 ** z;
  const xx = ((x % n) + n) % n;
  if (src.provider === "esri" && src.token) {
    return `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${xx}?token=${encodeURIComponent(src.token)}`;
  }
  if (src.provider === "mapbox" && src.token) {
    return `https://api.mapbox.com/v4/mapbox.satellite/${z}/${xx}/${y}@2x.jpg90?access_token=${encodeURIComponent(src.token)}`;
  }
  return `https://tile.openstreetmap.org/${z}/${xx}/${y}.png`;
}

/** The deepest zoom each source draws. */
export function maxZoom(src: TileSource): number {
  return src.provider === "mapbox" ? 20 : 19;
}

/** The tiles covering a view of `w` × `h` pixels whose top-left is world pixel (left, top). */
export function tilesFor(left: number, top: number, w: number, h: number, zoom: number) {
  const out: Array<{ x: number; y: number; px: number; py: number }> = [];
  const n = 2 ** zoom;
  const x0 = Math.floor(left / TILE);
  const y0 = Math.floor(top / TILE);
  const x1 = Math.floor((left + w) / TILE);
  const y1 = Math.floor((top + h) / TILE);
  for (let y = Math.max(0, y0); y <= Math.min(n - 1, y1); y++) {
    for (let x = x0; x <= x1; x++) out.push({ x, y, px: x * TILE - left, py: y * TILE - top });
  }
  return out;
}

/** The deepest zoom at which every point fits in `w` × `h` with `pad` pixels to spare. */
export function fitZoom(points: LngLat[], w: number, h: number, pad = 40, max = 19): number {
  if (!points.length) return Math.min(max, 18);
  for (let z = max; z >= 1; z--) {
    const xs = points.map((p) => project(p, z)[0]);
    const ys = points.map((p) => project(p, z)[1]);
    if (Math.max(...xs) - Math.min(...xs) <= w - pad * 2 && Math.max(...ys) - Math.min(...ys) <= h - pad * 2) return z;
  }
  return 1;
}

/** The middle of a set of points (of their box), for centring a view. */
export function boxMiddle(points: LngLat[]): LngLat | null {
  if (!points.length) return null;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}
