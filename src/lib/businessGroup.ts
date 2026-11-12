/**
 * businessGroup.ts — the Portal side of business groups, phase 1 (Brandon 11 Nov 2026; mockup
 * walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html APPROVED 11 Nov 2026).
 *
 * A business group is two or more businesses (separate companies) with the same owner, under one
 * sign-in. The API is oliver-api /business-group (routes/businessGroup.js); every rule (who may
 * see or change what, the 50% off the lower plan) is decided there, never here.
 *
 * SWITCHING BUSINESS uses the ONE mechanism the founder and dev pickers use: the per-tab key in
 * lib/actAsSession.ts, which AppGate resolves the active business from, then a hard navigation so
 * no page shows data fetched under the previous business.
 */
import { setActAsTenantId } from './actAsSession';
import { brandColor } from '../config/brand';

export type GroupProduct = 'arion' | 'spark' | 'oliver' | 'stella';

export interface PlanChip { product: GroupProduct; tier: string | null; label: string }

export interface PickerBusiness {
  tenant_id: string;
  name: string;
  in_group: boolean;
  may_manage: boolean;
  plans: PlanChip[];
}

export interface PickerAnswer {
  staff: boolean;
  active_tenant_id?: string;
  first_name?: string | null;
  businesses: PickerBusiness[];
  group: null | { group_id: string; size: number; businesses: string[]; may_view: boolean; may_manage: boolean };
  may_add?: boolean;
  linkable?: Array<{ tenant_id: string; name: string }>;
}

/** A tile's number. 'ratio' (phase 2) reads "5 of 7": `value` of `of`. */
export interface Tile { key: string; label: string; format: 'money' | 'count' | 'ratio'; product: GroupProduct; value: number | null; of?: number }

/** Phase 2: IDA's suggestion on All businesses (rule based, IDA Basic, no AI). */
export interface GroupSuggestion {
  business: { tenant_id: string; name: string };
  sister: { tenant_id: string; name: string };
  new_count: number;
  already: number;
  tag: { id: number; name: string } | null;
  list_count: number;
}

export interface HomeAnswer {
  first_name: string | null;
  businesses: Array<{ tenant_id: string; name: string; plans: PlanChip[]; tiles: Tile[] }>;
  usage: null | {
    pooled: boolean;
    pool_members: number;
    has_allowance: boolean;
    used_percent: number | null;
    businesses: Array<{ tenant_id: string; name: string; used_percent: number | null }>;
    other_percent: number | null;
  };
  suggestion?: GroupSuggestion | null;
  group_size: number;
}

/** Phase 2: the combined OLIVER and STELLA views (read only), money in cents. */
export interface MoneyAnswer {
  oliver: {
    any: boolean;
    incomplete?: boolean;
    rows: Array<{ tenant_id: string; name: string; has: boolean; revenue_cents?: number | null; open_cents?: number | null }>;
    total: { revenue_cents: number; open_cents: number };
  };
  stella: {
    any: boolean;
    incomplete?: boolean;
    basis: 'cash';
    from: string;
    to: string;
    rows: Array<{ tenant_id: string; name: string; has: boolean; income_cents?: number | null; expenses_cents?: number | null; net_cents?: number | null }>;
    total: { income_cents: number; expenses_cents: number; net_cents: number };
  };
  all_shown: boolean;
}

/** Phase 2: "Also a <business> customer" on a SPARK contact. */
export interface OverlapAnswer { also: Array<{ tenant_id: string; name: string; since_year: number | null }> }

export interface CopyRecord {
  copy_id: string;
  direction: 'in' | 'out';
  other_name: string;
  rule_words: string;
  by: string | null;
  at: string;
  count: number;
  list_id: number | null;
}

export interface SparkSourcesAnswer {
  here: { tenant_id: string; name: string };
  sources: Array<{ tenant_id: string; name: string; tags: Array<{ id: number; name: string; contact_count: number }> }>;
  copies: CopyRecord[];
  note: string;
  max: number;
}

