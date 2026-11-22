/**
 * arion/sites/excludeMyVisits.ts - "Exclude this browser from my stats" (D-INSIGHTS-INTERNAL-TRAFFIC, 20 Nov 2026).
 *
 * The website's analytics check (arion-api lib/sitePublish/transforms.js analyticsGuard) reads ?ia_exclude=1
 * once, keeps ia_exclude=1 in localStorage on the website's own domain, and stops counting that browser;
 * ?ia_exclude=0 turns it off. The Portal only opens the live site with the flag; nothing is stored here.
 */
export const EXCLUDE_AVAILABLE_FROM = "2026-11-20T20:05:00Z";

export function excludeLink(publicUrl: string | null | undefined, on: boolean): string | null {
  const base = String(publicUrl || "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) return null;
  return `${base}/?ia_exclude=${on ? 1 : 0}`;
}

/** True when the version live now was published after the check was added (older ones never read the flag). */
export function liveHasExclude(publishedAt: string | null | undefined): boolean {
  if (!publishedAt) return false;
  const t = Date.parse(publishedAt);
  return Number.isFinite(t) && t >= Date.parse(EXCLUDE_AVAILABLE_FROM);
}
