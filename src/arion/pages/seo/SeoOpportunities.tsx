/**
 * Opportunities, from the website's own Search Console positions
 * (arion-api GET /seo/opportunities, lib/seoOwn/opportunities.js).
 *
 * Shown as a panel on SEO > Keywords. The SEO menu's own Opportunities row was
 * removed in April 2026 (old links still go to IA Insights > Reports, where the
 * Striking Distance report now also reads Search Console); this panel puts
 * the same Search Console list where keywords are picked.
 *
 * Before: the page listed SE Ranking keywords at 11-20 by SE Ranking's volume
 * estimate and said "SE Ranking is analyzing keyword opportunities" when there
 * were none. Now: the searches Google itself reports the site showing up for,
 * where it sits, how often it was shown and clicked, and the page Google showed.
 */
import React from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import type { SeoOpportunitiesResponse, SeoOpportunityRow } from '../../../lib/arionApi';

type OppTab = 'strikingDistance' | 'nearTop3' | 'lowClickRate';
const WINDOWS: Array<[number, string]> = [[28, 'Last 4 weeks'], [90, 'Last 3 months'], [480, 'Last 16 months']];

const TAB_WORDS: Record<OppTab, { label: string; explain: string; more: (r: SeoOpportunityRow) => number | undefined; moreLabel: string }> = {
  strikingDistance: {
    label: 'Page two',
    explain: 'Searches where the site sits at positions 11 to 20: one push from page one.',
    more: (r) => r.moreClicksAtPosition5,
    moreLabel: 'More clicks a month at position 5 (estimate)',
  },
  nearTop3: {
    label: 'Page one, below the top three',
    explain: 'Searches at positions 4 to 10: on page one, but most clicks go to the top three.',
    more: (r) => r.moreClicksAtPosition2,
    moreLabel: 'More clicks a month at position 2 (estimate)',
  },
  lowClickRate: {
    label: 'Shown often, clicked rarely',
    explain: 'On page one and shown at least 50 times, but clicked at under half the usual rate for that position. The page title and description are the first thing to rewrite.',
    more: (r) => r.moreClicksAtExpectedRate,
    moreLabel: 'More clicks a month at the usual rate (estimate)',
  },
};

const th: React.CSSProperties = { padding: '0.5rem', textAlign: 'right', fontWeight: 600, fontSize: '0.75rem', color: '#5e6473' };
const td: React.CSSProperties = { padding: '0.5rem', fontSize: '0.8125rem' };

export function SeoOpportunitiesPanel() {
  const { activeSiteId, arionApi } = useArionContext();
  const [tab, setTab] = React.useState<OppTab>('strikingDistance');
  const [days, setDays] = React.useState<number>(28);
  const { data, loading, error } = useArionData(
    () => activeSiteId ? arionApi.getSeoOpportunities(activeSiteId, days) : Promise.resolve(null),
    [activeSiteId, days]
  );
  const o = data as SeoOpportunitiesResponse | null;
  const rows: SeoOpportunityRow[] = o ? (o[tab] || []) : [];
  const words = TAB_WORDS[tab];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: '0.5rem' }}>
        <div style={{ fontSize: '0.8125rem', color: '#5e6473' }}>
          From Google Search Console: the searches this website already shows up for.
          {o?.lastDay && <> Latest day Google has reported: {new Date(`${o.lastDay}T12:00:00Z`).toLocaleDateString()}.</>}
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ fontSize: '0.8125rem', padding: '0.25rem 0.5rem' }} aria-label="Time range">
          {WINDOWS.map(([d, label]) => <option key={d} value={d}>{label}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ fontSize: '0.8125rem', color: '#5e6473' }}>Loading…</div>
      ) : error ? (
        <div style={{ fontSize: '0.8125rem', color: '#D85A30' }}>The Search Console list could not be read just now. Reload the page to try again.</div>
      ) : !o ? null : o.status !== 'ok' ? (
        <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 6, fontSize: '0.8125rem', color: '#374151' }}>{o.message}</div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '1px', borderBottom: '1px solid #d1d5db', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            {(Object.keys(TAB_WORDS) as OppTab[]).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                style={{
                  padding: '0.4rem 0.8rem',
                  background: tab === k ? '#fff' : '#f3f4f6',
                  border: '1px solid #d1d5db',
                  borderBottom: tab === k ? '1px solid #fff' : '1px solid #d1d5db',
                  marginBottom: -1,
                  cursor: 'pointer',
                  fontWeight: tab === k ? 600 : 400,
                  fontSize: '0.8125rem',
                }}
              >
                {TAB_WORDS[k].label} ({(o[k] || []).length})
              </button>
            ))}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#5e6473', marginBottom: '0.5rem' }}>{words.explain}</div>
          {rows.length === 0 ? (
            <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 6, fontSize: '0.8125rem', color: '#374151' }}>
              No searches in this group for the selected time range.
            </div>
          ) : (
            <div style={{ maxHeight: 420, overflow: 'auto', border: '1px solid #e5e7eb', borderRadius: 6 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, background: '#f9fafb' }}>
                  <tr>
                    <th style={{ ...th, textAlign: 'left' }}>Search</th>
                    <th style={th}>Position</th>
                    <th style={th}>Times shown</th>
                    <th style={th}>Clicks</th>
                    <th style={th}>Click rate</th>
                    <th style={th}>Searches a month</th>
                    <th style={th}>Difficulty (ours)</th>
                    <th style={th}>{words.moreLabel}</th>
                    <th style={{ ...th, textAlign: 'left' }}>Page Google showed</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.query} style={{ borderTop: '1px solid #e5e7eb' }}>
                      <td style={td}>{r.query}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{r.position}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{r.impressions.toLocaleString()}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{r.clicks.toLocaleString()}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{r.clickRate}%{r.expectedClickRate != null ? ` (usual ${r.expectedClickRate}%)` : ''}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{typeof r.monthlySearches === 'number' ? r.monthlySearches.toLocaleString() : '—'}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{typeof r.difficulty === 'number' ? r.difficulty : '—'}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{words.more(r) ?? '—'}</td>
                      <td style={{ ...td, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.page ? <a href={r.page} target="_blank" rel="noopener noreferrer" style={{ color: '#2D9CDB' }}>{r.page.replace(/^https?:\/\/[^/]+/, '') || '/'}</a> : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
