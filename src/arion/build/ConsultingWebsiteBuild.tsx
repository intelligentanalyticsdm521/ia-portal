/**
 * arion/build/ConsultingWebsiteBuild.tsx — "AI website in minutes" on IA's
 * consulting path (Brandon's approved mockup, 6 Nov 2026, "Your consulting
 * path"): the same steps A to G and the same build as a business buying ARION
 * itself, for the client being onboarded. The calls go to arion
 * /arion/website-build as the consultant, on the client's business
 * (x-tenant-key = the client), marked consulting; steps A and B are filled in
 * from the client's Business Profile and Brand kit, which the onboarding
 * gathered. Ready adds Send it to the client: their invitation to the portal
 * (oliver-api finish-onboarding, the same send Save & Finish makes) and the
 * build marked sent.
 */
import { useMemo } from 'react';
import { useAccessToken } from '../../auth/useAccessToken';
import { useOliverApi } from '../../hooks/useOliverApi';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { buildApi, tenantTransport } from './buildApi';
import { WebsiteBuildWizard } from './WebsiteBuildWizard';

export function ConsultingWebsiteBuild({ tenantId }: { tenantId: string }) {
  const { getToken } = useAccessToken();
  const { postFounder } = useOliverApi();
  const api = useMemo(
    () => buildApi(tenantTransport({ getToken: async () => (await getToken()).accessToken, tenantId, consulting: true, extraHeaders: emergencyActAsHeaders })),
    [getToken, tenantId],
  );
  return (
    <div data-testid="consulting-website-build">
      <WebsiteBuildWizard
        api={api}
        path="consulting"
        onOpenPortal={() => { window.open(`/app/services/consulting/tenant-workspace/${encodeURIComponent(tenantId)}`, '_blank', 'noopener'); }}
        onSendToClient={async () => {
          await postFounder('/admin/onboard-client/finish-onboarding', { tenant_id: tenantId, defer_welcome: false });
        }}
      />
    </div>
  );
}

export default ConsultingWebsiteBuild;
