// lib/agencyApi.ts - the platform-api calls of the agency screens
// (MOCKUP_AGENCY_PLATFORM_2026-11-10, 16 Nov 2026):
//   /me/agency-brand   an agency's brand and portal address (screen 5)
//   /me/brand          the brand a signed-in business sees (question 10)
// and the one oliver-api call made before the person has a business:
//   /agency-signup     Create your agency (screen 2)
// The oliver-api calls made inside a business go through useOliverApi.
import { emergencyActAsHeaders } from './emergencyActAs';
import { OLIVER_API_BASE } from './oliverApi';

export class AgencyApiError extends Error {
  status: number;
  problems: string[];
  constructor(message: string, status: number, problems: string[] = []) {
    super(message);
    this.name = 'AgencyApiError';
    this.status = status;
    this.problems = problems;
  }
}

function sentenceOf(body: unknown, status: number): { message: string; problems: string[] } {
  const b = (body || {}) as { problems?: unknown; message?: unknown; error?: unknown };
  const problems = Array.isArray(b.problems) ? b.problems.map(String) : [];
  const message = problems[0] || (typeof b.message === 'string' && b.message) || (status === 404 ? 'This is not switched on yet.' : "That didn't work. Try again.");
  return { message, problems };
}

async function call<T>(url: string, init: { method?: string; body?: unknown; token: string; tenantId?: string | null }): Promise<T> {
  const res = await fetch(url, {
    method: init.method || 'GET',
    headers: {
      Authorization: `Bearer ${init.token}`,
      'Content-Type': 'application/json',
      ...(init.tenantId ? { 'x-tenant-key': init.tenantId } : {}),
      ...emergencyActAsHeaders(),
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  if (!res.ok) {
    const s = sentenceOf(body, res.status);
    throw new AgencyApiError(s.message, res.status, s.problems);
  }
  return body as T;
}

const platformBase = () => String(import.meta.env.VITE_PLATFORM_API_BASE_URL || '').replace(/\/$/, '');

export interface PresentedBrand {
  source: 'platform' | 'agency';
  agencyTenantId: string | null;
  name: string;
  shortName: string;
  logoHorizontal: string;
  logoHorizontalOnDark: string;
  logoIcon: string;
  colors: { primary: string | null; accent: string | null };
  supportEmail: string | null;
  supportPhone: string | null;
  senderName: string;
  senderAddress: string;
  portalUrl: string;
  poweredBy: string | null;
}

export interface AgencyBrandSettings {
  display_name: string | null; logo_url: string | null; logo_on_dark_url: string | null; icon_url: string | null;
  primary_color: string | null; accent_color: string | null; support_email: string | null; support_phone: string | null;
  sender_name: string | null; sender_address: string | null;
}

export interface AgencyDomain {
  host: string; purpose: string; status: 'pending' | 'verified' | 'disabled'; verified_at: string | null;
  record: { type: 'TXT'; name: string; value: string } | null;
}

export interface AgencyBrandView {
  agency: { id: string; name: string };
  settings: AgencyBrandSettings;
  sender_domain_verified: boolean;
  domains: AgencyDomain[];
  preview: PresentedBrand;
}

type Auth = { token: string; tenantId: string };

export const getAgencyBrand = (a: Auth) => call<AgencyBrandView>(`${platformBase()}/me/agency-brand`, a);
export const saveAgencyBrand = (a: Auth, patch: Partial<AgencyBrandSettings>) =>
  call<AgencyBrandView>(`${platformBase()}/me/agency-brand`, { ...a, method: 'PUT', body: patch });
export const addAgencyDomain = (a: Auth, host: string) =>
  call<{ host: string; status: string; record: AgencyDomain['record'] }>(`${platformBase()}/me/agency-brand/domains`, { ...a, method: 'POST', body: { host } });
export const verifyAgencyDomain = (a: Auth, host: string) =>
  call<{ host: string; status: string }>(`${platformBase()}/me/agency-brand/domains/${encodeURIComponent(host)}/verify`, { ...a, method: 'POST' });
export const disableAgencyDomain = (a: Auth, host: string) =>
  call<{ host: string; status: string }>(`${platformBase()}/me/agency-brand/domains/${encodeURIComponent(host)}`, { ...a, method: 'DELETE' });
export const getBusinessBrand = (a: Auth) => call<{ data: PresentedBrand }>(`${platformBase()}/me/brand`, a);

export interface AgencySignupStatus {
  open: boolean; owner_email: string | null; terms_version: string | null; terms_url: string | null;
  terms_ready: boolean; approval_required: boolean;
}
/** Before the person has a business: token only, no business header. */
export const getAgencySignup = (token: string) => call<AgencySignupStatus>(`${OLIVER_API_BASE}/agency-signup`, { token });
export const createAgency = (token: string, body: { business_name: string; accepted_terms: boolean; terms_version: string }) =>
  call<{ tenant_id: string; slug: string; created: boolean; status: string | null }>(`${OLIVER_API_BASE}/agency-signup`, { token, method: 'POST', body });
