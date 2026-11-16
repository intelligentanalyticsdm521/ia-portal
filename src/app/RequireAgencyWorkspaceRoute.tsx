/**
 * RequireAgencyWorkspaceRoute - the agency workspace pages (Clients, Work,
 * Projects, Onboard client under /app/admin/consulting/*).
 *
 * The founder passes exactly as with RequireFounderRoute (unchanged). With the
 * agency platform switched on (MOCKUP_AGENCY_PLATFORM_2026-11-10, 16 Nov 2026),
 * a person working in their OWN agency passes too; the backends keep every
 * list and action to that agency's own clients. Anyone else, and anyone acting
 * inside a client's portal, goes to /app/overview.
 */
import { Navigate, Outlet } from 'react-router-dom';
import { useAgencyWorkspace } from '../hooks/useAgencyWorkspace';

export function RequireAgencyWorkspaceRoute() {
  const { canOpen } = useAgencyWorkspace();
  if (!canOpen) return <Navigate to="/app/overview" replace />;
  return <Outlet />;
}
