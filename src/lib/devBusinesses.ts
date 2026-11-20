/**
 * devBusinesses.ts — the fixture businesses the DEV business picker offers, and
 * the pure rule that decides which one the `x-dev-tenant` seam is pointed at.
 *
 * WHY THIS EXISTS
 * ---------------
 * Switching the dev stack from the agency business to a client business meant
 * editing `VITE_DEV_TENANT` in `Portal/.env.local` and restarting Vite. That is a
 * two-minute round trip for a thing that is asked for on every second walk step,
 * and an edited `.env.local` is the file nobody remembers to put back.
 *
 * ONE MECHANISM, NOT TWO
 * ----------------------
 * The choice itself is NOT stored here. It goes where the founder business
 * picker already puts it — `lib/actAsSession.ts`, the per-tab key
 * `iadm.portal.actAsTenantId.v1` that AppGate reads first when it resolves the
 * active business. This module only supplies:
 *
 *   · the list of fixtures the dev picker may offer, and their kind
 *   · the founder-tenant refusal
 *   · `resolveDevTenantId()`, the precedence the header injection follows
 *
 * So there is exactly one answer to "which business is this dev stack in",
 * whichever picker set it, and AppGate's resolution order is untouched.
 *
 * PURE ON PURPOSE. No React, no storage, no `import.meta.env`, no imports, so
 * `node --test` can exercise the rules directly (scripts/test-ts-loader.mjs —
 * anything reading `import.meta.env` is a component concern covered by tsc).
 * The founder tenant id is a PARAMETER for the same reason, and it lets the test
 * prove the refusal with an id of its own choosing.
 */

/** Agency = it runs the platform or other businesses. Client = it buys from one. */
export type DevBusinessKind = 'agency' | 'client';

export interface DevBusiness {
  /** Lower-case GUID, exactly as the backend dev-auth allow-lists spell it. */
  tenantId: string;
  /** `core.tenants.name` on the dev database, so the picker reads like the app. */
  name: string;
  kind: DevBusinessKind;
  /** One line of "what is this fixture for", shown under the name. */
  note: string;
}

/**
 * The walk fixtures. Every id here is on the DEFAULT_TEST_TENANTS allow-list of
 * all four backends (platform-api/lib/devAuth.js, arion-api/lib/devAuth.js,
 * oliver-api/lib/devAuth.js, LUMEN-API/src/middleware/devAuth.js) — an id that
 * is not on those lists answers 401 on the first Portal call, so adding one here
 * without adding it there is not a picker entry, it is a broken Portal.
 *
 * `kind` is the ROLE the fixture plays in a walk, not a copy of
 * `core.tenants.tenant_kind`: the POC fixture is the agency stand-in for
 * Intelligent Analytics (the production founder tenant is hard-blocked in every
 * dev seam and must stay blocked) and its row is still `tenant_kind = 'direct'`
 * on the dev database. The picker says what it is FOR.
 *
 * `aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee` is allow-listed too and is deliberately
 * NOT here: it is the isolation-test tenant, it has no business row to speak of,
 * and picking it in the Portal shows an empty shell.
 */
