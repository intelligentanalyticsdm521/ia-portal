/**
 * arion/build/buildApi.ts — the AI website build's calls (Brandon's approved
 * mockup "AI website in minutes", 6 Nov 2026). ONE set of calls for both
 * paths; only the door differs:
 *
 *   session   a business that just bought ARION (not signed in yet):
 *             arion-api /onboarding/build/*?session_id=<the signup session>
 *   tenant    signed in (the owner, or IA's consultant for a client):
 *             arion-api /arion/website-build/* with the sign-in and the business
 *
 * arion-api routes/websiteBuild.js answers both.
 */
import type { LogoAnswers } from './logoRules';
import type { TemplateContent } from './templateScreens';

export interface BuildBusiness {
  name: string;
  kind: string;
  industry: string;
  description: string;
  tagline: string;
  targetAudience: string;
  brandVoice: string;
  services: string[];
  serviceArea: { kind?: string; cities?: string[]; states?: string[]; note?: string; miles?: number; center_postal_code?: string } | null;
  differentiators: string;
  licenses: string;
  reviewsUrl: string;
  social: { network: string; href: string }[];
  team: { name: string; role: string }[];
  phone: string;
  email: string;
  /** Step A's "Show my phone / email on my website" ticks; new builds start unticked; missing (an old draft) = shown. */
  showPhone?: boolean;
  showEmail?: boolean;
  websiteUrl: string;
  address: { line1: string; city: string; state: string; postal: string };
  hours: Record<string, { open: string | null; close: string | null; closed: boolean }> | null;
  prefilledFields?: string[];
  /** The domain's contact (the business's admin user): only asked for when a domain is bought. */
  contactFirstName?: string;
  contactLastName?: string;
  /** Step A's "Year you started" ('2016', or '' when not given): the Business Profile's foundedYear (template library screens). */
  foundedYear?: string;
}

/** Who a bought domain is registered to: the business, with its admin user as the contact (Brandon, 6 Nov 2026). */
export interface Registrant {
  businessName: string; firstName: string; lastName: string; email: string; phone: string;
  address1: string; city: string; state: string; zip: string; country: string;
}

export interface BuildColors { primary: string; secondary: string | null; accent: string | null }

export interface BuildBrand {
  colors: BuildColors;
  fonts: { heading: string; body: string };
  logoUrl: string | null;
  hasBrand: boolean;
  suggested: { colors: BuildColors & { text?: string; background?: string }; fonts: { heading: string; body: string }; because: string };
  fontChoices?: { value: string; label: string }[];
  /**
   * Step B's pictures: the owner's own, or marked stand-ins. By place: about (today's one photo address), and on a
   * template build hero and service:<title in lower case> too (templateScreens.ts photoSlots).
   */
  pictures?: Record<string, { src: string; alt: string; assetId?: string } | null | undefined>;
  pictureChoice?: 'upload' | 'standins';
  /**
   * The Brand step (MOCKUP_BRAND_STEP_2026-12-08, approved 8 Dec 2026): where the owner started (I have a brand /
   * decide for me / Skip for now), IDA's pick (a curated set, brandChoices.ts BRAND_PRESETS), the brand voice, the icon
   * style, the word logo in capitals, and "Not picked yet" (Skip, or IDA's first option never picked).
   */
  start?: 'have' | 'decide' | 'skip';
  presetId?: string | null;
  voice?: 'friendly' | 'expert' | 'bold';
  iconStyle?: 'none' | 'line' | 'filled' | 'hand';
  wordLogoUpper?: boolean;
  notPickedYet?: boolean;
}

/** The Brand kit card's offer (arion-api GET {build}/brand-kit); brandChoices.ts readOffer reads it. */
export interface BrandKitOfferView { state: 'included' | 'purchased' | 'for_sale' | 'coming_soon'; priceCents: number | null; kit: unknown }

/** The page to come back to from the Brand kit checkout, without an earlier brand_kit=paid | cancelled. Pure. */
export function returnUrlWithoutKit(href: string): string {
  try {
    const u = new URL(href);
    u.searchParams.delete('brand_kit');
    return u.toString();
  } catch {
    return href;
  }
}

export interface LookOption {
  id: 'classic' | 'bold' | 'modern' | 'minimal';
  name: string;
  blurb: string;
  theme: { skin: string; scheme: 'light' | 'dark'; preset: 'simple' | 'classic' | 'bold'; useBrandColors?: boolean };
  colors: BuildColors;
  accents: string[];
}

