// design/speedWords.ts - Website Studio's page speed in plain words (RR-a1.1 and RR-a1.3, design decisions
// 28 Nov 2026). The numbers come from design/effects.ts weightReadout; this file only words them, so the
// compiler arion-api runs (scripts/build-server-publish.mjs) is unchanged by it.
import type { WeightReadout } from "./effects";
/**
 * RR-a1.1 (design decisions 28 Nov 2026): Website Studio's top bar shows the same light in plain words,
 * never the build numbers. The numbers stay one click deeper (RR-a1.3: page settings > Advanced >
 * Page speed details). Document Studio keeps its numbers until Brandon answers RR-a1.2.
 */
export const SPEED_WORDS: Readonly<Record<WeightReadout["verdict"], string>> = Object.freeze({
  light: "Loads fast",
  medium: "Getting heavy",
  heavy: "Slow to load",
});
export const SPEED_DETAILS_TITLE = "Page speed details";

/** The seven page-weight rows (label, value), in the order the panel shows them. PURE. */
export function weightRows(w: WeightReadout): Array<[string, string]> {
  return [
    ["Page (HTML)", `${w.htmlKb} KB`],
    ["CSS", `${w.cssKb} KB (${w.criticalKb} KB inline for the first screen)`],
    ["Script", w.jsKb ? `${w.jsKb} KB` : "none"],
    ["Total before pictures", `${w.totalKb} KB`],
    ["Requests before pictures", String(w.requests)],
    ["Pictures", String(w.images)],
    ["Loaded later by embeds", w.laterKb ? `${w.laterKb} KB` : "none"],
  ];
}

/** The chip's hover words: what the light means and where the numbers are. PURE. */
export function speedChipTitle(w: WeightReadout): string {
  return `${SPEED_WORDS[w.verdict]}: ${w.totalKb} KB before pictures. Green is fast on a phone, amber is getting heavy, red is slow. The numbers are in this page's settings, Advanced, ${SPEED_DETAILS_TITLE}.`;
}
