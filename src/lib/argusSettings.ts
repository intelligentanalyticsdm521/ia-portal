// argusSettings.ts — what Left rail → Settings → ARGUS shows.
//
// 2026-10-08. Settings → ARGUS was one "Coming soon" page (the argus_coming
// placeholder) while ARGUS itself was live. The placeholder is replaced by this
// page, which sends the owner to each place ARGUS is set up with one plain
// sentence; the old /app/services/argus_coming route redirects here.
// 2026-10-15 (scope SCOPE_PLATFORM_AGENTS §2.5): Your team became Agents (one
// page per agent), and the ARGUS data plan became Settings → Usage plan.
//
// PURE: no React, no MSAL, no import.meta, so test/argus-settings.test.mjs
// imports it directly. Every word an owner reads on the page lives here.
// 11 Nov 2026 (Brandon, approved Settings > IDA, walks/MOCKUP_IDA_SETTINGS_2026-11-11.html):
// "What IDA may do" and the agents' setup moved to Settings > IDA (lib/idaSettings.ts). ARGUS is
// the backend and the integrations agent: Settings > ARGUS keeps its workflows, automations,
// connections (moved here from FORGE's Integrations & Software) and the health watch.
import { WORKFLOWS_ROUTE, NEEDS_YOU_ROUTE } from "./chatWorkflows";
import { IDA_SETTINGS_ROUTE } from "./idaSettings";

/** The page's own key and route (/app/services/argus_settings). */
export const ARGUS_SETTINGS_KEY = "argus_settings";
export const ARGUS_SETTINGS_ROUTE = `/app/services/${ARGUS_SETTINGS_KEY}`;
/** The old placeholder's key; ServiceRouter sends it to ARGUS_SETTINGS_ROUTE. */
export const ARGUS_SETTINGS_OLD_KEY = "argus_coming";

export const ARGUS_SETTINGS_TITLE = "ARGUS settings";
export const ARGUS_SETTINGS_INTRO = "Where you set up ARGUS: the workflows and automations that run for your business, your outside apps, and the health watch.";
/** Where IDA's own settings went (the note under the cards). */
export const ARGUS_SETTINGS_IDA_NOTE = "What IDA may do and the agents are in Settings > IDA.";
export const ARGUS_SETTINGS_IDA_ROUTE = IDA_SETTINGS_ROUTE;
export const ARGUS_SETTINGS_IDA_LINK = "Open Settings > IDA";

export interface ArgusSettingsLink {
  label: string;
  to: string;
  sentence: string;
  /** Extra links shown under the sentence. */
  more?: ReadonlyArray<{ label: string; to: string }>;
}

export const ARGUS_SETTINGS_LINKS: ReadonlyArray<ArgusSettingsLink> = Object.freeze([
  {
    label: "Workflows",
    to: WORKFLOWS_ROUTE,
    sentence: "Every process that runs for your business: what starts it, whether it runs automatically or waits for you, and what it did.",
    more: [
      { label: "All", to: WORKFLOWS_ROUTE },
      { label: "Needs you", to: NEEDS_YOU_ROUTE },
      { label: "History", to: `${WORKFLOWS_ROUTE}?tab=history` },
    ],
  },
  {
    label: "Automations",
    to: "/app/services/argus_automations",
    sentence: "Every setting that makes something happen on its own, with the link to where it is switched.",
  },
  {
    label: "Connections",
    to: "/app/services/forge_integrations",
    sentence: "Your outside apps, the webhook connections your workflows use to reach them, and SPARK's webhooks.",
    more: [
      { label: "Integrations", to: "/app/services/forge_integrations" },
      { label: "Webhook connections", to: "/app/services/flow_custom_steps" },
      // 12 Nov 2026 (Brandon): SPARK's Webhooks page moved here (lib/argusWebhooks).
      { label: "Webhooks", to: "/app/services/argus/webhooks" },
    ],
  },
  {
    label: "Insights",
    to: "/app/services/argus_health",
    sentence: "The health of your whole business, every product in one place.",
  },
]);

// -- ARGUS > Connections > Integrations (/app/services/forge_integrations) -----------------------------
// 11 Nov 2026: the FORGE Integrations row was a "module not implemented" placeholder. It moved to
// ARGUS > Connections and now says what connects today, and what is coming (Brandon, 11 Nov 2026:
// "That's the paid piece for argus. Connect your Quickbooks, connect your 3rd party website, etc.").
export const CONNECTIONS_TITLE = "Integrations";
export const CONNECTIONS_INTRO = "ARGUS connects your outside apps, so your agents and workflows can reach them.";
export const CONNECTIONS_CARDS: ReadonlyArray<{ label: string; to: string | null; sentence: string; badge?: string }> = Object.freeze([
  { label: "Connected Accounts", to: "/app/settings/integrations", sentence: "Google, Bing, Stripe and your lead sources." },
  { label: "Webhook connections", to: "/app/services/flow_custom_steps", sentence: "A web address in or out for any workflow: another system starts a workflow, or a workflow calls another system." },
  { label: "Webhooks", to: "/app/services/argus/webhooks", sentence: "Tell another system when something happens in SPARK, with a log of every message sent and Retry." },
  // 16 Nov 2026 (ARGUS payroll connections, approved mockup screen 1): the one new card. Its state line
  // ("Connected: Gusto") is read live by the page (lib/payrollRuns.ts cardStateWords).
  { label: "Payroll", to: "/app/services/argus/payroll", sentence: "Bring each payroll run from Gusto or another payroll service into STELLA, so your books match your bank.", badge: "NEW" },
  { label: "QuickBooks, an outside website and more", to: null, sentence: "Coming: connect another app your business uses, and IDA's agents reach it through ARGUS." },
]);
