// lib/arionDashboard.ts - Digital Presence > Dashboard (RR-a4, design decisions 28 Nov 2026,
// DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28 section 2):
//
//   a4.1  the site bar's picker stays; the second "Active site" picker goes on the three pages that had it
//         (Dashboard, My Business, Website Analytics): the same choice shown twice, nothing lost.
//   a4.2  four tabs (tabs switch panes, ArionPageTabs' look and ?tab=): Overview (4 numbers), Search,
//         Hosting, Connections. All 8 numbers and the 4 cards are kept (Gate D):
//           Overview      Visits, Users, Search clicks, Avg position + the Insights at a glance strip
//           Search        the Console card (Clicks, Impressions, CTR, Average position) and the SEO card
//                         (Package = the old SEO Package tile, Visibility, Audit score, keywords, competitors, models)
//           Hosting       the Hosting card and Site count
//           Connections   the setup hints (Suggested next steps) and the Integrations card (six connections);
//                         its label counts the hints still showing: "Connections (2 to do)"
//   a4.3  the line under the title: "How your website and listings are doing."
//
// PURE: no React, so a test reads exactly what the page shows.

export type ArionDashTab = "overview" | "search" | "hosting" | "connections";

export const ARION_DASH_SUBTITLE = "How your website and listings are doing.";

const TABS: ReadonlyArray<{ key: ArionDashTab; label: string }> = Object.freeze([
  { key: "overview", label: "Overview" },
  { key: "search", label: "Search" },
  { key: "hosting", label: "Hosting" },
  { key: "connections", label: "Connections" },
]);

/**
 * The tabs, Connections counting what is left to connect ("Connections (2 to do)"; on a phone
 * "Connections (2)" so the four fit one row at 390, as the OLIVER Dashboard's phone labels do). PURE.
 */
export function arionDashTabs(toDo: number): Array<{ key: ArionDashTab; label: string; phoneLabel: string }> {
  return TABS.map((t) => (t.key === "connections" && toDo > 0
    ? { ...t, label: `Connections (${toDo} to do)`, phoneLabel: `Connections (${toDo})` }
    : { ...t, phoneLabel: t.label }));
}

/** The tab for `?tab=`: Overview when it is missing or unknown. PURE. */
export function pickArionDashTab(asked: string | null | undefined): ArionDashTab {
  return TABS.some((t) => t.key === asked) ? (asked as ArionDashTab) : "overview";
}

/** The Overview tab's four numbers (the other four sit in Search and Hosting). */
export const OVERVIEW_NUMBERS = Object.freeze(["Visits", "Users", "Search clicks", "Avg position"] as const);
