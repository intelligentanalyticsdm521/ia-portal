// lib/signupCheckout.ts — PUBLIC self-serve checkout client.
//
// Talks to oliver-api (the single Stripe owner). No auth — guest checkout.
// `/signup/catalog` serves OLIVER + SPARK + STELLA plans (Stripe-price-driven);
// ARION's plan catalog comes from arion-api (lib/onboardingApi.ts). Every
// purchase, ARION included, goes through `/signup/checkout-cart` below.
import { ADDRESS_BRAND_KEY } from "../config/brand";
import { clearDemoVisit, withDemoVisit } from "./demoVisit";
const OLIVER_API_BASE =
  (import.meta.env.VITE_OLIVER_API_BASE as string) ||
  "https://app-oliver-api-prod-eaffhyhqgrgbcfh0.centralus-01.azurewebsites.net";

export type SignupProductU = "oliver" | "spark" | "stella" | "forge_hestia" | "argus";
export type BillingCycleU = "monthly" | "annual";

// 2026-06-20 — every catalog row now ships with a `pricing` envelope so
// the UI can pick monthly vs annual without a refetch and without trusting
// the misnamed legacy `monthly_usd` field (which used to hold the FULL
// annual price when billing=annual). Legacy top-level `monthly_usd` stays
// for back-compat but is now ALWAYS the monthly amount.
export interface PriceEnvelope {
  monthly_usd: number | null;
  annual_usd: number | null;
  annual_per_month_usd: number | null;
  annual_savings_pct: number | null;
}

export interface OliverPlan {
  key: string; name: string; description: string; features: string[];
  monthly_usd: number;
  pricing?: PriceEnvelope;
  /** A free plan (OLIVER Payments; STELLA Free, 13 Nov 2026): no Stripe price, never Checkout. */
  free?: boolean;
  /** OLIVER Payments only: its one-line pitch and the "See fees" link. STELLA Free has neither. */
  pitch?: string | null;
  fees_link_label?: string | null;
  /** STELLA (13 Nov 2026): the bold first line of a paid card ("Everything in Free, plus"). */
  lead?: string | null;
  /** STELLA: lines shown with a "Coming soon" pill. */
  coming_soon?: string[] | null;
  /** STELLA Free: what it does not include, drawn with a dash. */
  not_included?: string[] | null;
}
export interface SparkVolume {
  key: string; volume: string; name: string;
  monthly_usd: number;
  /** What this volume stop includes a month (12 Nov 2026; oliver-api SPARK_VOLUME_AMOUNTS). */
  emails?: number; contacts?: number; texts?: number;
  pricing?: PriceEnvelope;
  description?: string | null;
  features?: string[] | null;
}
export interface SparkLeads {
  name: string;
  monthly_usd: number;
  included: number;
  increment: number;
  addon_unit_usd: number | null;
  pricing?: PriceEnvelope;
  addon_pricing?: PriceEnvelope;
  description?: string | null;
  features?: string[] | null;
}
export interface SparkFeatureAddon {
  name: string;
  monthly_usd: number;
  pricing?: PriceEnvelope;
  description?: string | null;
  features?: string[] | null;
}
/** SPARK Free (plan key `lite`, 12 Nov 2026): no Stripe price, never Checkout. */
export interface SparkFree {
  key: "lite"; name: string; free: true;
  contacts: number; emails: number; texts: number;
  monthly_usd: 0;
  pricing?: PriceEnvelope;
}
export interface ArionSeoAddon {
  key: string;
  name: string;
  pricing: PriceEnvelope;
}
export interface SignupCatalog {
  product: string;
  plans?: OliverPlan[];                                   // oliver / stella / arion
  volumes?: SparkVolume[];                                 // spark
  free?: SparkFree;                                        // spark (12 Nov 2026)
  featureAddons?: Record<string, SparkFeatureAddon>;       // spark
  leads?: Record<string, SparkLeads>;                      // spark
  seoAddons?: Record<string, ArionSeoAddon>;               // arion
  /** HESTIA (16 Nov 2026): the line under its plans ("More staff users: $15 a month each.") and its words. */
  note?: string | null;
  words?: string | null;
}

