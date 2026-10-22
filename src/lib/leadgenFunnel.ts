/**
 * lib/leadgenFunnel.ts — the run's funnel, in rows and plain words, for the
 * founder's card on the run page (LUMEN searchFunnel.js; 21 Oct 2026, Brandon:
 * "For each model: searches sent, results returned, unique new domains,
 * duplicates, dropped before Hunter (by reason), sent to Hunter, Hunter found
 * emails, verified, delivered, and leads per search").
 *
 * Pure on purpose, so a test can import it. American spelling; never "tenant".
 */

import type { EngineAllocation, SearchExtras } from "./leadgenEngines";

export interface FunnelModel {
  key: string;
  label: string;
  searches: number;
  page2_searches?: number;
  results: number;
  unique: number;
  duplicates: number;
  already_yours: number;
  blocked: number;
  errors?: number;
  stopped?: string | null;
  dropped_before_hunter: Record<string, number>;
  dropped_before_hunter_total?: number;
  sent_to_hunter: number;
  hunter_found_emails: number;
  verified: number;
  delivered: number;
  hot: number;
  warm: number;
  cold: number;
  not_used: { kept_for_later: number; let_go: number };
  /** 22 Oct 2026: no email anywhere and a local phone, kept in the pool for a later email check. */
  phone_only_kept?: number;
  leads_per_search: number;
  warm_hot_per_search?: number;
  cost_per_1k?: number;
  cost: { searches_usd: number; hunter_usd: number; total_usd: number; per_lead_usd: number | null };
}

export interface FunnelPool {
  offered: number;
  delivered: number;
  fresh: { delivered: number; cost_usd: number };
  reverified_same: { delivered: number; domain_searches: number; cost_usd: number };
  refreshed_verified: { delivered: number; domain_searches: number; verifier_calls: number; cost_usd: number };
  retired: { count: number; cost_usd: number };
  not_checked?: number;
  candidates_reused?: number;
  cost_usd: number;
}

export interface SearchFunnel {
  target: number;
  delivered: number;
  bands: { hot: number; warm: number; cold: number };
  cold_share: number;
  cold_included?: number;
  models: FunnelModel[];
  pool: FunnelPool;
  plan?: { ceiling: number; searches: number; stop: string | null; batches?: unknown[]; calibration?: { searches: number; quarterly?: boolean } | null } | null;
  /** 22 Oct 2026: the engines' shares, colors and scores (lib/leadgenEngines.ts). */
  allocation?: EngineAllocation | null;
  phone_only_kept?: number;
  phone_only_message?: string;
  search_covered_message?: string;
  /** 22 Oct 2026: list pages read, member directories, the Brave Goggle, PDL's mapping (lib/leadgenEngines.ts searchExtrasLines). */
  list_pages?: SearchExtras["list_pages"];
  directories?: SearchExtras["directories"];
  brave_goggle?: SearchExtras["brave_goggle"];
  pdl_topics?: SearchExtras["pdl_topics"];
  cost: { web_usd: number; pool_usd: number; total_usd: number; per_lead: { pool_fresh_usd: number; pool_reverified_usd: number | null; pool_refreshed_usd: number | null; new_find_usd: number | null }; rates?: { hunter_domain_search_usd: number; hunter_verifier_usd: number } };
  prediction?: { held_predicted_cold: number; scored: number; accuracy: number | null };
  adds_up: boolean;
}

