/**
 * forgeSoftware.ts — the registry of FORGE builds.
 *
 * FORGE is not a product like ARION or OLIVER. It is a product LINE that can
 * host an unbounded number of bespoke builds, one per client. Giving every
 * screen of every build its own `forge_<software>_<screen>` service key would
 * mean the catalogue grows by a dozen entries per client and the URL space
 * carries no hint of which software a page belongs to.
 *
 * So a build declares itself HERE, once, and everything else is derived:
 *   - URLs        /app/services/forge/<slug>/<screen>
 *   - navigation  one collapsible section per build, built from `screens`
 *   - entitlement one service key per build (`forge_<slug>`), never the
 *                 `forge` LINE key — that is what stops client A ever seeing
 *                 the software built for client B
 *
 * Adding a second build is one entry in SOFTWARE below. No new routes, no new
 * catalogue keys, no changes to the nav component.
 */
import type { EntityKey } from '../../lib/forgeApi';

/** A screen is either one of the bespoke pages, or a registry-driven entity list. */
export type ForgeScreenKind = 'overview' | 'reports' | 'receipts' | 'setup' | 'roles' | 'customize' | 'board_review' | 'entity' | 'intake'
  | 'board_summary';

export interface ForgeScreen {
  /** URL segment under the software root. '' is the software's landing screen. */
  path: string;
  label: string;
  kind: ForgeScreenKind;
  /** Required when kind === 'entity'. */
  entity?: EntityKey;
  /** Hidden from the nav but still routable (detail pages, deep links). */
  hidden?: boolean;
  /**
   * Screens whose API is not in production yet. HESTIA Phase 2 (fundraising,
   * acknowledgements, reporting) is built and tested, but its routes and the
   * views they read do not exist in the production database — rendering them
   * there would show a client a screen that errors. Off unless
   * VITE_FORGE_HESTIA_PHASE2=1, which flips on the same deploy as the API.
   */
  unreleased?: boolean;
  /**
   * A screen an organization turns on for itself (Organization Setup), and
   * that is OFF until an administrator does. It is left out of the menu until
   * the organization's setting is known to be on, so a release that ships it
   * changes nothing an organization sees until it chooses to.
   */
  optIn?: OptInKey;
  /**
   * The menu section the screen sits in (13 Nov 2026, Brandon: platform >
   * software > section > feature). Sections come in the software's
   * `sections` order; a screen with none goes under the last one.
   */
  section?: string;
}

/** What turns an opt-in screen on: Intake on Organization Setup, Board review under Customize → Features. */
export type OptInKey = 'intake' | 'board_review';

export interface ForgeSoftware {
  slug: string;
  /** The per-software entitlement key. NEVER the `forge` line key. */
  serviceKey: string;
  name: string;
  tagline: string;
  description: string;
  /** The menu's sections, in order (see ForgeScreen.section). */
  sections?: string[];
  /**
   * The section whose LAST row is "Plan & Pricing": FORGE Plan & Pricing opened on this
   * software (19 Nov 2026, approved mockup walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html,
   * like OLIVER's own Plan & Pricing row). Its menu key is forge_<slug>_plans.
   */
  plansSection?: string;
  screens: ForgeScreen[];
}

