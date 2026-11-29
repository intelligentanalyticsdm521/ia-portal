// lib/crewAppPick.ts - menu rows that show only for the crew app version the business picked
// (design decisions 28 Nov 2026, PBP-3; page by page 5a item 3). PURE, so a test can ask it.
//
// PBP-3: "Coverage shows in the Jobs menu, with its Tour stops, only when Staffing is picked." Coverage
// is the Staffing crew app version's office screen (Settings > OLIVER > Your apps). A business on the
// On-site crew app saw a Coverage row (and 9 of the Jobs Tour's 17 stops) for something it cannot use.
// The Tour and Self Guided stops follow the same pick through the Help engine
// (journeys/businessRules, needs: { crewApp: "staffing" }); this file is the menu's half.
import type { AppVersions } from "./appVersions";

/** A row and the crew app version it belongs to. */
export const ROWS_FOR_CREW_APP: Readonly<Record<string, string>> = Object.freeze({
  oliver_coverage: "staffing",
});

/**
 * What the business's crew app is, as the menu needs it:
 *   a version key ("on_site", "staffing", "front_desk")  the read answered with a pick
 *   "none"                                               the read answered: the plan has no crew app
 *   "unknown"                                            not read yet
 *   "unreadable"                                         the read failed
 */
export type CrewAppAnswer = string;

/** The answer from oliver-api GET /app-versions. */
export function crewAppAnswerOf(v: Pick<AppVersions, "crew"> | null | undefined): CrewAppAnswer {
  const crew = v?.crew;
  if (!crew || !crew.allowed) return "none";
  return crew.definition?.template || "none";
}

/**
 * Is this menu row shown? A row with no crew app rule always is. A row for one version shows when that
 * version is the picked one; it also shows when the read FAILED (an absence guard fails open: the page
 * itself then says "Coverage is for the Staffing crew app"). While the answer is still coming it stays
 * out, so a business that does not have it never sees it appear and vanish.
 */
export function rowShownForCrewApp(key: string, answer: CrewAppAnswer): boolean {
  const wants = ROWS_FOR_CREW_APP[key];
  if (!wants) return true;
  if (answer === "unreadable") return true;
  return answer === wants;
}
