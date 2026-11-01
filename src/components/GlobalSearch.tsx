// GlobalSearch — F-117.
//
// Static-only route lookup palette opened with Cmd/Ctrl+K from anywhere.
// Filters routes by what the tenant has access to (enabledServices). Pure
// navigation — no records, no actions, no quick-actions. The ARGUS chatbot
// (F-120) handles dynamic help with records and actions.
//
// IadmModal at size="nav" (560×50vh) per F-107.
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { IadmModal } from "./IadmModal";
import { useAppState } from "../app/AppState";
import { SERVICE_CATALOG, type PortalService } from "../config/serviceCatalog";
import { LEADGEN_LOCKED_KEYS } from "../config/featureFlags";
import { useLeadgenAccess } from "../hooks/useLeadgenAccess";
import { useEnabledServices } from "../hooks/useEnabledServices";
import type { FeatureMap } from "../lib/entitlements";
import { HELP_TOPICS, type HelpTopic } from "../help/topics";
import { launchHelpTopic } from "./walkthroughs/walkthroughLaunchBus";

interface SearchableRoute {
  key: string;
  label: string;
  product: string;
  route: string;
  description: string;
  keywords: string;
}

// Map a service's `section` to the underlying tenant service-key that
// indicates the tenant is on that product. SERVICE_CATALOG uses 'LUMEN'
// as the section tag for SPARK (legacy).
const SECTION_TO_SERVICE_KEY: Record<PortalService["section"], string | null> = {
  Shared: null,        // always available
  ARION: "arion",
  OLIVER: "oliver",
  LUMEN: "lumen",      // SPARK on the backend is still 'lumen'
  STELLA: "stella",
  FORGE: "forge",
  ARGUS: "argus",
  CONSULTING: "consulting",
  // MY BRAND is always-on (Lite-tier tiles ship to every tenant); no
  // dedicated service-key gate is required. Standard/Pro sub-pages handle
  // their own upsell on-page rather than blocking discovery via search.
  MY_BRAND: null,
};

function buildSearchableRoutes(_activeServices: Set<string>, leadgenAllowed: boolean, features: FeatureMap | null): SearchableRoute[] {
  // 2026-05-31 — F-127 fix: show ALL non-coming-soon routes regardless of
  // the tenant's active services. Earlier we filtered by active.services
  // but that returned only OLIVER for tenants whose session-verify hadn't
  // surfaced the SPARK/ARION serviceKeys yet, leaving the user with a
  // search box that "didn't work." The search is a navigation aid — gating
  // happens in the route handler (which renders the "not subscribed" page
  // for products the tenant doesn't have). Better to be permissive here.
  //
  // 2026-10-11: "not released" and "cut from the product" are the feature
  // catalog's availability (features[key]), not a column here. No answer
  // leaves every page in the box.
  return SERVICE_CATALOG
    .filter((s) => {
      const availability = features?.[s.key]?.availability;
      return availability !== "coming_soon" && availability !== "hidden";
    })
    // SPARK pack 1: the Lead Gen search pages are in the search box for the
    // businesses the server allows to run a search, and nobody else.
    .filter((s) => leadgenAllowed || !LEADGEN_LOCKED_KEYS.includes(s.key))
    .map((s) => ({
      key: s.key,
      label: s.displayName,
      product: s.section,
      route: s.route,
      description: s.description,
      keywords: `${s.displayName} ${s.section} ${s.description}`.toLowerCase(),
    }));
}

function score(item: SearchableRoute, query: string): number {
  if (!query) return 0;
  const q = query.toLowerCase().trim();
  const label = item.label.toLowerCase();
  if (label === q) return 1000;
  if (label.startsWith(q)) return 500;
  if (label.includes(q)) return 100;
  // Word boundary in description / product / keywords
  if (item.keywords.includes(q)) return 50;
  // Multi-word query: each word must appear somewhere
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => item.keywords.includes(w))) return 30;
  return 0;
}

/**
 * Help topics whose name, title or asks match every typed word (Brandon 1 Nov
 * 2026: searching "agents" found only pages, not the Agents tour). Shown under
 * the pages with the Help page's own three ways in: Tour, Self Guided, How To.
 */
