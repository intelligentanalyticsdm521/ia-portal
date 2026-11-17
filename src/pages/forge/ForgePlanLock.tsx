/**
 * ForgePlanLock — what a HESTIA screen shows for something the organization's
 * plan does not have (D-HESTIA-NO-PLAN-LADDER, 17 Nov 2026).
 *
 * No new design: the page-sized lock IS the platform's "Not in your plan"
 * card (components/FeatureLocked.tsx), given the feature's name, the plan
 * that has it, and one more line with that plan's price and where the plan is
 * changed. Its "View plans" button goes to Plan & Pricing, as it does for
 * every other product. One row in a list (a switch on Customize, a report)
 * says the same thing in one line with the same small lock the menu uses.
 *
 * Which plan has what is forgePlan.ts (the table); the API refuses either way.
 */
import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import FeatureLocked from '../../components/FeatureLocked';
import { productColor } from '../../config/productTheme';
import { useForgeAccessState } from './useForge';
import {
  PLAN_PRICING_ROUTE, lockPriceLine, lockShortLine, normalizePlan, type HestiaPlan, type PlanLock,
} from './forgePlan';

/**
 * The organization's HESTIA plan, from /forge/me/access. null until it is
 * known (still loading, or it could not be read): nothing is drawn locked on
 * a guess, and the API is the gate either way.
 */
export function useForgePlan(load = true): HestiaPlan | null {
  return useForgePlanState(load).plan;
}

/** The plan, and whether the question has been answered (or has failed) yet. */
export function useForgePlanState(load = true): { plan: HestiaPlan | null; settled: boolean } {
  const { access, settled } = useForgeAccessState(load);
  const plan = !access || access.plan === undefined || access.plan === null ? null : normalizePlan(access.plan);
  return { plan, settled };
}

/** The "Not in your plan" card over the real page (or over one section of it, `compact`). */
export function ForgePlanLocked({ lock, description, compact, children }: {
  lock: PlanLock;
  /** One line saying what the feature does; the plan table's own sentence when left out. */
  description?: string;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div data-forge-plan-lock={lock.feature}>
      <FeatureLocked
        name={lock.label}
        description={description ?? (lock.what || undefined)}
        requiredPlan={lock.planLabel}
        accent={productColor('forge')}
        compact={compact}
        extra={<p className="text-sm text-slate-600" data-forge-plan-price>{lockPriceLine(lock)}</p>}
      >
        {children}
      </FeatureLocked>
    </div>
  );
}

/** One line beside one row: the lock, the plan and its price, and the way to Plan & Pricing. */
export function PlanLockNote({ lock, className = '' }: { lock: PlanLock; className?: string }) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 text-sm text-slate-600 ${className}`} data-forge-plan-lock={lock.feature}>
      <Lock size={13} aria-hidden="true" style={{ color: productColor('forge') }} />
      <span>{lockShortLine(lock)}</span>
      <a href={PLAN_PRICING_ROUTE} className="font-medium text-slate-900 underline underline-offset-2">View plans</a>
    </span>
  );
}
