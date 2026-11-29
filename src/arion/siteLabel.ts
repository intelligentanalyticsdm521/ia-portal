// siteLabel.ts — the name a site picker shows for an ARION site.
//
// Brandon's walk, 11 Nov 2026 (Insights v2, Part 2): the site picker on the
// Insights and ARION pages showed a site id ("559358DB-...") for a site with no
// domain yet. A picker shows the site's domain, else the host of its WordPress
// address, else "Untitled site", never an id. Several untitled sites are told
// apart by the day each was created.
import type { ArionSiteSummary } from "../lib/arionApi";

type SiteLike = Pick<ArionSiteSummary, "siteId" | "primaryDomain" | "wpUrl" | "createdAt"> & { siteName?: string | null; name?: string | null };

function hostOf(url: string | null | undefined): string | null {
  const u = String(url || "").trim();
  if (!u) return null;
  try {
    return new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`).host || null;
  } catch {
    return null;
  }
}

/** The site's own name: its name if the server sends one, its domain, or its WordPress host. null when it has none yet. */
export function siteName(site: SiteLike | null | undefined): string | null {
  if (!site) return null;
  const named = String(site.siteName || site.name || "").trim();
  return named || (site.primaryDomain || "").trim() || hostOf(site.wpUrl) || null;
}

function createdDay(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
}

/**
 * What a picker shows for each site, in the list's order. A site with no name
 * is "Untitled site"; when more than one has no name, each adds the day it was
 * created ("Untitled site, created Nov 3, 2026"), and a number if that is
 * shared too.
 */
export function siteLabels(sites: SiteLike[]): string[] {
  const untitled = sites.filter((s) => !siteName(s));
  const seen = new Map<string, number>();
  // Two sites with one name (D-PBP-S5-SETTINGS-JARGON, 29 Nov 2026: Settings > ARION > Plugin Provisioning listed
  // localhost:8084 twice) are told apart the same way: the day each was made, then a number.
  const named = new Map<string, number>();
  for (const s of sites) { const n = siteName(s); if (n) named.set(n, (named.get(n) || 0) + 1); }
  const namedSeen = new Map<string, number>();
  return sites.map((s) => {
    const n = siteName(s);
    if (n && (named.get(n) || 0) < 2) return n;
    if (n) {
      const day = createdDay(s.createdAt);
      const base = day ? `${n}, created ${day}` : n;
      const k = (namedSeen.get(base) || 0) + 1;
      namedSeen.set(base, k);
      const same = sites.filter((u) => siteName(u) === n && (createdDay(u.createdAt) ? `${n}, created ${createdDay(u.createdAt)}` : n) === base).length;
      return same > 1 ? `${base} (${k})` : base;
    }
    if (untitled.length < 2) return "Untitled site";
    const day = createdDay(s.createdAt);
    const base = day ? `Untitled site, created ${day}` : "Untitled site";
    const k = (seen.get(base) || 0) + 1;
    seen.set(base, k);
    const same = untitled.filter((u) => (createdDay(u.createdAt) ? `Untitled site, created ${createdDay(u.createdAt)}` : "Untitled site") === base).length;
    return same > 1 ? `${base} (${k})` : base;
  });
}

/** One site's label (no list to tell it apart from). */
export function siteLabel(site: SiteLike | null | undefined): string {
  return siteName(site) || "Untitled site";
}
