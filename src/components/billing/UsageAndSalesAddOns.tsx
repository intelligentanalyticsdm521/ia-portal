// UsageAndSalesAddOns — on Plan & Pricing: the link to AI and agent usage.
//
// Brandon, 6 Nov 2026 (Property Maps walk, step 2): "We determined Sales is
// dead and its' just a regular SPARK feature we don't need a separate listing
// for it. Sales is just a navigation and feature of spark". So Plan & Pricing
// has NO Sales card: Sales is a section of SPARK (CRM & Marketing > Sales) and
// comes with the SPARK plan, like every other SPARK section.
import { Link } from 'react-router-dom';
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE } from '../../lib/usagePlan';

export function UsageAndSalesAddOns(_props: { canBill: boolean }) {
  return (
    <div className="space-y-3" data-plan-addons>
      <div className="rounded-md border p-3 text-sm text-gray-700" data-usage-link>
        <span className="font-semibold">{USAGE_PLAN_TITLE}: </span>
        how much of this month you have used, bigger plans, boosts and the agents.{' '}
        <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">Open {USAGE_PLAN_TITLE}</Link>
      </div>
    </div>
  );
}

export default UsageAndSalesAddOns;
