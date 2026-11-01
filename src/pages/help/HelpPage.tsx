// /app/help - Help: the walkthrough page (the Settings > Tutorials page, D-154,
// restored 1 Nov 2026 and laid out by the left rail).
//
// Brandon, 1 Nov 2026: "I didn't approve the help being a fully different screen. I
// approved us having a separate page where all the documentation lived." And: "It is
// supposed to just say like: Digital Presence / Invoicing & Administration / CRM &
// Marketing / Etc. Then you open each of those and it should go through each of the
// nav sections like websites, hosting etc. and then you can do full walkthroughs ...
// or you can do a jump to a section." That is the design he has had since the
// journeys went page by page (journeys/pageGuide.ts, 2026-07-28).
//
// In the order somebody needs them, as the Tutorials page had it:
//   1. The switches     welcome walk-through, builder tips, run onboarding again
//   2. Take a tour      the left rail's groups, in its order and with its labels
//                       (help/helpTree.ts, the same tree Search lists). Each opens to
//                       its full walkthrough, Tour and Self Guided with last-taken
//                       dates, then its sections in menu order, each with Jump to
//                       Tour | Self Guided. "Read it instead" opens that walkthrough's
//                       or section's own Documentation page (/app/help/docs).
// The tours are the journeys (src/journeys); the runner host is GuidedTourLauncher.
//
// Persistence, unchanged from the Tutorials page:
//   - The two SWITCHES are per-person and server-side: core.user_preference via
//     platform-api /me/preferences (usePreference).
//   - Last-taken dates: oliver-api /onboarding/tour-state and /onboarding/tour-mark
//     (oliver.user_tour_state, migration 105), keyed <group>-guided and
//     <group>-walkthrough as before (arion-guided, spark-walkthrough, ...), with a
//     localStorage mirror so the page still works if that API is cold.
// /app/settings/tutorials, /tours and /walkthroughs all redirect here (App.tsx),
// the account menu and the All settings tile say Help, and the header's ? opens it.
//
// Access: account-level. Every signed-in member of the business gets here;
// this is not gated on owning a product (reference_account_settings_not_product_gated).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, CheckCircle2, Clock, GraduationCap, MousePointer2, Play, RotateCcw, Sparkles } from "lucide-react";
import { hasCompletedTour } from "../../components/GuidedTour";
import { isInteractiveCompleted } from "../../components/walkthroughs/InteractiveWalkthroughRunner";
import { launchJourneyStep } from "../../components/walkthroughs/walkthroughLaunchBus";
import { OnboardingWizardModal } from "../../components/consulting/OnboardingWizardModal";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useAppState } from "../../app/AppState";
import { usePreference } from "../../prefs/preferencesContext";
import { useHelpTree } from "../../help/useHelpTree";
import { DOCS_ROUTE, docRoute } from "../../help/helpDocs";
import type { HelpTreeGroup, HelpWalk } from "../../help/helpTree";
import { journeyToInteractive, journeyToTour } from "../../journeys";

// ── Last-taken dates (as on the Tutorials page) ───────────────────────────
interface TourStateRow {
  tour_key: string;
  last_taken_at: string | null;
  last_completed_at: string | null;
  take_count: number;
}
interface TourStateResponse {
  data: { items: TourStateRow[] };
}
const LOCAL_STATE_KEY = "iadm.tour_state_local";
interface LocalRow { last_taken_at: string | null; last_completed_at: string | null; take_count: number; }
function loadLocalState(): Record<string, LocalRow> {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LocalRow>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch { return {}; }
}
function saveLocalState(state: Record<string, LocalRow>) {
  try { localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}
function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Never taken";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Never taken";
  const now = new Date();
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear();
  const opts: Intl.DateTimeFormatOptions = sameYear
    ? { month: "short", day: "numeric" }
    : { month: "short", day: "numeric", year: "numeric" };
  return d.toLocaleDateString(undefined, opts);
}
/** The server key of a group's Tour ("guided") or Self Guided ("walkthrough"), the Tutorials page's shape. */
export function tourKey(group: string, variant: "guided" | "walkthrough"): string {
  return `${group}-${variant}`;
}

const BTN = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40 max-md:min-h-[40px]";
const NO_SELF = "This part has no hands-on steps yet. The Tour shows it.";