export const FORGE_SOFTWARE: ForgeSoftware[] = [
  {
    slug: 'hestia',
    serviceKey: 'forge_hestia',
    name: 'HESTIA',
    tagline: 'Non-Profit',
    description:
      'Case management and fundraising for non-profits: who you serve, what they receive, and where the money comes from.',
    /* Approved 13 Nov 2026 (mockup walks/HESTIA_NAV_MOCKUP_2026-11-13.html,
       option A): the software is picked at the top of the menu, and below it
       these sections read like every other platform's. */
    sections: ['Home', 'Programs', 'Fundraising', 'Grants', 'Contacts', 'Settings'],
    plansSection: 'Settings',
    screens: [
      { path: '', label: 'Overview', kind: 'overview', section: 'Home' },
      /* Requests for help, before anyone is a client (Phase 3, D6). Needs
         forge-api's intake routes and migrations 016-017, which are not on
         production, so it rides the unreleased switch; and each organization
         turns it on for itself in Organization Setup (optIn). */
      { path: 'intake', label: 'Intake', kind: 'intake', entity: 'intake', unreleased: true, optIn: 'intake', section: 'Programs' },
      /* "Needs attention" lived here until 2026-09-27. It was the queue for one
         thing only — the services whose assistance link the migration could not
         confirm — and MS Moments worked it to zero (verified: 0 flagged rows of
         883). A permanent nav entry for a finished one-off is a screen that
         says "nothing here" forever, so it is gone. The flag itself stays in
         the schema and on the record, for Phase 2's person collapse. */

      // Programme — who the organization serves and what it gives them.
      { path: 'clients', label: 'Clients', kind: 'entity', entity: 'clients', section: 'Programs' },
      { path: 'assistance', label: 'Assistance', kind: 'entity', entity: 'assistance', section: 'Programs' },
      { path: 'services', label: 'Services', kind: 'entity', entity: 'services', section: 'Programs' },

      // Contacts (People, Volunteers, Providers), then Fundraising — where the
      // money comes from. The menu groups by `section`; this order is the
      // order within each section (as the approved 13 Nov mockup lists them).
      { path: 'people', label: 'People', kind: 'entity', entity: 'people', unreleased: true, section: 'Contacts' },
      { path: 'volunteers', label: 'Volunteers', kind: 'entity', entity: 'volunteers', section: 'Contacts' },
      { path: 'providers', label: 'Providers', kind: 'entity', entity: 'providers', section: 'Contacts' },
      { path: 'donations', label: 'Donations', kind: 'entity', entity: 'donations', unreleased: true, section: 'Fundraising' },
      { path: 'campaigns', label: 'Campaigns', kind: 'entity', entity: 'campaigns', unreleased: true, section: 'Fundraising' },
      { path: 'pledges', label: 'Pledges', kind: 'entity', entity: 'pledges', unreleased: true, section: 'Fundraising' },
      { path: 'recurring', label: 'Recurring Gifts', kind: 'entity', entity: 'recurring', unreleased: true, section: 'Fundraising' },
      { path: 'funds', label: 'Funds', kind: 'entity', entity: 'funds', unreleased: true, section: 'Fundraising' },
      { path: 'funders', label: 'Funders', kind: 'entity', entity: 'funders', section: 'Grants' },
      /* ONE name for this screen (Phase 3, D4): "Funding Applications", as in
         the service catalogue and forge-api's registry. It said "Grant
         Applications" here — and in MS Moments' old system a "grant" was money
         going OUT to a client, the opposite direction. */
      { path: 'applications', label: 'Funding Applications', kind: 'entity', entity: 'applications', section: 'Grants' },
      /* Phase 3 (D11): put a batch of assistance in front of the board, record
         its decisions, apply them in one step. Needs forge-api's board-review
         routes and migrations 022-024, so it rides the unreleased switch; and
         it is not in the menu until an administrator turns board review on
         (Customize → Features), so a release changes no organization's menu
         (Wave 2 verifier, 10 Oct). Opened by its address while off, the screen
         says it is off. */
      { path: 'board-review', label: 'Board review', kind: 'board_review', unreleased: true, optIn: 'board_review', section: 'Programs' },

      // Obligations and reporting.
      { path: 'acknowledgements', label: 'Acknowledgements', kind: 'receipts', unreleased: true, section: 'Fundraising' },
      { path: 'reports', label: 'Reports', kind: 'reports', unreleased: true, section: 'Home' },
      /* The board one-pager (Phase 3, stream P: D16): a printable page, opened
         from Reports — not a menu item of its own, so the release adds nothing
         to any organization's menu. Needs forge-api's /board-summary. */
      { path: 'board-summary', label: 'Board summary', kind: 'board_summary', unreleased: true, hidden: true, section: 'Home' },
      { path: 'setup', label: 'Organization Setup', kind: 'setup', unreleased: true, section: 'Settings' },
      /* Phase 3 (D3, D4): your own dropdown lists and fields, and what you call
         each record type. Its API and tables (migrations 013-015) ship with
         Phase 2's, so it sits behind the same switch. */
      { path: 'customize', label: 'Customize', kind: 'customize', unreleased: true, section: 'Settings' },
      /* Who can do what (Phase 3, D1/D2). Needs forge-api's roles routes and
         migrations 010-011, which are not on production, so it rides the
         unreleased switch until the release decides its own. */
      { path: 'roles', label: 'Roles', kind: 'roles', unreleased: true, section: 'Settings' },
    ],
  },
];

