/**
 * arion/addWebsite/addWebsiteApi.ts - Add a website's calls (arion-api routes/arion/addWebsite.js, mounted at
 * /arion/sites/add-website). Signed in: the person's sign-in and the business go with each call, as the AI
 * website build's tenant door does (arion/build/buildApi.ts tenantTransport); errors come back in the
 * server's plain words (BuildApiError).
 */
import { send } from '../build/buildApi';
import { forgetSitesCache, writesSiteList } from '../sitesCache';
import type { DomainRow } from '../build/buildApi';

export interface Offer {
  canAdd: boolean;
  code: 'INCLUDED' | 'ALREADY_PAID' | 'CHARGE' | 'FREE_PLAN' | 'PLAN_UNREAD' | 'PRICE_UNREAD' | 'UNITS_UNREAD' | 'NO_ARION';
  words: string | null;
  tier: string | null;
  tierName: string | null;
  siteCount: number;
  limit: number | null;
  charge: boolean;
  monthlyCents: number;
  included: boolean;
  includedOf: { n: number; of: number } | null;
  line: string;
  exempt: boolean;
}

export interface PlanAnswer {
  offer: Offer;
  free: { title: string; body: string; standardLine: string | null } | null;
  sites: { siteId: string; domain: string }[];
  first: {
    business: { name: string; industry: string; address: string; serviceArea: string; services: string[]; audience: string };
    brand: { hasBrand: boolean; logoUrl: string | null; colors: { primary: string } | null };
  };
  registrantProblems: string[];
}

export interface OwnedDomain {
  mode: 'own';
  domain: string;
  inOurAccount: boolean;
  pointsToUs: boolean;
  plan: 'set_up_now' | 'nameservers';
  nameservers: string[];
  steps: string[];
  words: string;
  stubbed: boolean;
}

export interface CheckoutLine { label: string; amount: string; cents: number; monthly?: boolean }

export interface Checkout {
  offer: Offer;
  lines: CheckoutLine[];
  today: { cents: number; amount: string; words: string };
  note: string;
  expected: { proration_date: number; due_now_cents: number; monthly_after_cents: number } | null;
  dryRun: boolean;
  domain: { inOurAccount: boolean; plan: string; steps: string[]; words: string } | null;
}

export interface Added {
  siteId: string;
  siteName: string;
  domain: string;
  domainState: 'set_up' | 'waiting_nameservers' | 'none';
  domainNote: string;
  steps: string[];
  charged: boolean;
  dryRun: boolean;
  monthlyCents: number;
  line: string;
}

export interface FollowupCard {
  siteId: string;
  name: string;
  kind: 'tag' | 'sister';
  fromTenantId: string | null;
  sentence: string;
  actions: { id: 'tag_and_list' | 'auto_tag' | 'copy' | 'empty' | 'not_now'; label: string }[];
  state: string;
}

export type AddTransport = <T>(path: string, init?: { method?: string; body?: unknown; timeoutMs?: number }) => Promise<T>;

const ARION_BASE = () => String(import.meta.env?.VITE_ARION_API_BASE_URL || '').replace(/\/+$/, '');

export function addWebsiteTransport(o: { getToken: () => Promise<string>; tenantId: string; extraHeaders?: () => Record<string, string> }, fetchImpl: typeof fetch = (...a) => fetch(...a), base = ARION_BASE()): AddTransport {
  return async <T,>(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}) => {
    const token = await o.getToken();
    const done = send<T>(`${base}/arion/sites/add-website${path}`, init, { Authorization: `Bearer ${token}`, 'x-tenant-key': o.tenantId, ...(o.extraHeaders ? o.extraHeaders() : {}) }, fetchImpl);
    // Adding a website (and its domain check) changes the site list: the next ARION page asks again.
    if (writesSiteList(init.method, '/arion/sites/add-website')) void done.then(forgetSitesCache, forgetSitesCache);
    return done;
  };
}

export function addWebsiteApi(t: AddTransport) {
  return {
    plan: () => t<PlanAnswer>(''),
    newDomains: (query: string) => t<{ mode: 'new'; results: DomainRow[] }>('/domain', { method: 'POST', body: { mode: 'new', query } }),
    ownDomain: (domain: string) => t<OwnedDomain>('/domain', { method: 'POST', body: { mode: 'own', domain } }),
    quote: (body: unknown) => t<Checkout>('/quote', { method: 'POST', body, timeoutMs: 45_000 }),
    add: (body: unknown) => t<Added>('', { method: 'POST', body, timeoutMs: 120_000 }),
    checkDomain: (siteId: string) => t<{ domainState: string; domain: string; steps?: string[]; words: string }>(`/${encodeURIComponent(siteId)}/check-domain`, { method: 'POST', body: {} }),
    followups: () => t<{ cards: FollowupCard[] }>('/followups'),
    answer: (siteId: string, answer: string, listId?: number) => t<{ state: string }>(`/followups/${encodeURIComponent(siteId)}`, { method: 'POST', body: { answer, ...(listId ? { listId } : {}) } }),
  };
}

export type AddWebsiteApi = ReturnType<typeof addWebsiteApi>;
