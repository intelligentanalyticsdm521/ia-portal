// v7.0 — Get Started card hosted on the Command Dashboard.
//
// Surfaces the first 5 remaining onboarding steps across ARION / SPARK / OLIVER.
// Each step has a completion probe (an API check or feature-flag) and a route to
// jump to. A "Walk through" button opens a modal wizard that steps through each
// remaining item one screen at a time.
//
// This consolidates the per-product "Get Started" banners that previously lived
// inside the IA Insights Trends pages — see release note in CHANGES.md.
//
// 13 Nov 2026 (Brandon: "even when I've dismissed them or completed them they
// seem to always come back"): what is done and whether the list is hidden now
// live on the server per person per business (useBusinessPreference ->
// platform-api core.user_preference). A step seen done once stays done, a
// person can tick a step or hide the list, and ARION reads every site. The
// rules are getStartedModel.ts; this file draws them.
import { useEffect, useMemo, useRef, useState } from "react";
import { GBP_ENABLED } from "../../config/featureFlags";
import { Link } from "react-router-dom";
import { Check, CheckCircle, Circle, ArrowRight, Sparkles, X, ChevronRight, ChevronLeft } from "lucide-react";
import { useAppState } from "../../app/AppState";
import { useEnabledServices } from "../../hooks/useEnabledServices";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useAccessToken } from "../../auth/useAccessToken";
import { PRODUCT_COLORS as THEME } from "../../config/productTheme";
import { useBusinessPreference } from "../../prefs/preferencesContext";
import { getArionOverview, getArionSetupSignals, listArionSites } from "../../lib/arionApi";
import {
  applyDoneSteps,
  arionDoneAcrossSites,
  getStartedVisible,
  oliverSignalsFromInputs,
  probeNeeded,
  sparkSignalsFromInputs,
  stepsToRemember,
  withStepDone,
  type ArionOverviewSignals,
  type GetStartedProduct as Product,
  type GetStartedStep as Step,
  type OliverSetupSignals,
  type SparkSetupSignals,
} from "./getStartedModel";

/** At most this many sites are asked about (a business with more is rare; each ask is one call). */
const MAX_ARION_SITES = 5;

/** Each product's step keys (stored in home.getStarted.doneSteps; never reword them). */
const ARION_KEYS = ["arion.ga4", "arion.gsc", ...(GBP_ENABLED ? ["arion.gbp"] : []), "arion.serviceArea"];
const SPARK_KEYS = ["spark.contacts", "spark.leads", "spark.campaign", "spark.segment"];
const OLIVER_KEYS = ["oliver.job", "oliver.invoice", "oliver.quote", "oliver.crew"];

const sameBusinessId = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

const PRODUCT_COLOR: Record<Product, string> = {
  ARION: THEME.arion,
  SPARK: THEME.spark,
  OLIVER: THEME.oliver,
};

