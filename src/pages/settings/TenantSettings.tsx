import { useCallback, useEffect, useRef, useState } from 'react';
import { PaymentsPayoutsCard } from "./PaymentsPayoutsCard";
import { UsageAndSalesAddOns } from '../../components/billing/UsageAndSalesAddOns';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { connectGoogle, getGoogleProperties, selectGoogleProperties, listArionSites, listGbpLocations, selectGbpLocation, disconnectGbp, getAgencyIdentity, getInternalIps, addInternalIp, removeInternalIp, type InternalIpEntry } from '../../lib/arionApi';
import { apiErrorMessage } from '../../lib/apiErrorMessage';
import { useOliverApi } from '../../hooks/useOliverApi';
import { PlatformTeamAccess } from './PlatformTeamAccess';
import { PhoneInput } from '../../components/PhoneInput';
// F-106 — Plan & Pricing hub (SubscriptionBillingTab)
import { ProductPlanStatus } from '../../components/ProductPlanStatus';
import { FORGE_PLANS_ROUTE, forgePlansHref, EXTRA_STAFF_MONTHLY } from '../forge/forgePlansCatalog';
import { useForgePlanState } from '../forge/ForgePlanLock';
import { planLabel as hestiaPlanLabel } from '../forge/forgePlan';
import { SparkPlanCardDetails } from '../../components/billing/SparkPlanCardDetails';
import { StellaPlanCardDetails } from '../../components/billing/StellaPlanCardDetails';
import { StellaPayrollSubtotalNote } from '../../components/stella/StellaPayrollAddon';
import { ArgusPlanCardDetails } from '../../components/billing/ArgusPlanCardDetails';
import { STELLA_CARD_DESC } from '../../lib/stellaPlans';
import { argusCardLevel } from '../../lib/argusPlans';
import { SubscriptionHistoryList } from '../../components/SubscriptionHistoryList';
import { useBillingViewer } from '../../hooks/useBillingViewer';
import { tierDisplayName } from '../../lib/tierLabels';
import {
  fetchSubscriptionsShared, createPortalSession,
  type SubscriptionsResponse, type ProductSubscription,
} from '../../lib/billingApi';
import {
  isSelfServeBillingProduct, planCardLine, rowForProduct, rowIsLive, SWITCH_TO_OWN_BUSINESS, formatLongDate,
  type CardState, type GatedProduct, type PlanRow,
} from '../../lib/productAccess';
import { PRODUCT_COLORS as THEME } from "../../config/productTheme";
import { BRAND } from "../../config/brand";

/* ------------------------------------------------------------------ */
/*  Types & constants                                                  */
/* ------------------------------------------------------------------ */

// 2026-09-01 — 'Notification Rules' and 'Security & Compliance' were removed,
// not hidden. Both were mockups with no backend and no prospect of one:
//   * Notification Rules listed five alerts (SSL expiry, performance drop, new
//     review, weekly rankings, security scan). Not one is implemented anywhere
//     in the platform, and the toggles saved to localStorage, so they were
//     per-browser as well as inert.
//   * Security & Compliance offered a password policy and session timeout we
//     cannot enforce — sign-in is handled by the identity provider, not by this
//     app — also stored in localStorage. Its one factual-sounding claim, "Audit
//     log is captured automatically", was false: platform.audit_log holds zero
//     rows and lib/auditLog.js has no callers in any service.
// What IS true about sign-in now lives on /app/account -> Sign-in.
const TABS = [
  'Organization',
  'Subscription & Billing',
  'Team',
  'Connected Accounts',
  'Data & Privacy',
] as const;
type Tab = typeof TABS[number];

const LS_PREFIX = 'iadm.tenant.';

function lsGet(key: string, fallback = ''): string {
  return localStorage.getItem(LS_PREFIX + key) || fallback;
}
function lsSet(key: string, value: string) {
  localStorage.setItem(LS_PREFIX + key, value);
}
function lsBool(key: string, fallback = false): boolean {
  const v = localStorage.getItem(LS_PREFIX + key);
  if (v === null) return fallback;
  return v === 'true';
}
function lsSetBool(key: string, v: boolean) {
  localStorage.setItem(LS_PREFIX + key, String(v));
}

/* ------------------------------------------------------------------ */
/*  Shared UI                                                          */
/* ------------------------------------------------------------------ */

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    // Top center, under the header: the bottom-right corner is the Ask ARGUS button, which covered it (9 Nov).
    <div role="status" data-settings-toast className="fixed left-1/2 top-20 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg bg-green-600 px-5 py-3 text-sm font-medium text-white shadow-lg">
      {message}
    </div>
  );
}

function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span className="text-sm text-gray-700">{label}</span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${checked ? 'bg-black' : 'bg-gray-300'}`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`}
        />
      </button>
    </label>
  );
}

