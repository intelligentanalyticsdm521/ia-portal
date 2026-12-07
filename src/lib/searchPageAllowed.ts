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

/** One of the client's own Consulting pages, as the top bar Search lists it. */
export interface ClientConsultingSearchRow { key: string; label: string; route: string; description: string }

/**
 * The client's own Consulting menu (AppShell clientConsultingSubNav: Service Requests, Deliverables, Projects), with
 * the words Search matches on. Brandon, 7 Dec 2026: a client signed in to Consulting must find their own pages in
 * Search. The 29 Nov fix took the agency's rows away from a client and left none (D-SEARCH-CLIENT-OWN-CONSULTING).
 */
export const CLIENT_CONSULTING_SEARCH_ROWS: readonly ClientConsultingSearchRow[] = Object.freeze([
  { key: "client_consulting_requests", label: "Service Requests", route: "/app/consulting/requests", description: "Ask for work, a change or help, and see where each request stands. Consulting requests, tickets, support." },
  { key: "client_consulting_deliverables", label: "Deliverables", route: "/app/consulting/deliverables", description: "The files and documents delivered to you. Consulting files, reports, downloads." },
  { key: "client_consulting_projects", label: "Projects", route: "/app/consulting/projects", description: "The projects being built with you, their steps and what is waiting on you. Consulting project status." },
]);

/** The client's own Consulting rows for Search: the people who get the client menu (not IA as itself, not an agency's people). */
export function clientConsultingSearchRows(who: { isFounder: boolean; agencyWorkspace: boolean }): readonly ClientConsultingSearchRow[] {
  return who.isFounder || who.agencyWorkspace ? [] : CLIENT_CONSULTING_SEARCH_ROWS;
}