/**
 * Screens the tenant can actually reach. Phase 2 screens are filtered out
 * until their API ships — see `unreleased`.
 */
/* `?.` so plain node (the tests) can import the FORGE config: the 4 Nov
   Street-box guard (test/forgeClientForm.test.mjs) imports it, and without
   Vite import.meta.env is undefined. Under Vite nothing changes. */
/* ON from rel/hestia-1119 (the 19 Nov 2026 release, Brandon's go): the Phase 2
   and 3 screens are released, so the switch defaults to on everywhere (the
   production build, a developer's machine, the tests, which read the menu the
   way production shows it). It stays one switch: a build with
   VITE_FORGE_HESTIA_PHASE2=0 hides every Phase 2 and 3 screen again, the
   emergency way back. Until this release it was off unless set to 1. */
const PHASE2_ON = String(import.meta.env?.VITE_FORGE_HESTIA_PHASE2 ?? '1') !== '0';
/** One switch for the whole Phase 2 surface — screens AND the dashboard block.
  * The overview used to hide its fundraising tiles only because the production
  * API happened not to return that data. Depending on an absence is not a
  * release gate; this is. */
export const phase2Enabled = PHASE2_ON;
/** Phase 3 configuration (your own lists, fields, record names, person merge)
  * needs migrations 013-015, which ship with Phase 2's. Until then the Portal
  * never asks the API for them — production's API has no such routes — and
  * every screen keeps its own default names. */
export const configurationEnabled = PHASE2_ON;
/** Phase 3 roles and caseloads (D1/D2) on the lists and records: "Assigned
  * to", "My clients", and the calls behind them (/forge/me/access,
  * /forge/members). They need forge-api's Phase 3 routes and migrations
  * 010-011, which are not on production. Against today's API every client read
  * "Unassigned", My clients filtered nothing, the picker showed an error and a
  * chosen assignee was silently dropped — so until the release turns this on,
  * no screen shows them or asks for them, and MS Moments' Clients screen stays
  * exactly as it is. One name, so the release can split it from Phase 2's
  * switch with a one-line change. */
export const accessEnabled = PHASE2_ON;
/** Phase 3 stream V: a volunteer's Hours tab and the Volunteers list's hours,
  * a client's Outcomes tab, demographics and units of service (each behind
  * the organization's own switch on Organization Setup), the "Needs review"
  * filter and mark, and the Overview's two people tiles. They need forge-api's
  * migrations 019-021, which are not on production, so until the release
  * turns this on no screen shows them or asks for them. One name, so the
  * release can split it from Phase 2's switch with a one-line change. */
export const peopleRecordsEnabled = PHASE2_ON;
/** Phase 3 records (D10 documents, D11 board review) and the features switch
  * that turns them on per organization: forge-api routes and migrations
  * 022-024, not on production. Until the release turns this on no screen asks
  * for them, the Documents tab never appears and Board review is not in the
  * nav. After it, each is still OFF for an organization until one of its
  * administrators turns it on. */
export const recordsEnabled = PHASE2_ON;
/** Phase 3 stream P: the program reports' filters and totals, the board
  * one-pager, an award's Payments tab, the yearly-limit warning on the
  * Assistance form and "Report sent" on Funding Applications. forge-api
  * routes and migrations 025-027, not on production; each is still OFF for an
  * organization (Payments on assistance under Customize; the yearly limit and
  * Track funder reports sent on Organization Setup) until an administrator
  * turns it on. One name, so the release can split it with a one-line change. */
export const programReportsEnabled = PHASE2_ON;
export const visibleScreens = (sw: ForgeSoftware): ForgeScreen[] =>
  sw.screens.filter((sc) => PHASE2_ON || !sc.unreleased);
/** Intake (Phase 3, D6): its API ships with Phase 2's, so the Portal never asks for it before then. */
export const intakeReleased = PHASE2_ON;