/**
 * A page step D can build. `locked` (with `upgrade`) is a page the site's plan
 * does not have: the Shop below ARION Pro (catalog arion_website_shop, min_tier
 * pro). The prefill says it; the Portal never decides a plan on its own.
 */
export interface PageChoice {
  id: string; title: string; ticked: boolean; required?: boolean; perService?: boolean;
  locked?: boolean;
  upgrade?: { plan: string; text: string } | null;
}

/* -- The interview (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06, approved
   6 Nov 2026): after step A, ARGUS asks only what changes the website and is
   not already answered, one question at a time, at most 6 owner answers.
   POST {build base}/interview. -- */

export interface InterviewMessage { from: 'argus' | 'owner'; text: string }

export type InterviewTopic = 'service' | 'shop' | 'audience' | 'difference' | 'pictures' | 'other';

export interface InterviewQuestion {
  kind: 'question';
  text: string;
  /** 0 to 4 quick picks. */
  choices: string[];
  topic: InterviewTopic;
  service?: string;
  /** Only when the site's plan is below Pro and the question is about a shop. */
  upsell?: { feature: 'shop'; plan: 'pro'; text: string };
}

export interface InterviewSummary {
  /** Plain facts, the owner's own words where possible. */
  lines: string[];
  services: { name: string; details: string }[];
  shop: { wanted: boolean; allowed: boolean } | null;
  notes: string;
  /** 'anywhere' when the owner said they serve customers anywhere / online (the server keeps it only then; 8 Dec 2026). */
  area?: 'anywhere';
}

export interface InterviewDone {
  kind: 'done';
  reason: 'enough' | 'max_questions' | 'cost_cap' | 'owner_skipped';
  summary: InterviewSummary;
}

export type InterviewTurn = InterviewQuestion | InterviewDone;

export interface InterviewBody {
  business: BuildBusiness;
  pages: string[];
  messages: InterviewMessage[];
  skip?: true;
}

/** asked = the owner's answers so far; max = 6. */
export interface InterviewAnswer { turn: InterviewTurn; asked: number; max: number }

/** One product for the Shop page (created in OLIVER's shop catalog by the build). */
export interface ShopProduct { name: string; priceCents: number; description?: string; imageUrl?: string; assetId?: string }

export interface BuildStep { id: string; label: string; state: 'waiting' | 'working' | 'done' | 'failed'; note?: string; total?: number; done?: number }

export interface BuildView {
  buildId: string;
  siteId: string;
  status: 'queued' | 'running' | 'ready' | 'failed';
  path: 'self_serve' | 'consulting';
  siteType: 'static' | 'wordpress';
  look: string;
  steps: BuildStep[];
  result: { pages: { id: string; title: string; slug: string }[]; standIns: { page: string; what: string }[]; warnings: { step: string; note: string }[]; address?: { url: string | null; address: string } | null; content?: TemplateContent } | null;
  error: string | null;
  previewUrl: string | null;
  previewPublishedAt: string | null;
  sentToClientAt: string | null;
  tourSeenAt: string | null;
}

export interface Prefill {
  /** connectedDomain: the domain the website is live at now (a build keeps it: nothing is bought or set up again). */
  site: { siteId: string; tier: string; siteType: 'static' | 'wordpress'; domain: string; connectedDomain?: string | null };
  business: BuildBusiness;
  brand: BuildBrand;
  readProblems: string[];
  looks: LookOption[];
  suggestedLook: LookOption['id'];
  pages: PageChoice[];
  address: { label: string; freeDomain: string; domainRule: string };
  latestBuild: BuildView | null;
  path: 'self_serve' | 'consulting';
  /** Step B's logo: may this business make one here (Creative Studio; null allowed = undecided = locked). */
  logo?: LogoAnswers;
  /**
   * The template library's screens (Year you started, Upload your photos, Try another style, what was left out):
   * on only when arion-api's ARION_TEMPLATE_CONTENT is on for this website (default off). Absent = off.
   */
  templatePath?: { on: boolean; pictureCap: number };
}

/** Setup's logo, kept: its lasting address (the Brand kit's logo) and a picture to show now. */
export interface KeptLogo { logoUrl: string; assetId: string | null; previewUrl: string; made: boolean }

export interface DomainRow { domain: string; available: boolean; canBuy: boolean; included: boolean; price: string; clientYearlyCents: number | null }

