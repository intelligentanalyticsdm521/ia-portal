/**
 * ForgeSoftwareRouter — everything under /app/services/forge/:software/*.
 *
 * One route handles every screen of every FORGE build. The build's own entry
 * in forgeSoftware.ts says which screens exist; this maps them to components
 * and enforces the entitlement.
 *
 * The entitlement check is the whole reason this is a real component rather
 * than a pile of <Route>s: FORGE holds software written for individual
 * clients, so rendering one to a tenant that does not own it is a disclosure,
 * not a cosmetic slip. The API refuses too — it gates on the same
 * `forge_<slug>` key — but a page that renders and then sits empty looks like
 * a bug rather than a boundary, which is exactly what the IA tenant saw.
 */
import { Navigate, useParams } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { ForgeEntityPage } from './ForgeEntityPage';
import { ForgeOverviewPage } from './ForgeOverviewPage';
import { ForgeReceiptsPage } from './ForgeReceiptsPage';
import { ForgeReportsPage } from './ForgeReportsPage';
import { ForgeSetupPage } from './ForgeSetupPage';
import { ForgeRolesPage } from './ForgeRolesPage';
import { ForgeCustomizePage } from './ForgeCustomizePage';
import { ForgeIntakePage } from './ForgeIntakePage';
import { ForgeBoardReviewPage } from './ForgeBoardReviewPage';
import { ForgeBoardSummaryPage } from './ForgeBoardSummaryPage';
import { ForgePage } from './ForgePage';
import { Card, ForgeLayout } from './ForgeLayout';
import { softwareBySlug, softwareRoot, visibleScreens } from './forgeSoftware';
import { ForgePlanLocked, useForgePlanState } from './ForgePlanLock';
import { screenLock, LOWEST_PLAN, PLAN_LADDER } from './forgePlan';

/** Does any plan row above the lowest plan own this page? Only then does the page wait for the plan. */
const pageAboveLowestPlan = (slug: string, screenPath: string): boolean => slug === 'hestia'
  && PLAN_LADDER.features.some((f) => f.plan !== LOWEST_PLAN && (f.screens ?? []).includes(screenPath));

export function ForgeSoftwareRouter() {
  const params = useParams();
  const { ownedProducts } = useAppState();

  const slug = String(params.software ?? '');
  const software = softwareBySlug(slug);
  /* The organization's HESTIA plan (D-HESTIA-NO-PLAN-LADDER, 17 Nov 2026).
     Asked only for an organization that owns the software: anyone else gets
     the "not part of your plan" card below and forge-api is never called. */
  const { plan, settled: planSettled } = useForgePlanState(Boolean(software && ownedProducts.has(software.serviceKey)));

  // Unknown build — send them to the FORGE landing page rather than a 404 the
  // user can do nothing with.
  if (!software) return <Navigate to="/app/services/forge_overview" replace />;

  // `ownedProducts` is empty until bootstrap resolves; refusing then would
  // flash the not-available card on every hard reload.
  const settled = ownedProducts.size > 0;
  if (settled && !ownedProducts.has(software.serviceKey)) {
    return (
      <ForgePage>
        <ForgeLayout
          title={`${software.name} is not part of your plan`}
          subtitle="This is bespoke software built for another organization."
        >
          <Card>
            <p className="text-sm text-slate-600">
              FORGE builds are commissioned by a single organization and are only
              available to that organization. If you think you should have access
              to {software.name}, contact your account manager.
            </p>
          </Card>
        </ForgeLayout>
      </ForgePage>
    );
  }

  // The rest of the path after /forge/:software/ — screen, then optional id.
  const rest = (params['*'] ?? '').split('/').filter(Boolean);
  const [screenPath = '', maybeId] = rest;

  // A record is shown in a MODAL over its list, not on a page of its own —
  // the pattern every other product here uses. Old /<screen>/<id> links
  // (and anything already shared) redirect into that, so there is exactly
  // one record view and nothing that was sent out stops working.
  const visible = visibleScreens(software);
  if (maybeId && visible.some((s) => s.path === screenPath)) {
    return <Navigate to={`${softwareRoot(slug)}/${screenPath}?record=${encodeURIComponent(maybeId)}`} replace />;
  }

  const screen = visible.find((s) => s.path === screenPath);
  if (!screen) return <Navigate to={softwareRoot(slug)} replace />;

  const body = (() => {
    switch (screen.kind) {
      case 'overview': return <ForgeOverviewPage />;
      case 'reports': return <ForgeReportsPage />;
      case 'receipts': return <ForgeReceiptsPage />;
      case 'setup': return <ForgeSetupPage />;
      case 'roles': return <ForgeRolesPage />;
      case 'customize': return <ForgeCustomizePage />;
      /* Intake (Phase 3, D6): the page itself says when the organization has it off. */
      case 'intake': return <ForgeIntakePage />;
      case 'board_review': return <ForgeBoardReviewPage />;
      /* The board one-pager (stream P, D16): opened from Reports, printable. */
      case 'board_summary': return <ForgeBoardSummaryPage />;
      /* KEYED BY ENTITY, so moving between screens REMOUNTS the list instead of
         reusing one instance. Without the key, React reconciled Clients and
         Providers into the same component and none of its state was cleared:
         the previous screen's rows kept rendering under the new screen's
         heading and headers, and because those stale <tr>s all keyed on a
         primary key the new entity does not have, React saw duplicate keys and
         orphaned them into the DOM for good — every nav click stacking another
         screen's rows. Search, sort, filters and the page number leaked the
         same way; the rows were only the visible part. */
      case 'entity': return screen.entity ? <ForgeEntityPage key={screen.entity} entity={screen.entity} /> : null;
      default: return null;
    }
  })();

  if (!body) return <Navigate to={softwareRoot(slug)} replace />;

  /* A page the organization's plan does not have (pages/forge/forgePlan.ts,
     the plan table) shows the platform's "Not in your plan" card over the
     real page, with the plan that has it, its price and View plans. The page
     waits for the plan before it draws either, so a reload on a locked page
     never shows the page first; if the plan cannot be read the page draws as
     it always has, and forge-api refuses what the plan does not have. */
  if (pageAboveLowestPlan(slug, screen.path)) {
    if (!planSettled) {
      return <ForgePage><ForgeLayout title={screen.label} loading loadingLabel="Loading…" /></ForgePage>;
    }
    const lock = screenLock(screen.path, plan);
    if (lock) {
      return (
        <ForgePage>
          <ForgePlanLocked lock={lock}>
            {body}
          </ForgePlanLocked>
        </ForgePage>
      );
    }
  }
  return <ForgePage>{body}</ForgePage>;
}

export default ForgeSoftwareRouter;
