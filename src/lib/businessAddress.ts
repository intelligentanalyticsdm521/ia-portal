/**
 * businessAddress.ts — each business opens at its own address (Brandon 17 Nov 2026, "yes to both,
 * picker approved"; mockup knowledge-base walks/MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17.html).
 *
 * The top-bar "Business:" picker shows for anyone who belongs to two or more businesses and lists
 * only businesses the person belongs to. Choosing one opens it at ITS OWN address in the same tab,
 * so it wears its own brand: a business whose brand is Intelligent Analytics (core.tenants
 * signup_brand 'ia') at portal.intelligentanalyticsdm.com, an IDA business ('ida') at app.getida.ai.
 * The brand stays decided by the web address (config/brand.ts); this only picks the address.
 *
 * Only between the production addresses. On any other address (this computer, a review or test
 * address) the business opens right here, exactly as before.
 *
 * THE HANDOFF. The other address is another origin: its own storage, its own sign-in cache. The
 * picker opens `<address>/app/overview?open_business=<business id>`. On arrival main.tsx calls
 * consumeBusinessHandoff(), which writes the pick to the same per-tab key every picker uses
 * (lib/actAsSession.ts), takes the parameter off the address, and asks AppGate for ONE automatic
 * sign-in. Both addresses sign in through the same sign-in directory, which already knows the
 * person, so that sign-in passes straight through without a password. AppGate then honors the pick
 * only when it is one of the person's own businesses (session/verify tenants[]); anything else
 * lands on their home business. The address never carries an email or any other personal detail.
 *
 * Pure (no React, no MSAL, no import.meta.env of its own): test/business-picker-own.test.mjs.
 */
import {
  BRAND_HOSTS, IA_BRAND, IDA_BRAND, addressBrandKeyForHost, normalizeHost, type BrandKey,
} from '../config/brand';
import { setActAsTenantId } from './actAsSession';

/** The address parameter that carries the business picked on the other address. */
export const OPEN_BUSINESS_PARAM = 'open_business';
/** Per tab: 'pending' after a handoff arrived (AppGate signs in once), 'sent' once it has. */
export const OPEN_BUSINESS_SIGN_IN_KEY = 'iadm.portal.openBusinessSignIn.v1';
/** The long-term pin the API clients read (cleared so the first requests name the pick). */
const ACTIVE_TENANT_PIN = 'iadm.portal.activeTenantId';

/** Where each brand's businesses open on production. */
export const BUSINESS_ADDRESS: Readonly<Record<BrandKey, string>> = Object.freeze({
  ia: IA_BRAND.portalUrl,
  ida: IDA_BRAND.portalUrl,
});

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isBusinessId = (v: unknown): v is string => GUID_RE.test(String(v ?? '').trim());

/** A business's brand: 'ida' only when it says so, otherwise Intelligent Analytics (the default). */
export function businessBrandKey(signupBrand: unknown): BrandKey {
  return String(signupBrand ?? '').trim().toLowerCase() === 'ida' ? 'ida' : 'ia';
}

/** A listed production Portal address (never a *.localhost stand-in). */
export function isProductionPortalHost(host: unknown): boolean {
  const h = normalizeHost(host);
  return !!h && !h.endsWith('.localhost') && Object.prototype.hasOwnProperty.call(BRAND_HOSTS, h);
}

/**
 * The address (origin) a business opens at when it is NOT this one, else null (open it here).
 */
export function addressForBusiness(signupBrand: unknown, currentHost: unknown): string | null {
  if (!isProductionPortalHost(currentHost)) return null;
  const here = addressBrandKeyForHost(currentHost);
  const want = businessBrandKey(signupBrand);
  return here === want ? null : BUSINESS_ADDRESS[want];
}

/**
 * The business a fresh tab opens on THIS address when the tab has no pick of its own (8 Dec 2026, clicked: a new tab on
 * portal.intelligentanalyticsdm.com opened IDA, whose address is app.getida.ai, against the approved picker where each
 * business opens at its own address). Null = keep the home business: not a production address, the home business
 * already belongs here, or none of the person's businesses does. PURE.
 */