export interface StartInputs {
  business: BuildBusiness;
  brand: BuildBrand;
  look: LookOption['id'];
  accents: string[];
  pages: string[];
  siteType: 'static' | 'wordpress';
  address: { kind: 'free' | 'buy' | 'byod'; label: string; domain: string };
  /** What the owner told ARGUS: the summary is the facts every page is written from. */
  interview?: { summary: InterviewSummary; messages: InterviewMessage[] };
  /** The Shop page's products (Pro and up). */
  shop?: { products: ShopProduct[] };
  /**
   * 'update' = "Update my whole site with AI" from Website > Overview (signed
   * in, a website already built): the new version replaces the pages, the one
   * there now is kept as a version, and the website stays at its address.
   */
  mode?: 'new' | 'update';
  /** Right after buying ARION: the unchecked "Opt out of IDA Learning" box on step A (arion-api lib/modelLearning.js; one switch since 16 Nov 2026). */
  modelLearningOptOut?: boolean;
}

export class BuildApiError extends Error {
  status: number;
  code: string | null;
  constructor(message: string, status: number, code: string | null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** One call: a path under the door, a method and a body. */
export type BuildTransport = <T>(path: string, init?: { method?: string; body?: unknown; timeoutMs?: number }) => Promise<T>;

const ARION_BASE = () => String(import.meta.env?.VITE_ARION_API_BASE_URL || '').replace(/\/+$/, '');

/** One JSON call with the builder's plain-words errors (also used by Add a website, arion/addWebsite/addWebsiteApi.ts). */
export async function send<T>(url: string, init: { method?: string; body?: unknown; timeoutMs?: number }, headers: Record<string, string>, fetchImpl: typeof fetch): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 30_000);
  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: init.method || 'GET',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new BuildApiError((e as Error)?.name === 'AbortError' ? 'The website builder took too long to answer. Try again.' : 'The website builder could not be reached. Try again.', 0, 'network');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let body: { data?: unknown; error?: { message?: string; code?: string } | string } | null = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  if (!res.ok) {
    const e = body?.error;
    throw new BuildApiError((typeof e === 'string' ? e : e?.message) || `Request failed (${res.status})`, res.status, typeof e === 'object' && e ? e.code || null : null);
  }
  return (body?.data ?? body) as T;
}

/** The signup-session door. */
export function sessionTransport(sessionId: string, fetchImpl: typeof fetch = (...a) => fetch(...a), base = ARION_BASE()): BuildTransport {
  return <T,>(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}) => {
    const method = init.method || 'GET';
    const sep = path.includes('?') ? '&' : '?';
    const url = `${base}/onboarding/build${path}${method === 'GET' ? `${sep}session_id=${encodeURIComponent(sessionId)}` : ''}`;
    const body = method === 'GET' ? undefined : { ...(init.body as object || {}), session_id: sessionId };
    return send<T>(url, { ...init, body }, {}, fetchImpl);
  };
}

/** The signed-in door: a token getter, the business, and (optionally) which site and that it is IA building it for a client. */
export function tenantTransport(o: { getToken: () => Promise<string>; tenantId: string; siteId?: string | null; consulting?: boolean; extraHeaders?: () => Record<string, string> }, fetchImpl: typeof fetch = (...a) => fetch(...a), base = ARION_BASE()): BuildTransport {
  return async <T,>(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}) => {
    const token = await o.getToken();
    const method = init.method || 'GET';
    const q = new URLSearchParams();
    if (method === 'GET') {
      if (o.siteId) q.set('siteId', o.siteId);
      if (o.consulting) q.set('path', 'consulting');
    }
    const sep = path.includes('?') ? '&' : '?';
    const url = `${base}/arion/website-build${path}${q.toString() ? `${sep}${q}` : ''}`;
    const body = method === 'GET' ? undefined : { ...(init.body as object || {}), ...(o.siteId ? { siteId: o.siteId } : {}), ...(o.consulting ? { path: 'consulting' } : {}) };
    return send<T>(url, { ...init, body }, { Authorization: `Bearer ${token}`, 'x-tenant-key': o.tenantId, ...(o.extraHeaders ? o.extraHeaders() : {}) }, fetchImpl);
  };
}

/**
 * The signup-session door only: has this checkout's owner made their sign-in
 * yet (arion-api GET /onboarding/build/verified, answers { verified }). Sign-in
 * first, 6 Nov 2026 (SignInFirst.tsx). Anything but a plain true is a no.
 */
export async function signInMade(t: BuildTransport): Promise<boolean> {
  const r = await t<{ verified?: unknown }>('/verified', { timeoutMs: 15_000 });
  return r?.verified === true;
}