export interface ListPreview {
  from: { tenant_id: string; name: string };
  to: { tenant_id: string; name: string };
  tag: { id: number; name: string } | null;
  count: number;
  /** People left out because they unsubscribed from marketing in the business they come from. */
  skipped: number;
  /** "3 people who unsubscribed are not copied." or "" */
  skipped_words: string;
  rule_words: string;
  note: string;
  max: number;
}

export interface CopyResult {
  copied: number;
  list_id: number | null;
  copy_id: string;
  skipped: number;
  skipped_words: string;
  from: { tenant_id: string; name: string };
  to: { tenant_id: string; name: string };
  tag: { id: number; name: string } | null;
}

export interface BillRow {
  product: GroupProduct;
  product_label: string;
  tenant_id: string;
  business_name: string;
  order: number;
  tier: string | null;
  plan_label: string;
  volume?: string | null;
  list_cents: number | null;
  discounted: boolean;
  pay_cents: number | null;
  saved_cents: number;
}

export interface BillAnswer {
  businesses: Array<{ tenant_id: string; name: string }>;
  plan_choices: Record<GroupProduct, Array<[string, string]>>;
  rows: BillRow[];
  total_cents: number;
  saved_cents: number;
  complete: boolean;
  preview: boolean;
  overrides: Array<{ tenant_id: string; product: GroupProduct; tier: string }>;
  current_total_cents: number;
  mode: 'apply' | 'dry_run';
}

export interface AddPreview {
  name: string;
  plans: Partial<Record<GroupProduct, string>>;
  words: { tone: 'good' | 'plain' | 'none'; text: string };
  rows: BillRow[];
  new_total_cents: number;
  mode: 'apply' | 'dry_run';
}

export interface AddResult {
  tenant_id: string;
  name: string;
  group_id: string;
  products: Array<{ product: GroupProduct; tier: string; enabled: boolean; error?: boolean }>;
  next: 'open' | 'checkout';
}

/** The products a business group's bill and chips cover, in the mockup's order. */
export const GROUP_PRODUCTS: GroupProduct[] = ['arion', 'spark', 'oliver', 'stella'];
export const PRODUCT_NAME: Record<GroupProduct, string> = { arion: 'ARION', spark: 'SPARK', oliver: 'OLIVER', stella: 'STELLA' };

/** The plans each product sells (the same list as oliver-api lib/groupBill.js PLAN_CHOICES). */
export const PLAN_CHOICES: Record<GroupProduct, Array<[string, string]>> = {
  arion: [['lite', 'Lite'], ['standard', 'Standard'], ['pro', 'Pro'], ['business', 'Business']],
  spark: [['standard', 'Standard'], ['pro', 'Pro'], ['business', 'Business']],
  oliver: [['lite', 'Payments'], ['standard', 'Standard'], ['pro', 'Pro'], ['business', 'Business']],
  stella: [['standard', 'Standard'], ['pro', 'Pro'], ['business', 'Business']],
};

/**
 * Chip ink per product: the product color (config/productTheme.ts PRODUCT_COLORS), darkened where
 * the color itself is too light to read as text on white (OLIVER's yellow).
 */
export const CHIP_INK: Record<GroupProduct, string> = {
  arion: '#1C7DB5',
  spark: '#C43D1F',
  oliver: '#8A6500',
  stella: '#A82C6C',
};

/** The meter's color per business, in the group's order (the mockup: orange, then ultraviolet).
 *  The first is the platform's action color, through brandColor() so IDA's address shows IDA's. */
export const BUSINESS_COLORS = [brandColor('#EF6C33'), '#8B3DFF', '#1E8E5A', '#2D9CDB', '#C2367F', '#97A700', '#64748B', '#B45309', '#475569', '#0E7490'];
/** The primary button color (the mockup's orange): the platform's action color, brand by host. */
export const ACTION_COLOR = brandColor('#EF6C33');

