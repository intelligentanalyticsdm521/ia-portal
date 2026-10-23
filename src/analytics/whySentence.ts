// whySentence.ts — the one plain sentence on what moved a score.
//
// Brandon, 1 Oct 2026, on the monthly Insights review email: "this is the style
// of the analytics I'd like to show in our actual insights... Just show the
// scores then get to the reports." The email's sentence is LUMEN's
// services/insightsReview/why.js; this is the same logic, word for word, so an
// area card, an area page and the email say the same thing about the same month
// (SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23). The movers come from the
// Portal's own ranking rule (insightGen.rankMovers).
//
// No number appears in a sentence. A data point whose label names a vendor
// ("Bing Clicks", "WordPress Core Behind") is never named; the next mover is.
import type { Mover } from "./insightGen";

export const VENDOR_WORDS = /\b(Bing|Google|WordPress|Rank\s?Math|SE\s?Ranking|Facebook|Instagram|Meta|Yelp|LiteSpeed|Stripe|QuickBooks|Microsoft|Azure)\b/i;

const namesNoVendor = (m: Mover) => !VENDOR_WORDS.test(String(m.label || ""));

export function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] || "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

const said = (m: Mover) => `${m.label} ${m.verb}`;

/** "Bounce Rate rose and Sessions fell", or "Keywords in Top 10 and Keywords in Top 3 rose". */
function saidAll(list: Mover[]): string {
  if (list.length > 1 && list.every((m) => m.verb === list[0].verb)) {
    return `${joinAnd(list.map((m) => m.label))} ${list[0].verb}`;
  }
  return joinAnd(list.map(said));
}

export interface WhySentence {
  text: string;
  /** Data-point keys named as the cause. */
  drivers: string[];
  /** The data point that moved the other way, if one is named. */
  counter: string | null;
}

/**
 * @param delta  the score change the sentence explains (points; null = nothing to compare with)
 * @param movers from insightGen.rankMovers
 */
export function productWhy(
  delta: number | null,
  movers: { drops: Mover[]; gains: Mover[] } | null | undefined,
  since: "last month" | "last quarter" = "last month",
): WhySentence | null {
  if (delta == null) return null;
  const when = since === "last quarter" ? "this quarter" : "this month";
  const drops = (movers?.drops || []).filter(namesNoVendor);
  const gains = (movers?.gains || []).filter(namesNoVendor);
  if (delta === 0) return { text: `Little changed ${when}.`, drivers: [], counter: null };

  if (delta < 0) {
    const d = drops.slice(0, 2);
    if (!d.length) return { text: "No single report moved much; small slips across several pulled it down.", drivers: [], counter: null };
    let text = `${saidAll(d)}, which pulled your score down.`;
    const c = gains[0] || null;
    if (c) text += ` ${said(c)}, which held it up.`;
    return { text, drivers: d.map((m) => m.key), counter: c ? c.key : null };
  }

  const g = gains.slice(0, 2);
  if (!g.length) return { text: "No single report moved much; small gains across several lifted it.", drivers: [], counter: null };
  let text = `${saidAll(g)}, which lifted your score.`;
  const c = drops[0] || null;
  if (c) text += ` ${said(c)}, which held it back.`;
  return { text, drivers: g.map((m) => m.key), counter: c ? c.key : null };
}

/** The Business Pulse's sentence: the product whose Platform Score moved most in the pulse's direction. */
export function pulseWhy(
  pulse: { delta: number | null } | null | undefined,
  products: Array<{ name: string; delta: number | null }>,
): string | null {
  if (!pulse || pulse.delta == null) return null;
  if (pulse.delta === 0) return "Little changed across your products.";
  const dir = Math.sign(pulse.delta);
  const movers = (products || [])
    .filter((p) => p.delta != null && Math.sign(p.delta) === dir)
    .sort((a, b) => Math.abs(b.delta!) - Math.abs(a.delta!));
  if (!movers.length) {
    return dir < 0 ? "Small slips across your products added up." : "Small gains across your products added up.";
  }
  return dir < 0 ? `Most of the drop came from ${movers[0].name}.` : `Most of the rise came from ${movers[0].name}.`;
}
