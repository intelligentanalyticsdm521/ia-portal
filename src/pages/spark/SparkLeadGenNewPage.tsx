// SparkLeadGenNewPage — F-150/F-163 Lead Gen V1 search form (Option 3 layout).
//
// Two-column page: form on the LEFT, live preview panel on the RIGHT.
// Preview updates as the form changes — calls /leadgen/expand and
// /leadgen/locations/expand on a debounce so the customer sees what their
// search will actually do BEFORE they pay.
//
// On submit: POSTs to /leadgen/jobs and navigates to the progress page.
//
// Reference: C:\dev\claude code\overnight-report\30_LEADGEN_V1_SPEC.md
import { LeadQualityTrend } from "../../components/spark/LeadQualityTrend";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { LeadGenTermsLink, LeadGenTermsNotice } from "../../components/spark/LeadGenTermsLink";
// B19 — the household form and the server-driven model chooser.
import { B2cHouseholdForm } from "../../components/spark/B2cHouseholdForm";
import {
  type SearchModelKey, type SearchModelRow,
  FALLBACK_MODELS, modelByKey, resolveModel,
} from "../../lib/b2cSearch";
import {
  type LeadGenCredits, type LeadGenForecast, type LeadsOffers,
  friendlyApiError, hasLeadsPackage, hasIncludedLeads, splitRun, overCapSentence,
} from "../../lib/leadgenBilling";
// Leads are hard-capped (Brandon, 21 Oct 2026): what the business has, and the
// two ways to get more, both an OLIVER checkout.
import { LeadsBalancePanel } from "../../components/spark/LeadsBalancePanel";
import { getLeadsOffers } from "../../lib/billingApi";
import { useAccessToken } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import {
  type ExpandedKeyword, withTypedTopics, mergeExpansions, categoryPayloadFrom,
} from "../../lib/leadgenCategories";
// 2026-10-01 — a picked category's topics sit under its chip; a saved search
// opens here ready to change (a row on the Lead Inbox's Saved Searches tab).
import { LeadGenCategoryTopics } from "../../components/spark/LeadGenCategoryTopics";
import {
  type SavedSearch, type SavedCategory, SAVED_SEARCHES_PATH,
  prefillFromSaved, savedCategoriesOf, excludedFromSaved, saveRequestFor,
} from "../../lib/leadgenSavedSearch";
// 21 Oct 2026 — Local only, the ideal-customer questions, who the client sells
// to, and the typed topics shown apart from the ones the system adds.
import {
  ROLE_CHOICES, IDEAL_QUESTION_EXAMPLE, LOCAL_ONLY_HELP,
  idealQuestionsPayload, rolesPayload, splitTopics,
} from "../../lib/leadSearchOptions";
// 18 Nov 2026 — the strong fit questions (lead fit check, approved mockup screen 3).
import { type FitQuestionRow, fitQuestionsPayload } from "../../lib/leadFit";
import { LeadFitQuestions } from "../../components/spark/LeadFitQuestions";
import {
  Search, MapPin, Sparkles, Target, Clock, Play, Save,
  X, ChevronDown, Check, Tag, Snowflake, Building2, Info, CalendarClock,
  Mailbox, Users, Lock,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type SearchMode = "strict" | "focused" | "balanced" | "broad";

// `custom: true` (id 0) = the customer typed a category the taxonomy does not have
// (Brandon 2026-09-04: "snow removal"). It is searchable through its topics and is
// queued for the category review server-side.
interface CategoryHit { id: number; name: string; industry_id?: number | null; is_curated?: boolean | number | null; custom?: boolean }
interface TermHit { id: number; term: string; weight?: number }
interface CityHit { id: number; name: string; state: string }
interface ZipHit { zip: string; city?: string; state?: string }
// Backend (/api/v1/leadgen/states) returns { id, abbr, name }. The form binds
// to `abbr` (the 2-letter postal code) because /leadgen/cities/autocomplete
// expects ?state=ABBR.
interface StateRow { id: number; abbr: string; name: string }

// A13 — the keyword shape and the three merge/attribution rules live in
// lib/leadgenCategories (pure, and pinned by test/leadgenCategories.test.mjs)
// so the preview can never disagree with what the server will actually run.
// Backend (/api/v1/leadgen/locations/expand) returns
// { data: { cities: [{id, name, lat, lon, miles}], zips, origin } }.
// Cities don't carry a state in the response (the request scoped them), but
// the page needs one for display — fill it from form.state on read.
interface ExpandedCity { city_id: number; name: string; state: string; miles: number }
interface ExpandLocResponse { cities: ExpandedCity[]; zip_count: number }

// ─────────────────────────────────────────────────────────────────────────────
// B18 — the search model chooser.
//
// SCOPE_GROWTH_GAPS §3B: a Find run looks for BUSINESSES or for HOUSEHOLDS, and
// that is a choice made here, before anything else on the form. Only B2B can be
// picked today. The other two cards are visible and locked on purpose: the model
// split is the honest answer to "can you find me homeowners", and a client who
// can see what is coming (and when, and with which limits) does not have to ask.
//
// The B2C card states the hard rule in the client's own words, because it is the
// rule they will be held to: direct mail only, and the system cannot store an
// email address or phone number for those records at all (C2/N2 + the CHECK
// constraints in LUMEN migration 164).
type SearchModel = SearchModelKey;

// B18 kept this list in the component. B19 moved it to the server (see
// FALLBACK_MODELS in lib/b2cSearch, which is what renders until the fetch
// answers): whether B2C is available is a switch on LUMEN, and a card that
// hardcodes "Coming in October" is a card that still says October in December.

/** B19 — the icon per model. Everything else about a card (its label, whether
 *  it is available, the pill and the sentence) now comes from the SERVER, so a
 *  locked card and a switched-on backend cannot disagree and nobody has to
 *  remember to edit a component in October. */
const MODEL_ICON: Record<SearchModel, typeof Building2> = {
  b2b: Building2,
  b2c_mail: Mailbox,
  blended: Users,
};

function ModelChooser({
  value, onChange, models,
}: {
  value: SearchModel;
  onChange: (m: SearchModel) => void;
  models: SearchModelRow[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {models.map((row) => {
        const m = { key: row.key, label: row.label, blurb: row.message, note: row.note ?? undefined, available: row.available };
        const Icon = MODEL_ICON[row.key] ?? Building2;
        const selected = value === m.key;
        return (
          <button
            key={m.key}
            type="button"
            disabled={!m.available}
            aria-pressed={selected}
            onClick={() => m.available && onChange(m.key)}
            className={[
              "text-left rounded-lg border p-3 transition",
              selected ? "border-[#EF6C33] bg-orange-50" : "border-slate-200 bg-white",
              m.available ? "hover:border-slate-300 cursor-pointer" : "opacity-60 cursor-not-allowed",
            ].join(" ")}
          >
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-800">
              <Icon className="h-3.5 w-3.5 text-slate-500" />
              {m.label}
              {!m.available && <Lock className="h-3 w-3 text-slate-400" />}
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-600">{m.blurb}</p>
            {m.note && (
              <span className="mt-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                {m.note}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface FormState {
  // A13 — more than one Business Category in one search (D31).
  categories: CategoryHit[];
  terms: TermHit[];
  searchMode: SearchMode;
  state: string;
  cities: CityHit[];
  radiusMiles: number;
  zipMode: "auto" | "specify";
  zips: ZipHit[];
  includeCold: boolean;
  maxLeads: number;
  // 21 Oct 2026 — the lead-search options (LUMEN searchOptionsFromBody).
  localOnly: boolean;
  idealQuestions: [string, string];
  targetRoles: string[];
  rolesOther: string;
  // 18 Nov 2026 — up to five strong fit questions, the opener's closing ask, the preset.
  fitRows: FitQuestionRow[];
  fitAsk: string;
  fitPreset: string | null;
}

const EMPTY_FORM: FormState = {
  categories: [],
  terms: [],
  searchMode: "balanced",
  state: "",
  cities: [],
  radiusMiles: 30,
  zipMode: "auto",
  zips: [],
  includeCold: false,
  maxLeads: 100,
  localOnly: true,
  idealQuestions: ["", ""],
  targetRoles: [],
  rolesOther: "",
  fitRows: [],
  fitAsk: "",
  fitPreset: null,
};

const SEARCH_MODES: Array<{ value: SearchMode; label: string; help: string }> = [
  { value: "strict",   label: "Strict",   help: "Only the exact terms you provide. Narrowest results, highest precision." },
  { value: "focused",  label: "Focused",  help: "Direct synonyms only (~3 terms). Tight relevance, fewer misses." },
  { value: "balanced", label: "Balanced", help: "Closely related business types (10–15 terms). Recommended default." },
  { value: "broad",    label: "Broad",    help: "Adjacent industries too (25–40 terms). More volume, less precision." },
];

const RADIUS_STEPS = [0, 5, 10, 25, 30, 50, 100];

// Slider bounds until /leadgen/credits answers (then the real package drives them).
const MAX_LEADS_CAP = 100;
// Slider step (Brandon 2026-09-04: one-off minimum 10, steps of 5). The server
// caps a run at 1000.
const LEADS_STEP = 5;
const LEADS_HARD_CAP = 1000;

// ─────────────────────────────────────────────────────────────────────────────
// Hooks: debounced value + autocomplete helpers
// ─────────────────────────────────────────────────────────────────────────────

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// ─────────────────────────────────────────────────────────────────────────────
// Generic autocomplete combobox
// ─────────────────────────────────────────────────────────────────────────────

interface ComboProps<T> {
  placeholder: string;
  value: string;
  onChange: (s: string) => void;
  results: T[];
  loading: boolean;
  onPick: (item: T) => void;
  renderItem: (item: T) => React.ReactNode;
  disabled?: boolean;
  icon?: React.ReactNode;
  /** Brandon 2026-09-04: "I should just be able to select this and it should say
   *  custom option." When set, the dropdown always offers a selectable row that
   *  hands the typed text back (label from customLabel). */
  onPickCustom?: (value: string) => void;
  customLabel?: (value: string) => string;
  emptyText?: string;
  /** Enter key. Brandon 2026-09-04: "it says press Enter to add it as a custom
   *  term, but it doesn't accept me pressing enter" — it was never wired. */
  onEnter?: (value: string, firstResult: T | null) => void;
}

function AutocompleteCombo<T>({
  placeholder, value, onChange, results, loading, onPick, renderItem, disabled, icon,
  onPickCustom, customLabel, emptyText, onEnter,
}: ComboProps<T>) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={wrapRef}>
      <div className="relative">
        {icon && <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</div>}
        <input
          type="text"
          disabled={disabled}
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setOpen(false); return; }
            if (e.key !== "Enter") return;
            e.preventDefault();
            const txt = value.trim();
            if (!txt) return;
            if (onEnter) { onEnter(txt, results.length ? results[0] : null); setOpen(false); return; }
            if (results.length) { onPick(results[0]); setOpen(false); }
          }}
          placeholder={placeholder}
          className={`w-full text-sm border border-slate-300 rounded px-3 py-2 focus:outline-none focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33] disabled:bg-slate-50 disabled:text-slate-400 ${icon ? "pl-8" : ""}`}
        />
      </div>
      {open && (value.length > 0 || results.length > 0) && (
        <div className="absolute z-30 mt-1 w-full bg-white rounded-md border border-slate-200 shadow-lg max-h-60 overflow-y-auto">
          {loading && (
            <div className="px-3 py-2 text-xs text-slate-400">Searching…</div>
          )}
          {!loading && results.length === 0 && value.trim() && !onPickCustom && (
            <div className="px-3 py-2 text-xs text-slate-400">{emptyText || "No matches: press Enter to add it as a custom term."}</div>
          )}
          {results.map((r, i) => (
            <button
              key={i}
              type="button"
              onClick={() => { onPick(r); setOpen(false); }}
              className="w-full text-left px-3 py-1.5 text-sm hover:bg-orange-50 hover:text-orange-900 flex items-center justify-between"
            >
              {renderItem(r)}
            </button>
          ))}
          {!loading && onPickCustom && value.trim().length >= 2 && (
            <button
              type="button"
              onClick={() => { onPickCustom(value.trim()); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm border-t border-slate-100 text-[#EF6C33] hover:bg-orange-50 flex items-center gap-2"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{customLabel ? customLabel(value.trim()) : `Use "${value.trim()}" as a custom option`}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

/** `embedded`: drawn as the New search tab of Leads > Find leads (2 Nov 2026), no sticky header of its own. */
export function SparkLeadGenNewPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { get, post, patch, ready } = useSparkApi();
  const navigate = useNavigate();
  // A row on the Lead Inbox's Saved Searches tab opens this form on ?edit=<id>.
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  /** The saved search this form is editing — Save updates it in place. */
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  // B18 — the search model. Only "b2b" is selectable, so this is the value the
  // job is created with today; the B2C form and its adapter are step B19, after
  // the vendor contract. Held in its own state rather than in FormState because
  // nothing in the form below depends on it yet, and a field the submit payload
  // does not carry has no business pretending to be part of the form.
  const [model, setModel] = useState<SearchModel>("b2b");
  // B19 — which models this business may pick, from the server. FALLBACK_MODELS
  // (B2C locked) is what renders until it answers: the safe default for a
  // switch is off, and a card that flashes unlocked and then locks is a card
  // that got somebody's hopes up.
  const [models, setModels] = useState<SearchModelRow[]>(FALLBACK_MODELS);
  const [submitting, setSubmitting] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [error, setError] = useState<unknown>(null);

  // ── autocomplete state ──────────────────────────────────────────────────
  const [catQuery, setCatQuery] = useState("");
  const [catResults, setCatResults] = useState<CategoryHit[]>([]);
  const [catLoading, setCatLoading] = useState(false);
  const debouncedCat = useDebounced(catQuery, 200);
  // F-LG.158: "Top 25" curated-only filter for the category autocomplete.
  const [catTop25Only, setCatTop25Only] = useState(false);

  const [termQuery, setTermQuery] = useState("");
  const [termResults, setTermResults] = useState<TermHit[]>([]);
  const [termLoading, setTermLoading] = useState(false);
  const debouncedTerm = useDebounced(termQuery, 200);

  const [states, setStates] = useState<StateRow[]>([]);

  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<CityHit[]>([]);
  const [cityLoading, setCityLoading] = useState(false);
  const debouncedCity = useDebounced(cityQuery, 200);

  const [zipQuery, setZipQuery] = useState("");
  const [zipResults, setZipResults] = useState<ZipHit[]>([]);
  const [zipLoading, setZipLoading] = useState(false);
  const debouncedZip = useDebounced(zipQuery, 200);

  // ── live preview state ──────────────────────────────────────────────────
  const [previewKw, setPreviewKw] = useState<ExpandedKeyword[]>([]);
  const [previewKwLoading, setPreviewKwLoading] = useState(false);
  const [previewLoc, setPreviewLoc] = useState<ExpandLocResponse>({ cities: [], zip_count: 0 });
  const [previewLocLoading, setPreviewLocLoading] = useState(false);
  // Brandon 2026-09-04: "we should be able to deselect cities and expanded
  // keywords … so someone can say oh I don't want this general contractor."
  // Exclusions are kept by value so they survive a preview refresh; the job
  // runs exactly the ACTIVE lists (server prefers expanded_terms / expanded_city_ids).
  const [excludedTerms, setExcludedTerms] = useState<Set<string>>(new Set());
  const [excludedCityIds, setExcludedCityIds] = useState<Set<number>>(new Set());
  const toggleTerm = (term: string) => setExcludedTerms((prev) => { const n = new Set(prev); if (n.has(term)) n.delete(term); else n.add(term); return n; });
  const toggleCity = (id: number) => setExcludedCityIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const activeKw = useMemo(() => previewKw.filter((k) => !excludedTerms.has(k.term)), [previewKw, excludedTerms]);
  // 21 Oct 2026 — the preview's topics, the typed ones apart from the added ones.
  const topicGroups = useMemo(() => {
    const { primary, added } = splitTopics(previewKw, form.terms.map((t) => t.term));
    if (!added.length) return [{ key: "all", title: "Topics", items: primary }];
    return [
      { key: "yours", title: "Your topics, searched first", items: primary },
      { key: "added", title: "Topics we added, searched after yours", items: added },
    ].filter((g) => g.items.length);
  }, [previewKw, form.terms]);
  // A category's own topics: the expansion's rows filed under it (first claim
  // wins across categories — the same attribution the job uses).
  const sameName = (a: string | null | undefined, b: string) => (a || "").trim().toLowerCase() === b.trim().toLowerCase();
  const topicsFor = (c: CategoryHit) => previewKw.filter((k) => sameName(k.category, c.name));
  const activeCities = useMemo(() => previewLoc.cities.filter((c) => !excludedCityIds.has(c.city_id)), [previewLoc, excludedCityIds]);

  // Tenant billing facts — package, included/remaining leads this period, the
  // per-lead rate for extras (from Stripe), card on file. Drives the slider,
  // the live estimate and the Start gate. GET /leadgen/credits (LUMEN-API).
  const [credits, setCredits] = useState<LeadGenCredits | null>(null);

  // ── Edit and run: fill the form from a saved search ──────────────────────
  // Removed topics are not stored: a saved category's topics are the ones that
  // were still ticked, so once its topics are expanded again every other topic
  // it offers comes back UNticked (excludedFromSaved). Held in a ref until the
  // first expansion of the prefilled form lands.
  const pendingSaved = useRef<SavedCategory[] | null>(null);
  useEffect(() => {
    if (!ready || !editId) return;
    let cancelled = false;
    (async () => {
      try {
        // GET /api/v1/leadgen/profiles → { data: SavedSearch[] }
        const r = await get<{ data: SavedSearch[] }>("/api/v1/leadgen/profiles");
        if (cancelled) return;
        const found = (r?.data || []).find((p) => String(p.id) === String(editId));
        if (!found) { setError(new Error("That saved search was not found.")); return; }
        pendingSaved.current = savedCategoriesOf(found);
        setExcludedTerms(new Set());
        setExcludedCityIds(new Set());
        setForm((f) => ({ ...f, ...prefillFromSaved(found, f.maxLeads) }));
        setEditing({ id: String(found.id), name: found.name });
        setProfileName(found.name);
      } catch (err) {
        if (!cancelled) setError(friendlyApiError(err));
      }
    })();
    return () => { cancelled = true; };
  }, [editId, get, ready]);
  useEffect(() => {
    if (!pendingSaved.current || previewKwLoading || previewKw.length === 0) return;
    setExcludedTerms(excludedFromSaved(previewKw, pendingSaved.current));
    pendingSaved.current = null;
  }, [previewKw, previewKwLoading]);

  // B19 — which models this business may pick. FALLBACK_MODELS (B2C locked) is
  // what renders until this answers, and what stays if it never does: the safe
  // default for a switch is off, and an unreachable endpoint must never be the
  // reason a switched-off product looks switched on.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await get<{ data: { models: SearchModelRow[] } }>("/api/v1/leadgen/models");
        if (cancelled) return;
        const rows = r?.data?.models;
        if (Array.isArray(rows) && rows.length) {
          setModels(rows);
          // A model that stops being available while somebody is on it falls
          // back to B2B rather than leaving them on a form that cannot submit.
          setModel((cur) => resolveModel(rows, cur));
        }
      } catch {
        // Keep the locked fallback.
      }
    })();
    return () => { cancelled = true; };
  }, [get, ready]);

  // Load states once on mount.
  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        // GET /api/v1/leadgen/states → { data: [{ id, abbr, name }] }
        const r = await get<{ data: StateRow[] }>("/api/v1/leadgen/states");
        setStates(r?.data || []);
      } catch {
        // Endpoint not live yet — leave empty so the dropdown renders disabled.
      }
    })();
  }, [get, ready]);

  // Load the leads once on mount, and again after an upgrade (creditsKey).
  // Silent-fail leaves credits=null; the server still enforces the cap.
  const [creditsKey, setCreditsKey] = useState(0);
  // The two offers (OLIVER): the next package and the one-time lead price.
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [offers, setOffers] = useState<LeadsOffers | null>(null);
  useEffect(() => {
    if (!activeTenantId) return;
    let cancelled = false;
    (async () => {
      try {
        const t = await getToken();
        const o = await getLeadsOffers({ token: t.accessToken, tenantId: activeTenantId });
        if (!cancelled) setOffers(o);
      } catch { if (!cancelled) setOffers(null); }
    })();
    return () => { cancelled = true; };
  }, [activeTenantId, getToken, creditsKey]);
  // Back from the one-time leads checkout: they are added when the payment has
  // gone through (a few seconds), so say so and read the balance again.
  const purchased = Number(searchParams.get("leads_purchased")) || 0;
  const upgraded = searchParams.get("leads_upgraded");
  useEffect(() => {
    if (!purchased && !upgraded) return;
    const timer = setTimeout(() => setCreditsKey((k) => k + 1), 4000);
    return () => clearTimeout(timer);
  }, [purchased, upgraded]);
  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        // GET /api/v1/leadgen/credits → { data: LeadGenCredits }
        const r = await get<{ data: LeadGenCredits }>("/api/v1/leadgen/credits");
        if (r?.data) {
          const d = r.data;
          setCredits({
            ...d,
            included: Number(d.included) || 0,
            remaining: Number(d.remaining) || 0,
            base_included: Number(d.base_included) || 0,
            base_remaining: Number(d.base_remaining) || 0,
            one_time_remaining: Number(d.one_time_remaining) || 0,
            delivered_this_period: Number(d.delivered_this_period) || 0,
            reserved_in_flight: Number(d.reserved_in_flight) || 0,
          });
        }
      } catch {
        // Silent — no balance card; the server still enforces the cap.
      }
    })();
  }, [get, ready, creditsKey]);

  // Category autocomplete.
  useEffect(() => {
    // When "Top 25 only" is on, allow empty query (we want to browse the list).
    const minLen = catTop25Only ? 0 : 2;
    if (!ready || debouncedCat.trim().length < minLen) {
      if (!catTop25Only) setCatResults([]);
      return;
    }
    let cancelled = false;
    setCatLoading(true);
    (async () => {
      try {
        // F-LG.158: curated=1 → only the locked Top-25 categories.
        const curatedParam = catTop25Only ? "&curated=1" : "";
        const r = await get<{ data: CategoryHit[] }>(`/api/v1/leadgen/categories/autocomplete?q=${encodeURIComponent(debouncedCat)}${curatedParam}`);
        if (!cancelled) setCatResults(r?.data || []);
      } catch {
        if (!cancelled) setCatResults([]);
      } finally {
        if (!cancelled) setCatLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedCat, get, ready, catTop25Only]);

  // 2026-10-01 (Brandon): the category box lists CATEGORIES ONLY. It used to
  // list matching search TOPICS under its own heading as well, and picking one
  // ("electrician schools", a topic from another category) turned the topic into
  // a custom category. A topic is typed in the Search Topics box; a category's
  // own topics are shown under its chip once it is picked.

  // Term autocomplete (scoped to category if present).
  useEffect(() => {
    if (!ready || debouncedTerm.trim().length < 2) { setTermResults([]); return; }
    let cancelled = false;
    setTermLoading(true);
    (async () => {
      try {
        const scoped = form.categories.find((c) => c.id > 0 && c.industry_id);
        const indParam = scoped?.industry_id ? `industry_id=${scoped.industry_id}&` : "";
        // GET /api/v1/leadgen/terms/autocomplete?industry_id=&q=
        const r = await get<{ data: TermHit[] }>(`/api/v1/leadgen/terms/autocomplete?${indParam}q=${encodeURIComponent(debouncedTerm)}`);
        if (!cancelled) setTermResults(r?.data || []);
      } catch {
        if (!cancelled) setTermResults([]);
      } finally {
        if (!cancelled) setTermLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedTerm, get, ready, form.categories]);

  // City autocomplete (requires a state).
  useEffect(() => {
    if (!ready || !form.state || debouncedCity.trim().length < 2) { setCityResults([]); return; }
    let cancelled = false;
    setCityLoading(true);
    (async () => {
      try {
        // GET /api/v1/leadgen/cities/autocomplete?state=&q=
        const r = await get<{ data: CityHit[] }>(`/api/v1/leadgen/cities/autocomplete?state=${form.state}&q=${encodeURIComponent(debouncedCity)}`);
        if (!cancelled) setCityResults(r?.data || []);
      } catch {
        if (!cancelled) setCityResults([]);
      } finally {
        if (!cancelled) setCityLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedCity, form.state, get, ready]);

  // ZIP autocomplete (only in specify mode). Backend requires &state= and
  // returns { zip5, lat, lon, city_name } — adapt to ZipHit shape on read.
  useEffect(() => {
    if (!ready || form.zipMode !== "specify" || !form.state || debouncedZip.trim().length < 3) { setZipResults([]); return; }
    let cancelled = false;
    setZipLoading(true);
    (async () => {
      try {
        // GET /api/v1/leadgen/zips/autocomplete?state=ABBR&q=
        const r = await get<{ data: Array<{ zip5: string; city_name?: string }> }>(`/api/v1/leadgen/zips/autocomplete?state=${form.state}&q=${encodeURIComponent(debouncedZip)}`);
        if (!cancelled) {
          const rows: ZipHit[] = (r?.data || []).map((z) => ({
            zip: z.zip5,
            city: z.city_name,
            state: form.state,
          }));
          setZipResults(rows);
        }
      } catch {
        if (!cancelled) setZipResults([]);
      } finally {
        if (!cancelled) setZipLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedZip, form.zipMode, form.state, get, ready]);

  // ── live keyword expansion preview ──────────────────────────────────────
  // A13 — one expansion PER selected category, so the preview shows what each
  // one contributes and the job can search them in rotation. A custom category
  // (id 0) has no taxonomy expansion; its own name is the seed.
  const kwInputs = useMemo(() => ({
    cats: form.categories.map((c) => ({ id: c.id > 0 ? c.id : null, name: c.name, custom: !!c.custom })),
    termTexts: form.terms.map((t) => t.term).sort(),
    mode: form.searchMode,
  }), [form.categories, form.terms, form.searchMode]);

  const debouncedKw = useDebounced(kwInputs, 350);

  useEffect(() => {
    if (!ready) return;
    // Custom-only searches (no taxonomy category, typed topics) still get a preview.
    if (!debouncedKw.cats.length && debouncedKw.termTexts.length === 0) {
      setPreviewKw([]); return;
    }
    let cancelled = false;
    setPreviewKwLoading(true);
    (async () => {
      // POST /api/v1/leadgen/expand body { keywords: [string], mode, category_id }
      // → { data: { terms: [{id, term, weight, source}], unknown, mode, threshold, stats } }
      type ExpandResp = { data: { terms: ExpandedKeyword[] } };
      const expandFor = async (cat: { id: number | null; name: string; custom: boolean } | null) => {
        // A custom category is seeded from its own NAME; a taxonomy category from
        // its id alone. The typed topics get their OWN call, filed under no
        // category (21 Oct 2026, dev click: sent with the first category's call
        // they replaced that category's topics, so picking "Real Estate Agents and
        // Brokers" and typing "property management" previewed one keyword instead
        // of fifteen; and filing a typed topic under whichever category came
        // first would be a guess, and we do not guess).
        const keywords = cat && cat.custom ? [cat.name] : (!cat ? debouncedKw.termTexts : []);
        try {
          const r = await post<ExpandResp>("/api/v1/leadgen/expand", {
            keywords,
            mode: debouncedKw.mode,
            category_id: cat ? cat.id : null,
          });
          const rows = (r?.data?.terms || []).map((k) => ({ ...k, category: cat ? cat.name : null }));
          // The typed topics themselves are always searched (the server seeds the
          // job from them when expansion has nothing) — show them in the preview
          // so a custom topic like "snow" never previews as "0 keywords".
          return withTypedTopics(rows, cat && cat.custom ? [cat.name] : [], cat ? cat.name : null);
        } catch {
          return withTypedTopics([], cat && cat.custom ? [cat.name] : [], cat ? cat.name : null);
        }
      };
      const lists = await Promise.all([
        ...debouncedKw.cats.map((c) => expandFor(c)),
        ...(debouncedKw.termTexts.length || !debouncedKw.cats.length ? [expandFor(null)] : []),
      ]);
      // Topics the customer typed outside every category are still searched.
      const merged = withTypedTopics(mergeExpansions(lists), debouncedKw.termTexts, null);
      if (!cancelled) { setPreviewKw(merged); setPreviewKwLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [debouncedKw, post, ready]);

  // ── live location expansion preview ─────────────────────────────────────
  const locInputs = useMemo(() => ({
    state: form.state,
    cityIds: form.cities.map((c) => c.id).sort(),
    radiusMiles: form.radiusMiles,
    zipMode: form.zipMode,
    zips: form.zips.map((z) => z.zip).sort(),
  }), [form.state, form.cities, form.radiusMiles, form.zipMode, form.zips]);

  const debouncedLoc = useDebounced(locInputs, 350);

  useEffect(() => {
    if (!ready) return;
    if (!debouncedLoc.state || (debouncedLoc.cityIds.length === 0 && debouncedLoc.zips.length === 0)) {
      setPreviewLoc({ cities: [], zip_count: 0 });
      return;
    }
    let cancelled = false;
    setPreviewLocLoading(true);
    (async () => {
      try {
        // POST /api/v1/leadgen/locations/expand → { data: { cities, zips, zip_count, origin } }
        type LocResp = { data: { cities: ExpandedCity[]; zip_count: number } };
        const r = await post<LocResp>("/api/v1/leadgen/locations/expand", {
          state: debouncedLoc.state,
          city_ids: debouncedLoc.cityIds,
          radius_miles: debouncedLoc.radiusMiles,
          zip_mode: debouncedLoc.zipMode,
          zips: debouncedLoc.zips,
        });
        if (!cancelled) {
          const cities = (r?.data?.cities || []).map((c) => ({
            ...c,
            state: c.state || debouncedLoc.state,
          }));
          setPreviewLoc({ cities, zip_count: r?.data?.zip_count || 0 });
        }
      } catch {
        if (!cancelled) setPreviewLoc({ cities: [], zip_count: 0 });
      } finally {
        if (!cancelled) setPreviewLocLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedLoc, post, ready]);

  // ── derived (leads are hard-capped, Brandon 21 Oct 2026) ───────────────
  // A run takes the month's own leads first, then extra (one-time) leads, and
  // never more than is left: past it, Start Search is off and the panel offers
  // the upgrade and the one-time leads. Nothing is ever charged per run.
  const subscriber = hasIncludedLeads(credits);
  // Scheduled searches stay a package feature (decision B5).
  const packageHolder = hasLeadsPackage(credits);
  const minLeads = LEADS_STEP;
  const dynamicMaxCap = credits
    ? Math.min(LEADS_HARD_CAP, Math.max(100, Math.ceil((credits.remaining + 100) / 50) * 50))
    : MAX_LEADS_CAP;
  const split = useMemo(() => splitRun(credits, form.maxLeads), [credits, form.maxLeads]);
  const overCap = !!credits && split.short > 0;
  const overCapText = overCapSentence(credits, form.maxLeads, offers);

  // A13 — each selected category travels with the terms it actually contributed,
  // taken from the ACTIVE preview so a keyword the customer switched off is not
  // searched under any category. The server round-robins these lists.
  const categoryPayload = useMemo(
    () => categoryPayloadFrom(form.categories, activeKw),
    [form.categories, activeKw],
  );

  const estTimeStr = "4–7 min";

  // ── X1 pre-run forecast ────────────────────────────────────────────────
  // The server measures the pool with a handful of FREE Hunter Discover calls
  // and answers with a BAND and, when the search looks tight, one soft sentence.
  // We show the sentence and nothing else — there is never a count in here, and
  // it never blocks Start Search or widens anything on the customer's behalf.
  // The server caches its measurement for 10 minutes, so re-previewing is free.
  const [forecast, setForecast] = useState<LeadGenForecast | null>(null);
  const forecastInputs = useMemo(() => ({
    cats: categoryPayload,
    terms: activeKw.map((k) => k.term),
    cityIds: activeCities.map((c) => c.city_id),
    state: form.state,
    target: form.maxLeads,
  }), [categoryPayload, activeKw, activeCities, form.state, form.maxLeads]);
  const debouncedForecast = useDebounced(forecastInputs, 700);

  useEffect(() => {
    if (!ready) return;
    const f = debouncedForecast;
    if (!f.terms.length || !f.cityIds.length) { setForecast(null); return; }
    let cancelled = false;
    (async () => {
      try {
        // POST /api/v1/leadgen/estimate → { data: { …, forecast: { band, message } } }
        type EstimateResp = { data?: { forecast?: LeadGenForecast | null } };
        const r = await post<EstimateResp>("/api/v1/leadgen/estimate", {
          target_count: f.target,
          max_leads: f.target,
          categories: f.cats,
          expanded_terms: f.terms,
          expanded_city_ids: f.cityIds,
          state: f.state,
        });
        if (!cancelled) setForecast(r?.data?.forecast ?? null);
      } catch {
        // A forecast is a courtesy. Losing it must never colour the page.
        if (!cancelled) setForecast(null);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedForecast, post, ready]);

  // Brandon 2026-09-04: a topic that is not a taxonomy category ("snow removal")
  // must still be searchable — a custom search topic is enough; the server seeds
  // the job from it and queues it for the quarterly category review.
  const hasSeed = form.categories.length > 0 || form.terms.length > 0;
  const canSubmit =
    hasSeed &&
    !!form.state &&
    (form.cities.length > 0 || form.zips.length > 0) &&
    (previewKw.length === 0 || activeKw.length > 0) &&
    (previewLoc.cities.length === 0 || activeCities.length > 0) &&
    form.maxLeads >= minLeads &&
    !overCap &&
    !submitting;

  // ── handlers ───────────────────────────────────────────────────────────
  function addTerm(t: TermHit) {
    if (form.terms.some((x) => x.id === t.id || x.term.toLowerCase() === t.term.toLowerCase())) return;
    setForm({ ...form, terms: [...form.terms, t] });
    setTermQuery("");
  }
  function addCustomTermText(raw: string) {
    const txt = raw.trim();
    if (!txt) return;
    if (form.terms.some((x) => x.term.toLowerCase() === txt.toLowerCase())) { setTermQuery(""); return; }
    // Custom terms use a synthetic negative id so the backend knows it's free-text.
    setForm({ ...form, terms: [...form.terms, { id: -Date.now(), term: txt }] });
    setTermQuery("");
  }
  function addCustomTerm() { addCustomTermText(termQuery); }
  // Enter in the topics box: an exact taxonomy match is taken as-is, anything else
  // is added as a custom term (the placeholder always promised this).
  function onTopicEnter(txt: string, first: TermHit | null) {
    if (first && first.term.toLowerCase() === txt.toLowerCase()) { addTerm(first); return; }
    addCustomTermText(txt);
  }
  // A13 — add a category to the list; picking the same one twice is a no-op.
  function addCategory(c: CategoryHit) {
    const dup = form.categories.some((x) => (c.id > 0 ? x.id === c.id : x.name.toLowerCase() === c.name.toLowerCase()));
    if (!dup) setForm({ ...form, categories: [...form.categories, c] });
    setCatQuery("");
  }
  function removeCategory(c: CategoryHit) {
    setForm({
      ...form,
      categories: form.categories.filter((x) => x !== c),
      // A custom category put its own name in as a topic; take it back out with it.
      terms: c.custom ? form.terms.filter((t) => t.term.toLowerCase() !== c.name.toLowerCase()) : form.terms,
    });
  }
  // Enter in the category box: exact category match wins, else custom category.
  function onCategoryEnter(txt: string, first: CategoryHit | null) {
    if (first && first.name.toLowerCase() === txt.toLowerCase()) { addCategory(first); return; }
    if (!catTop25Only) pickCustomCategory(txt);
    else if (first) addCategory(first);
  }
  // Brandon 2026-09-04: a typed category with no taxonomy match becomes a CUSTOM
  // category — and its text is also the first search topic, so the preview and the
  // job have a seed. Server-side the term is queued for the category review.
  function pickCustomCategory(txt: string) {
    const name = txt.trim();
    if (!name) return;
    if (form.categories.some((x) => x.name.toLowerCase() === name.toLowerCase())) { setCatQuery(""); return; }
    const already = form.terms.some((x) => x.term.toLowerCase() === name.toLowerCase());
    setForm({
      ...form,
      categories: [...form.categories, { id: 0, name, industry_id: null, custom: true }],
      terms: already ? form.terms : [...form.terms, { id: -Date.now(), term: name }],
    });
    setCatQuery("");
  }
  function addCity(c: CityHit) {
    if (form.cities.some((x) => x.id === c.id)) return;
    setForm({ ...form, cities: [...form.cities, c] });
    setCityQuery("");
  }
  function addZip(z: ZipHit) {
    if (form.zips.some((x) => x.zip === z.zip)) return;
    setForm({ ...form, zips: [...form.zips, z] });
    setZipQuery("");
  }

  const buildPayload = useCallback(() => ({
    // Legacy single-category keys: kept so an older server (and the saved-profile
    // row's own columns) still see the first taxonomy category.
    customer_category_id: form.categories.find((c) => c.id > 0)?.id ?? null,
    industry_id: form.categories.find((c) => c.id > 0)?.industry_id ?? null,
    // custom category (no taxonomy match) — the server queues it for the category review
    custom_category_text: form.categories.find((c) => c.custom)?.name ?? null,
    categories: categoryPayload,
    terms: form.terms.map((t) => ({ id: t.id > 0 ? t.id : null, term: t.term })),
    // 2026-09-04 — the job must run exactly what the Live Preview showed. The
    // preview's expanded keyword list and radius-resolved cities go with the
    // request; the raw form (manual topics, anchor cities) stays for the record.
    // Only the ACTIVE (not deselected) keywords and cities go to the job.
    expanded_terms: activeKw.map((t) => t.term),
    expanded_city_ids: activeCities.map((c) => c.city_id),
    // 2026-10-01 — the server stores the ANCHOR cities + radius and expands
    // them at every run; only a deselection makes it keep the exact list.
    deselected_city_ids: [...excludedCityIds],
    search_mode: form.searchMode,
    state: form.state,
    city_ids: form.cities.map((c) => c.id),
    radius_miles: form.radiusMiles,
    zip_mode: form.zipMode,
    zips: form.zips.map((z) => z.zip),
    include_cold_leads: form.includeCold,
    max_leads: form.maxLeads,
    // 21 Oct 2026 — saved on the search and used by the run (LUMEN migration 207).
    local_only: form.localOnly,
    ideal_questions: idealQuestionsPayload(form.idealQuestions),
    target_roles: rolesPayload(form.targetRoles, form.rolesOther),
    // 18 Nov 2026 — the strong fit questions in use (five at most), saved with the search.
    fit_questions: fitQuestionsPayload(form.fitRows, form.fitAsk, form.fitPreset),
    // 2 Oct 2026 — a run started from an opened saved search says which one, so
    // its leads read Found by "Quick search … · from Home Trades - Des Moines".
    from_saved_search: editing ? editing.name : null,
  }), [form, activeKw, activeCities, categoryPayload, editing]);

  async function handleStart() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      // POST /api/v1/leadgen/jobs returns { data: { job_id, status, ... } }
      type JobsResp = { data?: { job_id?: string | number; payment_required?: boolean } };
      const r = await post<JobsResp>("/api/v1/leadgen/jobs", buildPayload());
      const jobId = r?.data?.job_id;
      if (jobId != null) {
        navigate(`/app/spark/leadgen/jobs/${jobId}`);
      } else {
        setError(new Error("Backend returned no job_id. Endpoint may not be live yet."));
      }
    } catch (err) {
      // 402 more leads than are left (with both offers) · 503 the package could not be read
      setError(friendlyApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  // "Save" on a saved search that is open updates THAT search (PATCH, the same
  // row). "Save as new search" — and Save on a fresh form — creates a new one
  // (POST) and leaves the original exactly as it was. saveRequestFor decides.
  async function handleSaveProfile(how: "save" | "save_as_new" = "save") {
    const name = profileName.trim();
    if (!name) return;
    setSavingProfile(true);
    try {
      const req = saveRequestFor(editing ? editing.id : null, how);
      const body = { name, ...buildPayload() };
      if (req.method === "patch") {
        // PATCH /api/v1/leadgen/profiles/:id — the same row, changed in place.
        await patch(req.path, body);
      } else {
        // POST /api/v1/leadgen/profiles → { data: { id } } — a new row.
        await post(req.path, body);
      }
      setShowSaveModal(false);
      if (editing) {
        // Back to the Saved Searches tab, where the row shows the change (or
        // the new search beside the untouched original).
        navigate(SAVED_SEARCHES_PATH);
        return;
      }
      setSavedNote(`Saved "${name}".`);
      setProfileName("");
    } catch (err) {
      setError(friendlyApiError(err));
    } finally {
      setSavingProfile(false);
    }
  }
  const sameNameAsOpen = !!editing && profileName.trim().toLowerCase() === editing.name.trim().toLowerCase();

  // ── render ─────────────────────────────────────────────────────────────
  return (
    <SparkPageShell
      title={editing ? `Editing: ${editing.name}` : "New B2B Lead Search"}
      subtitle={editing
        ? "Change anything, then Save it or Start Search"
        : "Find verified B2B leads: see exactly what you're searching for before you pay"}
      help="Set your categories, location, and search mode. Pick more than one category and the search asks each of them in turn. The live preview on the right shows expanded keywords, resolved cities/ZIPs, the leads it will use and estimated runtime, and tells you when a search looks too strict to fill your order. A search uses the leads you have and is never charged."
      actions={
        <span className="inline-flex items-center gap-3">
          {/* Saved searches are a tab of the Lead Inbox (2026-10-01). */}
          <Link to={SAVED_SEARCHES_PATH} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 underline-offset-2 hover:underline">
            <Save className="h-3.5 w-3.5" /> Saved searches
          </Link>
          <LeadGenTermsLink />
        </span>
      }
      error={error}
      loading={false}
      embedded={embedded}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 p-1">
        {/* ─── LEFT: form ──────────────────────────────────────────────── */}
        <div className="space-y-6">
          {/* 21 Oct 2026 — how cold this business's recent runs were, against 5-10%. */}
          <LeadQualityTrend />
          {/* B18 — what kind of thing are we looking for? First question on the
              form, because it changes every answer under it. Only B2B runs
              today; the B2C card is the explainer, not a form. */}
          <Section
            title="What are we looking for?"
            hint="Businesses today. Household lists for postcards arrive in October, and they stay postcard-only."
          >
            <ModelChooser value={model} onChange={setModel} models={models} />
          </Section>

          {/* B19 — the household form, mounted only when the SERVER says B2C is
              available (B2C_SEARCH_ENABLED on LUMEN). With the switch off the
              card above stays locked, "Coming in October", and this never
              mounts — the lock is on the server, not in this component. */}
          {model === "b2c_mail" && (
            <Section
              title="Which households?"
              hint="Households are found by what is true about the house, not by keywords. Direct mail only."
            >
              <B2cHouseholdForm
                api={{ get, post }}
                state={form.state}
                cities={form.cities.map((c) => c.name)}
                zips={form.zips.map((z) => z.zip)}
                mocked={modelByKey(models, "b2c_mail")?.mocked === true}
              />
            </Section>
          )}

          {/* Business Categories (A13 — more than one per run) */}
          <Section
            title="Business Categories"
            hint="Add one or more. Each category brings its own search topics, shown under it: remove any you don't want searched. The search asks the categories in turn so one cannot crowd out another."
          >
            {/* 2026-10-01 — each category's topics directly under its chip, from
                the same expansion and the same excludedTerms as the Live Preview,
                so a topic removed here leaves the right pane's count at once. */}
            {form.categories.length > 0 && (
              <div className="space-y-2 mb-3" data-testid="picked-categories">
                {form.categories.map((c) => (
                  <div key={`${c.id}:${c.name}`} className="rounded-lg border border-slate-200 bg-slate-50/40 p-2.5">
                    <Chip
                      label={c.custom ? `${c.name} · custom` : c.name}
                      onRemove={() => removeCategory(c)}
                      icon={<Building2 className="h-3 w-3" />}
                    />
                    <LeadGenCategoryTopics
                      topics={topicsFor(c)}
                      excluded={excludedTerms}
                      loading={previewKwLoading}
                      onToggle={toggleTerm}
                    />
                  </div>
                ))}
              </div>
            )}
            <>
                {/* F-LG.158: Top-25 curated filter toggle */}
                <label className="flex items-center gap-2 text-[12px] text-slate-300 mb-2 select-none cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 accent-amber-400"
                    checked={catTop25Only}
                    onChange={(e) => setCatTop25Only(e.target.checked)}
                  />
                  <span>Show <span className="font-medium text-amber-300">Top 25 categories</span> only</span>
                </label>
                <AutocompleteCombo
                  placeholder={catTop25Only
                    ? "Browse the curated Top 25: type to filter"
                    : form.categories.length
                      ? "Add another business category"
                      : "Start typing a business category (e.g. plumbing contractors)"}
                  value={catQuery}
                  onChange={setCatQuery}
                  results={catResults}
                  loading={catLoading}
                  onPick={addCategory}
                  renderItem={(c) => (
                    <span className="flex-1 flex items-center justify-between">
                      <span className="font-medium">{c.name}</span>
                      {c.is_curated ? (
                        <span className="text-[10px] text-amber-300 ml-2">Top 25</span>
                      ) : null}
                    </span>
                  )}
                  icon={<Building2 className="h-3.5 w-3.5" />}
                  onPickCustom={catTop25Only ? undefined : pickCustomCategory}
                  customLabel={(v) => `Use "${v}" as a custom category`}
                  onEnter={onCategoryEnter}
                />
            </>
          </Section>

          {/* Search Topics */}
          <Section
            title="Search Topics"
            hint="Specific topics you want searched. Type one and press Enter."
          >
            <div className="flex flex-wrap gap-1.5 mb-2">
              {form.terms.map((t) => (
                <Chip
                  key={t.id}
                  label={t.term}
                  onRemove={() => setForm({ ...form, terms: form.terms.filter((x) => x.id !== t.id) })}
                  icon={<Tag className="h-3 w-3" />}
                />
              ))}
            </div>
            <AutocompleteCombo
              placeholder="Type a service, product, or topic: press Enter to add as custom"
              value={termQuery}
              onChange={setTermQuery}
              results={termResults}
              loading={termLoading}
              onPick={addTerm}
              onEnter={onTopicEnter}
              onPickCustom={addCustomTermText}
              customLabel={(v) => `Add "${v}" as a custom topic`}
              renderItem={(t) => (
                <span className="flex-1 flex items-center justify-between">
                  <span>{t.term}</span>
                  {typeof t.weight === "number" && (
                    <span className="text-[10px] text-slate-400 tabular-nums ml-2">w {t.weight.toFixed(2)}</span>
                  )}
                </span>
              )}
              icon={<Tag className="h-3.5 w-3.5" />}
            />
            <button
              type="button"
              onClick={addCustomTerm}
              disabled={!termQuery.trim()}
              className="mt-1 text-[11px] text-slate-500 hover:text-[#EF6C33] disabled:opacity-40"
            >
              + Add "{termQuery || "…"}" as custom term
            </button>
          </Section>

          {/* 21 Oct 2026 — who a good customer is: Local only, who the client
              sells to, and up to two yes/no questions the website check asks. */}
          <Section
            title="Who is a good customer?"
            hint="Saved with the search and used by every run of it."
            icon={<Users className="h-3.5 w-3.5" />}
          >
            <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 cursor-pointer hover:border-slate-300" data-testid="leadgen-local-only">
              <input
                type="checkbox"
                checked={form.localOnly}
                onChange={(e) => setForm({ ...form, localOnly: e.target.checked })}
                className="mt-0.5 accent-[#EF6C33]"
              />
              <div>
                <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#EF6C33]" />
                  Local only
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{LOCAL_ONLY_HELP}</p>
              </div>
            </label>

            <div className="mt-3" data-testid="leadgen-target-roles">
              <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide mb-1">Who do you sell to?</div>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_CHOICES.map((r) => {
                  const on = form.targetRoles.includes(r.value);
                  return (
                    <label key={r.value} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs cursor-pointer ${on ? "border-[#EF6C33] bg-orange-50 text-orange-900" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}>
                      <input
                        type="checkbox"
                        className="accent-[#EF6C33]"
                        checked={on}
                        onChange={(e) => setForm({ ...form, targetRoles: e.target.checked ? [...form.targetRoles, r.value] : form.targetRoles.filter((x) => x !== r.value) })}
                      />
                      {r.label}
                    </label>
                  );
                })}
              </div>
              <input
                type="text"
                value={form.rolesOther}
                onChange={(e) => setForm({ ...form, rolesOther: e.target.value })}
                placeholder="Other roles, separated by commas (e.g. school business manager)"
                aria-label="Other roles you sell to"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#EF6C33]/30"
              />
              <p className="text-[11px] text-slate-500 mt-1">The lead&apos;s main contact is the person in one of these roles, when the search finds one.</p>
            </div>

            <div className="mt-3" data-testid="leadgen-ideal-questions">
              <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide mb-1">Ideal customer questions (up to two)</div>
              {[0, 1].map((i) => (
                <input
                  key={i}
                  type="text"
                  maxLength={160}
                  value={form.idealQuestions[i]}
                  onChange={(e) => {
                    const next: [string, string] = [form.idealQuestions[0], form.idealQuestions[1]];
                    next[i] = e.target.value;
                    setForm({ ...form, idealQuestions: next });
                  }}
                  placeholder={i === 0 ? `e.g. ${IDEAL_QUESTION_EXAMPLE}` : "A second question (optional)"}
                  aria-label={`Ideal customer question ${i + 1}`}
                  className="mb-1.5 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#EF6C33]/30"
                />
              ))}
              <p className="text-[11px] text-slate-500">A yes/no question about the business. Its website is checked for the answer before a lead is kept; a clear &quot;no&quot; is left out.</p>
            </div>

            {/* 18 Nov 2026 — Strong fit questions (up to five), under the ideal
                customer questions, which stay exactly as they are. */}
            <LeadFitQuestions
              fitRows={form.fitRows}
              fitAsk={form.fitAsk}
              fitPreset={form.fitPreset}
              onChange={(next) => setForm((f) => ({ ...f, ...next }))}
              profileId={editing ? editing.id : null}
              get={get}
            />
          </Section>

          {/* Search Mode */}
          <Section title="Search Mode">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SEARCH_MODES.map((m) => {
                const active = form.searchMode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setForm({ ...form, searchMode: m.value })}
                    className={`text-left rounded-lg border p-3 transition ${active ? "border-[#EF6C33] bg-orange-50 ring-1 ring-[#EF6C33]" : "border-slate-200 bg-white hover:border-slate-300"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center ${active ? "border-[#EF6C33]" : "border-slate-300"}`}>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-[#EF6C33]" />}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{m.label}</span>
                      {m.value === "balanced" && <span className="text-[9px] uppercase tracking-wide text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">Default</span>}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{m.help}</p>
                  </button>
                );
              })}
            </div>
          </Section>

          {/* Location */}
          <Section title="Location" required icon={<MapPin className="h-3.5 w-3.5" />}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide">State</label>
                <div className="relative mt-0.5">
                  <select
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value, cities: [] })}
                    className="w-full text-sm border border-slate-300 rounded px-3 py-2 appearance-none focus:outline-none focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33]"
                    disabled={states.length === 0}
                  >
                    <option value="">{states.length === 0 ? "Loading states…" : "Select a state"}</option>
                    {states.map((s) => (
                      <option key={s.abbr} value={s.abbr}>{s.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide">Radius (miles)</label>
                <div className="mt-0.5 flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={RADIUS_STEPS.length - 1}
                    step={1}
                    value={RADIUS_STEPS.indexOf(form.radiusMiles) === -1 ? 4 : RADIUS_STEPS.indexOf(form.radiusMiles)}
                    onChange={(e) => setForm({ ...form, radiusMiles: RADIUS_STEPS[Number(e.target.value)] })}
                    className="flex-1 accent-[#EF6C33]"
                  />
                  <span className="text-sm font-semibold text-slate-900 tabular-nums w-16 text-right">
                    {form.radiusMiles === 0 ? "Exact" : `${form.radiusMiles} mi`}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide">Cities</label>
              <div className="flex flex-wrap gap-1.5 mt-0.5 mb-1">
                {form.cities.map((c) => (
                  <Chip
                    key={c.id}
                    label={`${c.name}${c.state ? `, ${c.state}` : ""}`}
                    onRemove={() => setForm({ ...form, cities: form.cities.filter((x) => x.id !== c.id) })}
                    icon={<MapPin className="h-3 w-3" />}
                  />
                ))}
              </div>
              <AutocompleteCombo
                placeholder={form.state ? "Add cities in this state" : "Pick a state first"}
                value={cityQuery}
                onChange={setCityQuery}
                results={cityResults}
                loading={cityLoading}
                onPick={addCity}
                renderItem={(c) => <span>{c.name}<span className="text-[10px] text-slate-400 ml-1">{c.state}</span></span>}
                disabled={!form.state}
                icon={<Search className="h-3.5 w-3.5" />}
              />
            </div>

            <div className="mt-3">
              <label className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide flex items-center gap-2">
                ZIP codes
                <div className="flex rounded border border-slate-200 overflow-hidden">
                  {(["auto", "specify"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setForm({ ...form, zipMode: mode })}
                      className={`text-[10px] px-2 py-0.5 capitalize ${form.zipMode === mode ? "bg-[#EF6C33] text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
                    >
                      {mode === "auto" ? "Auto from cities" : "Specify ZIPs"}
                    </button>
                  ))}
                </div>
              </label>
              {form.zipMode === "specify" && (
                <>
                  <div className="flex flex-wrap gap-1.5 mt-1 mb-1">
                    {form.zips.map((z) => (
                      <Chip
                        key={z.zip}
                        label={z.zip}
                        onRemove={() => setForm({ ...form, zips: form.zips.filter((x) => x.zip !== z.zip) })}
                      />
                    ))}
                  </div>
                  <AutocompleteCombo
                    placeholder="Type a ZIP code to add"
                    value={zipQuery}
                    onChange={setZipQuery}
                    results={zipResults}
                    loading={zipLoading}
                    onPick={addZip}
                    renderItem={(z) => <span><span className="font-mono">{z.zip}</span>{z.city ? <span className="text-[10px] text-slate-400 ml-2">{z.city}, {z.state}</span> : null}</span>}
                    icon={<Search className="h-3.5 w-3.5" />}
                  />
                </>
              )}
              {form.zipMode === "auto" && (
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                  <Info className="h-3 w-3" />
                  ZIPs will be resolved automatically from your cities + radius.
                </p>
              )}
            </div>
          </Section>

          {/* Cold leads + max */}
          <Section title="Volume & filters">
            <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 cursor-pointer hover:border-slate-300">
              <input
                type="checkbox"
                checked={form.includeCold}
                onChange={(e) => setForm({ ...form, includeCold: e.target.checked })}
                className="mt-0.5 accent-[#EF6C33]"
              />
              <div>
                <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Snowflake className="h-3.5 w-3.5 text-blue-500" />
                  Search cold leads
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">Includes leads you&apos;ve seen before that haven&apos;t been contacted in 90+ days.</p>
              </div>
            </label>

            <div className="mt-3">
              <label className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide flex items-center justify-between">
                <span>Max leads</span>
                <span className="text-[11px] normal-case text-slate-400">
                  {credits
                    ? `${credits.remaining.toLocaleString()} left`
                    : `Tier cap: ${MAX_LEADS_CAP}`}
                </span>
              </label>
              <div className="mt-0.5 flex items-center gap-2">
                <input
                  type="range"
                  min={minLeads}
                  max={dynamicMaxCap}
                  step={LEADS_STEP}
                  value={form.maxLeads}
                  onChange={(e) => setForm({ ...form, maxLeads: Number(e.target.value) })}
                  className="flex-1 accent-[#EF6C33]"
                />
                <span className="text-sm font-semibold text-slate-900 tabular-nums w-12 text-right">{form.maxLeads}</span>
              </div>
              {/* What this run takes — the same split the server reserves: the month's own first, then extra leads. */}
              {credits && (
                <p className="text-[11px] mt-1.5 text-slate-700" data-testid="leadgen-estimate-line">
                  {split.fromMonthly > 0 && <><span className="font-semibold">{split.fromMonthly.toLocaleString()}</span> from this month&apos;s leads</>}
                  {split.fromMonthly > 0 && split.fromOneTime > 0 && " · "}
                  {split.fromOneTime > 0 && <><span className="font-semibold">{split.fromOneTime.toLocaleString()}</span> extra leads</>}
                  {split.fromCredits > 0 && !overCap && ": no charge for this run"}
                </p>
              )}
              {overCap && overCapText && (
                <p className="text-[11px] text-amber-800 mt-1 font-medium" data-testid="leadgen-over-cap">{overCapText}</p>
              )}
              <p className="text-[11px] text-slate-500 mt-1">
                Searches use the leads you have and are never charged. Need more? Upgrade your Leads package or buy one-time leads (they last 12 months).
              </p>
            </div>
          </Section>
        </div>

        {/* ─── RIGHT: live preview panel ───────────────────────────────── */}
        <aside className="lg:sticky lg:top-4 self-start space-y-4">
          {/* Usage / plan pool — visible at the TOP so the customer always
              sees what they have available before they commit to a run. */}
          {(purchased > 0 || upgraded) && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[12px] text-emerald-900" role="status" data-testid="leads-purchase-landing">
              {purchased > 0
                ? `Thank you. Your ${purchased.toLocaleString()} one-time leads are added as soon as the payment has gone through; the receipt is on its way by email.`
                : "Thank you. Your Leads package changes as soon as the payment has gone through."}
            </div>
          )}
          {credits && (
            <LeadsBalancePanel
              key={`${creditsKey}-${split.short}`}
              credits={credits}
              offers={offers}
              short={split.short}
              onChanged={() => setCreditsKey((k) => k + 1)}
            />
          )}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 bg-gradient-to-br from-orange-50/60 to-white">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#EF6C33]">Live preview</div>
              <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 mt-0.5">
                <Sparkles className="h-3.5 w-3.5" /> Your search
              </div>
            </div>

            {/* Keywords — 21 Oct 2026: the topics the client typed (searched
                first) shown apart from the ones the system adds (searched once
                those are spent). With nothing typed, every topic is an equal. */}
            <div className="px-4 py-3 border-b border-slate-100">
              <div className="text-[11px] font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Search className="h-3 w-3" /> Expanded keywords</span>
                <span className="text-slate-400 tabular-nums">
                  {previewKwLoading ? "…" : excludedTerms.size ? `${activeKw.length} of ${previewKw.length}` : previewKw.length}
                </span>
              </div>
              {previewKw.length === 0 && !previewKwLoading && (
                <div className="text-[11px] text-slate-400 italic">Pick a category or add a search topic to see expansion.</div>
              )}
              {previewKw.length > 0 && (
                <div className="text-[10px] text-slate-400 mb-1">Click a keyword to leave it out of this search.</div>
              )}
              {topicGroups.map((g) => (
              <div key={g.key} data-testid={`leadgen-topics-${g.key}`}>
              {topicGroups.length > 1 && (
                <div className="mt-1.5 mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{g.title}</div>
              )}
              <ul className="space-y-0.5 max-h-44 overflow-y-auto">
                {g.items.map((k) => {
                  const off = excludedTerms.has(k.term);
                  return (
                    <li key={k.term}>
                      <button
                        type="button"
                        onClick={() => toggleTerm(k.term)}
                        title={off ? "Excluded: click to include" : "Included: click to exclude"}
                        className={`w-full flex items-center gap-2 text-[12px] text-left rounded px-1 -mx-1 hover:bg-slate-50 ${off ? "text-slate-400 line-through" : "text-slate-800"}`}
                      >
                        {off ? <X className="h-3 w-3 text-slate-400 flex-shrink-0" /> : <Check className="h-3 w-3 text-emerald-600 flex-shrink-0" />}
                        <span className="truncate">{k.term}</span>
                        {form.categories.length > 1 && k.category && (
                          <span className="text-[9px] text-slate-500 bg-slate-100 rounded px-1 py-px flex-shrink-0 ml-auto max-w-[9rem] truncate" title={k.category}>{k.category}</span>
                        )}
                        {k.weight < 1 && <span className={`text-[9px] text-slate-400 tabular-nums ${form.categories.length > 1 && k.category ? "" : "ml-auto"}`}>w {k.weight.toFixed(2)}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              </div>
              ))}
              {previewKw.length > 0 && activeKw.length === 0 && (
                <div className="text-[11px] text-red-600 mt-1">Keep at least one keyword.</div>
              )}
            </div>

            {/* Locations */}
            <div className="px-4 py-3 border-b border-slate-100">
              <div className="text-[11px] font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Locations</span>
                <span className="text-slate-400 tabular-nums">
                  {previewLocLoading
                    ? "…"
                    : `${excludedCityIds.size ? `${activeCities.length} of ` : ""}${previewLoc.cities.length} cit${previewLoc.cities.length === 1 ? "y" : "ies"} · ${previewLoc.zip_count} ZIPs`}
                </span>
              </div>
              {previewLoc.cities.length === 0 && !previewLocLoading && (
                <div className="text-[11px] text-slate-400 italic">Add a state and at least one city or ZIP.</div>
              )}
              {previewLoc.cities.length > 0 && (
                <div className="text-[10px] text-slate-400 mb-1">Click a city to leave it out of this search.</div>
              )}
              <ul className="space-y-0.5 max-h-44 overflow-y-auto">
                {previewLoc.cities.map((c) => {
                  const off = excludedCityIds.has(c.city_id);
                  return (
                    <li key={c.city_id}>
                      <button
                        type="button"
                        onClick={() => toggleCity(c.city_id)}
                        title={off ? "Excluded: click to include" : "Included: click to exclude"}
                        className={`w-full flex items-center gap-2 text-[12px] text-left rounded px-1 -mx-1 hover:bg-slate-50 ${off ? "text-slate-400 line-through" : "text-slate-800"}`}
                      >
                        {off ? <X className="h-3 w-3 text-slate-400 flex-shrink-0" /> : <Check className="h-3 w-3 text-emerald-600 flex-shrink-0" />}
                        <span className="truncate">{c.name}, {c.state}</span>
                        <span className="text-[9px] text-slate-400 tabular-nums ml-auto">{c.miles.toFixed(0)} mi</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {previewLoc.cities.length > 0 && activeCities.length === 0 && (
                <div className="text-[11px] text-red-600 mt-1">Keep at least one city.</div>
              )}
            </div>

            {/* Cost + time */}
            <div className="px-4 py-3 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide flex items-center gap-1"><Target className="h-3 w-3" /> Leads used</div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{credits ? split.fromCredits.toLocaleString() : "—"}</div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  {credits
                    ? overCap
                      ? `${split.short.toLocaleString()} past what you have`
                      : "From the leads you have · no charge"
                    : "Loading your leads…"}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide flex items-center gap-1"><Clock className="h-3 w-3" /> Est. time</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{estTimeStr}</div>
                <div className="text-[10px] text-slate-400 leading-tight">Average for V1 jobs</div>
              </div>
            </div>

            {/* X1 — the pre-run forecast. Quiet when the search looks fine, and
                quiet when we could not take a reading; one soft, directional
                sentence when it looks tight. Never a number, never a blocker,
                and we never widen the search ourselves. Same slate card as the
                job page's "About this search". */}
            {forecast?.message && (
              <div className="mx-4 mb-3 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-slate-600 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-[12px] font-semibold text-slate-900">About this search</div>
                  <p className="text-[11px] text-slate-700 mt-0.5 leading-relaxed">{forecast.message}</p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="px-4 py-3 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={handleStart}
                disabled={!canSubmit}
                className="w-full min-h-[44px] rounded-md bg-[#EF6C33] text-white text-sm font-semibold py-2 hover:bg-[#D85F2A] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5" /> {submitting ? "Starting…" : "Start Search"}
              </button>
              <LeadGenTermsNotice />
              <button
                type="button"
                onClick={() => setShowSaveModal(true)}
                disabled={!hasSeed}
                className="w-full min-h-[40px] rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Save className="h-3 w-3" /> {editing ? "Save changes" : "Save this search"}
              </button>
              {savedNote && (
                <p className="text-[11px] text-emerald-700 text-center" role="status">
                  {savedNote} <Link to={SAVED_SEARCHES_PATH} className="underline hover:text-emerald-900">See it in Saved Searches</Link>
                </p>
              )}
              {/* Decision B5: scheduled (recurring) searches are a subscriber feature. */}
              {credits && !packageHolder && (
                <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                  <CalendarClock className="h-3 w-3 text-slate-400" />
                  Recurring (scheduled) searches are included with a SPARK Leads package.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-500 leading-relaxed">
            <Info className="h-3 w-3 inline-block mr-1 text-slate-400" />
            A search uses only the leads you have and is never charged. If we find fewer than your max, the leads it did not
            find go back to you (extra leads first, as this month&apos;s are used first).
          </div>
        </aside>
      </div>

      {/* Save profile modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-slate-900/30 z-50 flex items-center justify-center p-4" onClick={() => setShowSaveModal(false)}>
          <div className="bg-white rounded-xl w-full max-w-md p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="text-base font-semibold flex items-center gap-2">
                <Save className="h-4 w-4" /> {editing ? "Save changes" : "Save this search"}
              </div>
              <button onClick={() => setShowSaveModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[12px] text-slate-500">
              {editing
                ? <>Save updates &ldquo;{editing.name}&rdquo;. Save as new search keeps it as it was and adds a new saved search.</>
                : "Find it again on the Saved Searches tab of the Lead Inbox. Run it again any time without setting it up again."}
            </p>
            <div>
              <label className="text-[10px] uppercase font-semibold text-slate-500">Name</label>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="For example: Springfield property managers (Balanced)"
                className="w-full text-sm border border-slate-300 rounded p-1.5 mt-0.5 focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                autoFocus
              />
            </div>
            {editing && sameNameAsOpen && (
              <p className="text-[11px] text-slate-500">To save it as a new search, give it a different name.</p>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button onClick={() => setShowSaveModal(false)} className="text-sm px-3 py-1.5 rounded border border-slate-200">Cancel</button>
              {editing && (
                <button
                  onClick={() => handleSaveProfile("save_as_new")}
                  disabled={!profileName.trim() || savingProfile || sameNameAsOpen}
                  className="text-sm px-3 py-1.5 rounded border border-slate-300 bg-white text-slate-700 disabled:opacity-50"
                >
                  Save as new search
                </button>
              )}
              <button
                onClick={() => handleSaveProfile("save")}
                disabled={!profileName.trim() || savingProfile}
                className="text-sm px-3 py-1.5 rounded bg-[#EF6C33] text-white disabled:opacity-50 flex items-center gap-1"
              >
                <Save className="h-3.5 w-3.5" /> {savingProfile ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </SparkPageShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Small primitives used only by this page
// ─────────────────────────────────────────────────────────────────────────────

function Section({ title, children, required, requiredLabel, hint, icon }: { title: string; children: React.ReactNode; required?: boolean; requiredLabel?: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          {icon}{title}
          {required && <span className="text-[10px] text-rose-500 font-normal normal-case tracking-normal">{requiredLabel || "required"}</span>}
        </div>
      </div>
      {hint && <p className="text-[11px] text-slate-500 mb-2">{hint}</p>}
      {children}
    </div>
  );
}

function Chip({ label, onRemove, icon }: { label: string; onRemove: () => void; icon?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-xs text-orange-900">
      {icon}
      <span>{label}</span>
      <button onClick={onRemove} className="text-orange-600 hover:text-orange-900 leading-none" aria-label="Remove">
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

export default SparkLeadGenNewPage;
