/**
 * design/ui/textMeasure.ts — the browser's own text measuring for the canvas
 * modes (parity spec item 22, K14): words on a canvas break where the drawn
 * font does, not where an estimate guesses. The compiler stays pure; only the
 * builder and its downloads hand this in.
 */
import { useEffect, useState } from "react";
import type { TextMeasure } from "../canvas";

let ctx2d: CanvasRenderingContext2D | null | undefined;
const cache = new Map<string, number>();

/** A measure backed by a 2D canvas, or undefined where there is none (the server, tests). */
export function browserMeasure(): TextMeasure | undefined {
  if (typeof document === "undefined") return undefined;
  if (ctx2d === undefined) {
    try { ctx2d = document.createElement("canvas").getContext("2d"); } catch { ctx2d = null; }
  }
  const c = ctx2d;
  if (!c) return undefined;
  return (text, f) => {
    const font = `${f.weight} ${f.size}px ${f.family}`;
    const key = `${font}|${text}`;
    let v = cache.get(key);
    if (v === undefined) { c.font = font; v = c.measureText(text).width; cache.set(key, v); }
    return v;
  };
}

/** A number that goes up each time the page finishes loading fonts, so the canvas re-wraps in the real font. */
export function useFontsLoaded(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const fonts = typeof document !== "undefined" ? (document as Document & { fonts?: FontFaceSet }).fonts : undefined;
    if (!fonts) return;
    let alive = true;
    const bump = () => { if (!alive) return; cache.clear(); setN((x) => x + 1); };
    void fonts.ready.then(bump);
    fonts.addEventListener?.("loadingdone", bump);
    return () => { alive = false; fonts.removeEventListener?.("loadingdone", bump); };
  }, []);
  return n;
}
