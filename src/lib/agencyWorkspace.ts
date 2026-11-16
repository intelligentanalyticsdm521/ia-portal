// lib/agencyWorkspace.ts - the agency platform's pure rules for the Portal
// (MOCKUP_AGENCY_PLATFORM_2026-11-10, screens built 16 Nov 2026).
//
// PURE: no React, no fetch, no import.meta. Safe under `node --test`
// (test/agency-platform-screens.test.mjs pins every rule here).
//
// Who sees the agency workspace: the founder (unchanged), or, with the agency
// platform switched on (config/featureFlags.ts AGENCY_PLATFORM_ENABLED), a
// person whose own agency (session/verify user.agencyGrant) is the business
// they are working in, and who is not acting inside a client's portal.
//
// Words a person sees never say "tenant" or "credits".

/** The Consulting menu rows an agency's own people get (the founder keeps all of them). */
export const AGENCY_WORKSPACE_KEYS: ReadonlySet<string> = new Set([
  'consulting_workspace', // Clients
  'consulting_tickets', // Work (the mockup's Tickets)
  'consulting_projects', // Projects
  'consulting_onboard_client', // Onboard client
]);

/** Extra menu rows only an agency's people get (mockup screen 3's menu). */
export const AGENCY_EXTRA_NAV = Object.freeze([
  { key: 'agency_onboard_client', label: 'Onboard client', route: '/app/admin/consulting/onboard-client' },
  { key: 'agency_your_team', label: 'Your team', route: '/app/settings/team-members' },
  { key: 'agency_your_brand', label: 'Your brand', route: '/app/settings/brand' },
]);

/** Where an agency's own people land when they open Consulting (mockup screen 3: Clients). */
export const AGENCY_HOME_ROUTE = '/app/admin/consulting/clients';

/** Remembers, across the Microsoft sign-up, that the person came to create an agency. */
export const AGENCY_START_KEY = 'iadm.portal.agencyStart.v1';
export const AGENCY_START_PATH = '/agency/start';

const lower = (v: unknown) => String(v ?? '').trim().toLowerCase();

export interface AgencyWorkspaceFacts {
  enabled: boolean;
  isFounder: boolean;
  agencyGrant: unknown;
  activeTenantId: string | null | undefined;
  actingAsClient: boolean;
}

/**
 * The agency id (lower case) when this person is working in their own agency
 * with the switch on, else null. The founder answers null here: the founder's
 * screens keep their own path (isFounder), unchanged.
 */
export function agencyWorkspaceTenant(f: AgencyWorkspaceFacts): string | null {
  if (!f.enabled || f.isFounder || f.actingAsClient) return null;
  const grant = lower(f.agencyGrant);
  const active = lower(f.activeTenantId);
  if (!grant || !active || grant !== active) return null;
  return grant;
}

/** May this person open the agency workspace pages? */
export function canOpenAgencyWorkspace(f: AgencyWorkspaceFacts): boolean {
  return (f.isFounder && !f.actingAsClient) || agencyWorkspaceTenant(f) !== null;
}

/** "All clients", the client names, or "No clients yet". */
export function clientsLabel(clientIds: readonly string[], clients: readonly { id: string; name: string }[]): string {
  if (!clients.length || !clientIds.length) return 'No clients yet';
  const ids = new Set(clientIds.map(lower));
  if (clients.every((c) => ids.has(lower(c.id)))) return 'All clients';
  return clients.filter((c) => ids.has(lower(c.id))).map((c) => c.name).join(', ');
}

/** A monthly fee in cents as words. Never a made-up number: null is "Not set". */
export function feeWords(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return 'Not set';
  return `$${(cents / 100).toFixed(2)} a month`;
}

/** Basis points as a percent, or "Not set". */
export function percentWords(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return 'Not set';
  const p = bps / 100;
  return `${Number.isInteger(p) ? p : p.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`;
}

/** "199" or "199.00" or "$199" -> 19900; blank -> null; anything else NaN. */
export function dollarsToCents(input: string): number | null {
  const s = String(input ?? '').trim().replace(/^\$/, '').replace(/,/g, '');
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return Number.NaN;
  return Math.round(Number(s) * 100);
}

/** "20" or "12.5%" -> 2000 / 1250; blank -> null; out of range NaN. */
export function percentToBps(input: string): number | null {
  const s = String(input ?? '').trim().replace(/%$/, '');
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return Number.NaN;
  const bps = Math.round(Number(s) * 100);
  return bps <= 10000 ? bps : Number.NaN;
}

/** An agency's status in words (Founder > Agencies, the agency's own banner). */
export function agencyStatusWords(status: string | null | undefined): string {
  switch (lower(status)) {
    case 'pending': return 'Waiting for IDA to approve it';
    case 'active': return 'Active';
    case 'suspended': return 'Paused by IDA';
    case 'defaulted': return 'Unpaid: its clients were offered to continue directly';
    case 'closed': return 'Closed';
    default: return 'Active';
  }
}

/** A DNS host the agency typed, cleaned the way the server cleans it. */
export function cleanHost(input: string): string {
  return String(input ?? '')
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
}

/** The footer line under an agency's clients' screens (mockup screen 5). */
export function agencyFooterLine(brand: { source?: string; supportEmail?: string | null; poweredBy?: string | null } | null): string | null {
  if (!brand || brand.source !== 'agency') return null;
  const parts: string[] = [];
  if (brand.supportEmail) parts.push(`Help: ${brand.supportEmail}`);
  if (brand.poweredBy) parts.push(`Powered by ${brand.poweredBy}`);
  return parts.length ? parts.join(' · ') : null;
}
