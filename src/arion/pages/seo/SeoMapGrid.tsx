import React from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { isLocked, shortDay, useSeoExtras, type GridBusiness, type GridPoint, type SiteGrid } from './seoExtrasApi';
import { brandColor } from "../../../config/brand";

const cellColor = (p: GridPoint) => {
  if (p.state === 'claimed' || p.state === 'posted') return { bg: '#E2E8F0', fg: '#5A7A8A' };
  if (p.state !== 'done') return { bg: '#F1F5F9', fg: '#94A3B8' };
  if (p.position == null) return { bg: '#FDE2DE', fg: '#B42318' };
  if (p.position <= 3) return { bg: '#1D9E75', fg: '#fff' };
  if (p.position <= 10) return { bg: '#F2C14E', fg: '#3D2E00' };
  return { bg: brandColor('#EF6C33'), fg: '#fff' };
};
const cellText = (p: GridPoint) => (p.state === 'done' ? (p.position == null ? '20+' : String(p.position)) : p.state === 'claimed' || p.state === 'posted' ? '…' : '×');

/**
 * SEO > Keywords & Rankings > Map grid (SCOPE_ARION_REDESIGN step 3; the
 * replacement read-through's extras 6, 7 and 16). Where the business shows on
 * the map across its service area for one keyword, who is above it at each
 * point, and those businesses' ratings, reviews and listing changes from the
 * SAME pulls (nothing more is bought for them). Growth: 5 x 5 points monthly;
 * Authority: 7 x 7 weekly; inside the month's data cap (arion-api lib/seoGrid).
 */
export function SeoMapGrid() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const [keywordId, setKeywordId] = React.useState<number | null>(null);
  const { data, loading, error } = useArionData(
    () => (activeSiteId ? api.grid(activeSiteId, keywordId) : Promise.resolve(null)),
    [activeSiteId, keywordId],
  );
  if (loading && !data) return <div style={{ fontSize: 12, color: '#5A7A8A' }}>Loading the map grid…</div>;
  if (error) return <div style={{ fontSize: 12, color: '#B42318' }}>{error}</div>;
  if (!data) return null;
  if (isLocked(data)) return <Note>The map grid needs {data.needs}.</Note>;
  const g = data as SiteGrid;
  if (!g.plan) return <Note>{g.planWords}</Note>;

  const status = !g.feedReady ? 'The data feed account is not set up yet, so no map pulls are made.'
    : !g.switchedOn ? 'Rank checks are switched off for this website, so no map pulls are made. Your agency switches them on from Rankings.'
      : !g.hasLocation ? 'Your Business Profile location has no map pin yet, so the grid has no center. Connect the listing under Google Business Profile.'
        : null;

  return (
    <div data-tour="seo-map-grid">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <label style={{ fontSize: 12, color: '#3A5563' }}>
          Keyword{' '}
          <select
            value={g.keyword?.id ?? ''}
            onChange={(e) => setKeywordId(e.target.value ? Number(e.target.value) : null)}
            style={{ fontSize: 12, padding: '6px 8px', borderRadius: 6, border: '1px solid #CBD5E1', minHeight: 32 }}
            aria-label="Keyword for the map grid"
          >
            {g.keywords.length === 0 && <option value="">No keywords yet</option>}
            {g.keywords.map((k) => <option key={k.id} value={k.id}>{k.keyword}{k.lastGridDay ? '' : ' (no grid yet)'}</option>)}
          </select>
        </label>
        <span style={{ fontSize: 11, color: '#5A7A8A' }}>
          {g.plan.size} × {g.plan.size} points, {g.plan.cadence}, your first {g.plan.keywords} keywords.{g.nextGridDay ? ` Next grid: ${shortDay(g.nextGridDay)}.` : ''}
        </span>
      </div>
      {status && <Note>{status}</Note>}
      {!g.grid ? (
        <Note>{g.keyword ? `No grid for "${g.keyword.keyword}" yet.` : 'Add keywords first; the grid reads your first keywords.'}{!status && g.nextGridDay ? ` The first one runs on ${shortDay(g.nextGridDay)}.` : ''}</Note>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
          <div style={{ flex: '0 1 320px', minWidth: 220 }}>
            <div
              role="grid"
              aria-label={`Map places for ${g.keyword?.keyword}`}
              style={{ display: 'grid', gridTemplateColumns: `repeat(${g.grid.size || 5}, 1fr)`, gap: 4, aspectRatio: '1 / 1', background: '#F8FAFC', padding: 6, borderRadius: 10, border: '1px solid #e2e8f0' }}
            >
              {g.grid.points.map((p) => {
                const c = cellColor(p);
                const centre = p.row === Math.floor((p.size - 1) / 2) && p.col === Math.floor((p.size - 1) / 2);
                const tip = p.state === 'done'
                  ? `${p.position == null ? 'Not in the first 20' : `Place ${p.position}`}${p.first && !p.first.isOwn ? `; first: ${p.first.name}${p.first.rating ? ` (${p.first.rating}★, ${p.first.reviews ?? 0} reviews)` : ''}` : ''}`
                  : p.error || 'Waiting for the answer';
                return (
                  <div key={p.index} role="gridcell" title={tip} aria-label={tip}
                    style={{ background: c.bg, color: c.fg, borderRadius: 6, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, outline: centre ? '2px solid #0B1C24' : undefined }}>
                    {cellText(p)}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 10, color: '#5A7A8A', marginTop: 6 }}>
              <Legend c="#1D9E75" t="1-3 (map pack)" /><Legend c="#F2C14E" t="4-10" /><Legend c={brandColor("#EF6C33")} t="11-20" /><Legend c="#FDE2DE" t="not in first 20" />
              <span>Outlined: your location. {g.grid.spacingKm ? `${(g.grid.spacingKm / 1.609344).toFixed(1)} miles apart.` : ''}</span>
            </div>
          </div>
          <div style={{ flex: '1 1 360px', minWidth: 0 }}>
            {g.summary && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 12 }}>
                <Stat label="In the top 3" value={`${g.summary.top3At} of ${g.summary.read}`} sub="points on the map" />
                <Stat label="Average place" value={g.summary.averagePlace != null ? String(g.summary.averagePlace) : '—'} sub="not found counts as 21" />
                <Stat label="Grid of" value={shortDay(g.grid.day)} sub={g.summary.waiting ? `${g.summary.waiting} points still coming` : 'all points read'} />
              </div>
            )}
            {g.ownReviewPace && (
              <div style={{ fontSize: 12, color: '#3A5563', marginBottom: 8 }}>
                You added {g.ownReviewPace.reviewsPerMonth} review{g.ownReviewPace.reviewsPerMonth === 1 ? '' : 's'} in {g.ownReviewPace.month}
                {g.ownReviewPace.rating != null ? `; rating ${g.ownReviewPace.rating}★` : ''}
                {g.ownReviewPace.replyRatePct != null ? `; you replied to ${g.ownReviewPace.replyRatePct}%` : ''}.
              </div>
            )}
            <Businesses list={g.businesses} />
          </div>
        </div>
      )}
    </div>
  );
}

