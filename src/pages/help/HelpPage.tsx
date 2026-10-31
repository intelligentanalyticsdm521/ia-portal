// /app/help — Help. THE one help page (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31,
// approved by Brandon 31 Oct 2026: "the Tutorials page becomes Help: every topic
// per product with Tour / Self Guided / How To").
//
// Every topic (help/topics.ts) has three ways in, all built from the same place:
//   Tour         the journey steps' highlight boxes that say what each thing is
//   Self Guided  the same walk, pausing so you fill the information in, then moving on
//   How To       the full walkthrough as a plain document (/app/help/<topic>), also
//                the script for the short videos
// The tours are the journeys (src/journeys); the old library this page used to
// list (walkthroughRegistry.ts and the three GuidedTour.tsx tours) is deleted.
//
// Below the topics, unchanged from Settings > Tutorials (D-154): the person's two
// switches (welcome walk-through, builder tips) and Run onboarding again.
// /app/settings/tutorials, /tours and /walkthroughs all redirect here (App.tsx),
// the account menu and the All settings tile say Help, and the header's ? opens it.
//
// Access: account-level. Every signed-in member of the business gets here —
// this is not gated on owning a product (reference_account_settings_not_product_gated).

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, CheckCircle2, FileText, GraduationCap, MousePointerClick, Play } from "lucide-react";
import { hasCompletedTour } from "../../components/GuidedTour";
import { isInteractiveCompleted } from "../../components/walkthroughs/InteractiveWalkthroughRunner";
import { launchHelpTopic, launchJourneyStep } from "../../components/walkthroughs/walkthroughLaunchBus";
import { OnboardingWizardModal } from "../../components/consulting/OnboardingWizardModal";
import { useAppState } from "../../app/AppState";
import { usePreference } from "../../prefs/preferencesContext";
import { HELP_GROUPS, howToRoute, topicsInGroup, type HelpTopic } from "../../help/topics";
import { journeyFor, type JourneyProduct } from "../../journeys";

/** Taken before: the Tour finished (or skipped) or the Self Guided walk done, in this browser. */
function taken(t: HelpTopic): boolean {
  return hasCompletedTour(`help_${t.id}_tour`) || isInteractiveCompleted(`help_${t.id}_self`);
}

export default function HelpPage() {
  const { active } = useAppState();
  const activeTenantId = active?.tenant?.tenantId ?? null;
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const groups = useMemo(() => HELP_GROUPS.map((g) => ({ ...g, topics: topicsInGroup(g.key) })).filter((g) => g.topics.length), []);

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
          Every topic, three ways. <b className="font-semibold">Tour</b> shows you what each thing is.{" "}
          <b className="font-semibold">Self Guided</b> walks the same steps but pauses while you fill it in yourself.{" "}
          <b className="font-semibold">How To</b> is the full walkthrough to read. Ask ARGUS, the bubble at the
          bottom right, finds the right one for a question in your own words.
        </p>
      </section>

      <div className="space-y-5" data-tour="help-topics">
        {groups.map((g) => {
          const journey = g.journey ? journeyFor(g.journey as JourneyProduct) : undefined;
          return (
            <section key={g.key} className="space-y-2" data-help-group={g.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
                  {g.label}
                  {g.product && <span className="ml-2 text-[11px] font-normal normal-case tracking-normal text-slate-500">{g.product}</span>}
                </h2>
                {journey && g.key !== "start" && journey.steps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => launchJourneyStep(journey.steps[0].id, "explain")}
                    className="text-[11px] font-medium text-slate-600 underline hover:text-slate-900"
                    data-help-every-page={g.key}
                  >
                    Tour every page of {g.product}
                  </button>
                )}
              </div>
              <div className="divide-y rounded-lg border bg-white">
                {g.topics.map((t) => (
                  <TopicRow key={t.id} topic={t} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <TutorialSettings
        activeTenantId={activeTenantId}
        onRunOnboarding={() => setOnboardingOpen(true)}
      />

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

/** One topic: its name, and the three ways in. */
function TopicRow({ topic }: { topic: HelpTopic }) {
  const done = taken(topic);
  const btn = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-500 max-md:min-h-[40px]";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3" data-help-topic={topic.id}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div className="text-sm font-semibold text-slate-900">{topic.short}</div>
          {done && (
            <span className="inline-flex items-center gap-0.5 rounded border border-emerald-200 bg-emerald-50 px-1 py-0.5 text-[10px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> Taken
            </span>
          )}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">{topic.title} · About {topic.minutes} minutes</div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => launchHelpTopic(topic.id, "tour")} className={btn} data-help-tour={topic.id}>
          <Play className="h-3 w-3" /> Tour
        </button>
        <button type="button" onClick={() => launchHelpTopic(topic.id, "self")} className={btn} data-help-self={topic.id}>
          <MousePointerClick className="h-3 w-3" /> Self Guided
        </button>
        <Link to={howToRoute(topic.id)} className={btn} data-help-howto={topic.id}>
          <FileText className="h-3 w-3" /> How To
        </Link>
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
 * button on purpose — a switch that needs saving is a switch people leave in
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
        help="The tour that plays by itself once you finish setup. Turn it off and nothing starts on its own — you can still run any of them from this page."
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
            entered is filled in for you — nothing is cleared.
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

