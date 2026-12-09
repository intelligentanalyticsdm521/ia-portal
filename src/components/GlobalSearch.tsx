// GlobalSearch — F-117.
//
// Static-only route lookup palette opened with Cmd/Ctrl+K from anywhere.
// Filters routes by what the tenant has access to (enabledServices). Pure
// navigation — no records, no actions, no quick-actions. The ARGUS chatbot
// (F-120) handles dynamic help with records and actions.
//
// IadmModal at size="nav" (560×50vh) per F-107.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { IadmModal } from "./IadmModal";
import { useAppState } from "../app/AppState";
import { SERVICE_CATALOG, type PortalService } from "../config/serviceCatalog";
import { CONSULTING_CLIENT_V2, LEADGEN_LOCKED_KEYS } from "../config/featureFlags";
import { useLeadgenAccess } from "../hooks/useLeadgenAccess";
import { useEnabledServices } from "../hooks/useEnabledServices";
import type { FeatureMap } from "../lib/entitlements";
import { clientConsultingSearchRows, searchPageAllowed } from "../lib/searchPageAllowed";
import { CLIENT_MENU_V1 } from "../lib/consultingClient";
import { clientMenuRows, useClientNav } from "./consulting/v2/clientConsultingNav";
import { pathsByKey, searchRowWhere } from "../lib/searchRowWhere";
import { brandHelpText } from "../help/brandHelpWords";
import { BRAND } from "../config/brand";
import type { HelpIndex } from "../lib/helpAnswer";
import { isActingAsClient } from "../lib/actingAsClient";
import { useAgencyWorkspace } from "../hooks/useAgencyWorkspace";
// 1 Nov 2026 (Brandon: Help and Search are "literally the same thing"; "The search I should be
// able to search and find the god damn walkthrough as well"): under the pages, the same tree
// Help lists (help/helpTree.ts): the walkthroughs and their sections, each with Tour,
// Self Guided and Read it (its How To page).
import { searchHelpTree, type HelpMatchWhy, type HelpTreeGroup, type HelpTreeSection } from "../help/helpTree";
import { highlightParts, noMatchAllLine, pageMatch, queryWords, whyShort, wordsIn, type MatchWhy } from "../lib/searchMatch";
import { wantHelpBusiness } from "../help/useHelpBusiness";
import { useHelpTree } from "../help/useHelpTree";
import { docRoute } from "../help/helpDocs";
import { launchJourneyStep, type RunScope } from "./walkthroughs/walkthroughLaunchBus";
import { IA_CORE_BLUE, PLATFORM_BLUE, PLATFORM_BLUE_MID, PRODUCT_COLORS } from "../config/productTheme";

/** The most rows one heading shows before "Show N more". */
export const SEARCH_GROUP_CAP = 12;
/** A heading with this many rows or fewer shows them all: "Show 3 more" for three hidden rows is friction (Codex rest r6). */
export const SEARCH_GROUP_ALL_UNTIL = 15;

/** How many rows a heading of `total` shows: all of them up to 8, else 5 until "Show N more" is pressed. PURE. */
export function visibleRows(total: number, expanded: boolean): number {
  return expanded || total <= SEARCH_GROUP_ALL_UNTIL ? total : SEARCH_GROUP_CAP;
}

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

