/**
 * SignupPage — public, unauthenticated self-serve checkout.
 *
 * Mounted at /pricing (was /signup pre-2026-05-20 — renamed per
 * IA_Portal_GetStarted_PlanManagement_Spec_v1_0).
 *
 * One page, every product. OLIVER + SPARK + STELLA plans come from the
 * unified oliver-api /signup/catalog (the single Stripe account that holds
 * all products' prices); ARION's plan catalog comes from arion-api. Every
 * purchase goes through oliver-api /signup/checkout-cart. Nothing
 * server-side fires until Stripe checkout completes.
 *
 *   ?platform=arion|oliver|spark|stella (per spec param name)
 *   ?product=… (legacy param name; still honoured)
 *   ?plan=     · ?billing=monthly|annual
 *
 * Phase 1 (June 1, 2026): single-platform checkout only — exactly what
 * this component currently does. Phase 2 adds the multi-item cart per the
 * IA Portal: Get Started & Plan Management spec.
 */
import { planDisplayName } from '../../lib/tierLabels';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchPlanCatalog, fetchArionSeoAddons,
  type PlanCatalogEntry, type ArionSeoAddonEntry, type BillingCycle, type SignupProduct,
} from '../../lib/onboardingApi';
import {
  fetchSignupCatalog, createSignupCheckout, createSignupCartCheckout, type SignupCatalog,
} from '../../lib/signupCheckout';
import {
  readCart, setCartItem as cartSet, removeCartItem as cartRemove,
  readCycle as cartReadCycle, writeCycle as cartWriteCycle,
  readBuyer as cartReadBuyer, writeBuyer as cartWriteBuyer,
  bundleDiscountPercent, isFreeCartItem, PAYMENTS_PITCH, FEES_PATH, type CartItem, type CartProduct,
} from '../../lib/signupCart';
import { SparkPlanPicker } from '../../components/spark/SparkPlanPicker';
import { SparkLeadsCards } from '../../components/spark/SparkLeadsCards';
import { type SparkTierKey } from '../../lib/sparkPlans';
import { StellaPlanPicker } from '../../components/stella/StellaPlanPicker';
import {
  STELLA_SIGNUP_SUB, STELLA_FREE_BUTTON, STELLA_PAID_BUTTON, STELLA_FREE_NOTE, STELLA_PAID_NOTE,
} from '../../lib/stellaPlans';
import { readSignupLink, SIGNUP_LINK_CHOICE_KEYS, SIGNUP_SEO_LEVELS, type SignupLink } from '../../lib/signupLink';
import { PRODUCT_COLORS as THEME } from '../../config/productTheme';
import { BRAND, IDA_BRAND } from "../../config/brand";
import { LEGAL_LINKS } from "../../config/legalLinks";
import { keepDemoVisitFromAddress } from "../../lib/demoVisit";
import { FreeWebsiteSignup } from './FreeWebsiteSignup';

const PRODUCT_COPY: Record<SignupProduct, { title: string; sub: string }> = {
  arion:  { title: 'Get your AI-built website live in minutes', sub: "Pick a plan. Pay. Answer a few questions and we handle the rest." },
  oliver: { title: 'Run your field service on OLIVER', sub: 'Pick a plan (OLIVER Free has no monthly price), a quick setup, and you can send your first invoice.' },
  // The approved SPARK step (SCOPE_SPARK_PLANS_SIGNUP_2026-11-12): Free, or volume + features.
  spark:  { title: 'Grow with SPARK', sub: 'Your customer list, email and text campaigns, and journeys that follow up for you. Start free, or pick how much you send and the features you want. Change either any time.' },
  // STELLA Free (SCOPE_STELLA_FREE_2026-11-13, approved 12 Nov 2026): Free first, or a paid plan.
  stella: { title: 'Keep your books next to your jobs with STELLA', sub: STELLA_SIGNUP_SUB },
  // ARGUS (getida.ai Pricing, 15 Nov 2026): the site's ARGUS words (design.mjs ARGUS.intro and its note).
  // HESTIA for Nonprofits (FORGE; 16 Nov 2026): the site's HESTIA words (design.mjs FORGE.lines hestia).
  forge_hestia: { title: 'HESTIA for Nonprofits', sub: 'Case management, volunteers, funders and grants in one place, with fundraising on the way. One price for your whole organization.' },
  argus:  { title: 'Let ARGUS run the routine', sub: 'ARGUS runs the routine for you and connects your outside apps, so IDA and your products can reach them. ARGUS Free comes with every account; Pro and Business come with any product\'s Pro or Business plan.' },
};

/** Every platform that appears on State 1 (the selector grid). The purchasable
 *  platforms (arion/oliver/spark/stella/argus, and FORGE's HESTIA) flow through to
 *  State 2 checkout; FORGE's other lines are booked by a discovery call. */
type PlatformKey = 'arion' | 'spark' | 'oliver' | 'stella' | 'forge' | 'argus';

interface PlatformCardSpec {
  key: PlatformKey;
  name: string;
  tagline: string;
  /** Starting price displayed on the card. null = grey/non-priced. */
  fromUsd: number | null;
  /** Accent color used for the card border + button. */
  accent: string;
  /** Tertiary label when the platform isn't yet purchasable. */
  status?: 'active' | 'coming-soon' | 'proposal-only';
  /** Where the Select button leads. 'state2' = inline State 2 render. */
  select:
    | { kind: 'state2'; platform: SignupProduct }
    | { kind: 'external'; url: string }
    | { kind: 'disabled'; reason: string };
  /** The button's words when they are not the default (an external card's). */
  button?: string;
  /** What the price is the price of, when the card is a product line (FORGE: HESTIA for Nonprofits). */
  priceOf?: string;
  /** A second, smaller link under the button (FORGE's lines that are booked, not bought). */
  secondary?: { lead: string; label: string; url: string };
}

/** FORGE's lines other than HESTIA (Custom Data Solutions, IDA Visual Analytics) are booked with Intelligent
 *  Analytics (getida.ai Pricing, 15 Nov 2026: "Book a discovery call"). HESTIA for Nonprofits is bought here
 *  (16 Nov 2026): oliver-api sets it up for the new business. */
const FORGE_BOOKING_URL = 'https://book.getida.ai/intelligent-analytics/';

// fromUsd is null on every active platform card — the live "From $X/mo"
// price is computed from the catalog API on State 1 mount (per
// feedback_no_fabricated_catalog: never hardcode prices). The fallback path
// shows "Loading…" until the catalog responds, then locks in the real min
// monthly. Coming-soon / proposal-only cards stay null forever.
const PLATFORM_CARDS: PlatformCardSpec[] = [
  {
    key: 'arion',
    name: 'ARION',
    tagline: 'AI-built websites + SEO automation. Done in minutes.',
    fromUsd: null,
    accent: THEME.arion,
    status: 'active',
    select: { kind: 'state2', platform: 'arion' },
  },
  {
    key: 'spark',
    name: 'SPARK',
    tagline: 'CRM, email marketing, and lead capture in one workspace.',
    fromUsd: null,
    accent: THEME.spark,
    status: 'active',
    select: { kind: 'state2', platform: 'spark' },
  },
  {
    key: 'oliver',
    name: 'OLIVER',
    tagline: 'Field-service operations: jobs, scheduling, invoicing.',
    fromUsd: null,
    accent: THEME.oliver,
    status: 'active',
    select: { kind: 'state2', platform: 'oliver' },
  },
  {
    // Self-serve from 2026-08-22 (Phase B3). The "From $X/mo" price is the
    // live minimum of oliver-api /signup/catalog?product=stella (Standard
    // $49.99), never a hardcoded number — same rule as the other three.
    key: 'stella',
    name: 'STELLA',
    tagline: 'Bookkeeping + unit economics: books that live next to your jobs',
    fromUsd: null,
    accent: THEME.stella,
    status: 'active',
    select: { kind: 'state2', platform: 'stella' },
  },
  {
    // getida.ai Pricing (15 Nov 2026): ARGUS Free, Standard, Pro, Business, bought here like the
    // others. The tagline is the site's (design.mjs ARGUS.tag); the price is the catalog's.
    key: 'argus',
    name: 'ARGUS',
    tagline: 'Workflows, webhooks and your outside apps',
    fromUsd: null,
    accent: THEME.argus,
    status: 'active',
    select: { kind: 'state2', platform: 'argus' },
  },
  {
    // FORGE (design.mjs FORGE.tag). HESTIA for Nonprofits is bought here (16 Nov 2026); Custom Data
    // Solutions and IDA Visual Analytics are set up with our sister company, so they book a discovery call.
    key: 'forge',
    name: 'FORGE',
    tagline: 'Software built for you, on the same platform',
    fromUsd: null,
    accent: THEME.forge,
    status: 'active',
    select: { kind: 'state2', platform: 'forge_hestia' },
    button: 'See HESTIA plans →',
    priceOf: 'HESTIA for Nonprofits',
    secondary: { lead: 'Custom Data Solutions or IDA Visual Analytics?', label: 'Book a discovery call', url: FORGE_BOOKING_URL },
  },
  // IA Consulting is not an IDA AI product (Brandon, 15 Nov 2026: "IA Consulting that isn't a product we sell");
  // the card is gone from Pricing. IA's consulting is booked from intelligentanalyticsdm.com.
];

