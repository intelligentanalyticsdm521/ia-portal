/**
 * forgeAccess.ts — what HESTIA screens say and show about who can do what
 * (Phase 3, scope D1 and D2).
 *
 * THE API ENFORCES; THIS ONLY MIRRORS. forge-api refuses every write a role
 * may not make, on every route (lib/access.js there). Screens use this file to
 * stop offering buttons that will be refused, and to say why in words — never
 * to decide anything. A hidden button is not a permission.
 *
 * Pure: no React, no import.meta.env, so it is tested directly
 * (test/forge-access.test.mjs).
 */
import { type HestiaRole, type MyAccess, type OrgMember } from '../../lib/forgeApi';
import { describeError } from './forgeErrors';

/**
 * What a screen says when a call fails. The API's own sentence wins when it
 * wrote one — a refusal says which role you have and who to ask, and that is
 * worth more than "You do not have access to this client." One rule for every
 * HESTIA screen, kept in forgeErrors.ts; this name is kept for the screens and
 * tests that already use it.
 */
export function describeForgeError(err: unknown, what: string): string {
  return describeError(err, what);
}

/* While access is still loading (or could not be read) the screen behaves as
   it always has: every member without a role is an administrator, so that is
   the true answer for everyone until somebody sets a role — and the API is the
   gate either way. */
export const writeAllowed = (a: MyAccess | null) => (a ? a.can.write : true);
export const importAllowed = (a: MyAccess | null) => (a ? a.can.import : true);
export const manageAccessAllowed = (a: MyAccess | null) => Boolean(a?.can.manage_access);
/* Customize (lists, fields, record names) is an administrator's screen, like
   Roles: it does not open for changes on a guess while access is loading, and
   the API refuses anyone else whatever this says. */
export const configureAllowed = (a: MyAccess | null) => Boolean(a?.can.configure);

/** Said above Customize to someone who can look at the lists, fields and names but not change them. */
export function configureNotice(a: MyAccess | null): string | null {
  if (!a || configureAllowed(a)) return null;
  return `Only an administrator can change your organization's dropdown lists, fields and record names, or turn features on and off. Your role is ${a.roleLabel}; you can look at them here, and if something needs changing, ask an administrator in your organization.`;
}

/** Said above a list or a record when this person can look but not change. */
export function viewOnlyNotice(a: MyAccess | null): string | null {
  if (!a || a.can.write) return null;
  return `You can look at these records but not change them. Your role is ${a.roleLabel}; if something needs changing, ask a staff member or an administrator.`;
}

/** Said on a client list when staff are limited to their own caseload. */
export function caseloadNotice(a: MyAccess | null, isClientRecord: boolean): string | null {
  if (!a?.restrictedToAssigned || !isClientRecord) return null;
  return 'You see the clients assigned to you, and their records. An administrator can assign you more.';
}

/**
 * The headline tiles count the whole organization on purpose (they are the
 * screen's identity). For a staff member who sees only their own clients they
 * sat beside "1 client" reading "People served 23" (click test, 2026-10-10),
 * so the screen says whose numbers they are.
 */
export function summaryScopeNote(a: MyAccess | null, hasSummary: boolean): string | null {
  if (!a?.restrictedToAssigned || !hasSummary) return null;
  return 'These counts are for the whole organization, not only your clients.';
}

/**
 * A new client made by a staff member who sees only their own clients is
 * assigned to them by the API, or they would lose it on save. The form used
 * to open on "Unassigned" and save as theirs (click test, 2026-10-10); it now
 * opens on what will be saved.
 */
export function newRecordInitial(
  a: MyAccess | null, fields: Array<{ key: string }>,
): Record<string, unknown> | undefined {
  if (!a?.restrictedToAssigned || !a.userId) return undefined;
  if (!fields.some((f) => f.key === 'assigned_user_id')) return undefined;
  return { assigned_user_id: String(a.userId).toUpperCase() };
}

/** "My clients" is a filter on the list and the export alike. */
export function withMine<T extends Record<string, unknown>>(query: T, mine: boolean): T & { mine?: number } {
  return mine ? { ...query, mine: 1 } : query;
}

/** The Assigned to cell: a name, never an id. */
export function memberCell(row: Record<string, unknown>, key: string, displayKey?: string): string {
  const id = row[key];
  if (id === null || id === undefined || id === '') return 'Unassigned';
  const name = displayKey ? row[displayKey] : null;
  return typeof name === 'string' && name.trim() ? name : 'Someone no longer in your organization';
}

export const memberLabel = (m: OrgMember) => m.full_name || m.email || 'Unnamed member';

/**
 * The record configuration as the release allows it. With access switched off
 * (forgeSoftware accessEnabled) a "member" field (Assigned to) and a list's
 * "mine" filter (My clients) are taken out, so the list, the form and the
 * record show exactly what they did before Phase 3. The full configuration
 * itself is never changed.
 */
export function releaseAccessFeatures<K extends string, C extends { mineFilter?: string; fields: Array<{ type: string }> }>(
  entities: Record<K, C>, enabled: boolean,
): Record<K, C> {
  if (enabled) return entities;
  const out = {} as Record<K, C>;
  for (const key of Object.keys(entities) as K[]) {
    const { mineFilter: _mine, ...rest } = entities[key];
    out[key] = { ...rest, fields: entities[key].fields.filter((fd) => fd.type !== 'member') } as unknown as C;
  }
  return out;
}

/** What each role does, in the words the Roles screen shows beside the picker. */
export const ROLE_HELP: Record<Exclude<HestiaRole, 'volunteer'>, string> = {
  admin: "Everything, including this screen and the organization's details.",
  staff: 'Adds and changes records, adds notes and imports lists.',
  board: "Sees every record and changes none, except recording the board's decision on assistance in an open board review.",
  read_only: 'Sees every record and changes none.',
};

/** The order the picker offers roles in. Volunteer is not offered: there is no volunteer sign-in yet. */
export const ROLE_ORDER: Array<Exclude<HestiaRole, 'volunteer'>> = ['admin', 'staff', 'board', 'read_only'];