export default function HelpPage() {
  const oliverApi = useOliverApi();
  const { active } = useAppState();
  const activeTenantId = active?.tenant?.tenantId ?? null;
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [serverState, setServerState] = useState<Record<string, TourStateRow>>({});
  const [localState, setLocalState] = useState<Record<string, LocalRow>>(() => loadLocalState());
  const [loadingState, setLoadingState] = useState(true);
  const [stateError, setStateError] = useState<string | null>(null);
  const tree = useHelpTree();

  useEffect(() => {
    if (!oliverApi.ready) return;
    let cancelled = false;
    setLoadingState(true);
    oliverApi
      .get<TourStateResponse>("/onboarding/tour-state")
      .then((res) => {
        if (cancelled) return;
        const map: Record<string, TourStateRow> = {};
        for (const row of res?.data?.items || []) map[row.tour_key] = row;
        setServerState(map);
        setStateError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setStateError("We could not read when you last took these (using this browser's record instead).");
      })
      .finally(() => { if (!cancelled) setLoadingState(false); });
    return () => { cancelled = true; };
  }, [oliverApi]);
  useEffect(() => { saveLocalState(localState); }, [localState]);

  // Best-effort server mark + local mirror update.
  const markServer = useCallback(async (key: string, action: "launched" | "completed") => {
    const nowIso = new Date().toISOString();
    const bump = <R extends LocalRow>(existing: R): R => (action === "launched"
      ? { ...existing, last_taken_at: nowIso, take_count: existing.take_count + 1 }
      : { ...existing, last_completed_at: nowIso, last_taken_at: existing.last_taken_at || nowIso });
    setLocalState((prev) => ({ ...prev, [key]: bump(prev[key] || { last_taken_at: null, last_completed_at: null, take_count: 0 }) }));
    setServerState((prev) => ({ ...prev, [key]: bump(prev[key] || { tour_key: key, last_taken_at: null, last_completed_at: null, take_count: 0 }) }));
    if (!oliverApi.ready) return;
    try {
      await oliverApi.post<unknown>("/onboarding/tour-mark", { tour_key: key, action });
    } catch (err) {
      console.warn("[help] mark failed", key, action, err);
    }
  }, [oliverApi]);

  const cellState = useMemo(() => (key: string) => {
    const s = serverState[key];
    const l = localState[key];
    return {
      last_taken_at: s?.last_taken_at || l?.last_taken_at || null,
      last_completed_at: s?.last_completed_at || l?.last_completed_at || null,
      take_count: s?.take_count || l?.take_count || 0,
    };
  }, [serverState, localState]);

  /** Start a group's walkthrough (or one of its sections) and stamp the group's date. */
  const start = useCallback((g: HelpTreeGroup, walk: HelpWalk, mode: "explain" | "doIt") => {
    const stepId = mode === "doIt" ? walk.selfStepId : walk.tourStepId;
    if (!stepId) return;
    markServer(tourKey(g.key, mode === "doIt" ? "walkthrough" : "guided"), "launched");
    launchJourneyStep(stepId, mode);
  }, [markServer]);

  const toggle = (key: string) => setOpen((cur) => {
    const next = new Set(cur);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <Link to="/app/overview" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          Home
        </Link>
      </div>

      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold text-slate-900">Help</h1>
        <p className="mt-1 text-sm text-slate-600">
          Turn the built-in help on or off, and replay anything you want to see again.
          These settings are yours: they follow you to any computer you sign in on,
          and nobody else in your business is affected.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Rather read it?{" "}
          <Link to={DOCS_ROUTE} className="font-medium text-sky-700 underline hover:text-sky-900" data-help-docs>
            Documentation
          </Link>{" "}
          has every walkthrough, and every section of one, as a plain step-by-step guide.
        </p>
        {stateError && (
          <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800">
            {stateError}
          </div>
        )}
      </section>

      <TutorialSettings
        activeTenantId={activeTenantId}
        onRunOnboarding={() => setOnboardingOpen(true)}
      />

      {/* ── 2. Take a tour: the left rail's groups ─────────────────────── */}
      <div className="space-y-3">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Take a tour</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-slate-600" />
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">Tour</div>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              It drives: each part of the product is highlighted in turn while you watch.
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <MousePointer2 className="h-3.5 w-3.5 text-slate-600" />
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">Self Guided</div>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              You drive: read a step, then click through and do it for real.
            </div>
          </div>
        </div>

        <div className="divide-y rounded-lg border bg-white" data-tour="help-topics">
          {tree.map((g) => {
            const isOpen = open.has(g.key);
            const guided = cellState(tourKey(g.key, "guided"));
            const walked = cellState(tourKey(g.key, "walkthrough"));
            const last = [guided.last_taken_at, walked.last_taken_at].filter(Boolean).sort().pop() || null;
            const tour = journeyToTour(g.journey);
            const self = journeyToInteractive(g.journey);
            return (
              <section key={g.key} data-help-group={g.key}>
                <button
                  type="button"
                  onClick={() => toggle(g.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 max-md:min-h-[48px]"
                  data-help-group-toggle={g.key}
                >
                  <span className="flex items-center gap-2">
                    {isOpen ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
                    <span className="inline-block h-3 w-3 rounded-full" style={{ background: g.journey.accent }} />
                    <span className="text-sm font-semibold text-slate-900">{g.label}</span>
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    {loadingState ? "Loading…" : last ? `Last taken ${formatDate(last)}` : "Never taken"}
                  </span>
                </button>
                {isOpen && (
                  <div className="space-y-3 border-t bg-slate-50 px-4 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Full walkthrough</div>
                      <Link to={docRoute(g.key)} className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 underline hover:text-sky-900" data-help-read={`full:${g.key}`}>
                        <BookOpen className="h-3 w-3" /> Read it instead
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2" data-help-full={g.key}>
                      <TourCell
                        title="Tour"
                        subtitle={`${tour.steps.length} stops · ${g.sections.length} ${g.sections.length === 1 ? "section" : "sections"}`}
                        accent={g.journey.accent}
                        icon={<Sparkles className="h-3.5 w-3.5" />}
                        lastTakenAt={guided.last_taken_at}
                        completedAt={guided.last_completed_at || (hasCompletedTour(g.journey.tourId) ? "done" : null)}
                        takeCount={guided.take_count}
                        loadingState={loadingState}
                        onLaunch={() => start(g, g, "explain")}
                        hook={`full:${g.key}`}
                        kind="tour"
                      />
                      <TourCell
                        title="Self Guided"
                        subtitle={g.selfStepId ? `${self.steps.length} steps · ~${self.estimatedMinutes} min · ${g.journey.oneLiner}` : NO_SELF}
                        accent={g.journey.accent}
                        icon={<MousePointer2 className="h-3.5 w-3.5" />}
                        lastTakenAt={walked.last_taken_at}
                        completedAt={walked.last_completed_at || (isInteractiveCompleted(g.journey.interactiveId) ? "done" : null)}
                        takeCount={walked.take_count}
                        loadingState={loadingState}
                        onLaunch={g.selfStepId ? () => start(g, g, "doIt") : null}
                        hook={`full:${g.key}`}
                        kind="self"
                      />
                    </div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Jump to a section</div>
                    <div className="divide-y rounded-md border bg-white">
                      {g.sections.map((s) => (
                        <div key={s.label} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2" data-help-section={`${g.key}:${s.label}`}>
                          <div className="text-sm text-slate-900">{s.label}</div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button type="button" onClick={() => start(g, s, "explain")} className={BTN} data-help-tour={`${g.key}:${s.label}`}>
                              <Play className="h-3 w-3" /> Tour
                            </button>
                            <button
                              type="button"
                              onClick={() => start(g, s, "doIt")}
                              disabled={!s.selfStepId}
                              title={s.selfStepId ? undefined : NO_SELF}
                              className={BTN}
                              data-help-self={`${g.key}:${s.label}`}
                            >
                              <MousePointer2 className="h-3 w-3" /> Self Guided
                            </button>
                            <Link to={docRoute(g.key, s.label)} className={BTN} data-help-read={`${g.key}:${s.label}`}>
                              <BookOpen className="h-3 w-3" /> Read it instead
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {activeTenantId && (
        <OnboardingWizardModal
          open={onboardingOpen}
          tenantId={activeTenantId}
          tenantName={active?.tenant?.tenantName || undefined}
          mode="onboarding"
          startAtFirstStep
          onClose={() => setOnboardingOpen(false)}
          onFinished={() => setOnboardingOpen(false)}
        />
      )}
    </div>
  );
}

// ── Cell (the Tutorials page's TourCell) ──────────────────────────────────
interface TourCellProps {
  title: string;
  subtitle: string;
  accent: string;
  icon: React.ReactNode;
  lastTakenAt: string | null;
  completedAt: string | null;
  takeCount: number;
  loadingState: boolean;
  /** null: nothing to run (no hands-on steps). */
  onLaunch: (() => void) | null;
  hook: string;
  kind: "tour" | "self";
}

function TourCell({ title, subtitle, accent, icon, lastTakenAt, completedAt, takeCount, loadingState, onLaunch, hook, kind }: TourCellProps) {
  const hasTaken = takeCount > 0 || !!lastTakenAt;
  const hookProps = kind === "tour" ? { "data-help-tour": hook } : { "data-help-self": hook };
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 transition hover:border-slate-400">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded" style={{ background: `${accent}22`, color: accent }} aria-hidden="true">
            {icon}
          </span>
          <div className="truncate text-sm font-semibold text-slate-900">{title}</div>
          {completedAt && (
            <span className="inline-flex items-center gap-0.5 rounded border border-emerald-200 bg-emerald-50 px-1 py-0.5 text-[10px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> Done
            </span>
          )}
        </div>
        <div className="mt-1 text-[11px] leading-snug text-slate-500">{subtitle}</div>
        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
          <Clock className="h-3 w-3" />
          {loadingState
            ? "Loading…"
            : hasTaken
              ? `Last taken ${formatDate(lastTakenAt)}${takeCount > 0 ? ` · ${takeCount}×` : ""}`
              : "Never taken"}
        </div>
      </div>
      <div className="mt-3 flex gap-1.5">
        <button
          type="button"
          onClick={() => onLaunch?.()}
          disabled={!onLaunch}
          className="flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{ background: accent, color: accent === "#FEC82C" ? "#1A3A4A" : "#fff" }}
          {...hookProps}
        >
          <Play className="h-3 w-3" /> Launch
        </button>
        {hasTaken && onLaunch && (
          <button
            type="button"
            onClick={onLaunch}
            className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:border-slate-500"
          >
            <RotateCcw className="h-3 w-3" /> Restart
          </button>
        )}
      </div>
    </div>
  );
}

// ── The switches ──────────────────────────────────────────────────────────
/**
 * The three things Brandon named, in his order: the walk-through that runs on
 * first sign-in, the builder tips, and a way back into setup.
 *
 * Each switch writes straight through to core.user_preference. There is no Save
 * button on purpose: a switch that needs saving is a switch people leave in
 * the wrong position.
 */
function TutorialSettings({
  activeTenantId,
  onRunOnboarding,
}: {
  activeTenantId: string | null;
  onRunOnboarding: () => void;
}) {
  return (
    <section className="rounded-lg border bg-white p-5 space-y-4">
      <div className="flex items-center gap-2">
        <GraduationCap className="h-4 w-4 text-slate-600" />
        <h2 className="text-sm font-semibold text-slate-900">What you are shown</h2>
      </div>

      <TutorialSwitch
        prefKey="tutorials.welcomeWalkthrough"
        label="Welcome walk-through"
        help="The tour that plays by itself once you finish setup. Turn it off and nothing starts on its own. You can still run any of them from this page."
      />

      <TutorialSwitch
        prefKey="tutorials.builderTips"
        label="Builder tips"
        help="The short welcome box that opens when you start building a page, an email or a proposal."
      />

      <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
        <div>
          <div className="text-sm font-medium text-gray-900">Run onboarding again</div>
          <div className="mt-1 text-xs text-gray-500">
            Walks you back through your setup from the first question. Everything you have already
            entered is filled in for you. Nothing is cleared.
          </div>
        </div>
        <button
          type="button"
          onClick={onRunOnboarding}
          disabled={!activeTenantId}
          className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Run onboarding again
        </button>
      </div>
    </section>
  );
}

/** One switch, wired to one preference. Same shape as the switch on /app/account. */
function TutorialSwitch({
  prefKey,
  label,
  help,
}: {
  prefKey: "tutorials.welcomeWalkthrough" | "tutorials.builderTips";
  label: string;
  help: string;
}) {
  const { value, set, available, error } = usePreference(prefKey);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const toggle = async () => {
    setBusy(true);
    setSaveError(null);
    try {
      await set(!value);
    } catch (e) {
      // NAMED, never a switch that springs back with no explanation.
      setSaveError((e as Error).message || "That did not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
      <div>
        <div className="text-sm font-medium text-gray-900">{label}</div>
        <div className="mt-1 text-xs text-gray-500">{help}</div>
        {(saveError || error) && (
          <div className="mt-1 text-xs text-red-600">{saveError || error}</div>
        )}
        {!available && !saveError && (
          <div className="mt-1 text-xs text-amber-700">
            This cannot be saved yet on this environment.
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        data-pref={prefKey}
        disabled={busy}
        onClick={() => void toggle()}
        /* Same switch as /app/account: 24px tall because that is what a switch
           looks like, with a 40px tap target from the ::after. */
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 after:absolute after:-top-2 after:-bottom-2 after:left-0 after:right-0 after:content-[''] ${
          value ? "bg-black" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