/** Initial selected platform from URL params. Accepts both ?platform= (per
 *  IA_Portal_GetStarted_PlanManagement_Spec_v1_0) and ?product= (legacy).
 *  Returns null = render State 1 selector. Returns a SignupProduct =
 *  render State 2 for that product. */
function readSelectedPlatform(): SignupProduct | null {
  return readSignupLink(window.location.search).platform;
}

/** What the getida.ai button asked for (lib/signupLink.ts): the product, the plan ("free" read as
 *  the product's free plan), the period, and SPARK's volume, features and Leads card or ARION's SEO
 *  level. Read once; the visitor's own picks take over from there. */
function readParams(): SignupLink {
  return readSignupLink(window.location.search);
}

const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// 2026-06-20 cycle-aware price rendering helpers. Brandon flagged that the
// public /pricing page was showing the FULL ANNUAL price with a /mo label
// when the toggle was on Annual. Root cause: oliver-api `/signup/catalog?
// billing=annual` returns `monthly_usd = unit_amount / 100` of the
// year-interval Stripe price (the full yearly total) — see
// `lib/signupPricing.js` and the gotcha comment in
// `overnight-report/43_FOUNDER_WIZARD_CATALOG_ARCHITECTURE.md` lines 146-163.
// Backend now returns a `pricing` envelope on every row carrying both
// monthly_usd and annual_per_month_usd, so the UI just picks the right one.
//
// The `monthly_usd` fallback path (when `p.pricing` is absent) preserves
// the OLD buggy behavior so this code keeps working against a stale
// upstream — but with the pricing envelope present, /mo is correct.
type CatalogEntryWithPricing = {
  monthly_usd?: number | null;
  pricing?: {
    monthly_usd?: number | null;
    annual_usd?: number | null;
    annual_per_month_usd?: number | null;
    annual_savings_pct?: number | null;
  } | null;
};
function perMonth(row: CatalogEntryWithPricing | null | undefined, cycle: 'monthly' | 'annual'): number {
  if (!row) return 0;
  const sp = row.pricing;
  if (cycle === 'annual') {
    if (sp && typeof sp.annual_per_month_usd === 'number') return sp.annual_per_month_usd;
    if (sp && typeof sp.monthly_usd === 'number') return sp.monthly_usd;
    return Number(row.monthly_usd) || 0;
  }
  if (sp && typeof sp.monthly_usd === 'number') return sp.monthly_usd;
  return Number(row.monthly_usd) || 0;
}
function perYear(row: CatalogEntryWithPricing | null | undefined, cycle: 'monthly' | 'annual'): number {
  if (!row) return 0;
  const sp = row.pricing;
  if (sp && typeof sp.annual_usd === 'number') return sp.annual_usd;
  const m = perMonth(row, cycle === 'annual' ? 'monthly' : cycle) || 0;
  // Fall back to ARION's locked 10% annual discount when the backend
  // hasn't supplied the actual annual amount.
  return Math.round(m * 12 * 0.9 * 100) / 100;
}