/** The menu key of each screen an organization turns on for itself, and what turns it on (see `optIn`). */
export const OPT_IN_NAV: ReadonlyMap<string, OptInKey> = new Map(
  FORGE_SOFTWARE.flatMap((sw) => sw.screens.flatMap((sc) => (sc.optIn
    ? [[`forge_${sw.slug}_${sc.path || 'overview'}`, sc.optIn] as [string, OptInKey]] : []))),
);

/**
 * Is this menu item shown? Every item but an opt-in screen is; an opt-in
 * screen only once its switch is known to be on (unknown, or unreadable, is off).
 */
/** The software a FORGE address belongs to: /app/services/forge/<slug>/… */
export const softwareSlugFromPath = (path: string): string | null => {
  const m = /^\/app\/services\/forge\/([^/?#]+)/.exec(path);
  return m && FORGE_SOFTWARE.some((sw) => sw.slug === m[1]) ? m[1] : null;
};

/** A software's menu: its sections in order, each with its visible screens. */
export const softwareSections = (sw: ForgeSoftware): Array<{ label: string; screens: ForgeScreen[] }> => {
  const order = sw.sections?.length ? sw.sections : [''];
  const last = order[order.length - 1];
  const shown = visibleScreens(sw).filter((sc) => !sc.hidden);
  return order
    .map((label) => ({ label, screens: shown.filter((sc) => (sc.section && order.includes(sc.section) ? sc.section : last) === label) }))
    .filter((g) => g.screens.length > 0);
};

export const optInShown = (navKey: string, on: Partial<Record<OptInKey, boolean>>): boolean => {
  const k = OPT_IN_NAV.get(navKey);
  return !k || on[k] === true;
};

export const softwareBySlug = (slug: string): ForgeSoftware | null =>
  FORGE_SOFTWARE.find((s) => s.slug === slug) ?? null;

/** Root URL for a build. */
export const softwareRoot = (slug: string) => `/app/services/forge/${slug}`;

/** URL for one screen of a build. */
export const screenRoute = (slug: string, screenPath: string) =>
  screenPath ? `${softwareRoot(slug)}/${screenPath}` : softwareRoot(slug);

/**
 * The builds this tenant actually owns.
 *
 * Reads the per-software key so a tenant on the FORGE line who owns no build
 * gets an empty list — and therefore the "need custom software?" landing page
 * rather than a list of other clients' software.
 */
export const ownedSoftware = (ownedProducts: Set<string>): ForgeSoftware[] =>
  FORGE_SOFTWARE.filter((s) => ownedProducts.has(s.serviceKey));

/**
 * Legacy flat routes (`/app/services/forge_clients`) redirect here. They were
 * live for about a day, but a bookmark that 404s is a support ticket, and the
 * mapping costs one object.
 */
export const LEGACY_FORGE_ROUTES: Record<string, string> = {
  forge_overview: screenRoute('hestia', ''),
  forge_clients: screenRoute('hestia', 'clients'),
  forge_assistance: screenRoute('hestia', 'assistance'),
  forge_services: screenRoute('hestia', 'services'),
  forge_providers: screenRoute('hestia', 'providers'),
  forge_funders: screenRoute('hestia', 'funders'),
  forge_applications: screenRoute('hestia', 'applications'),
  forge_volunteers: screenRoute('hestia', 'volunteers'),
  forge_people: screenRoute('hestia', 'people'),
  forge_donations: screenRoute('hestia', 'donations'),
  forge_campaigns: screenRoute('hestia', 'campaigns'),
  forge_funds: screenRoute('hestia', 'funds'),
  forge_pledges: screenRoute('hestia', 'pledges'),
  forge_recurring: screenRoute('hestia', 'recurring'),
  forge_receipts: screenRoute('hestia', 'acknowledgements'),
  forge_reports: screenRoute('hestia', 'reports'),
  forge_setup: screenRoute('hestia', 'setup'),
};

/** The menu key and address of a software's Plan & Pricing row (FORGE Plan & Pricing on that software). */
export const plansNavKey = (slug: string) => `forge_${slug}_plans`;
export const plansNavRoute = (slug: string) => `/app/services/forge_plans?software=${encodeURIComponent(slug)}`;
