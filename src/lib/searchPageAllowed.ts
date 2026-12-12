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

/** The words Search matches on for each of the client's Consulting pages, by menu key. */
const CLIENT_ROW_WORDS: Readonly<Record<string, string>> = Object.freeze({
  client_consulting_home: "What is waiting on you, what is being worked on and what was delivered lately. Consulting home, overview, summary.",
  client_consulting_requests: "Ask for work, a change or help, and see where each request stands. Consulting requests, service requests, tickets, support.",
  client_consulting_projects: "The projects being built with you, their steps and what is waiting on you. Consulting project status.",
  client_consulting_files: "The files and documents delivered to you. Consulting files, deliverables, reports, downloads.",
  client_consulting_deliverables: "The files and documents delivered to you. Consulting files, reports, downloads.",
  client_consulting_access: "Who can open your account to do the work, and when they did. Consulting access, access log, permissions.",
});

/**
 * The client's own Consulting rows for Search: exactly the rows of the client's menu (AppShell clientConsultingSubNav:
 * Home, Requests, Projects, Files, Access with the client redesign on, with locked rows already left out; Service
 * Requests, Deliverables, Projects with it off), for the people who get that menu (not IA as itself, not an agency's
 * people). Brandon, 7 Dec 2026: a client signed in to Consulting must find their own pages in Search; the 29 Nov fix
 * took the agency's rows away from a client and left none (D-SEARCH-CLIENT-OWN-CONSULTING). PURE: the menu is passed in.
 */
export function clientConsultingSearchRows(
  who: { isFounder: boolean; agencyWorkspace: boolean },
  menu: ReadonlyArray<{ key: string; label: string; route: string }>,
): ClientConsultingSearchRow[] {
  if (who.isFounder || who.agencyWorkspace) return [];
  return menu.map((r) => ({ key: r.key, label: r.label, route: r.route, description: CLIENT_ROW_WORDS[r.key] || `${r.label}. Consulting.` }));
}
