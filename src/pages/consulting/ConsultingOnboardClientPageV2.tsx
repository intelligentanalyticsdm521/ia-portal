// ConsultingOnboardClientPageV2 — Founder onboarding wizard.
//
// REBUILT 2026-06-17 (commit after wizard-v1-fabricated-cart incident):
// The cart picker in step 2 is now CATALOG-DRIVEN — it uses the SAME
// `fetchPlanCatalog('arion')` + `fetchSignupCatalog('oliver'|'spark', cycle)`
// APIs that public /pricing uses, and the SAME canonical CartItem types
// from `lib/signupCart.ts`. Hardcoded plan lists / prices have been removed.
// Don't reintroduce them — they will fall out of sync with Stripe.
//
// Backend dependency table:
//   GET  /onboarding/checkout/catalog?product=arion      → arionPlans
//   GET  /signup/catalog?product=oliver&billing=...      → cat.plans
//   GET  /signup/catalog?product=spark&billing=...       → cat.volumes/featureAddons/leads
//   GET  /admin/onboard-client/coupons?q=                → coupon autocomplete (founder only)
//   GET  /admin/onboard-client/consulting-products       → consulting Stripe products
//   GET  /admin/onboard-client/stripe-customer-search    → existing-customer lookup
//   POST /admin/onboard-client                           → tenant + Stripe customer + coupon
//                                                          + subscription_items (consulting price_data)
//                                                          + business_profile + owner_account
//   POST /signup/checkout-cart  ← Stripe Checkout URL for ARION/SPARK/OLIVER
//                                  (bundle coupon auto-applied server-side)

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IadmModal, CORE_BLUE, PRODUCT_ACCENT } from "../../components/IadmModal";
import { LogoPicker } from "../../components/oliver/LogoPicker";
import { useOliverApi } from "../../hooks/useOliverApi";
import { fetchPlanCatalog, fetchArionSeoAddons, type PlanCatalogEntry, type ArionSeoAddonEntry } from "../../lib/onboardingApi";
import { InfoTip } from "../../components/InfoTip";
import { OnboardingWizardModal } from "../../components/consulting/OnboardingWizardModal";
import {
  fetchSignupCatalog, createSignupCartCheckout,
  type SignupCatalog,
} from "../../lib/signupCheckout";
import { bundleDiscountPercent, type CartItem } from "../../lib/signupCart";
import PhoneInput from "../../components/PhoneInput";
// FIX A4 (2026-06-22): shared strict-merge helper. Used to overlay prefill from
// /admin/onboard-client/onboarding-progress on top of the wizard's default
// state WITHOUT clobbering anything the founder already typed. Same semantics
// as the unified ClientTenantModal — keep them aligned.
import { mergeStrict } from "../../lib/mergeStrict";
import { BRAND, IA_CONSULTING_BOOKING_URL } from "../../config/brand";
import { useAgencyName, fillAgency } from "../../lib/agencyName";

// ─── Types ────────────────────────────────────────────────────────────────

type CustomerMode = "new" | "existing";
// The cart's Site type (AI website in minutes, approved mockup 6 Nov 2026, consulting tab). Move a site is phase 2.
type ArionSiteType = "new_static" | "new_wordpress" | "existing" | "migrate";
type BillingCycle = "monthly" | "annual";

interface ConsultingProduct {
  product_id: string;
  name: string;
  prices: Array<{ id: string; unit_amount: number; interval?: string; nickname?: string | null }>;
}
interface ConsultingPick {
  productId: string;
  productName: string;
  interval: "month" | "year";
  unitAmount: number; // cents (founder-overridable)
}

interface CouponOption {
  id: string;
  name: string | null;
  percent_off: number | null;
  amount_off: number | null;
  currency: string | null;
  duration: "once" | "forever" | "repeating";
  duration_in_months: number | null;
  valid: boolean;
}

interface BusinessProfile {
  address_street: string;
  address_line2: string;
  address_city: string;
  address_state: string;
  address_zip: string;
  phone: string;
  website: string;
  industry: string;
  // Three-color brand scheme — matches core.tenants schema
  // (brand_color / brand_color_secondary / brand_color_accent)
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  logo_url: string;
}

interface OwnerAccount {
  first_name: string;
  last_name: string;
  display_name: string;
  title: string;
  mobile: string;
  time_zone: string;
  billing_email_same: boolean;
  billing_email: string;
  notif_email: boolean;
  notif_sms: boolean;
}

interface StripeCustomerMatch {
  id: string;
  email: string | null;
  name: string | null;
  // FIX A4 (2026-06-22): backend now returns the matched IA tenant_id alongside
  // each Stripe customer match so the wizard can prefill from core.tenants +
  // oliver.tenant_onboarding_state when the founder picks an existing client.
  // null when the Stripe customer exists but has no IA tenant yet.
  tenant_id?: string | null;
  subscriptions?: Array<{ id: string; items: Array<{ price_id: string; nickname: string | null }> }>;
}

interface OnboardResult {
  tenant_id: string;
  slug?: string;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  site_id?: string;
  provision_code?: string;
  // FIX E1-E4 (oliver-api 0b4928f): backend surfaces the Stripe Connect
  // Express onboarding state at the top level of the response so the
  // wizard can render a one-tap "finish KYC" CTA card on Step 7.
  // Both values are null when Connect wasn't attempted (e.g. no_charge mode
  // or a 100%-off coupon path that skipped Connect provisioning).
  stripe_connect_account_id?: string | null;
  stripe_connect_onboarding_url?: string | null;
  steps: Array<{ step: string; status: string; detail: string }>;
  handoff?: {
    arion?: {
      site_url: string;
      provision_code: string;
      manual_install: { method_a_hostinger_ssh: string[]; method_b_manual_zip: string[]; users: string[] };
    };
  };
}

// ARION = uses `arion` product type; SPARK/OLIVER use their own.
// Cart shape mirrors signupCart.ts canonically.

const ACCENT = "#EF6C33";
const INK = "#0B1C24";

function money(usd: number) { return `$${usd.toFixed(2)}`; }

// ─── Component ────────────────────────────────────────────────────────────

interface InProgressOnboarding {
  tenant_id: string;
  business_name: string;
  contact_email: string;
  status: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  signup_product: string | null;
  billing_cycle: string | null;
  brand_color: string | null;
  city: string | null;
  state_province: string | null;
  created_at: string;
  onboarding_step?: number | null;
  onboarding_state?: Record<string, unknown> | null;
  onboarding_finished_at?: string | null;
  onboarding_closed_at?: string | null;
  onboarding_completed_at?: string | null;
  // F-LIFE.2 (2026-06-19): onboarding lifecycle fields surfaced from
  // oliver.tenant_onboarding_state via /admin/onboard-client/in-progress.
  onboarded_by_founder?: boolean;
  // F-LIFE.3 (2026-06-21): id of the founder who ran the wizard for this
  // tenant (Path B). null on Path A / pre-wizard rows.
  onboarded_by_user_id?: string | null;
  finished_at?: string | null;
  welcome_sent_at?: string | null;
  welcome_expires_at?: string | null;
  welcome_expired?: boolean;
  client_first_login_at?: string | null;
  lifecycle_status?: "in_progress" | "finished" | "waiting_on_client" | "client_active";
  can_resend_welcome?: boolean;
  needs_attention: {
    no_stripe_customer: boolean;
    no_stripe_subscription: boolean;
    no_welcome_sent?: boolean;
  };
}

