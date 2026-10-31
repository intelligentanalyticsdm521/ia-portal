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
import { AGENTS_OVERVIEW_ROUTE } from "./team";
import { ROLE_NAV, roleNavLabel, roleRoute } from "./agentNav";
import { WORKFLOWS_ROUTE, NEEDS_YOU_ROUTE } from "./chatWorkflows";
import { USAGE_PLAN_ROUTE } from "./usagePlan";

/** The page's own key and route (/app/services/argus_settings). */
export const ARGUS_SETTINGS_KEY = "argus_settings";
export const ARGUS_SETTINGS_ROUTE = `/app/services/${ARGUS_SETTINGS_KEY}`;
/** The old placeholder's key; ServiceRouter sends it to ARGUS_SETTINGS_ROUTE. */
export const ARGUS_SETTINGS_OLD_KEY = "argus_coming";

export const ARGUS_SETTINGS_TITLE = "ARGUS settings";
export const ARGUS_SETTINGS_INTRO = "Where you set up your agents, the work they run, and the usage they draw on.";

export interface ArgusSettingsLink {
  label: string;
  to: string;
  sentence: string;
  /** Extra links shown under the sentence (Agents: one per agent). */
  more?: ReadonlyArray<{ label: string; to: string }>;
}

export const ARGUS_SETTINGS_LINKS: ReadonlyArray<ArgusSettingsLink> = Object.freeze([
  {
    label: "Agents",
    to: AGENTS_OVERVIEW_ROUTE,
    // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): each role has its own page; its
    // settings are that page's Settings tab, and its Off | Ask me first |
    // Automatic and its Schedule are on the card at the top.
    sentence: "One page for each role, where you choose Off, Ask me first or Automatic, when it writes, and its settings.",
    more: ROLE_NAV.map((r) => ({ label: roleNavLabel(r), to: roleRoute(r.role, "settings") })),
  },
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
    label: "AI and agent usage",
    to: USAGE_PLAN_ROUTE,
    sentence: "How much of this month you have used, what each agent used, boosts and bigger plans, and switching agents on.",
  },
]);