export function hostDefaultTenant(
  tenants: ReadonlyArray<{ tenantId: string; signupBrand?: string | null }>,
  homeTenantId: string | null | undefined,
  host: unknown,
): string | null {
  if (!isProductionPortalHost(host) || tenants.length < 2) return null;
  const want = addressBrandKeyForHost(host);
  const home = tenants.find((t) => String(t.tenantId).toLowerCase() === String(homeTenantId || '').toLowerCase());
  if (home && businessBrandKey(home.signupBrand) === want) return null;
  return tenants.find((t) => businessBrandKey(t.signupBrand) === want)?.tenantId ?? null;
}

/** "app.getida.ai" for the picker's line, or null when the business opens right here. */
export function addressLabel(origin: string | null): string | null {
  return origin ? normalizeHost(origin) : null;
}

/** `<origin><to>?open_business=<id>`; `to` must be a Portal path. */
export function businessHandoffUrl(origin: string, tenantId: string, to = '/app/overview'): string {
  const path = to.startsWith('/') && !to.startsWith('//') ? to : '/app/overview';
  const [p, q = ''] = path.split('?');
  const params = new URLSearchParams(q);
  params.set(OPEN_BUSINESS_PARAM, tenantId);
  return `${origin.replace(/\/+$/, '')}${p}?${params.toString()}`;
}

/** The business id a handoff address carries, or null (anything that is not a business id is ignored). */
export function readHandoff(search: string): string | null {
  const v = new URLSearchParams(search || '').get(OPEN_BUSINESS_PARAM);
  return isBusinessId(v) ? String(v).trim() : null;
}

type Loc = { search: string; pathname: string; hash: string };
type Hist = { replaceState: (data: unknown, unused: string, url?: string) => void };

/**
 * On arrival from the other address: remember the pick for this tab, take the parameter off the
 * address, and ask AppGate for one automatic sign-in. Returns the business id, or null. Never throws.
 */
export function consumeBusinessHandoff(
  loc: Loc | undefined = typeof window !== 'undefined' ? window.location : undefined,
  hist: Hist | undefined = typeof window !== 'undefined' ? window.history : undefined,
): string | null {
  if (!loc) return null;
  const id = readHandoff(loc.search);
  const params = new URLSearchParams(loc.search || '');
  if (!params.has(OPEN_BUSINESS_PARAM)) return null;
  params.delete(OPEN_BUSINESS_PARAM);
  const rest = params.toString();
  try { hist?.replaceState({}, '', `${loc.pathname}${rest ? `?${rest}` : ''}${loc.hash || ''}`); } catch { /* the address just keeps it */ }
  if (!id) return null;
  setActAsTenantId(id);
  try { localStorage.removeItem(ACTIVE_TENANT_PIN); } catch { /* the per-tab pick still applies */ }
  try { sessionStorage.setItem(OPEN_BUSINESS_SIGN_IN_KEY, 'pending'); } catch { /* the Sign in button still works */ }
  return id;
}

/** AppGate: true once per handoff, when the tab is not signed in on this address yet. */
export function takeHandoffSignIn(): boolean {
  try {
    if (sessionStorage.getItem(OPEN_BUSINESS_SIGN_IN_KEY) !== 'pending') return false;
    sessionStorage.setItem(OPEN_BUSINESS_SIGN_IN_KEY, 'sent');
    return true;
  } catch { return false; }
}

/** AppGate, after the sign-in check: the handoff is done. */
export function finishHandoff(): void {
  try { sessionStorage.removeItem(OPEN_BUSINESS_SIGN_IN_KEY); } catch { /* nothing to clear */ }
}

/**
 * Open a business: at its own address when that is another one, else here (the same per-tab key,
 * the long-term pin cleared, a hard navigation, as lib/businessGroup.ts switchToBusiness).
 */
