// help/crewApp.ts - the crew app version a business picked (Settings > OLIVER > Your apps), read from
// oliver-api's GET /app-versions answer. PURE (help/useHelpBusiness.ts does the reading).
import type { AppVersions } from "../lib/appVersions";

/** The picked crew app version ("on_site", "staffing", "front_desk"); null when the plan has no crew app. */
export function crewAppOf(v: Pick<AppVersions, "crew"> | null | undefined): string | null {
  const crew = v?.crew;
  if (!crew || !crew.allowed) return null;
  return crew.definition?.template || null;
}
