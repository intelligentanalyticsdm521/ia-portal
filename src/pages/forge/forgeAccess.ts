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
import { ForgeApiError, type HestiaRole, type MyAccess, type OrgMember } from '../../lib/forgeApi';

/**
 * What a screen says when a call fails. The API's own sentence wins when it
 * wrote one — a refusal says which role you have and who to ask, and that is
 * worth more than "You do not have access to this client."
 */
export function describeForgeError(err: unknown, what: string): string {
  if (err instanceof ForgeApiError) {
    if (err.userMessage) return err.userMessage;
    if (err.status === 403) return `You do not have access to ${what}.`;
    if (err.status === 404) return `${what} was not found.`;
    return `Unable to load ${what} (${err.status}).`;
  }
  return `Unable to load ${what}.`;
}

/* While access is still loading (or could not be read) the screen behaves as
   it always has: every member without a role is an administrator, so that is
   the true answer for everyone until somebody sets a role — and the API is the
   gate either way. */
export const writeAllowed = (a: MyAccess | null) => (a ? a.can.write : true);
export const importAllowed = (a: MyAccess | null) => (a ? a.can.import : true);
export const manageAccessAllowed = (a: MyAccess | null) => Boolean(a?.can.manage_access);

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

/** "My clients" is a filter on the list and the export alike. */
export function withMine<T extends Record<string, unknown>>(query: T, mine: boolean): T & { mine?: number } {
  return mine ? { ...query, mine: 1 } : query;
}

/** The Assigned to cell: a name, never an id. */
export function memberCell(row: Record<string, unknown>, key: string, displayKey?: string): string {
  const id = row[key];
  if (id === null || id === undefined || id === '') return 'Unassigned';
  const name = displayKey ? row[displayKey] : null;
  return typeof name === 'string' && name.trim() ? name : 'Someone no longer in your organisation';
}

export const memberLabel = (m: OrgMember) => m.full_name || m.email || 'Unnamed member';

/** What each role does, in the words the Roles screen shows beside the picker. */
export const ROLE_HELP: Record<Exclude<HestiaRole, 'volunteer'>, string> = {
  admin: "Everything, including this screen and the organisation's details.",
  staff: 'Adds and changes records, adds notes and imports lists.',
  board: 'Sees every record and changes none. Will record board decisions once board review is added.',
  read_only: 'Sees every record and changes none.',
};

/** The order the picker offers roles in. Volunteer is not offered: there is no volunteer sign-in yet. */
export const ROLE_ORDER: Array<Exclude<HestiaRole, 'volunteer'>> = ['admin', 'staff', 'board', 'read_only'];
