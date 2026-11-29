// searchPageAllowed.ts - the Consulting rows the top bar Search may list, by the same rule the menu uses
// (AppShell applyConsultingNavFilter): an owner whose menu has no Document Library must not be offered it.
// PURE: no React, no import.meta.
import { AGENCY_WORKSPACE_KEYS } from "./agencyWorkspace";

/** Consulting menu rows only the founder sees (the menu drops them for everyone else). */
export const CONSULTING_FOUNDER_ONLY: ReadonlySet<string> = new Set([
  "consulting_onboard_client",
  "consulting_access_log",
  "consulting_workspace",
  "consulting_tenant_workspace",
  "consulting_projects",
  "consulting_documents",
  "consulting_tickets",
]);

/** Is this page in the signed-in person's menu? Only Consulting rows are ever held back. */
export function searchPageAllowed(
  key: string,
  section: string,
  who: { isFounder: boolean; agencyWorkspace: boolean },
): boolean {
  if (section !== "CONSULTING") return true;
  if (who.isFounder) return true;
  if (who.agencyWorkspace) return AGENCY_WORKSPACE_KEYS.has(key);
  // A client's Consulting menu is its own five rows (Home, Requests, Projects, Files, Access; lib/consultingClient.ts),
  // none of them a catalog row: the catalog's Overview, Calendar & Events and Deliverables are not in it, and
  // opening one only sent the client on to Home or Files (N-SEARCH-CLIENT-CONSULTING-ROWS, 29 Nov 2026).
  return false;
}
