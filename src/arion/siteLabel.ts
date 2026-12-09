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

type PrimarySiteLike = Pick<ArionSiteSummary, "siteId" | "primaryDomain" | "wpUrl" | "createdAt" | "status"> & { platform?: string | null };

/** A host a visitor cannot reach: this computer, a test address, or a host's temporary preview address. */
function isTestHost(site: PrimarySiteLike): boolean {
  const host = (hostOf(site.primaryDomain) || hostOf(site.wpUrl) || "").toLowerCase().replace(/:\d+$/, "");
  if (!host) return true;
  return host === "localhost" || /^127\./.test(host) || host.endsWith(".localhost") || host.endsWith(".test")
    || /(^|\.)example\.(com|org|net)$/.test(host) || host.endsWith(".example") || host.endsWith(".hostingersite.com");
}

/** Connected: the plugin address is known (a WordPress website), or the website lives on the platform (a static one). */
function isConnected(site: PrimarySiteLike): boolean {
  return String(site.platform || "").toLowerCase() === "static" || !!String(site.wpUrl || "").trim();
}

/** The bare host of an address ("https://www.Site.com/x" -> "site.com"); null when there is none. */
function bareHost(url: string | null | undefined): string | null {
  const h = hostOf(url);
  return h ? h.toLowerCase().replace(/^www\./, "") : null;
}

/**
 * The business's primary (live) website. Codex re-run, 7 Dec 2026: Site speed and Posts opened on the first site in the list,
 * a test address, and nothing said which website is the live one. Round 2: the rule picked example.org though the business's
 * own profile names another connected site, so the site the owner typed on the Business Profile (ownWebsite) wins when it
 * matches a connected website. Otherwise: the first website that is live (status active), connected, with a domain a visitor
 * can reach, the oldest of those; none like that, the best of the rest in that order, then the first in the list. PURE.
 */
export function primarySiteId(sites: PrimarySiteLike[], ownWebsite?: string | null): string | null {
  if (!sites.length) return null;
  const own = bareHost(ownWebsite);
  if (own) {
    const hit = sites.find((s) => isConnected(s) && (bareHost(s.primaryDomain) === own || bareHost(s.wpUrl) === own));
    if (hit) return hit.siteId;
  }
  const when = (s: PrimarySiteLike) => { const t = Date.parse(s.createdAt || ""); return isNaN(t) ? Number.MAX_SAFE_INTEGER : t; };
  const live = (s: PrimarySiteLike) => String(s.status || "").toLowerCase() === "active";
  const rank = (s: PrimarySiteLike) => (live(s) ? 0 : 4) + (isConnected(s) ? 0 : 2) + (isTestHost(s) ? 1 : 0);
  const ordered = sites.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || when(a.s) - when(b.s) || a.i - b.i);
  return ordered[0].s.siteId;
}

/** The site to show when none is picked: the primary one. */
export function defaultSite<T extends PrimarySiteLike>(sites: T[], ownWebsite?: string | null): T | null {
  const id = primarySiteId(sites, ownWebsite);
  return (id && sites.find((s) => s.siteId === id)) || null;
}

/** More sites than this and the picker gets a search box (Codex phone r5, 9 Dec 2026: twelve options in one list). */
export const SITE_SEARCH_FROM = 6;

export interface PickerOption { siteId: string; label: string; isNew: boolean; isMain: boolean; added: string; domain: string }

/** "Added Dec 8" (the year too when it is not this one), or "" when the site has no date. PURE. */
export function addedWords(iso: string | null | undefined, now: number = Date.now()): string {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return "";
  const sameYear = d.getUTCFullYear() === new Date(now).getUTCFullYear();
  return `Added ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" })}`;
}

/** What an option reads: the name, then when it was added and its domain when that is not already the name. PURE. */
export function optionText(o: PickerOption): string {
  const parts = [`${o.isNew ? "New: " : ""}${o.label}${o.isMain ? " (main website)" : ""}`];
  if (o.added && !/created /i.test(o.label)) parts.push(o.added);
  if (o.domain && !o.label.toLowerCase().includes(o.domain.toLowerCase())) parts.push(o.domain);
  return parts.join(" · ");
}

/**
 * The picker's options: the newest site first and marked New, the rest in the list's order; a typed search narrows
 * them by name. The site picked now always stays in the list, so the box never shows a site that is not selected.
 */
export function pickerOptions(sites: SiteLike[], mainSiteId: string | null | undefined, activeSiteId: string | null | undefined, query: string): PickerOption[] {
  const labels = siteLabels(sites);
  const stamp = (s: SiteLike) => { const t = s.createdAt ? new Date(s.createdAt).getTime() : NaN; return isNaN(t) ? -Infinity : t; };
  let newest = -1;
  sites.forEach((s, i) => { if (stamp(s) > (newest < 0 ? -Infinity : stamp(sites[newest]))) newest = i; });
  const all: PickerOption[] = sites.map((s, i) => ({ siteId: s.siteId, label: labels[i], isNew: i === newest, isMain: s.siteId === mainSiteId, added: addedWords(s.createdAt), domain: String(s.primaryDomain || hostOf(s.wpUrl) || "") }));
  // Recently added first (Codex phone r8, 9 Dec 2026: the second test website was hard to find among 12): newest to oldest,
  // sites with no date keep their list order at the end.
  const ordered = all.map((o, i) => ({ o, i, t: stamp(sites[i]) })).sort((a, b) => (b.t === a.t ? a.i - b.i : b.t - a.t)).map((x) => x.o);
  const q = query.trim().toLowerCase();
  return q ? ordered.filter((o) => o.label.toLowerCase().includes(q) || o.siteId === activeSiteId) : ordered;
}