export function matchHelpTopics(query: string, topics: readonly HelpTopic[] = HELP_TOPICS, limit = 3): HelpTopic[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return topics
    .map((t) => {
      const hay = [t.short, t.title, ...t.asks].join(" ").toLowerCase();
      if (!words.every((w) => hay.includes(w))) return null;
      const s = words.every((w) => t.short.toLowerCase().includes(w)) ? 2 : 1;
      return { t, s };
    })
    .filter((x): x is { t: HelpTopic; s: number } => !!x)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.t);
}

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { active } = useAppState();
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);

  // Section-level filter: any product the tenant has an active subscription
  // for shows ALL its routes (not just the coarse keys that enabledServices
  // carries). active.services has serviceKey ('oliver', 'arion', 'lumen').
  const activeServices = useMemo(() => {
    const s = new Set<string>();
    for (const svc of active?.services || []) {
      const k = String(svc.serviceKey || "").trim().toLowerCase();
      if (k) s.add(k);
    }
    return s;
  }, [active]);

  // `allowed === null` is unresolved and behaves as not-allowed here: a search
  // result that 403s on click is worse than one that appears a moment later.
  const leadgen = useLeadgenAccess();
  const { features } = useEnabledServices();
  const routes = useMemo(
    () => buildSearchableRoutes(activeServices, leadgen.allowed === true, features),
    [activeServices, leadgen.allowed, features],
  );

  const results = useMemo(() => {
    if (!query.trim()) {
      // No query: show ~12 most-common entry points (Overview, Plan & Pricing,
      // each product's main board). Fixed sort for predictability.
      const featured = [
        "portal_overview", "settings_business_profile", "settings_plan_pricing",
        "oliver_job_board", "oliver_contacts", "oliver_portals_hub",
        "spark_overview", "spark_contacts", "spark_campaigns",
        "arion_dashboard", "arion_seo_overview",
      ];
      const set = new Set(featured);
      return routes.filter((r) => set.has(r.key)).slice(0, 12);
    }
    return routes
      .map((r) => ({ r, s: score(r, query) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.r);
  }, [query, routes]);

  useEffect(() => { setSelectedIdx(0); }, [query]);

  const topics = useMemo(() => matchHelpTopics(query), [query]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && results[selectedIdx]) {
        e.preventDefault();
        navigate(results[selectedIdx].route);
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, results, selectedIdx, navigate, onClose]);

  const productAccent: Record<string, string> = {
    OLIVER: "#FEC82C", SPARK: "#EF6C33", ARION: "#38BDF8",
    LUMEN: "#EF6C33", STELLA: "#7C3AED", FORGE: "#0F766E",
    ARGUS: "#84CC16", Shared: "#64748B", CONSULTING: "#1A3A4A",
  };

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="argus"
      eyebrow="QUICK NAV · ⌘K"
      title="Where do you want to go?"
      subtitle="Search any page, tour or how-to"
      size="nav"
    >
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a page or a topic (Contacts, cold email, agents…)"
            autoFocus
            className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-[#84CC16] focus:ring-1 focus:ring-[#84CC16]"
          />
        </div>
        <div className="mt-2 -mx-1 max-h-[36vh] overflow-y-auto">
          {results.length === 0 && topics.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              No matching routes. Try the ARGUS chatbot for help finding what you need.
            </div>
          )}
          {results.map((r, i) => (
            <button
              key={r.key}
              type="button"
              onClick={() => { navigate(r.route); onClose(); }}
              onMouseEnter={() => setSelectedIdx(i)}
              className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-3 ${
                i === selectedIdx ? "bg-slate-100" : "hover:bg-slate-50"
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full flex-shrink-0"
                style={{ background: productAccent[r.product] || "#94A3B8" }}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-900 truncate">{r.label}</div>
                <div className="text-[11px] text-slate-500 truncate">{r.product} · {r.route}</div>
              </div>
              <kbd className="text-[10px] text-slate-400 font-mono">↵</kbd>
            </button>
          ))}
          {topics.length > 0 && (
            <div className="mt-2 border-t border-slate-100 pt-2" data-search-help>
              <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tours and how-tos</div>
              {topics.map((t) => (
                <div key={t.id} className="px-3 py-2 rounded-md flex items-center gap-3 hover:bg-slate-50" data-search-topic={t.id}>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 truncate">{t.short}</div>
                    <div className="text-[11px] text-slate-500 truncate">{t.path.join(" > ")}</div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button type="button" className="text-xs px-2 py-1 rounded border border-slate-300 hover:bg-slate-100" onClick={() => { onClose(); launchHelpTopic(t.id, "tour"); }}>Tour</button>
                    <button type="button" className="text-xs px-2 py-1 rounded border border-slate-300 hover:bg-slate-100" onClick={() => { onClose(); launchHelpTopic(t.id, "self"); }}>Self Guided</button>
                    <button type="button" className="text-xs px-2 py-1 rounded border border-slate-300 hover:bg-slate-100" onClick={() => { onClose(); navigate(`/app/help/${t.id}`); }}>How To</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-2 px-2 text-[10px] text-slate-400 flex items-center justify-between">
          <span>↑↓ to navigate · ↵ to open</span>
          <span>Need help? Ask ARGUS →</span>
        </div>
      </div>
    </IadmModal>
  );
}

export default GlobalSearch;