export const GROUP_HOME_ROUTE = '/app/businesses';
/** Fired after a business is linked or added, so the top-bar picker reads the group again. */
export const GROUP_CHANGED_EVENT = 'iadm:business-group-changed';
export function announceGroupChanged(): void {
  try { window.dispatchEvent(new Event(GROUP_CHANGED_EVENT)); } catch { /* no window */ }
}
export const ADD_BUSINESS_ROUTE = '/app/businesses/add';

/** On an "All businesses" page (the picker then reads All businesses). */
export function onGroupRoute(pathname: string): boolean {
  return pathname === GROUP_HOME_ROUTE || pathname.startsWith(`${GROUP_HOME_ROUTE}/`);
}

/** 4999 -> "$49.99". */
export function money(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return '';
  const abs = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}$${Math.floor(abs / 100).toLocaleString('en-US')}.${String(abs % 100).padStart(2, '0')}`;
}

/** A tile's number: "$84,210" for money (whole dollars, as the mockup), "41" for a count, "5 of 7". */
export function tileValue(t: Tile): string {
  if (t.value === null || t.value === undefined) return 'Not available';
  if (t.format === 'money') return `$${Math.round(t.value).toLocaleString('en-US')}`;
  if (t.format === 'ratio') return `${Math.round(t.value).toLocaleString('en-US')} of ${Math.round(t.of ?? 0).toLocaleString('en-US')}`;
  return Math.round(t.value).toLocaleString('en-US');
}

/** "Good morning" by the person's own clock. */
export function greetingFor(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** "47% of this month used: Briarwood Dental 38%, Briarwood Sleep 9%." */
export function usageSentence(u: NonNullable<HomeAnswer['usage']>): string {
  if (!u.has_allowance || u.used_percent === null) {
    return 'No AI usage allowance this month yet. It comes with Pro and Business plans.';
  }
  const pct = (n: number | null) => `${n === null ? 0 : Math.round(n)}%`;
  const parts = u.businesses.map((b) => `${b.name} ${pct(b.used_percent)}`);
  if (u.other_percent) parts.push(`other businesses in your group ${pct(u.other_percent)}`);
  return `${u.used_percent}% of this month used: ${parts.join(', ')}.`;
}

/**
 * Switch the tab to another business: the same key the founder picker writes, the long-term pin
 * cleared so the first requests of the reload already name the new business, then a hard
 * navigation (every page holds data fetched under the previous business).
 */
export function switchToBusiness(tenantId: string, to = '/app/overview'): void {
  setActAsTenantId(tenantId);
  try { localStorage.removeItem('iadm.portal.activeTenantId'); } catch { /* the per-tab pick still applies */ }
  window.location.assign(to);
}

/** The refusal sentence an API error carries, or a plain fallback. */
export function errorWords(e: unknown, fallback = "That didn't work just now. Please try again in a minute."): string {
  const err = e as { body?: { message?: string }; message?: string } | null;
  if (err?.body?.message) return err.body.message;
  const m = String(err?.message || '');
  const j = m.indexOf('{');
  if (j >= 0) {
    try { const b = JSON.parse(m.slice(j)); if (b?.message) return String(b.message); } catch { /* not JSON */ }
  }
  return fallback;
}

/* ───────────────────────── phase 2 (mockup tab 3, SPARK: overlap and lists) ───────────────────────── */

/** SPARK > Lists; with a sister and a tag it opens "New list from another business" ready to look at. */
export const SPARK_LISTS_ROUTE = '/app/services/spark_lists';
export function crossBusinessListRoute(fromTenantId: string, tagId?: number | null): string {
  const q = new URLSearchParams({ from_business: fromTenantId });
  if (tagId) q.set('tag', String(tagId));
  return `${SPARK_LISTS_ROUTE}?${q.toString()}`;
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/**
 * IDA's suggestion, the mockup's sentence with this platform's words:
 * "Maple Ridge Sleep added 7 new contacts this month; 5 were already Maple Ridge Dental customers.
 *  Want a list of Maple Ridge Dental customers tagged Sleep consult who are not Maple Ridge Sleep
 *  contacts yet?"
 */
export function suggestionSentence(s: GroupSuggestion): { lead: string; ask: string } {
  const lead = `${s.business.name} added ${plural(s.new_count, 'new contact', 'new contacts')} this month; `
    + `${s.already.toLocaleString('en-US')} ${s.already === 1 ? 'was' : 'were'} already ${s.sister.name} customers.`;
  const who = s.tag ? `${s.sister.name} customers tagged ${s.tag.name}` : `${s.sister.name} customers`;
  const ask = `Want a list of ${who} who are not ${s.business.name} contacts yet? It has ${plural(s.list_count, 'person', 'people')}.`;
  return { lead, ask };
}

/** "Not now" on IDA's card: remembered on this device for this pair, this month (a convenience only). */
export function suggestionDismissKey(s: GroupSuggestion, now: Date = new Date()): string {
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return `iadm.groupSuggestion.notNow.${s.business.tenant_id}.${s.sister.tenant_id}.${month}`;
}

/** "Also a Maple Ridge Dental customer". */
export function alsoCustomerWords(name: string): string {
  return `Also a ${name} customer`;
}

/** The "Seen from" card: only the fact, and that the rest stays there. */
export function seenFromWords(a: { name: string; since_year: number | null }): string {
  const since = a.since_year ? `A ${a.name} customer since ${a.since_year}.` : `A ${a.name} customer.`;
  return `${since} Only the fact of being a customer shows here; ${a.name} notes, money and consent stay in ${a.name}.`;
}

/** Email and texts in plain words, for the "In <business>" card. A copied person starts with
 *  marketing emails off (marketing_optin false) until they say yes here (Brandon, 11 Nov 2026). */
export function emailWords(c: { email?: string | null; email_unsubscribed?: boolean | null; marketing_optin?: boolean | null }): string {
  if (!c.email) return 'no email address';
  if (c.email_unsubscribed) return 'unsubscribed';
  if (c.marketing_optin === false) return 'marketing emails off';
  return 'subscribed';
}
export function textWords(c: { phone?: string | null; mobile_phone?: string | null; sms_unsubscribed?: boolean | null; sms_opt_out?: boolean | null; sms_consent?: boolean | null }): string {
  if (!c.phone && !c.mobile_phone) return 'no phone number';
  if (c.sms_opt_out || c.sms_unsubscribed) return 'asked us to stop';
  if (c.sms_consent === true) return 'said yes';
  return 'not asked yet';
}

/** "Copy 7 contacts to Maple Ridge Sleep". */
export function copyButtonWords(n: number, toName: string): string {
  return `Copy ${plural(n, 'contact', 'contacts')} to ${toName}`;
}

/** One line of the copy log, from the business it is read in. */
export function copyLogWords(c: CopyRecord): string {
  const when = new Date(c.at);
  const day = Number.isNaN(when.getTime()) ? '' : when.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const who = c.by ? ` by ${c.by}` : '';
  const where = c.direction === 'in' ? `copied from ${c.other_name}` : `copied to ${c.other_name}`;
  return `${plural(c.count, 'contact', 'contacts')} ${where}${who}${day ? ` on ${day}` : ''}`;
}

/** Combined view money: "$62,400.00". */
export function moneyCell(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return 'Not available';
  return money(cents);
}

/**
 * Business picker (12 Nov 2026): switching business reloads the page; the picker shows the last
 * answer at once when the new business is in it, instead of the greeting until the API answers.
 * The last answer re-pointed at `tenantId`, or null when that business is not in it. PURE. */
export function seedPickerAnswer(last: PickerAnswer | null, tenantId: string | null | undefined): PickerAnswer | null {
  const id = String(tenantId || '').toUpperCase();
  if (!last || last.staff || !id) return null;
  if (!(last.businesses || []).some((b) => String(b.tenant_id || '').toUpperCase() === id)) return null;
  return { ...last, active_tenant_id: id };
}