export function buildApi(t: BuildTransport) {
  return {
    prefill: () => t<Prefill>('/prefill'),
    looks: (colors: BuildColors) => t<{ looks: LookOption[] }>('/looks', { method: 'POST', body: { colors } }),
    freeAddress: (label: string) => t<{ label: string; address?: string; available: boolean; problem: string | null }>(`/address/free?label=${encodeURIComponent(label)}`),
    checkDomains: (query: string) => t<{ results: DomainRow[] }>('/domains/check', { method: 'POST', body: { query } }),
    buyDomain: (domain: string, confirmTotal: number | null, registrant: Registrant) => t<{ order: { domain: string; status: string; included: boolean; clientYearlyCents: number }; checkoutUrl?: string | null; already?: boolean }>('/domains/buy', { method: 'POST', body: { domain, confirmTotal, registrant, returnUrl: typeof window !== 'undefined' ? window.location.href : null } }),
    interview: (body: InterviewBody) => t<InterviewAnswer>('/interview', { method: 'POST', body, timeoutMs: 60_000 }),
    start: (inputs: StartInputs) => t<{ build: BuildView; reused?: boolean }>('/start', { method: 'POST', body: inputs }),
    status: (buildId?: string) => t<{ build: BuildView }>(`/status${buildId ? `?buildId=${encodeURIComponent(buildId)}` : ''}`),
    design: () => t<{ design: unknown; hash: string }>('/design'),
    publishPreview: (buildId: string, files: Record<string, unknown>) => t<{ publish: { url: string | null }; build: BuildView }>('/publish-preview', { method: 'POST', body: { buildId, files }, timeoutMs: 120_000 }),
    tourSeen: (buildId: string) => t<{ build: BuildView }>('/tour-seen', { method: 'POST', body: { buildId } }),
    sentToClient: (buildId: string) => t<{ build: BuildView }>('/sent-to-client', { method: 'POST', body: { buildId } }),
    /** Step B: the plan answer again (back from changing the plan). */
    logoPlan: () => t<LogoAnswers>('/logo/plan'),
    /** Step B: Upload my logo, or Use this logo (made). Kept in the Media Library and set as the business logo in the Brand kit. */
    keepLogo: (data: string, filename: string, made: boolean) => t<KeptLogo>('/logo', { method: 'POST', body: { data, filename, made }, timeoutMs: 90_000 }),
    /** Ask ARGUS in setup's logo editor. */
    logoWrite: (prompt: string, current: string | null) => t<{ options: string[] }>('/logo/ask', { method: 'POST', body: { action: 'write', prompt, current } }),
    logoPicture: (prompt: string) => t<{ picture: { src: string; assetId: string | null; alt: string } }>('/logo/ask', { method: 'POST', body: { action: 'picture', prompt }, timeoutMs: 180_000 }),
    /** Step B on a template build: one of the owner's photos, kept in the Media Library; its lasting address comes back. */
    photo: (data: string, filename: string) => t<{ url: string; assetId: string | null; previewUrl: string }>('/photo', { method: 'POST', body: { data, filename }, timeoutMs: 90_000 }),
    /** G. Ready on a template build: Try another style (the same answers, other words and layout). */
    restyle: () => t<{ build: BuildView; reused?: boolean }>('/restyle', { method: 'POST', body: {} }),
    /** Step B's Brand kit card: included, bought (making / ready), for sale (BRAND_KIT_SALE=on on arion-api) or coming soon. */
    brandKit: () => t<BrandKitOfferView>('/brand-kit'),
    /** Add Brand kit: a one-time checkout through OLIVER (IA's Stripe), coming back to this step (brand_kit=paid | cancelled). */
    brandKitCheckout: () => t<{ checkoutUrl: string | null }>('/brand-kit/checkout', { method: 'POST', body: { returnUrl: typeof window !== 'undefined' ? returnUrlWithoutKit(window.location.href) : null } }),
    /** Use this logo, from the Brand kit (included, or bought and ready): kept in the Media Library and set as the business logo. */
    keepKitLogo: (data: string, filename: string, kitLogo: string) => t<KeptLogo & { kitLogo: string }>('/logo', { method: 'POST', body: { data, filename, kitLogo }, timeoutMs: 90_000 }),
    /** Brand kit: was the brand IDA's first pick (Skip for now), and "Keep this as my brand". */
    brandStatus: () => t<{ notPickedYet: boolean; presetName: string | null }>('/brand-status'),
    brandPicked: () => t<{ notPickedYet: boolean }>('/brand-status', { method: 'POST', body: { picked: true } }),
  };
}

export type BuildApi = ReturnType<typeof buildApi>;
