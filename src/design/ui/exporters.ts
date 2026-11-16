/**
 * design/ui/exporters.ts — PNG, JPG and PDF from the engine's SVG, in the
 * browser (no server, no third party).
 *
 *   PNG / JPG  the SVG drawn on a canvas at a chosen scale (print: 300 dpi);
 *              pictures are inlined as data first so the canvas is not tainted.
 *   PDF        the SVG on a page of its real size, through the browser's print
 *              ("Save as PDF"): vector, so any resolution.
 */
import type { CompiledCanvas } from "../canvas";

/** A picture as data (so a canvas drawing it is not tainted); null when it cannot be read. */
export async function toDataUrl(src: string): Promise<string | null> {
  if (src.startsWith("data:")) return src;
  try {
    const r = await fetch(src, { mode: "cors" });
    if (!r.ok) return null;
    const b = await r.blob();
    return await new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(b);
    });
  } catch {
    return null;
  }
}

/** The SVG with every picture inlined (pictures that cannot be read are left as they are and named). */
export async function inlineImages(c: CompiledCanvas): Promise<{ svg: string; missing: string[] }> {
  let svg = c.svg;
  const missing: string[] = [];
  for (const src of c.images) {
    const data = await toDataUrl(src);
    if (data) svg = svg.split(`href="${src.replace(/&/g, "&amp;")}"`).join(`href="${data}"`);
    else missing.push(src);
  }
  return { svg, missing };
}

export async function rasterize(c: CompiledCanvas, scale: number, type: "image/png" | "image/jpeg", quality = 0.92): Promise<{ blob: Blob; missing: string[] }> {
  const { svg, missing } = await inlineImages(c);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("The design could not be drawn.")); img.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(c.width * scale);
    canvas.height = Math.round(c.height * scale);
    const g = canvas.getContext("2d")!;
    if (type === "image/jpeg") { g.fillStyle = "#ffffff"; g.fillRect(0, 0, canvas.width, canvas.height); }
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed."))), type, Math.max(0.1, Math.min(1, quality))));
    return { blob, missing };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Hand the person a file. */
export function saveBlob(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function printHtml(html: string) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(f);
  const d = f.contentDocument!;
  d.open(); d.write(html); d.close();
  setTimeout(() => { f.contentWindow?.focus(); f.contentWindow?.print(); setTimeout(() => f.remove(), 1000); }, 300);
}

export function svgBase64(svg: string): string {
  return btoa(unescape(encodeURIComponent(svg)));
}
