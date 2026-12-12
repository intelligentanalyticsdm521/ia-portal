// /app/settings/tutorials - Settings > Tutorials: the switches (D-154, 17 Sep 2026).
//
// Brandon, 2026-09-17: "we'll probably need a like tutorials setting somewhere in the
// global settings that they can turn on/off tutorials like our initial walkthrough,
// onboarding if they want to go through onboarding again, or these builder
// tutorials." On 31 Oct 2026 this page was folded into Help; on 1 Nov 2026 Brandon
// put it back ("not removing the existing functionality"): Help is the How To
// read-through, the header's Help dropdown launches every Tour and Self Guided, and
// the switches live here again, as they did.
//
// What it holds, in the order somebody needs it:
//   1. The switches      welcome walk-through, builder tips, run onboarding again
//   2. Last taken        when you last took each walkthrough's Tour and Self Guided
// The old tour library is not here: the header's Help dropdown is the launcher.
//
// Persistence:
//   - The two SWITCHES are per-person and server-side: core.user_preference via
//     platform-api /me/preferences (usePreference).
//   - The two HOME switches (13 Nov 2026: Get started, Next step) are per person
//     PER BUSINESS, same store (useBusinessPreference). Hiding either on Home
//     turns it off here; turning it on here brings it back.
//   - Last-taken dates: oliver-api /onboarding/tour-state (help/tourState.ts), keyed
//     <group>-guided and <group>-walkthrough, with this browser's mirror. A read that
//     fails shows no date and says nothing on screen.
//
// Access: account-level. Every signed-in member of the business gets here;
// this is not gated on owning a product (reference_account_settings_not_product_gated).
import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Clock, GraduationCap } from "lucide-react";
import { OnboardingWizardModal } from "../../components/consulting/OnboardingWizardModal";
import { useAppState } from "../../app/AppState";
import { useBusinessPreference, usePreference } from "../../prefs/preferencesContext";
import { useHelpTree } from "../../help/useHelpTree";
import { useHelpIsOpen } from "../../help/useHelpBusiness";
import { formatTakenDate, tourKey, useTourState } from "../../help/tourState";
import { railGroupColor } from "../../config/productTheme";

export default function SettingsTutorialsPage() {
  const { active } = useAppState();
  const activeTenantId = active?.tenant?.tenantId ?? null;
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const tree = useHelpTree();
  useHelpIsOpen();
  const { cell, loading } = useTourState();

  const when = (key: string) => {
    if (loading) return "Loading…";
    const c = cell(key);
    const date = formatTakenDate(c.last_taken_at);
    if (date) return `${date}${c.take_count > 0 ? ` · ${c.take_count}×` : ""}`;
    return c.take_count > 0 || c.last_taken_at ? "" : "Never taken";
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>

      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold text-slate-900">Tutorials</h1>
        <p className="mt-1 text-sm text-slate-600">
          Turn the built-in help on or off, or run setup again.
          These settings are yours: they follow you to any computer you sign in on,
          and nobody else in your business is affected.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          To take a Tour or do it Self Guided, press Help (the ? at the top of every page; on a phone, Menu, then Help).
        </p>
      </section>

      <TutorialSettings activeTenantId={activeTenantId} onRunOnboarding={() => setOnboardingOpen(true)} />

      <section className="rounded-lg border bg-white p-5" data-tutorials-dates>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">Last taken</h2>
        </div>
        <table className="mt-3 w-full text-left text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wide text-slate-500">
              <th className="py-1 font-semibold">Walkthrough</th>
              <th className="py-1 font-semibold">Tour</th>
              <th className="py-1 font-semibold">Self Guided</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {tree.map((g) => (
              <tr key={g.key} data-tutorials-date={g.key}>
                <td className="py-1.5">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: railGroupColor(g.key) }} aria-hidden="true" />
                  {g.label}
                </td>
                <td className="py-1.5 text-xs text-slate-600">{when(tourKey(g.key, "guided"))}</td>
                <td className="py-1.5 text-xs text-slate-600">{g.selfStepId ? when(tourKey(g.key, "walkthrough")) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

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
    <section className="rounded-lg border bg-white p-5 space-y-4" data-tour="tutorials-switches">
      <div className="flex items-center gap-2">
        <GraduationCap className="h-4 w-4 text-slate-600" />
        <h2 className="text-sm font-semibold text-slate-900">What you are shown</h2>
      </div>

      <TutorialSwitch
        prefKey="tutorials.welcomeWalkthrough"
        label="Welcome walk-through"
        help="The tour that plays by itself once you finish setup. Turn it off and nothing starts on its own. You can still take any of them from Help (the ? at the top)."
      />

      <TutorialSwitch
        prefKey="tutorials.builderTips"
        label="Builder tips"
        help="The short welcome box that opens when you start building a page, an email or a proposal."
      />

      <HomeSwitch
        prefKey="home.getStarted.hidden"
        label="Get started on Home"
        help="The list of first steps across your products on Home. Hide it there with the X, or tick a step Done; both stick on every computer. For this business only."
      />

      <HomeSwitch
        prefKey="home.nextStepStrip.hidden"
        label="Next step under the header"
        help="The slim strip under the top bar that names your next setup step. For this business only."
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

/**
 * One Home switch: ON means shown. The stored key is "hidden", so the switch
 * writes the opposite of what it shows. Per person, for the business you are in.
 */
function HomeSwitch({
  prefKey,
  label,
  help,
}: {
  prefKey: "home.getStarted.hidden" | "home.nextStepStrip.hidden";
  label: string;
  help: string;
}) {
  const { value: hidden, set, available, error } = useBusinessPreference(prefKey);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const shown = !hidden;

  const toggle = async () => {
    setBusy(true);
    setSaveError(null);
    try {
      await set(shown);
    } catch (e) {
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
        aria-checked={shown}
        aria-label={label}
        data-pref={prefKey}
        disabled={busy}
        onClick={() => void toggle()}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 after:absolute after:-top-2 after:-bottom-2 after:left-0 after:right-0 after:content-[''] ${
          shown ? "bg-black" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            shown ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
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
