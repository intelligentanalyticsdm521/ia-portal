/**
 * design/effects.ts — the speed cost of effects and animations, and the page
 * weight readout (scope: "a speed-cost estimate for effects and animations").
 *
 * Plain arithmetic on the document and the compiled page, no network:
 *
 *   · an entrance effect on the first screen holds the element back for its
 *     delay + duration, which is what Largest Contentful Paint waits for if
 *     that element is the biggest thing on screen;
 *   · a scroll effect costs nothing to load (CSS view timeline) and plays in
 *     Chromium browsers only;
 *   · embeds (video, map) cost their third-party weight when they load; ours
 *     load only when reached (map) or played (video facade);
 *   · raw HTML is unknown: we cannot see inside it;
 *   · a picture without width and height can shift the layout;
 *   · an ambient effect (15 Nov 2026) is a few hundred bytes of CSS and never
 *     holds the page back, but all except Float repaint while they play.
 */
import { regionsFor } from "./siteParts";
import type { CompiledPage } from "./compile";
import { ambientCss, AMBIENT_KEYFRAMES, type AmbientHost } from "./tokens";
import type { DesignDoc, DesignSite, Section, StyleSet } from "./schema";

export interface EffectCost {
  id: string;
  what: string;
  /** Bytes this adds to the page as shipped. */
  bytes: number;
  /** Milliseconds it can add to the first meaningful paint (LCP). */
  lcpMs: number;
  /** Can it move things on screen after they appear? */
  shift: boolean;
  /** Bytes fetched later from someone else's server, when it loads. */
  laterBytes?: number;
  advice: string;
  /** An ambient effect's cost (Motion effects > Ambient effect), not the entrance effect's. */
  ambient?: boolean;
  /** Does it repaint the element for as long as it plays (it costs a little battery, never load time)? */
  repaints?: boolean;
}

/** Third-party weights, measured once (Oct 2026) and rounded. */
const EMBED_LATER: Record<string, number> = {
  video: 600_000, // YouTube's player once someone presses play
  map: 450_000, // Google Maps embed
};

function animCost(id: string, style: StyleSet | undefined, firstScreen: boolean): EffectCost | null {
  const a = style?.animation;
  if (!a) return null;
  const dur = typeof a.duration === "number" ? a.duration : 600;
  const delay = typeof a.delay === "number" ? a.delay : 0;
  const bytes = 160 + (a.trigger === "scroll" ? 120 : 0);
  if (a.trigger === "scroll") {
    return { id, what: `"${a.name}" as it scrolls into view`, bytes, lcpMs: 0, shift: false, advice: "Free to load. Plays in Chrome and Edge; other browsers show it at once." };
  }
  const lcp = firstScreen ? delay + dur : 0;
  return {
    id, what: `"${a.name}" on page load (${dur} ms${delay ? ` after ${delay} ms` : ""})`, bytes, lcpMs: lcp, shift: false,
    advice: firstScreen
      ? `On the first screen this can hold the main content back ${lcp} ms. Use it further down the page, or switch to "as it scrolls into view".`
      : "Below the first screen it plays before anyone scrolls there; consider \"as it scrolls into view\".",
  };
}

const AMBIENT_WHAT: Record<string, string> = { shimmer: "Shimmer", sheen: "Sheen", glow: "Glow pulse", ring: "Ring", float: "Float", drift: "Gradient drift", light: "Moving light", shine: "Border shine", aurora: "Aurora" };
/** Moved with transform and opacity only (Float on the element, the others on a layer of their own): the browser moves them without repainting. */
const NO_REPAINT = new Set(["float", "light", "ring", "sheen", "aurora"]);

/** An ambient effect: CSS only, so nothing to download and no wait for the first paint; Float, Moving light, Ring and Sheen move on the compositor. */
function ambientCost(id: string, style: StyleSet | undefined, host: AmbientHost = "widget"): EffectCost | null {
  const a = style?.ambient;
  const css = ambientCss(`.d-${id}`, style, host);
  if (!a || !css) return null;
  const repaints = !NO_REPAINT.has(a.name);
  return {
    id, what: `${AMBIENT_WHAT[a.name] ?? a.name} (${a.strength === "bold" ? "bold" : "subtle"}), all the time`,
    bytes: css.css.length + (AMBIENT_KEYFRAMES[css.keyframe]?.length ?? 0), lcpMs: 0, shift: false, ambient: true, repaints,
    advice: repaints
      ? "Free to load and never moves the layout. It repaints while it plays, so keep it to a few bold accents. Stops for people who ask for less motion."
      : "Free to load and never moves the layout; the browser moves it without repainting. Stops for people who ask for less motion.",
  };
}