async function j<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${OLIVER_API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers as Record<string, string>) },
  });
  const body = await res.json().catch(() => ({}));
  // 27 Oct 2026: the error carries which field it is about (failed_field
  // "coupon_code": an expired, used-up or wrong promo code), so the page can
  // say it beside that field.
  if (!res.ok) throw Object.assign(new Error(body?.message || body?.error || `HTTP ${res.status}`), { code: body?.error ?? null, field: body?.failed_field ?? null });
  return (body?.data ?? body) as T;
}

export function fetchSignupCatalog(product: SignupProductU, billing: BillingCycleU) {
  return j<SignupCatalog>(`/signup/catalog?product=${product}&billing=${billing}`);
}

export interface SignupCheckoutInput {
  product: SignupProductU;
  email: string;
  name?: string;
  billing_cycle: BillingCycleU;
  plan?: string;            // oliver
  volume?: string;          // spark (5k,10k,…)
  featureAddon?: "pro" | "business" | null; // spark
  leads?: "essentials" | "growth" | "authority" | null; // spark
  leadsSelected?: number;   // spark slider total
}

// Brand by host, part 2 (10 Nov 2026): every sign-up step names the brand of
// the address this page is on (portal.getida.ai = "ida"), so the new business
// keeps it (core.tenants.signup_brand) and its later email says IDA. oliver-api
// checks it against the request's address and refuses anything else.
// 11 Nov 2026 (T18): it is the ADDRESS's brand (ADDRESS_BRAND_KEY), not the app's:
// with the IDA brand switch ON the app is IDA everywhere, but a sign-up on the IA
// address is still stamped ia (oliver-api reads the address and would win anyway).
// Talk to IDA demo attribution (11 Nov 2026, lib/demoVisit.ts): the demo visit this sign-up came
// from (the Start free link's ?demo=, kept for this tab only) rides along as demo_visit_id.
const withSignupBrand = <T extends object>(body: T) => withDemoVisit({ ...body, signup_brand: ADDRESS_BRAND_KEY });

export function createSignupCheckout(input: SignupCheckoutInput) {
  return j<{ checkout_url: string; session_id: string }>("/signup/checkout", {
    method: "POST",
    body: JSON.stringify(withSignupBrand(input)),
  });
}

// ─── F-110 — Waitlist capture (public, no auth) ─────────────────────────────
// POSTs an interest signal for unreleased products (FORGE/ARGUS; STELLA went
// self-serve 2026-08-22). Unauthenticated — the lead may not have a tenant
// yet, so no emergency act-as concerns. Routed through this typed client so
// all unauth oliver-api calls share one error/timeout pipeline.
export interface WaitlistSubmitInput {
  product: string;          // "forge" | "argus"
  email: string;
  name?: string;
  company?: string;
  note?: string;
  source_url?: string;
}