function Businesses({ list }: { list: GridBusiness[] }) {
  if (!list.length) return <Note>No businesses were read on this grid yet.</Note>;
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ textAlign: 'left', color: '#5A7A8A', borderBottom: '1px solid #e2e8f0' }}>
            <th style={th}>Business on the map</th><th style={th}>Top 3 at</th><th style={th}>Avg place</th><th style={th}>Rating</th><th style={th}>Reviews</th><th style={th}>Since the last grid</th>
          </tr>
        </thead>
        <tbody>
          {list.map((b) => (
            <tr key={b.key} style={{ borderBottom: '1px solid #F1F5F9', background: b.isOwn ? '#F0F9FF' : undefined }}>
              <td style={td}>
                <div style={{ fontWeight: 600, color: '#0B1C24' }}>{b.isOwn ? `${b.name || 'You'} (you)` : b.name || b.domain || '—'}</div>
                <div style={{ fontSize: 10, color: '#5A7A8A' }}>
                  {[b.category, b.claimed === false ? 'listing not claimed' : null, b.photos != null ? `${b.photos} photos` : null, b.isTracked ? 'tracked competitor' : null].filter(Boolean).join(' · ')}
                </div>
              </td>
              <td style={td}>{b.pointsTop3}</td>
              <td style={td}>{b.avgRank ?? '—'}</td>
              <td style={td}>{b.rating != null ? `${b.rating}★` : '—'}</td>
              <td style={td}>{b.reviews ?? '—'}</td>
              <td style={{ ...td, fontSize: 11, color: '#3A5563' }}>
                {!b.change ? 'First grid' : [
                  b.change.reviewsAdded != null ? `${b.change.reviewsAdded >= 0 ? '+' : ''}${b.change.reviewsAdded} reviews${b.change.reviewsPer30Days != null ? ` (${b.change.reviewsPer30Days} a month)` : ''}` : null,
                  ...b.change.words,
                ].filter(Boolean).join('; ') || 'No change'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const th: React.CSSProperties = { padding: '6px 8px', fontWeight: 600 };
const td: React.CSSProperties = { padding: '6px 8px', verticalAlign: 'top' };

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div style={{ background: '#F8FAFC', borderRadius: 8, padding: '8px 10px' }}>
      <div style={{ fontSize: 10, color: '#5A7A8A' }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: brandColor('#0C4A60') }}>{value}</div>
      <div style={{ fontSize: 10, color: '#5A7A8A' }}>{sub}</div>
    </div>
  );
}
function Legend({ c, t }: { c: string; t: string }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: c, display: 'inline-block' }} />{t}</span>;
}
function Note({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, color: '#3A5563', background: '#F8FAFC', borderRadius: 8, padding: '10px 12px', marginBottom: 12 }}>{children}</div>;
}

export default SeoMapGrid;
