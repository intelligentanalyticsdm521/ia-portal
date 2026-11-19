/**
 * ForgePlanLock — what a HESTIA screen shows for something the organization's
 * plan does not have (D-HESTIA-NO-PLAN-LADDER, 17 Nov 2026).
 *
 * No new design: the page-sized lock IS the platform's "Not in your plan"
 * card (components/FeatureLocked.tsx), given the feature's name and the plan
 * that has it. Since 19 Nov 2026 (Brandon: "we don't need to put the prices
 * here just go to the new FORGE plan and pricing with friendly message
 * here"; approved mockup walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html,
 * screen 2) it says no price: one friendly line in place of the upgrade
 * sentence, and See HESTIA plans opens FORGE Plan & Pricing with the plan
 * that has the feature picked. Other products keep View plans to the hub.
 * One row in a list (a switch on Customize, a report) says "Part of HESTIA
 * Pro." with the same small lock the menu uses, and the same link.
 *
 * Which plan has what is forgePlan.ts (the table); the API refuses either way.
 */
import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import FeatureLocked from '../../components/FeatureLocked';
import { productColor } from '../../config/productTheme';
import { useForgeAccessState } from './useForge';
import {
  LOCK_PLANS_LABEL, lockFriendlyLine, lockPlansHref, lockShortLine, normalizePlan, type HestiaPlan, type PlanLock,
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
        sentence={lockFriendlyLine(lock)}
        plansHref={lockPlansHref(lock)}
        plansLabel={LOCK_PLANS_LABEL}
      >
        {children}
      </FeatureLocked>
    </div>
  );
}

/** One line beside one row: the lock, the plan (no price), and See HESTIA plans to FORGE Plan & Pricing. */
export function PlanLockNote({ lock, className = '' }: { lock: PlanLock; className?: string }) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 text-sm text-slate-600 ${className}`} data-forge-plan-lock={lock.feature}>
      <Lock size={13} aria-hidden="true" style={{ color: productColor('forge') }} />
      <span>{lockShortLine(lock)}</span>
      <a href={lockPlansHref(lock)} className="font-semibold text-[#0F3D2E] underline underline-offset-2" data-forge-plan-link>{LOCK_PLANS_LABEL}</a>
    </span>
  );
}
