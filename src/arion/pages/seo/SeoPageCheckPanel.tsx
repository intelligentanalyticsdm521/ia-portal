/**
 * SEO -> Keywords -> "Check this page": one page of the site against one
 * keyword (scope SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md section 3).
 * Drawn in the Keywords page's own look (its Card, its table and button
 * styles). The decisions are in ./seoPageCheck.ts; the report comes from
 * GET /arion/seo/keywords/page-check (gate arion_seo_keywords).
 */
import React from 'react';
import { Card, ErrorBanner, EmptyPanel } from '../../components/Ui';
import {
  BUTTON_WORDS, CHECKING_WORDS, PANEL_INTRO, PANEL_TITLE, STATUS_LOOK,
  countsLine, defaultPageUrl, issueLook, orderChecks, pageCheckInputError, pageFacts,
  positionWords, realVisitorWords, recallCheck, rememberCheck, scoreWords, secondsWords, sourceRows, answerIsForShownSite,
} from './seoPageCheck';
import type { PageCheckReport } from './seoPageCheck';

export function SeoPageCheckPanel({
  siteId,
  domain,
  trackedKeywords,
  runCheck,
}: {
  siteId: string | null;
  domain: string | null | undefined;
  trackedKeywords: string[];
  runCheck: (siteId: string, url: string, keyword: string) => Promise<{ data: PageCheckReport }>;
}) {
  // What the person typed and the last report live per site outside this
  // component (recallCheck), so a reload of the page around it keeps them.
  const [url, setUrl] = React.useState(() => recallCheck(siteId, domain).url);
  const [keyword, setKeyword] = React.useState(() => recallCheck(siteId, domain).keyword);
  const [report, setReport] = React.useState<PageCheckReport | null>(() => recallCheck(siteId, domain).report);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Another site picked: that site's own last check (or its home page).
  const shownSite = React.useRef(siteId);
  React.useEffect(() => {
    if (shownSite.current === siteId) return;
    shownSite.current = siteId;
    const r = recallCheck(siteId, domain);
    setUrl(r.url); setKeyword(r.keyword); setReport(r.report); setError(null);
  }, [siteId, domain]);
  // The site's address arrived after the box was drawn empty.
  React.useEffect(() => { if (!url && domain) setUrl(defaultPageUrl(domain)); }, [domain, url]);
  React.useEffect(() => { rememberCheck(siteId, { url, keyword, report }); }, [siteId, url, keyword, report]);

  const inputError = pageCheckInputError(url, keyword);

  async function check() {
    if (!siteId || inputError || loading) return;
    setLoading(true);
    setError(null);
    // The answer belongs to the site it was asked for: if another site was
    // picked while it ran, it is kept for that site and not drawn under this one.
    const forSite = siteId;
    const askedUrl = url.trim();
    const askedKeyword = keyword.trim();
    try {
      const res = await runCheck(forSite, askedUrl, askedKeyword);
      if (!answerIsForShownSite(forSite, shownSite.current)) {
        rememberCheck(forSite, { url: askedUrl, keyword: askedKeyword, report: res?.data || null });
        return;
      }
      setReport(res?.data || null);
    } catch (err: unknown) {
      if (!answerIsForShownSite(forSite, shownSite.current)) return;
      setError(err instanceof Error ? err.message : String(err));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  const listId = 'seo-page-check-keywords';
  const disabled = Boolean(inputError) || loading || !siteId;

  return (
    <Card>
      <h2 style={{ marginTop: 0, marginBottom: '0.5rem' }}>{PANEL_TITLE}</h2>
      <p style={{ color: '#5e6473', fontSize: '0.875rem', marginTop: 0 }}>{PANEL_INTRO}</p>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.75rem', flexWrap: 'wrap' }}>
        <input
          data-tour="page-check-url"
          aria-label="Page address"
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://yoursite.com/services/"
          style={{ ...inputStyle, flex: '2 1 260px' }}
        />
        <input
          data-tour="page-check-keyword"
          aria-label="Keyword"
          type="text"
          list={listId}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') check(); }}
          placeholder='e.g. "drain cleaning des moines"'
          style={{ ...inputStyle, flex: '1 1 200px' }}
        />
        <datalist id={listId}>
          {trackedKeywords.map((k) => <option key={k} value={k} />)}
        </datalist>
        <button
          data-tour="page-check-run"
          onClick={check}
          disabled={disabled}
          title={inputError || undefined}
          style={{
            padding: '0.5rem 1rem',
            background: '#1A7DB5',
            color: 'white',
            border: 'none',
            borderRadius: 6,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.6 : 1,
          }}
        >
          {loading ? 'Checking…' : BUTTON_WORDS}
        </button>
      </div>
      {loading && <div style={{ marginTop: '0.5rem', color: '#5e6473', fontSize: '0.8125rem' }}>{CHECKING_WORDS}</div>}
      {error && <div style={{ marginTop: '0.75rem' }}><ErrorBanner message={error} /></div>}

      {report && !loading && (
        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 6, fontSize: '0.875rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            <span><strong>Page:</strong> <a href={report.url} target="_blank" rel="noreferrer">{report.url}</a></span>
            <span><strong>Keyword:</strong> {report.keyword}</span>
            <span><strong>{scoreWords(report.ourScore)}</strong></span>
            <span style={{ color: '#5e6473' }}>{countsLine(report.counts)}</span>
          </div>

          {report.intent?.words && (
            <div style={{ fontSize: '0.875rem', color: '#374151' }}>{report.intent.words}</div>
          )}

          <div style={{ border: '1px solid #e5e7eb', borderRadius: 6, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead style={{ background: '#f9fafb' }}>
                <tr>
                  <th style={{ ...th, textAlign: 'left', width: 110 }}> </th>
                  <th style={{ ...th, textAlign: 'left' }}>Check</th>
                  <th style={{ ...th, textAlign: 'left' }}>What we found</th>
                </tr>
              </thead>
              <tbody>
                {orderChecks(report.checks).map((c) => {
                  const look = STATUS_LOOK[c.status] || STATUS_LOOK.unknown;
                  return (
                    <tr key={c.key} style={{ borderTop: '1px solid #e5e7eb' }}>
                      <td style={td}>
                        <span style={{ ...pill, color: look.color, background: look.background }}>{look.word}</span>
                      </td>
                      <td style={{ ...td, fontWeight: 600 }}>{c.label}</td>
                      <td style={{ ...td, color: '#374151' }}>{c.detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pageFacts(report.page, report.crawl?.served).length > 0 && (
            <div>
              <h3 style={h3}>The page</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <tbody>
                  {pageFacts(report.page, report.crawl?.served).map(([label, value]) => (
                    <tr key={label} style={{ borderTop: '1px solid #e5e7eb' }}>
                      <td style={{ ...td, width: 140, color: '#5e6473' }}>{label}</td>
                      <td style={td}>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <h3 style={h3}>Searches this page showed up for</h3>
            {report.searches === null ? (
              <EmptyPanel message={report.sources.searchConsole.line} />
            ) : report.searches.length === 0 ? (
              <EmptyPanel message="Google did not show this page for any search in the last 28 days." />
            ) : (
              <div style={{ maxHeight: 320, overflow: 'auto', border: '1px solid #e5e7eb', borderRadius: 6 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#f9fafb' }}>
                    <tr>
                      <th style={{ ...th, textAlign: 'left' }}>Search</th>
                      <th style={th}>Shown</th>
                      <th style={th}>Clicks</th>
                      <th style={th}>Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.searches.map((r) => (
                      <tr key={r.query} style={{ borderTop: '1px solid #e5e7eb' }}>
                        <td style={td}>{r.query}</td>
                        <td style={{ ...td, textAlign: 'right' }}>{r.impressions.toLocaleString('en-US')}</td>
                        <td style={{ ...td, textAlign: 'right' }}>{r.clicks.toLocaleString('en-US')}</td>
                        <td style={{ ...td, textAlign: 'right' }}>{positionWords(r.position)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {report.speed && (
            <div>
              <h3 style={h3}>Speed on a phone</h3>
              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.875rem' }}>
                <span><strong>Google's speed test:</strong> {report.speed.performance ?? '—'} of 100</span>
                <span><strong>Main content shows in:</strong> {secondsWords(report.speed.lcpMs)}</span>
                <span><strong>Layout shift:</strong> {report.speed.cls ?? '—'}</span>
                <span><strong>Real visitors:</strong> {realVisitorWords(report.speed.realVisitors)}</span>
              </div>
            </div>
          )}

          {report.crawl.issues.length > 0 && (
            <div>
              <h3 style={h3}>Problems our crawl found at this address</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <tbody>
                  {report.crawl.issues.map((i, idx) => {
                    const look = issueLook(i.severity);
                    return (
                      <tr key={`${i.key}-${idx}`} style={{ borderTop: '1px solid #e5e7eb' }}>
                        <td style={{ ...td, width: 110 }}><span style={{ ...pill, color: look.color, background: look.background }}>{look.word}</span></td>
                        <td style={td}>{i.detail || i.key}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <h3 style={h3}>Where this came from</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
              <tbody>
                {sourceRows(report.sources).map((s) => (
                  <tr key={s.key} style={{ borderTop: '1px solid #e5e7eb' }}>
                    <td style={{ ...td, width: 140, fontWeight: 600 }}>{s.label}</td>
                    <td style={{ ...td, color: s.read ? '#374151' : '#92400e' }}>{s.line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.75rem',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: '0.95rem',
  minWidth: 0,
};

const th: React.CSSProperties = {
  padding: '0.5rem 0.75rem',
  borderBottom: '1px solid #e5e7eb',
  fontWeight: 600,
  textAlign: 'right',
  fontSize: '0.8125rem',
  color: '#374151',
};

const td: React.CSSProperties = {
  padding: '0.5rem 0.75rem',
  fontSize: '0.875rem',
  color: '#111827',
  verticalAlign: 'top',
};

const pill: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 999,
  fontSize: '0.75rem',
  fontWeight: 600,
};

const h3: React.CSSProperties = { margin: '0 0 0.5rem', fontSize: '0.95rem' };

export default SeoPageCheckPanel;