export function submitWaitlist(input: WaitlistSubmitInput) {
  return j<{ ok: boolean } | Record<string, unknown>>("/api/v1/waitlist", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** F-108 — Multi-product cart checkout. Accepts one item per platform
 *  (ARION / OLIVER / SPARK / STELLA), returns a single Stripe Checkout
 *  Session URL covering all of them. Bundle discount auto-applied
 *  server-side: MP5R, 5% on any 2+ platforms (the 7% MP7R three-platform
 *  tier was retired 2026-08-21). */
export interface SignupCartCheckoutInput {
  email: string;
  name?: string;
  billing_cycle: BillingCycleU;
  items: Array<
    | { product: "oliver"; plan: string }
    | { product: "spark"; volume: string; featureAddon?: string | null; leads?: string | null; leadsSelected?: number }
    | { product: "spark"; plan: "lite"; leads?: string | null; leadsSelected?: number }   // SPARK Free
    | { product: "arion"; plan: string; seo?: string | null }
    | { product: "stella"; plan: string }
    | { product: "argus"; plan: string }      // ARGUS (15 Nov 2026): lite = ARGUS Free
    | { product: "forge_hestia"; plan: string } // HESTIA for Nonprofits (16 Nov 2026): standard | pro | premium
  >;
  /** Founder-only: explicit Stripe coupon ID. Overrides the auto-applied
   *  MP5R bundle when present (Stripe subscription-level discounts are
   *  mutually exclusive — only one wins). */
  coupon_code?: string;
}
export interface SignupCartCheckoutResult {
  checkout_url: string;
  session_id: string;
  cart: Array<{ product: string; items: number }>;
  bundle_coupon: string | null;
  bundle_coupon_applied: boolean;
  /** Whichever coupon actually applies to the Checkout Session (founder
   *  override > auto-bundle > none). Null if no coupon active. */
  applied_coupon?: string | null;
  coupon_source?: "founder" | "bundle" | null;
}

export function createSignupCartCheckout(input: SignupCartCheckoutInput) {
  return j<SignupCartCheckoutResult>("/signup/checkout-cart", {
    method: "POST",
    body: JSON.stringify(withSignupBrand(input)),
  });
}

export interface SignupSession {
  /** `product` is the FIRST platform of the cart (core.signup_intent.product). */
  email: string; product: string; plan: string;
  billing_cycle: string; status: string; tenant_id: string | null;
  /** Every platform in the cart (core.signup_intent.cart_products), when the
   *  API exposes it — CSV or array. Optional: older responses carry only
   *  `product`, and sessionProducts() falls back to that. */
  cart_products?: string | string[] | null;
}
export function fetchSignupSession(sessionId: string) {
  return j<SignupSession | { status: "pending" }>(`/signup/session?session_id=${encodeURIComponent(sessionId)}`);
}
// Which platforms a session covers → lib/signupCart.ts sessionProducts()
// (kept there so it stays a pure, unit-testable helper).

export interface SignupProfileInput {
  businessName: string;
  primaryContactPhone?: string;
  addressLine1?: string; city?: string; stateProvince?: string;
  postalCode?: string; countryRegion?: string; websiteUrl?: string;
  /** Post-checkout site picker — drives ARION provisioning gating later. */
  websiteStatus?: 'existing_ia' | 'migrate' | 'new';
  /** The unchecked "Opt out: don't use my data to make IDA smarter." box (Brandon, 13 Nov 2026; oliver-api lib/modelLearning.js). */
  modelLearningOptOut?: boolean;
  /**
   * 2026-06-25 — Simplified brand intake (sliders, voice traits, tones to
   * avoid, differentiators, visual direction, photography, admired brands,
   * positioning territories). Optional — the OLIVER/SPARK ProductSignupFlow
   * collapses this into a fold-out section users can skip. When present,
   * oliver-api forwards the JSON blob to lumen.brand_voice_profile so the
   * SPARK campaign writer + STELLA + ARION copy gen see the same shape
   * whether the customer self-onboarded or the founder onboarded them.
   *
   * Shape mirrors the `BrandIntake` interface in types/brandIntake.ts —
   * kept loose (Record<string, unknown>) at the network boundary so an
   * additive schema bump on the FE doesn't require a coordinated BE
   * change.
   */
  brandIntake?: Record<string, unknown>;
}
// 202 (the payment or the website set-up is still landing) is not an error to fetch, but nothing was made:
// say so, so the form's retry asks again instead of telling the person "You're all set" (16 Nov 2026).
function madeOrPending<T extends { tenant_id?: string }>(out: T): T {
  if (!out || !out.tenant_id) throw new Error(String((out as unknown as { error?: string } | null)?.error || "pending"));
  return out;
}
export async function createSignupComplete(sessionId: string, profile: SignupProfileInput) {
  const out = await j<{ tenant_id: string; product: string; email?: string; already?: boolean }>(
    "/signup/complete",
    { method: "POST", body: JSON.stringify(withSignupBrand({ session_id: sessionId, profile })) },
  ).then(madeOrPending);
  // The business exists and carries its demo visit: one visit, one sign-up.
  clearDemoVisit();
  return out;
}
