/**
 * forgePlansCatalog.ts - the words, plans and rules of FORGE Plan & Pricing
 * (/app/services/forge_plans?software=<slug>), PURE.
 *
 * Approved 19 Nov 2026 (Brandon: "forge mockup approved"): scope
 * scopes-and-research/SCOPE_FORGE_PLANS_PAGE_2026-11-19.md, mockup
 * walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html. His words (HESTIA plan locks
 * walk, step 2): "FORGE manage plan should list all the custom SaaS and then
 * let you pick from them at the top using a button that dynamically goes to
 * that software plan and then you can update it like the other 4, should
 * filter to whichever one you're currently subscribed to, if multiple then
 * just pick from the an order and it should say see our other custom software
 * solutions."
 *
 * HESTIA's plans are the plan ladder (hestiaPlanLadder.json, the one table
 * the locks and forge-api read): which plan has what, the list prices and the
 * yearly 10%. The checkout prices are Stripe's (/signup/catalog) and win when
 * they are read. The coming-soon software (IDA Visual Analytics & Custom
 * Reports, FORGE Database) carry the prices getida.ai shows (FACTS_GTM 1.2);
 * nothing is sold for them until each is live.
 *
 * Words shown to the business: plain American English, no em dashes, never
 * "tenant" (test/forge-plans-page.test.mjs reads them).
 */
import { PLAN_LADDER, PLAN_KEYS, featureRow, planAtLeast, planLabel, normalizePlan, type HestiaPlan } from './forgePlan';
import { VISUAL_ANALYTICS_NAME } from '../../lib/customReportsHome';

/** The page's address. */
export const FORGE_PLANS_ROUTE = '/app/services/forge_plans';

/** Book a discovery call (the same page as the sign-up's FORGE card, SignupPage FORGE_BOOKING_URL). */
export const FORGE_BOOKING_URL = 'https://book.getida.ai/intelligent-analytics/';

/** The hub this page sits under. */
export const PLAN_HUB_ROUTE = '/app/settings/plan-pricing';

export type ForgePlansSlug = 'hestia' | 'analytics' | 'database';

/**
 * The set order of the picker (scope question 2, the 13 Nov menu picker rule):
 * HESTIA, IDA Visual Analytics & Custom Reports, FORGE Database. New software
 * is added to the END of this list.
 */
export const FORGE_PLANS_ORDER: ForgePlansSlug[] = ['hestia', 'analytics', 'database'];

export interface ForgePlanDef {
  key: string;
  name: string;
  /** List price a month (the plan cards show this one, as getida.ai does). */
  monthly: number;
  /** The one line under the plan's name. */
  line: string;
  /** HESTIA: staff users the plan includes. */
  staff?: number;
  /** "Everything in Standard, plus" */
  lead?: string;
  /** What the plan includes (HESTIA's above Standard: the ladder's rows). */
  inc: Array<{ label: string; what?: string }>;
  /** Shown with a Coming soon tag. */
  soon?: string[];
}

export interface ForgePlansSoftware {
  slug: ForgePlansSlug;
  name: string;
  /** "HESTIA": the plan names read "HESTIA Pro". */
  short: string;
  /** The service key a business holds when it has this software (AppState.ownedProducts). */
  ownKey: string;
  /** On sale today. */
  live: boolean;
  words: string;
  plans: ForgePlanDef[];
}

/** HESTIA's staff users per plan (platform-api lib/hestiaStaff.js HESTIA_STAFF_INCLUDED; getida.ai Pricing). */
export const HESTIA_STAFF_INCLUDED: Record<HestiaPlan, number> = { standard: 5, pro: 10, premium: 25 };
/** The extra staff user add-on (oliver-api lib/addonCatalog.js). */
export const EXTRA_STAFF_ADDON = 'forge_hestia_extra_staff';
export const EXTRA_STAFF_MONTHLY = 15;

/** PBP-45 (28 Nov 2026 decisions, Wave 7): what the Extra staff users row says while seats cannot be bought in the app. */
export const STAFF_NOT_FOR_SALE_WORDS = "Not for sale in the app yet. Contact us and we'll add them for you.";

/** Can extra staff users be bought in the app? Only when the add-on offer is there and says on sale. PURE. */
export function staffSeatsForSale(offer: { on_sale?: boolean | null } | null | undefined): boolean {
  return !!offer && offer.on_sale === true;
}

/** What every HESTIA plan has (the mockup's Standard card; the ladder's Standard rows grouped). */
export const HESTIA_STANDARD_INCLUDES = [
  'Clients and case notes',
  'Assistance awards and services',
  'Providers and volunteers',
  'Funders and grant applications',
  'Reports and the Board summary',
  'Documents, Volunteer hours, Outcomes, Payments on assistance',
  'Organization Setup and Customize',
];

