/**
 * Hosting > Backups says only what is true (22 Oct 2026, found with ARION
 * sites piece 4: the page printed "Daily Automatic / Enabled / Daily" for every
 * site whatever was true).
 *
 * A site we publish (static): every publish is kept whole on our side, and any
 * earlier one can be put back from Website > Staging's publish history; that
 * IS the backup, so the page counts the versions kept and the newest.
 * A WordPress site: the host's own backup; we show its date only when the
 * hosting record carries one, and otherwise say we have not confirmed it.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, SidebarCard, InfoCard, EmptyPanel, Loading, ConsultingUpsell } from '../../components/Ui';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { longDate, useSiteOps, type HostingHealth, type ReleaseRow } from '../../sites/siteOpsApi';

export function HostingBackups() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const ops = useSiteOps();

  const { data: hosting, loading: hostingLoading } = useArionData(
    () => activeSiteId ? arionApi.getHosting(activeSiteId) : Promise.resolve(null),
    [activeSiteId]
  );
  const [checks, setChecks] = useState<HostingHealth | null>(null);
  const [releases, setReleases] = useState<ReleaseRow[] | null>(null);
  useEffect(() => {
    let live = true;
    setChecks(null); setReleases(null);
    if (activeSiteId) {
      ops.hostingHealth(activeSiteId).then((v) => { if (live) setChecks(v); }).catch(() => { /* platform unknown: WordPress words */ });
      ops.history(activeSiteId, 'production').then((v) => { if (live) setReleases(v); }).catch(() => { if (live) setReleases([]); });
    }
    return () => { live = false; };
  }, [ops, activeSiteId]);

  if (hostingLoading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No site selected." />;

  const h = (hosting as Record<string, any>) ?? {};
  const health = h.health ?? {};
  const lastBackup: string | null = health.lastBackupAt ?? null;
  const published = checks?.site.platform === 'static';
  const kept = (releases || []).filter((r) => r.status === 'live' || r.status === 'replaced');
  const newest = kept.length ? kept.reduce((a, b) => (a.startedAt > b.startedAt ? a : b)) : null;

  return (
    <div data-testid="hosting-backups">
      <Card title="Backups">
        <div className="info-sidebar">
          {published ? (
            <>
              <SidebarCard label="How it is kept" value="Every publish, kept whole" />
              <SidebarCard label="Versions kept" value={releases == null ? '…' : String(kept.length)} valueClass={kept.length ? 'success' : 'warning'} />
              <SidebarCard label="Newest" value={newest ? longDate(newest.startedAt) : '--'} />
            </>
          ) : (
            <>
              <SidebarCard label="How it is kept" value="Your host's backup" />
              <SidebarCard label="Last backup" value={lastBackup ? longDate(lastBackup) : 'Not confirmed'} valueClass={lastBackup ? 'success' : 'warning'} />
            </>
          )}
        </div>
        <div style={{ marginTop: 16 }}>
          <InfoCard title="About backups">
            {published ? (
              <>
                Every time your website is published, we keep that whole version. To put an earlier one back, open{' '}
                <Link to="/app/services/arion_website_staging" style={{ fontWeight: 600, textDecoration: 'underline' }}>Website &gt; Staging</Link> and choose Restore next to it in the publish history.
              </>
            ) : (
              <>
                Your website's backups are made by the company that hosts it. We show the last one here when your host tells us;
                until then it says Not confirmed. Putting a backup back is something we do for you: tell us the day you want and we
                will restore it.
              </>
            )}
          </InfoCard>
        </div>
      </Card>

      <ConsultingUpsell
        headline="Need enterprise backup strategy with offsite redundancy? {agency} manages it."
        subtext="Automated backups with disaster recovery included."
        serviceType="Managed Backup"
        triggerPage="hosting-backups"
      />
    </div>
  );
}
