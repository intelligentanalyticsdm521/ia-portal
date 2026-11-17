// routeMatch — is a tour step's page the one open? (31 Oct 2026)
//
// A menu row's address can carry a query since the ARGUS navigation
// (SCOPE_ARGUS_NAVIGATION_2026-10-31): /app/services/argus_chat?view=new,
// /app/services/argus_agent_arion?role=arion.social. The Tour and Self Guided
// runners compared the address's path with the whole route, which never
// matched a route with a query, so a step on one of those rows navigated once
// and then waited forever for its target. A step is at its page when the path
// is the same and every value the route names is in the address (other values,
// like the role page's own ?tab=, may be there too).
//
// PURE: no React (test/help-topics.test.mjs imports it).

/** Does the open address (pathname + search) show the route's page? */
export function atRoute(route: string, pathname: string, search = ""): boolean {
  // 17 Nov 2026 (add-ons walk, step 1): a route can end in a section anchor (/app/settings/plan-pricing#addons).
  // The anchor only scrolls; it is never part of the path, so the Tour stopped with the page dimmed and no card.
  const [path, query] = route.split("#")[0].split("?");
  if (path !== pathname) return false;
  if (!query) return true;
  const want = new URLSearchParams(query);
  const have = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  for (const [k, v] of want.entries()) if (have.get(k) !== v) return false;
  return true;
}