/** Rows a plan carries that are not one of the ladder's feature rows. */
const HESTIA_PLAN_EXTRAS: Partial<Record<HestiaPlan, Array<{ label: string; what?: string }>>> = {
  pro: [{ label: 'Donations on your website with IDA Shop' }],
};
const HESTIA_PLAN_SOON: Partial<Record<HestiaPlan, string[]>> = {
  premium: ['Volunteer self-service', 'Referrals between agencies', 'More than one program'],
};

/**
 * The rows a HESTIA plan ADDS over the plan below it, read from the ladder.
 * A row that owns menu pages of its own (Fundraising, People, Intake, Roles)
 * says what it does; a switch or a part of a page (Merging people, Board
 * review, the emails) is its name. PURE.
 */
export function hestiaPlanAdds(plan: HestiaPlan): Array<{ label: string; what?: string }> {
  const rows = PLAN_LADDER.features
    .filter((f) => f.plan === plan && plan !== PLAN_KEYS[0])
    .map((f) => (f.screens?.length && !f.switch && f.what ? { label: f.label, what: f.what } : { label: f.label }));
  return [...rows.slice(0, 1), ...(HESTIA_PLAN_EXTRAS[plan] ?? []), ...rows.slice(1)];
}

const hestiaPlans = (): ForgePlanDef[] => PLAN_LADDER.plans.map((p, i) => ({
  key: p.key,
  name: p.label.replace(/^HESTIA\s+/, ''),
  monthly: p.monthly,
  line: `${HESTIA_STAFF_INCLUDED[p.key]} staff users, volunteers free`,
  staff: HESTIA_STAFF_INCLUDED[p.key],
  ...(i > 0 ? { lead: `Everything in ${PLAN_LADDER.plans[i - 1].label.replace(/^HESTIA\s+/, '')}, plus` } : {}),
  inc: i === 0 ? HESTIA_STANDARD_INCLUDES.map((label) => ({ label })) : hestiaPlanAdds(p.key),
  ...(HESTIA_PLAN_SOON[p.key] ? { soon: HESTIA_PLAN_SOON[p.key] } : {}),
}));

export const FORGE_PLANS_SOFTWARE: Record<ForgePlansSlug, ForgePlansSoftware> = {
  hestia: {
    slug: 'hestia', name: 'HESTIA for Nonprofits', short: 'HESTIA', ownKey: 'forge_hestia', live: true,
    words: 'Case management, volunteers, funders and grants, and fundraising, in one place. One price for your whole organization.',
    plans: hestiaPlans(),
  },
  analytics: {
    // Its software key is SubNav's VISUAL_ANALYTICS_KEY (19 Nov 2026: its own software in the FORGE picker).
    slug: 'analytics', name: VISUAL_ANALYTICS_NAME, short: 'Visual Analytics', ownKey: 'visual_analytics', live: false,
    words: 'Dashboards and custom reports across your IDA data.',
    plans: [
      { key: 'standard', name: 'Standard', monthly: 49.99, line: '10 dashboards', inc: [{ label: '10 dashboards' }] },
      { key: 'pro', name: 'Pro', monthly: 149.99, line: 'Unlimited dashboards', lead: 'Everything in Standard, plus', inc: [{ label: 'Unlimited dashboards' }] },
      { key: 'business', name: 'Business', monthly: 399.99, line: 'Embedding and your branding', lead: 'Everything in Pro, plus', inc: [{ label: 'Embed dashboards in your own site' }, { label: 'Your branding' }] },
    ],
  },
  database: {
    slug: 'database', name: 'FORGE Database', short: 'FORGE Database', ownKey: 'forge_database', live: false,
    words: 'Your own database from IDA. Plan details come with the launch.',
    plans: [
      { key: 'starter', name: 'Starter', monthly: 19, line: 'Details at launch', inc: [] },
      { key: 'standard', name: 'Standard', monthly: 79, line: 'Details at launch', inc: [] },
      { key: 'pro', name: 'Pro', monthly: 299, line: 'Details at launch', inc: [] },
    ],
  },
};

/** Custom Data Solutions: a service, not a plan, so a card with Book a discovery call only. */
export const CUSTOM_DATA_SOLUTIONS = {
  name: 'Custom Data Solutions',
  words: 'Built with you around your data: data setup from $2,500 one time, data care from $299 a month.',
};

/** The FORGE software this business has, in the set order. PURE. */
export function ownedForgeSoftware(owned: ReadonlySet<string>): ForgePlansSlug[] {
  return FORGE_PLANS_ORDER.filter((s) => owned.has(FORGE_PLANS_SOFTWARE[s].ownKey));
}

/** The picker's buttons: the software this business has; a business with none sees all of them. PURE. */
export function pickerSoftware(owned: ReadonlySet<string>): ForgePlansSlug[] {
  const mine = ownedForgeSoftware(owned);
  return mine.length ? mine : [...FORGE_PLANS_ORDER];
}