export function ConsultingOnboardClientPageV2() {
  const agencyName = useAgencyName(); // the agency serving this business, from data (lib/agencyName.ts)
  const { post, get } = useOliverApi();
  const navigate = useNavigate();

  // Top-level page mode — list of in-progress onboardings vs. wizard open.
  const [view, setView] = useState<"list" | "wizard">("list");
  const [inProgress, setInProgress] = useState<InProgressOnboarding[]>([]);
  const [listLoading, setListLoading] = useState(true);
  // DEFECT #342 (2026-07-01): Path A retired from this surface — Onboard
  // Client is founder-path (Path B) only per Delta / SCOPE_WORKING.md
  // 2026-06-25. Filter is hardcoded to "B" so the list query is
  // ?path=B and self-serve rows never leak into the founder wizard page.
  // Backend endpoints for Path A remain (defensive) — do not surface.
  const [pathFilter] = useState<"B">("B");
  // Client tenant modal — opens via Continue button on the list. Null = closed.
  const [clientModal, setClientModal] = useState<{
    tenantId: string;
    tenantName: string;
    mode: "onboarding" | "consulting";
  } | null>(null);

  // DEFECT #248: after Step 6 submit succeeds and the tenant is created, we
  // immediately open the OnboardingWizardModal (modal #2) with the new
  // tenant_id so the founder is dropped into the second wizard and Save &
  // Finish (which fires the CIAM welcome) is one flow away. Without this,
  // finishing the bootstrap wizard without opening modal #2 leaves the client
  // with no CIAM invite — the two-modal CIAM gap.
  const [openWizardTid, setOpenWizardTid] = useState<string | null>(null);

  useEffect(() => {
    if (view !== "list") return;
    let cancelled = false;
    setListLoading(true);
    // F-LIFE.3: include ?path=A|B when a filter chip is active. Backend maps
    // A → onboarded_by_founder=0, B → onboarded_by_founder=1, omitted → all.
    // DEFECT #342: always ?path=B — Path A retired from this surface.
    const qs = `?path=${pathFilter}`;
    get<InProgressOnboarding[]>(`/admin/onboard-client/in-progress${qs}`)
      .then((r) => { if (!cancelled) setInProgress(Array.isArray(r) ? r : []); })
      .catch(() => { if (!cancelled) setInProgress([]); })
      .finally(() => { if (!cancelled) setListLoading(false); });
    return () => { cancelled = true; };
  }, [view, get, pathFilter]);

  // Wizard state
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<OnboardResult | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Step 1
  const [customerMode, setCustomerMode] = useState<CustomerMode | null>(null);
  const [searchEmail, setSearchEmail] = useState("");
  const [searchResults, setSearchResults] = useState<StripeCustomerMatch[] | null>(null);
  const [searchedYet, setSearchedYet] = useState(false);
  const [selectedExistingId, setSelectedExistingId] = useState<string | null>(null);
  // FIX A4 (2026-06-22): when the founder picks an existing-customer Stripe
  // match, also record the IA tenant_id (returned alongside each match) so we
  // can call /admin/onboard-client/onboarding-progress?tenant_id=… on
  // Continue and prefill the wizard with whatever core.tenants +
  // oliver.tenant_onboarding_state already know about the client.
  const [selectedExistingTenantId, setSelectedExistingTenantId] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  // Step 2 — Catalog-driven cart
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [consultingPick, setConsultingPick] = useState<ConsultingPick | null>(null);
  const [arionPlans, setArionPlans] = useState<PlanCatalogEntry[]>([]);
  const [arionSeoAddons, setArionSeoAddons] = useState<Record<string, ArionSeoAddonEntry>>({});
  const [oliverCat, setOliverCat] = useState<SignupCatalog | null>(null);
  const [sparkCat, setSparkCat] = useState<SignupCatalog | null>(null);
  const [consultingProducts, setConsultingProducts] = useState<ConsultingProduct[] | null>(null);
  const [consultingError, setConsultingError] = useState<string | null>(null);
  const [catLoading, setCatLoading] = useState(true);
  const [arionSiteType, setArionSiteType] = useState<ArionSiteType>("new_static");
  const [arionSiteUrl, setArionSiteUrl] = useState("");

  // Step 3 — Coupon
  const [couponQuery, setCouponQuery] = useState("");
  const [couponOptions, setCouponOptions] = useState<CouponOption[]>([]);
  const [selectedCoupon, setSelectedCoupon] = useState<CouponOption | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [collectionMethod, setCollectionMethod] = useState<"charge_automatically" | "send_invoice">("charge_automatically");

  // DEFECT #248 — 100%-off coupon guard. When the founder picks a 100%-off
  // coupon there's nothing to charge, so a Stripe Checkout URL would just
  // dead-end with a "you owe $0" screen. Force `send_invoice` (no card
  // required) whenever the selected coupon is 100% off, and lock the
  // picker so the founder can't flip it back to charge_automatically.
  const couponIs100Off = selectedCoupon?.percent_off === 100;
  useEffect(() => {
    if (couponIs100Off && collectionMethod !== "send_invoice") {
      setCollectionMethod("send_invoice");
    }
  }, [couponIs100Off, collectionMethod]);

  // Step 4 — Profile (defaults match OLIVER OrganizationTab + canonical brand palette)
  const [profile, setProfile] = useState<BusinessProfile>({
    address_street: "", address_line2: "", address_city: "", address_state: "", address_zip: "",
    phone: "", website: "", industry: "",
    primary_color: "#1A3A4A", secondary_color: "#FEC82C", accent_color: "#1A7DB5",
    logo_url: "",
  });
  const [businessName, setBusinessName] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  // Step 5 — Account
  const tzGuess = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Chicago", []);
  const [account, setAccount] = useState<OwnerAccount>({
    first_name: "", last_name: "", display_name: "", title: "", mobile: "",
    time_zone: tzGuess, billing_email_same: true, billing_email: "",
    notif_email: true, notif_sms: false,
  });

  // FEAT (2026-06-23) — step-skipping wizard. These three flags drive:
  //   • Skip Step 4 when business profile is already saved
  //   • Skip Step 5 when owner account is already saved
  //   • Hide cart cards for products the tenant already has
  // All three populate from /admin/onboard-client/onboarding-progress
  // (founder self via /self alias OR existing client via ?tenant_id=...).
  // null = "not loaded yet" → don't skip until we know. false = "missing
  // required fields" → show the step. true = "fully populated" → skip.
  const [businessProfileComplete, setBusinessProfileComplete] = useState<boolean | null>(null);
  const [ownerAccountComplete, setOwnerAccountComplete] = useState<boolean | null>(null);
  const [existingProducts, setExistingProducts] = useState<string[]>([]);
  // Founder self-onboard detection: the wizard auto-prefilled from the
  // caller's own tenant (no Stripe customer search). Drives the eyebrow
  // swap and the "Onboarding: <business_name>" header.
  const [isSelfOnboard, setIsSelfOnboard] = useState(false);

  // ─── Catalog fetch (single source of truth — DO NOT hardcode prices) ──

  useEffect(() => {
    let cancelled = false;
    setCatLoading(true);
    setConsultingError(null);
    Promise.all([
      fetchPlanCatalog("arion").catch((e) => {
        // eslint-disable-next-line no-console
        console.error("[wizard] fetchPlanCatalog(arion) FAILED:", e);
        return [];
      }),
      fetchArionSeoAddons().catch((e) => {
        // eslint-disable-next-line no-console
        console.error("[wizard] fetchArionSeoAddons FAILED:", e);
        return {} as Record<string, ArionSeoAddonEntry>;
      }),
      fetchSignupCatalog("oliver", cycle).catch((e) => {
        // eslint-disable-next-line no-console
        console.error("[wizard] fetchSignupCatalog(oliver) FAILED:", e);
        return null;
      }),
      fetchSignupCatalog("spark", cycle).catch((e) => {
        // eslint-disable-next-line no-console
        console.error("[wizard] fetchSignupCatalog(spark) FAILED:", e);
        return null;
      }),
      // NOTE: useOliverApi().get auto-unwraps the {data:...} envelope inside
      // oliverApi.ts (see "data" in json check at line ~74). So the returned
      // value is the ConsultingProduct[] directly — do NOT access .data on it.
      get<ConsultingProduct[]>("/admin/onboard-client/consulting-products")
        .then((r) => ({ data: Array.isArray(r) ? r : [], err: null as string | null }))
        .catch((e) => {
          // eslint-disable-next-line no-console
          console.error("[wizard] consulting-products FAILED:", e);
          return { data: [] as ConsultingProduct[], err: (e as Error).message || String(e) };
        }),
    ]).then(([ap, seo, oc, sc, cp]) => {
      if (cancelled) return;
      setArionPlans(ap || []);
      setArionSeoAddons(seo || {});
      setOliverCat(oc);
      setSparkCat(sc);
      setConsultingProducts(cp.data || []);
      setConsultingError(cp.err);
      setCatLoading(false);
    });
    return () => { cancelled = true; };
  }, [cycle, get]);

  // ─── Cart helpers (work against canonical CartItem types) ─────────────

  const findCart = <P extends CartItem["product"]>(p: P) =>
    cart.find((it) => it.product === p) as Extract<CartItem, { product: P }> | undefined;

  const upsertCart = (item: CartItem) => {
    setCart((prev) => [...prev.filter((it) => it.product !== item.product), item]);
  };

  const removeCart = (product: CartItem["product"]) => {
    setCart((prev) => prev.filter((it) => it.product !== product));
  };

  // ─── Stripe customer search (existing mode) ───────────────────────────

  const runStripeSearch = async () => {
    if (!searchEmail.includes("@")) return;
    setSearchLoading(true);
    setSearchedYet(true);
    try {
      // oliverFetch auto-unwraps the {data:...} envelope; r IS the array.
      const r = await get<StripeCustomerMatch[]>(`/admin/onboard-client/stripe-customer-search?email=${encodeURIComponent(searchEmail)}`);
      setSearchResults(Array.isArray(r) ? r : []);
    } catch (e) {
      setError((e as Error).message);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // ─── Coupon autocomplete (debounced) ──────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setCouponLoading(true);
      try {
        // oliverFetch auto-unwraps {data:...}; r IS the CouponOption array.
        const r = await get<CouponOption[]>(`/admin/onboard-client/coupons?q=${encodeURIComponent(couponQuery)}`);
        if (!cancelled) setCouponOptions(Array.isArray(r) ? r : []);
      } catch { /* swallow */ }
      finally { if (!cancelled) setCouponLoading(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [couponQuery, get]);

  // ─── FIX A4 (2026-06-22) — Existing-customer prefill ─────────────────
  //
  // When the founder picks "Existing client" + a Stripe match that maps to
  // an IA tenant_id, we fetch /admin/onboard-client/onboarding-progress on
  // the Continue button (step 1 → step 2). That endpoint returns whatever
  // core.tenants + oliver.tenant_onboarding_state already know — business
  // name, contact email, brand colors, address, phone, website, industry,
  // owner first/last name, etc. We overlay it on top of the wizard's
  // defaults using mergeStrict so the founder doesn't re-type things the
  // client already provided.
  //
  // Defensive: if the endpoint 404s / returns null / throws, we just
  // proceed to step 2. The founder can still fill the wizard manually.
  // Never block the wizard on prefill — it's a convenience, not a
  // requirement.
  // FIX (2026-06-23) — response-shape adapter rewritten.
  // The backend (oliver-api routes/admin/onboardClient.js GET
  // /admin/onboard-client/onboarding-progress) returns:
  //   { data: {
  //       state, prefill: { profile:{…}, owner:{…}, signup_product,
  //                         billing_cycle, stripe_customer_linked, cart,
  //                         oliver, arion, arion_integrations, spark },
  //       step, section_id, finished_at, last_saved_at
  //   } }
  // useOliverApi.get() auto-unwraps the {data:…} envelope (oliverApi.ts line
  // ~89), so the React hook sees the INNER object. The old adapter was
  // reading r.business_name / r.contact_email / r.profile / r.owner_account —
  // none of which exist at that level. Everything was silently a no-op.
  // Now we read the correct path: r.prefill.profile.{business_name,
  // primary_contact_email,…} + r.prefill.owner.{first_name,last_name,…}.
  type PrefillProfileBackend = {
    business_name?: string | null;
    primary_contact_email?: string | null;
    phone?: string | null;
    website?: string | null;
    address_street?: string | null;
    address_line2?: string | null;
    address_city?: string | null;
    address_state?: string | null;
    address_zip?: string | null;
    logo_url?: string | null;
    primary_color?: string | null;
    secondary_color?: string | null;
    accent_color?: string | null;
  };
  type PrefillOwnerBackend = {
    first_name?: string | null;
    last_name?: string | null;
    display_name?: string | null;
    billing_email?: string | null;
  };
  type PrefillEnvelope = {
    state?: Record<string, unknown> | null;
    prefill?: {
      profile?: PrefillProfileBackend | null;
      owner?: PrefillOwnerBackend | null;
      arion_integrations?: Record<string, unknown> | null;
      signup_product?: string | null;
      billing_cycle?: string | null;
      stripe_customer_linked?: boolean;
      // FEAT (2026-06-23) — step-skipping wizard completeness flags.
      // Backend (oliver-api routes/admin/onboardClient.js) computes these
      // alongside the prefill blocks and returns them BOTH inside prefill
      // (legacy convenience) and at the top level of the envelope.
      business_profile_complete?: boolean;
      owner_account_complete?: boolean;
      existing_products?: string[];
    } | null;
    // Top-level surface for step-skipping flags — primary source of truth.
    business_profile_complete?: boolean;
    owner_account_complete?: boolean;
    existing_products?: string[];
    step?: number;
    section_id?: string | null;
    finished_at?: string | null;
    last_saved_at?: string | null;
  };

  const applyPrefillToV2State = (env: PrefillEnvelope | null | undefined) => {
    if (!env || !env.prefill) return;
    const p = env.prefill;

    // Business profile — map backend keys (primary_contact_email) to the
    // wizard's BusinessProfile shape. mergeStrict drops null / empty so
    // anything the founder has already typed is preserved.
    if (p.profile) {
      const bn = (p.profile.business_name || "").trim();
      const ce = (p.profile.primary_contact_email || "").trim();
      if (bn) setBusinessName((cur) => cur.trim() ? cur : bn);
      if (ce) setContactEmail((cur) => cur.trim() ? cur : ce);

      const incomingProfile: Partial<BusinessProfile> = {
        address_street: p.profile.address_street || "",
        address_line2: p.profile.address_line2 || "",
        address_city: p.profile.address_city || "",
        address_state: p.profile.address_state || "",
        address_zip: p.profile.address_zip || "",
        phone: p.profile.phone || "",
        website: p.profile.website || "",
        primary_color: p.profile.primary_color || "",
        secondary_color: p.profile.secondary_color || "",
        accent_color: p.profile.accent_color || "",
        logo_url: p.profile.logo_url || "",
      };
      setProfile((cur) => mergeStrict(cur, incomingProfile));
    }

    // Owner / account — backend returns {first_name,last_name,display_name,
    // billing_email} under prefill.owner. Map onto OwnerAccount.
    if (p.owner) {
      const incomingOwner: Partial<OwnerAccount> = {
        first_name: p.owner.first_name || "",
        last_name: p.owner.last_name || "",
        display_name: p.owner.display_name || "",
        billing_email: p.owner.billing_email || "",
      };
      setAccount((cur) => mergeStrict(cur, incomingOwner));
    }
    // arion_integrations is read separately in step 2+ via
    // /sites/:id/integrations-status; no need to merge it into wizard state.
  };

  // Founder self-onboard prefill — GATED (2026-07-10 fix).
  //
  // This used to fire on EVERY wizard open with no tenant_id, so the backend
  // defaulted to the FOUNDER tenant and prefilled the founder's business name,
  // email, address, brand colors, phone, AND owner name into the form. For the
  // common New-client path that is a TRAP: a founder who clicks through creates
  // a duplicate "Intelligent Analytics" tenant with a founder-email owner (the
  // welcome then fails because sendPathBWelcome refuses founder-team emails).
  // There is no self-onboard entry today (no /self route; isSelfOnboard is
  // never set true), so this prefill only ever mis-fired for real new clients.
  //
  // Now gated on isSelfOnboard: a NEW client starts blank; EXISTING-client
  // prefill is handled explicitly by tenant_id in onContinueFromStep1. If a
  // genuine "onboard myself" entry is added later, set isSelfOnboard=true and
  // this convenience prefill re-enables — without re-introducing the trap.
  useEffect(() => {
    if (view !== "wizard" || !isSelfOnboard) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await get<PrefillEnvelope>("/admin/onboard-client/onboarding-progress");
        if (!cancelled && r) applyPrefillToV2State(r);
      } catch (e) {
        // Defensive — never block the wizard on prefill.
        // eslint-disable-next-line no-console
        console.warn("[wizard] self-prefill failed (non-fatal)", e);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, isSelfOnboard]);

  const onContinueFromStep1 = async () => {
    if (customerMode === "existing" && selectedExistingTenantId) {
      try {
        const r = await get<PrefillEnvelope>(
          `/admin/onboard-client/onboarding-progress?tenant_id=${encodeURIComponent(selectedExistingTenantId)}`
        );
        if (r) applyPrefillToV2State(r);
      } catch (e) {
        // Defensive — don't block the founder if prefill fails.
        // eslint-disable-next-line no-console
        console.warn("[wizard] prefill failed for tenant", selectedExistingTenantId, e);
      }
    }
    setStep(2);
  };

  // ─── Submit ───────────────────────────────────────────────────────────

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const arion = findCart("arion");
      const oliver = findCart("oliver");
      const spark = findCart("spark");

      // SINGLE backend call. /admin/onboard-client now creates the tenant +
      // Stripe customer + ONE Stripe subscription with ALL line items
      // (ARION, OLIVER, SPARK, Consulting) + applies the coupon + persists
      // the shared profile + saves saas_stripe_customer_id +
      // saas_stripe_subscription_id on core.tenants. No more Stripe Checkout
      // URL handoff — the subscription is real and active the moment
      // submit returns.
      const cartItems = cart.map((it) => {
        if (it.product === "arion") return { product: "arion" as const, plan: it.plan, seo: it.seo || null };
        if (it.product === "oliver") return { product: "oliver" as const, plan: it.plan };
        // STELLA joined the shared cart type 2026-08-22 (B3, /pricing). This
        // wizard has no STELLA picker yet, so the row can't occur here today;
        // forwarded as-is rather than dropped so it never silently vanishes.
        if (it.product === "stella") return { product: "stella" as const, plan: it.plan };
        // ARGUS joined the shared cart type 15 Nov 2026 (/pricing); same as STELLA, forwarded as-is.
        if (it.product === "argus") return { product: "argus" as const, plan: it.plan };
        // HESTIA joined the shared cart type 16 Nov 2026 (/pricing); forwarded as-is, like STELLA and ARGUS.
        if (it.product === "forge_hestia") return { product: "forge_hestia" as const, plan: it.plan };
        return {
          product: "spark" as const, volume: it.volume,
          featureAddon: it.featureAddon || null,
          leads: it.leads || null,
          ...(it.leads ? { leadsSelected: it.leadsSelected } : {}),
        };
      });

      const adminBody: Record<string, unknown> = {
        business_name: businessName,
        contact_email: contactEmail,
        contact_name: account.display_name || `${account.first_name} ${account.last_name}`.trim() || undefined,
        contact_first_name: account.first_name.trim() || undefined,
        contact_last_name: account.last_name.trim() || undefined,
        contact_phone: account.mobile || undefined,
        products: [arion, oliver, spark].filter(Boolean).map((it) => it!.product),
        arion_plan: arion?.plan,
        arion_seo: arion?.seo || undefined,
        oliver_tier: oliver?.plan,
        spark_volume: spark?.volume,
        spark_addon: spark?.featureAddon || undefined,
        wp_site_url: arion ? arionSiteUrl || undefined : undefined,
        arion_site_type: arion ? arionSiteType : undefined,
        stripe_action: customerMode === "existing" ? "link_existing" : "create_new_with_coupon",
        coupon_code: selectedCoupon?.id,
        collection_method: collectionMethod,
        billing_cycle: cycle,
        cart_items: cartItems,
        business_profile: profile,
        owner_account: account,
      };
      if (consultingPick) {
        adminBody.subscription_items = [{
          product_id: consultingPick.productId,
          unit_amount: consultingPick.unitAmount,
          interval: consultingPick.interval,
        }];
      }
      const adminResp = await post<OnboardResult & { invoice_url?: string | null }>("/admin/onboard-client", adminBody);
      setResult(adminResp);
      // Hosted invoice URL as a payment-fallback link for clients who didn't
      // pick the send_invoice path. With charge_automatically + 100%-off
      // coupon there's nothing to pay so this stays null.
      if (adminResp.invoice_url) setCheckoutUrl(adminResp.invoice_url);
      setStep(7);
      // DEFECT #248 (two-modal CIAM gap): immediately open the
      // OnboardingWizardModal in place with the newly created tenant_id.
      // Without this, the founder can finish the bootstrap wizard and close
      // it before ever opening modal #2 — which is where Save & Finish
      // fires POST /admin/onboard-client/finish-onboarding and sends the
      // CIAM welcome. Dropping straight into modal #2 closes the gap. The
      // tenant workspace navigation only happens after Save & Finish
      // (handled by handleWizardFinished below).
      if (adminResp.tenant_id) setOpenWizardTid(adminResp.tenant_id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Gates ────────────────────────────────────────────────────────────

  const canProceedStep1 = customerMode === "new" || (customerMode === "existing" && selectedExistingId !== null);
  const cartCount = cart.length + (consultingPick ? 1 : 0);
  const canProceedStep2 = cartCount > 0 && (
    !findCart("arion")
    || arionSiteType === "new_static" || arionSiteType === "new_wordpress"
    || arionSiteUrl.trim().length > 5
  );
  const canProceedStep3 = true;
  const canProceedStep4 = Boolean(
    businessName.trim().length > 1
    && contactEmail.includes("@")
    && profile.address_city.trim()
    && profile.address_state.trim()
  );
  const canProceedStep5 = account.first_name.trim().length > 0 && account.last_name.trim().length > 0;
  const canProceedStep6 = Boolean(canProceedStep1 && canProceedStep2 && canProceedStep4 && canProceedStep5);

  // Step-driven nav config — drives the IadmModal footer per step. Each step's
  // content is rendered separately as the modal body; back/continue/submit live
  // in the (sticky) modal footer so we never run off the viewport.
  const stepConfig: Record<number, {
    title: string;
    subtitle?: string;
    canNext: boolean;
    onNext?: () => void;
    nextLabel?: string;
    onBack?: () => void;
  }> = {
    1: {
      title: "New or existing client?",
      subtitle: `Step 1 of 7`,
      canNext: canProceedStep1,
      // FIX A4 (2026-06-22) — was `() => setStep(2)`. Now fetches prefill
      // from /admin/onboard-client/onboarding-progress when an existing
      // customer with a tenant_id is selected, so the founder doesn't have
      // to retype info the client already gave us.
      onNext: onContinueFromStep1,
    },
    2: {
      title: "Configure cart",
      subtitle: `Step 2 of 7 · Live OLIVER catalog. Bundle discount auto-applies (5% on 2+ platforms).`,
      canNext: canProceedStep2,
      onNext: () => setStep(3),
      onBack: () => setStep(1),
    },
    3: {
      title: "Checkout setup",
      subtitle: `Step 3 of 7 · Coupon + payment method`,
      canNext: canProceedStep3,
      onNext: () => setStep(4),
      onBack: () => setStep(2),
    },
    4: {
      title: "Business profile",
      subtitle: `Step 4 of 7 · Drives ARION region binding, WP brand swap, SPARK sender. Shared across all products.`,
      canNext: canProceedStep4,
      onNext: () => setStep(5),
      onBack: () => setStep(3),
    },
    5: {
      title: "Owner account",
      subtitle: `Step 5 of 7 · The owner identity that lands in the CIAM directory.`,
      canNext: canProceedStep5,
      onNext: () => setStep(6),
      onBack: () => setStep(4),
    },
    6: {
      title: "Review",
      subtitle: `Step 6 of 7 · Last chance before we provision.`,
      canNext: canProceedStep6,
      onNext: submit,
      nextLabel: submitting ? "Onboarding…" : "Onboard client →",
      onBack: () => setStep(5),
    },
    7: {
      title: result ? `✓ ${businessName} onboarded` : "Provisioning…",
      subtitle: `Step 7 of 7`,
      canNext: false,
    },
  };

  const cfg = stepConfig[step];

  const resetWizardState = () => {
    setStep(1); setResult(null); setCheckoutUrl(null); setCart([]); setConsultingPick(null);
    setBusinessName(""); setContactEmail(""); setSelectedCoupon(null); setCustomerMode(null);
    setError(null);
  };
  const closeWizardToList = () => {
    resetWizardState();
    setView("list");
  };

  return (
    <>
      {view === "list" && (
        <OnboardingsList
          rows={inProgress}
          loading={listLoading}
          onNew={() => setView("wizard")}
          onContinue={(t) => {
            // Open the ClientTenantModal in onboarding mode. All API calls
            // inside it scope to the client's tenant via ClientTenantContext
            // (no localStorage, no x-acting-tenant header). Audit columns
            // server-side still stamp the founder's identity.
            setClientModal({ tenantId: t.tenant_id, tenantName: t.business_name, mode: "onboarding" });
          }}
          onCancel={async (t) => {
            if (!window.confirm(`Cancel onboarding for ${t.business_name}? This will cancel all Stripe subscriptions and mark the business canceled.`)) return;
            try {
              await post("/admin/onboard-client/cancel", { tenant_id: t.tenant_id, reason: "Founder canceled from onboard-client list" });
              setInProgress((rows) => rows.filter((r) => r.tenant_id !== t.tenant_id));
            } catch (e) {
              alert(`Cancel failed: ${(e as Error).message}`);
            }
          }}
          onResendWelcome={async (t) => {
            // F-B.4: regenerate token + resend Path B welcome email for a
            // finished tenant whose client hasn't logged in yet. Updates the
            // row's welcome_sent_at + welcome_expires_at on success.
            try {
              const r = await post<{ ok: boolean; welcome?: { sent?: boolean } }>(
                "/admin/onboard-client/finish-onboarding/resend",
                { tenant_id: t.tenant_id }
              );
              const sent = !!(r as { ok?: boolean; welcome?: { sent?: boolean } })?.welcome?.sent;
              alert(sent ? `Welcome email resent to ${t.contact_email}.` : "Resend returned without confirmation: check ACS logs.");
              if (sent) {
                setInProgress((rows) => rows.map((row) => row.tenant_id === t.tenant_id
                  ? { ...row, welcome_sent_at: new Date().toISOString(), welcome_expired: false }
                  : row
                ));
              }
            } catch (e) {
              alert(`Resend failed: ${(e as Error).message}`);
            }
          }}
        />
      )}

      {/* Client tenant modal — opens via Continue on the list. All API calls
          inside it scope to the client's tenant via React context (no
          localStorage, no x-acting-tenant header).
          Task #257: after Save & Finish, redirect to the Tenant Workspace
          page so Brandon lands on the founder's "view-as-this-tenant"
          control center (not the dashboard). */}
      <OnboardingWizardModal
        open={!!clientModal}
        tenantId={clientModal?.tenantId || null}
        tenantName={clientModal?.tenantName}
        mode={clientModal?.mode || "onboarding"}
        onClose={() => setClientModal(null)}
        onFinished={() => {
          const finishedTenantId = clientModal?.tenantId;
          setClientModal(null);
          if (finishedTenantId) {
            navigate(`/app/services/consulting/tenant-workspace/${finishedTenantId}`);
          }
        }}
      />

      {/* DEFECT #248 — two-modal CIAM gap. After Step 6 submit succeeds we
          drop the founder straight into modal #2 (OnboardingWizardModal) so
          Save & Finish (which triggers POST /admin/onboard-client/finish-
          onboarding, which sends the CIAM welcome) is one flow away. We pass
          the derived cart so modal #2 doesn't flash the fabricated
          ["arion","spark","oliver"] default before prefill lands. */}
      <OnboardingWizardModal
        open={!!openWizardTid}
        tenantId={openWizardTid}
        tenantName={businessName}
        mode="onboarding"
        cart={[
          // Modal #2 has steps for ARION / SPARK / OLIVER only; STELLA (B3
          // cart type) has no post-onboarding step there.
          ...cart.map((it) => it.product).filter((p): p is "arion" | "spark" | "oliver" => p !== "stella"),
          ...(consultingPick ? (["consulting"] as const) : []),
        ]}
        onClose={() => setOpenWizardTid(null)}
        onFinished={() => {
          const finishedTenantId = openWizardTid;
          setOpenWizardTid(null);
          if (finishedTenantId) {
            navigate(`/app/services/consulting/tenant-workspace/${finishedTenantId}`);
          }
        }}
      />

    <IadmModal
      open={view === "wizard"}
      onClose={closeWizardToList}
      product="oliver"
      eyebrow={fillAgency("{agency} Consulting · Onboard Client", agencyName)}
      title={cfg.title}
      subtitle={cfg.subtitle}
      size="info"
      footer={
        step === 7 ? (
          <div className="flex justify-between w-full gap-2">
            <button
              onClick={() => {
                setStep(1); setResult(null); setCheckoutUrl(null); setCart([]); setConsultingPick(null);
                setBusinessName(""); setContactEmail(""); setSelectedCoupon(null); setCustomerMode(null);
              }}
              className="px-4 py-2 rounded-lg border border-gray-300 text-slate-700 font-semibold text-sm"
            >
              + Onboard another
            </button>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (!result?.tenant_id) { closeWizardToList(); return; }
                  try {
                    await post("/admin/onboard-client/save-step", {
                      tenant_id: result.tenant_id, step: 7,
                      state: { cart, consultingPick, businessName, contactEmail },
                      mode: "close",
                    });
                  } catch (e) { console.warn("save-step failed", e); }
                  closeWizardToList();
                }}
                className="px-4 py-2 rounded-lg border border-gray-300 text-slate-700 font-semibold text-sm"
              >
                Save &amp; Close
              </button>
              <button
                onClick={async () => {
                  if (!result?.tenant_id) return;
                  if (!window.confirm(`Send the CIAM welcome email to ${contactEmail || "the client"} now? They'll use it to sign up and start the walkthrough.`)) return;
                  try {
                    const r = await post<{ ok: boolean; welcome_email: string }>("/admin/onboard-client/finish", {
                      tenant_id: result.tenant_id, step: 7,
                      state: { cart, consultingPick, businessName, contactEmail },
                    });
                    alert(`Onboarding finished. Welcome email: ${r?.welcome_email || "queued"}`);
                  } catch (e) { alert(`Finish failed: ${(e as Error).message}`); return; }
                  closeWizardToList();
                }}
                className="px-4 py-2 rounded-lg text-white font-semibold text-sm"
                style={{ background: CORE_BLUE }}
              >
                Save &amp; Finish (send welcome)
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-between w-full">
            {cfg.onBack ? (
              <button
                onClick={cfg.onBack}
                className="px-5 py-2 rounded-lg border border-gray-300 text-slate-700 font-semibold text-sm"
              >
                ← Back
              </button>
            ) : <span />}
            {cfg.onNext && (
              <button
                onClick={cfg.onNext}
                disabled={!cfg.canNext || submitting}
                className="px-5 py-2 rounded-lg text-white font-semibold text-sm disabled:opacity-50"
                style={{ background: step === 6 ? PRODUCT_ACCENT.oliver : CORE_BLUE, color: step === 6 ? INK : "#fff" }}
              >
                {cfg.nextLabel || "Continue →"}
              </button>
            )}
          </div>
        )
      }
    >
      <div className="px-6 py-5">
      <ProgressStrip current={step} total={7} />
      {error && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {step === 1 && (
        <Step1Customer
          mode={customerMode} setMode={setCustomerMode}
          searchEmail={searchEmail} setSearchEmail={setSearchEmail}
          results={searchResults} loading={searchLoading} searchedYet={searchedYet}
          selectedId={selectedExistingId}
          // FIX A4 (2026-06-22): when a Stripe-match button is clicked, we
          // need to record BOTH the Stripe customer id (for the existing
          // submit path) AND the matched IA tenant_id (for prefill on
          // Continue). Wrap setSelectedId so the child stays dumb.
          onSelectResult={(c) => {
            setSelectedExistingId(c.id);
            setSelectedExistingTenantId(c.tenant_id || null);
          }}
          onSearch={runStripeSearch}
        />
      )}

      {step === 2 && (
        <Step2Cart
          cart={cart} upsertCart={upsertCart} removeCart={removeCart}
          cycle={cycle} setCycle={setCycle}
          arionPlans={arionPlans}
          arionSeoAddons={arionSeoAddons}
          oliverCat={oliverCat} sparkCat={sparkCat}
          consultingProducts={consultingProducts} consultingPick={consultingPick} setConsultingPick={setConsultingPick}
          consultingError={consultingError}
          loading={catLoading}
          arionSiteType={arionSiteType} setArionSiteType={setArionSiteType}
          arionSiteUrl={arionSiteUrl} setArionSiteUrl={setArionSiteUrl}
        />
      )}

      {step === 3 && (
        <Step3Checkout
          couponQuery={couponQuery} setCouponQuery={setCouponQuery}
          couponOptions={couponOptions} couponLoading={couponLoading}
          selectedCoupon={selectedCoupon} setSelectedCoupon={setSelectedCoupon}
          collectionMethod={collectionMethod} setCollectionMethod={setCollectionMethod}
          couponIs100Off={couponIs100Off}
        />
      )}

      {step === 4 && (
        <Step4BusinessProfile
          profile={profile} setProfile={setProfile}
          businessName={businessName} setBusinessName={setBusinessName}
          contactEmail={contactEmail} setContactEmail={setContactEmail}
          arionInCart={!!findCart("arion")}
          api={{ get, post }}
        />
      )}

      {step === 5 && (
        <Step5Account
          account={account} setAccount={setAccount} fallbackEmail={contactEmail}
        />
      )}

      {step === 6 && (
        <Step6Review
          cart={cart} consultingPick={consultingPick} cycle={cycle}
          profile={profile} account={account}
          businessName={businessName} contactEmail={contactEmail}
          coupon={selectedCoupon} customerMode={customerMode}
          collectionMethod={collectionMethod}
        />
      )}

      {step === 7 && result && (
        <Step7Progress
          result={result}
          checkoutUrl={checkoutUrl}
          businessName={businessName}
          contactEmail={contactEmail}
          cart={cart}
          consultingPick={consultingPick}
          onSendLink={async () => {
            if (!checkoutUrl || !result?.tenant_id) return;
            try {
              await post("/admin/onboard-client/send-payment-link", {
                tenant_id: result.tenant_id,
                contact_email: contactEmail,
                checkout_url: checkoutUrl,
                business_name: businessName,
              });
              return true;
            } catch (e) {
              setError((e as Error).message);
              return false;
            }
          }}
          onClose={closeWizardToList}
        />
      )}
      {/* F-258 — Persistent help footer on every step. Mirrors the bottom-of-page
          tagline planned for self-serve onboarding so the founder wizard reads
          the same way the public-facing one will. */}
      <div className="mt-6 pt-4 border-t border-slate-200 text-center text-[11px] text-slate-500">
        Need help? <a href={IA_CONSULTING_BOOKING_URL} target="_blank" rel="noreferrer"
          className="font-semibold underline" style={{ color: CORE_BLUE }}>
          {fillAgency("Book a consultation with {agency} today →", agencyName)}
        </a>
      </div>
      </div>
    </IadmModal>
    </>
  );
}

// ─── Lifecycle pill (F-LIFE.2) ──────────────────────────────────────────
//
// Visual status for each row on the Onboard Client list. Built from
// /admin/onboard-client/in-progress lifecycle_status (which the backend
// derives from finished_at + onboarded_by_founder + client_first_login_at).
// Falls back to the legacy Incomplete/Stripe-status pill if lifecycle data
// is unavailable (e.g. a Path A tenant with no onboarding row).
function LifecyclePill({ row, fallbackIncomplete, fallbackStatus }: {
  row: InProgressOnboarding;
  fallbackIncomplete: boolean;
  fallbackStatus: string;
}) {
  if (row.lifecycle_status === "client_active") {
    return <Pill bg="bg-emerald-100" text="text-emerald-800" label="✓ Client active" tip={row.client_first_login_at ? `Client first logged in ${new Date(row.client_first_login_at).toLocaleString()}` : undefined} />;
  }
  if (row.lifecycle_status === "waiting_on_client") {
    const tipBits: string[] = [];
    if (row.welcome_sent_at) tipBits.push(`Welcome sent ${new Date(row.welcome_sent_at).toLocaleString()}`);
    if (row.welcome_expired) tipBits.push("Activation link expired: Resend will rotate it");
    else if (row.welcome_expires_at) tipBits.push(`Link expires ${new Date(row.welcome_expires_at).toLocaleString()}`);
    return <Pill bg={row.welcome_expired ? "bg-amber-200" : "bg-amber-100"} text="text-amber-900" label={row.welcome_expired ? "⏳ Link expired" : "⏳ Waiting on client"} tip={tipBits.join(" · ") || undefined} />;
  }
  if (row.lifecycle_status === "finished") {
    return <Pill bg="bg-sky-100" text="text-sky-800" label="✓ Finished" />;
  }
  if (row.lifecycle_status === "in_progress" && row.onboarded_by_founder !== undefined) {
    return <Pill bg="bg-slate-100" text="text-slate-700" label="In progress" />;
  }
  // Fallback (no onboarding row at all — Path A tenant before they reached the modal)
  return (
    <Pill
      bg={fallbackIncomplete ? "bg-amber-100" : fallbackStatus === "active" ? "bg-emerald-100" : "bg-slate-100"}
      text={fallbackIncomplete ? "text-amber-700" : fallbackStatus === "active" ? "text-emerald-700" : "text-slate-600"}
      label={fallbackIncomplete ? "Incomplete" : fallbackStatus}
    />
  );
}

function Pill({ bg, text, label, tip }: { bg: string; text: string; label: string; tip?: string }) {
  return (
    <span
      title={tip}
      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${bg} ${text}`}
    >
      {label}
    </span>
  );
}

// ─── Landing page list of in-progress onboardings ────────────────────────

function OnboardingsList({ rows, loading, onNew, onCancel, onContinue, onResendWelcome }: {
  rows: InProgressOnboarding[];
  loading: boolean;
  onNew: () => void;
  onCancel: (tenant: InProgressOnboarding) => void;
  onContinue: (tenant: InProgressOnboarding) => void;
  onResendWelcome: (tenant: InProgressOnboarding) => void;
}) {
  // DEFECT #342 (2026-07-01): Path A/B filter chips removed. Onboard Client
  // is founder-path (Path B) only per Delta / SCOPE_WORKING.md 2026-06-25.
  // Self-serve (Path A) tenants live elsewhere (Consulting Clients page).
  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: INK }}>Onboard Client</h1>
          <p className="text-xs text-slate-500 mt-1">Recent onboardings + resume any in-progress flow.</p>
        </div>
        <button onClick={onNew}
          className="px-5 py-2.5 rounded-lg text-white font-semibold text-sm"
          style={{ background: CORE_BLUE }}
        >
          + New onboarding
        </button>
      </div>

      {/* DEFECT #342: Path A/B filter chips removed — founder path only. */}

      {loading ? (
        <div className="text-center text-sm text-slate-500 py-12">Loading onboardings…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-10 text-center bg-slate-50">
          <div className="text-sm font-semibold text-slate-700">No recent onboardings</div>
          <div className="text-xs text-slate-500 mt-1">Click "New onboarding" to start one.</div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Business</th>
                <th className="text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Contact</th>
                <th className="text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Location</th>
                <th className="text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Stripe</th>
                <th className="text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Status</th>
                <th className="text-right text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Created</th>
                <th className="text-right text-[10px] font-bold uppercase tracking-wide text-slate-500 px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const needsCustomer = r.needs_attention.no_stripe_customer;
                const needsSub = r.needs_attention.no_stripe_subscription;
                const incomplete = needsCustomer || needsSub;
                return (
                  <tr key={r.tenant_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{r.business_name}</div>
                      <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5">
                        <span>{r.tenant_id.slice(0, 8)}…</span>
                        {/* DEFECT #342: Path A row branch removed — this page
                            is founder-path only. Kept "via wizard" pill for
                            provenance clarity on Path B rows. */}
                        {r.onboarded_by_founder && (
                          <span
                            title={r.onboarded_by_user_id ? `Onboarded via founder wizard by user ${r.onboarded_by_user_id.slice(0, 8)}…` : "Onboarded via founder wizard"}
                            className="inline-block px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide bg-indigo-100 text-indigo-700"
                          >
                            via wizard
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{r.contact_email}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {r.city ? `${r.city}, ${r.state_province}` : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className={needsCustomer ? "text-rose-600" : "text-emerald-700"}>
                          {needsCustomer ? "✗ No customer" : "✓ Customer"}
                        </span>
                        <span className={needsSub ? "text-rose-600" : "text-emerald-700"}>
                          {needsSub ? "✗ No subscription" : "✓ Subscription"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <LifecyclePill row={r} fallbackIncomplete={incomplete} fallbackStatus={r.status} />
                    </td>
                    <td className="px-4 py-3 text-[10px] text-slate-500 text-right whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {/* 2026-07-31 — Copy the client's registration link.
                          Deterministic and NON-EXPIRING: AppGate turns
                          ?welcome=1 into the branded CIAM create-account page
                          with the email pre-filled. Access is granted by the
                          pending core.tenant_invitations row (this exact email
                          + tenant), and Entra emails a one-time code before
                          creating the account — so the link itself is not a
                          secret. Always available so the founder never has to
                          regenerate an expiring token again.
                          See overnight-report/CLIENT_PORTAL_LOGIN_SOP.md. */}
                      {r.contact_email && (
                        <button
                          onClick={async () => {
                            const link = `${window.location.origin}/app?welcome=1&prefill_email=${encodeURIComponent(r.contact_email)}`;
                            try {
                              await navigator.clipboard.writeText(link);
                              alert(`Registration link copied: send it to ${r.contact_email}:\n\n${link}\n\nIt never expires. They set their own password; we never see it.`);
                            } catch {
                              // Clipboard blocked (permissions/insecure ctx) —
                              // prompt() lets the founder copy it manually.
                              window.prompt(`Registration link for ${r.contact_email} (never expires):`, link);
                            }
                          }}
                          title="Copy the non-expiring registration link for this client"
                          className="text-[11px] font-semibold text-slate-700 px-3 py-1 rounded-md mr-1 border border-slate-300 hover:bg-slate-50"
                        >
                          Copy link
                        </button>
                      )}
                      {r.can_resend_welcome && (
                        <button onClick={() => onResendWelcome(r)}
                          title={r.welcome_expired ? "Welcome link expired: send a new one" : "Send another activation email"}
                          className="text-[11px] font-semibold text-white px-3 py-1 rounded-md mr-1"
                          style={{ background: r.welcome_expired ? "#b45309" : "#6366f1" }}
                        >
                          {r.welcome_expired ? "Resend (expired)" : "Resend welcome"}
                        </button>
                      )}
                      <button onClick={() => onContinue(r)}
                        className="text-[11px] font-semibold text-white px-3 py-1 rounded-md mr-1"
                        style={{ background: CORE_BLUE }}
                      >Continue</button>
                      <button onClick={() => onCancel(r)}
                        className="text-[11px] font-semibold text-rose-700 hover:text-rose-900 px-3 py-1 rounded-md border border-rose-300"
                      >Cancel</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────

function ProgressStrip({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className={`h-1 flex-1 rounded ${i + 1 <= current ? "" : "bg-gray-200"}`}
          style={i + 1 <= current ? { background: ACCENT } : {}}
        />
      ))}
    </div>
  );
}

// StepShell — content wrapper only. Title/subtitle live in the modal header;
// navigation lives in the modal footer. This just provides consistent spacing.
function StepShell({ children }: { children: React.ReactNode }) {
  return <div className="space-y-4">{children}</div>;
}

function Field({ label, value, onChange, type = "text", placeholder, required, hint, tip }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean; hint?: string;
  /** Inline help-tip (?) shown next to the label. For longer / contextual explanations. */
  tip?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        {label}{required && <span className="text-rose-500"> *</span>}
        {tip && <InfoTip text={tip} />}
      </label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
      {hint && <div className="text-[10px] text-slate-500 mt-1">{hint}</div>}
    </div>
  );
}

// ─── Step 1 — Customer mode ──────────────────────────────────────────────

function Step1Customer({ mode, setMode, searchEmail, setSearchEmail, results, loading, searchedYet, selectedId, onSelectResult, onSearch }: {
  mode: CustomerMode | null; setMode: (m: CustomerMode) => void;
  searchEmail: string; setSearchEmail: (v: string) => void;
  results: StripeCustomerMatch[] | null; loading: boolean; searchedYet: boolean;
  selectedId: string | null;
  // FIX A4 — pass the full match (not just id) so the parent can also
  // capture tenant_id and prefill on Continue.
  onSelectResult: (c: StripeCustomerMatch) => void;
  onSearch: () => void;
}) {
  return (
    <StepShell>
      <p className="text-xs text-slate-500">Existing = already has a Stripe customer record (we'll link the new business to them).</p>
      <div className="grid grid-cols-2 gap-3">
        <ModeCard active={mode === "new"} onClick={() => setMode("new")} title="New" desc="Brand new client. We'll create a Stripe customer + send onboarding link." />
        <ModeCard active={mode === "existing"} onClick={() => setMode("existing")} title="Existing" desc="Already in Stripe. We'll link a new business to the existing customer record." />
      </div>
      {mode === "existing" && (
        <div className="space-y-2 mt-4 p-4 bg-slate-50 rounded-xl">
          <div className="flex gap-2">
            <input type="email" value={searchEmail} onChange={(e) => setSearchEmail(e.target.value)}
              placeholder="search by email…"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <button onClick={onSearch} disabled={!searchEmail.includes("@") || loading}
              className="px-4 py-2 rounded-lg text-white font-semibold text-sm disabled:opacity-50"
              style={{ background: INK }}
            >
              {loading ? "Searching…" : "Search Stripe"}
            </button>
          </div>
          {searchedYet && results && results.length === 0 && (
            <div className="text-xs text-rose-600">No Stripe customers found for that email.</div>
          )}
          {results && results.length > 0 && (
            <div className="space-y-1">
              {results.map((c) => (
                <button key={c.id} onClick={() => onSelectResult(c)}
                  className={`w-full text-left p-3 rounded-lg border-2 ${selectedId === c.id ? "bg-white" : "border-slate-200 bg-white hover:border-slate-300"}`}
                  style={selectedId === c.id ? { borderColor: ACCENT } : {}}
                >
                  <div className="text-sm font-semibold">{c.name || "(no name)"} · {c.email}</div>
                  <div className="text-[10px] text-slate-500">
                    {c.id} · {(c.subscriptions || []).length} active subs
                    {c.tenant_id ? ` · business ${c.tenant_id.slice(0, 8)}…` : ` · no ${BRAND.platformShortName} business yet`}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </StepShell>
  );
}

function ModeCard({ active, onClick, title, desc }: { active: boolean; onClick: () => void; title: string; desc: string }) {
  return (
    <button onClick={onClick}
      className={`p-5 rounded-xl border-2 text-left ${active ? "bg-white shadow-md" : "border-gray-200 bg-white hover:border-gray-300"}`}
      style={active ? { borderColor: ACCENT } : {}}
    >
      <div className="text-lg font-bold" style={{ color: INK }}>{title}</div>
      <div className="text-xs text-slate-500 mt-1">{desc}</div>
    </button>
  );
}

// ─── Step 2 — Catalog-driven cart ────────────────────────────────────────

function Step2Cart({ cart, upsertCart, removeCart, cycle, setCycle, arionPlans, arionSeoAddons, oliverCat, sparkCat, consultingProducts, consultingPick, setConsultingPick, consultingError, loading, arionSiteType, setArionSiteType, arionSiteUrl, setArionSiteUrl }: {
  cart: CartItem[];
  upsertCart: (it: CartItem) => void;
  removeCart: (p: CartItem["product"]) => void;
  cycle: BillingCycle; setCycle: (c: BillingCycle) => void;
  arionPlans: PlanCatalogEntry[];
  arionSeoAddons: Record<string, ArionSeoAddonEntry>;
  oliverCat: SignupCatalog | null;
  sparkCat: SignupCatalog | null;
  consultingProducts: ConsultingProduct[] | null;
  consultingPick: ConsultingPick | null;
  setConsultingPick: (p: ConsultingPick | null) => void;
  consultingError: string | null;
  loading: boolean;
  arionSiteType: ArionSiteType; setArionSiteType: (t: ArionSiteType) => void;
  arionSiteUrl: string; setArionSiteUrl: (v: string) => void;
}) {
  const arionInCart = cart.find((it) => it.product === "arion") as Extract<CartItem, { product: "arion" }> | undefined;
  const oliverInCart = cart.find((it) => it.product === "oliver") as Extract<CartItem, { product: "oliver" }> | undefined;
  const sparkInCart = cart.find((it) => it.product === "spark") as Extract<CartItem, { product: "spark" }> | undefined;
  const bundle = bundleDiscountPercent(cart);

  if (loading) return <StepShell><div className="text-center text-gray-500 py-12">Loading catalog from OLIVER Products &amp; Services…</div></StepShell>;

  return (
    <StepShell>
      {/* Billing cycle toggle */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-xs font-semibold text-slate-700">Billing cycle:</span>
        <div className="inline-flex rounded-full bg-gray-100 p-1">
          <button onClick={() => setCycle("monthly")} className={`px-4 py-1.5 rounded-full text-xs font-medium ${cycle === "monthly" ? "bg-white shadow text-gray-900" : "text-gray-600"}`}>Monthly</button>
          <button onClick={() => setCycle("annual")} className={`px-4 py-1.5 rounded-full text-xs font-medium ${cycle === "annual" ? "bg-white shadow text-gray-900" : "text-gray-600"}`}>Annual <span className="text-[#EF6C33] ml-0.5">save 10%</span></button>
        </div>
        {bundle > 0 && (
          <span className="ml-auto inline-block rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-1 text-[10px] font-bold uppercase">
            Bundle −{bundle}%
          </span>
        )}
      </div>

      {/* ARION — driven by fetchPlanCatalog('arion') */}
      <ProductSection title="ARION" tagline="AI-built websites + SEO automation" inCart={!!arionInCart} onRemove={() => removeCart("arion")}>
        {arionPlans.length === 0 ? (
          <div className="text-xs text-amber-600">ARION plans not available: check arion-api /onboarding/checkout/catalog.</div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {arionPlans.map((p) => {
                const active = arionInCart?.plan === p.key;
                // catalog returns monthly_usd + annual_per_month_usd.
                // For annual mode, show the FULL annual cost with /yr label.
                const price = cycle === "annual"
                  ? (p.pricing.annual_per_month_usd ?? 0) * 12
                  : (p.pricing.monthly_usd ?? 0);
                return (
                  <button key={p.key}
                    onClick={() => upsertCart({ product: "arion", plan: p.key, seo: arionInCart?.seo || "" })}
                    className={`p-3 rounded-lg border-2 text-left text-xs ${active ? "bg-white shadow" : "border-slate-200 bg-white hover:border-slate-300"}`}
                    style={active ? { borderColor: ACCENT } : {}}
                  >
                    <div className="font-bold uppercase tracking-wide text-slate-500 text-[10px]">{p.name}</div>
                    <div className="text-base font-bold text-slate-900 mt-1">{money(price)}<span className="text-[10px] font-normal text-slate-500">/{cycle === "annual" ? "yr" : "mo"}</span></div>
                  </button>
                );
              })}
            </div>
            {arionInCart && (
              <>
                {/* SEO add-on — prices come from fetchArionSeoAddons() which
                    pulls the live Stripe catalog. Never hardcode (per the
                    Never-Hardcode-Prices rule and #250 fix). Cycle-aware:
                    show /mo for monthly, /yr for annual. */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">SEO add-on (optional)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(() => {
                      const order: Array<"" | "essentials" | "growth" | "authority"> = ["", "essentials", "growth", "authority"];
                      const labelOf: Record<string, string> = { "": "None", essentials: "Essentials", growth: "Growth", authority: "Authority" };
                      return order.map((key) => {
                        const entry = key ? arionSeoAddons[key] : null;
                        const monthly = entry?.pricing?.monthly_usd ?? null;
                        const annualMo = entry?.pricing?.annual_per_month_usd ?? null;
                        const annualYr = entry?.pricing?.annual_usd ?? null;
                        const price = !key
                          ? null
                          : cycle === "annual"
                            ? (annualYr != null ? annualYr : (annualMo != null ? annualMo * 12 : null))
                            : monthly;
                        const priceLabel = !key
                          ? "—"
                          : price == null
                            ? "—"
                            : cycle === "annual"
                              ? `${money(price)}/yr`
                              : `${money(price)}/mo`;
                        const active = arionInCart.seo === key || (!arionInCart.seo && key === "");
                        return (
                          <button key={key || "none"}
                            onClick={() => upsertCart({ product: "arion", plan: arionInCart.plan, seo: key })}
                            className={`p-2 rounded-lg border-2 text-xs text-left ${active ? "bg-white shadow" : "border-slate-200 bg-white hover:border-slate-300"}`}
                            style={active ? { borderColor: "#38BDF8" } : {}}
                          >
                            <div className="font-bold text-slate-900 text-[11px]">{labelOf[key]}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{priceLabel}</div>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
                {/* Site type */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Site type</label>
                  <select value={arionSiteType} onChange={(e) => setArionSiteType(e.target.value as ArionSiteType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white">
                    <option value="new_static">New website (Fast, recommended)</option>
                    <option value="new_wordpress">New website (WordPress)</option>
                    <option value="existing">Their existing WordPress site</option>
                    <option value="migrate" disabled>Move a site from elsewhere (coming next)</option>
                  </select>
                </div>
                {(arionSiteType === "new_static" || arionSiteType === "new_wordpress") && (
                  <p className="text-[11px] text-slate-500">After the cart, the onboarding builds the website: the same steps as a business buying ARION, filled in from the client's Business Profile and Brand kit.</p>
                )}
                {arionSiteType === "existing" && (
                  <Field label="WordPress site URL" required value={arionSiteUrl} onChange={setArionSiteUrl} placeholder="https://example.com" />
                )}
              </>
            )}
          </div>
        )}
      </ProductSection>

      {/* OLIVER — driven by fetchSignupCatalog('oliver') */}
      <ProductSection title="OLIVER" tagline="Field service + jobs + invoicing" inCart={!!oliverInCart} onRemove={() => removeCart("oliver")}>
        {!oliverCat?.plans || oliverCat.plans.length === 0 ? (
          <div className="text-xs text-amber-600">OLIVER plans not available: Stripe prices not configured.</div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {oliverCat.plans.map((p) => {
              const active = oliverInCart?.plan === p.key;
              // GOTCHA: fetchSignupCatalog returns monthly_usd which is
              // MISNAMED — in annual mode it's the FULL annual price (Stripe
              // unit_amount / 100 of the year-interval row, NOT divided by 12).
              // So display monthly_usd directly in both modes.
              const displayPrice = p.monthly_usd;
              return (
                <button key={p.key}
                  onClick={() => upsertCart({ product: "oliver", plan: p.key })}
                  className={`p-3 rounded-lg border-2 text-left text-xs ${active ? "bg-white shadow" : "border-slate-200 bg-white hover:border-slate-300"}`}
                  style={active ? { borderColor: ACCENT } : {}}
                >
                  <div className="font-bold uppercase tracking-wide text-slate-500 text-[10px]">{p.name}</div>
                  {displayPrice === 0
                    ? <div className="text-base font-bold text-slate-900 mt-1">Free</div>
                    : <div className="text-base font-bold text-slate-900 mt-1">{money(displayPrice)}<span className="text-[10px] font-normal text-slate-500">/{cycle === "annual" ? "yr" : "mo"}</span></div>}
                </button>
              );
            })}
          </div>
        )}
      </ProductSection>

      {/* SPARK — driven by fetchSignupCatalog('spark') */}
      <ProductSection title="SPARK" tagline="CRM + email marketing + Lead Gen add-on" inCart={!!sparkInCart} onRemove={() => removeCart("spark")}>
        <SparkPicker cat={sparkCat} item={sparkInCart} upsert={(it) => upsertCart(it)} cycle={cycle} />
      </ProductSection>

      {/* Consulting — founder-only, separate from /pricing */}
      <ProductSection title="Consulting" tagline="Retainer engagements: sourced from OLIVER service offerings. Founder picks engagement; price overridable per business. Cycle toggle above changes the default."
        inCart={!!consultingPick} onRemove={() => setConsultingPick(null)}>
        {!consultingProducts || consultingProducts.length === 0 ? (
          <div className="text-xs space-y-1">
            <div className="text-amber-700 font-semibold">No consulting offerings returned.</div>
            {consultingError ? (
              <div className="text-rose-600">Endpoint error: <code className="text-[11px]">{consultingError}</code></div>
            ) : (
              <div className="text-slate-600">
                Endpoint returned an empty list. Make sure OLIVER has offerings under the founder business
                whose name starts with "Build Your" or contains "Consulting", and that they're set to is_active.
              </div>
            )}
            <div className="text-[10px] text-slate-500 mt-2">
              Debug: open browser devtools → Network tab → look at <code>/admin/onboard-client/consulting-products</code> response.
            </div>
          </div>
        ) : (
          <ConsultingPicker products={consultingProducts} pick={consultingPick} setPick={setConsultingPick} cycle={cycle} />
        )}
      </ProductSection>
    </StepShell>
  );
}

function ProductSection({ title, tagline, inCart, onRemove, children }: {
  title: string; tagline: string; inCart: boolean; onRemove: () => void; children: React.ReactNode;
}) {
  return (
    <div className={`rounded-xl border-2 p-4 ${inCart ? "" : "border-slate-200"}`} style={inCart ? { borderColor: ACCENT } : {}}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-base font-bold" style={{ color: INK }}>{title}</div>
          <div className="text-xs text-slate-500">{tagline}</div>
        </div>
        {inCart && (
          <button onClick={onRemove} className="text-[11px] text-rose-600 hover:text-rose-700 underline">Remove</button>
        )}
      </div>
      {children}
    </div>
  );
}

function SparkPicker({ cat, item, upsert, cycle }: {
  cat: SignupCatalog | null;
  item: Extract<CartItem, { product: "spark" }> | undefined;
  upsert: (it: CartItem) => void;
  cycle: BillingCycle;
}) {
  // GOTCHA: catalog's monthly_usd is misnamed — in annual mode it's the
  // FULL annual price (Stripe year-interval unit_amount / 100). Show it
  // as-is with /yr label. Do NOT multiply by 12.
  const unitLabel = cycle === "annual" ? "yr" : "mo";
  const volumes = cat?.volumes || [];
  const currentVolume = item?.volume || volumes[0]?.volume || "";
  const volIndex = Math.max(0, volumes.findIndex((v) => v.volume === currentVolume));
  const currentVol = volumes[volIndex];
  const leadsMeta = item?.leads && cat?.leads ? cat.leads[item.leads] : null;
  const leadsCount = item?.leadsSelected ?? (leadsMeta?.included || 0);

  const setItem = (patch: Partial<Extract<CartItem, { product: "spark" }>>) => {
    upsert({
      product: "spark",
      volume: currentVolume,
      featureAddon: "",
      leads: "",
      ...(item || {}),
      ...patch,
    } as CartItem);
  };

  if (volumes.length === 0) {
    return <div className="text-xs text-amber-600">SPARK volumes not available: Stripe prices not configured.</div>;
  }

  // 2026-07-10 fix: SPARK is NOT in the cart until the founder explicitly adds
  // it. Previously the slider rendered a default 5k / "Standard included" view
  // even when SPARK was absent from the cart, so founders thought SPARK was
  // included when it never got provisioned. Require an explicit add (mirrors
  // OLIVER's tier-click), THEN show the volume/feature picker.
  if (!item) {
    return (
      <button
        type="button"
        onClick={() => setItem({})}
        className="w-full rounded-lg border-2 border-dashed border-slate-300 py-3 text-sm font-semibold text-slate-600 hover:border-[#EF6C33] hover:text-[#EF6C33]"
      >
        + Add SPARK
      </button>
    );
  }

  return (
    <div className="space-y-3">
      {/* Volume slider */}
      <div>
        <div className="flex items-baseline gap-3 mb-1">
          <span className="text-xl font-bold text-slate-900">{currentVolume}</span>
          <span className="text-xs text-slate-500">emails/mo</span>
          <span className="ml-auto text-lg font-bold text-[#EF6C33]">{money(currentVol?.monthly_usd || 0)}<span className="text-[10px] font-normal text-slate-500">/{unitLabel}</span></span>
        </div>
        <input type="range" min={0} max={volumes.length - 1} step={1} value={volIndex}
          onChange={(e) => setItem({ volume: volumes[Number(e.target.value)].volume })}
          className="w-full accent-[#EF6C33]" />
        <div className="flex justify-between text-[9px] text-slate-400 mt-0.5 px-0.5">
          {volumes.map((v) => <span key={v.volume} className={v.volume === currentVolume ? "font-bold text-[#EF6C33]" : ""}>{v.volume}</span>)}
        </div>
      </div>

      {/* Feature add-on */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Feature add-on</label>
        <div className="grid grid-cols-3 gap-2">
          {(["", "pro", "business"] as const).map((k) => {
            const meta = k ? cat?.featureAddons?.[k] : null;
            const active = (item?.featureAddon || "") === k;
            const disabled = k !== "" && !meta;
            return (
              <button key={k || "std"} disabled={disabled}
                onClick={() => !disabled && setItem({ featureAddon: k })}
                className={`p-2 rounded-lg border-2 text-xs ${active ? "bg-white shadow" : "border-slate-200 bg-white hover:border-slate-300"} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                style={active ? { borderColor: ACCENT } : {}}
              >
                <div className="font-bold uppercase tracking-wide text-slate-500 text-[10px]">{k === "" ? "Standard" : k}</div>
                <div className="text-xs text-slate-900 mt-0.5">{k === "" ? "Included" : meta ? `+${money(meta.monthly_usd)}/${unitLabel}` : "—"}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lead Gen */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Lead Generation (optional)</label>
        <select value={item?.leads || ""}
          onChange={(e) => setItem({ leads: e.target.value as "" | "essentials" | "growth" | "authority", leadsSelected: 0 })}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white">
          <option value="">No lead generation</option>
          {Object.entries(cat?.leads || {}).map(([k, v]) => (
            <option key={k} value={k}>{v.name} — {money(v.monthly_usd)}/{unitLabel} (incl. {v.included} leads)</option>
          ))}
        </select>
        {leadsMeta && (
          <div className="mt-2">
            <label className="block text-[10px] text-slate-600 mb-1">
              Leads/mo: <strong>{leadsCount}</strong>
              {" "}(incl. {leadsMeta.included}; +{money(leadsMeta.addon_unit_usd || 0)} per {leadsMeta.increment})
            </label>
            <input type="range"
              min={leadsMeta.included}
              max={leadsMeta.included + leadsMeta.increment * 40}
              step={leadsMeta.increment}
              value={leadsCount}
              onChange={(e) => setItem({ leadsSelected: Number(e.target.value) })}
              className="w-full accent-[#EF6C33]" />
          </div>
        )}
      </div>
    </div>
  );
}

function ConsultingPicker({ products, pick, setPick, cycle }: {
  products: ConsultingProduct[];
  pick: ConsultingPick | null;
  setPick: (p: ConsultingPick | null) => void;
  cycle: BillingCycle;
}) {
  // Click a product card → instantly add to cart with the cycle-appropriate
  // default price (monthly or annual). Mirrors ARION/OLIVER pickers —
  // implicit add, not explicit "Add to cart" button. Interval + price edit
  // inline and auto-save.
  const defaultInterval: "month" | "year" = cycle === "annual" ? "year" : "month";
  const selectProduct = (p: ConsultingProduct, interval: "month" | "year" = defaultInterval) => {
    const defaultPrice = p.prices.find((pr) => pr.interval === interval)
      ?? p.prices.find((pr) => pr.interval === "month")
      ?? p.prices[0];
    setPick({
      productId: p.product_id,
      productName: p.name,
      interval,
      unitAmount: defaultPrice?.unit_amount ?? 0,
    });
  };

  // When the cycle toggle changes globally, re-sync any existing pick to the
  // new interval's catalog price so the user sees the right default.
  useEffect(() => {
    if (!pick) return;
    const prod = products.find((p) => p.product_id === pick.productId);
    if (!prod) return;
    if (pick.interval !== defaultInterval) {
      const newDefault = prod.prices.find((pr) => pr.interval === defaultInterval);
      if (newDefault) {
        setPick({ ...pick, interval: defaultInterval, unitAmount: newDefault.unit_amount });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle]);

  const updateInterval = (newInterval: "month" | "year") => {
    if (!pick) return;
    const prod = products.find((p) => p.product_id === pick.productId);
    if (!prod) return;
    const defaultPrice = prod.prices.find((pr) => pr.interval === newInterval);
    setPick({
      ...pick,
      interval: newInterval,
      // Pull the catalog default for the new interval so the price input
      // reflects what's actually configured in OLIVER for monthly vs annual.
      unitAmount: defaultPrice?.unit_amount ?? pick.unitAmount,
    });
  };

  const updateAmount = (newCents: number) => {
    if (!pick) return;
    setPick({ ...pick, unitAmount: newCents });
  };

  const activeProd = pick ? products.find((p) => p.product_id === pick.productId) : null;
  const catalogPriceForInterval = activeProd?.prices.find((pr) => pr.interval === pick?.interval);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {products.map((p) => {
          const active = pick?.productId === p.product_id;
          // Card shows the cycle-appropriate price so the toggle is visible.
          const displayPrice = p.prices.find((pr) => pr.interval === defaultInterval)
            ?? p.prices.find((pr) => pr.interval === "month")
            ?? p.prices[0];
          const unitLabel = displayPrice?.interval === "year" ? "yr" : "mo";
          return (
            <button key={p.product_id}
              onClick={() => selectProduct(p)}
              className={`p-3 rounded-lg border-2 text-left ${active ? "bg-white shadow" : "border-slate-200 bg-white hover:border-slate-300"}`}
              style={active ? { borderColor: ACCENT } : {}}
            >
              <div className="font-bold text-slate-900 text-[11px]">{p.name}</div>
              <div className="text-[10px] text-slate-500 mt-1">
                {displayPrice ? `from ${money(displayPrice.unit_amount / 100)}/${unitLabel}` : "price TBD"}
              </div>
            </button>
          );
        })}
      </div>

      {pick && activeProd && (
        <div className="space-y-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-[11px] font-semibold text-slate-700">
            Configuring: <span style={{ color: ACCENT }}>{pick.productName}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Billing interval</label>
              <select value={pick.interval} onChange={(e) => updateInterval(e.target.value as "month" | "year")}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white">
                <option value="month">Monthly</option>
                <option value="year">Annual</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Price (this business only): USD
              </label>
              <input type="number" min={0} step={0.01} value={(pick.unitAmount / 100).toFixed(2)}
                onChange={(e) => updateAmount(Math.round(parseFloat(e.target.value || "0") * 100))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <div className="text-[10px] text-slate-500 mt-0.5">
                OLIVER default: {catalogPriceForInterval ? money(catalogPriceForInterval.unit_amount / 100) : "—"}/{pick.interval === "month" ? "mo" : "yr"}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Step 3 — Coupon + payment method ────────────────────────────────────

function Step3Checkout({ couponQuery, setCouponQuery, couponOptions, couponLoading, selectedCoupon, setSelectedCoupon, collectionMethod, setCollectionMethod, couponIs100Off }: {
  couponQuery: string; setCouponQuery: (v: string) => void;
  couponOptions: CouponOption[]; couponLoading: boolean;
  selectedCoupon: CouponOption | null; setSelectedCoupon: (c: CouponOption | null) => void;
  collectionMethod: "charge_automatically" | "send_invoice"; setCollectionMethod: (m: "charge_automatically" | "send_invoice") => void;
  couponIs100Off: boolean;
}) {
  return (
    <StepShell>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Coupon (optional)</label>
        <input type="text" value={couponQuery} onChange={(e) => setCouponQuery(e.target.value)}
          placeholder="Search by code or name…"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        {couponLoading && <div className="text-[10px] text-slate-500 mt-1">Searching…</div>}
        {couponOptions.length > 0 && (
          <div className="mt-2 space-y-1 max-h-48 overflow-auto">
            {couponOptions.map((c) => (
              <button key={c.id} onClick={() => { setSelectedCoupon(c); setCouponQuery(c.name || c.id); }}
                className={`w-full text-left p-2 rounded-lg border-2 ${selectedCoupon?.id === c.id ? "bg-white" : "border-slate-200 bg-white hover:border-slate-300"}`}
                style={selectedCoupon?.id === c.id ? { borderColor: ACCENT } : {}}
              >
                {/* 2026-06-20 — Brandon: "what is kgzALoKz?" Answer: it's
                    Stripe's auto-generated Coupon ID — internal plumbing,
                    not the customer-facing code. Display priority now:
                    name (the human label) > customer-facing code > ID
                    (last-resort, mono small). */}
                <div className="text-sm font-semibold text-slate-900">
                  {c.name || (c as { customer_facing_code?: string }).customer_facing_code || c.id}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {c.percent_off != null ? `${c.percent_off}% off` : `$${(c.amount_off ?? 0) / 100} off`}
                  {" · "}{c.duration === "forever" ? "forever" : c.duration === "once" ? "once" : `${c.duration_in_months} months`}
                  {(c as { customer_facing_code?: string }).customer_facing_code && (
                    <> · code <span className="font-mono text-slate-700">{(c as { customer_facing_code?: string }).customer_facing_code}</span></>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
        {selectedCoupon && (
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="text-emerald-600 font-semibold">
              ✓ {selectedCoupon.name || (selectedCoupon as { customer_facing_code?: string }).customer_facing_code || selectedCoupon.id}
            </span>
            <button onClick={() => { setSelectedCoupon(null); setCouponQuery(""); }} className="text-rose-500 underline">remove</button>
          </div>
        )}
      </div>

      <div className="mt-6">
        <label className="block text-xs font-semibold text-slate-700 mb-2">Payment method</label>
        {/* DEFECT #248: 100%-off coupon guard. A Stripe Checkout URL for a
            $0 charge dead-ends, so lock the picker to `send_invoice` and
            surface why. */}
        {couponIs100Off && (
          <div className="mb-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            This coupon is 100% off: no card required, no Stripe Checkout URL will be created.
          </div>
        )}
        <div className="space-y-2">
          <PaymentChoice active={collectionMethod === "charge_automatically"}
            onClick={() => { if (!couponIs100Off) setCollectionMethod("charge_automatically"); }}
            disabled={couponIs100Off}
            title="Charge automatically (Stripe Checkout link)"
            desc="Stripe Checkout URL is generated. Client clicks it, enters card, card stays on file for recurring billing." />
          <PaymentChoice active={collectionMethod === "send_invoice"}
            onClick={() => setCollectionMethod("send_invoice")}
            title="Send invoice"
            desc="Stripe emails an invoice. Useful when payment is happening offline or coupon covers full amount." />
        </div>
      </div>
    </StepShell>
  );
}

function PaymentChoice({ active, onClick, title, desc, disabled }: { active: boolean; onClick: () => void; title: string; desc: string; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`w-full text-left p-4 rounded-xl border-2 ${active ? "bg-white" : "border-slate-200 bg-white hover:border-slate-300"} disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200`}
      style={active ? { borderColor: ACCENT } : {}}
      title={disabled ? "Disabled: coupon covers 100%, no charge needed" : undefined}
    >
      <div className="text-sm font-bold" style={{ color: INK }}>{title}</div>
      <div className="text-xs text-slate-500 mt-1">{desc}</div>
    </button>
  );
}

// ─── Step 4 — Business profile ───────────────────────────────────────────

function Step4BusinessProfile({ profile, setProfile, businessName, setBusinessName, contactEmail, setContactEmail, arionInCart, api }: {
  profile: BusinessProfile; setProfile: (p: BusinessProfile) => void;
  businessName: string; setBusinessName: (v: string) => void;
  contactEmail: string; setContactEmail: (v: string) => void;
  arionInCart: boolean;
  api: { get: <T>(p: string) => Promise<T>; post: <T>(p: string, body?: unknown) => Promise<T> };
}) {
  return (
    <StepShell>
      <p className="text-xs text-slate-500">Drives ARION region binding (city/state for Google D/M), WP brand swap, and SPARK sender. Shared across all products.</p>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Business name" required value={businessName} onChange={setBusinessName}
          tip="The legal entity name. Appears on invoices, ARION SEO project, SPARK sender name, and OLIVER customer portals." />
        <Field label="Primary contact email" type="email" required value={contactEmail} onChange={setContactEmail}
          tip="The owner's email. Used to send the CIAM welcome link + payment receipts. Becomes their portal login." />
      </div>
      <Field label="Street address" value={profile.address_street} onChange={(v) => setProfile({ ...profile, address_street: v })} placeholder="123 Main St"
        tip="Service address. Used on quotes/invoices and to map ARION SEO local-pack targeting." />
      <Field label="Suite / unit" value={profile.address_line2} onChange={(v) => setProfile({ ...profile, address_line2: v })} placeholder="optional" />
      <div className="grid grid-cols-3 gap-3">
        <Field label="City" required value={profile.address_city} onChange={(v) => setProfile({ ...profile, address_city: v })}
          hint={arionInCart ? "Used as the place ARION checks rankings in" : undefined}
          tip="Sets the place ARION checks Google Desktop and Mobile rankings in (city + state). Get this right or rankings won't track." />
        <Field label="State" required value={profile.address_state} onChange={(v) => setProfile({ ...profile, address_state: v })}
          placeholder="Two-letter state code"
          tip="Two-letter state code. Combined with City to set the place ARION checks rankings in." />
        <Field label="ZIP" value={profile.address_zip} onChange={(v) => setProfile({ ...profile, address_zip: v })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Phone
            <InfoTip text="Used on OLIVER customer-facing invoices/portals and the SPARK SMS sender. Auto-formats as you type." />
          </label>
          <PhoneInput value={profile.phone}
            onChange={(v) => setProfile({ ...profile, phone: v })}
            placeholder="(555) 555-5555"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <Field label="Website" value={profile.website} onChange={(v) => setProfile({ ...profile, website: v })} placeholder="https://…"
          tip="Existing website URL. Used by the logo-picker's site-scan + as the main address ARION tracks for SEO. Leave blank if you'll spin one up via ARION." />
      </div>
      <Field label="Industry" value={profile.industry} onChange={(v) => setProfile({ ...profile, industry: v })} placeholder="e.g. Roller skating rink, Roofing, Restaurant"
        tip="Picks the ARION starter-template family + brand voice for AI-generated copy. Be specific: 'Roller skating rink' beats 'Entertainment'." />

      {/* Logo — full LogoPicker (upload / website scan / paste URL) */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Logo
          <InfoTip text="Upload a file, scan their website for one, or paste a URL. Used on customer-facing invoices, quotes, OLIVER portals, the ARION WordPress build, and SPARK email headers. Transparent PNG works best." />
        </label>
        <LogoPicker
          value={profile.logo_url || null}
          onChange={(url) => setProfile({ ...profile, logo_url: url || "" })}
          api={api}
          website={profile.website || undefined}
        />
      </div>

      {/* Brand colors — Primary / Secondary / Accent (matches core.tenants schema) */}
      <div>
        <label className="block text-xs font-semibold text-slate-700">
          Brand colors
          <InfoTip text="Primary = main brand color (page headers, CTA buttons). Secondary = supporting accent (sub-headers, badges). Accent = highlights for links + small UI flourishes. Applied automatically to invoices, portals, the ARION WP build, and SPARK templates." />
        </label>
        <p className="mt-0.5 text-[10px] text-slate-500">Used across invoices, quotes, portals, and WP brand swap. Accent highlights links + buttons.</p>
        <div className="mt-2 space-y-2">
          {([
            ["Primary", "primary_color", "#1A3A4A"],
            ["Secondary", "secondary_color", "#FEC82C"],
            ["Accent", "accent_color", "#1A7DB5"],
          ] as Array<[string, "primary_color" | "secondary_color" | "accent_color", string]>).map(([label, key, fb]) => (
            <div key={key} className="flex items-center gap-3">
              <span className="w-20 text-xs text-slate-700">{label}</span>
              <input type="color" value={profile[key] || fb}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded border border-gray-300" />
              <input type="text" value={profile[key] || ""}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono"
                placeholder={fb} />
            </div>
          ))}
        </div>
      </div>
    </StepShell>
  );
}

// ─── Step 5 — Owner account ──────────────────────────────────────────────

function Step5Account({ account, setAccount, fallbackEmail }: {
  account: OwnerAccount; setAccount: (a: OwnerAccount) => void;
  fallbackEmail: string;
}) {
  return (
    <StepShell>
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name" required value={account.first_name} onChange={(v) => setAccount({ ...account, first_name: v })}
          tip="The human owner's first name. Goes to Stripe metadata.individual_name + CIAM user record. Distinct from the business name." />
        <Field label="Last name" required value={account.last_name} onChange={(v) => setAccount({ ...account, last_name: v })}
          tip="The human owner's last name. Pairs with first name on Stripe metadata + CIAM directory." />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Display name" value={account.display_name} onChange={(v) => setAccount({ ...account, display_name: v })} hint="How they're addressed across products"
          tip="Optional friendly name shown in OLIVER chat, SPARK personalization, and customer-portal greetings (e.g. 'Cam'). Defaults to first name if blank." />
        <Field label="Title / role" value={account.title} onChange={(v) => setAccount({ ...account, title: v })} placeholder="Owner, Founder, GM…"
          tip="Shown on internal admin views + on the team-members list inside their business. Helps staff know who's in charge." />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Mobile phone
            <InfoTip text="Primary contact number. Used for SMS notifications, the OLIVER customer portal, and the Stripe customer phone field. Auto-formats as you type." />
          </label>
          <PhoneInput value={account.mobile}
            onChange={(v) => setAccount({ ...account, mobile: v })}
            placeholder="(555) 555-5555"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <Field label="Time zone" value={account.time_zone} onChange={(v) => setAccount({ ...account, time_zone: v })} hint="Auto-detected from your browser"
          tip="Drives scheduled-email send times, booking page slot windows, ARION cron-based reports, and OLIVER overdue calculations." />
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={account.billing_email_same} onChange={(e) => setAccount({ ...account, billing_email_same: e.target.checked })} />
          Billing email same as contact email ({fallbackEmail || "—"})
        </label>
        {!account.billing_email_same && (
          <Field label="Billing email" type="email" value={account.billing_email} onChange={(v) => setAccount({ ...account, billing_email: v })} />
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={account.notif_email} onChange={(e) => setAccount({ ...account, notif_email: e.target.checked })} />
          Email notifications
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={account.notif_sms} onChange={(e) => setAccount({ ...account, notif_sms: e.target.checked })} />
          SMS notifications
        </label>
      </div>
    </StepShell>
  );
}

// ─── Step 6 — Review ─────────────────────────────────────────────────────

function Step6Review({ cart, consultingPick, cycle, profile, account, businessName, contactEmail, coupon, customerMode, collectionMethod }: {
  cart: CartItem[]; consultingPick: ConsultingPick | null;
  cycle: BillingCycle;
  profile: BusinessProfile; account: OwnerAccount;
  businessName: string; contactEmail: string;
  coupon: CouponOption | null; customerMode: CustomerMode | null;
  collectionMethod: "charge_automatically" | "send_invoice";
}) {
  const labelFor = (it: CartItem): string => {
    if (it.product === "oliver") return `OLIVER ${it.plan}`;
    if (it.product === "stella") return `STELLA ${it.plan}`;
    if (it.product === "argus")  return `ARGUS ${it.plan}`;
    if (it.product === "forge_hestia") return `HESTIA ${it.plan}`;
    if (it.product === "arion")  return `ARION ${it.plan}${it.seo ? ` + SEO ${it.seo}` : ""}`;
    const fa = it.featureAddon ? ` + ${it.featureAddon}` : "";
    const lg = it.leads ? ` + Leads ${it.leads}${it.leadsSelected ? ` (${it.leadsSelected}/mo)` : ""}` : "";
    return `SPARK ${it.volume}${fa}${lg}`;
  };
  return (
    <StepShell>
      <Card>
        <Row label="Customer mode" value={customerMode === "new" ? "New" : "Existing (linked)"} />
        <Row label="Business" value={businessName} />
        <Row label="Email" value={contactEmail} />
        <Row label="Owner" value={`${account.first_name} ${account.last_name} (${account.title || "—"})`} />
        <Row label="Location" value={`${profile.address_city}, ${profile.address_state} ${profile.address_zip}`} />
      </Card>
      <Card title={`Cart (${cycle})`}>
        {cart.map((it) => <Row key={it.product} label={it.product.toUpperCase()} value={labelFor(it)} />)}
        {consultingPick && <Row label="CONSULTING" value={`${consultingPick.productName} · ${money(consultingPick.unitAmount / 100)}/${consultingPick.interval}`} />}
        {cart.length === 0 && !consultingPick && <Row label="—" value="No items" />}
      </Card>
      <Card title="Billing">
        <Row label="Coupon" value={coupon ? `${coupon.id} (${coupon.percent_off != null ? `${coupon.percent_off}% off` : `$${(coupon.amount_off ?? 0) / 100} off`}, ${coupon.duration})` : "None"} />
        <Row label="Method" value={collectionMethod === "charge_automatically" ? "Charge automatically (Stripe link)" : "Send invoice"} />
      </Card>
    </StepShell>
  );
}

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
      {title && <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{title}</div>}
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-sm">
      <span className="text-slate-500 w-32 inline-block">{label}:</span> <strong>{value || "—"}</strong>
    </div>
  );
}

// ─── Step 7 — Progress + handoff ─────────────────────────────────────────

function Step7Progress({ result, checkoutUrl, businessName, contactEmail, cart, consultingPick, onSendLink, onClose }: {
  result: OnboardResult;
  checkoutUrl: string | null;
  businessName: string;
  contactEmail: string;
  cart: CartItem[];
  consultingPick: ConsultingPick | null;
  onSendLink: () => Promise<boolean | void>;
  onClose: () => void;
}) {
  const [sendingLink, setSendingLink] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const arionInCart = cart.some((it) => it.product === "arion");
  const sparkInCart = cart.some((it) => it.product === "spark");
  const oliverInCart = cart.some((it) => it.product === "oliver");

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
        <div className="font-bold text-emerald-900">✓ {businessName} business created</div>
        <div className="text-xs text-emerald-800 mt-1">
          Business ID <code className="text-[10px]">{result.tenant_id}</code>
          {result.stripe_customer_id && <> · Stripe customer <code className="text-[10px]">{result.stripe_customer_id}</code></>}
        </div>
        <div className="text-xs text-emerald-800 mt-1">
          You can continue setting up products while the client completes payment: provisioning
          kicks off automatically when the Stripe webhook fires.
        </div>
      </div>

      {checkoutUrl && (
        <Card title="Payment link for the client">
          <div className="text-xs text-slate-600 mb-2">
            Bundle discount auto-applied if 2+ platforms. Founder-picked coupon overrides bundle when present.
          </div>
          <div className="flex gap-2 items-stretch mb-2">
            <input readOnly value={checkoutUrl} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs bg-slate-50" />
            <button onClick={() => navigator.clipboard?.writeText(checkoutUrl)}
              className="px-3 py-2 rounded-lg text-white font-semibold text-xs"
              style={{ background: INK }}
            >
              Copy
            </button>
          </div>
          <div className="flex gap-2 items-stretch">
            <button onClick={async () => {
              setSendingLink(true);
              const ok = await onSendLink();
              setSendingLink(false);
              if (ok !== false) setLinkSent(true);
            }} disabled={sendingLink || linkSent}
              className="flex-1 px-3 py-2 rounded-lg text-white font-semibold text-xs disabled:opacity-60"
              style={{ background: CORE_BLUE }}
            >
              {sendingLink ? "Sending…" : linkSent ? `✓ Sent to ${contactEmail}` : `📧 Email to ${contactEmail}`}
            </button>
            <a href={checkoutUrl} target="_blank" rel="noreferrer"
              className="px-3 py-2 rounded-lg text-white font-semibold text-xs text-center"
              style={{ background: ACCENT }}
            >
              Open
            </a>
          </div>
        </Card>
      )}

      <Card title="Continue setup">
        <div className="text-xs text-slate-600 mb-2">
          Move on to product-specific setup while payment is in flight. Each link opens that product's onboarding for {businessName} (acting as this business).
        </div>
        <div className="grid grid-cols-2 gap-2">
          {arionInCart && (
            <button onClick={() => { alert("Client modal coming: for now use the standalone product pages."); }}
              className="p-3 rounded-lg border-2 border-slate-200 hover:border-sky-400 bg-white text-left">
              <div className="text-xs font-bold text-slate-900">ARION setup →</div>
              <div className="text-[10px] text-slate-500">Questionnaire, domain, plugin install</div>
            </button>
          )}
          {sparkInCart && (
            <button onClick={() => { alert("Client modal coming: for now use the standalone product pages."); }}
              className="p-3 rounded-lg border-2 border-slate-200 hover:border-amber-400 bg-white text-left">
              <div className="text-xs font-bold text-slate-900">SPARK setup →</div>
              <div className="text-[10px] text-slate-500">Contacts import, brand voice</div>
            </button>
          )}
          {oliverInCart && (
            <button onClick={() => { alert("Client modal coming: for now use the standalone product pages."); }}
              className="p-3 rounded-lg border-2 border-slate-200 hover:border-yellow-400 bg-white text-left">
              <div className="text-xs font-bold text-slate-900">OLIVER setup →</div>
              <div className="text-[10px] text-slate-500">Customer list, Stripe Connect</div>
            </button>
          )}
          {consultingPick && (
            <button onClick={() => { alert("Client modal coming: for now use the standalone product pages."); }}
              className="p-3 rounded-lg border-2 border-slate-200 hover:border-emerald-400 bg-white text-left">
              <div className="text-xs font-bold text-slate-900">Consulting setup →</div>
              <div className="text-[10px] text-slate-500">Open {consultingPick.productName} engagement</div>
            </button>
          )}
        </div>
        <button onClick={onClose}
          className="w-full mt-3 px-3 py-2 rounded-lg border border-gray-300 text-slate-700 font-semibold text-xs">
          Save & return to Onboard Client
        </button>
      </Card>

      <Card>
        <div className="text-sm"><strong>Business ID:</strong> <code className="text-xs">{result.tenant_id}</code></div>
        <div className="text-sm"><strong>Slug:</strong> {result.slug}</div>
        {result.stripe_customer_id && <div className="text-sm"><strong>Stripe customer:</strong> <code className="text-xs">{result.stripe_customer_id}</code></div>}
      </Card>
      {checkoutUrl && (
        <Card title="Stripe Checkout link for the client">
          <div className="text-xs text-slate-600 mb-2">
            Send this to the client so they can complete payment + start recurring billing. Bundle discount auto-applied if 2+ platforms.
          </div>
          <div className="flex gap-2 items-stretch">
            <input readOnly value={checkoutUrl} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs bg-slate-50" />
            <button onClick={() => navigator.clipboard?.writeText(checkoutUrl)}
              className="px-3 py-2 rounded-lg text-white font-semibold text-xs"
              style={{ background: INK }}
            >
              Copy
            </button>
            <a href={checkoutUrl} target="_blank" rel="noreferrer"
              className="px-3 py-2 rounded-lg text-white font-semibold text-xs"
              style={{ background: ACCENT }}
            >
              Open
            </a>
          </div>
        </Card>
      )}
      <Card title="Steps executed">
        <ul className="text-sm space-y-1">
          {result.steps.map((s, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className={`text-[10px] font-bold uppercase mt-1 px-1.5 py-0.5 rounded ${
                ["ok", "created", "linked", "reused", "saved"].includes(s.status) ? "bg-emerald-100 text-emerald-700" :
                s.status === "warn" ? "bg-amber-100 text-amber-700" :
                s.status === "skipped" ? "bg-slate-100 text-slate-600" :
                "bg-rose-100 text-rose-700"
              }`}>{s.status}</span>
              <span><strong>{s.step}</strong> — {s.detail}</span>
            </li>
          ))}
        </ul>
      </Card>
      {/* FIX E1-E4 (2026-06-22): Stripe Connect Express CTA card.
          Backend (oliver-api 0b4928f) returns stripe_connect_onboarding_url
          at the top level of /admin/onboard-client. Rendered conditionally
          — null on no_charge / 100%-off coupon paths that skip Connect. */}
      {result.stripe_connect_onboarding_url && (
        <Card title="Finish Stripe Connect onboarding">
          <div className="flex items-start gap-3">
            <div
              className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
              style={{ background: "#635BFF" /* Stripe brand purple */ }}
              aria-hidden="true"
            >
              S
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs text-slate-700">
                We've created your Stripe Connect Express account
                {result.stripe_connect_account_id && (
                  <> (<code className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">{result.stripe_connect_account_id}</code>)</>
                )}
                . Click below to finish KYC + bank details so you can accept
                payments through the platform.
              </div>
              <a
                href={result.stripe_connect_onboarding_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-3 px-4 py-2 rounded-lg text-white font-semibold text-xs"
                style={{ background: "#635BFF" }}
              >
                Continue to Stripe →
              </a>
            </div>
          </div>
        </Card>
      )}
      {result.handoff?.arion && (
        <Card title="ARION plugin install handoff">
          <details open>
            <summary className="cursor-pointer text-xs font-semibold">Method A: Hostinger SSH + WP-CLI</summary>
            <pre className="mt-2 bg-slate-900 text-emerald-300 text-[11px] p-3 rounded overflow-x-auto whitespace-pre-wrap">{result.handoff.arion.manual_install.method_a_hostinger_ssh.join("\n")}</pre>
          </details>
          <details>
            <summary className="cursor-pointer text-xs font-semibold">Method B: manual .zip upload</summary>
            <pre className="mt-2 bg-slate-900 text-emerald-300 text-[11px] p-3 rounded overflow-x-auto whitespace-pre-wrap">{result.handoff.arion.manual_install.method_b_manual_zip.join("\n")}</pre>
          </details>
          <div className="mt-3 text-xs">
            <strong>Provision code (14 days):</strong> <code className="bg-slate-100 px-1.5 py-0.5 rounded">{result.handoff.arion.provision_code}</code>
          </div>
        </Card>
      )}
    </div>
  );
}

export default ConsultingOnboardClientPageV2;
