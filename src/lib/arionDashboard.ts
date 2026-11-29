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

/**
 * Does the Dashboard show "Loading ARION data" in place of its tabs? (D-DP-DASH-LOADING-FLICKER, 29 Nov 2026.)
 * It flipped Loading -> tabs -> Loading -> tabs on every open: the tabs drew for one render between the site list
 * answering and the overview read starting, then blanked again for the read (3 s on the dev stack). A Tour stop
 * lit in that window lost its target, the page dropped to the top, and the next Next press landed on nothing
 * (Digital Presence Tour stop 5, Tour click pass 29 Nov 2026). Now it waits once: until the site list has
 * answered, and until the overview read for the site on screen has answered (data, an error, or nothing to read).
 * A re-read of the site list (every address change, a tab press) never blanks it. PURE.
 */
export function arionDashWaiting(s: { sitesAnswered: boolean; siteId: string | null; answeredFor: string | null }): boolean {
  if (!s.sitesAnswered) return true;
  if (!s.siteId) return false;
  return (s.answeredFor || "").toLowerCase() !== s.siteId.toLowerCase();
}

/**
 * The tab whose pane holds a Tour or Self Guided stop's target, or null when the target is not inside a pane
 * (D-TOUR-DP-STOP5-OTHER-TAB, merge pass 29 Nov 2026: left on Connections, the Digital Presence Tour's stop 5
 * "Your scores, one click away" dimmed the screen for 4 s and then said the strip it describes was not on the
 * screen; the strip is on Overview). Opening a tab only switches the pane; it saves nothing. PURE.
 */
export function arionDashTabForTarget(selector: string | null | undefined): ArionDashTab | null {
  if (!selector) return null;
  if (/data-tour="arion-insights-glance"/.test(selector)) return "overview";
  return null;
}

/** The tab for `?tab=`: Overview when it is missing or unknown. PURE. */
export function pickArionDashTab(asked: string | null | undefined): ArionDashTab {
  return TABS.some((t) => t.key === asked) ? (asked as ArionDashTab) : "overview";
}

/** The Overview tab's four numbers (the other four sit in Search and Hosting). */
export const OVERVIEW_NUMBERS = Object.freeze(["Visits", "Users", "Search clicks", "Avg position"] as const);