function buildSearchableRoutes(_activeServices: Set<string>, leadgenAllowed: boolean, features: FeatureMap | null, who: { isFounder: boolean; agencyWorkspace: boolean }, clientMenu: ReadonlyArray<{ key: string; label: string; route: string }>): SearchableRoute[] {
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
  const catalogRows = SERVICE_CATALOG
    .filter((s) => {
      const availability = features?.[s.key]?.availability;
      return availability !== "coming_soon" && availability !== "hidden";
    })
    // SPARK pack 1: the Lead Gen search pages are in the search box for the
    // businesses the server allows to run a search, and nobody else.
    .filter((s) => leadgenAllowed || !LEADGEN_LOCKED_KEYS.includes(s.key))
    // 26 Nov 2026: only pages this person's own menu has (Consulting rows follow the menu's rule).
    .filter((s) => searchPageAllowed(s.key, s.section, who))
    .map((s) => ({
      key: s.key,
      label: s.displayName,
      product: s.section,
      route: s.route,
      description: s.description,
      keywords: `${s.displayName} ${s.section} ${s.description}`.toLowerCase(),
    }));
  // 7 Dec 2026: a Consulting client's own menu pages (not catalog rows), so Search finds them.
  const clientRows = clientConsultingSearchRows(who, clientMenu).map((r) => ({
    key: r.key,
    label: r.label,
    product: "CONSULTING",
    route: r.route,
    description: r.description,
    keywords: `${r.label} consulting ${r.description}`.toLowerCase(),
  }));
  return [...catalogRows, ...clientRows];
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
  // D-CODEX-SEARCH-PAGE-SPEED (7 Dec 2026): "page speed" said "No matching routes" while "speed" found
  // Site speed. A page whose NAME holds one of the longer words still shows, below the full matches.
  if (words.length > 1) {
    // Longer words weigh more ("speed" over "page"), and the score stays under the full matches' 30.
    const inLabel = words.filter((w) => w.length >= 4 && label.includes(w)).reduce((n, w) => n + w.length, 0);
    if (inLabel > 0) return Math.min(29, 10 + inLabel);
  }
  return 0;
}

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { active, bootstrap, activeTenantId } = useAppState();
  const isFounder = !!bootstrap?.user?.isFounder && !isActingAsClient(!!bootstrap?.user?.isFounder, activeTenantId, bootstrap?.homeTenantId);
  const agencyWorkspace = useAgencyWorkspace().agencyTenantId !== null;
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  // Where each page is in the menu (help/helpIndex.json), read once when Search first opens: the row's second line.
  const [paths, setPaths] = useState<Map<string, string[]>>(() => new Map());
  useEffect(() => {
    if (!open || paths.size > 0) return;
    let live = true;
    import("../help/helpIndex.json").then((m) => {
      if (!live) return;
      const idx = (m.default ?? m) as unknown as HelpIndex;
      const found = pathsByKey(idx.entries as unknown as Array<{ id: string; path?: string[] | null }>);
      // In the brand of the page's address ("IA Insights" reads "IDA Insights" on the IDA address).
      for (const [k, p] of found) found.set(k, p.map((x) => brandHelpText(x, BRAND.platformShortName)));
      setPaths(found);
    }).catch(() => { /* the row then reads its menu group */ });
    return () => { live = false; };
  }, [open, paths.size]);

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
  // The client's own Consulting menu, exactly as AppShell draws it (locked rows already left out).
  const clientNav = useClientNav();
  const clientMenu = useMemo(() => (CONSULTING_CLIENT_V2 ? clientMenuRows(clientNav) : CLIENT_MENU_V1), [clientNav]);
  const routes = useMemo(
    () => buildSearchableRoutes(activeServices, leadgen.allowed === true, features, { isFounder, agencyWorkspace }, clientMenu),
    [activeServices, leadgen.allowed, features, isFounder, agencyWorkspace, clientMenu],
  );

  const results = useMemo((): Array<SearchableRoute & { why?: MatchWhy | null }> => {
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
    const found = routes
      .map((r) => ({ r, s: score(r, query), why: pageMatch(r, query) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => (Number(!!a.why?.weak) - Number(!!b.why?.weak)) || b.s - a.s)
      .slice(0, 12)
      .map((x) => ({ ...x.r, why: x.why }));
    return found;
  }, [query, routes]);
  // Only part of what was typed (one word of two in a name): listed apart, after the real matches.
  const strongResults = results.filter((r) => !r.why?.weak);
  const weakResults = results.filter((r) => r.why?.weak);
  const ordered = [...strongResults, ...weakResults];
  const partialWords = [...new Set(weakResults.flatMap((r) => r.why?.only || []))];
  const headCls = "px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500";
  const words = useMemo(() => queryWords(query), [query]);

  useEffect(() => { setSelectedIdx(0); }, [query]);
  // Search opens empty: the last search is not left in the box (7 Dec 2026, found clicking: "requests" then "consulting" read "requestsconsulting").
  useEffect(() => { if (open) setQuery(""); }, [open]);
  // Search never stays over a page you have moved to: it swallowed the clicks meant for the page (Codex, 8 Dec 2026).
  useEffect(() => { if (open) onClose(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // The pages the business can see, the same list Help and the tour runner use.
  const helpTree = useHelpTree();
  const help = useMemo(() => searchHelpTree(query, helpTree), [query, helpTree]);
  const helpCount = help.groups.length + help.sections.length;
  const helpStrong = help.sections.filter((x) => !x.why.weak);
  const helpWeak = help.sections.filter((x) => x.why.weak);
  // Listing walkthroughs is using Help: ask what is still unknown about the business (help/useHelpBusiness.ts).
  useEffect(() => { if (helpCount > 0) wantHelpBusiness(); }, [helpCount]);
  const run = (stepId: string | null, mode: "explain" | "doIt", scope?: RunScope) => {
    if (!stepId) return;
    onClose();
    launchJourneyStep(stepId, mode, scope);
  };
  const walkBtn = "text-xs px-2 py-1 rounded border border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40";

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, ordered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && ordered[selectedIdx]) {
        e.preventDefault();
        navigate(ordered[selectedIdx].route);
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, ordered, selectedIdx, navigate, onClose]);

  // Brand colors only (IA Brand Standards v2.1, config/productTheme.ts): each product's
  // own; LUMEN is SPARK's engine; shared pages and Consulting are IA Core Blue.
  const productAccent: Record<string, string> = {
    OLIVER: PRODUCT_COLORS.oliver, SPARK: PRODUCT_COLORS.spark, ARION: PRODUCT_COLORS.arion,
    LUMEN: PRODUCT_COLORS.spark, STELLA: PRODUCT_COLORS.stella, FORGE: PRODUCT_COLORS.forge,
    ARGUS: PRODUCT_COLORS.argus, Shared: PLATFORM_BLUE, CONSULTING: IA_CORE_BLUE,
  };

  const Hl = ({ text }: { text: string }) => (<>{highlightParts(text, words).map((p, k) => p.hit ? <mark key={k} className="rounded bg-amber-200 px-0.5 text-slate-900">{p.text}</mark> : <span key={k}>{p.text}</span>)}</>);
  const pageRow = (r: SearchableRoute & { why?: MatchWhy | null }, i: number, best = false) => (
    <button
      key={r.key}
      type="button"
      onClick={() => { navigate(r.route); onClose(); }}
      onMouseEnter={() => setSelectedIdx(i)}
      className={`w-full text-left px-3 py-1.5 rounded-md flex items-center gap-3 ${best ? "border border-amber-300 bg-amber-50" : i === selectedIdx ? "bg-slate-100" : "hover:bg-slate-50"}`}
      data-search-page={r.key}
      {...(best ? { "data-search-best": r.key } : {})}
    >
      <span className="inline-block h-2 w-2 rounded-full flex-shrink-0" style={{ background: productAccent[r.product] || PLATFORM_BLUE_MID }} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 min-w-0" data-search-line title={searchRowWhere(r.key, r.product, paths)}>
          <span className="text-sm font-medium text-slate-900 truncate"><Hl text={r.label} /></span>
          {r.why && <span className="flex-shrink-0 max-w-[45%] truncate text-[11px] text-slate-500" data-search-why>{whyShort(r.why)}</span>}
        </div>
      </div>
      <kbd className="text-[10px] text-slate-400 font-mono">↵</kbd>
    </button>
  );

  const sectionRow = (g: HelpTreeGroup, s: HelpTreeSection, why: HelpMatchWhy) => (
      <div key={`s:${g.key}:${s.label}`} className="px-3 py-1.5 rounded-md flex items-center gap-3 hover:bg-slate-50" data-search-section={`${g.key}:${s.label}`}>
        <div className="min-w-0 flex-1 flex items-baseline gap-2" data-search-line title={g.label}>
          <span className="text-sm font-medium text-slate-900 truncate"><Hl text={s.label} /></span>
          <span className="flex-shrink-0 max-w-[45%] truncate text-[11px] text-slate-500" data-search-why>{g.label}, {why.where}</span>
          {why.weak && wordsIn(why.text, words).length > 0 && <span className="hidden" data-search-matched-word>{wordsIn(why.text, words).join(" ")}</span>}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button type="button" className={walkBtn} onClick={() => run(s.tourStepId, "explain", "section")}>Tour</button>
          <button type="button" className={walkBtn} disabled={!s.selfStepId} onClick={() => run(s.selfStepId, "doIt", "section")}>Self Guided</button>
          <button type="button" className={walkBtn} onClick={() => { onClose(); navigate(docRoute(g.key, s.label)); }}>Read it</button>
        </div>
      </div>
  );

  const groupRow = (g: HelpTreeGroup, best = false) => (
    <div key={`g:${g.key}`} className={`px-3 py-1.5 rounded-md flex items-center gap-3 ${best ? "border border-amber-300 bg-amber-50" : "hover:bg-slate-50"}`} data-search-walk={g.key} {...(best ? { "data-search-best": g.key } : {})}>
      <div className="min-w-0 flex-1 flex items-baseline gap-2" data-search-line title={g.tagline}>
        <span className="text-sm font-medium text-slate-900 truncate"><Hl text={g.label} /></span>
        <span className="flex-shrink-0 text-[11px] text-slate-500" data-search-why>walkthrough, name</span>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button type="button" className={walkBtn} onClick={() => run(g.tourStepId, "explain")}>Tour</button>
        <button type="button" className={walkBtn} disabled={!g.selfStepId} onClick={() => run(g.selfStepId, "doIt")}>Self Guided</button>
        <button type="button" className={walkBtn} onClick={() => { onClose(); navigate(docRoute(g.key)); }}>Read it</button>
      </div>
    </div>
  );

  // Each heading holds at most 5 rows; "Show N more" opens the rest (Codex rest r5, search-for-grants-help).
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const mentionGuides = new Set(helpWeak.map((x) => x.group.key)).size;
  useEffect(() => { setOpenGroups({}); setMentionsOpen(false); }, [query]);
  const capped = (key: string, nodes: ReactNode[]) => {
    const shown = nodes.slice(0, visibleRows(nodes.length, !!openGroups[key]));
    const more = nodes.length - shown.length;
    return (<>
      {shown}
      {more > 0 && <button type="button" data-search-show-more={key} className="mx-3 my-1 rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100" onClick={() => setOpenGroups((o) => ({ ...o, [key]: true }))}>Show {more} more</button>}
    </>);
  };
  // The best match: the first page that matches every word, else the first walkthrough or section that does. It is
  // drawn on top, highlighted, and not repeated in the list below it.
  type Best = { kind: "page"; row: SearchableRoute & { why?: MatchWhy | null } } | { kind: "group"; group: HelpTreeGroup } | { kind: "section"; group: HelpTreeGroup; section: HelpTreeSection; why: HelpMatchWhy };
  const best: Best | null = !query.trim() ? null : strongResults[0] ? { kind: "page", row: strongResults[0] } : help.groups[0] ? { kind: "group", group: help.groups[0] } : helpStrong[0] ? { kind: "section", ...helpStrong[0] } : null;
  const allRest: Array<{ node: ReactNode }> = [
    ...strongResults.slice(best?.kind === "page" ? 1 : 0).map((r, i) => ({ node: pageRow(r, i + (best?.kind === "page" ? 1 : 0)) })),
    ...help.groups.slice(best?.kind === "group" ? 1 : 0).map((g) => ({ node: groupRow(g) })),
    ...helpStrong.slice(best?.kind === "section" ? 1 : 0).map(({ group: g, section: s, why }) => ({ node: sectionRow(g, s, why) })),
  ];

  // Nothing holds every typed word: say so above the results, and name the word the closest ones do hold.
  const closestWords = partialWords.length ? partialWords : [...new Set(helpWeak.flatMap((x) => wordsIn(x.why.text, words)))];
  const noAllLine = strongResults.length === 0 && help.groups.length === 0 && helpStrong.length === 0 ? noMatchAllLine(words, closestWords) : null;

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="argus"
      eyebrow="QUICK NAV · ⌘K"
      title="Where do you want to go?"
      subtitle="Search any page or walkthrough"
      size="nav"
      phoneSheetHeight="70dvh"
    >
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a page or a walkthrough (Contacts, cold email, agents…)"
            autoFocus
            className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-iadm-darkBlue focus:ring-1 focus:ring-iadm-darkBlue"
          />
        </div>
        <div className="mt-2 -mx-1 max-h-[44vh] overflow-y-auto">
          {results.length === 0 && helpCount === 0 && (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              No matching routes. Try Ask IDA for help finding what you need.
            </div>
          )}
          {noAllLine && <div className="px-3 pb-1 text-xs font-medium text-slate-700" data-search-no-all role="status">{noAllLine}</div>}
          {best && (
            <div className="mb-2" data-search-best-block>
              <div className={headCls}>Best match</div>
              {best.kind === "page" ? pageRow(best.row, 0, true) : best.kind === "group" ? groupRow(best.group, true) : sectionRow(best.group, best.section, best.why)}
            </div>
          )}
          {allRest.length > 0 && (
            <div data-search-all>
              <div className={headCls}>Matches all your words</div>
              <div data-search-help>{capped("all", allRest.map((x) => x.node))}</div>
            </div>
          )}
          {weakResults.length > 0 && (
            <div className="mt-2 border-t border-slate-100 pt-2" data-search-partial>
              <div className={headCls}>Partial matches (only {partialWords.map((w) => `"${w}"`).join(", ")})</div>
              {capped("partial", weakResults.map((r, i) => pageRow(r, strongResults.length + i)))}
            </div>
          )}
          {helpWeak.length > 0 && (
            <div className="mt-2 border-t border-slate-100 pt-2" data-search-help-other>
              <button type="button" aria-expanded={mentionsOpen} data-search-mentions-toggle onClick={() => setMentionsOpen((o) => !o)}
                className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50">
                <span aria-hidden className="text-[10px] text-slate-500">{mentionsOpen ? "▾" : "▸"}</span>
                <span className="font-medium">Mentioned in {mentionGuides} How To {mentionGuides === 1 ? "guide" : "guides"}</span>
              </button>
              {mentionsOpen && <div data-search-mentions>{helpWeak.map(({ group: g, section: s, why }) => sectionRow(g, s, why))}</div>}
            </div>
          )}
        </div>
        <div className="mt-2 px-2 text-[10px] text-slate-400 flex items-center justify-between">
          <span>↑↓ to navigate · ↵ to open</span>
          <span>Need help? Ask IDA →</span>
        </div>
      </div>
    </IadmModal>
  );
}

export default GlobalSearch;
