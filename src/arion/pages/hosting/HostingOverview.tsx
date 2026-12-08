/**
 * Hosting > Overview (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22,
 * Navigation: "Overview (status, uptime, certificate, CDN, storage)").
 *
 * Every number is read from our own checks (arion-api GET
 * /arion/sites/:id/hosting/health, filled by the hosting timer): nothing on
 * this page is a default. A check that has not run yet says so. Problems are
 * listed only when there is a problem.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, EmptyPanel, Loading } from '../../components/Ui';
import { useArionContext } from '../../useArionContext';
import { longDate, useSiteOps, type HostingHealth } from '../../sites/siteOpsApi';

const tile: React.CSSProperties = { border: '1px solid var(--border-color, #E2E8F0)', borderRadius: 10, padding: '14px 16px', background: 'var(--card-bg, #fff)', minWidth: 0 };
const big: React.CSSProperties = { fontSize: 22, fontWeight: 700, color: 'var(--text-primary, #0B1C24)', marginTop: 4 };
const small: React.CSSProperties = { fontSize: 12, color: 'var(--text-muted, #5A7A8A)', marginTop: 4 };

function StatusWord({ h }: { h: HostingHealth }) {
  const map: Record<HostingHealth['status'], [string, string]> = {
    up: ['Up', '#15803D'],
    down: ['Down', '#B91C1C'],
    checking: ['Checking', '#B45309'],
    unknown: ['Not checked yet', '#5A7A8A'],
  };
  const [word, color] = map[h.status];
  return <div style={{ ...big, color }} data-testid="hosting-status">{word}</div>;
}

export function HostingOverview() {
  const { selectedSite, activeSiteId, loading: sitesLoading, sites } = useArionContext();
  const ops = useSiteOps();
  const [h, setH] = useState<HostingHealth | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!activeSiteId) return;
    setLoading(true);
    setError(null);
    setH(null); // another site's numbers are never shown while this one loads
    try { setH(await ops.hostingHealth(activeSiteId)); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, [activeSiteId, ops]);

  useEffect(() => { load(); }, [load]);

  if (!selectedSite) return sitesLoading ? <Loading /> : <EmptyPanel message="No site selected." />;
  if (loading && !h) return <Loading />;
  if (error && !h) return <EmptyPanel message={`The hosting checks could not be read: ${error}`} />;
  if (!h) return <Loading />;

  const cert = h.certificate;
  const storage = h.storage;
  return (
    <div data-testid="hosting-overview">
      <div data-testid="hosting-site-count" style={{ fontSize: 14, color: 'var(--text-primary, #0B1C24)', marginBottom: 12 }}>
        <strong>{sites.length} website{sites.length === 1 ? '' : 's'} hosted.</strong>{' '}
        {sites.filter((x) => x.seoAddonTier != null).length > 0
          ? `SEO tools are on for ${sites.filter((x) => x.seoAddonTier != null).length} of ${sites.length}.`
          : 'SEO tools (the paid add-on) are off.'}{' '}
        The numbers below are for the website picked at the top.
      </div>
      {h.problems.length > 0 && (
        <div role="alert" data-testid="hosting-problems" style={{ border: '1px solid #FCA5A5', background: '#FEF2F2', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
          <div style={{ fontWeight: 700, color: '#991B1B', marginBottom: 6 }}>{h.problems.length === 1 ? 'One thing needs attention' : `${h.problems.length} things need attention`}</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: '#7F1D1D', fontSize: 13, lineHeight: 1.6 }}>
            {h.problems.map((p) => <li key={p.kind}>{p.text}</li>)}
          </ul>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div style={tile}>
          <div style={small}>Status</div>
          <StatusWord h={h} />
          <div style={small}>{h.lastCheck ? `Last checked ${new Date(h.lastCheck.at).toLocaleString()}${h.lastCheck.error ? `: ${h.lastCheck.error}` : h.lastCheck.ms != null ? `, answered in ${(h.lastCheck.ms / 1000).toFixed(1)} s` : ''}` : 'We check every five minutes.'}</div>
        </div>
        <div style={tile}>
          <div style={small}>Uptime this month</div>
          <div style={big} data-testid="hosting-uptime">{h.uptimeMonth.percent == null ? '--' : `${h.uptimeMonth.percent}%`}</div>
          <div style={small}>{h.uptimeMonth.checks ? `${h.uptimeMonth.checks.toLocaleString()} check${h.uptimeMonth.checks === 1 ? '' : 's'}` : 'No checks yet this month'}</div>
        </div>
        <div style={tile}>
          <div style={small}>Security certificate</div>
          <div style={big} data-testid="hosting-cert">{cert.validUntil ? (cert.daysLeft != null && cert.daysLeft < 0 ? 'Ended' : 'Valid') : '--'}</div>
          <div style={small}>{cert.validUntil ? `${cert.daysLeft != null && cert.daysLeft < 0 ? 'Ended' : 'Valid until'} ${longDate(cert.validUntil)}${cert.issuer ? ` (${cert.issuer})` : ''}` : 'Read once a day.'}</div>
        </div>
        <div style={tile}>
          <div style={small}>CDN</div>
          <div style={big} data-testid="hosting-cdn">{h.cdn.on == null ? '--' : h.cdn.on ? 'On' : 'Off'}</div>
          <div style={small}>{h.cdn.on ? 'Pages are served from servers near your visitors.' : h.cdn.on === false ? 'Pages are served from one server.' : 'Read from the next check.'}</div>
        </div>
        <div style={tile}>
          <div style={small}>Storage</div>
          <div style={big} data-testid="hosting-storage">{storage.usedMb == null ? '--' : storage.usedMb < 1 ? 'Under 1 MB' : `${storage.usedMb.toLocaleString()} MB`}</div>
          <div style={small}>{storage.limitMb ? `of ${storage.limitMb.toLocaleString()} MB` : storage.usedMb == null ? 'Shown once the site is published from here.' : 'Your published website'}</div>
        </div>
      </div>

      <Card title="Domain">
        <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-primary, #0B1C24)' }}>
          <div><strong>{h.domain.name || selectedSite.primaryDomain || '--'}</strong>{h.domain.registrar ? ` · registered with ${h.domain.registrar}` : ''}</div>
          <div>{h.domain.localAddress ? 'A local test address: nothing to renew.' : h.domain.onHostAddress ? "A temporary address on the host's own domain: nothing to renew." : h.domain.expiresAt ? `Registration ends ${longDate(h.domain.expiresAt)}` : 'Registration date not read yet.'}{h.domain.autoRenew === true ? ' · renews by itself' : h.domain.autoRenew === false ? ' · does not renew by itself' : ''}</div>
          <div style={{ marginTop: 6 }}><Link to={`/app/services/arion_hosting_domain_dns${activeSiteId ? `?siteId=${encodeURIComponent(activeSiteId)}` : ''}`}>Domain & DNS</Link> has the renewal reminders and the DNS health check.</div>
        </div>
      </Card>
    </div>
  );
}
