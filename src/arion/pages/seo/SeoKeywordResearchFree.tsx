/**
 * The free half of SEO > Keywords research (arion-api
 * lib/seoOwn/keywordResearchFree.js), shown under the paid results:
 *   - Bing's own keyword tool for the typed phrase: searches on Bing in the
 *     latest week Bing reports, and related phrases with their counts (the old
 *     call never sent the phrase, so Bing was never asked about it);
 *   - the searches containing the phrase that this website already shows up
 *     for on Google (Search Console, last 3 months).
 */
import React from 'react';
import type { SeoKeywordResearchFree } from '../../../lib/arionApi';

const box: React.CSSProperties = { padding: '0.75rem', background: '#f9fafb', borderRadius: 6, fontSize: '0.8125rem' };
const th: React.CSSProperties = { padding: '0.4rem', textAlign: 'right', fontWeight: 600, fontSize: '0.75rem', color: '#5e6473' };
const td: React.CSSProperties = { padding: '0.4rem', fontSize: '0.8125rem' };

export function SeoKeywordResearchFree({ free, phrase }: { free: SeoKeywordResearchFree | undefined; phrase: string }) {
  if (!free) return null;
  const bing = free.bing;
  const sc = free.searchConsole;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.75rem', marginTop: '1rem' }}>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.4rem' }}>On Bing</div>
        {!bing.connected || bing.available === false ? (
          <div style={box}>{bing.message}</div>
        ) : (
          <>
            <div style={box}>
              {bing.latestWeek
                ? <>"{phrase}" was searched <strong>{bing.latestWeek.searches.toLocaleString()}</strong> times on Bing in the week of {bing.latestWeek.date ? new Date(`${bing.latestWeek.date}T12:00:00Z`).toLocaleDateString() : 'the latest week'} ({bing.latestWeek.broadSearches.toLocaleString()} including close variations).</>
                : <>Bing has no recorded searches for "{phrase}".</>}
            </div>
            {(bing.related || []).length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '0.5rem' }}>
                <thead><tr><th style={{ ...th, textAlign: 'left' }}>Related on Bing</th><th style={th}>Searches</th></tr></thead>
                <tbody>
                  {(bing.related || []).slice(0, 15).map((r) => (
                    <tr key={r.phrase} style={{ borderTop: '1px solid #e5e7eb' }}>
                      <td style={td}>{r.phrase}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{r.searches.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.4rem' }}>Already showing up on Google</div>
        {!sc.available ? (
          <div style={box}>{sc.message}</div>
        ) : (sc.matches || []).length === 0 ? (
          <div style={box}>Search Console has not reported this website showing up for a search containing "{phrase}" in the last 3 months.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={{ ...th, textAlign: 'left' }}>Search</th><th style={th}>Position</th><th style={th}>Times shown</th><th style={th}>Clicks</th></tr></thead>
            <tbody>
              {(sc.matches || []).map((m) => (
                <tr key={m.query} style={{ borderTop: '1px solid #e5e7eb' }}>
                  <td style={td}>{m.query}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{m.position ?? '—'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{m.impressions.toLocaleString()}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{m.clicks.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
