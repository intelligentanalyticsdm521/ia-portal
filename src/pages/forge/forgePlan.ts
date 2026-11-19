/**
 * forgePlan.ts — which HESTIA plan has which feature, as the screens show it
 * (D-HESTIA-NO-PLAN-LADDER, 17 Nov 2026).
 *
 * Brandon, about MS Moments (HESTIA Standard): "they are only on Standard so
 * they shouldn't be impacted by the new features it should just show them the
 * features with the locked and upgrade paths."
 *
 * THE TABLE is hestiaPlanLadder.json, the same file forge-api carries
 * (lib/hestiaPlanLadder.json there). test/forge-plan-ladder.test.mjs fails
 * when the two differ. Nothing in this file decides a plan: it reads the
 * table.
 *
 * THE API ENFORCES; THIS ONLY MIRRORS. forge-api refuses every route above
 * the organization's plan (403 plan_required). Screens use this file to show
 * a lock instead of a page that would be refused: the menu row keeps its
 * place with a lock, the page shows the platform's "Not in your plan" card
 * (components/FeatureLocked.tsx) with the plan that has it and See HESTIA plans
 * (FORGE Plan & Pricing, 19 Nov 2026; no price on the lock).
 *
 * The plan comes from GET /forge/me/access (`plan`). Until it is known
 * (null) nothing is drawn locked: a lock is a statement about what was
 * bought, and it is not made on a guess. The API refuses either way.
 *
 * Pure: no React, no import.meta.env, so it is tested directly.
 */
import LADDER from './hestiaPlanLadder.json';

export type HestiaPlan = 'standard' | 'pro' | 'premium';

export interface PlanRow { key: HestiaPlan; label: string; monthly: number }
export interface PlanFeatureRow {
  key: string;
  plan: HestiaPlan;
  label: string;
  /** What it does, in one sentence (rows above the lowest plan): the lock card says it. */
  what?: string;
  where: string;
  /** The menu pages this row owns (forgeSoftware.ts screen paths). */
  screens?: string[];
  /** The Customize > Features switch this row is. */
  switch?: string;
  /** The reports this row owns (forge-api report keys). */
  reports?: string[];
  /** The Reports dashboards this row owns. */
  reportAreas?: string[];
}

export const PLAN_LADDER = LADDER as {
  service: string;
  annualDiscountPercent: number;
  plans: PlanRow[];
  features: PlanFeatureRow[];
};

export const PLAN_KEYS: HestiaPlan[] = PLAN_LADDER.plans.map((p) => p.key);
export const LOWEST_PLAN: HestiaPlan = PLAN_KEYS[0];

/** The hub: Account menu (top right) > Business settings > Plan & Pricing (its FORGE card opens FORGE Plan & Pricing). */
export const PLAN_PRICING_ROUTE = '/app/settings/plan-pricing';
export const PLAN_PRICING_PATH = ['Account menu (top right)', 'Business settings', 'Plan & Pricing'];

/** forge-api's code for "your plan does not have this" (lib/planLadder.js there). */
export const PLAN_REQUIRED_CODE = 'plan_required';

/** The plan a stored word means. Anything that is not one of the three is the lowest paid plan, as in the API. */
export function normalizePlan(tier: unknown): HestiaPlan {
  const t = String(tier ?? '').trim().toLowerCase();
  return (PLAN_KEYS as string[]).includes(t) ? (t as HestiaPlan) : LOWEST_PLAN;
}

const planRow = (plan: HestiaPlan): PlanRow => PLAN_LADDER.plans.find((p) => p.key === plan) as PlanRow;
export const planLabel = (plan: unknown): string => planRow(normalizePlan(plan)).label;
export const planPrice = (plan: unknown): number => planRow(normalizePlan(plan)).monthly;

/** Is `plan` at or above `needed` on the ladder? */
export function planAtLeast(plan: unknown, needed: unknown): boolean {
  return PLAN_KEYS.indexOf(normalizePlan(plan)) >= PLAN_KEYS.indexOf(normalizePlan(needed));
}

/** What a locked thing says: the feature, the plan that has it and that plan's price. */
export interface PlanLock {
  /** The table row's key. */
  feature: string;
  /** "Fundraising", "Intake", "Board review". */
  label: string;
  /** What it does, in one sentence. */
  what: string;
  plan: HestiaPlan;
  /** "HESTIA Pro". */
  planLabel: string;
  priceMonthly: number;
}

const lockOf = (row: PlanFeatureRow | undefined, plan: HestiaPlan | null): PlanLock | null => {
  if (!row || plan === null || planAtLeast(plan, row.plan)) return null;
  return { feature: row.key, label: row.label, what: row.what ?? '', plan: row.plan, planLabel: planLabel(row.plan), priceMonthly: planPrice(row.plan) };
};

const rows = PLAN_LADDER.features;
export const featureRow = (key: string): PlanFeatureRow | undefined => rows.find((f) => f.key === key);