export const DEV_BUSINESSES: readonly DevBusiness[] = Object.freeze([
  {
    tenantId: '1a1a1a1a-0000-4000-8000-00000001a1a1',
    name: 'Intelligent Analytics (POC fixture)',
    kind: 'agency',
    note: 'The agency stand-in for IA: ARGUS agents, quotes, dunning, win-back',
  },
  {
    tenantId: '0a6e0c00-0000-4000-8000-00000000a6e0',
    name: 'The Software Company',
    kind: 'agency',
    note: 'Fixture agency: its dev user is the super user',
  },
  {
    tenantId: 'a0000001-0000-0000-0000-000000000001',
    name: 'Summit Lawn & Landscape',
    kind: 'client',
    note: 'Business tier: ARION + SPARK + OLIVER, the default dev pin',
  },
  {
    tenantId: 'b0000002-0000-0000-0000-000000000002',
    name: 'Bluebird Dental',
    kind: 'client',
    note: 'Standard tier: OLIVER + SPARK',
  },
  {
    tenantId: 'c0000003-0000-0000-0000-000000000003',
    name: 'Harbor Point Coffee',
    kind: 'client',
    note: 'Lite tier: the thin end of every gate',
  },
  {
    tenantId: 'd0000004-0000-0000-0000-000000000004',
    name: 'Redbird Insurance',
    kind: 'client',
    note: 'SPARK only: the business with no ARION or OLIVER history',
  },
  // BUSINESS GROUPS (walk Part 6, 11 Nov 2026): Dana's two made-up sister
  // businesses, seeded on the dev database by the business group build. The
  // walk said "pick Maple Ridge Dental" in this picker, but they were never
  // listed here (the build was walked with a pinned VITE_DEV_TENANT). The
  // backends take these ids from DEV_AUTH_TENANTS on the review stack.
  {
    tenantId: 'b9000001-0000-4000-8000-0000000000b1',
    name: 'Maple Ridge Dental',
    kind: 'client',
    note: 'Business group: Dana owns this and Maple Ridge Sleep (one sign-in, one bill)',
  },
  {
    tenantId: 'b9000002-0000-4000-8000-0000000000b2',
    name: 'Maple Ridge Sleep',
    kind: 'client',
    note: 'Business group: the sister business of Maple Ridge Dental',
  },
  // WALK FIXTURES (17 Nov 2026): the starting states of the plan limits, add-ons and IDA managers
  // walks (knowledge-base walks/WALK_DEV_TEST_DATA_2026-11-17.md). Seeded and reset by
  // oliver-api scripts/_dev_seed_walk_fixtures_1117.mjs; the backends take the ids from
  // DEV_AUTH_TENANTS on the review stack.
  {
    tenantId: 'e1170000-0000-4000-8000-000000000001',
    name: 'Walk PL ARION Free',
    kind: 'client',
    note: 'Plan limits: ARION Free, Facebook connected, 7 social posts this month',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000002',
    name: 'Walk PL ARION Free (phone)',
    kind: 'client',
    note: 'Plan limits: the same as Walk PL ARION Free, for the phone-width repeat',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000003',
    name: 'Walk PL ARION Free no network',
    kind: 'client',
    note: 'Plan limits: ARION Free with no social network connected',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000004',
    name: 'Walk PL ARION Standard FB+IG',
    kind: 'client',
    note: 'Plan limits: ARION Standard with Facebook and Instagram connected',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000005',
    name: 'Walk PL ARION Standard 8GB',
    kind: 'client',
    note: 'Plan limits: ARION Standard using 8.15 GB of 10 GB storage',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000006',
    name: 'Walk PL Storage Full',
    kind: 'client',
    note: 'Plan limits: ARION Standard with its 10 GB of storage full',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000007',
    name: 'Walk PL OLIVER Pro 3 workers',
    kind: 'client',
    note: 'Plan limits: OLIVER Pro with 3 active crew members (5 users included)',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000008',
    name: 'Walk PL OLIVER Free',
    kind: 'client',
    note: 'Plan limits: OLIVER Free with its 1 user used',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000009',
    name: 'Walk PL SPARK Free 395',
    kind: 'client',
    note: 'Plan limits: SPARK Free with 395 of 500 contacts',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-00000000000a',
    name: 'Walk PL SPARK Free 480',
    kind: 'client',
    note: 'Plan limits: SPARK Free with 480 contacts, for the 110-row import',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-00000000000b',
    name: 'Walk PL SPARK Free 480 (phone)',
    kind: 'client',
    note: 'Plan limits: the same as SPARK Free 480, for the phone-width repeat',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-00000000000c',
    name: 'Walk PL SPARK Free 500',
    kind: 'client',
    note: 'Plan limits: SPARK Free with all 500 contacts used',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-00000000000d',
    name: 'Walk PL SPARK 5k at 1000',
    kind: 'client',
    note: 'Plan limits: SPARK Standard on the 5k volume with all 1,000 contacts used',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-00000000000e',
    name: 'Walk PL SPARK Free 1000 emails',
    kind: 'client',
    note: 'Plan limits: SPARK Free with all 1,000 emails this month sent and a draft ready to send',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-00000000000f',
    name: 'Walk PL SPARK Free 600 emails',
    kind: 'client',
    note: 'Plan limits: SPARK Free with 600 of 1,000 emails sent this month (60%)',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000010',
    name: 'Walk PL SPARK Free 800 emails',
    kind: 'client',
    note: 'Plan limits: SPARK Free with 800 of 1,000 emails sent this month (80%)',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000011',
    name: 'Walk PL SPARK Free 900 emails',
    kind: 'client',
    note: 'Plan limits: SPARK Free with 900 of 1,000 emails sent this month (90%)',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000012',
    name: 'Walk AO Team member view',
    kind: 'client',
    note: 'Add-ons: you are a team member (not an admin) on ARION, SPARK and OLIVER Pro',
  },
  {
    tenantId: 'e1170000-0000-4000-8000-000000000013',
    name: 'Walk MG Pro all three',
    kind: 'client',
    note: 'IDA managers: ARION, SPARK and OLIVER Pro, so every manager shows the lock',
  },
  // PROFIT ANALYST walk (17 Nov 2026, DEV stack :5176): the agent's two made-up businesses.
  {
    tenantId: 'da7a0000-0000-4000-8000-000000000010',
    name: 'Keystone Heating & Air',
    kind: 'client',
    note: 'Profit Analyst: STELLA Business, so IDA Ultra and the Profit plan open',
  },
  {
    tenantId: 'da7a0000-0000-4000-8000-000000000012',
    name: 'Greenfield Auto Repair',
    kind: 'client',
    note: 'Profit Analyst: below Ultra, so the Profit plan shows the lock',
  },
]);

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function norm(v: unknown): string {
  return String(v ?? '').trim().toLowerCase();
}

/**
 * The businesses the picker may OFFER. The founder tenant is never one of them:
 * the shared CIAM directory means its GUID is every JWT's `tid`, so every
 * backend dev seam refuses it outright and a dev box that could select it could
 * authenticate as the real business. The picker must not even show the door.
 */