/** Behind "See our other custom software solutions": the rest, only when the business has some. PURE. */
export function otherSoftware(owned: ReadonlySet<string>): ForgePlansSlug[] {
  const mine = ownedForgeSoftware(owned);
  return mine.length ? FORGE_PLANS_ORDER.filter((s) => !mine.includes(s)) : [];
}

/** The software the page opens on: the address's when it names one, else the first button. PURE. */
export function openSoftware(param: string | null | undefined, owned: ReadonlySet<string>): ForgePlansSlug {
  const p = String(param ?? '').trim().toLowerCase();
  if ((FORGE_PLANS_ORDER as string[]).includes(p)) return p as ForgePlansSlug;
  return pickerSoftware(owned)[0];
}

/** The page's address for a software (and the feature a lock card came from). PURE. */
export function forgePlansHref(software: ForgePlansSlug = 'hestia', o: { feature?: string | null } = {}): string {
  const q = new URLSearchParams({ software });
  if (o.feature) q.set('feature', o.feature);
  return `${FORGE_PLANS_ROUTE}?${q.toString()}`;
}

export const planOf = (sw: ForgePlansSlug, key: string | null | undefined): ForgePlanDef | null =>
  FORGE_PLANS_SOFTWARE[sw].plans.find((p) => p.key === key) ?? null;
const rank = (sw: ForgePlansSlug, key: string | null | undefined): number =>
  FORGE_PLANS_SOFTWARE[sw].plans.findIndex((p) => p.key === key);

/** "HESTIA Pro" */
export const planName = (sw: ForgePlansSlug, key: string): string =>
  `${FORGE_PLANS_SOFTWARE[sw].short} ${planOf(sw, key)?.name ?? ''}`.trim();

/**
 * The ladder row a lock card's feature names ("fundraising", "intake"), or
 * null. Only rows above the lowest plan are a reason to come here. PURE.
 */
export function lockFeature(feature: string | null | undefined): { key: string; label: string; plan: HestiaPlan } | null {
  const row = feature ? featureRow(String(feature)) : undefined;
  if (!row || row.plan === PLAN_KEYS[0]) return null;
  return { key: row.key, label: row.label, plan: row.plan };
}

/**
 * The plan chosen when the page opens: from a lock card, the lowest plan
 * that has the feature (when the business is below it); else the current
 * plan; else the first plan. PURE.
 */
export function initialPlan(sw: ForgePlansSlug, current: string | null, feature?: string | null): string {
  const f = sw === 'hestia' ? lockFeature(feature) : null;
  if (f && (!current || !planAtLeast(current, f.plan))) return f.plan;
  return current && planOf(sw, current) ? current : FORGE_PLANS_SOFTWARE[sw].plans[0].key;
}

/** Does this HESTIA plan have the lock card's feature ("Has Fundraising")? PURE. */
export function planHasFeature(planKey: string, feature?: string | null): boolean {
  const f = lockFeature(feature);
  return !!f && planAtLeast(planKey, f.plan);
}

export type Direction = 'same' | 'up' | 'down' | 'new';
/** What pressing the button does: nothing (same), now and prorated (up), at the renewal (down), checkout (new). PURE. */
export function direction(sw: ForgePlansSlug, current: string | null, selected: string): Direction {
  if (!current) return 'new';
  if (current === selected) return 'same';
  return rank(sw, selected) > rank(sw, current) ? 'up' : 'down';
}

/** The price shown for a plan: the list price, or a month of the yearly price (10% less). PURE. */
export function cyclePrice(monthly: number, cycle: 'monthly' | 'annual', annualPerMonth?: number | null): number {
  if (cycle === 'monthly') return monthly;
  if (typeof annualPerMonth === 'number' && annualPerMonth > 0) return annualPerMonth;
  return Math.round(monthly * (100 - PLAN_LADDER.annualDiscountPercent)) / 100;
}

