import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import type { SeoCompetitorsResponse } from '../../../lib/arionApi';
import { brandColor } from "../../../config/brand";

/** What a read answers when it ended with nothing to show (it failed, or there is no website to ask about). */
export const NOT_READ = { notRead: true } as const;

/** Loading… shows only while the read runs: before its first answer, never after it has ended. */
export function vsCompetitorsBusy(loading: boolean, read: unknown, error: unknown): boolean {
  return loading || (read == null && !error);
}

/** How many competitors get a column (the ones holding the most of page one). */
const COLUMNS = 4;

/**
 * PBP-50 (design decisions 28 Nov 2026, "Empty state: one line"): with the SEO Tools add-on off the box
 * says so in one line (the banner under it says how to switch it on), never an empty box.
 */
export const ADDON_OFF_WORDS = "Competitor places show once SEO Tools is on.";
/** The add-on is off: the site has no SEO tier, or the read was refused as needing the add-on. PURE. */
export function seoToolsOff(site: { seoAddonTier?: unknown } | null | undefined): boolean {
  return !!site && site.seoAddonTier == null;
}

const place = (p: number | null | undefined) => (p == null ? '—' : String(p));
const tone = (p: number | null | undefined) => (p == null ? '#94A3B8' : p <= 3 ? '#1D9E75' : p <= 10 ? brandColor('#0C4A60') : '#5A7A8A');

/**
 * SEO > Keywords & Rankings > Rankings: "You and your competitors", shown by
 * default (SCOPE_ARION_REDESIGN step 3: "competitors shown by default"). Every
 * tracked keyword with your place and each competitor's place from the same
 * rank check, and the share of page one each holds. Read from our own rank
 * readings (GET /arion/seo/competitors); nothing is bought to show it.
 */
export function SeoVsCompetitors() {
  const { activeSiteId, arionApi, selectedSite } = useArionContext();
  const [, setParams] = useSearchParams();
  // D-SEO-RANKINGS-LOADING-FOREVER (page-by-page pre-walk, fifth pass, 27 Nov 2026): a read that failed
  // (403 while the SEO Tools add-on is off) or had no website to ask about came back as "no data", and
  // "no data and no error" was shown as Loading… for good. A read that ended with nothing to show now
  // answers NOT_READ, so Loading… shows only while the read is running (vsCompetitorsBusy).
  const { data: read, loading, error } = useArionData<SeoCompetitorsResponse | typeof NOT_READ>(
    () => (activeSiteId ? arionApi.getSeoCompetitors(activeSiteId).then((r) => r || NOT_READ).catch(() => NOT_READ) : Promise.resolve(NOT_READ)),
    [activeSiteId],
  );
  const data = read && read !== NOT_READ ? (read as SeoCompetitorsResponse) : null;
  const busy = vsCompetitorsBusy(loading, read, error);
  const openCompetitors = () => setParams((p) => { const n = new URLSearchParams(p); n.set('open', 'competitors'); return n; });

  const comps = (data?.competitors || []).slice().sort((a, b) => (b.shareOfTop10 ?? -1) - (a.shareOfTop10 ?? -1)).slice(0, COLUMNS);
  const rows = new Map<string, { keyword: string; you: number | null; by: Record<string, number | null> }>();
  for (const c of comps) {
    for (const p of c.positions || []) {
      const r = rows.get(p.keywordId) || { keyword: p.keyword, you: p.ourPosition, by: {} };
      r.by[c.domain] = p.position;
      if (r.you == null && p.ourPosition != null) r.you = p.ourPosition;
      rows.set(p.keywordId, r);
    }
  }
  const list = [...rows.values()].sort((a, b) => (a.you ?? 999) - (b.you ?? 999));

  return (
    <section aria-label="You and your competitors" data-tour="seo-vs-competitors" style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0B1C24', margin: 0 }}>You and your competitors</h2>
        <button type="button" className="abtn" style={{ fontSize: 12, padding: '6px 12px', minHeight: 32, background: '#fff', color: '#0B1C24', border: '1px solid rgba(45,156,219,0.45)' }} onClick={openCompetitors}>
          Choose competitors
        </button>
      </div>
      {busy && <div style={{ fontSize: 12, color: '#5A7A8A' }}>Loading…</div>}
      {!busy && !data && seoToolsOff(selectedSite as { seoAddonTier?: unknown } | null) && (
        <div style={{ fontSize: 12, color: '#5A7A8A' }} data-vs-competitors-off>{ADDON_OFF_WORDS}</div>
      )}
      {!loading && error && <div style={{ fontSize: 12, color: '#B42318' }}>{error}</div>}
      {!loading && !error && data && comps.length === 0 && (
        <div style={{ fontSize: 12, color: '#5A7A8A' }}>No competitors are tracked yet. Choose up to your plan's number and their places show beside yours after the next rank check.</div>
      )}
      {!loading && !error && comps.length > 0 && list.length === 0 && (
        <div style={{ fontSize: 12, color: '#5A7A8A' }}>
          Tracking {comps.map((c) => c.competitor || c.domain).join(', ')}. Their places show beside yours after the next rank check.
        </div>
      )}
      {!loading && !error && list.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#5A7A8A', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '6px 8px', fontWeight: 600 }}>Keyword</th>
                <th style={{ padding: '6px 8px', fontWeight: 700, color: brandColor('#0C4A60') }}>You</th>
                {comps.map((c) => <th key={c.domain} style={{ padding: '6px 8px', fontWeight: 600 }} title={c.domain}>{c.competitor || c.domain}</th>)}
              </tr>
              <tr style={{ color: '#5A7A8A', fontSize: 11, borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '4px 8px' }}>Share of page one</td>
                <td style={{ padding: '4px 8px', fontWeight: 700, color: brandColor('#0C4A60') }}>{data?.shareOfTop10?.you != null ? `${data.shareOfTop10.you}%` : '—'}</td>
                {comps.map((c) => <td key={c.domain} style={{ padding: '4px 8px' }}>{c.shareOfTop10 != null ? `${c.shareOfTop10}%` : '—'}</td>)}
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.keyword} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '6px 8px', color: '#0B1C24' }}>{r.keyword}</td>
                  <td style={{ padding: '6px 8px', fontWeight: 700, color: tone(r.you) }}>{place(r.you)}</td>
                  {comps.map((c) => <td key={c.domain} style={{ padding: '6px 8px', color: tone(r.by[c.domain]) }}>{place(r.by[c.domain])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 6 }}>Places from our latest rank check. A dash means not in the results read.</div>
        </div>
      )}
    </section>
  );
}

export default SeoVsCompetitors;
