// help/useHelpBusiness.ts - what Help knows about the business, for journeys/businessRules.ts.
//
// Three facts decide which stops a business is shown (28 Nov 2026, PBP-16, PBP-39, PBP-53):
//   features    the plan's feature answer; already on every page (useEnabledServices), no new read
//   hestiaPlan  the organization's HESTIA plan (forge-api /me/access, cached; the menu asks it too)
//   crewApp     the crew app version picked in Settings > OLIVER > Your apps (oliver-api /app-versions)
//
// The last two are asked only when Help is USED (the Help menu opens, Search lists walkthroughs, a
// Tour or Self Guided starts), never on a plain page load: "a page load reads nothing it does not
// show" (GuidedTourLauncher HelpMenuDates). wantHelpBusiness() is that signal; the answer is kept for
// the session per business.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useAppState } from "../app/AppState";
import { useEnabledServices } from "../hooks/useEnabledServices";
import { useOliverApi } from "../hooks/useOliverApi";
import { ALL_JOURNEYS } from "../journeys";
import { journeysForBusiness, type HelpBusiness } from "../journeys/businessRules";
import type { Journey } from "../journeys/types";
import type { AppVersions } from "../lib/appVersions";
import { crewAppOf } from "./crewApp";
import { FORGE_SOFTWARE } from "../pages/forge/forgeSoftware";
import { useForgePlanState } from "../pages/forge/ForgePlanLock";
import { VISUAL_ANALYTICS_KEY } from "../components/SubNav";
import { forgeReportsSection } from "../lib/customReportsHome";
import { isActingAsClient } from "../lib/actingAsClient";
import { useAgencyWorkspace } from "../hooks/useAgencyWorkspace";

// ── Has Help been used yet? ─────────────────────────────────────────────────
let wanted = false;
const listeners = new Set<() => void>();
function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

/** Help is being used: read what is still unknown about the business. Safe to call on every open. */
export function wantHelpBusiness(): void {
  if (wanted) return;
  wanted = true;
  listeners.forEach((l) => l());
}

// ── The picked crew app version, per business, kept for the session ─────────
const crewAppCache = new Map<string, Promise<string | null>>();

function useCrewApp(load: boolean, tenantId: string | null): { crewApp: string | null; settled: boolean } {
  const { get } = useOliverApi();
  const [state, setState] = useState<{ tenantId: string | null; crewApp: string | null } | null>(null);
  useEffect(() => {
    if (!load || !tenantId) return;
    let cancelled = false;
    let hit = crewAppCache.get(tenantId);
    if (!hit) {
      // A business without OLIVER, or a read that fails, has no picked version: its app stops stay out.
      hit = get<AppVersions>("/app-versions").then(crewAppOf).catch(() => { crewAppCache.delete(tenantId); return null; });
      crewAppCache.set(tenantId, hit);
    }
    void hit.then((crewApp) => { if (!cancelled) setState({ tenantId, crewApp }); });
    return () => { cancelled = true; };
  }, [load, tenantId, get]);
  const mine = state && state.tenantId === tenantId ? state : null;
  return { crewApp: mine ? mine.crewApp : null, settled: !load || !tenantId || !!mine };
}

/**
 * What is known about the business, and whether the questions asked so far have been answered.
 * Until Help is used: the plan's features only, and app stops are not judged (crewApp undefined).
 */
export function useHelpBusiness(): { business: HelpBusiness; settled: boolean } {
  const isWanted = useSyncExternalStore(subscribe, () => wanted, () => false);
  const { features } = useEnabledServices();
  const { activeTenantId, ownedProducts, bootstrap } = useAppState();
  const hasOliver = ownedProducts.has("oliver");
  const hasForge = FORGE_SOFTWARE.some((sw) => ownedProducts.has(sw.serviceKey));
  // On a Custom Software page the menu has already asked for the plan (one cached read), so the page's
  // own Explain this page and Self Guided know a locked page without waiting for Help to be opened.
  const { pathname } = useLocation();
  const onForge = pathname.includes("/forge");
  const forge = useForgePlanState((isWanted || onForge) && hasForge);
  const crew = useCrewApp(isWanted && hasOliver, activeTenantId ?? null);
  const crewApp = !isWanted ? undefined : crew.crewApp;
  // PBP-34 (28 Nov 2026): the FORGE software groups this business's menu shows (SubNav forgeGroupShown):
  // a build it owns, and IDA Visual Analytics & Custom Reports when it has it or is on its pages.
  const onReports = forgeReportsSection(pathname) !== null;
  const menuSoftware = useMemo<ReadonlySet<string>>(() => new Set([
    ...FORGE_SOFTWARE.filter((sw) => ownedProducts.has(sw.serviceKey)).map((sw) => sw.serviceKey),
    ...(ownedProducts.has(VISUAL_ANALYTICS_KEY) || onReports ? [VISUAL_ANALYTICS_KEY] : []),
  ]), [ownedProducts, onReports]);
  // PBP-38 + PBP6-5 (28 Nov 2026): the Consulting walkthrough's audience is the menu's own rule (AppShell):
  // IA (the founder in its own business) and an agency's people get the agency menu; everyone else is a client.
  const isFounder = !!bootstrap?.user?.isFounder && !isActingAsClient(!!bootstrap?.user?.isFounder, activeTenantId ?? null, bootstrap?.homeTenantId);
  const agencyWorkspace = useAgencyWorkspace().agencyTenantId !== null;
  const consultingAudience: "client" | "agency" | undefined = !bootstrap?.user ? undefined : isFounder || agencyWorkspace ? "agency" : "client";
  const business = useMemo<HelpBusiness>(
    () => ({ features, crewApp, hestiaPlan: forge.plan, menuSoftware, consultingAudience }),
    [features, crewApp, forge.plan, menuSoftware, consultingAudience],
  );
  const settled = isWanted && crew.settled && (!hasForge || forge.settled);
  return { business, settled };
}

/** Every walkthrough as this business is shown it: the list Help, Search, the Tour and Self Guided share. */
export function useBusinessJourneys(): { journeys: Journey[]; business: HelpBusiness; settled: boolean } {
  const { business, settled } = useHelpBusiness();
  const journeys = useMemo(() => journeysForBusiness(ALL_JOURNEYS, business), [business]);
  return { journeys, business, settled };
}

/** For a screen that IS Help (the Help page, a How To, Tutorials): ask what is still unknown about the business. */
export function useHelpIsOpen(): void {
  useEffect(() => { wantHelpBusiness(); }, []);
}
