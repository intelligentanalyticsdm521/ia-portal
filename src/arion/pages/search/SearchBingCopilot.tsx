/**
 * Search > Bing: Copilot AI.
 *
 * Microsoft Copilot answers from Bing's index, so what this page can honestly
 * show is what Bing Webmaster Tools reports for the site: clicks, impressions
 * and the searches it shows up for on Bing (GET /arion/bing/performance and
 * /arion/bing/queries), and whether fast indexing (IndexNow) is set up.
 *
 * The defect (scope section 6, item 3): this page read GET /arion/console/bing,
 * which never returns Bing data, and printed "Copilot AI Appearances: 0" for
 * every site. Bing's API does not report Copilot answers, so the page says so
 * in words instead of showing a made-up zero.
 */
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { StatCard, Card, Loading, ConsultingUpsell } from '../../components/Ui';

export function SearchBingCopilot() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();

  const { data: status, loading: statusLoading } = useArionData(
    () => activeSiteId ? arionApi.getBingStatus(activeSiteId).catch(() => null) : Promise.resolve(null),
    [activeSiteId],
  );
  const { data: perf, loading: perfLoading } = useArionData(
    () => activeSiteId ? arionApi.getBingPerformance(activeSiteId, 30).catch(() => null) : Promise.resolve(null),
    [activeSiteId],
  );
  const { data: queriesData, loading: queriesLoading } = useArionData(
    () => activeSiteId ? arionApi.getBingQueries(activeSiteId).catch(() => null) : Promise.resolve(null),
    [activeSiteId],
  );
  const { data: indexNow } = useArionData(
    () => activeSiteId ? arionApi.getIndexNowStatus(activeSiteId).catch(() => null) : Promise.resolve(null),
    [activeSiteId],
  );

  if (statusLoading || perfLoading || queriesLoading) return <Loading />;
  if (!selectedSite) return <div style={{ padding: 24, color: 'var(--text-muted)' }}>No site selected.</div>;

  const st = status as Record<string, any> | null;
  const p = perf as Record<string, any> | null;
  const q = queriesData as Record<string, any> | null;
  const inx = indexNow as Record<string, any> | null;
  const connected = st?.connected === true && p?.connected !== false;
  const summary = p?.summary || null;
  const queries: any[] = Array.isArray(q?.queries) ? q!.queries : [];
  const fmt = (v: any) => (v == null ? '—' : Number(v).toLocaleString());

  return (
    <div>
      <Card title="Copilot and Bing">
        <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          Microsoft Copilot answers from Bing's index. Bing does not report how often Copilot names a business,
          so this page shows what Bing does report for your website over the last 30 days.
        </p>
      </Card>

      {!connected ? (
        <Card title="Bing Webmaster Tools">
          <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0 }}>
            Bing Webmaster Tools is not connected for this website. Connect it in Settings to see clicks, impressions and searches from Bing.
          </p>
        </Card>
      ) : (
        <>
          <div className="stat-row" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
            <StatCard label="Bing clicks (30 days)" value={fmt(summary?.clicks)} />
            <StatCard label="Bing impressions (30 days)" value={fmt(summary?.impressions)} />
            <StatCard label="Searches you show up for" value={queries.length ? queries.length : (p?.error ? '—' : 0)} />
            <StatCard label="Fast indexing (IndexNow)" value={inx?.verified ? 'Set up' : 'Not set up'} />
          </div>
          {p?.error === 'no_data' && (
            <Card title="No numbers from Bing yet">
              <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0 }}>Bing has not reported any clicks or impressions for this website yet.</p>
            </Card>
          )}
          <Card title="Top searches on Bing">
            {queries.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0 }}>Bing has not reported any searches this website shows up for yet.</p>
            ) : (
              <table className="tbl">
                <thead><tr><th>Search</th><th>Clicks</th><th>Impressions</th><th>Click rate</th><th>Avg. position</th></tr></thead>
                <tbody>
                  {queries.map((r: any) => (
                    <tr key={r.query}>
                      <td>{r.query}</td>
                      <td>{fmt(r.clicks)}</td>
                      <td>{fmt(r.impressions)}</td>
                      <td>{r.ctr != null ? `${r.ctr}%` : '—'}</td>
                      <td>{r.avgPosition ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}

      <Card title="What helps Copilot find a business">
        <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          Complete, matching business details (name, address, phone, hours) on your website and on Bing Places,
          structured data on your pages, and fast indexing so Bing sees changes the day they are made.
        </p>
      </Card>

      <ConsultingUpsell
        headline="Copilot AI visibility grows with complete business profiles"
        subtext="{agency} optimizes your listings for AI-powered search."
        serviceType="Local SEO"
        triggerPage="search-bing-copilot"
      />
    </div>
  );
}
