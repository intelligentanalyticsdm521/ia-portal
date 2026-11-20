/**
 * Hosting > Domain & DNS, the top of the page (SCOPE_ARION_REDESIGN step 5):
 * the domain's renewal (warnings at 60/30/15/7 days, 48 h and 24 h when it
 * does not renew by itself, for any registrar) and the DNS health check for
 * the website and email records. Read from arion-api's hosting health.
 */
import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/Ui';
import { longDate, useSiteOps, type DnsVerdictRow, type HostingHealth } from '../../sites/siteOpsApi';
import { useAgencyName, agencyOrNeutral } from "../../../lib/agencyName";
import { useArionContext } from '../../useArionContext';
import { isPluginSite } from '../../arionNavMap';

const DOT: Record<DnsVerdictRow['state'], { color: string; word: string }> = {
  ok: { color: '#15803D', word: 'OK' },
  warn: { color: '#B45309', word: 'Check' },
  fail: { color: '#B91C1C', word: 'Fix' },
  unknown: { color: '#64748B', word: 'Not confirmed' },
};
const POINTS_AT = { color: '#475569', word: 'Points at' };

/**
 * On a Website Studio (static) site the API cannot name the server the domain should point at, so it says "We could
 * not confirm that is your website's server". That is a WordPress-host check; a Studio site shows just where the domain
 * points (D-PROD-1120-ARION-WP-SCREENS-ON-STUDIO-SITE).
 */
export function studioDnsRow(r: DnsVerdictRow): DnsVerdictRow {
  if (r.state !== 'unknown' || !r.found.length || !/could not confirm/i.test(r.text)) return r;
  return { ...r, text: `Your domain points at ${r.found.join(', ')}.` };
}

function Row({ r, studio }: { r: DnsVerdictRow; studio?: boolean }) {
  if (studio) r = studioDnsRow(r);
  const d = studio && r.state === 'unknown' && r.found.length ? POINTS_AT : DOT[r.state];
  return (
    <div data-testid={`dns-row-${r.id}`} style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10, padding: '8px 0', borderTop: '1px solid var(--border-color, #EEF2F6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: d.color }}>
        <span style={{ width: 9, height: 9, borderRadius: 9, background: d.color, display: 'inline-block' }} />{d.word}
      </div>
      <div>
        <div style={{ fontSize: 13, color: 'var(--text-primary, #0B1C24)' }}>{r.text}</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted, #5A7A8A)', fontFamily: 'ui-monospace, monospace', marginTop: 2 }}>{r.record}{r.found.length ? ` → ${r.found.join(', ')}` : ''}</div>
      </div>
    </div>
  );
}

export function DomainHealthPanel({ siteId }: { siteId: string }) {
  const agencyName = useAgencyName(); // the agency serving this business, from data (lib/agencyName.ts)
  const ops = useSiteOps();
  const { selectedSite } = useArionContext();
  const studio = !!selectedSite && !isPluginSite(selectedSite as any);
  const [h, setH] = useState<HostingHealth | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setH(null);
    try { setH(await ops.hostingHealth(siteId)); } catch (e) { setError((e as Error).message); }
  }, [ops, siteId]);
  useEffect(() => { load(); }, [load]);

  const run = async (label: string, fn: () => Promise<HostingHealth>) => {
    setBusy(label);
    setError(null);
    try { setH(await fn()); } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  if (!h) return error ? <div className="warn-notice">The domain checks could not be read: {error}</div> : null;
  const d = h.domain;
  const soon = d.daysLeft != null && d.daysLeft <= 60;
  return (
    <div data-testid="domain-health">
      {error && <div className="warn-notice" style={{ marginBottom: 12 }}>{error}</div>}
      {d.localAddress ? (
        <Card title="Domain renewal">
          <div style={{ fontSize: 13, lineHeight: 1.7 }}>This website is on a local test address, so there is no domain to renew.</div>
        </Card>
      ) : d.onHostAddress ? (
        <Card title="Domain renewal">
          <div style={{ fontSize: 13, lineHeight: 1.7 }} data-testid="domain-on-host">
            This website is on a temporary address that belongs to the host, so there is no domain of yours to renew. When the website moves to its own domain, its renewal date and reminders show here.
          </div>
        </Card>
      ) : (
      <Card title="Domain renewal" subtitle={d.name || undefined}>
        <div style={{ fontSize: 13, lineHeight: 1.7 }}>
          <div data-testid="domain-expiry">
            {d.expiresAt ? <>Registration ends <strong>{longDate(d.expiresAt)}</strong>{d.daysLeft != null && d.daysLeft >= 0 ? ` (${d.daysLeft} day${d.daysLeft === 1 ? '' : 's'} from now)` : d.daysLeft != null ? ' (ended)' : ''}.</> : 'The registration date has not been read yet. It is read once a day from the public domain registry.'}
          </div>
          <div>{d.registrar ? `Registered with ${d.registrar}.` : ''} {d.source === 'rdap' ? 'Read from the public domain registry.' : ''}</div>
          <div data-testid="domain-autorenew" style={{ marginTop: 6, color: d.autoRenew === true ? '#15803D' : soon ? '#B91C1C' : 'inherit' }}>
            {d.autoRenew === true
              ? `It renews by itself${d.autoRenewBy === 'owner' ? ' (you told us)' : ''}, so we send no reminders.`
              : `${d.autoRenew === false ? 'It does not renew by itself.' : 'We cannot tell whether it renews by itself.'} You and ${agencyOrNeutral(agencyName)} get a reminder ${d.warningSteps.join(', ').replace(/, ([^,]*)$/, ' and $1')} before it ends.`}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            {d.autoRenew !== true && <button className="abtn" disabled={!!busy} onClick={() => run('renews', () => ops.setDomainAutoRenew(siteId, true))}>{busy === 'renews' ? 'Saving…' : 'It renews by itself'}</button>}
            {d.autoRenew !== false && <button className="abtn" disabled={!!busy} onClick={() => run('no-renew', () => ops.setDomainAutoRenew(siteId, false))}>{busy === 'no-renew' ? 'Saving…' : 'It does not renew by itself'}</button>}
          </div>
        </div>
      </Card>
      )}

      <Card
        title="DNS health"
        subtitle={h.dns?.checkedAt ? `Checked ${new Date(h.dns.checkedAt).toLocaleString()}` : 'Not checked yet'}
        action={<button className="abtn abtn-sky" disabled={!!busy} data-testid="dns-check-now" onClick={() => run('check', () => ops.hostingCheckNow(siteId))}>{busy === 'check' ? 'Checking…' : 'Check now'}</button>}
      >
        {!h.dns ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted, #5A7A8A)' }}>The DNS records are checked once a day. Check now to see them.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            <div data-testid="dns-website">
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>Website</div>
              {h.dns.website.map((r) => <Row key={r.id} r={r} studio={studio} />)}
            </div>
            <div data-testid="dns-email">
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>Email</div>
              {h.dns.email.map((r) => <Row key={r.id} r={r} />)}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