/** The row labels, in order, and how each reads off a model. */
export const FUNNEL_ROWS: Array<{ key: string; label: string; read: (m: FunnelModel) => number | string }> = [
  { key: "searches", label: "Searches sent", read: (m) => m.searches },
  { key: "results", label: "Results returned", read: (m) => m.results },
  { key: "unique", label: "New businesses", read: (m) => m.unique },
  { key: "duplicates", label: "Already found by another search", read: (m) => m.duplicates },
  { key: "already_yours", label: "Already yours (not added)", read: (m) => m.already_yours },
  { key: "blocked", label: "Blocked (directories, national sites)", read: (m) => m.blocked },
  { key: "not_a_business", label: "Dropped: not a business", read: (m) => m.dropped_before_hunter.not_a_business || 0 },
  { key: "out_of_area", label: "Dropped: outside the area", read: (m) => m.dropped_before_hunter.out_of_area || 0 },
  { key: "irrelevant", label: "Dropped: not the kind of business asked for", read: (m) => m.dropped_before_hunter.irrelevant || 0 },
  { key: "no_emails", label: "Dropped: no emails on record", read: (m) => m.dropped_before_hunter.no_emails_on_record || 0 },
  { key: "site_down", label: "Dropped: site or mail server down", read: (m) => m.dropped_before_hunter.site_or_mail_down || 0 },
  { key: "sent_to_hunter", label: "Sent for an email lookup", read: (m) => m.sent_to_hunter },
  { key: "found", label: "Emails found", read: (m) => m.hunter_found_emails },
  { key: "verified", label: "Email verified", read: (m) => m.verified },
  { key: "delivered", label: "Delivered", read: (m) => m.delivered },
  { key: "bands", label: "Hot / warm / cold", read: (m) => `${m.hot} / ${m.warm} / ${m.cold}` },
  { key: "not_used", label: "Not used (kept for later / let go)", read: (m) => `${m.not_used.kept_for_later} / ${m.not_used.let_go}` },
  { key: "per_search", label: "Leads per search", read: (m) => m.leads_per_search },
  { key: "cost", label: "Cost", read: (m) => usd(m.cost.total_usd) },
];

export function usd(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(Number(n))) return "—";
  const v = Number(n);
  return v < 1 ? `$${v.toFixed(3)}` : `$${v.toFixed(2)}`;
}

/** PURE. The same sum LUMEN checks: unique = dropped + sent + not used, for every model. */
export function funnelAddsUp(f: SearchFunnel | null | undefined): boolean {
  if (!f || !Array.isArray(f.models)) return false;
  return f.models.every((m) => {
    const before = Object.values(m.dropped_before_hunter || {}).reduce((a, n) => a + (Number(n) || 0), 0);
    const notUsed = (m.not_used?.kept_for_later || 0) + (m.not_used?.let_go || 0);
    return m.unique === before + m.sent_to_hunter + notUsed + (m.phone_only_kept || 0)
      && m.sent_to_hunter >= m.hunter_found_emails && m.hunter_found_emails >= m.verified && m.verified >= m.delivered;
  });
}

/** PURE. "Re-verified from our pool: 4 (cost $0.098)" and its siblings, in order. */
export function poolLines(p: FunnelPool | null | undefined): string[] {
  if (!p || !p.offered) return [];
  const out = [`Reused from our pool, still fresh: ${p.fresh.delivered} (no cost)`];
  out.push(`Re-verified from our pool (same emails): ${p.reverified_same.delivered} (cost ${usd(p.reverified_same.cost_usd)})`);
  out.push(`Refreshed and verified from our pool: ${p.refreshed_verified.delivered} (cost ${usd(p.refreshed_verified.cost_usd)})`);
  out.push(`Retired from our pool: ${p.retired.count} (cost ${usd(p.retired.cost_usd)})`);
  return out;
}

/** PURE. The cold share, and whether it is inside the 5-10% target. */
export function coldShareLine(f: SearchFunnel | null | undefined): string | null {
  if (!f || !f.delivered) return null;
  const pct = Math.round((f.cold_share || 0) * 1000) / 10;
  return `${pct}% cold (${f.bands.cold} of ${f.delivered}) — target 5-10%${pct <= 10 ? ", on target" : ", too cold"}`;
}

/** Does any engine here use OpenStreetMap? Then its credit is shown. */
export function usesOsm(f: SearchFunnel | null | undefined): boolean {
  return !!f && Array.isArray(f.models) && f.models.some((m) => m.key === "osm_overpass" && (m.unique > 0 || m.delivered > 0));
}

export const OSM_CREDIT = "Some businesses from © OpenStreetMap contributors.";