export function devBusinessOptions(founderTenantId: string): DevBusiness[] {
  const founder = norm(founderTenantId);
  return DEV_BUSINESSES.filter((b) => norm(b.tenantId) !== founder);
}

/** The fixture with this id, or null. Case-insensitive; never throws. */
export function findDevBusiness(tenantId: string | null | undefined): DevBusiness | null {
  const id = norm(tenantId);
  if (!id) return null;
  return DEV_BUSINESSES.find((b) => norm(b.tenantId) === id) || null;
}

/**
 * Is this a business the dev seam may be pointed at? A well-formed GUID that is
 * NOT the founder tenant.
 *
 * Deliberately wider than `DEV_BUSINESSES`: the founder picker writes the same
 * per-tab key for any business in `core.tenants`, and the header must follow
 * whatever is in it rather than silently ignoring an unfamiliar id and reading a
 * different business's data than the app is showing. The backends re-check every
 * id against their own allow-list — this is the ask, not the grant.
 */
export function isSelectableDevBusiness(
  tenantId: string | null | undefined,
  founderTenantId: string,
): boolean {
  const id = norm(tenantId);
  if (!id || !GUID_RE.test(id)) return false;
  return id !== norm(founderTenantId);
}

/** Everything `resolveDevTenantId()` needs, read out of the browser by the caller. */
export interface DevTenantInputs {
  /** A LIVE emergency act-as target (the caller has already checked expiry). */
  emergencyTarget?: string | null;
  /**
   * The client a Consultant Workspace tab was opened on (Consulting > Clients > View as: the tab's
   * `iadm.portal.consultantTargetTid.v1`, read only while its workspace flag is on). 19 Nov 2026, "IDA works
   * in a client business": before this the workspace tab kept naming the consultant's own business, so View as
   * could not be clicked on dev at all.
   */
  consultantTarget?: string | null;
  /** `lib/actAsSession.ts` — the business THIS TAB was switched to, by either picker. */
  actAsTenantId?: string | null;
  /** AppState's persisted active business. */
  activeTenantId?: string | null;
  /** `VITE_DEV_TENANT` — the last word, and the only one before the pickers. */
  envPin: string;
}

/**
 * WHICH BUSINESS THE `x-dev-tenant` HEADER NAMES. The whole precedence, pure, so
 * it can be proven without a browser — `lib/devAuth.ts` reads the values out of
 * storage and calls this.
 *
 *   1. a live emergency act-as target — a time-boxed session already in flight
 *   1b. the client of a Consultant Workspace tab (View as), while the tab is one
 *   2. the per-tab business pick (lib/actAsSession.ts), from either picker
 *   3. AppState's persisted active business
 *   4. the `VITE_DEV_TENANT` env pin
 *
 * Step 2 is above step 3 because AppGate rewrites `activeTenantId` on every
 * bootstrap and, for a super user, DELETES it first — so a choice read only from
 * there does not survive the reload that applies it. That is the same fault the
 * per-tab key was introduced to fix on 2026-09-14 (lib/actAsSession.ts); this
 * makes the dev seam honour it too, so in dev the header switches business when
 * the app does instead of a page load later.
 *
 * The founder tenant is never returned from steps 1-3. The env pin is trusted
 * blindly, exactly as before — and the backends refuse it anyway.
 */
/**
 * DEV ONLY (20 Nov 2026): the business a tab with NO pick of its own takes as its own, the first time it names one;
 * null when the tab needs none (it has its own pick, or an emergency act-as / Consultant Workspace target names its
 * business) or nothing selectable is there.
 *
 * Without it a tab with no pick built `x-dev-tenant` from AppState's persisted business (step 3 below), which every
 * other tab's AppGate rewrites on each boot, so it followed whichever tab switched last: the green Dev business picker
 * was in effect shared across tabs and walks landed on the wrong business. lib/devAuth.ts writes the answer to the
 * per-tab key (lib/actAsSession.ts), so the shared value is only the tab's FIRST default. PURE.
 */
export function devTabDefault(inputs: DevTenantInputs, founderTenantId: string): string | null {
  if (norm(inputs.emergencyTarget) || norm(inputs.consultantTarget)) return null;
  if (isSelectableDevBusiness(norm(inputs.actAsTenantId), founderTenantId)) return null;
  const active = norm(inputs.activeTenantId);
  if (isSelectableDevBusiness(active, founderTenantId)) return active;
  const pin = norm(inputs.envPin);
  return isSelectableDevBusiness(pin, founderTenantId) ? pin : null;
}

export function resolveDevTenantId(
  inputs: DevTenantInputs,
  founderTenantId: string,
): string {
  const founder = norm(founderTenantId);

  const emergency = norm(inputs.emergencyTarget);
  if (emergency && emergency !== founder) return emergency;

  const workspace = norm(inputs.consultantTarget);
  if (workspace && workspace !== founder) return workspace;

  const actAs = norm(inputs.actAsTenantId);
  if (isSelectableDevBusiness(actAs, founderTenantId)) return actAs;

  const active = norm(inputs.activeTenantId);
  if (active && active !== founder) return active;

  return inputs.envPin;
}