/** "$1,234.50" PURE. */
export function money(v: number): string {
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "December 13, 2026" (UTC, the billing period's own day) and "Dec 13". PURE. */
export function longDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
export function shortDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** The words under the title. PURE. */
export function headline(sw: ForgePlansSlug, current: string | null, ownsAny: boolean): string {
  if (current) return `You're on ${planName(sw, current)}`;
  if (ownsAny) return `You're looking at ${FORGE_PLANS_SOFTWARE[sw].name}`;
  return 'Pick the custom software you want to look at';
}

/** The small line in a picker button. PURE. */
export function pickerSub(sw: ForgePlansSlug, current: string | null): string {
  const S = FORGE_PLANS_SOFTWARE[sw];
  if (current) return `Your plan: ${planOf(sw, current)?.name ?? current}`;
  return S.live ? `From ${money(S.plans[0].monthly)} a month` : 'Coming soon';
}

/** The Your plan button's words. PURE. */
export function buttonWords(sw: ForgePlansSlug, current: string | null, selected: string, renewsAt?: string | null): string {
  const name = planName(sw, selected).toUpperCase();
  const dir = direction(sw, current, selected);
  if (dir === 'same') return 'This is your current plan';
  if (dir === 'new') return `Get ${name}`;
  if (dir === 'up') return `Upgrade to ${name}`;
  const day = shortDay(renewsAt);
  return `Move down to ${name}${day ? ` on ${day}` : ''}`;
}

/** What locks when HESTIA moves down from `current` to `selected` (the ladder's rows; nothing is deleted). PURE. */
export function locksOnMoveDown(current: string, selected: string): string[] {
  const cur = normalizePlan(current);
  const sel = normalizePlan(selected);
  return PLAN_LADDER.features
    .filter((f) => planAtLeast(cur, f.plan) && !planAtLeast(sel, f.plan))
    .sort((a, b) => PLAN_KEYS.indexOf(a.plan) - PLAN_KEYS.indexOf(b.plan))
    .map((f) => f.label);
}

/** The staff-user warning on a move down, or null when everyone fits. PURE. */
export function staffWarning(o: { active: number | null; selected: string; extra: number; renewsAt?: string | null }): { head: string; body: string } | null {
  const included = HESTIA_STAFF_INCLUDED[normalizePlan(o.selected)];
  const cap = included + Math.max(0, o.extra || 0);
  if (o.active === null || o.active <= cap) return null;
  const over = o.active - cap;
  const day = longDay(o.renewsAt);
  return {
    head: `${o.active} staff users are active; ${planLabel(o.selected).replace(/^HESTIA\s+/, '')} has ${cap}.`,
    body: `${day ? `Before ${day}, pick` : 'Pick'} ${cap} to keep, or add ${over} extra staff user${over === 1 ? '' : 's'} (${money(EXTRA_STAFF_MONTHLY).replace('.00', '')} a month each).`,
  };
}

/** A coupon on the HESTIA subscription, as GET /billing/subscriptions carries it. */
export interface PlanDiscount { percent_off?: number | null; amount_off?: number | null; name?: string | null }

/** The percent a business's discount takes off, or 0 (an amount-off coupon is said, not worked out). PURE. */
export const discountPercent = (d: PlanDiscount | null | undefined): number =>
  d && typeof d.percent_off === 'number' && d.percent_off > 0 && d.percent_off <= 100 ? d.percent_off : 0;

/** "Your 60% discount" / "Your discount". PURE. */
export function discountWords(d: PlanDiscount | null | undefined): string | null {
  if (!d) return null;
  const pct = discountPercent(d);
  if (pct) return `Your ${pct}% discount`;
  return typeof d.amount_off === 'number' && d.amount_off > 0 ? 'Your discount' : null;
}

/** One row of the full comparison: what, then Standard / Pro / Premium (true, false or a number). PURE. */
export function comparisonRows(): Array<{ what: string; cells: Array<boolean | number> }> {
  const fixed: Array<[string, HestiaPlan]> = [
    ['Clients, assistance, services, providers, volunteers, funders, applications', 'standard'],
    ['Reports and Board summary', 'standard'],
    ['Documents, Volunteer hours, Outcomes, Payments on assistance', 'standard'],
    ['Organization Setup and Customize', 'standard'],
  ];
  const above = PLAN_LADDER.features
    .filter((f) => f.plan !== PLAN_KEYS[0])
    .sort((a, b) => PLAN_KEYS.indexOf(a.plan) - PLAN_KEYS.indexOf(b.plan))
    .map((f): [string, HestiaPlan] => [
      f.screens?.length && f.reports?.length ? `${f.label} (${f.screens.length} pages, ${f.reports.length} reports)` : f.label, f.plan,
    ]);
  return [
    ...[...fixed, ...above].map(([what, plan]) => ({ what, cells: PLAN_KEYS.map((k) => planAtLeast(k, plan)) })),
    { what: 'Staff users', cells: PLAN_KEYS.map((k) => HESTIA_STAFF_INCLUDED[k]) },
  ];
}

/** Words that never change. */
export const FINE_PRINT = 'Cancel or move down anytime · No long-term contract · Your records are never deleted';
export const UP_NOTE = 'Starts now. Today you pay only the difference for the rest of this month.';
export const MEMBER_BUTTON = 'Only a business admin can change the plan';
export const MEMBER_NOTE = 'Ask an admin on your team.';
export const COMING_SOON_BANNER = (name: string) =>
  `${name} is coming soon. These are its plans and prices. Press Tell me when it's ready and IDA lets you know the day it opens.`;

/** "HESTIA Pro and Premium" for a feature's plans (the lock card says the same). */
export { plansFrom as plansWithFeature } from './forgePlan';