export function openBusiness(
  { tenantId, signupBrand, to = '/app/overview' }: { tenantId: string; signupBrand?: unknown; to?: string },
  nav: { host: string; assign: (url: string) => void } = { host: window.location.hostname, assign: (u) => window.location.assign(u) },
): 'other_address' | 'here' {
  const other = addressForBusiness(signupBrand, nav.host);
  if (other) {
    nav.assign(businessHandoffUrl(other, tenantId, to));
    return 'other_address';
  }
  setActAsTenantId(tenantId);
  try { localStorage.removeItem(ACTIVE_TENANT_PIN); } catch { /* the per-tab pick still applies */ }
  nav.assign(to);
  return 'here';
}

/* ───────────── the picker for agency and platform staff in their own businesses ───────────── */

export interface VerifyTenant {
  tenantId: string;
  tenantName: string;
  tenantFullName: string | null;
  tenantKind?: string | null;
  signupBrand?: string | null;
}

export interface OwnBusinessRow {
  tenantId: string;
  name: string;
  /** "Agency" | "Platform" | "Business" */
  kindLabel: string;
  brand: BrandKey;
  /** "IA", "IDA": the square in front of the name. */
  initials: string;
  /** The square's color (the brand's own). */
  color: string;
  /** "portal.intelligentanalyticsdm.com" on a production address, else null. */
  address: string | null;
  /** True when choosing it leaves this address. */
  opensElsewhere: boolean;
  isActive: boolean;
}

/** The squares' colors: Intelligent Analytics' Core Blue and IDA's Ultraviolet (the mockup). */
export const BRAND_SQUARE: Readonly<Record<BrandKey, string>> = Object.freeze({ ia: '#0B2A3A', ida: '#8B3DFF' });

export function kindLabel(kind: unknown): string {
  const k = String(kind ?? '').trim().toLowerCase();
  if (k === 'agency') return 'Agency';
  if (k === 'platform_owner') return 'Platform';
  return 'Business';
}

/** "IDA" -> "IDA"; "Intelligent Analytics" -> "IA"; "acme" -> "AC". */
export function initialsOf(name: string): string {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) {
    const w = words[0];
    return (w.length <= 4 && w === w.toUpperCase() ? w : w.slice(0, 2)).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** The rows of the own-business picker, in the order session/verify sent them. */
export function ownBusinessRows(tenants: VerifyTenant[] | null | undefined, activeTenantId: string | null | undefined, host: string): OwnBusinessRow[] {
  const active = String(activeTenantId || '').toLowerCase();
  const prod = isProductionPortalHost(host);
  return (tenants || []).map((t) => {
    const brand = businessBrandKey(t.signupBrand);
    const elsewhere = addressForBusiness(brand, host);
    const name = (t.tenantName && String(t.tenantName).trim()) || (t.tenantFullName && String(t.tenantFullName).trim()) || 'Your business';
    return {
      tenantId: t.tenantId,
      name,
      kindLabel: kindLabel(t.tenantKind),
      brand,
      initials: initialsOf(name),
      color: BRAND_SQUARE[brand],
      address: prod ? normalizeHost(elsewhere || BUSINESS_ADDRESS[brand]) : null,
      opensElsewhere: !!elsewhere,
      isActive: String(t.tenantId).toLowerCase() === active,
    };
  });
}

/**
 * Who gets the own-business picker: agency or platform staff (a founder, or anyone on an agency's
 * team) working in their OWN business, with two or more of them. Never a super user (the founder
 * picker is theirs), never a consultant workspace tab or an emergency session (the business there
 * is a client's), and never when the business open is not one of their own.
 */
export function ownPickerApplies(a: {
  isSuperUser: boolean; isStaff: boolean; inClientBusiness: boolean;
  tenants: VerifyTenant[] | null | undefined; activeTenantId: string | null | undefined;
}): boolean {
  if (a.isSuperUser || !a.isStaff || a.inClientBusiness) return false;
  const list = a.tenants || [];
  if (list.length < 2) return false;
  const active = String(a.activeTenantId || '').toLowerCase();
  return !!active && list.some((t) => String(t.tenantId).toLowerCase() === active);
}
