// PlanWall — the plan half of "by their subscription" for ONE page.
//
// ServiceRouter carried this inline, so a page mounted on its own route
// (App.tsx /app/spark/contact-scoring) skipped it: a Standard SPARK business
// opened Contact Scoring (Business, matrix 3) by URL. Every page, wherever it
// is mounted, goes through this one wall.
//
// 2026-10-11 (feature catalog): the wall reads platform-api's catalog answer
// for the page's key (features[key] on /me/entitlements, through the shared
// one-minute cache) — the same entry the menu's lock reads and the same entry
// the APIs refuse on. A decided allowed:false, or a feature cut from the
// product (availability "hidden"), shows the "Not in your plan" card with the
// catalog's `needs` ("SPARK Business"). Undecided ALLOWS: a page view is a
// read, and a paying business is never locked out by a hiccup.
import { useMemo, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { featureContext, planWallLocks, requirementLabel } from './navVisibility';
import { useProductAccess } from '../hooks/useProductAccess';
import { gateExemptServiceKey, planWallSkipsView } from '../lib/productAccess';
import FeatureLocked from './FeatureLocked';
import { productColor, productOfServiceKey } from '../config/productTheme';
import { SERVICE_CATALOG } from '../config/serviceCatalog';
import { tabbedPageLocks } from '../arion/arionNavMap';
import { LeadsPlanCard, SalesPlanAdds } from './spark/sales/SalesPlanCard';
import { SALES_PAGE_KEYS } from '../lib/salesPlans';

/**
 * A page whose lock card says one thing more: a SPARK Sales page, what its plan adds and its price,
 * and Find leads, the SPARK Leads package's price (Sales & Leads menu, 2 Nov 2026).
 */
const LOCK_EXTRAS: Record<string, (needs: string) => ReactNode> = {
  // The Shop's lock card shows no fees (Brandon, 8 Dec 2026: "we don't need to advertise this until they go to add
  // the shop"): the fees show on the Shop page once the Shop is on the plan (WebsiteShop.tsx ShopFeeTotals).
  spark_leadgen_new: () => <LeadsPlanCard inline />,
  ...Object.fromEntries(SALES_PAGE_KEYS.map((k) => [k, (needs: string) => <SalesPlanAdds needs={needs} />])),
};

export function PlanWall({ serviceKey, children }: { serviceKey: string | null | undefined; children: ReactNode }) {
  const product = productOfServiceKey(serviceKey);
  const { pathname, search } = useLocation();
  const { payload } = useProductAccess(pathname);
  const service = useMemo(
    () => SERVICE_CATALOG.find((s) => s.key === serviceKey) ?? null,
    [serviceKey],
  );
  const ctx = featureContext(payload);
  // A page holding several old pages (ARION navigation, 22 Oct 2026) locks only
  // when every tab is locked; each tab then walls itself (ArionPageTabs).
  const tabbed = tabbedPageLocks(serviceKey, ctx);
  const locked = !!serviceKey && (tabbed !== null ? tabbed : planWallLocks(serviceKey, ctx, gateExemptServiceKey(serviceKey)));

  if (!locked || !service || planWallSkipsView(serviceKey, search)) return <>{children}</>;
  return (
    <FeatureLocked
      name={service.displayName}
      description={service.description}
      requiredPlan={requirementLabel(serviceKey, ctx)}
      accent={productColor(product)}
      extra={serviceKey && LOCK_EXTRAS[serviceKey] ? LOCK_EXTRAS[serviceKey](requirementLabel(serviceKey, ctx)) : undefined}
    >
      {children}
    </FeatureLocked>
  );
}

export default PlanWall;
