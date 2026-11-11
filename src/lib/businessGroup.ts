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

export interface Tile { key: string; label: string; format: 'money' | 'count'; product: GroupProduct; value: number | null }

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
  group_size: number;
}

export interface BillRow {
  product: GroupProduct;
  product_label: string;
  tenant_id: string;
  business_name: string;
  order: number;
  tier: string | null;
  plan_label: string;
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

/** A tile's number: "$84,210" for money (whole dollars, as the mockup), "41" for a count. */
export function tileValue(t: Tile): string {
  if (t.value === null || t.value === undefined) return 'Not available';
  if (t.format === 'money') return `$${Math.round(t.value).toLocaleString('en-US')}`;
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
