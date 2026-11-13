/**
 * forgePeopleTags.ts — Donor / Volunteer / Client on a person (13 Nov 2026).
 *
 * Brandon: "You could be a donor, volunteer, and client so we should be able
 * to see that and that will help with reporting and everything." Mockup
 * KXUz6MXU4p1KQvZAcYr41C, all three questions Pass.
 *
 * A tag is decided by the records, never typed. forge-api works it out
 * (lib/entities.js PEOPLE_ROLE_WHERE) and sends role_donor, role_volunteer and
 * role_client as 'yes', 'past' or null; the same rules feed the role filter
 * (?role=) and the four counts, so tags, chips and counts always agree.
 *
 * Pure: no React, no import.meta.env (test/forge-people-tags.test.mjs).
 */

export type RoleKey = 'donor' | 'volunteer' | 'client';

export interface PersonTag { key: RoleKey; label: string; past: boolean }

export const ROLE_TAGS: Array<{ key: RoleKey; column: string; label: string }> = [
  { key: 'donor', column: 'role_donor', label: 'Donor' },
  { key: 'volunteer', column: 'role_volunteer', label: 'Volunteer' },
  { key: 'client', column: 'role_client', label: 'Client' },
];

/** The chips above People, in the mockup's order. '' is Everyone. */
export const ROLE_CHIPS: Array<{ value: '' | RoleKey | 'multi'; label: string }> = [
  { value: '', label: 'Everyone' },
  { value: 'donor', label: 'Donors' },
  { value: 'volunteer', label: 'Volunteers' },
  { value: 'client', label: 'Clients' },
  { value: 'multi', label: 'More than one role' },
];

export function personTags(row: Record<string, unknown> | null | undefined): PersonTag[] {
  if (!row) return [];
  return ROLE_TAGS.flatMap((t) => {
    const v = row[t.column];
    if (v !== 'yes' && v !== 'past') return [];
    return [{ key: t.key, label: v === 'past' ? `${t.label} (past)` : t.label, past: v === 'past' }];
  });
}

/** Tailwind classes per tag: blue donor, purple volunteer, orange client; past is grey. */
export function tagClass(t: PersonTag): string {
  if (t.past) return 'bg-slate-100 text-slate-500';
  return t.key === 'donor' ? 'bg-sky-50 text-sky-700'
    : t.key === 'volunteer' ? 'bg-violet-50 text-violet-700'
      : 'bg-orange-50 text-orange-700';
}

const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n % 1 ? 2 : 0 });

export interface AlsoLine {
  key: RoleKey;
  title: string;
  detail: string;
  /** What "Open" opens on top; null for the donor line (its tabs are on this record). */
  open: { entity: 'clients' | 'volunteers'; id: string } | null;
  action: string;
}

/** "Also on record as": one line per role, with what to open on top. */
export function alsoOnRecord(row: Record<string, unknown> | null | undefined): AlsoLine[] {
  if (!row) return [];
  const out: AlsoLine[] = [];
  const tags = personTags(row);
  const has = (k: RoleKey) => tags.find((t) => t.key === k);
  const c = has('client');
  if (c && row.client_id != null) {
    out.push({ key: 'client', title: c.past ? 'Client record (archived)' : 'Client record',
      detail: 'Assistance, services, outcomes', open: { entity: 'clients', id: String(row.client_id) }, action: 'Open client' });
  }
  const v = has('volunteer');
  if (v && row.volunteer_id != null) {
    const h = Number(row.volunteer_hours_year ?? 0);
    out.push({ key: 'volunteer', title: v.past ? 'Volunteer record (archived)' : 'Volunteer record',
      detail: `Hours: ${h.toLocaleString('en-US', { maximumFractionDigits: 2 })} this year`,
      open: { entity: 'volunteers', id: String(row.volunteer_id) }, action: 'Open volunteer' });
  }
  if (has('donor')) {
    const g = Number(row.gift_count ?? 0);
    const p = Number(row.pledge_count ?? 0);
    out.push({ key: 'donor', title: 'Donor',
      detail: `Gifts: ${g}, ${usd(Number(row.gift_total ?? 0))} lifetime · Pledges: ${p}`,
      open: null, action: 'Donations tab' });
  }
  return out;
}