function SectionLabel({ title, description }: { title: string; description?: string }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {description && <p className="mt-1 text-xs text-gray-500">{description}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tab: Organization                                                  */
/* ------------------------------------------------------------------ */

interface OrgProfile {
  tenantFullName?: string;
  /** The EIN as the IRS prints it (NN-NNNNNNN). Platform 040, D-BK5: the
   *  1099 filing file is refused until it is set. */
  taxId?: string | null;
  /** Optional shorthand used on customer-facing surfaces (booking pages,
   *  email From display name, customer portal). Falls back to
   *  tenantFullName when blank. */
  preferredBusinessName?: string;
  /** Tenant URL slug — drives subdomains on *.book.ia-dm.com,
   *  *.customer.ia-dm.com, *.crew.ia-dm.com. 1-63 chars, a-z 0-9 hyphens. */
  slug?: string;
  website?: string;
  email?: string;
  phone?: string;
  /** READ-ONLY composed one-liner from the API. The editable truth is the five
   *  below (PATCH accepts only those; sending `address` is refused with
   *  structured_address_required, which is what this form did from 1 Sep to
   *  25 Sep 2026 — every Save on this page failed). */
  address?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  stateProvince?: string;
  postalCode?: string;
  countryRegion?: string;
  logoUrl?: string | null;
  brandColor?: string | null;
  brandColorSecondary?: string | null;
  brandColorAccent?: string | null;
  billingEmail?: string | null;
  supportEmail?: string | null;
  /** Weekly hours of operation. `null` = not set. Stored as JSON on
   *  core.tenants.business_hours (migration 120). Shape:
   *  { mon: { open: 'HH:MM', close: 'HH:MM', closed: boolean }, ... } */
  businessHours?: BusinessHours | null;
}

type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
interface DayHours { open: string | null; close: string | null; closed: boolean }
type BusinessHours = Record<DayKey, DayHours>;

const DAY_ORDER: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

function defaultBusinessHours(): BusinessHours {
  return {
    mon: { open: '09:00', close: '17:00', closed: false },
    tue: { open: '09:00', close: '17:00', closed: false },
    wed: { open: '09:00', close: '17:00', closed: false },
    thu: { open: '09:00', close: '17:00', closed: false },
    fri: { open: '09:00', close: '17:00', closed: false },
    sat: { open: null,    close: null,    closed: true  },
    sun: { open: null,    close: null,    closed: true  },
  };
}

// Simple 7-row editor: open time + close time + "Closed" per day. `value=null`
// means the tenant hasn't set hours yet — we render the default template so
// they can adjust and save; we only actually flip draft.businessHours when
// the user edits a field (or clicks the Reset link).
function BusinessHoursEditor({
  value,
  onChange,
}: {
  value: BusinessHours | null;
  onChange: (next: BusinessHours) => void;
}) {
  const hours: BusinessHours = value ?? defaultBusinessHours();
  const isUnset = value === null;

  const updateDay = (day: DayKey, patch: Partial<DayHours>) => {
    const next: BusinessHours = { ...hours, [day]: { ...hours[day], ...patch } };
    onChange(next);
  };

  return (
    <div className="mt-2 rounded-md border border-gray-200 bg-white">
      {isUnset && (
        <div className="border-b border-gray-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
          No hours saved yet: showing suggested defaults (Mon–Fri 9–5). Adjust below and click Save.
        </div>
      )}
      <ul className="divide-y divide-gray-100">
        {DAY_ORDER.map(({ key, label }) => {
          const d = hours[key];
          return (
            <li key={key} className="flex flex-wrap items-center gap-3 px-3 py-2" data-tour={key === 'mon' ? 'business-hours-day' : undefined}>
              <span className="w-24 text-sm text-gray-700">{label}</span>
              <input
                type="time"
                value={d.open ?? ''}
                disabled={d.closed}
                onChange={(e) => updateDay(key, { open: e.target.value || null })}
                className="rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                aria-label={`${label} opening time`}
              />
              <span className="text-sm text-gray-400">to</span>
              <input
                type="time"
                value={d.close ?? ''}
                disabled={d.closed}
                onChange={(e) => updateDay(key, { close: e.target.value || null })}
                className="rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                aria-label={`${label} closing time`}
              />
              <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-xs text-gray-600" data-tour={key === 'sun' ? 'business-hours-closed' : undefined}>
                <input
                  type="checkbox"
                  checked={d.closed}
                  onChange={(e) => {
                    const closed = e.target.checked;
                    updateDay(key, closed
                      ? { closed: true, open: null, close: null }
                      : { closed: false, open: d.open ?? '09:00', close: d.close ?? '17:00' });
                  }}
                />
                Closed
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Canonical shared business profile (core.tenants) — the single record reused
// by OLIVER invoices/quotes/portal, ARION, SPARK, STELLA. Read/write via the
// shared /settings API (served by oliver-api, which owns core.tenants R/W).
//
// Exported so per-route page wrappers in pages/settings/SettingsRoutes.tsx
// can render this single tab standalone (Phase 1A — hamburger menu = one
// route per setting). The original tabbed TenantSettings page still works
// at /app/settings for back-compat + deep links.
export function OrganizationTab() {
  const { get, post, patch, ready } = useOliverApi();
  const [profile, setProfile] = useState<OrgProfile | null>(null);
  const [draft, setDraft] = useState<OrgProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setErrMsg(null);
    try {
      const s = await get<OrgProfile>('/settings');
      setProfile(s); setDraft(s);
    } catch (e) {
      setErrMsg((e as Error).message || 'Failed to load your business profile');
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => { if (ready) load(); }, [ready, load]);

  const set = (p: Partial<OrgProfile>) => setDraft((d) => d ? { ...d, ...p } : d);
  const changed = !!profile && !!draft && JSON.stringify(profile) !== JSON.stringify(draft);

  const handleSave = useCallback(async () => {
    if (!draft) return;
    setSaving(true); setErrMsg(null);
    try {
      const updated = await patch<OrgProfile>('/settings', {
        tenantFullName: draft.tenantFullName ?? '',
        preferredBusinessName: draft.preferredBusinessName ?? '',
        // Sent only when edited: '' clears it, undefined leaves it alone.
        ...((draft.taxId ?? '') !== (profile?.taxId ?? '') ? { taxId: draft.taxId ?? '' } : {}),
        slug: draft.slug ?? '',
        website: draft.website ?? '',
        email: draft.email ?? '',
        phone: draft.phone ?? '',
        // The address goes as its parts; '' clears a part (a dropped suite number).
        addressLine1: draft.addressLine1 ?? '',
        addressLine2: draft.addressLine2 ?? '',
        city: draft.city ?? '',
        stateProvince: draft.stateProvince ?? '',
        postalCode: draft.postalCode ?? '',
        // Logo and brand colors are not sent: Brand Identity is their one writer (D-PBP-S5-BIZPROFILE-DUP), and a
        // Business Profile save must never put back the colors it loaded over a newer Brand Identity change.
        billingEmail: draft.billingEmail ?? '',
        supportEmail: draft.supportEmail ?? '',
        // Only send businessHours when the user has actually edited them
        // (draft.businessHours !== undefined). Undefined = leave the DB alone
        // per the empty-value guard on the backend.
        ...(draft.businessHours !== undefined ? { businessHours: draft.businessHours } : {}),
      });
      setProfile(updated); setDraft(updated);
      setToast('Business profile saved: shared across all products');
    } catch (e) {
      // The API's own sentence ("An EIN is nine digits…"), not its JSON.
      setErrMsg(`Save failed: ${apiErrorMessage(e)}`);
    } finally {
      setSaving(false);
    }
  }, [draft, patch, profile]);

  if (loading || !draft) {
    return <div className="py-10 text-center text-sm text-gray-500">{errMsg || 'Loading business profile…'}</div>;
  }

  const cls = 'mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black';

  return (
    <div className="space-y-6">
      <p className="text-xs text-gray-500">
        This profile is shared everywhere: OLIVER invoices/quotes/portal, ARION, SPARK. Set it once here.
      </p>

      {errMsg && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errMsg}</div>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Business name <span className="text-red-500">*</span>
          </label>
          <input type="text" value={draft.tenantFullName || ''} onChange={(e) => set({ tenantFullName: e.target.value })} className={cls} placeholder="Your business name" />
          <p className="mt-1 text-xs text-gray-500">Your full legal/registered name. Used on invoices, Stripe, and contracts.</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Preferred business name <span className="text-gray-400">(optional)</span>
          </label>
          <input type="text" value={draft.preferredBusinessName || ''} onChange={(e) => set({ preferredBusinessName: e.target.value })} className={cls} placeholder="The short name customers know you by" />
          <p className="mt-1 text-xs text-gray-500">Shorter brand name shown on booking pages, customer portal, and emails. Defaults to your full business name.</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">EIN <span className="text-gray-400">(employer identification number)</span></label>
          <input type="text" inputMode="numeric" value={draft.taxId || ''} onChange={(e) => set({ taxId: e.target.value })} className={cls} placeholder="12-3456789" aria-label="EIN" />
          <p className="mt-1 text-xs text-gray-500">Nine digits from your IRS letter. Needed before STELLA can produce your 1099 filing file; it appears nowhere else.</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Website</label>
          <input type="url" value={draft.website || ''} onChange={(e) => set({ website: e.target.value })} className={cls} placeholder="https://example.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Contact email</label>
          <input type="email" value={draft.email || ''} onChange={(e) => set({ email: e.target.value })} className={cls} placeholder="hello@example.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Phone</label>
          <PhoneInput value={draft.phone || ''} onChange={(v) => set({ phone: v })} className={cls} placeholder="+1 (555) 555-5555" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Billing email <span className="text-gray-400">(optional)</span></label>
          <input type="email" value={draft.billingEmail || ''} onChange={(e) => set({ billingEmail: e.target.value })} className={cls} placeholder="Defaults to contact email" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Support email <span className="text-gray-400">(optional)</span></label>
          <input type="email" value={draft.supportEmail || ''} onChange={(e) => set({ supportEmail: e.target.value })} className={cls} placeholder="Defaults to contact email" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Address</label>
        <div className="mt-1 grid gap-3 sm:grid-cols-6">
          <input type="text" aria-label="Address line 1" value={draft.addressLine1 || ''} onChange={(e) => set({ addressLine1: e.target.value })} className={`${cls} sm:col-span-4`} placeholder="123 Main St" />
          <input type="text" aria-label="Address line 2" value={draft.addressLine2 || ''} onChange={(e) => set({ addressLine2: e.target.value })} className={`${cls} sm:col-span-2`} placeholder="Suite 4 (optional)" />
          <input type="text" aria-label="City" value={draft.city || ''} onChange={(e) => set({ city: e.target.value })} className={`${cls} sm:col-span-3`} placeholder="City" />
          <input type="text" aria-label="State or province" value={draft.stateProvince || ''} onChange={(e) => set({ stateProvince: e.target.value })} className={`${cls} sm:col-span-1`} placeholder="State" />
          <input type="text" aria-label="Postcode or ZIP" value={draft.postalCode || ''} onChange={(e) => set({ postalCode: e.target.value })} className={`${cls} sm:col-span-2`} placeholder="ZIP" />
        </div>
        <p className="mt-1 text-xs text-gray-500">Printed on invoices, quotes and the 1099 payer block.</p>
      </div>

      {/* The Tour and Self Guided of the How To "Set your business hours" (help/howto/business-hours.ts) point here. */}
      <div data-tour="business-hours">
        <label className="block text-sm font-medium text-gray-700">Business hours</label>
        <p className="mt-0.5 text-xs text-gray-500">
          Shown on booking pages, customer portal, invoices, and email signatures. Toggle a day
          <span className="mx-1 font-medium">Closed</span> if you don't operate that day.
        </p>
        <BusinessHoursEditor
          value={draft.businessHours ?? null}
          onChange={(next) => set({ businessHours: next })}
        />
      </div>

      {/* ONE home for the logo and the brand colors (D-PBP-S5-BIZPROFILE-DUP, 29 Nov 2026; memory one home per
          feature): Brand Identity is the brand kit's one writer (BrandIdentityPage, also Settings > ARION > Brand kit).
          This page shows them and links there, the way Your business shows what it borrows (YourBusinessPage Borrowed). */}
      <div className="rounded-md border border-gray-200 bg-gray-50 p-3" data-testid="business-profile-brand-borrowed" data-tour="business-profile-brand">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gray-700">Logo and brand colors</span>
          <Link to="/app/settings/brand-identity" className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 underline hover:text-gray-900">
            Edit on Brand Identity
          </Link>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-700">
          {draft.logoUrl
            ? <img src={draft.logoUrl} alt="Your logo" className="h-10 w-auto max-w-[120px] rounded border border-gray-200 bg-white object-contain p-1" />
            : <span>No logo yet.</span>}
          {(['brandColor', 'brandColorSecondary', 'brandColorAccent'] as const).map((key) => draft[key]
            ? <span key={key} title={draft[key] || ''} className="inline-block h-6 w-6 rounded border border-gray-300" style={{ background: draft[key] || undefined }} />
            : null)}
          <span className="basis-full">Your logo and colors are kept in Brand Identity and used on invoices, quotes, portals, emails and your website.</span>
        </div>
      </div>

      <div>
        <button type="button" onClick={handleSave} disabled={saving || !changed} data-tour="business-profile-save"
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50">
          {saving ? 'Saving…' : 'Save business profile'}
        </button>
      </div>

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tab: Subscription & Billing                                        */
/* ------------------------------------------------------------------ */

// F-106 — Real Plan & Pricing hub.
//
// Was a hardcoded placeholder with fake tier badges and an external link to
// the marketing site. Now drives the actual cross-product subscription
// experience the founder spec'd:
//   1. Live status per platform (from Stripe via /billing/subscriptions)
//   2. "Manage plan" → the product's own Plan & Pricing page (tier picker
//      → /billing/change → Stripe Checkout / proration / Subscription
//      Schedule downgrade depending on direction)
//   3. "Add this platform" → the product's Plan & Pricing page (same flow
//      starting from no existing sub)
//   4. "Manage billing in Stripe" → Stripe Customer Portal session
//      (handles cancel, payment-method updates, invoice history — all
//      without us building custom UI)
//   5. Pending-change banner at top — driven by /billing/pending-change
//
// Lives under /app/settings/plan-pricing (hamburger > Plan & Pricing).
interface ProductMeta {
  key: "oliver" | "spark" | "arion" | "stella" | "forge" | "argus";
  name: string;
  desc: string;
  accent: string;            // brand accent for the card's left rail
  /** Per-product Plan & Pricing route. OPTIONAL: STELLA, FORGE and ARGUS are
   *  live but have no self-serve plan page, and a "Manage plan" button
   *  pointing at a route that does not exist is the dead-link defect this
   *  release keeps removing. No path -> no button. */
  usagePath?: string;
}
const PLAN_HUB_PRODUCTS: ProductMeta[] = [
  { key: "oliver", name: "OLIVER", desc: "Field service operations: jobs, invoices, recurring", accent: THEME.oliver, usagePath: "/app/services/oliver_usage" },
  { key: "spark",  name: "SPARK",  desc: "Marketing & CRM: campaigns, lists, forms",             accent: THEME.spark, usagePath: "/app/services/spark_usage" },
  { key: "arion",  name: "ARION",  desc: "Website intelligence: SEO, security, performance",     accent: THEME.arion, usagePath: "/app/services/arion_usage" },
  // 2026-09-02 — the second row. All three are live and were missing from the
  // one page that is supposed to show every platform a business is paying for.
  // Colors are config/productTheme's (IA Brand Standards v2.1, 1 Nov 2026).
  // STELLA Free (13 Nov 2026): the card text without the dash the scope found.
  { key: "stella", name: "STELLA", desc: STELLA_CARD_DESC,                                      accent: THEME.stella },
  { key: "forge",  name: "FORGE",  desc: "Custom software, integrations, and platform builds",    accent: THEME.forge },
  { key: "argus",  name: "ARGUS",  desc: "Workflows, webhooks and your outside apps",              accent: THEME.argus },
];

export function SubscriptionBillingTab() {
  type SubsResp = SubscriptionsResponse;
  type ProdSub  = ProductSubscription;

  const { activeTenantId, ownedProducts } = useAppState();
  // D-PBP-S6-PLAN-FORGE (29 Nov 2026): a business can have HESTIA with no HESTIA subscription row (set up by
  // its agency, or a plan IA gave it): the FORGE card said Not subscribed with See FORGE plans while FORGE Plan &
  // Pricing said "You're on HESTIA Standard". The card now reads HESTIA the way that page does: the subscription
  // first, else the product the business has and FORGE's own plan for it.
  const ownsHestia = !!ownedProducts?.has?.('forge_hestia');
  const { plan: forgeHestiaPlan } = useForgePlanState(ownsHestia);
  const { getToken } = useAccessToken();
  // Who is looking (review 2026-10-08): only a business admin of THIS business
  // gets the payment-page buttons. The founder viewing a client and a team
  // member read why instead (the billing API refuses them as well).
  const viewer = useBillingViewer();
  const canBill = viewer === 'admin';
  const [data, setData] = useState<SubsResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openingPortal, setOpeningPortal] = useState<string | null>(null);
  const [portalNote, setPortalNote] = useState<{ key: string; text: string } | null>(null);
  // Bumped after the owner changes something on a card (Remove, Keep my plan),
  // so the cards re-read the plan once. Never polled.
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch once when the page mounts. Re-fetch trigger is bumped after the
  // user returns from the payment page (?refresh=1) or changes a card.
  const [searchParams, setSearchParams] = useSearchParams();
  const refresh = searchParams.get("refresh");

  useEffect(() => {
    if (!activeTenantId) return;
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        const t = await getToken();
        const r = await fetchSubscriptionsShared({
          token: t.accessToken, tenantId: activeTenantId, force: !!refresh || reloadKey > 0,
        });
        if (!cancelled) setData(r);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Your plan could not be loaded. Reload the page to try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    // Clear the ?refresh=1 marker once we've reloaded so back-button doesn't re-trigger.
    if (refresh) {
      const next = new URLSearchParams(searchParams);
      next.delete("refresh");
      setSearchParams(next, { replace: true });
    }
    return () => { cancelled = true; };
  }, [activeTenantId, getToken, refresh, searchParams, setSearchParams, reloadKey]);

  // Mirrors SELF_SERVE_PRODUCTS in oliver-api lib/productTier.js. FORGE and
  // ARGUS are live but not self-serve, so they open the tenant's general
  // billing portal instead of a product-scoped one.
  const PORTAL_SELF_SERVE = ["oliver", "spark", "arion"] as const;
  type PortalProduct = (typeof PORTAL_SELF_SERVE)[number];
  const portalProduct = (k?: ProductMeta["key"]): PortalProduct | undefined =>
    (PORTAL_SELF_SERVE as readonly string[]).includes(k ?? "") ? (k as PortalProduct) : undefined;

  async function openPortal(product?: ProductMeta["key"]) {
    if (!activeTenantId) return;
    const key = product || "any";
    setOpeningPortal(key);
    setPortalNote(null);
    try {
      const t = await getToken();
      const r = await createPortalSession({
        token: t.accessToken,
        tenantId: activeTenantId,
        product: portalProduct(product),
        returnUrl: window.location.origin + "/app/settings/plan-pricing?refresh=1",
      });
      if (r.mode === "portal" && r.url) {
        window.open(r.url, "_blank", "noopener,noreferrer");
      } else if (r.mode === "owner") {
        setPortalNote({ key, text: r.message || "This is the platform account. There is no card or invoice to manage." });
      }
    } catch (e) {
      setPortalNote({ key, text: e instanceof Error && e.message ? e.message : "The payment page did not open. Try again in a minute." });
    } finally {
      setOpeningPortal(null);
    }
  }

  // Index rows by product. A product with a live subscription and an ended
  // record shows the live one (rowForProduct).
  const rows: PlanRow[] = data?.subscriptions || [];
  const subByProduct = new Map<string, ProdSub>();
  for (const s of data?.subscriptions || []) if (rowIsLive(s)) subByProduct.set(s.product, s);
  const totalMonthly = (data?.subscriptions || []).filter((s) => rowIsLive(s)).reduce((sum, s) => sum + (s.monthly_usd || 0), 0);

  const BADGE: Record<CardState, { text: string; cls: string }> = {
    active: { text: "Active", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
    downgrade: { text: "Active", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
    ending: { text: "Ending", cls: "bg-amber-50 text-amber-700 border border-amber-200" },
    past_due: { text: "Payment failed", cls: "bg-red-50 text-red-700 border border-red-200" },
    // The product is still there in both of these: never "Not subscribed".
    payment_incomplete: { text: "Payment pending", cls: "bg-amber-50 text-amber-700 border border-amber-200" },
    paused: { text: "Paused", cls: "bg-amber-50 text-amber-700 border border-amber-200" },
    ended: { text: "Ended", cls: "bg-gray-100 text-gray-600 border border-gray-200" },
    never: { text: "Not subscribed", cls: "bg-gray-100 text-gray-500" },
  };
  // ARGUS included with another product's plan (D-ARGUS-CARD-NOT-SUBSCRIBED-WHEN-INCLUDED, 17 Nov 2026).
  const INCLUDED_BADGE = { text: "Included", cls: BADGE.active.cls };

  return (
    <div className="space-y-6">
      {/* SCOPE 2026-10-07 §5 — what used to be ONE "Downgrade scheduled" banner
          for the whole business (and read a STELLA downgrade as OLIVER's) is
          now one line on each product's own card, with its own Keep control. */}
      {/* The product cards are "Your products"; "Your subscriptions" below is
          every subscription, active and cancelled (20 Oct 2026). */}
      <SectionLabel
        title="Your products"
        description={data?.owner
          ? "Platform account: all products are included at no charge."
          : `Every ${BRAND.platformShortName} product you pay for, in one place. Open a product's plan to upgrade or downgrade, or remove one product without touching the others.`}
      />

      {!canBill && !data?.owner && (
        <div className="rounded-md border bg-gray-50 p-3 text-sm text-gray-700" data-billing-viewer-note={viewer}>
          {viewer === 'viewing_client'
            ? `You're viewing a client's business. ${SWITCH_TO_OWN_BUSINESS}`
            : 'Only a business admin can change billing. Ask an admin on your team.'}
        </div>
      )}
      {loading && <div className="rounded-md border bg-gray-50 p-3 text-sm text-gray-500">Loading your plan…</div>}
      {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {/* The link to AI and agent usage. No Sales card: Sales is a section of SPARK (Brandon, 6 Nov 2026). */}
      {!data?.owner && <UsageAndSalesAddOns canBill={canBill} />}

      {/* Per-platform cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PLAN_HUB_PRODUCTS.map((p) => {
          // The billing card's own line + controls are for the products the
          // billing API sells (ARGUS is page-gated but set up by IA).
          const gated = isSelfServeBillingProduct(p.key);
          const row = gated ? rowForProduct(rows, p.key) : null;
          const sub = subByProduct.get(p.key);
          const isActive = !!sub;
          const isOwner = !!data?.owner;
          // FORGE's card is HESTIA's when the business has it (16 Nov 2026, HESTIA sold on the pricing page): the
          // badge said Not subscribed beside "HESTIA Standard is on your plan" (seen on dev). Only the badge reads it.
          const hestiaLive = p.key === "forge" ? subByProduct.get("forge_hestia") : undefined;
          // HESTIA on the business with no subscription row (D-PBP-S6-PLAN-FORGE): the card is HESTIA's all the same.
          const hestiaOwnedOnly = p.key === "forge" && !hestiaLive && ownsHestia;
          const state: CardState = gated
            ? planCardLine(p.key as GatedProduct, row).state
            : isActive ? (sub?.cancel_at_period_end ? "ending" : "active")
            : hestiaLive ? (hestiaLive.cancel_at_period_end ? "ending" : "active")
            : hestiaOwnedOnly ? "active" : "never";
          // Product-aware: OLIVER "lite" is sold as "Payments" (free, 21 Oct 2026).
          const tierLabel = sub?.tier ? tierDisplayName(p.key, sub.tier) : null;
          // SPARK draws its own tier, volume, price and meters (12 Nov 2026, SparkPlanCardDetails).
          const isSpark = p.key === "spark";
          const sparkFree = isSpark && String(sub?.tier || "").toLowerCase() === "lite";
          // STELLA draws its own Free / paid / start-free states (13 Nov 2026, StellaPlanCardDetails).
          const isStella = p.key === "stella";
          const stellaFree = isStella && String(sub?.tier || "").toLowerCase() === "lite";
          // ARGUS draws its own plan, the level its products include and its plans (16 Nov 2026, ArgusPlanCardDetails).
          const isArgus = p.key === "argus";
          const ownCard = isSpark || isStella || isArgus;
          // The ARGUS card said "ARGUS Business, included with your SPARK Business plan." beside NOT SUBSCRIBED
          // (walk 17 Nov 2026): when its line says included, the badge says Included, from the same fact.
          const argusIncluded = isArgus && !isOwner && !!argusCardLevel(sub, (data?.subscriptions || []).filter((s) => rowIsLive(s))).via;
          const badge = loading ? null : argusIncluded ? INCLUDED_BADGE : BADGE[state];
          return (
            <div
              key={p.key}
              id={`plan-${p.key}`}
              className="relative overflow-hidden rounded-lg border bg-white p-4"
              style={{ borderLeft: `3px solid ${p.accent}` }}
              data-plan-card={p.key}
            >
              <div className="flex items-baseline justify-between">
                <div className="text-sm font-bold tracking-wide" style={{ color: p.accent }}>{p.name}</div>
                {badge && (
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${badge.cls}`}>
                    {badge.text}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-gray-500">{p.desc}</div>

              {/* Tier + price block (SPARK: SparkPlanCardDetails below) */}
              {isSpark && !loading && (
                <SparkPlanCardDetails sub={sub} isOwner={isOwner} canBill={canBill} onChanged={() => setReloadKey((k) => k + 1)} />
              )}
              {isArgus && !loading && (
                <ArgusPlanCardDetails sub={sub} rows={(data?.subscriptions || []).filter((s) => rowIsLive(s))} isOwner={isOwner} canBill={canBill} onChanged={() => setReloadKey((k) => k + 1)} />
              )}
              {isStella && !loading && (
                <StellaPlanCardDetails sub={sub} state={state} isOwner={isOwner} canBill={canBill} onChanged={() => setReloadKey((k) => k + 1)} />
              )}
              <div className={`mt-3 flex items-baseline gap-2 ${ownCard && !isOwner ? "hidden" : ""}`}>
                {tierLabel && (
                  <span className="inline-block rounded-md bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">
                    {tierLabel} tier
                  </span>
                )}
                {isOwner && (
                  <span className="text-xs text-gray-500">Included</span>
                )}
                {isActive && !isOwner && sub && sub.monthly_usd > 0 && (
                  <span className="text-sm font-bold text-gray-900 tabular-nums">
                    ${sub.monthly_usd.toFixed(2)}<span className="text-xs font-normal text-gray-500">/mo</span>
                  </span>
                )}
              </div>

              {/* The one line under the tier, and its control (§5). */}
              {gated && !loading && (
                <ProductPlanStatus
                  product={p.key as GatedProduct}
                  row={row}
                  owner={isOwner}
                  addTo={p.usagePath ?? null}
                  onChanged={() => setReloadKey((k) => k + 1)}
                  hideWhenNever={ownCard}
                />
              )}

              {/* FORGE (19 Nov 2026, approved mockup walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html screen 3): the
                  HESTIA line stays; "Integrations - Coming soon" is dropped (integrations are ARGUS's since 11 Nov;
                  scope question 8, recommended). HESTIA's plans and checkout moved to FORGE Plan & Pricing
                  (pages/forge/ForgePlansPage.tsx): this card opens it with Manage plan or See FORGE plans. */}
              {p.key === "forge" && !loading && !isOwner && (() => {
                const hestia = rowForProduct(rows, "forge_hestia");
                if (hestia && rowIsLive(hestia)) {
                  const renews = formatLongDate(hestia.current_period_end || null);
                  return (
                    <div className="mt-2 text-xs text-gray-600" data-plan-status="forge_hestia">
                      HESTIA {hestia.tier ? `${hestia.tier[0].toUpperCase()}${hestia.tier.slice(1)}` : ""} is on your plan{renews ? `. Renews ${renews}` : ""}.
                      <span className="mt-1 block" data-forge-card-extra-staff>Extra HESTIA staff users are ${EXTRA_STAFF_MONTHLY} a month each (volunteers are free). Manage plan shows how to add them.</span>
                    </div>
                  );
                }
                if (ownsHestia) {
                  return (
                    <div className="mt-2 text-xs text-gray-600" data-plan-status="forge_hestia">
                      {forgeHestiaPlan ? `${hestiaPlanLabel(forgeHestiaPlan)} is on your plan.` : "HESTIA is on your plan."}
                      <span className="mt-1 block" data-forge-card-extra-staff>Extra HESTIA staff users are ${EXTRA_STAFF_MONTHLY} a month each (volunteers are free). Manage plan shows how to add them.</span>
                    </div>
                  );
                }
                return (
                  <div className="mt-2 text-xs text-gray-600" data-forge-card-software>
                    HESTIA for Nonprofits, IDA Visual Analytics &amp; Custom Reports and FORGE Database.
                  </div>
                );
              })()}

              {/* Actions */}
              <div className="mt-4 flex flex-col gap-1.5">
                {p.key === "forge" ? (
                  // FORGE: Manage plan (was the dashed "Plan changes handled by us") when the business has HESTIA,
                  // else See FORGE plans (was HESTIA's three checkout buttons). Both open FORGE Plan & Pricing.
                  (hestiaLive || ownsHestia) && !isOwner ? (
                    <>
                      <Link
                        to={forgePlansHref("hestia")}
                        className="inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        data-forge-manage-plan
                      >
                        Manage plan
                      </Link>
                      {canBill && hestiaLive && (
                        <button
                          type="button"
                          onClick={() => openPortal(p.key)}
                          disabled={openingPortal === p.key}
                          className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          {openingPortal === p.key ? "Opening…" : "Payment method & invoices"}
                        </button>
                      )}
                      {portalNote?.key === p.key && <p className="text-xs text-gray-600">{portalNote.text}</p>}
                    </>
                  ) : (
                    <Link
                      to={FORGE_PLANS_ROUTE}
                      className="inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white"
                      style={{ background: p.accent }}
                      data-forge-see-plans
                    >
                      See FORGE plans
                    </Link>
                  )
                ) : isActive && stellaFree && !isOwner ? (
                  // STELLA Free: no card on file and nothing to invoice; "See paid plans" is in the card.
                  null
                ) : isActive && sparkFree && !isOwner ? (
                  // SPARK Free: no card on file and nothing to invoice; one way up.
                  <Link
                    to={p.usagePath || "/app/services/spark_usage"}
                    className="inline-flex items-center justify-center rounded-md bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]"
                  >
                    See paid plans
                  </Link>
                ) : isActive ? (
                  <>
                    {p.usagePath ? (
                      <Link
                        to={p.usagePath}
                        className="inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Manage plan
                      </Link>
                    ) : isStella || isArgus ? null : (
                      <span className="inline-flex items-center justify-center rounded-md border border-dashed border-gray-300 px-3 py-1.5 text-xs text-gray-500">
                        Plan changes handled by us
                      </span>
                    )}
                    {!isOwner && canBill && (
                      <button
                        type="button"
                        onClick={() => openPortal(p.key)}
                        disabled={openingPortal === p.key}
                        className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {openingPortal === p.key ? "Opening…" : "Payment method & invoices"}
                      </button>
                    )}
                    {portalNote?.key === p.key && <p className="text-xs text-gray-600">{portalNote.text}</p>}
                  </>
                ) : gated || isArgus ? null : p.usagePath ? (
                  <Link
                    to={p.usagePath}
                    className="inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white"
                    style={{ background: p.accent }}
                  >
                    Add {p.name} to your account
                  </Link>
                ) : (
                  <span className="inline-flex items-center justify-center rounded-md border border-dashed border-gray-300 px-3 py-1.5 text-xs text-gray-500">
                    {`Ask us about ${p.name}`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Below the platform cards: what each transaction costs, when the money
          lands, and the route to the payout bank. Product cards first — those
          are what a business came to this page for. */}
      <PaymentsPayoutsCard />

      {/* Total + the payment page link (when there's anything to manage). */}
      {data && data.hasAnySubscription && !data.owner && (
        <div className="flex items-center justify-between rounded-lg border bg-gray-50 p-4">
          <div>
            <div className="text-xs uppercase font-semibold text-gray-500">Combined monthly subtotal</div>
            <div className="text-2xl font-bold text-gray-900 tabular-nums">${totalMonthly.toFixed(2)}<span className="text-sm font-normal text-gray-500">/mo</span></div>
            <div className="mt-1 text-[11px] text-gray-500">
              Upgrades are prorated and annual discounts are applied on your invoice, so your next invoice may differ slightly from this estimate.
            </div>
            <StellaPayrollSubtotalNote />
          </div>
          {canBill && <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={() => openPortal(undefined)}
              disabled={openingPortal === "any"}
              className="inline-flex items-center rounded-md bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {openingPortal === "any" ? "Opening…" : "Payment method & invoices"}
            </button>
            {portalNote?.key === "any" && <p className="text-xs text-gray-600">{portalNote.text}</p>}
          </div>}
        </div>
      )}

      {/* Every subscription, active and cancelled, from the same read that
          decides what this business can use (Brandon, 20 Oct 2026). */}
      {!data?.owner && (
        <div className="border-t pt-4" data-section="subscription-history">
          <SectionLabel
            title="Your subscriptions"
            description="Every subscription on your account, active and canceled: what it covers, what it costs and when it ran."
          />
          <SubscriptionHistoryList rows={data?.history} loading={loading} />
        </div>
      )}

      {/* Invoice history lives on the payment page. */}
      <div className="border-t pt-4">
        <SectionLabel title="Invoice history" />
        <div className="mt-3 rounded-md border bg-gray-50 p-4 text-sm text-gray-600">
          Your invoices (with PDF downloads) and your payment method are on the payment page.
          Click <strong>Payment method &amp; invoices</strong> above, or on a product's card.
          To end one product without touching the others, use <strong>Remove</strong> on that product's card.
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tab: Team                                                          */
/* ------------------------------------------------------------------ */

// 2026-09-01 — Team Members was a MOCKUP. The table body was a single
// hardcoded row reading "Current User / user@example.com / Owner / Just now"
// — the same fake person for every business — and "Send invitation" only
// called setToast(...) with no API request at all. Nobody invited from this
// page has ever actually been invited.
//
// A real implementation existed the whole time at /app/team-access
// (PlatformTeamAccess), backed by live platform-api endpoints:
// GET /tenant-users, POST /tenant-users/invite, GET /tenant-invitations,
// PATCH /tenant-users/:id/role and /products. The settings tile simply pointed
// at the mockup instead. Aliased here under the old name so both routes land on
// the one working implementation — there is no second copy to drift out of sync.
export const TeamTab = PlatformTeamAccess;

/* ------------------------------------------------------------------ */
/*  Tab: Connected Accounts                                            */
/* ------------------------------------------------------------------ */

interface GooglePropertyModalProps {
  ga4Properties: Array<{ propertyId: string; displayName: string; account: string }>;
  gscSites: Array<{ siteUrl: string; permissionLevel: string }>;
  currentGa4PropertyId: string | null;
  loading: boolean;
  onSelect: (ga4PropertyId: string, gscSiteUrl: string) => void;
  onClose: () => void;
  tenantId?: string | null;
  siteId?: string | null;
  apiBaseUrl?: string;
  getToken?: () => Promise<{ accessToken: string }>;
  onRefreshProperties?: () => Promise<void> | void;
}

export function GooglePropertyModal({ ga4Properties, gscSites, currentGa4PropertyId, loading, onSelect, onClose, tenantId, siteId, apiBaseUrl, getToken, onRefreshProperties }: GooglePropertyModalProps) {
  const [selectedGa4, setSelectedGa4] = useState(currentGa4PropertyId || '');
  const [selectedGsc, setSelectedGsc] = useState('');
  const [provisioning, setProvisioning] = useState(false);
  const [provisionError, setProvisionError] = useState<string | null>(null);
  const [justCreated, setJustCreated] = useState<{ ga4?: string; gsc?: string; gbp?: string } | null>(null);

  const handleCreateNew = async () => {
    if (!tenantId || !siteId || !apiBaseUrl || !getToken) {
      setProvisionError('Missing site or business context for auto-provisioning.');
      return;
    }
    setProvisioning(true);
    setProvisionError(null);
    setJustCreated(null);
    try {
      const token = await getToken();
      const { autoProvisionGoogle } = await import('../../lib/arionApi');
      const resp = await autoProvisionGoogle({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId, siteId }) as { data?: { provision?: { ga4?: { ok?: boolean; propertyId?: string; error?: string }; gsc?: { ok?: boolean; siteUrl?: string; error?: string }; gbp?: { ok?: boolean; locationId?: string; error?: string } } } };
      const p = resp?.data?.provision;
      if (!p) {
        setProvisionError('Auto-provision returned an empty response.');
      } else {
        setJustCreated({
          ga4: p.ga4?.ok ? p.ga4.propertyId : undefined,
          gsc: p.gsc?.ok ? p.gsc.siteUrl : undefined,
          gbp: p.gbp?.ok ? p.gbp.locationId : undefined,
        });
        const fails: string[] = [];
        if (!p.ga4?.ok) fails.push(`GA4: ${p.ga4?.error || 'failed'}`);
        if (!p.gsc?.ok) fails.push(`GSC: ${p.gsc?.error || 'failed'}`);
        if (!p.gbp?.ok) fails.push(`GBP: ${p.gbp?.error || 'failed'}`);
        if (fails.length === 3) {
          setProvisionError(`Auto-provision failed:\n• ${fails.join('\n• ')}`);
        } else if (fails.length > 0) {
          setProvisionError(`Partial provision, some sub-tasks failed:\n• ${fails.join('\n• ')}`);
        }
        if (onRefreshProperties) await onRefreshProperties();
      }
    } catch (err) {
      setProvisionError((err as Error)?.message || 'Auto-provision failed');
    } finally {
      setProvisioning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-lg">
        <h3 className="text-lg font-semibold text-gray-900">Select Google Properties</h3>
        <p className="mt-1 text-sm text-gray-500">Choose which GA4 property and Search Console site to connect.</p>

        <div className="mt-4 space-y-4">
          {/* GA4 Property */}
          <div>
            <label htmlFor="ga4-select" className="block text-sm font-medium text-gray-700">GA4 Property</label>
            {ga4Properties.length === 0 ? (
              <p className="mt-1 text-sm text-gray-400">No GA4 properties found for this Google account.</p>
            ) : (
              <select
                id="ga4-select"
                value={selectedGa4}
                onChange={(e) => setSelectedGa4(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="">-- Select a property --</option>
                {ga4Properties.map((p) => (
                  <option key={p.propertyId} value={p.propertyId}>
                    {p.displayName} ({p.account}) - {p.propertyId}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* GSC Site */}
          <div>
            <label htmlFor="gsc-select" className="block text-sm font-medium text-gray-700">Search Console Site</label>
            {gscSites.length === 0 ? (
              <p className="mt-1 text-sm text-gray-400">No Search Console sites found for this Google account.</p>
            ) : (
              <select
                id="gsc-select"
                value={selectedGsc}
                onChange={(e) => setSelectedGsc(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="">-- Select a site --</option>
                {gscSites.map((s) => (
                  <option key={s.siteUrl} value={s.siteUrl}>
                    {s.siteUrl} ({s.permissionLevel})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Create-new (auto-provision) */}
        <div className="mt-5 border-t border-gray-200 pt-4">
          <button
            type="button"
            onClick={handleCreateNew}
            disabled={provisioning || !tenantId || !siteId}
            className="rounded-md border border-blue-600 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
          >
            {provisioning ? 'Creating...' : 'Create new GA4 + Search Console'}
          </button>
          {justCreated && (
            <div className="mt-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
              <p className="font-medium">Created successfully:</p>
              <ul className="mt-1 list-disc pl-5">
                {justCreated.ga4 && <li>GA4 property: {justCreated.ga4}</li>}
                {justCreated.gsc && <li>Search Console site: {justCreated.gsc}</li>}
                {justCreated.gbp && <li>Business Profile: {justCreated.gbp}</li>}
              </ul>
            </div>
          )}
          {provisionError && (
            <div className="mt-2 whitespace-pre-line rounded-md bg-red-50 p-3 text-sm text-red-700">{provisionError}</div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || (!selectedGa4 && !selectedGsc)}
            onClick={() => onSelect(selectedGa4, selectedGsc)}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save selections'}
          </button>
        </div>
      </div>
    </div>
  );
}

// 25 Nov 2026 (Gate D, scope SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 4 table B): the Google
// and Bing logic of this tab, word for word, as a hook. The tab below and the per-app pages under ARGUS >
// Connections > Integrations (pages/argus/integrationAppPages.tsx) both call it, so there is one copy of
// every API call, toast and confirm. The tab's screen is unchanged.
export function useConnectedAccounts() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [searchParams, setSearchParams] = useSearchParams();
  const apiBaseUrl = import.meta.env.VITE_ARION_API_BASE_URL as string;

  const [toast, setToast] = useState('');
  const [gaConnecting, setGaConnecting] = useState(false);
  const [gaConnected, setGaConnected] = useState(false);
  const [siteId, setSiteId] = useState<string | null>(null);

  // Property selector modal state
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [propertyModalLoading, setPropertyModalLoading] = useState(false);
  const [ga4Properties, setGa4Properties] = useState<Array<{ propertyId: string; displayName: string; account: string }>>([]);
  const [gscSites, setGscSites] = useState<Array<{ siteUrl: string; permissionLevel: string }>>([]);
  const [currentGa4PropertyId, setCurrentGa4PropertyId] = useState<string | null>(null);
  const [currentGa4PropertyName, setCurrentGa4PropertyName] = useState<string | null>(null);
  const [currentGa4MatchesDomain, setCurrentGa4MatchesDomain] = useState<boolean>(true);
  const [currentGscSiteUrl, setCurrentGscSiteUrl] = useState<string | null>(null);
  const [currentGscMatchesDomain, setCurrentGscMatchesDomain] = useState<boolean>(true);
  const [siteDomain, setSiteDomain] = useState<string | null>(null);

  // Load the first ARION site on mount so we have a siteId for API calls
  const siteLoadedRef = useRef(false);
  useEffect(() => {
    if (siteLoadedRef.current || !activeTenantId || !apiBaseUrl) return;
    siteLoadedRef.current = true;
    (async () => {
      try {
        const token = await getToken();
        const resp = await listArionSites({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId });
        const first = resp.sites?.[0];
        if (first) {
          setSiteId(first.siteId);
        }
      } catch (e) {
        console.warn('[ConnectedAccounts] Failed to load sites:', e);
      }
    })();
  }, [activeTenantId, apiBaseUrl, getToken]);

  // Once we have a siteId, probe Google connection state in the background. If the site
  // already has an OAuth token, getGoogleProperties() returns a currentGa4PropertyId (or at
  // least a non-error response), so we can reflect real "Connected" status in the UI
  // rather than always showing "Not connected".
  const probedRef = useRef(false);
  useEffect(() => {
    if (probedRef.current || !siteId || !activeTenantId || !apiBaseUrl) return;
    probedRef.current = true;
    (async () => {
      try {
        const token = await getToken();
        const resp = await getGoogleProperties({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
        const d = resp?.data;
        const hasProperty = !!d?.currentGa4PropertyId;
        const hasGsc = !!d?.currentGscSiteUrl;
        const hasGscSites = Array.isArray(d?.gscSites) && d.gscSites.length > 0;
        if (hasProperty || hasGsc || hasGscSites) setGaConnected(true);
        if (d?.currentGa4PropertyId) setCurrentGa4PropertyId(d.currentGa4PropertyId);
        if (d?.currentGa4PropertyName) setCurrentGa4PropertyName(d.currentGa4PropertyName);
        if (typeof d?.currentGa4MatchesDomain === 'boolean') setCurrentGa4MatchesDomain(d.currentGa4MatchesDomain);
        if (d?.currentGscSiteUrl) setCurrentGscSiteUrl(d.currentGscSiteUrl);
        if (typeof d?.currentGscMatchesDomain === 'boolean') setCurrentGscMatchesDomain(d.currentGscMatchesDomain);
        if (d?.site_domain) setSiteDomain(d.site_domain);
      } catch {
        // Endpoint returns an error when Google isn't connected — that's the normal "not connected" path.
      }
    })();
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  // Detect OAuth return: if google_connected=1 is in the URL, show property selector
  useEffect(() => {
    if (searchParams.get('google_connected') === '1' && siteId) {
      // Clear the param from the URL
      const next = new URLSearchParams(searchParams);
      next.delete('google_connected');
      setSearchParams(next, { replace: true });
      // Open property selector
      openPropertySelector();
    }
  }, [searchParams, siteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const openPropertySelector = useCallback(async () => {
    if (!siteId || !activeTenantId || !apiBaseUrl) return;
    setPropertyModalLoading(true);
    setShowPropertyModal(true);
    try {
      const token = await getToken();
      const resp = await getGoogleProperties({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
      setGa4Properties(resp.data.ga4Properties || []);
      setGscSites(resp.data.gscSites || []);
      setCurrentGa4PropertyId(resp.data.currentGa4PropertyId || null);
      if (resp.data.currentGa4PropertyId) setGaConnected(true);
    } catch (e: any) {
      console.error('[ConnectedAccounts] Failed to load Google properties:', e);
      setToast(e.message || 'Failed to load Google properties');
      setShowPropertyModal(false);
    } finally {
      setPropertyModalLoading(false);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const handleGoogleConnect = useCallback(async () => {
    if (!siteId || !activeTenantId || !apiBaseUrl) {
      setToast('No ARION site found. Create a site first.');
      return;
    }
    setGaConnecting(true);
    try {
      const token = await getToken();
      const returnUrl = window.location.origin + window.location.pathname + '?google_connected=1';
      const resp = await connectGoogle({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, setupMode: 'ARION_AUTO_SETUP', returnUrl });
      if (resp.authUrl) {
        window.location.href = resp.authUrl;
      }
    } catch (e: any) {
      console.error('[ConnectedAccounts] Google connect failed:', e);
      setToast(e.message || 'Failed to start Google connection');
      setGaConnecting(false);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const handlePropertySelect = useCallback(async (ga4PropertyId: string, gscSiteUrl: string) => {
    if (!siteId || !activeTenantId || !apiBaseUrl) return;
    setPropertyModalLoading(true);
    try {
      const token = await getToken();
      await selectGoogleProperties({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, ga4PropertyId, gscSiteUrl });
      setGaConnected(true);
      setShowPropertyModal(false);
      setToast('Google properties saved successfully');
    } catch (e: any) {
      console.error('[ConnectedAccounts] Failed to save property selection:', e);
      setToast(e.message || 'Failed to save property selection');
    } finally {
      setPropertyModalLoading(false);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  // Bing Webmaster Tools — Phase 2: one-click auto-connect via master account.
  const [bingStatus, setBingStatus] = useState<any>(null);
  const [bingAutoConnecting, setBingAutoConnecting] = useState(false);
  const [bingAutoResult, setBingAutoResult] = useState<any>(null);
  // Advanced path: client can still paste their own API key if they'd rather use their own account
  const [bingAdvancedOpen, setBingAdvancedOpen] = useState(false);
  const [bingKeyInput, setBingKeyInput] = useState('');
  const [bingVerifying, setBingVerifying] = useState(false);
  const [bingResult, setBingResult] = useState<any>(null);
  const bingLoadedRef = useRef(false);
  useEffect(() => {
    if (bingLoadedRef.current || !siteId || !activeTenantId || !apiBaseUrl) return;
    bingLoadedRef.current = true;
    (async () => {
      try {
        const token = await getToken();
        const { getBingStatus } = await import('../../lib/arionApi');
        const s = await getBingStatus({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
        setBingStatus(s);
      } catch { /* ignore */ }
    })();
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const handleBingAutoConnect = useCallback(async () => {
    if (!siteId || !activeTenantId || !apiBaseUrl) return;
    setBingAutoConnecting(true);
    setBingAutoResult(null);
    try {
      const token = await getToken();
      const { autoConnectBing, checkBingVerification, getBingStatus } = await import('../../lib/arionApi');
      // Phase 1: kick off — fast, writes DNS, returns immediately
      const kickoff = await autoConnectBing({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
      setBingAutoResult(kickoff);
      // Short-circuit if already verified
      if (kickoff.connected) {
        const s = await getBingStatus({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
        setBingStatus(s);
        setToast('Bing Webmaster Tools connected');
        return;
      }
      // Bail on non-pending failure
      if (!kickoff.pending) return;

      // Phase 2: poll check-verification every 8 s for up to 3 min. Each call is fast
      // (one Bing API roundtrip) so the portal timeout is not an issue.
      const deadline = Date.now() + 3 * 60 * 1000;
      let pollAttempts = 0;
      while (Date.now() < deadline) {
        pollAttempts += 1;
        await new Promise(r => setTimeout(r, 8000));
        try {
          const token2 = await getToken();
          const check = await checkBingVerification({ baseUrl: apiBaseUrl, bearerToken: token2.accessToken, tenantId: activeTenantId, siteId });
          if (check.connected) {
            const s = await getBingStatus({ baseUrl: apiBaseUrl, bearerToken: token2.accessToken, tenantId: activeTenantId, siteId });
            setBingStatus(s);
            setBingAutoResult({ ...kickoff, connected: true, pending: false });
            setToast('Bing Webmaster Tools connected');
            return;
          }
        } catch (e: any) {
          // One failed poll isn't fatal — keep trying until the deadline
          console.warn('[bing:poll]', pollAttempts, e?.message);
        }
      }
      // Hit the deadline without verification
      setBingAutoResult({
        ...kickoff,
        connected: false,
        stage: 'verify_timeout',
        error: 'DNS record is in place but Bing has not verified yet. This sometimes takes up to 15 minutes. Check back soon and click Connect again: the key is already written, so it should complete quickly.',
      });
    } catch (e: any) {
      setBingAutoResult({ connected: false, error: e.message || 'Auto-connect failed' });
    } finally {
      setBingAutoConnecting(false);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const handleBingVerify = useCallback(async () => {
    if (!siteId || !activeTenantId || !apiBaseUrl) return;
    const trimmed = bingKeyInput.trim();
    if (!trimmed) return;
    setBingVerifying(true);
    setBingResult(null);
    try {
      const token = await getToken();
      const { verifyBingKey, getBingStatus } = await import('../../lib/arionApi');
      const r = await verifyBingKey({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, apiKey: trimmed });
      setBingResult(r);
      if (r.verified) {
        setBingKeyInput('');
        setBingAdvancedOpen(false);
        const s = await getBingStatus({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
        setBingStatus(s);
        setToast('Bing Webmaster Tools connected' + (r.warning ? ': with warnings' : ''));
      }
    } catch (e: any) {
      setBingResult({ verified: false, error: e.message || 'Verification failed' });
    } finally {
      setBingVerifying(false);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken, bingKeyInput]);

  const handleBingDisconnect = useCallback(async () => {
    if (!siteId || !activeTenantId || !apiBaseUrl) return;
    if (!confirm('Disconnect Bing Webmaster Tools? Your stored API key will be removed from ARION.')) return;
    try {
      const token = await getToken();
      const { disconnectBing, getBingStatus } = await import('../../lib/arionApi');
      await disconnectBing({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
      const s = await getBingStatus({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
      setBingStatus(s);
      setToast('Bing disconnected');
    } catch (e: any) {
      setToast(e.message || 'Disconnect failed');
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const bingConnected = !!bingStatus?.connected;

  return {
    activeTenantId, getToken, apiBaseUrl, toast, setToast, gaConnecting, gaConnected, siteId,
    showPropertyModal, setShowPropertyModal, propertyModalLoading, ga4Properties, gscSites,
    currentGa4PropertyId, currentGa4PropertyName, currentGa4MatchesDomain, currentGscSiteUrl, currentGscMatchesDomain, siteDomain,
    openPropertySelector, handleGoogleConnect, handlePropertySelect,
    bingStatus, bingAutoConnecting, bingAutoResult, bingAdvancedOpen, setBingAdvancedOpen,
    bingKeyInput, setBingKeyInput, bingVerifying, bingResult,
    handleBingAutoConnect, handleBingVerify, handleBingDisconnect, bingConnected,
  };
}

export function ConnectedAccountsTab() {
  const {
    activeTenantId, getToken, apiBaseUrl, toast, setToast, gaConnecting, gaConnected, siteId,
    showPropertyModal, setShowPropertyModal, propertyModalLoading, ga4Properties, gscSites,
    currentGa4PropertyId, currentGa4PropertyName, currentGa4MatchesDomain, currentGscSiteUrl, currentGscMatchesDomain, siteDomain,
    openPropertySelector, handleGoogleConnect, handlePropertySelect,
    bingStatus, bingAutoConnecting, bingAutoResult, bingAdvancedOpen, setBingAdvancedOpen,
    bingKeyInput, setBingKeyInput, bingVerifying, bingResult,
    handleBingAutoConnect, handleBingVerify, handleBingDisconnect, bingConnected,
  } = useConnectedAccounts();

  // GSC and GBP share the same Google OAuth token as Google Analytics, so their
  // connection state follows gaConnected and their Connect/Reconnect buttons trigger
  // the same Google OAuth flow (which now requests the expanded `webmasters` write scope).
  // Bing Webmaster has its own per-site API-key flow (inline panel below).
  type Integration = { key: string; name: string; connected: boolean; sharesGoogleAuth: boolean; comingSoon: boolean };
  const OTHER_INTEGRATIONS: Integration[] = [
    { key: 'gsc', name: 'Google Search Console', connected: gaConnected, sharesGoogleAuth: true, comingSoon: false },
    { key: 'abc', name: 'Apple Business Connect', connected: false, sharesGoogleAuth: false, comingSoon: true },
  ];

  return (
    <div className="space-y-6">
      <SectionLabel title="Third-party integrations" description="Connect your external accounts to enable data syncing." />

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Google Analytics card -- functional */}
        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-gray-900">Google Analytics</div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${gaConnected ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className="text-xs text-gray-500">{gaConnected ? 'Connected' : 'Not connected'}</span>
              </div>
              {gaConnected && (currentGa4PropertyName || currentGa4PropertyId) && (
                <div className="mt-1 text-[11px] text-gray-600 truncate max-w-[280px]" title={currentGa4PropertyName || currentGa4PropertyId || ''}>
                  Connected to: <span className="font-medium text-gray-800">{currentGa4PropertyName || currentGa4PropertyId}</span>
                  {!currentGa4MatchesDomain && siteDomain && (
                    <span className="ml-1 text-amber-700" title={`This property's name doesn't match ${siteDomain}`}>⚠ doesn't match {siteDomain}</span>
                  )}
                </div>
              )}
              {gaConnected && !currentGa4PropertyId && (
                <div className="mt-1 text-[11px] text-amber-700">⚠ No GA4 property selected: click Change property</div>
              )}
            </div>
            <div className="flex gap-2">
              {gaConnected && (
                <button
                  type="button"
                  onClick={openPropertySelector}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Change property
                </button>
              )}
              <button
                type="button"
                disabled={gaConnecting || !siteId}
                onClick={handleGoogleConnect}
                title={gaConnected ? 'Run Google OAuth again to refresh scopes or switch accounts' : 'Start Google OAuth'}
                className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {gaConnecting ? 'Connecting...' : gaConnected ? 'Reconnect' : 'Connect'}
              </button>
            </div>
          </div>
        </div>

        {/* Sept-A F4 — Exclude internal traffic. One-click "Exclude my current
            network" (the server reads the caller's IP — nothing to look up or
            paste) + manual entries. IA platform entries render read-only. */}
        <InternalTrafficCard siteId={siteId} />

        {/* Bing Webmaster Tools — one-click auto-connect via master Bing account.
            Behind the scenes: adds the site under our master Bing account, writes a
            verification CNAME via Hostinger DNS, polls Bing until verified. Client
            sees only a Connect button. */}
        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-gray-900">Bing Webmaster Tools</div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${bingConnected ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className="text-xs text-gray-500">{bingConnected ? 'Connected' : 'Not connected'}</span>
              </div>
              {bingConnected && bingStatus?.siteUrl && (
                <div className="mt-1 text-[10px] text-gray-400">{bingStatus.siteUrl}</div>
              )}
            </div>
            {bingConnected ? (
              <button type="button" onClick={handleBingDisconnect} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={handleBingAutoConnect}
                disabled={bingAutoConnecting || !siteId}
                className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {bingAutoConnecting ? 'Connecting: verifying ownership...' : 'Connect'}
              </button>
            )}
          </div>

          {bingAutoConnecting && (
            <div className="mt-3 rounded border-l-2 border-blue-400 bg-blue-50 px-3 py-2 text-[11px] text-blue-800">
              Adding your site to Bing · writing DNS verification · checking every 8 seconds for Bing to confirm. This typically takes 30-90 seconds but can take up to 3 minutes.
            </div>
          )}

          {bingAutoResult && !bingAutoResult.connected && !bingAutoConnecting && (
            <div className="mt-3 rounded border-l-2 border-amber-400 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              {bingAutoResult.stage === 'verify_timeout'
                ? bingAutoResult.error
                : bingAutoResult.stage === 'dns_write'
                ? `Couldn't write the DNS record automatically (${bingAutoResult.error || 'unknown error'}). Click Connect again in a few minutes, or use the advanced option below to paste your own Bing API key.`
                : (bingAutoResult.error || 'Auto-connect failed. Try again or use the advanced option below.')}
            </div>
          )}

          {!bingConnected && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setBingAdvancedOpen(v => !v)}
                className="text-[10px] text-gray-400 hover:text-gray-600"
              >
                {bingAdvancedOpen ? '▾ Hide advanced' : '▸ Advanced: use my own Bing account'}
              </button>
              {bingAdvancedOpen && (
                <div className="mt-2 rounded border border-gray-200 bg-gray-50 p-3">
                  <div className="text-xs font-semibold text-gray-900">Paste your Bing Webmaster API key</div>
                  <ol className="mt-2 ml-4 list-decimal text-[11px] text-gray-600 space-y-0.5">
                    <li>Open <a href="https://www.bing.com/webmasters/" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">bing.com/webmasters</a> and sign in</li>
                    <li>Your site → Settings → API Access → API Key → Copy</li>
                  </ol>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      placeholder="Bing API key"
                      value={bingKeyInput}
                      onChange={e => setBingKeyInput(e.target.value)}
                      className="flex-1 rounded border border-gray-300 px-2 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleBingVerify}
                      disabled={bingVerifying || !bingKeyInput.trim()}
                      className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                    >
                      {bingVerifying ? 'Verifying...' : 'Verify & Connect'}
                    </button>
                  </div>
                  {bingResult && !bingResult.verified && (
                    <div className="mt-2 rounded border-l-2 border-red-400 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                      {bingResult.error === 'invalid_key' ? 'Bing rejected this key as invalid.' : (bingResult.error || 'Verification failed')}
                    </div>
                  )}
                  {bingResult?.verified && bingResult.warning && (
                    <div className="mt-2 rounded border-l-2 border-amber-400 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                      {bingResult.warning}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Other integration cards */}
        {OTHER_INTEGRATIONS.map((int) => (
          <div key={int.key} className="rounded-lg border bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-gray-900">{int.name}</div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${int.connected ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span className="text-xs text-gray-500">{int.connected ? 'Connected' : int.comingSoon ? 'Coming soon' : 'Not connected'}</span>
                </div>
                {int.key === 'gsc' && int.connected && currentGscSiteUrl && (
                  <div className="mt-1 text-[11px] text-gray-600 truncate max-w-[280px]" title={currentGscSiteUrl}>
                    Connected to: <span className="font-medium text-gray-800">{currentGscSiteUrl.replace(/^sc-domain:/, '')}</span>
                    {!currentGscMatchesDomain && siteDomain && (
                      <span className="ml-1 text-amber-700" title={`This GSC site doesn't match ${siteDomain}`}>⚠ doesn't match {siteDomain}</span>
                    )}
                  </div>
                )}
                {int.sharesGoogleAuth && (
                  <div className="mt-1 text-[10px] text-gray-400">Uses the same Google connection as Analytics</div>
                )}
              </div>
              {int.sharesGoogleAuth ? (
                <button
                  type="button"
                  disabled={gaConnecting || !siteId}
                  onClick={handleGoogleConnect}
                  title={int.connected ? 'Re-run Google OAuth to refresh scopes' : 'Start Google OAuth'}
                  className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  {gaConnecting ? 'Connecting...' : int.connected ? 'Reconnect' : 'Connect'}
                </button>
              ) : int.comingSoon ? null : (
                // PBP-29 (28 Nov 2026): a Connect that only said "Coming soon" goes behind the label; the card
                // keeps its "Coming soon" line until the connection is built.
                <button
                  type="button"
                  onClick={() => setToast('Coming soon')}
                  className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
                >
                  Connect
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Google Business Profile — has its own location picker for security.
            Separate from the shared-Google-OAuth flow because each tenant must
            explicitly choose WHICH GBP listing belongs to this site. */}
        <GbpIntegrationCard
          siteId={siteId}
          gaConnected={gaConnected}
          gaConnecting={gaConnecting}
          onConnectGoogle={handleGoogleConnect}
        />

        {/* OLIVER payment + lead-intake connections — moved here from the
            deprecated "Business Setup" page so every connection lives in one
            place. */}
        <OliverStripeConnectCard />
        <OliverLeadIntakeCard />
      </div>

      {/* Google property selector modal */}
      {showPropertyModal && (
        <GooglePropertyModal
          ga4Properties={ga4Properties}
          gscSites={gscSites}
          currentGa4PropertyId={currentGa4PropertyId}
          loading={propertyModalLoading}
          onSelect={handlePropertySelect}
          onClose={() => setShowPropertyModal(false)}
          tenantId={activeTenantId}
          siteId={siteId}
          apiBaseUrl={apiBaseUrl}
          getToken={getToken}
          onRefreshProperties={openPropertySelector}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  GBP Integration Card — explicit location picker (security fix)     */
/* ------------------------------------------------------------------ */

// Google Business Profile card (16 Nov 2026, D-ASKIDA-GBP-SAYS-NOT-OPEN): the
// business's own Google sign-in and the listing picker. It was a "Coming soon"
// tile from 28 Jun 2026 because the IA master service account auto-provision is a
// dead end on a personal Gmail; that auto-provision is not offered here (a new
// listing is created under the business's own Google account on Google Business Profile >
// Overview). An agency's client is told its agency connects it (Brandon, 16 Nov).

// ─── Sept-A F4: Exclude internal traffic card ──────────────────────────────
// Your own visits (and IA's) inflate every GA number this platform reports.
// This card keeps a per-site exclusion list: the plugin's gtag bootstrap asks
// /visitor-flags per browser and disables GA4 for listed networks. "Exclude
// my current network" needs zero copy-paste — the server sees the caller's IP.
export function InternalTrafficCard({ siteId }: { siteId: string | null }) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const apiBaseUrl = import.meta.env.VITE_ARION_API_BASE_URL as string;

  const [entries, setEntries] = useState<InternalIpEntry[]>([]);
  const [callerIp, setCallerIp] = useState<string>('');
  const [ga4Connected, setGa4Connected] = useState(true);
  const [manualIp, setManualIp] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const loadedRef = useRef(false);
  useEffect(() => {
    if (loadedRef.current || !siteId || !activeTenantId || !apiBaseUrl) return;
    loadedRef.current = true;
    (async () => {
      try {
        const token = await getToken();
        const r = await getInternalIps({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
        setEntries(r.data.entries);
        setCallerIp(r.data.caller_ip);
        setGa4Connected(r.data.ga4_connected);
      } catch (e) {
        console.warn('[InternalTraffic] load failed:', e);
      }
    })();
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const add = async (ip?: string) => {
    if (!siteId || !activeTenantId) return;
    setBusy(true);
    setNote(null);
    try {
      const token = await getToken();
      const r = await addInternalIp({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, ip });
      setEntries(r.data.entries);
      setManualIp('');
      setNote(r.data.push.pushed ? 'Saved and pushed to your website.' : 'Saved. It will reach your website with the next Google Analytics sync.');
    } catch (e: any) {
      setNote(e?.message || 'Could not save that address.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (ip: string) => {
    if (!siteId || !activeTenantId) return;
    setBusy(true);
    setNote(null);
    try {
      const token = await getToken();
      const r = await removeInternalIp({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, ip });
      setEntries(r.data.entries);
    } catch (e: any) {
      setNote(e?.message || 'Could not remove that address.');
    } finally {
      setBusy(false);
    }
  };

  const alreadyExcluded = !!callerIp && entries.some((e) => e.ip === callerIp);

  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="text-sm font-semibold text-gray-900">Exclude internal traffic</div>
      <p className="mt-1 text-xs text-gray-500">
        Keep your own visits out of your website analytics so the numbers reflect real customers.
        {!ga4Connected && ' (Takes effect once Google Analytics is connected.)'}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || !siteId || alreadyExcluded}
          onClick={() => add()}
          title={callerIp ? `Your current network: ${callerIp}` : undefined}
          className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {alreadyExcluded ? 'This network is excluded ✓' : 'Exclude my current network'}
        </button>
        <input
          type="text"
          value={manualIp}
          onChange={(e) => setManualIp(e.target.value)}
          placeholder="Or add an IP / range manually"
          className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs"
          style={{ minWidth: 180 }}
        />
        <button
          type="button"
          disabled={busy || !manualIp.trim() || !siteId}
          onClick={() => add(manualIp.trim())}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Add
        </button>
      </div>

      {note && <div className="mt-2 text-[11px] text-gray-600">{note}</div>}

      {entries.length > 0 && (
        <div className="mt-3 space-y-1">
          {entries.map((e) => (
            <div key={e.ip} className="flex items-center justify-between rounded border border-gray-100 bg-gray-50 px-2.5 py-1.5">
              <span className="font-mono text-[11px] text-gray-700">{e.ip}</span>
              {e.source === 'platform' ? (
                <span className="text-[10px] text-gray-400" title={`Managed by ${BRAND.platformName} for every site`}>{BRAND.platformName}</span>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(e.ip)}
                  className="text-[10px] font-medium text-rose-600 hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GbpIntegrationCard({ siteId, gaConnected, gaConnecting, onConnectGoogle }: {
  siteId: string | null;
  gaConnected: boolean;
  gaConnecting: boolean;
  onConnectGoogle: () => void;
}) {
  return <GbpIntegrationCardFull siteId={siteId} gaConnected={gaConnected} gaConnecting={gaConnecting} onConnectGoogle={onConnectGoogle} />;
}

/** The line an agency's client reads on the card. PURE. */
export function gbpAgencyNote(agencyName: string | null | undefined): string {
  const n = String(agencyName || '').trim() || 'Your service provider';
  return `${n} connects your Google Business Profile for you. Ask them to set it up, or connect it yourself here.`;
}

function GbpIntegrationCardFull({ siteId, gaConnected, gaConnecting, onConnectGoogle }: {
  siteId: string | null;
  gaConnected: boolean;
  gaConnecting: boolean;
  onConnectGoogle: () => void;
}) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const apiBaseUrl = import.meta.env.VITE_ARION_API_BASE_URL as string;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [currentlySelected, setCurrentlySelected] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [siteDomain, setSiteDomain] = useState<string | null>(null);
  const [noMatching, setNoMatching] = useState(false);
  const [showAll, setShowAll] = useState(false);
  // An agency's client: "<agency> connects your Google Business Profile for you" (arion-api GET /arion/agency/identity).
  const [agencyNote, setAgencyNote] = useState<string | null>(null);
  useEffect(() => {
    if (!activeTenantId || !apiBaseUrl) return;
    let alive = true;
    (async () => {
      try {
        const token = await getToken();
        const id = await getAgencyIdentity({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId });
        if (alive && id?.agencyClient === true) setAgencyNote(gbpAgencyNote(id.name));
      } catch { /* no note: the card works the same */ }
    })();
    return () => { alive = false; };
  }, [activeTenantId, apiBaseUrl, getToken]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedTitle, setSavedTitle] = useState<string | null>(null);

  const loadPicker = useCallback(async (all: boolean) => {
    if (!siteId || !activeTenantId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getToken();
      const res = await listGbpLocations({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, showAll: all });
      setLocations(res.data.locations || []);
      setCurrentlySelected(res.data.currently_selected);
      setSuggestion(res.data.suggestion);
      setSiteDomain(res.data.site_domain || null);
      setNoMatching(!!res.data.no_matching_locations);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load locations');
    } finally {
      setLoading(false);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const openPicker = useCallback(async () => {
    setPickerOpen(true);
    setShowAll(false);
    await loadPicker(false);
  }, [loadPicker]);

  const toggleShowAll = useCallback(async () => {
    const next = !showAll;
    setShowAll(next);
    await loadPicker(next);
  }, [showAll, loadPicker]);

  const handleSelect = useCallback(async (locationName: string) => {
    if (!siteId || !activeTenantId) return;
    setSaving(locationName);
    setErrorMsg(null);
    try {
      const token = await getToken();
      const res = await selectGbpLocation({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId, locationName });
      setCurrentlySelected(locationName);
      setSavedTitle(res.data.title);
      setTimeout(() => { setPickerOpen(false); setSavedTitle(null); }, 1500);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save location');
    } finally {
      setSaving(null);
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  const handleDisconnect = useCallback(async () => {
    if (!siteId || !activeTenantId) return;
    if (!confirm('Disconnect Google Business Profile? To use it again, press Connect and sign in with Google.')) return;
    try {
      const token = await getToken();
      await disconnectGbp({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId });
      setCurrentlySelected(null);
      window.location.reload();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to disconnect');
    }
  }, [siteId, activeTenantId, apiBaseUrl, getToken]);

  return (
    <>
      <div className="rounded-lg border bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-gray-900">Google Business Profile</div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${gaConnected ? 'bg-green-500' : 'bg-gray-300'}`} />
              <span className="text-xs text-gray-500">{gaConnected ? 'Connected' : 'Not connected'}</span>
            </div>
            <div className="mt-1 text-[10px] text-gray-400">Uses the same Google connection as Analytics</div>
            {agencyNote && (
              <div className="mt-2 max-w-md text-[11px] text-gray-600 leading-relaxed" data-tour="settings-gbp-agency">{agencyNote}</div>
            )}
            {gaConnected && (
              <div className="mt-1 text-[10px] text-blue-600">Press Select Business to choose which Google listing this website shows.</div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {gaConnected && (
              <button
                type="button"
                onClick={openPicker}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Select Business
              </button>
            )}
            <button
              type="button"
              disabled={gaConnecting || !siteId}
              onClick={onConnectGoogle}
              title={gaConnected ? 'Sign in with Google again (choose a different account if needed)' : 'Sign in with Google'}
              className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {gaConnecting ? 'Connecting...' : gaConnected ? 'Reconnect' : 'Connect'}
            </button>
            {gaConnected && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="text-[10px] text-red-600 hover:underline"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      </div>

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setPickerOpen(false)}>
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-[94vw] max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b">
              <div className="text-xs uppercase text-gray-500 tracking-wide">Google Business Profile</div>
              <div className="text-base font-bold text-gray-900 mt-0.5">
                Select the business for {siteDomain || 'this site'}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {showAll
                  ? 'Showing every listing on the connected Google account: pick the one for ' + (siteDomain || 'this site') + '.'
                  : 'Only listings matching this domain are shown.'}
              </div>
            </div>
            <div className="flex-1 overflow-auto px-5 py-4">
              {loading ? (
                <div className="text-sm text-gray-500 py-4 text-center">Loading your Google listings...</div>
              ) : errorMsg ? (
                <div className="bg-red-50 border-l-4 border-red-500 text-red-800 text-sm p-3 rounded">{errorMsg}</div>
              ) : locations.length === 0 ? (
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
                  <p className="text-sm font-semibold text-blue-900">
                    No Google listing found for {siteDomain || 'this site'}.
                  </p>
                  <p className="mt-1 text-xs text-blue-800">
                    No listing on the connected Google account matches this website. Press Show all if it is under another name, press Reconnect to choose a different Google account, or create a listing you own on Business Profile.
                  </p>
                  <Link to="/app/services/arion_business_overview" className="mt-3 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
                    Create my Business Profile
                  </Link>
                  {!showAll && (
                    <button
                      type="button"
                      onClick={toggleShowAll}
                      className="ml-3 text-xs font-medium text-blue-700 underline hover:text-blue-900"
                    >
                      Show all
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {locations.map((loc) => {
                    const isCurrent = currentlySelected === loc.location_name;
                    const isSuggested = suggestion === loc.location_name;
                    const isSaving = saving === loc.location_name;
                    return (
                      <div key={loc.location_name} className={`rounded-lg border p-3 ${isCurrent ? 'border-green-500 bg-green-50' : isSuggested ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-gray-900">{loc.title}</span>
                              {isSuggested && !isCurrent && <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded">Suggested (domain match)</span>}
                              {isCurrent && <span className="text-[10px] bg-green-600 text-white px-1.5 py-0.5 rounded">✓ Currently selected</span>}
                            </div>
                            {loc.address && <div className="text-xs text-gray-600 mt-0.5">{loc.address}</div>}
                            {loc.website_uri && <div className="text-xs text-gray-500 mt-0.5">{loc.website_uri}</div>}
                            {loc.category && <div className="text-[10px] text-gray-500 mt-0.5">{loc.category}</div>}
                          </div>
                          <button
                            type="button"
                            disabled={isSaving || isCurrent}
                            onClick={() => handleSelect(loc.location_name)}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${isCurrent ? 'bg-gray-200 text-gray-500 cursor-default' : 'bg-black text-white hover:bg-gray-800'} disabled:opacity-50`}
                          >
                            {isSaving ? 'Saving...' : isCurrent ? 'Selected' : 'Select'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {savedTitle && (
                <div className="mt-3 bg-green-50 border-l-4 border-green-500 text-green-800 text-sm p-3 rounded">
                  ✓ Saved. Now showing data for "{savedTitle}".
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t bg-gray-50 flex justify-between items-center">
              <div className="text-[10px] text-gray-500">
                Don't see your business? Click Reconnect to switch Google accounts.
              </div>
              <button onClick={() => setPickerOpen(false)} className="text-sm text-gray-600 hover:underline">Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  OLIVER connections — Stripe Connect + Lead Intake                   */
/* ------------------------------------------------------------------ */

/** The Stripe card's logic (25 Nov 2026, Gate D): shared with Integrations > Stripe, one copy of the calls. */
export function useOliverStripeConnect() {
  const { get, post, ready } = useOliverApi();
  const [st, setSt] = useState<{ connected: boolean; type?: string; stripeAccountId?: string; chargesEnabled?: boolean; payoutsEnabled?: boolean; readyToCharge?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setSt(await get<NonNullable<typeof st>>('/settings/stripe')); }
    catch { setSt({ connected: false }); }
  }, [get]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  async function connect() {
    setBusy(true); setErr(null);
    try {
      const r = await post<{ onboardingUrl: string }>('/settings/stripe/connect');
      if (r?.onboardingUrl) window.location.href = r.onboardingUrl;
      else setErr('No onboarding link returned. Try again shortly.');
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  const connected = !!st?.connected;
  const ready2 = !!st?.readyToCharge;

  return { st, busy, err, connect, connected, ready2 };
}

function OliverStripeConnectCard() {
  const { st, busy, err, connect, connected, ready2 } = useOliverStripeConnect();

  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-900">Stripe (Payments)</div>
          <div className="mt-1 flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${ready2 ? 'bg-green-500' : connected ? 'bg-amber-500' : 'bg-gray-300'}`} />
            <span className="text-xs text-gray-500">
              {ready2 ? 'Connected: ready to charge' : connected ? 'Connected: finish onboarding' : 'Not connected'}
            </span>
          </div>
          {connected && st?.stripeAccountId && (
            <div className="mt-1 text-[10px] text-gray-400">{st.type === 'express' ? 'Express' : 'Standard'} · {st.stripeAccountId}</div>
          )}
        </div>
        <button type="button" onClick={connect} disabled={busy}
          className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50">
          {busy ? 'Opening…' : ready2 ? 'Manage' : connected ? 'Continue setup' : 'Connect'}
        </button>
      </div>
      {err && <div className="mt-2 rounded border-l-2 border-red-400 bg-red-50 px-3 py-2 text-[11px] text-red-700">{err}</div>}
    </div>
  );
}

export interface LeadIntake { intake_key: string; post_url: string; header_name: string }

/** The Lead intake card's logic (25 Nov 2026, Gate D): shared with Integrations > Lead intake address. */
export function useOliverLeadIntake() {
  const { get, post } = useOliverApi();
  const [data, setData] = useState<LeadIntake | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try { setData(await get<LeadIntake>('/settings/lead-intake')); setShown(true); }
    catch { /* ignore */ }
    finally { setBusy(false); }
  }, [get]);

  async function rotate() {
    if (!confirm('Rotate the lead intake key? Existing integrations must be updated.')) return;
    setBusy(true);
    try { setData(await post<LeadIntake>('/settings/lead-intake/rotate')); }
    catch { /* ignore */ }
    finally { setBusy(false); }
  }

  return { data, shown, busy, load, rotate };
}

function OliverLeadIntakeCard() {
  const { data, shown, busy, load, rotate } = useOliverLeadIntake();

  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-900">Lead Intake (forms / Zapier)</div>
          <div className="mt-1 flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${data ? 'bg-green-500' : 'bg-gray-300'}`} />
            <span className="text-xs text-gray-500">{data ? 'Endpoint active' : 'Reveal endpoint'}</span>
          </div>
          <div className="mt-1 text-[10px] text-gray-400">External form submissions create OLIVER service requests.</div>
        </div>
        {!shown ? (
          <button type="button" onClick={load} disabled={busy}
            className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50">
            {busy ? 'Loading…' : 'Show'}
          </button>
        ) : (
          <button type="button" onClick={rotate} disabled={busy}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
            {busy ? '…' : 'Rotate key'}
          </button>
        )}
      </div>
      {data && (
        <div className="mt-3 space-y-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">POST URL</div>
            <input readOnly value={data.post_url} onClick={(e) => (e.target as HTMLInputElement).select()}
              className="mt-0.5 w-full rounded border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-[11px] text-gray-700" />
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{data.header_name}</div>
            <input readOnly value={data.intake_key} onClick={(e) => (e.target as HTMLInputElement).select()}
              className="mt-0.5 w-full rounded border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-[11px] text-gray-700" />
          </div>
        </div>
      )}
    </div>
  );
}


/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Tab: Data & Privacy                                                */
/* ------------------------------------------------------------------ */

interface ExportRequest {
  request_id: string;
  status: string;
  requested_at: string;
  requested_by: string | null;
  completed_at: string | null;
}

export function DataPrivacyTab() {
  // 2026-09-01 — this tab used to be a single button whose entire handler was
  //   setToast('Data export requested. You will receive an email when the
  //            export is ready.')
  // No request was filed, no email was ever sent, and no record existed that
  // anyone had asked. It now calls POST /data-privacy/export, which writes a
  // durable request row, emails the agency that has to fulfil it, and sends the
  // customer the acknowledgement the button promises.
  const { get, post, ready } = useOliverApi();
  const [latest, setLatest] = useState<ExportRequest | null>(null);
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState<{ agency_name: string | null; email: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c] = await Promise.all([
        get<{ latest: ExportRequest | null; open: boolean }>('/data-privacy/export'),
        get<{ agency_name: string | null; email: string | null }>('/data-privacy/contact').catch(() => null),
      ]);
      setLatest(s?.latest ?? null);
      setOpen(!!s?.open);
      setContact(c);
    } catch (e) {
      setErrMsg((e as Error).message || 'Could not load your export status.');
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => { if (ready) load(); }, [ready, load]);

  const handleExport = useCallback(async () => {
    setBusy(true);
    setErrMsg(null);
    try {
      const r = await post<{ already_open?: boolean; request_id: string; acknowledged_to?: string | null }>(
        '/data-privacy/export', {},
      );
      // Report what actually happened, including the address we acknowledged
      // to — the old copy claimed an email that was never sent.
      setToast(
        r?.already_open
          ? 'You already have an export request open.'
          : r?.acknowledged_to
            ? 'Request filed. Confirmation sent to ' + r.acknowledged_to + '.'
            : 'Request filed.',
      );
      await load();
    } catch (e) {
      setErrMsg('Could not file your request: ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [post, load]);

  const privacyContact = contact?.email;

  return (
    <div className="space-y-6">
      <SectionLabel
        title="Data export"
        description="Request a copy of all data associated with your organization."
      />

      {errMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errMsg}</div>
      )}

      {/* data-tour marks (D-PBP-S6-NO-SELFGUIDED, 29 Nov 2026): the Data & Privacy Tour and Self Guided. */}
      <div data-tour="privacy-export">
      {loading ? (
        <p className="text-sm text-gray-500">Checking your export status…</p>
      ) : open && latest ? (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <p className="font-medium">Export request open</p>
          <p className="mt-1">
            Requested {new Date(latest.requested_at).toLocaleDateString()}
            {latest.requested_by ? ' by ' + latest.requested_by : ''}. Your reference is{' '}
            <span className="font-mono text-xs">{latest.request_id}</span>.
          </p>
          <p className="mt-1">
            Exports are put together by a person, so this is not instant. You will get an email when it is ready.
          </p>
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={handleExport}
            disabled={busy}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {busy ? 'Filing request…' : 'Request data export'}
          </button>
          <p className="mt-2 text-xs text-gray-500">
            This files a request with {contact?.agency_name || 'your provider'} and emails you a confirmation with a
            reference number. A person prepares the export: it is not an instant download.
          </p>
          {latest && !open && (
            <p className="mt-2 text-xs text-gray-500">
              Last request: {new Date(latest.requested_at).toLocaleDateString()} ({latest.status}).
            </p>
          )}
        </div>
      )}
      </div>

      {/* Data retention */}
      <div className="border-t pt-4" data-tour="privacy-retention">
        <SectionLabel title="Data retention policy" />
        <div className="mt-2 rounded-lg border bg-gray-50 p-4 text-sm text-gray-600">
          <p>
            Your data is retained for the duration of your active subscription plus 90 days after cancellation.
            After the retention period, all personally identifiable information is permanently deleted.
            Aggregated, anonymized analytics data may be retained for product improvement purposes.
          </p>
          <p className="mt-2" data-tour="privacy-contact">
            {/* Was hardcoded to privacy@intelligentanalyticsdm.com — the wrong
                address to show a client served by any other agency. */}
            For questions about data retention or to request early deletion, contact{' '}
            {privacyContact
              ? <span className="font-medium text-gray-900">{privacyContact}</span>
              : <span className="text-gray-500">your provider using the contact details on your invoice</span>}.
          </p>
        </div>
      </div>

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main: TenantSettings                                               */
/* ------------------------------------------------------------------ */

export function TenantSettings() {
  // Allow deep-linking to a specific tab via ?tab=Connected%20Accounts etc.
  const [urlParams] = useSearchParams();
  const tabFromUrl = urlParams.get('tab');
  const isValidTab = (t: string | null): t is Tab => !!t && (TABS as readonly string[]).includes(t);
  const [activeTab, setActiveTab] = useState<Tab>(isValidTab(tabFromUrl) ? tabFromUrl : 'Organization');

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Page header */}
      <section className="rounded-lg border bg-white p-5">
        {/* D-PBP-S6-ASKIDA-ALLSETTINGS (29 Nov 2026): named as the link on All settings that opens it, and as Ask IDA names it. */}
        <h1 className="text-2xl font-semibold">Full settings</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your organization, team, integrations, and compliance.</p>
      </section>

      {/* Tab bar */}
      <div className="flex gap-1 overflow-x-auto rounded-lg border bg-white p-1">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'bg-black text-white'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <section className="rounded-lg border bg-white p-5">
        {activeTab === 'Organization' && <OrganizationTab />}
        {activeTab === 'Subscription & Billing' && <SubscriptionBillingTab />}
        {activeTab === 'Team' && <TeamTab />}
        {activeTab === 'Connected Accounts' && <ConnectedAccountsTab />}
        {activeTab === 'Data & Privacy' && <DataPrivacyTab />}
      </section>
    </div>
  );
}