/** The lock on one row of the table for this plan; null when the plan has it, or the plan is not known yet. */
export const featureLock = (key: string, plan: HestiaPlan | null): PlanLock | null => lockOf(featureRow(key), plan);

/** The lock on a menu page (its path in forgeSoftware.ts: 'donations', 'intake', 'roles'). */
export const screenLock = (screenPath: string, plan: HestiaPlan | null): PlanLock | null =>
  lockOf(rows.find((f) => (f.screens ?? []).includes(screenPath)), plan);

/** The lock on a menu row, by its key (`forge_hestia_<path>`). Another software's rows are never locked here. */
export function navRowLock(navKey: string, plan: HestiaPlan | null): PlanLock | null {
  const m = /^forge_hestia_(.+)$/.exec(navKey);
  if (!m) return null;
  return screenLock(m[1].replace(/_/g, '-'), plan) ?? screenLock(m[1], plan);
}

/** The lock on a Customize > Features switch. */
export const switchLock = (switchKey: string, plan: HestiaPlan | null): PlanLock | null =>
  lockOf(rows.find((f) => f.switch === switchKey), plan);

/**
 * Customize > Features: the lock on one switch as the screen draws it. The
 * API's own answer (`locked` on the feature, with its plan) wins when it sent
 * one; otherwise the plan table. A locked switch is never ticked and cannot be
 * changed (forge-api refuses turning it on either way).
 */
export function featureSwitchLock(
  switchKey: string,
  feature: { locked?: boolean; plan?: string } | null | undefined,
  plan: HestiaPlan | null,
): PlanLock | null {
  const row = rows.find((f) => f.switch === switchKey);
  if (!row) return null;
  if (feature?.locked === true) {
    const needs = normalizePlan(feature.plan ?? row.plan);
    return { feature: row.key, label: row.label, what: row.what ?? '', plan: needs, planLabel: planLabel(needs), priceMonthly: planPrice(needs) };
  }
  if (feature?.locked === false) return null;
  return switchLock(switchKey, plan);
}

/** The lock on one report, and on one Reports dashboard. */
export const reportLock = (reportKey: string, plan: HestiaPlan | null): PlanLock | null =>
  lockOf(rows.find((f) => (f.reports ?? []).includes(reportKey)), plan);
export const reportAreaLock = (area: string, plan: HestiaPlan | null): PlanLock | null =>
  lockOf(rows.find((f) => (f.reportAreas ?? []).includes(area)), plan);

/** "$275 a month" */
export const priceWords = (lock: Pick<PlanLock, 'priceMonthly'>): string => `$${lock.priceMonthly} a month`;

/**
 * The lock card's line, in place of the upgrade sentence and the price (19 Nov
 * 2026, Brandon: "we don't need to put the prices here just go to the new
 * FORGE plan and pricing with friendly message here"): the plans that have
 * the feature, and that moving up keeps every record. No price: the plans and
 * their prices are on FORGE Plan & Pricing, which See HESTIA plans opens.
 */
export function lockFriendlyLine(lock: PlanLock): string {
  return `${lock.label} comes with ${plansFrom(lock.plan)}. Have a look at what each plan adds; when you're ready, `
    + 'you can move up in a couple of clicks and everything you have entered stays just as it is.';
}

/** "HESTIA Pro and Premium": the plan that has a feature and every plan above it. */
export function plansFrom(plan: HestiaPlan): string {
  const names = PLAN_KEYS.slice(PLAN_KEYS.indexOf(plan)).map((k) => planLabel(k).replace(/^HESTIA\s+/, ''));
  return `HESTIA ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}`;
}

/** The short form beside one row (a switch, a report in a list): "Part of HESTIA Pro." No price (19 Nov 2026). */
export const lockShortLine = (lock: PlanLock): string => `Part of ${lock.planLabel}.`;

/** The lock's button: "See HESTIA plans". */
export const LOCK_PLANS_LABEL = 'See HESTIA plans';

/**
 * Where a lock's button goes: FORGE Plan & Pricing on HESTIA, with the plan
 * that has the feature picked (forgePlansCatalog.ts initialPlan).
 */
export const lockPlansHref = (lock: Pick<PlanLock, 'feature'>): string =>
  `/app/services/forge_plans?software=hestia&feature=${encodeURIComponent(lock.feature)}`;

/** The menu row's lock says which plan: "HESTIA Pro". */
export const lockNeeds = (lock: PlanLock): string => lock.planLabel;

/** Did the API refuse this because of the plan? (ForgeApiError.code; any object with a `code` is read.) */
export function isPlanRefusal(err: unknown): boolean {
  return Boolean(err && typeof err === 'object' && (err as { code?: unknown }).code === PLAN_REQUIRED_CODE);
}

/**
 * An opt-in menu row (Intake, Board review) is left out of the menu until its
 * switch is on. Below its plan it is SHOWN, with a lock: the organization
 * cannot turn it on, and a hidden row would hide what the next plan adds.
 */
export const optInRowShown = (navKey: string, plan: HestiaPlan | null, switchedOn: boolean): boolean =>
  switchedOn || navRowLock(navKey, plan) !== null;