export function effectCosts(doc: DesignDoc, page: CompiledPage, site?: DesignSite, foldSections = 1): EffectCost[] {
  const out: EffectCost[] = [];
  const visit = (sections: Section[], fold: (i: number) => boolean) => {
    sections.forEach((s, i) => {
      const f = fold(i);
      const sc = animCost(s.id, s.style, f);
      if (sc) out.push(sc);
      const sa = ambientCost(s.id, s.style, "section");
      if (sa) out.push(sa);
      s.columns.forEach((c) => {
        const cc = animCost(c.id, c.style, f);
        if (cc) out.push(cc);
        const ca = ambientCost(c.id, c.style, "column");
        if (ca) out.push(ca);
        c.widgets.forEach((w) => {
          const wc = animCost(w.id, w.style, f);
          if (wc) out.push(wc);
          const wa = ambientCost(w.id, w.style);
          if (wa) out.push(wa);
          if (w.type === "video" || w.type === "map") {
            out.push({
              id: w.id, what: w.type === "video" ? "Video" : "Map", bytes: w.type === "video" ? 700 : 300, lcpMs: 0, shift: false,
              laterBytes: EMBED_LATER[w.type],
              advice: w.type === "video" ? "Shows a picture; the player loads only when pressed." : "Loads from Google only when someone scrolls to it.",
            });
          }
          if (w.type === "carousel") out.push({ id: w.id, what: "Carousel", bytes: 0, lcpMs: 0, shift: false, advice: "Built with CSS scroll-snap: no slider script." });
          if (w.type === "flip-box") out.push({ id: w.id, what: "Flip box", bytes: 0, lcpMs: 0, shift: false, advice: "A CSS flip on hover and focus." });
        });
      });
    });
  };
  // The header and footer this page gets (design/siteParts.ts).
  const reg = site ? regionsFor(site, doc) : null;
  visit(reg?.header?.sections ?? [], () => true);
  visit(doc.sections, (i) => i < foldSections);
  visit(reg?.footer?.sections ?? [], () => false);
  for (const n of page.notes) {
    if (n.kind === "raw-html") out.push({ id: n.detail.split(":")[0], what: "Raw HTML", bytes: Number(/(\d+) characters/.exec(n.detail)?.[1] ?? 0), lcpMs: 0, shift: true, advice: "Your own code: we cannot see what it loads. Check it with the speed test." });
    if (n.kind === "image-no-size") out.push({ id: n.detail, what: "A picture without its size", bytes: 0, lcpMs: 0, shift: true, advice: "Pick it again from the media library so its width and height are known." });
  }
  return out;
}

export interface WeightReadout {
  htmlKb: number;
  cssKb: number;
  criticalKb: number;
  jsKb: number;
  totalKb: number;
  requests: number;
  images: number;
  effectsKb: number;
  lcpMs: number;
  shiftRisks: number;
  laterKb: number;
  /** "light" under 50 KB before pictures, "medium" under 120, else "heavy". */
  verdict: "light" | "medium" | "heavy";
}

const kb = (b: number) => Math.round((b / 1024) * 10) / 10;

export function weightReadout(page: CompiledPage, costs: EffectCost[]): WeightReadout {
  const w = page.weight;
  const total = w.totalBytes;
  return {
    htmlKb: kb(w.htmlBytes - w.criticalCssBytes),
    cssKb: kb(w.criticalCssBytes + w.cssFileBytes),
    criticalKb: kb(w.criticalCssBytes),
    jsKb: kb(w.jsBytes),
    totalKb: kb(total),
    requests: w.requests,
    images: w.images,
    effectsKb: kb(costs.reduce((a, c) => a + c.bytes, 0)),
    lcpMs: costs.reduce((a, c) => Math.max(a, c.lcpMs), 0),
    shiftRisks: costs.filter((c) => c.shift).length,
    laterKb: kb(costs.reduce((a, c) => a + (c.laterBytes ?? 0), 0)),
    verdict: total < 50 * 1024 ? "light" : total < 120 * 1024 ? "medium" : "heavy",
  };
}
