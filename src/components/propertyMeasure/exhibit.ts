/**
 * components/propertyMeasure/exhibit.ts — the measured map as a picture for the
 * proposal (Measure the property, 22 Oct 2026).
 *
 * The kept shapes are fitted into a 1000 × 640 view, the map tiles for that
 * view are drawn onto a canvas (both tile servers send CORS headers, so the
 * canvas stays readable), then each shape in its colour with its name and
 * measure, a key underneath, the address and the map's credit. Out comes a
 * JPEG data URL: the proposal PDF embeds only data: images, so the picture
 * travels inside the document.
 */
import type { LngLat, MeasuredShape } from "../../lib/propertyMeasure/geometry";
import { measureGeometry, measureWords, ringCentroid } from "../../lib/propertyMeasure/geometry";
import { TILE, boxMiddle, fitZoom, maxZoom, project, tileUrl, tilesFor, type TileSource } from "../../lib/propertyMeasure/mercator";
import { colourOf } from "./MeasureMap";

const W = 1000;
const MAP_H = 560;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    // The site sends no referrer (staticwebapp.config.json), and OpenStreetMap
    // refuses a tile without one, as does an Esri key limited to our address:
    // the exhibit picture asks the way the map's own tiles do (MeasureMap.tsx).
    img.referrerPolicy = "strict-origin-when-cross-origin";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * `onTile` hears each map tile the picture loaded ("z/x/y"), so Property Maps
 * counts the picture's tiles with the map's (lib/propertyMeasure/tileCounter.ts).
 */
export async function composeExhibit(opts: { tiles: TileSource; shapes: MeasuredShape[]; address: string; title?: string; onTile?: (key: string) => void }): Promise<string> {
  const kept = opts.shapes.filter((s) => s.kept !== false);
  const pts: LngLat[] = kept.flatMap((s) => (s.geometry.type === "Polygon" ? s.geometry.coordinates[0] : s.geometry.coordinates));
  const z = fitZoom(pts, W, MAP_H, 50, maxZoom(opts.tiles));
  const mid = boxMiddle(pts) || [0, 0];
  const [cx, cy] = project(mid, z);
  const left = cx - W / 2;
  const top = cy - MAP_H / 2;
  const listed = kept.filter((s) => s.kind !== "parcel");
  const keyRows = Math.ceil(listed.length / 2);
  const H = MAP_H + 36 + keyRows * 22 + 30;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#1f2937"; g.fillRect(0, 0, W, MAP_H);
  const tiles = tilesFor(left, top, W, MAP_H, z);
  const imgs = await Promise.all(tiles.map((t) => loadImage(tileUrl(opts.tiles, z, t.x, t.y))));
  tiles.forEach((t, i) => { if (imgs[i]) opts.onTile?.(`${z}/${t.x}/${t.y}`); });
  tiles.forEach((t, i) => { const im = imgs[i]; if (im) g.drawImage(im, t.px, t.py, TILE, TILE); });
  const sp = (p: LngLat) => { const [x, y] = project(p, z); return [x - left, y - top] as const; };

  for (const s of kept) {
    const c = colourOf(s.kind);
    g.beginPath();
    if (s.geometry.type === "Polygon") {
      for (const ring of s.geometry.coordinates) ring.forEach((p, i) => { const [x, y] = sp(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath();
      if (s.kind !== "parcel") { g.globalAlpha = 0.33; g.fillStyle = c; g.fill("evenodd"); g.globalAlpha = 1; }
      g.setLineDash(s.kind === "parcel" ? [10, 6] : []);
      g.lineWidth = 2.5;
    } else {
      s.geometry.coordinates.forEach((p, i) => { const [x, y] = sp(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.setLineDash([]); g.lineWidth = 5;
    }
    g.strokeStyle = c; g.stroke();
  }
  g.setLineDash([]);
  g.font = "bold 13px Arial"; g.textAlign = "center";
  listed.forEach((s) => {
    const m = s.geometry.type === "Polygon" ? ringCentroid(s.geometry.coordinates[0]) : s.geometry.coordinates[Math.floor(s.geometry.coordinates.length / 2)];
    if (!m) return;
    const [x, y] = sp(m);
    const meas = measureGeometry(s.geometry);
    const short = meas.kind === "area" ? `${meas.sq_ft.toLocaleString("en-US")} sq ft` : meas.kind === "length" ? `${meas.linear_ft.toLocaleString("en-US")} ft` : "";
    for (const [text, dy] of [[s.name, 0], [short, 15]] as const) {
      g.lineWidth = 4; g.strokeStyle = "#000"; g.strokeText(text, x, y + dy);
      g.fillStyle = "#fff"; g.fillText(text, x, y + dy);
    }
  });
  // The key, on white: the last row of tiles runs past the map's foot and must not show under it.
  g.fillStyle = "#ffffff"; g.fillRect(0, MAP_H, W, H - MAP_H);
  g.textAlign = "left";
  g.fillStyle = "#0B1C24"; g.font = "bold 15px Arial";
  g.fillText(opts.title || `Measured: ${opts.address}`, 16, MAP_H + 24);
  g.font = "13px Arial";
  listed.forEach((s, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const x = 16 + col * (W / 2); const y = MAP_H + 48 + row * 22;
    g.fillStyle = colourOf(s.kind); g.fillRect(x, y - 11, 14, 14);
    g.fillStyle = "#0B1C24"; g.fillText(`${s.name}: ${measureWords(measureGeometry(s.geometry))}`, x + 22, y);
  });
  g.fillStyle = "#5A7A8A"; g.font = "11px Arial";
  g.fillText(`Measured from above; figures are estimates for quoting. Map ${opts.tiles.attribution}.`, 16, H - 10);
  try {
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    // A tile server that dropped its CORS header taints the canvas: draw without the tiles.
    throw new Error("The map picture could not be made from these tiles. Try again, or add the measurements without the picture.");
  }
}