export function SignupPage() {
  // The Talk to IDA demo's Start free link (?demo=<visitId>): kept for the sign-up, never shown
  // (lib/demoVisit.ts). Read once, before anything else reads the address.
  useState(keepDemoVisitFromAddress);
  const params = useMemo(readParams, []);

  /** State 1 (selector) ↔ State 2 (platform pricing) is driven by this
   *  single piece of state. null = render the selector. */
  const [selectedPlatform, setSelectedPlatform] = useState<SignupProduct | null>(
    () => readSelectedPlatform()
  );

  /** Update the URL when the user picks a platform on State 1, so that
   *  refresh + browser back/forward and deep-links all behave correctly.
   *  Using replaceState (not pushState) for the initial pick so Back goes
   *  back to the marketing site, not to an empty State 1. */
  function gotoPlatform(p: SignupProduct) {
    const url = new URL(window.location.href);
    url.searchParams.set('platform', p);
    url.searchParams.delete('product'); // legacy alias
    window.history.replaceState(null, '', url.toString());
    setRemovedProducts((prev) => prev.filter((x) => x !== p));
    setSelectedPlatform(p);
  }

  function backToSelector() {
    const url = new URL(window.location.href);
    url.searchParams.delete('platform');
    url.searchParams.delete('product');
    url.searchParams.delete('plan');
    window.history.replaceState(null, '', url.toString());
    setSelectedPlatform(null);
  }

  // When State 1 is showing we don't load any catalog — the platform
  // cards are static. State 2 loads via useEffect below using `product`.
  const product = selectedPlatform || 'oliver'; // safe default when null; effects gated by selectedPlatform
  const copy = PRODUCT_COPY[product];

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // F-108 — cart state. Hydrated from sessionStorage on first render so
  // navigating State 1 ↔ State 2 preserves the user's progress + the
  // bundle discount preview stays current.
  const [cart, setCart] = useState<CartItem[]>(() => readCart());
  const initialBuyer = useMemo(() => cartReadBuyer(), []);
  const [email, setEmail] = useState(initialBuyer.email);
  const [name, setName] = useState(initialBuyer.name);
  // Promo code field — passed straight through to oliver-api as
  // body.coupon_code (per 43_FOUNDER_WIZARD_CATALOG_ARCHITECTURE coupon
  // precedence: founder coupon overrides auto-bundle). Use cases the user
  // cares about: FF_100 = 100% off first invoice (friends-and-family),
  // kgzALoKz = permanent 100% off (founder testing). Marketing campaigns
  // can issue any custom Stripe coupon.
  const [couponCode, setCouponCode] = useState('');
  const [showCoupon, setShowCoupon] = useState(false);
  // 27 Oct 2026: what the server said about the promo code ("This code has
  // expired. Contact Intelligent Analytics and we'll send you a fresh one." /
  // "This code has already been used." / not valid), shown under the field.
  const [couponError, setCouponError] = useState<string | null>(null);
  // The period the getida.ai button named wins (15 Nov 2026: readCycle answers "monthly" when nothing
  // is saved, so a Yearly button opened sign-up on Monthly); else the tab's saved one.
  const [cycle, setCycle] = useState<BillingCycle>(() => params.billing || cartReadCycle());
  // Persist buyer + cycle on change so the cart survives full-page navigations.
  useEffect(() => { cartWriteBuyer({ email, name }); }, [email, name]);
  useEffect(() => { cartWriteCycle(cycle); }, [cycle]);

  // ARION (existing arion-api catalog)
  const [arionPlans, setArionPlans] = useState<PlanCatalogEntry[]>([]);
  const [arionSeoAddons, setArionSeoAddons] = useState<Record<string, ArionSeoAddonEntry> | null>(null);
  const [arionPlan, setArionPlan] = useState<string>(() => (params.platform === 'arion' ? params.plan || '' : ''));
  // ARION Free (MOCKUP_FREE_SITES screen 1, approved 16 Nov 2026): ?platform=arion&plan=free, or the
  // Free card's Start free, opens "Start your free website" (arion-api POST /onboarding/free-site).
  // Free is never a cart line: nothing is paid and the free sign-up has its own robot check.
  const [arionFreeOpen, setArionFreeOpen] = useState<boolean>(() => params.arionFree);
  // F-109 — optional ARION SEO add-on selected at signup. Auth'd
  // ArionUsagePage has its own picker; this is the public mirror so new
  // tenants can buy ARION + SEO in one go instead of post-signup upsell.
  // Starter is sold from 2026-08-21 ($24.99 — the tier already existed in code).
  // The SEO level a getida.ai SEO button named (?seo=) opens picked.
  const [arionSeo, setArionSeo] = useState<'' | 'starter' | 'essentials' | 'growth' | 'authority'>(() => params.seo || '');

  // OLIVER / SPARK / STELLA (unified oliver-api catalog)
  const [cat, setCat] = useState<SignupCatalog | null>(null);

  // State 1 live "From $X/mo" prices — fetched once on mount so the selector
  // grid never shows a stale or fabricated number. Per
  // feedback_no_fabricated_catalog: ALWAYS pull from catalog APIs. The
  // resulting prices are the MIN monthly across each product's catalog,
  // applied to PLATFORM_CARDS.fromUsd at render time.
  const [livePrices, setLivePrices] = useState<Record<SignupProduct, number | null>>({
    arion: null, oliver: null, spark: null, stella: null, argus: null, forge_hestia: null,
  });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [arionP, oliverP, sparkP, stellaP, argusP, hestiaP] = await Promise.all([
        fetchPlanCatalog('arion').catch(() => []),
        fetchSignupCatalog('oliver', 'monthly').catch(() => null),
        fetchSignupCatalog('spark', 'monthly').catch(() => null),
        fetchSignupCatalog('stella', 'monthly').catch(() => null),
        fetchSignupCatalog('argus', 'monthly').catch(() => null),
        fetchSignupCatalog('forge_hestia', 'monthly').catch(() => null),
      ]);
      if (cancelled) return;
      const minOf = (ns: Array<number | null | undefined> | undefined): number | null =>
        (ns || []).filter((n): n is number => typeof n === 'number').sort((a, b) => a - b)[0] ?? null;
      setLivePrices({
        arion: minOf(arionP.map((p: PlanCatalogEntry) => p.pricing?.monthly_usd)),
        oliver: minOf(oliverP?.plans?.map((p) => p.monthly_usd)),
        spark: minOf(sparkP?.volumes?.map((v) => v.monthly_usd)),
        stella: minOf(stellaP?.plans?.map((p) => p.monthly_usd)),
        argus: minOf(argusP?.plans?.map((p) => p.monthly_usd)),
        forge_hestia: minOf(hestiaP?.plans?.map((p) => p.monthly_usd)),
      });
    })();
    return () => { cancelled = true; };
  }, []);
  // The plan shown as picked starts from what is already in the cart (21 Oct
  // 2026: after a reload the picker said Standard while the cart said OLIVER
  // Payments (free), and Checkout silently replaced the cart's plan with the
  // picker's, sending a free sign-up to a paid Stripe Checkout).
  const cartPlanOf = (p: 'oliver' | 'stella' | 'argus' | 'forge_hestia'): string | null => {
    const it = cart.find((c) => c.product === p) as { plan?: string } | undefined;
    return it?.plan || null;
  };
  // The plan the link named, for the product it opened (a SPARK link's plan=pro is not OLIVER's).
  const linkPlanFor = (p: SignupProduct): string | null => (params.platform === p ? params.plan : null);
  // Did the getida.ai button carry a choice for this product? Then it wins over a choice saved
  // earlier in this tab, once, when the page opens on that product.
  const linkChose = (p: SignupProduct): boolean => params.platform === p
    && !!(params.plan || params.volume || params.leads || params.seo);
  const [oliverPlan, setOliverPlan] = useState<string>(() => linkPlanFor('oliver') || cartPlanOf('oliver') || 'standard');
  // STELLA: one plan (lite = STELLA Free, standard | pro | business), no add-ons. The approved
  // mockup opens the step on Free (13 Nov 2026); ?plan=free is Free too.
  const [stellaPlan, setStellaPlan] = useState<string>(() => linkPlanFor('stella') || cartPlanOf('stella') || 'lite');
  // ARGUS (15 Nov 2026): lite = ARGUS Free, standard | pro | business; opens on Standard like OLIVER.
  const [argusPlan, setArgusPlan] = useState<string>(() => linkPlanFor('argus') || cartPlanOf('argus') || 'standard');
  // HESTIA for Nonprofits (16 Nov 2026): standard | pro | premium; opens on Standard.
  const [hestiaPlan, setHestiaPlan] = useState<string>(() => linkPlanFor('forge_hestia') || cartPlanOf('forge_hestia') || 'standard');
  // The SPARK step: the link's volume, features and Leads card when it named them (the getida.ai
  // Plan calculator), else the approved opening: 5k with Pro picked (12 Nov 2026).
  const [volume, setVolume] = useState<string>(() => params.volume || '5k');
  const [featureAddon, setFeatureAddon] = useState<'' | 'pro' | 'business'>(() => (params.sparkFeatures ?? 'pro'));
  // SPARK Free (plan key lite, 12 Nov 2026): $0, no card, no volume, no tier.
  // ?plan=free (or lite) on a SPARK link opens the step on Free.
  const [sparkFree, setSparkFree] = useState<boolean>(() => {
    if (linkChose('spark')) return params.sparkFree;
    const sp = cart.find((c) => c.product === 'spark') as { plan?: string } | undefined;
    if (sp) return sp.plan === 'lite';
    return params.sparkFree;
  });
  const [leadsPkg, setLeadsPkg] = useState<'' | 'essentials' | 'growth' | 'authority'>(() => params.leads || '');
  // The hydrate-from-cart step below skips the product the link chose for, once.
  const linkHonored = useRef(false);
  // Products the visitor pressed Remove on; cleared when they pick again or open the product again.
  const [removedProducts, setRemovedProducts] = useState<CartProduct[]>([]);
  const [leadsCount, setLeadsCount] = useState<number>(0);
  useEffect(() => {
    setRemovedProducts((prev) => (prev.length ? [] : prev));
  }, [oliverPlan, stellaPlan, argusPlan, arionPlan, arionSeo, volume, featureAddon, sparkFree, leadsPkg, leadsCount]);

  useEffect(() => {
    // Don't fetch catalogs while we're on State 1 — the selector is static.
    if (!selectedPlatform) { setLoading(false); return; }
    // ARION Free's own screen needs no paid catalog; it is read when Back returns to the plans.
    if (product === 'arion' && arionFreeOpen) { setLoading(false); return; }
    setLoading(true); setError(null);
    if (product === 'arion') {
      Promise.all([
        fetchPlanCatalog('arion'),
        fetchArionSeoAddons().catch(() => ({})),
      ])
        .then(([d, seo]) => {
          setArionPlans(d);
          setArionSeoAddons(seo);
          // An SEO link names no plan: Standard is picked under it, as before. A level this page does
          // not sell (or that has no price) is let go.
          if (!d.some((x) => x.key === linkPlanFor('arion') && x.key !== 'lite')) setArionPlan((prev) => (prev !== 'lite' && d.some((x) => x.key === prev) ? prev : (d.find((x) => x.key === 'standard') ? 'standard' : (d[0]?.key || ''))));
          setArionSeo((prev) => (prev && seo && (seo as Record<string, unknown>)[prev] ? prev : ''));
        })
        .catch((e) => setError(e.message)).finally(() => setLoading(false));
    } else {
      fetchSignupCatalog(product, cycle)
        .then((d) => {
          setCat(d);
          if (product === 'oliver' || product === 'stella' || product === 'argus' || product === 'forge_hestia') {
            const setPlan = product === 'oliver' ? setOliverPlan : product === 'stella' ? setStellaPlan : product === 'forge_hestia' ? setHestiaPlan : setArgusPlan;
            const asked = linkPlanFor(product);
            const valid = d.plans?.some((p) => p.key === asked);
            // STELLA opens on Free (the approved mockup); OLIVER on Standard, as before. A STELLA
            // pick already made (the cart, a click) stays when it is in the catalog.
            const opening = product === 'stella' ? 'lite' : 'standard';
            if (!valid) {
              setPlan((prev) => ((product === 'stella' || product === 'argus' || product === 'forge_hestia') && d.plans?.some((p) => p.key === prev)) ? prev
                : d.plans?.some((p) => p.key === opening) ? opening : (d.plans?.some((p) => p.key === 'standard') ? 'standard' : (d.plans?.[0]?.key || '')));
            }
          } else if (product === 'spark') {
            // The volume picked (the link's, the cart's or a click) stays when the catalog sells it;
            // else 5k, else the first step, as before.
            const v = d.volumes?.[0]?.volume || '5k';
            setVolume((prev) => (d.volumes?.some((x) => x.volume === prev) ? prev : (d.volumes?.some((x) => x.volume === '5k') ? '5k' : v)));
          }
        })
        .catch((e) => setError(e.message)).finally(() => setLoading(false));
    }
  }, [selectedPlatform, product, cycle, params.plan, arionFreeOpen]);

  // F-108 — when entering State 2 with an existing cart row for that
  // product, hydrate the picker fields from the saved config so the user
  // sees what they previously chose. New picks overwrite on save.
  useEffect(() => {
    if (!selectedPlatform) return;
    // The getida.ai button's choice for this product wins over a saved one, the first time only.
    if (!linkHonored.current && linkChose(product)) { linkHonored.current = true; return; }
    linkHonored.current = true;
    const existing = cart.find((it) => it.product === product);
    if (!existing) return;
    if (existing.product === 'arion') {
      setArionPlan(existing.plan);
      setArionSeo((existing.seo || '') as '' | 'essentials' | 'growth' | 'authority');
    } else if (existing.product === 'oliver') {
      setOliverPlan(existing.plan);
    } else if (existing.product === 'stella') {
      setStellaPlan(existing.plan);
    } else if (existing.product === 'argus') {
      setArgusPlan(existing.plan);
    } else if (existing.product === 'forge_hestia') {
      setHestiaPlan(existing.plan);
    } else if (existing.product === 'spark') {
      setSparkFree(existing.plan === 'lite');
      if (existing.volume) setVolume(existing.volume);
      setFeatureAddon((existing.featureAddon || '') as '' | 'pro' | 'business');
      setLeadsPkg((existing.leads || '') as '' | 'essentials' | 'growth' | 'authority');
      if (existing.leadsSelected != null) setLeadsCount(existing.leadsSelected);
    }
    // Run only on platform change — manual edits to the pickers should not
    // re-trigger this and snap back to the saved values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlatform]);

  // SPARK leads: snap count to >= included and step by increment
  const leadsMeta = leadsPkg && cat?.leads ? cat.leads[leadsPkg] : null;
  useEffect(() => {
    if (leadsMeta) setLeadsCount(leadsMeta.included);
    else setLeadsCount(0);
  }, [leadsPkg]); // eslint-disable-line react-hooks/exhaustive-deps
  // A Leads card the link picked is known before the catalog is: once it loads, start at what the
  // card includes (never below it).
  useEffect(() => {
    if (leadsMeta && leadsCount < leadsMeta.included) setLeadsCount(leadsMeta.included);
  }, [leadsMeta]); // eslint-disable-line react-hooks/exhaustive-deps

  // The Leads card picked (if any) as one line of the SPARK total: the package
  // plus any extra leads, monthly and yearly (yearly = the full yearly amount).
  const sparkLeadsExtra = useMemo(() => {
    if (product !== 'spark' || !leadsPkg || !leadsMeta) return null;
    const m = (row: { monthly_usd?: number | null; pricing?: { monthly_usd: number | null; annual_usd: number | null } } | null | undefined, y: boolean) =>
      (y ? row?.pricing?.annual_usd : (row?.pricing?.monthly_usd ?? row?.monthly_usd)) || 0;
    const extra = Math.max(0, leadsCount - leadsMeta.included);
    const qty = Math.ceil(extra / leadsMeta.increment);
    const addon = { monthly_usd: leadsMeta.addon_unit_usd ?? 0, pricing: leadsMeta.addon_pricing };
    return {
      label: `${leadsMeta.name}${qty > 0 ? ` (${leadsCount} leads)` : ''}`,
      monthly: m(leadsMeta, false) + qty * m(addon, false),
      annual: m(leadsMeta, true) + qty * m(addon, true),
    };
  }, [product, leadsPkg, leadsMeta, leadsCount]);

  // F-108 — build the cart item for the currently-configured State 2 platform.
  function snapshotCurrentItem(): CartItem | null {
    if (!selectedPlatform) return null;
    // Remove was pressed on this product: it stays out until the visitor picks again (16 Nov 2026).
    if (removedProducts.includes(selectedPlatform)) return null;
    if (product === 'arion') {
      return { product: 'arion', plan: arionPlan, seo: arionSeo || '' };
    }
    if (product === 'oliver') {
      return { product: 'oliver', plan: oliverPlan };
    }
    if (product === 'stella') {
      return { product: 'stella', plan: stellaPlan };
    }
    if (product === 'argus') {
      return { product: 'argus', plan: argusPlan };
    }
    if (product === 'forge_hestia') {
      return { product: 'forge_hestia', plan: hestiaPlan };
    }
    if (sparkFree) {
      return {
        product: 'spark', plan: 'lite', volume: '', featureAddon: '',
        leads: leadsPkg || '',
        ...(leadsPkg ? { leadsSelected: leadsCount } : {}),
      };
    }
    return {
      product: 'spark',
      volume,
      featureAddon: featureAddon || '',
      leads: leadsPkg || '',
      ...(leadsPkg ? { leadsSelected: leadsCount } : {}),
    };
  }

  // What Checkout will actually send: the cart with the plan picked on this
  // screen folded in (startCartCheckout saves it first). Shown in the cart
  // banner and on the buttons so the words match the request, never a stale
  // cart line (21 Oct 2026: "Checkout" over a free OLIVER Payments pick).
  const pendingCart: CartItem[] = (() => {
    const snap = snapshotCurrentItem();
    if (!snap) return cart;
    return [...cart.filter((c) => c.product !== snap.product), snap];
  })();
  const pendingAllFree = pendingCart.length > 0 && pendingCart.every((c) => isFreeCartItem(c));

  // Save the current State 2 configuration into the cart. Re-used by both
  // "Save & pick another" and "Save & checkout".
  function saveCurrentToCart(): CartItem[] {
    const snap = snapshotCurrentItem();
    if (!snap) return cart;
    const next = cartSet(snap);
    setCart(next);
    return next;
  }

  function removeFromCart(p: CartProduct) {
    const next = cartRemove(p);
    setCart(next);
    // The pick on this screen is part of "Your plan" too (pendingCart), and the getida.ai address
    // still names it: Remove must clear both, and the address must not bring it back (16 Nov 2026).
    setRemovedProducts((prev) => (prev.includes(p) ? prev : [...prev, p]));
    const url = new URL(window.location.href);
    for (const k of SIGNUP_LINK_CHOICE_KEYS) url.searchParams.delete(k);
    window.history.replaceState(null, '', url.toString());
  }

  // Drop the current item into the cart and return to State 1 so the user
  // can pick another platform.
  function saveAndPickAnother() {
    saveCurrentToCart();
    backToSelector();
  }

  // Checkout from the cart. Uses the multi-product cart endpoint when the
  // cart holds 2+ items (one Stripe customer, one invoice, bundle discount
  // auto-applied). Falls back to the single-product endpoint for 1-item
  // carts so the existing flow keeps working unchanged.
  async function startCartCheckout() {
    setError(null);
    if (!email.includes('@')) { setError('Please enter a valid email address.'); return; }
    setSubmitting(true);
    try {
      // If we're still on State 2 with unsaved config, fold it into the
      // cart first so the user doesn't have to click "Save" before "Checkout".
      const baseCart = selectedPlatform ? saveCurrentToCart() : cart;

      if (baseCart.length === 0) {
        setError('Pick at least one platform to add to your plan.');
        setSubmitting(false);
        return;
      }

      // F-133 — every guest-checkout path goes through oliver-api
      // /signup/checkout-cart (single Stripe owner, single customer, single
      // invoice). createSignupCartCheckout handles 1+ items; the multi-item
      // bundle discount auto-applies server-side. Promo code from the UI
      // field is passed through as coupon_code (founder coupon overrides
      // auto-bundle per 43_FOUNDER_WIZARD_CATALOG_ARCHITECTURE.md). The
      // legacy single-product /signup/checkout was kept for OLIVER + SPARK
      // historically; now retired — every product flows through the cart.
      const trimmedCoupon = couponCode.trim() || undefined;
      const s = await createSignupCartCheckout({
        email, name: name || undefined,
        billing_cycle: cycle,
        ...(trimmedCoupon ? { coupon_code: trimmedCoupon } : {}),
        items: baseCart.map((it) => {
          if (it.product === 'arion') return { product: 'arion', plan: it.plan, seo: it.seo || null };
          if (it.product === 'oliver') return { product: 'oliver', plan: it.plan };
          if (it.product === 'stella') return { product: 'stella', plan: it.plan };
          if (it.product === 'argus') return { product: 'argus', plan: it.plan };
          if (it.product === 'forge_hestia') return { product: 'forge_hestia', plan: it.plan };
          // SPARK Free: no volume, no tier; a Leads card picked with it is paid at Checkout.
          if (it.plan === 'lite') return {
            product: 'spark' as const, plan: 'lite' as const,
            leads: it.leads || null,
            ...(it.leads ? { leadsSelected: it.leadsSelected } : {}),
          };
          return {
            product: 'spark', volume: it.volume,
            featureAddon: it.featureAddon || null,
            leads: it.leads || null,
            ...(it.leads ? { leadsSelected: it.leadsSelected } : {}),
          };
        }),
      });
      window.location.href = s.checkout_url;
    } catch (e) {
      const err = e as Error & { field?: string | null };
      setError(err.message);
      if (err.field === 'coupon_code') { setCouponError(err.message); setShowCoupon(true); }
      setSubmitting(false);
    }
  }

  // Alias kept so the existing "Continue to checkout →" button on State 2
  // still works without renaming.
  const handleContinue = startCartCheckout;

  // ARION Free's own screen (screen 1). Back returns to the ARION plans.
  if (selectedPlatform === 'arion' && arionFreeOpen) {
    return (
      <FreeWebsiteSignup
        onBack={() => {
          const url = new URL(window.location.href);
          url.searchParams.delete('plan');
          window.history.replaceState(null, '', url.toString());
          setArionFreeOpen(false);
        }}
      />
    );
  }
  function openArionFree() {
    const url = new URL(window.location.href);
    url.searchParams.set('platform', 'arion');
    url.searchParams.set('plan', 'free');
    window.history.replaceState(null, '', url.toString());
    setArionFreeOpen(true);
  }

  // State 1 — platform selector. Renders when no ?platform=/?product= is set
  // (or after the user clicks "Back to All Platforms").
  if (!selectedPlatform) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
            <a href="/" className="text-xl font-bold text-gray-900">{BRAND.platformName}</a>
            <a href="/" className="text-sm text-gray-600 hover:text-gray-900">Already have an account? Sign in</a>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-12">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-bold text-gray-900">Pick the platform that fits your business</h1>
            <p className="mt-3 text-lg text-gray-600">
              Start with one. Add more later: bundle 2 or more platforms and save 5%.
            </p>
          </div>

          {params.cancelled && (
            <div className="mx-auto max-w-2xl mb-8 rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-sm text-amber-900 text-center">
              Checkout canceled. Nothing was charged. Pick a platform to try again.
            </div>
          )}

          {/* F-108 — cart preview banner. Shows what's queued so far +
              bundle discount + a button to head straight to checkout
              without configuring another product. */}
          <CartBanner
            cart={cart}
            email={email} name={name}
            cycle={cycle}
            submitting={submitting}
            error={error}
            onEmailChange={setEmail}
            onNameChange={setName}
            onRemove={removeFromCart}
            onCheckout={startCartCheckout}
            onEdit={(p) => gotoPlatform(p as SignupProduct)}
          />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_CARDS.map((card) => {
              const disabled = card.select.kind === 'disabled';
              const cardPlatform = card.select.kind === 'state2' ? card.select.platform : null;
              const inCart = cardPlatform != null
                && cart.some((it) => it.product === cardPlatform);
              // 15 Nov 2026: no card waits for a launch any more. ARGUS is bought here; FORGE's
              // button books a discovery call (card.select external, its own words).
              const isWaitlist = false;
              const onSelect = () => {
                if (card.select.kind === 'state2') gotoPlatform(card.select.platform);
                else if (card.select.kind === 'external') window.location.href = card.select.url;
              };
              return (
                <div
                  key={card.key}
                  className={`rounded-2xl border-2 p-6 flex flex-col bg-white transition ${
                    disabled && !isWaitlist
                      ? 'border-gray-200 opacity-60'
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      aria-hidden
                      className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold"
                      style={{ background: card.accent }}
                    >
                      {card.name[0]}
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gray-900">{card.name}</div>
                      {card.status === 'coming-soon' && (
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-600">Coming soon</div>
                      )}
                      {card.status === 'proposal-only' && (
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Proposal-based</div>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 flex-1">{card.tagline}</p>
                  {(() => {
                    // Live price from State 1 catalog fetch, falls back to
                    // the static card.fromUsd (which is null for active
                    // products — they wait for the catalog). Coming-soon
                    // cards have no price and skip the block entirely.
                    const live = cardPlatform ? livePrices[cardPlatform] : null;
                    // FORGE's card is priced by HESTIA, one of its lines: say so ("HESTIA for Nonprofits from $175.00/mo").
                    const price = live ?? card.fromUsd;
                    if (price == null) {
                      // Active products that haven't loaded yet — show
                      // skeleton instead of a fake number.
                      // Only a card priced from a catalog waits for one; IA Consulting (a quote) never
                      // gets a price, so it said "Loading price…" for good (seen 11 Nov 2026).
                      if (card.status === 'active' && cardPlatform) {
                        return <div className="mt-4 text-sm text-gray-400">Loading price…</div>;
                      }
                      return null;
                    }
                    if (price === 0) {
                      // OLIVER Payments is free (21 Oct 2026): no "$0.00/mo". STELLA Free
                      // (13 Nov 2026) has no fees at all, so it never says the Payments words.
                      return (
                        <div className="mt-4 text-sm text-gray-500" data-free-plan>
                          <span className="text-gray-900 font-semibold">Free</span>
                          {cardPlatform === 'stella' || cardPlatform === 'argus' ? ' to start. No card needed.' : ' to start. Fees apply on payments received.'}
                        </div>
                      );
                    }
                    return (
                      <div className="mt-4 text-sm text-gray-500" data-card-price={card.key}>
                        {card.priceOf ? `${card.priceOf} from ` : 'From '}<span className="text-gray-900 font-semibold">{money(price)}</span>/mo
                      </div>
                    );
                  })()}
                  <button
                    onClick={onSelect}
                    disabled={disabled && !isWaitlist}
                    className={`mt-5 rounded-lg px-4 py-2 text-sm font-semibold shadow disabled:cursor-not-allowed disabled:bg-gray-300 ${
                      inCart ? 'text-emerald-700 border-2 border-emerald-500 bg-emerald-50' :
                      isWaitlist ? 'text-white bg-slate-700 hover:bg-slate-800' :
                      'text-white'
                    }`}
                    style={(disabled && !isWaitlist) || inCart || isWaitlist ? undefined : { background: card.accent }}
                    title={disabled && !isWaitlist ? (card.select.kind === 'disabled' ? card.select.reason : '') : ''}
                  >
                    {disabled
                      ? (card.select.kind === 'disabled' ? card.select.reason : 'Unavailable')
                      : inCart ? '✓ In your plan: edit' :
                        card.select.kind === 'external' ? (card.button || 'Request a quote →') : (card.button || 'Add to your plan →')}
                  </button>
                  {card.secondary && (
                    <p className="mt-2 text-xs text-gray-500" data-card-secondary={card.key}>
                      {card.secondary.lead}{' '}
                      <a href={card.secondary.url} className="font-semibold text-gray-700 underline underline-offset-2 hover:text-gray-900">{card.secondary.label}</a>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-10 text-center text-xs text-gray-500">
            Already a customer? <a href="/" className="underline">Sign in</a> to manage your plan from the portal.
          </p>
        </main>
      </div>
    );
  }

  // State 2 — selected platform's pricing component.
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <a href="/" className="text-xl font-bold text-gray-900">{BRAND.platformName}</a>
          <a href="/" className="text-sm text-gray-600 hover:text-gray-900">Already have an account? Sign in</a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <button
          onClick={backToSelector}
          className="mb-6 text-sm text-gray-600 hover:text-gray-900 inline-flex items-center gap-1"
        >
          ← Back to all platforms
        </button>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">{copy.title}</h1>
          <p className="mt-3 text-lg text-gray-600">{copy.sub}</p>
        </div>

        {params.cancelled && (
          <div className="mx-auto max-w-2xl mb-6 rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-sm text-amber-900 text-center">
            Checkout canceled. Nothing was charged. Pick a plan to try again.
          </div>
        )}

        {/* F-108 — cart banner persists on State 2 too so the user sees
            their queued items + bundle discount while configuring the
            current platform. */}
        <CartBanner
          cart={pendingCart}
          email={email} name={name}
          cycle={cycle}
          submitting={submitting}
          error={null}
          onEmailChange={setEmail}
          onNameChange={setName}
          onRemove={removeFromCart}
          onCheckout={startCartCheckout}
          onEdit={(p) => gotoPlatform(p as SignupProduct)}
          hideEmailFields
        />

        <div className="mx-auto max-w-md mb-8 grid gap-3">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)"
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm shadow-sm focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33]" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com *"
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm shadow-sm focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33]" />
          {!showCoupon ? (
            <button type="button" onClick={() => setShowCoupon(true)}
              className="text-xs text-gray-500 hover:text-gray-700 self-start underline">
              Have a promo code?
            </button>
          ) : (
            <div className="flex gap-2">
              {/* 2026-06-20 — removed .toUpperCase(). Stripe coupon IDs are
                  CASE-SENSITIVE (e.g. 'kgzALoKz' is a valid auto-generated
                  Coupon ID — uppercasing it to 'KGZALOKZ' silently 404s).
                  Promotion codes are also case-sensitive at the Stripe
                  Checkout page. Let the user type whatever they were sent. */}
              <input type="text" value={couponCode}
                onChange={(e) => { setCouponCode(e.target.value); setCouponError(null); }}
                placeholder="Promo code"
                aria-invalid={couponError ? true : undefined}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm shadow-sm focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33] tracking-wide" />
              <button type="button" onClick={() => { setShowCoupon(false); setCouponCode(''); setCouponError(null); }}
                className="text-xs text-gray-500 hover:text-gray-700 px-2">
                Remove
              </button>
            </div>
          )}
          {showCoupon && couponError && <p className="text-sm text-red-600" data-signup-coupon-error role="alert">{couponError}</p>}
        </div>

        {product !== 'spark' && product !== 'stella' && (
        <div className="flex justify-center mb-8">
          <div className="inline-flex rounded-full bg-gray-100 p-1">
            <button onClick={() => setCycle('monthly')} className={`px-5 py-2 rounded-full text-sm font-medium transition ${cycle === 'monthly' ? 'bg-white shadow text-gray-900' : 'text-gray-600'}`}>Monthly</button>
            <button onClick={() => setCycle('annual')} className={`px-5 py-2 rounded-full text-sm font-medium transition ${cycle === 'annual' ? 'bg-white shadow text-gray-900' : 'text-gray-600'}`}>Annual <span className="text-[#EF6C33] ml-1">save 10%</span></button>
          </div>
        </div>
        )}

        {loading ? (
          <div className="text-center text-gray-500 py-12">Loading plans…</div>
        ) : product === 'arion' ? (
          <>
            <div className="grid gap-4 lg:grid-cols-4">
              {/* ARION Free (plan key lite): $0, its own sign-up (Start free), never the cart. */}
              <div className="text-left rounded-xl p-6 border-2 border-gray-200 bg-white flex flex-col" data-testid="arion-free-card" data-tour="arion-free-card">
                <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Free</div>
                <div className="mt-3 text-3xl font-bold text-gray-900">{money(0)}<span className="ml-1 text-sm text-gray-500">/mo</span></div>
                <p className="mt-3 text-sm text-gray-600">Your website on a free {IDA_BRAND.platformShortName} address, with a small "Built with {IDA_BRAND.platformShortName}" badge.</p>
                <ul className="mt-4 space-y-2 text-xs text-gray-700 flex-1">
                  {[`1 website on a free address (yourname.idasites.com)`, 'Up to 5 pages in Website Studio', 'Forms that send your leads to SPARK', 'Hosting, SSL, basic backups and site health'].map((f) => (
                    <li key={f} className="flex gap-2"><span className="text-[#EF6C33]">✓</span><span>{f}</span></li>
                  ))}
                </ul>
                <button type="button" onClick={openArionFree} data-testid="arion-start-free"
                  className="mt-5 rounded-lg border-2 border-[#EF6C33] bg-white px-4 py-2 text-sm font-semibold text-[#EF6C33] hover:bg-[#FFF7F2]">
                  Start free
                </button>
              </div>
              {arionPlans.filter((p) => p.key !== 'lite').map((p) => {
                const perMo = cycle === 'annual' ? p.pricing.annual_per_month_usd : p.pricing.monthly_usd;
                const perYr = p.pricing.annual_per_month_usd * 12;
                return (
                  <button key={p.key} onClick={() => setArionPlan(p.key)}
                    className={`text-left rounded-xl p-6 border-2 transition ${arionPlan === p.key ? 'border-[#EF6C33] bg-white shadow-md' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                    <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{p.name}</div>
                    <div className="mt-3 text-3xl font-bold text-gray-900">{money(perMo)}<span className="ml-1 text-sm text-gray-500">/mo</span></div>
                    {cycle === 'annual' && (
                      <div className="mt-1 text-xs text-gray-500">billed annually {money(perYr)}/yr</div>
                    )}
                    <p className="mt-3 text-sm text-gray-600">{p.description}</p>
                    <ul className="mt-4 space-y-2 text-xs text-gray-700">{p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-[#EF6C33]">✓</span><span>{f}</span></li>)}</ul>
                  </button>
                );
              })}
            </div>

            {/* F-109 — ARION SEO add-on selector. Optional; default "Skip".
                Auth'd ArionUsagePage has the full SEO catalog; here we just
                surface the 3 main tiers so the buyer can bundle at signup
                instead of being redirected to upsell after sign-in. */}
            <div className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-sm font-semibold text-gray-900">SEO add-on (optional)</div>
                  <p className="text-xs text-gray-500 mt-0.5">Keyword tracking, site-audit, competitor monitoring + AI search visibility. Layered on top of the website plan above.</p>
                </div>
                {arionSeo && (
                  <button type="button" onClick={() => setArionSeo('')} className="text-xs text-gray-500 hover:text-gray-700 underline">Remove</button>
                )}
              </div>
              {/* SEO add-on cards. Prices come from oliver-api /signup/catalog?product=arion
                  via arion-api proxy — see lib/signupPricing.js arionSeoPriceByTier()
                  resolving Stripe products matching /^arion seo\b/ + tier. Keyword
                  counts pulled from arion-api/lib/seoOnboardingsig.js TIER_CONFIG via
                  the canonical pricing matrix (50_PRICING_TIER_MATRIX_CANONICAL.md §1B):
                  Starter = 10 / Essentials = 25 / Growth = 60 / Authority = 150. */}
              {(() => {
                // Engines per the 2026-08-21 AI engine model: Growth = Google AI
                // Overviews + AI Mode · Authority = + ChatGPT + Gemini, and
                // Market Monitor moved into Authority.
                const SEO_BLURBS: Record<string, string> = {
                  starter: '10 keywords · 1 competitor · monthly ranks · site audit',
                  essentials: '25 keywords · 3 competitors · monthly ranks',
                  growth: '60 keywords · weekly ranks · quarterly link checks · Google AI Overviews + AI Mode',
                  authority: '150 keywords · weekly ranks · monthly link checks · AI Overviews, AI Mode, ChatGPT, Gemini + Claude · Market Monitor',
                };
                const SEO_LABELS: Record<string, string> = {
                  starter: 'Starter', essentials: 'Essentials', growth: 'Growth', authority: 'Authority',
                };
                const seoCat = arionSeoAddons;
                // The three levels getida.ai sells (Essentials, Growth, Authority; 15 Nov 2026), in order,
                // each priced by the catalog. Starter is not on the site, so it is not offered here.
                const tiers: string[] = [...SIGNUP_SEO_LEVELS];
                return (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {tiers.map((key) => {
                        const row = seoCat?.[key] || null;
                        const perMo = row ? (cycle === 'annual'
                          ? (row.pricing.annual_per_month_usd ?? row.pricing.monthly_usd ?? 0)
                          : (row.pricing.monthly_usd ?? 0)) : 0;
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={!row || perMo === 0}
                            onClick={() => setArionSeo(key as 'starter' | 'essentials' | 'growth' | 'authority')}
                            className={`text-left rounded-lg border-2 p-3 transition ${
                              arionSeo === key ? 'border-[#38BDF8] bg-sky-50' : 'border-gray-200 bg-white hover:border-gray-300'
                            } ${!row || perMo === 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
                          >
                            <div className="flex items-baseline justify-between">
                              <div className="text-sm font-bold text-gray-900">{SEO_LABELS[key] || key}</div>
                              <div className="text-xs text-gray-500">{row && perMo > 0 ? `${money(perMo)}/mo` : '-'}</div>
                            </div>
                            <p className="mt-1 text-[11px] text-gray-600 leading-snug">{SEO_BLURBS[key] || ''}</p>
                          </button>
                        );
                      })}
                    </div>
                    {!seoCat && (
                      <p className="mt-3 text-[11px] text-amber-600">
                        SEO add-on prices loading from catalog…
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
          </>
        ) : product === 'stella' ? (
          // STELLA: the approved step (SCOPE_STELLA_FREE_2026-11-13): Free first, then the
          // three paid plans, and the total for the plan picked.
          <div className="mx-auto max-w-6xl" data-stella-step>
            <StellaPlanPicker
              plans={cat?.plans || []}
              cycle={cycle}
              onCycleChange={(c) => setCycle(c)}
              plan={stellaPlan}
              onPlanChange={setStellaPlan}
            />
          </div>
        ) : product === 'oliver' || product === 'argus' || product === 'forge_hestia' ? (
          // OLIVER and ARGUS (15 Nov 2026) and HESTIA (16 Nov 2026): plain plan cards from oliver-api
          // /signup/catalog?product=<oliver|argus|forge_hestia> (Stripe-price-driven; ARGUS Free first, no price).
          (() => {
            const selectedPlan = product === 'oliver' ? oliverPlan : product === 'forge_hestia' ? hestiaPlan : argusPlan;
            const setPlan = product === 'oliver' ? setOliverPlan : product === 'forge_hestia' ? setHestiaPlan : setArgusPlan;
            return (
              <>
                <div className="grid gap-4 lg:grid-cols-4">
                  {(cat?.plans || []).map((p) => {
                    const perMo = perMonth(p, cycle);
                    const perYr = perYear(p, cycle);
                    return (
                      <button key={p.key} onClick={() => setPlan(p.key)}
                        className={`text-left rounded-xl p-6 border-2 transition ${selectedPlan === p.key ? 'border-[#EF6C33] bg-white shadow-md' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                        <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{p.name}</div>
                        {perMo === 0 ? (
                          <div className="mt-3 text-3xl font-bold text-gray-900" data-plan-price={p.key}>Free</div>
                        ) : (
                          <div className="mt-3 text-3xl font-bold text-gray-900" data-plan-price={p.key}>{money(perMo)}<span className="ml-1 text-sm text-gray-500">/mo</span></div>
                        )}
                        {cycle === 'annual' && perMo > 0 && (
                          <div className="mt-1 text-xs text-gray-500">billed annually {money(perYr)}/yr</div>
                        )}
                        {perMo === 0 && product === 'oliver' && (
                          <p className="mt-2 text-xs text-gray-600" data-payments-pitch>
                            {PAYMENTS_PITCH}{' '}
                            <a href={FEES_PATH} onClick={(e) => e.stopPropagation()} className="font-semibold text-[#EF6C33] hover:underline" data-see-fees>See fees</a>
                          </p>
                        )}
                        <p className="mt-3 text-sm text-gray-600">{p.description}</p>
                        {/* HESTIA's cards say what they build on ("Everything in Standard, plus"), as the site's do. */}
                        {product === 'forge_hestia' && p.lead && <p className="mt-4 text-xs font-semibold text-gray-800" data-plan-lead={p.key}>{p.lead}</p>}
                        <ul className="mt-4 space-y-2 text-xs text-gray-700">
                          {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-[#EF6C33]">✓</span><span>{f}</span></li>)}
                          {/* ARGUS's outside apps are on the way (the site says Coming soon too). */}
                          {((p as { coming_soon?: string[] }).coming_soon || []).map((f) => <li key={f} className="flex gap-2" data-coming-soon><span className="text-[#EF6C33]">✓</span><span>{f} (coming soon)</span></li>)}
                        </ul>
                      </button>
                    );
                  })}
                  {(cat?.plans || []).length === 0 && <div className="col-span-4 text-center text-amber-600 text-sm">No plans available: Stripe prices not configured.</div>}
                </div>
                {product === 'forge_hestia' && (
                  <div className="mt-6 text-center text-sm text-gray-600" data-hestia-note>
                    {cat?.note && <p>{cat.note}</p>}
                    <p className="mt-1 text-xs text-gray-500">
                      Custom Data Solutions or IDA Visual Analytics?{' '}
                      <a href={FORGE_BOOKING_URL} className="font-semibold text-gray-700 underline underline-offset-2 hover:text-gray-900" data-forge-discovery>Book a discovery call</a>
                    </p>
                  </div>
                )}
              </>
            );
          })()
        ) : (
          // SPARK: the approved step (SCOPE_SPARK_PLANS_SIGNUP_2026-11-12, Brandon 12 Nov 2026).
          // Free, or the volume slider (contacts, emails, texts and their price) plus a
          // feature tier on top (Standard +$0, Pro, Business). Leads are cards, none picked
          // (his one change to the mockup). One picker, shared with Plan & Pricing > SPARK.
          <div className="mx-auto max-w-4xl" data-spark-step>
            {(cat?.volumes || []).length === 0 && (
              <p className="mb-3 text-center text-sm text-amber-600">Paid SPARK plans can't be bought right now. SPARK Free is still available.</p>
            )}
            <SparkPlanPicker
              catalog={cat}
              cycle={cycle}
              onCycleChange={(c) => setCycle(c)}
              choice={{ free: sparkFree, volume, tier: (featureAddon || 'standard') as SparkTierKey }}
              onChoiceChange={(c) => {
                setSparkFree(c.free);
                setVolume(c.volume);
                setFeatureAddon(c.tier === 'standard' ? '' : c.tier);
              }}
              extra={sparkLeadsExtra}
              addOns={
                <SparkLeadsCards
                  leads={cat?.leads || null}
                  selected={leadsPkg}
                  onSelect={(k) => setLeadsPkg(k)}
                  cycle={cycle}
                  extraSlot={leadsMeta ? (() => {
                    const addonPerUnit = leadsMeta.addon_pricing
                      ? perMonth({ monthly_usd: leadsMeta.addon_unit_usd, pricing: leadsMeta.addon_pricing }, cycle)
                      : leadsMeta.addon_unit_usd;
                    return (
                      <div className="mt-3">
                        <label className="block text-xs text-gray-600 mb-1">Leads a month: <strong>{leadsCount}</strong> (includes {leadsMeta.included}; more in steps of {leadsMeta.increment} at {addonPerUnit != null ? money(addonPerUnit) : '-'} a month each)</label>
                        <input type="range" min={leadsMeta.included} max={leadsMeta.included + leadsMeta.increment * 40} step={leadsMeta.increment}
                          value={leadsCount} onChange={(e) => setLeadsCount(Number(e.target.value))} className="w-full accent-[#EF6C33]" />
                      </div>
                    );
                  })() : null}
                />
              }
            />
          </div>
        )}

        <div className="mt-10 flex flex-col items-center gap-3">
          {error && <div className="text-sm text-red-600">{error}</div>}
          {/* F-108 — two-button checkout: save the current config to the
              cart and either pick another platform (bundle discount) or
              go straight to Stripe. */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={saveAndPickAnother}
              className="rounded-lg border-2 border-[#EF6C33] bg-white px-6 py-3 text-sm font-semibold text-[#EF6C33] hover:bg-[#FFF7F2]"
            >
              {product === 'spark' || product === 'stella' ? '+ Add another product' : '＋ Add another platform'}
            </button>
            <button disabled={submitting || !email} onClick={handleContinue}
              className="rounded-lg bg-[#EF6C33] px-8 py-3 text-base font-semibold text-white shadow disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#d75a25]">
              {submitting ? 'Working…' : (
                product === 'spark' && pendingCart.length === 1
                  ? (pendingAllFree ? 'Start SPARK Free' : 'Continue to payment')
                  : product === 'stella' && pendingCart.length === 1
                  ? (pendingAllFree ? STELLA_FREE_BUTTON : STELLA_PAID_BUTTON)
                  : pendingAllFree
                  ? 'Get started free →'
                  : pendingCart.length > 1
                    ? `Continue to checkout (${pendingCart.length} items) →`
                    : 'Continue to checkout →'
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500">
            {product === 'spark' && pendingCart.length === 1
              ? (pendingAllFree ? 'No card needed. Move to a paid plan any time.' : "You'll see the full price on the payment page before anything is charged.")
              : product === 'stella' && pendingCart.length === 1
              ? (pendingAllFree ? STELLA_FREE_NOTE : STELLA_PAID_NOTE)
              : pendingAllFree
              ? "Free plans need no checkout. You'll set up your account next."
              : "Secure checkout. You'll set up your account right after payment."}
          </p>
          <p className="text-xs text-gray-500">
            By continuing you agree to the{' '}
            <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className="font-medium text-gray-700 underline underline-offset-2">Terms</a>
            {' '}and the{' '}
            <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className="font-medium text-gray-700 underline underline-offset-2">Privacy Policy</a>.
            {' '}Your business's data stays yours; we never sell it.
          </p>
        </div>
      </main>
    </div>
  );
}

// ── CartBanner (F-108) ────────────────────────────────────────────────

/**
 * Multi-product cart preview. Shown on both State 1 and State 2 above the
 * fold whenever the cart has at least one item. Lists each item with a
 * remove × button + edit link, shows the bundle discount when it would
 * apply, and offers a "Checkout (N items)" button that routes through
 * /signup/checkout-cart (or the legacy single-product /signup/checkout
 * when the cart only has one row).
 *
 * Buyer fields (email + name) live here too — entered ONCE rather than
 * once per platform — and are persisted to sessionStorage so they
 * survive page refreshes during configuration.
 */
function CartBanner({
  cart, email, name, cycle, submitting, error,
  onEmailChange, onNameChange, onRemove, onCheckout, onEdit,
  hideEmailFields,
}: {
  cart: CartItem[];
  email: string;
  name: string;
  cycle: BillingCycle;
  submitting: boolean;
  error: string | null;
  onEmailChange: (v: string) => void;
  onNameChange: (v: string) => void;
  onRemove: (p: CartProduct) => void;
  onCheckout: () => void;
  onEdit: (p: string) => void;
  hideEmailFields?: boolean;
}) {
  if (cart.length === 0) return null;
  const bundle = bundleDiscountPercent(cart);
  const labelFor = (it: CartItem): string => {
    if (it.product === 'oliver') return `${planDisplayName('oliver', it.plan)}${isFreeCartItem(it) ? ' (free)' : ''}`;
    if (it.product === 'stella') return planDisplayName('stella', it.plan);
    if (it.product === 'argus') return planDisplayName('argus', it.plan);
    if (it.product === 'forge_hestia') return planDisplayName('forge_hestia', it.plan);
    if (it.product === 'arion')  return `ARION ${it.plan.charAt(0).toUpperCase()}${it.plan.slice(1)}${it.seo ? ` + SEO ${it.seo}` : ''}`;
    // As on the invoice (Brandon, 12 Nov 2026): "SPARK 5k Pro", "SPARK 25k Standard", "+ Leads Growth".
    const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
    const tier = it.featureAddon ? cap(String(it.featureAddon)) : 'Standard';
    const lg = it.leads ? ` + Leads ${cap(String(it.leads))}` : '';
    if (it.plan === 'lite') return `SPARK Free${lg}`;
    return `SPARK ${it.volume} ${tier}${lg}`;
  };
  const accentFor: Record<string, string> = { oliver: THEME.oliver, spark: THEME.spark, arion: THEME.arion, stella: THEME.stella, argus: THEME.argus, forge_hestia: THEME.forge };
  return (
    <div className="mx-auto max-w-3xl mb-8 rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-gray-100 bg-gradient-to-r from-[#0B1C24] to-[#1a3540] px-5 py-3 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-[#EF6C33]">Your plan</div>
            <div className="text-sm font-semibold">
              {cart.length} platform{cart.length === 1 ? '' : 's'} queued
              {bundle > 0 && (
                <span className="ml-2 inline-block rounded-full bg-emerald-500/20 text-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase">
                  Bundle −{bundle}%
                </span>
              )}
            </div>
          </div>
          <div className="text-[10px] text-white/60">{cycle === 'annual' ? 'Annual billing' : 'Monthly billing'}</div>
        </div>
      </div>
      <ul className="divide-y divide-gray-100">
        {cart.map((it) => (
          <li key={it.product} className="flex items-center justify-between gap-3 px-5 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: accentFor[it.product] }} />
              <div className="text-sm font-medium text-gray-900 truncate">{labelFor(it)}</div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => onEdit(it.product)}
                className="text-[11px] text-gray-500 hover:text-gray-700 underline"
              >Edit</button>
              <button
                type="button"
                onClick={() => onRemove(it.product as CartProduct)}
                className="text-[11px] text-rose-600 hover:text-rose-700"
                aria-label={`Remove ${it.product} from your plan`}
              >Remove</button>
            </div>
          </li>
        ))}
      </ul>
      {!hideEmailFields && (
        <div className="px-5 py-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text" value={name} onChange={(e) => onNameChange(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33]"
          />
          <input
            type="email" value={email} onChange={(e) => onEmailChange(e.target.value)}
            placeholder="you@yourbusiness.com *"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#EF6C33] focus:ring-1 focus:ring-[#EF6C33]"
          />
        </div>
      )}
      {error && <div className="px-5 py-2 text-sm text-red-600">{error}</div>}
      <div className="border-t border-gray-100 bg-gray-50 px-5 py-3 flex items-center justify-between gap-3">
        <p className="text-[11px] text-gray-500">
          {bundle > 0
            ? `Bundle discount auto-applies at checkout: ${bundle}% off every recurring invoice for as long as you keep ${cart.length} platforms.`
            : 'Add a second platform to unlock 5% off every recurring invoice.'}
        </p>
        <button
          type="button"
          disabled={submitting || !email}
          onClick={onCheckout}
          className="rounded-lg bg-[#EF6C33] px-5 py-2 text-sm font-semibold text-white shadow hover:bg-[#d75a25] disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          {submitting ? 'Working…' : cart.every((c) => isFreeCartItem(c)) ? 'Get started free →' : `Checkout (${cart.length} item${cart.length === 1 ? '' : 's'}) →`}
        </button>
      </div>
    </div>
  );
}

export default SignupPage;