export function GetStartedCard() {
  const { activeTenantId } = useAppState();
  const { enabledServices } = useEnabledServices();
  const spark = useSparkApi();
  const { getToken } = useAccessToken();

  const hasArion = enabledServices.has("arion_dashboard") || enabledServices.has("arion_ia_insights_trends");
  const hasSpark = enabledServices.has("spark_overview") || enabledServices.has("spark_contacts");
  const hasOliver = enabledServices.has("oliver_dashboard") || enabledServices.has("oliver_jobs");

  // Tagged with the business it was probed for: after a business switch the
  // last business's ticks must never be remembered against the new one.
  const [probedFor, setProbedFor] = useState<{ tenantId: string; steps: Step[] } | null>(null);
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const hiddenPref = useBusinessPreference("home.getStarted.hidden");
  const donePref = useBusinessPreference("home.getStarted.doneSteps");

  // The remembered answers decide what still needs probing (15 Nov 2026 load
  // review: these probes were the heaviest reads on the Command Center). Read
  // through refs so remembering a step (below) never re-runs the probes.
  const prefsSettled =
    sameBusinessId(donePref.businessId, activeTenantId) &&
    (donePref.loaded || !!donePref.error) &&
    (hiddenPref.loaded || !!hiddenPref.error);
  const hiddenNow = hiddenPref.loaded ? hiddenPref.value : false;
  const doneAtProbe = useRef<readonly string[]>([]);
  doneAtProbe.current = donePref.loaded ? donePref.value : [];

  // Probe each product's known endpoints to derive completion flags. A failed
  // probe says "not done" for NOW only: a step seen done once is remembered on
  // the server (below), so a slow or failed probe can no longer bring it back.
  //
  // 15 Nov 2026 (Command Center load review): no probe while the list is hidden
  // (nothing on screen reads it), none for a product whose steps are all
  // remembered done already (applyDoneSteps ticks them anyway), and each probe
  // asks the light answer: ARION /arion/setup-signals (one read; was /arion/sites
  // plus one /arion/overview per site), LUMEN /ia-insights/setup-signals (one call
  // of EXISTS reads; was two /ia-insights/inputs bundles over 365 days). Either
  // falls back to the old calls when the server does not have the light route yet.
  useEffect(() => {
    if (!activeTenantId || !prefsSettled || hiddenNow) return;
    let cancelled = false;
    const done = doneAtProbe.current;

    (async () => {
      const next: Step[] = [];

      // ── ARION ──
      if (hasArion) {
        try {
          let arion = { ga4: false, gsc: false, gbp: false, serviceArea: false };
          if (probeNeeded(ARION_KEYS, done)) {
            const token = await getToken();
            const baseUrl = (import.meta.env.VITE_ARION_API_BASE_URL as string) || "";
            const call = { baseUrl, bearerToken: token.accessToken, tenantId: activeTenantId };
            if (baseUrl) {
              const light = await getArionSetupSignals(call).catch(() => null);
              if (light && Array.isArray(light.sites)) {
                arion = arionDoneAcrossSites(light.sites);
              } else {
                // EVERY site's overview, not only the oldest one (/arion/overview with
                // no siteId): GA4, Search Console and the service area are saved
                // against whichever site was selected, and that is often not the first.
                const list = await listArionSites(call).catch(() => null);
                const siteIds = (list?.sites || []).map((x) => x.siteId).filter(Boolean).slice(0, MAX_ARION_SITES);
                const overviews: Array<ArionOverviewSignals | null> = siteIds.length
                  ? await Promise.all(siteIds.map((siteId) =>
                      getArionOverview({ ...call, siteId }).then((o) => o as unknown as ArionOverviewSignals).catch(() => null)))
                  : [await getArionOverview(call).then((o) => o as unknown as ArionOverviewSignals).catch(() => null)];
                arion = arionDoneAcrossSites(overviews);
              }
            }
          }
          next.push({ key: "arion.ga4", product: "ARION", label: "Connect Google Analytics 4", description: "Required for traffic, audience, and conversion trend reports.", route: "/app/settings/integrations", completed: arion.ga4 });
          next.push({ key: "arion.gsc", product: "ARION", label: "Connect Google Search Console", description: "Powers the Search trend report (clicks, impressions, CTR, position).", route: "/app/settings/integrations", completed: arion.gsc });
          // Google Business Profile (on since 16 Nov 2026): the step opens Business Profile, where
          // a business connects its own listing or creates one; an agency's client is told
          // there that its agency connects it.
          if (GBP_ENABLED) next.push({ key: "arion.gbp", product: "ARION", label: "Connect Google Business Profile", description: "Brings your Google reviews, calls and direction requests into Business Profile.", route: "/app/services/arion_business_overview", completed: arion.gbp });
          next.push({ key: "arion.serviceArea", product: "ARION", label: "Configure your service area", description: "Drives the geographic relevance check in Visibility & Reach.", route: "/app/services/arion_service_area", completed: arion.serviceArea });
        } catch { /* skip ARION */ }
      }

      // ── SPARK + OLIVER: one LUMEN call for both ──
      // 9 Nov 2026: OLIVER's inputs live in LUMEN (routes/iaInsightsInputs.js, product=oliver), the
      // same place the OLIVER dashboard reads them. The card asked oliver-api, which has no such
      // route (404 on every Command Center load), so "Create your first job" etc. never ticked.
      // days=365 (9 Nov 2026): these are "your FIRST quote / campaign / crew member" steps; a 30-day
      // window un-ticked them for a business whose last quote was 39 days ago. 365 is the route's longest.
      const askSpark = hasSpark && spark.ready && probeNeeded(SPARK_KEYS, done);
      const askOliver = hasOliver && spark.ready && probeNeeded(OLIVER_KEYS, done);
      let sparkSig: SparkSetupSignals = { contacts: false, leads: false, campaign: false, segment: false };
      let oliverSig: OliverSetupSignals = { job: false, invoice: false, quote: false, crew: false };
      if (askSpark || askOliver) {
        const products = [askSpark ? "spark" : "", askOliver ? "oliver" : ""].filter(Boolean).join(",");
        const light = await spark
          .get<{ spark?: SparkSetupSignals | null; oliver?: OliverSetupSignals | null }>(`/api/v1/ia-insights/setup-signals?products=${products}&days=365`)
          .catch(() => null);
        if (light) {
          if (light.spark) sparkSig = light.spark;
          if (light.oliver) oliverSig = light.oliver;
        } else {
          // 9 Nov 2026: LUMEN answers with the bundle itself (no { data } wrapper), so reading
          // `.data` left every SPARK step "not done" for ever. Take either shape.
          const [sp, ol] = await Promise.all([
            askSpark ? spark.get<any>("/api/v1/ia-insights/inputs?product=spark&days=365").catch(() => null) : Promise.resolve(null),
            askOliver ? spark.get<any>("/api/v1/ia-insights/inputs?product=oliver&days=365").catch(() => null) : Promise.resolve(null),
          ]);
          if (askSpark) sparkSig = sparkSignalsFromInputs(sp?.data ?? sp ?? null);
          if (askOliver) oliverSig = oliverSignalsFromInputs(ol?.data ?? ol ?? null);
        }
      }

      // ── SPARK ──
      if (hasSpark && spark.ready) {
        next.push({ key: "spark.contacts", product: "SPARK", label: "Import or capture your first contacts", description: "Use the CSV import wizard or wire a form to start the contact base.", route: "/app/services/spark_contact_import", completed: sparkSig.contacts });
        next.push({ key: "spark.leads", product: "SPARK", label: "Capture your first leads", description: "Lead funnel powers conversion + revenue attribution reports.", route: "/app/services/spark_leads", completed: sparkSig.leads });
        next.push({ key: "spark.campaign", product: "SPARK", label: "Send your first campaign", description: "Email + SMS engagement signals feed Campaign Performance.", route: "/app/services/spark_campaigns", completed: sparkSig.campaign });
        next.push({ key: "spark.segment", product: "SPARK", label: "Define your first segment", description: "Segmentation report compares engagement across cohorts.", route: "/app/services/spark_segments", completed: sparkSig.segment });
      }

      // ── OLIVER ──
      if (hasOliver && spark.ready) {
        next.push({ key: "oliver.job", product: "OLIVER", label: "Create your first job", description: "Drives Operations Health + Crew Capacity reports.", route: "/app/services/oliver_job_board", completed: oliverSig.job });
        next.push({ key: "oliver.invoice", product: "OLIVER", label: "Send your first invoice", description: "Revenue Performance + Cash Flow report inputs.", route: "/app/services/oliver_invoices", completed: oliverSig.invoice });
        next.push({ key: "oliver.quote", product: "OLIVER", label: "Send your first quote", description: "Quote Win Rate report tracks conversion + cycle time.", route: "/app/services/oliver_proposals", completed: oliverSig.quote });
        next.push({ key: "oliver.crew", product: "OLIVER", label: "Assign at least one crew member", description: "Crew Utilization + Capacity reports need worker assignments.", route: "/app/services/oliver_workers", completed: oliverSig.crew });
      }

      if (!cancelled) setProbedFor({ tenantId: activeTenantId, steps: next });
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTenantId, hasArion, hasSpark, hasOliver, spark.ready, prefsSettled, hiddenNow]);

  // Remember every step the probes saw done, once, on the server, so a later
  // failed probe cannot un-tick it. Writes only when something new was seen,
  // and only after this business's answer is in (never over an unread list).
  const sameBusiness = (a: string | null | undefined, b: string | null | undefined) =>
    !!a && !!b && a.toLowerCase() === b.toLowerCase();
  const probed = useMemo(
    () => (probedFor && sameBusiness(probedFor.tenantId, activeTenantId) ? probedFor.steps : []),
    [probedFor, activeTenantId],
  );
  const prefsAreThisBusiness = sameBusiness(donePref.businessId, activeTenantId);
  const doneSteps = donePref.value;
  useEffect(() => {
    if (!donePref.loaded || !donePref.available || !prefsAreThisBusiness) return;
    const next = stepsToRemember(probed, doneSteps);
    if (!next) return;
    donePref.set(next).catch((e) => console.warn("[GetStartedCard] could not remember finished steps", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [probed, doneSteps, donePref.loaded, donePref.available, prefsAreThisBusiness]);

  const steps = useMemo(() => applyDoneSteps(probed, doneSteps), [probed, doneSteps]);
  const remaining = useMemo(() => steps.filter((s) => !s.completed), [steps]);
  const top5 = remaining.slice(0, 5);
  const completedCount = steps.length - remaining.length;
  const pct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  // Gone when hidden for this business, when nothing is left, and until this
  // person's answer for this business is known (no flash of a hidden list).
  if (!getStartedVisible({ known: prefsAreThisBusiness && hiddenPref.known && donePref.known, hidden: hiddenPref.value, steps })) return null;

  const hideList = async () => {
    setSaveError(null);
    try { await hiddenPref.set(true); }
    catch (e) { setSaveError((e as Error).message || "That did not save."); }
  };
  const markDone = async (key: string) => {
    setSaveError(null);
    try { await donePref.set(withStepDone(doneSteps, key)); }
    catch (e) { setSaveError((e as Error).message || "That did not save."); }
  };

  return (
    <>
      <div className="iadm-card">
        <div className="iadm-card-body p-3">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#EF6C33]" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Get started</h3>
                <p className="text-[11px] text-slate-500">First {Math.min(5, remaining.length)} remaining steps across your products.</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => { setIdx(0); setOpen(true); }}
                className="text-xs px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-50"
              >
                Walk through
              </button>
              <button
                type="button"
                onClick={() => void hideList()}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Hide Get started"
                title="Hide Get started for this business. Settings > Tutorials brings it back."
                data-get-started-hide
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {saveError && <div className="mb-2 text-[11px] text-red-600">{saveError}</div>}
          <div className="mb-2 flex items-center gap-2 text-[10px] text-slate-500">
            <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: "#16A34A" }} />
            </div>
            <span className="font-semibold tabular-nums">{completedCount}/{steps.length}</span>
          </div>
          <ul className="space-y-1">
            {top5.map((s) => (
              <li key={s.key} className="flex items-start gap-1">
                <Link
                  to={s.route}
                  className="flex min-w-0 flex-1 items-start gap-2 rounded p-2 text-xs hover:bg-slate-50"
                >
                  <Circle className="h-4 w-4 mt-0.5 flex-shrink-0 text-slate-300" />
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded mt-0.5"
                    style={{ background: `${PRODUCT_COLOR[s.product]}22`, color: PRODUCT_COLOR[s.product] }}
                  >
                    {s.product}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900">{s.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{s.description}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => void markDone(s.key)}
                  className="mt-1.5 flex-shrink-0 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900"
                  aria-label={`Mark "${s.label}" done`}
                  title="Mark this step done. It will not come back."
                  data-get-started-done={s.key}
                >
                  <Check className="inline h-3 w-3" /> Done
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {open && remaining.length > 0 && (
        <WalkthroughModal
          steps={remaining}
          idx={Math.min(idx, remaining.length - 1)}
          onPrev={() => setIdx((i) => Math.max(0, i - 1))}
          onNext={() => setIdx((i) => Math.min(remaining.length - 1, i + 1))}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function WalkthroughModal({
  steps, idx, onPrev, onNext, onClose,
}: {
  steps: Step[];
  idx: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const s = steps[idx];
  const atFirst = idx === 0;
  const atLast = idx === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-lg w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#EF6C33]" />
            <span className="font-semibold text-slate-900 text-sm">Get started: step {idx + 1} of {steps.length}</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded" aria-label="Close">
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 mb-2">
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded"
              style={{ background: `${PRODUCT_COLOR[s.product]}22`, color: PRODUCT_COLOR[s.product] }}
            >
              {s.product}
            </span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">{s.label}</h2>
          <p className="text-sm text-slate-600 mb-4">{s.description}</p>

          <Link
            to={s.route}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded font-medium text-white"
            style={{ background: PRODUCT_COLOR[s.product] }}
          >
            Open page <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 bg-slate-50 rounded-b-lg">
          <button
            onClick={onPrev}
            disabled={atFirst}
            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded border border-slate-300 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3 w-3" /> Prev
          </button>
          <div className="flex items-center gap-1">
            {steps.map((_step, i) => (
              <CheckCircle
                key={i}
                className={`h-3 w-3 ${i === idx ? "text-emerald-600" : "text-slate-200"}`}
              />
            ))}
          </div>
          <button
            onClick={atLast ? onClose : onNext}
            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded bg-slate-900 text-white hover:bg-slate-800"
          >
            {atLast ? "Done" : "Next"} <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default GetStartedCard;
