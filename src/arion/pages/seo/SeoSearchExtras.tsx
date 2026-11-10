import React from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { isLocked, useSeoExtras, type BingCrawlIssues, type OldPages, type SearchLeads } from './seoExtrasApi';
import { brandColor } from "../../../config/brand";

/**
 * SEO > Search Performance: "Searches that brought leads and bookings" (the
 * replacement read-through's extra 4). Visits from search, the form fills and
 * bookings that followed (our own records of this website), and the searches
 * behind them ESTIMATED from Search Console and labelled so (arion-api
 * lib/seoExtras/searchLeads.js). Essentials and up.
 */
export function SeoSearchLeads() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const [days, setDays] = React.useState(30);
  const { data, loading, error } = useArionData(
    () => (activeSiteId ? api.searchLeads(activeSiteId, days) : Promise.resolve(null)),
    [activeSiteId, days],
  );
  return (
    <Panel title="Searches that brought leads and bookings" tour="seo-search-leads"
      action={(
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period" style={{ fontSize: 12, padding: '4px 6px', borderRadius: 6, border: '1px solid #CBD5E1', minHeight: 30 }}>
          <option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={180}>Last 180 days</option>
        </select>
      )}>
      {loading && <Quiet>Loading…</Quiet>}
      {!loading && error && <Quiet tone="#B42318">{error}</Quiet>}
      {!loading && !error && data && isLocked(data) && <Quiet>This needs {data.needs}.</Quiet>}
      {!loading && !error && data && !isLocked(data) && <LeadsBody d={data as SearchLeads} />}
    </Panel>
  );
}

function LeadsBody({ d }: { d: SearchLeads }) {
  if (d.totals.visits === 0 && d.totals.leads === 0 && d.totals.bookings === 0) {
    return <Quiet>No visits from search were recorded on this website in the last {d.days} days. They show here once the website's tracking sees people arrive from Google or Bing.</Quiet>;
  }
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 10 }}>
        <Stat label="Visits from search" value={d.totals.visits} />
        <Stat label="Form fills" value={d.totals.leads} />
        <Stat label="Bookings" value={d.totals.bookings} />
      </div>
      <Table head={['Search (estimated)', 'Landing page', 'Visits', 'Form fills', 'Bookings']}
        rows={d.searches.map((s) => [s.query || 'Searches not known (no Search Console clicks for this page)', s.landingPage, s.visits, s.leads, s.bookings])} />
      <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 6 }}>{d.note}{d.searchConsoleConnected ? '' : ' Search Console is not connected, so no searches can be estimated.'}</div>
    </div>
  );
}

/**
 * SEO > Search Performance: "Old pages that used to earn clicks" (the
 * replacement read-through's extra 18): a page that earned clicks 7 to 15
 * months ago and has lost them, with what it answers today and what to do
 * (arion-api lib/seoExtras/oldPages.js). Essentials and up.
 */
export function SeoOldPages() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const { data, loading, error } = useArionData(
    () => (activeSiteId ? api.oldPages(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  return (
    <Panel title="Old pages that used to earn clicks" tour="seo-old-pages">
      {loading && <Quiet>Checking each page as it is today…</Quiet>}
      {!loading && error && <Quiet tone="#B42318">{error}</Quiet>}
      {!loading && !error && data && isLocked(data) && <Quiet>This needs {data.needs}.</Quiet>}
      {!loading && !error && data && !isLocked(data) && (() => {
        const d = data as OldPages;
        if (!d.searchConsoleConnected) return <Quiet>Search Console has no history for this website yet, so there is nothing to compare.</Quiet>;
        if (!d.pages.length) return <Quiet>No page has lost its clicks. {d.rule}</Quiet>;
        return (
          <div>
            <Table head={['Page', 'Clicks then', 'Last 3 months', 'Today', 'What to do']}
              rows={d.pages.map((p) => [p.page, p.clicksThen, p.clicksLast3Months, p.todayStatus ?? '—', p.whatToDo])} />
            <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 6 }}>{d.rule}{d.moreNotChecked ? ` ${d.moreNotChecked} more not checked today.` : ''}</div>
          </div>
        );
      })()}
    </Panel>
  );
}

/**
 * SEO > Site Audit > Indexing: "Bing crawl issues" (the replacement
 * read-through's extra 12): the addresses Bing could not fetch, with the
 * reason, read live from Bing Webmaster (free, every plan).
 */
export function SeoBingCrawlIssues() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const { data, loading, error } = useArionData<BingCrawlIssues | null>(
    () => (activeSiteId ? api.bingCrawlIssues(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  return (
    <Panel title="Bing crawl issues" tour="seo-bing-crawl-issues">
      {loading && <Quiet>Asking Bing…</Quiet>}
      {!loading && error && <Quiet tone="#B42318">{error}</Quiet>}
      {!loading && !error && data && !data.connected && <Quiet>Bing Webmaster Tools is not connected for this website. Connect it under Settings → Connected Accounts to see the pages Bing could not read.</Quiet>}
      {!loading && !error && data && data.connected && data.error && <Quiet>{data.error}</Quiet>}
      {!loading && !error && data && data.connected && !data.error && (
        data.issues.length === 0 ? <Quiet>Bing reports no pages it could not read.</Quiet> : (
          <Table head={['Address', 'Problem', 'Links to it', 'What to do']}
            rows={data.issues.map((x) => [x.url, x.reasons.join('; ') || (x.httpCode ? `Answered ${x.httpCode}` : '—'), x.linksIn ?? '—', x.whatToDo])} />
        )
      )}
    </Panel>
  );
}

function Panel({ title, tour, action, children }: { title: string; tour: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={title} data-tour={tour} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0B1C24', margin: 0 }}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
function Quiet({ children, tone = '#5A7A8A' }: { children: React.ReactNode; tone?: string }) {
  return <div style={{ fontSize: 12, color: tone }}>{children}</div>;
}
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ background: '#F8FAFC', borderRadius: 8, padding: '8px 10px' }}>
      <div style={{ fontSize: 10, color: '#5A7A8A' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: brandColor('#0C4A60') }}>{value}</div>
    </div>
  );
}
function Table({ head, rows }: { head: string[]; rows: Array<Array<React.ReactNode>> }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead><tr style={{ textAlign: 'left', color: '#5A7A8A', borderBottom: '1px solid #e2e8f0' }}>{head.map((h) => <th key={h} style={{ padding: '6px 8px', fontWeight: 600 }}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #F1F5F9' }}>
              {r.map((c, j) => <td key={j} style={{ padding: '6px 8px', verticalAlign: 'top', wordBreak: j === 0 ? 'break-all' : undefined }}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
