/**
 * Phase 3.5 Competitors page (rebuild 2026-04-20 — expansive edition).
 *
 * Layout:
 *   1. Metadata bar: tracked count / slots / See Full Report button
 *   2. Hero cards (6, two rows): Competitors Tracked · Sites linking to you ·
 *      Top competitor link strength · Your Visibility · Top 10 Keywords ·
 *      Your share of page one
 *   3. Link strength leaderboard (ours; a plain line until the link checks fill it)
 *   4. Per-Competitor card grid — link strength, page-one keywords, CTA
 *   5. Share of page one — you vs each competitor, from our rank checks
 *   6. Full Report modal (5 tabs):
 *        Added Competitors · Link strength · Content Gap Opportunities ·
 *        Share of page one · Add Competitor
 *
 * The authority figure is OUR link strength (competitor.linkStrength, from the
 * link checks); until those run it is a dash. No vendor's score (the old
 * domainTrust field) is shown anywhere on this page.
 */
import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip, PieChart, Pie, Cell, Legend } from 'recharts';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { AddonUpsell, EmptyPanel, Loading, InfoCard, ConsultingUpsell, ErrorBanner } from '../../components/Ui';
import { SeoStatCard } from '../../components/SeoUi';
import type { SeoCompetitorContentGapRow } from '../../../lib/arionApi';
import { SEO_ADDON_REQUIRED } from '../../../lib/arionApi';
import { ReportBar } from '../../../components/insights/ReportBar';
import { useArionInsightsPayload } from '../../../hooks/useArionInsightsPayload';
import { linkStrengthOf, LINK_STRENGTH_LABEL, LINK_STRENGTH_PENDING } from '../../utils/linkStrength';
import { brandColor, WARNING_COLORS } from "../../../config/brand";
import { useAgencyName, fillAgency } from "../../../lib/agencyName";

type ModalTab = 'added' | 'trust-analysis' | 'content-gap' | 'share-of-voice' | 'add';


/** Share of page one, from our rank checks (GET /seo/competitors shareOfTop10), or null when not counted. */
type ShareOfTop10 = { you: number | null; yourTop10: number; places: number; competitors: Array<{ domain: string; share: number | null; top10: number | null }> } | null;

export function SeoCompetitors() {
  // Reports covering THIS function (Brandon 2026-08-14). Declared above
  // any early return — a hook below one runs on some renders only.
  const insightsPayload = useArionInsightsPayload();

  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const [activeTab, setActiveTab] = useState<ModalTab | null>(null);
  const [competitorDomain, setCompetitorDomain] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [selectedCompetitor, setSelectedCompetitor] = useState<any | null>(null);

  const { data: seo, loading: seoLoading } = useArionData(
    () => activeSiteId ? arionApi.getSeo(activeSiteId) : Promise.resolve(null),
    [activeSiteId]
  );
  const { data: compData, loading: compLoading, errorCode: compErrorCode, refetch: refetchComps } = useArionData(
    () => activeSiteId ? arionApi.getSeoCompetitors(activeSiteId) : Promise.resolve(null),
    [activeSiteId]
  );

  if (seoLoading || compLoading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No ARION site selected." />;

  const s = seo as Record<string, any> | null;
  const connected = (compData as any)?.connected === true || s?.connected === true;
  const hasSeoAddon = selectedSite?.seoAddonTier != null && compErrorCode !== SEO_ADDON_REQUIRED;
  const competitors: any[] = ((compData as any)?.competitors as any[]) ?? [];
  const contentGap: SeoCompetitorContentGapRow[] = ((compData as any)?.contentGap as SeoCompetitorContentGapRow[]) ?? [];
  const compUpstreamErrors: any[] = ((compData as any)?.upstreamErrors as any[]) ?? [];
  const shareOfTop10: ShareOfTop10 = ((compData as any)?.shareOfTop10 as ShareOfTop10) ?? null;

  if (!connected && !hasSeoAddon) {
    return (
      <AddonUpsell
        title="SEO Tools — Add-on not active"
        description="Track your competitors' keyword rankings, visibility scores, and content gaps."
        price="$24.99"
        planName="Starter"
      />
    );
  }

  const tier = (selectedSite?.seoAddonTier || 'starter').toLowerCase();
  // The plan's competitor limit comes from the server (arion-api
  // lib/seoOwn/limits.js, the same table onboarding uses: Starter 1,
  // Essentials 3, Growth 5, Authority 10). This page used to hold its own
  // 2 / 5 / 5 / 10 and offered slots the plan does not have. The map below is
  // only for an older server that does not send the number, and matches it.
  const LADDER_LIMITS: Record<string, number> = { starter: 1, essentials: 3, growth: 5, authority: 10 };
  const sentLimit = (compData as any)?.competitorLimit;
  const maxCompetitors = typeof sentLimit === 'number' ? sentLimit : (LADDER_LIMITS[tier] ?? 0);
  // Our link strength for the site itself (arion-api lib/seoLinks: the link
  // checks), a dash until a check reads it; no vendor's score is shown for it.
  const sentOurs = (compData as any)?.ourLinkStrength ?? s?.snapshot?.ourLinkStrength ?? null;
  const ourDomainTrust: number | null = typeof sentOurs === 'number' ? sentOurs : null;
  const strengthWords: string | null = ((compData as any)?.linkStrengthFormula?.words as string | undefined) ?? null;
  // newDomains / lostDomains are null when not knowable (a first check, or a list
  // cut short): the card says so in words instead of printing 0.
  const ownLinks = s?.snapshot?.ownLinks as { checkedOn: string; referringDomains: number; newDomains: number | null; lostDomains: number | null } | null | undefined;
  const ownLinksChange = ownLinks
    ? (ownLinks.newDomains == null && ownLinks.lostDomains == null
      ? 'the first check, nothing to compare yet'
      : [ownLinks.newDomains != null ? `${ownLinks.newDomains} new` : null, ownLinks.lostDomains != null ? `${ownLinks.lostDomains} lost` : null].filter(Boolean).join(', '))
    : '';
  const ownLinksError = s?.snapshot?.ownLinksError as string | undefined;
  const ourVisibility = s?.snapshot?.searchVisibility ?? null;
  const ourTop10 = s?.snapshot?.top10Count ?? 0;

  // Competitors ranked by our link strength where it exists, then by page-one keywords.
  const sortedByDT = [...competitors].sort((a, b) => ((linkStrengthOf(b) ?? -1) - (linkStrengthOf(a) ?? -1)) || ((Number(b.top10) || 0) - (Number(a.top10) || 0)));
  const strongest = sortedByDT.find((c) => linkStrengthOf(c) != null) ?? null;
  const maxCompKeywords = Math.max(1, ...competitors.map((c) => Number(c.keywords) || 0));

  const handleAddCompetitor = async () => {
    const domain = competitorDomain.trim();
    if (!domain || !activeSiteId) return;
    setSubmitting(true);
    setAddError(null);
    try {
      await arionApi.addSeoCompetitor(activeSiteId, domain);
      setActiveTab(null);
      setCompetitorDomain('');
      setToastMsg(`Competitor ${domain} added`);
      setTimeout(() => setToastMsg(null), 3000);
      refetchComps();
    } catch (err: any) {
      setAddError(err?.message || 'Could not add competitor. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <ReportBar detail={insightsPayload?.detail} reports={[
        { id: 'competitor_rankings', label: 'Share of voice' },
        { id: 'referring_domains', label: 'Referring domains' },
      ]} />
      {compUpstreamErrors.length > 0 && (
        <ErrorBanner message={`The ranking source returned errors for ${compUpstreamErrors.length} engine(s). The competitor list below may be incomplete until it recovers.`} />
      )}

      <InfoCard title="Competitor Tracking">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <p style={{ margin: 0, fontSize: 12 }}>
            {competitors.length} of {maxCompetitors} competitor slots used ({Math.max(0, maxCompetitors - competitors.length)} available on your {tier} tier).
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setActiveTab('add')}
              disabled={competitors.length >= maxCompetitors}
              style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: '1px solid #2D9CDB', borderRadius: 6, cursor: competitors.length >= maxCompetitors ? 'not-allowed' : 'pointer', opacity: competitors.length >= maxCompetitors ? 0.5 : 1 }}
            >
              + Add Competitor
            </button>
            <button
              onClick={() => setActiveTab('added')}
              style={{ padding: '6px 16px', fontSize: 12, fontWeight: 600, background: '#0B1C24', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
            >
              See Full Report →
            </button>
          </div>
        </div>
      </InfoCard>

      {/* Hero cards — 6 cards, 2 rows */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 14 }}>
        <SeoStatCard
          label="Competitors Tracked"
          value={competitors.length}
          sub={`of ${maxCompetitors} on your plan`}
          accent="#2D9CDB"
        />
        <SeoStatCard
          label="Sites linking to you"
          value={ownLinks ? ownLinks.referringDomains : '—'}
          sub={ownLinks
            ? `on the ${new Date(`${ownLinks.checkedOn}T12:00:00Z`).toLocaleDateString()} link check · ${ownLinksChange}`
            : (ownLinksError || 'No link check on file yet')}
          accent="#1D9E75"
        />
        <SeoStatCard
          label="Top competitor link strength (ours)"
          value={strongest ? (linkStrengthOf(strongest) ?? '—') : '—'}
          sub={strongest ? strongest.domain : (competitors.length ? LINK_STRENGTH_PENDING : 'No competitors yet')}
          accent={brandColor("#EF6C33")}
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 12 }}>
        <SeoStatCard
          label="Your visibility (ours)"
          value={ourVisibility != null ? `${Number(ourVisibility).toFixed(1)}%` : '—'}
          sub="CTR-weighted"
          accent="#FEC82C"
          termKey="search_visibility"
        />
        <SeoStatCard
          label="Top 10 Keywords"
          value={ourTop10}
          sub="yours on page 1"
          accent="#7B61FF"
          termKey="top10_keywords"
        />
        <SeoStatCard
          label="Your share of page one"
          value={shareOfTop10?.you != null ? `${shareOfTop10.you}%` : '—'}
          sub={shareOfTop10?.you != null
            ? `${shareOfTop10.yourTop10} of ${shareOfTop10.places} page-one places on your keywords`
            : 'Counted from our rank checks once they have read your competitors'}
          accent={brandColor("#0C4A60")}
        />
      </div>

      {/* Link strength leaderboard (ours) */}
      {competitors.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <WidgetContainer title="Link strength leaderboard" subtitle={`${LINK_STRENGTH_LABEL}: how strongly other websites link to each site, 0 to 100`} action={
            <button onClick={() => setActiveTab('trust-analysis')} style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}>See Full Analysis →</button>
          }>
            <DomainTrustLeaderboard competitors={sortedByDT} ourTrust={ourDomainTrust} ourDomain={selectedSite.primaryDomain || 'Your site'} />
            {strengthWords && (
              <details style={{ marginTop: 10, fontSize: 11, color: '#5A7A8A', lineHeight: 1.6 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 600 }}>How we score link strength</summary>
                <p style={{ margin: '6px 0 0' }}>{strengthWords}</p>
              </details>
            )}
          </WidgetContainer>
        </div>
      )}

      {/* Per-competitor card grid */}
      {competitors.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <WidgetContainer title="Tracked Competitors" subtitle="Our link strength and page-one keywords per competitor" action={null}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(competitors.length, 3)}, 1fr)`, gap: 12 }}>
              {sortedByDT.slice(0, 6).map((c, i) => (
                <CompetitorCard
                  key={c.id ?? i}
                  competitor={c}
                  rank={i + 1}
                  maxKeywords={maxCompKeywords}
                  onClick={() => setSelectedCompetitor(c)}
                />
              ))}
            </div>
          </WidgetContainer>
        </div>
      )}

      {/* Share of Voice */}
      {competitors.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <WidgetContainer title="Share of page one" subtitle="Of the page-one places on your keywords, who holds them (from our rank checks)" action={
            <button onClick={() => setActiveTab('share-of-voice')} style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}>See Full Breakdown →</button>
          }>
            <ShareOfVoice share={shareOfTop10} ourDomain={selectedSite.primaryDomain || 'Your site'} />
          </WidgetContainer>
        </div>
      )}

      {/* Content Gap teaser — real data preview */}
      <div style={{ marginTop: 22 }}>
        <WidgetContainer title="Content Gap Opportunities" subtitle={contentGap.length > 0 ? `${contentGap.length} keywords where competitors rank top-10 and you don't` : 'Keywords competitors rank for that you don\u2019t'} action={
          <button onClick={() => setActiveTab('content-gap')} style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}>See All {contentGap.length || ''} Gaps →</button>
        }>
          {contentGap.length > 0 ? (
            <ContentGapPreview rows={contentGap.slice(0, 5)} onSeeAll={() => setActiveTab('content-gap')} />
          ) : (
            <div style={{ padding: 20, background: '#F8FAFC', borderRadius: 6, textAlign: 'center', color: '#5A7A8A', fontSize: 12, lineHeight: 1.6 }}>
              <div style={{ fontWeight: 600, color: '#0B1C24', marginBottom: 4 }}>Gap data builds as the rank checks catch up</div>
              <p style={{ margin: '0 auto', maxWidth: 520 }}>
                Once competitor positions sync (usually within 24 hours of adding a competitor), we surface keywords where they rank top-10 and you don\u2019t. Your highest-ROI content targets land here automatically.
              </p>
            </div>
          )}
        </WidgetContainer>
      </div>

      <ConsultingUpsell
        headline="Your competitors are winning keywords you could own. Let {agency} close the gap."
        subtext="Competitive SEO analysis and counter-strategy, custom content plans per quarter."
        serviceType="SEO Strategy"
        triggerPage="seo-competitors"
      />

      {toastMsg && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: '#1D9E75', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, zIndex: 10000, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          {toastMsg}
        </div>
      )}

      {activeTab && (
        <CompetitorsDetailsModal
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onClose={() => { setActiveTab(null); setAddError(null); }}
          competitors={sortedByDT}
          contentGap={contentGap}
          ourTrust={ourDomainTrust}
          share={shareOfTop10}
          ourDomain={selectedSite.primaryDomain || 'Your site'}
          ourVisibility={ourVisibility}
          competitorDomain={competitorDomain}
          setCompetitorDomain={setCompetitorDomain}
          submitting={submitting}
          addError={addError}
          onAddCompetitor={handleAddCompetitor}
          maxCompetitors={maxCompetitors}
        />
      )}

      {selectedCompetitor && (
        <CompetitorDetailModal
          competitor={selectedCompetitor}
          ourTrust={ourDomainTrust}
          ourVisibility={ourVisibility}
          ourKeywords={ourTop10}
          ourDomain={selectedSite.primaryDomain || 'Your site'}
          contentGap={contentGap}
          onClose={() => setSelectedCompetitor(null)}
          onOpenTrust={() => { setSelectedCompetitor(null); setActiveTab('trust-analysis'); }}
        />
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Content Gap preview (first 5 rows on main page)
// ────────────────────────────────────────────────────────────────
function ContentGapPreview({ rows, onSeeAll }: { rows: SeoCompetitorContentGapRow[]; onSeeAll: () => void }) {
  return (
    <div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
            <th style={{ textAlign: 'left', padding: '6px 4px', fontSize: 9, color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Keyword</th>
            <th style={{ textAlign: 'right', padding: '6px 4px', fontSize: 9, color: '#94A3B8', fontWeight: 600 }}>Volume</th>
            <th style={{ textAlign: 'left', padding: '6px 4px', fontSize: 9, color: '#94A3B8', fontWeight: 600 }}>Best Comp</th>
            <th style={{ textAlign: 'right', padding: '6px 4px', fontSize: 9, color: '#94A3B8', fontWeight: 600 }}>Their Pos</th>
            <th style={{ textAlign: 'right', padding: '6px 4px', fontSize: 9, color: '#94A3B8', fontWeight: 600 }}>Your Pos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const best = [...r.competitorPositions].sort((a, b) => a.position - b.position)[0];
            return (
              <tr key={r.keywordId} style={{ borderBottom: '1px solid #f5f5f5' }}>
                <td style={{ padding: '6px 4px', fontWeight: 500, color: '#0B1C24' }}>{r.keyword}</td>
                <td style={{ textAlign: 'right', padding: '6px 4px' }}>{r.searchVolume != null ? r.searchVolume.toLocaleString() : '—'}</td>
                <td style={{ padding: '6px 4px', fontSize: 11, color: '#5A7A8A' }}>{best?.domain || '—'}</td>
                <td style={{ textAlign: 'right', padding: '6px 4px', fontWeight: 600, color: '#1D9E75' }}>#{best?.position}</td>
                <td style={{ textAlign: 'right', padding: '6px 4px', color: r.ourPosition == null ? '#D85A30' : '#5A7A8A' }}>
                  {r.ourPosition == null ? 'Not ranking' : `#${r.ourPosition}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button onClick={onSeeAll} style={{ marginTop: 12, padding: '6px 12px', fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: '1px solid #2D9CDB', borderRadius: 4, cursor: 'pointer' }}>
        See Full Gap →
      </button>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Per-competitor Detail Modal
// ────────────────────────────────────────────────────────────────
function CompetitorDetailModal({
  competitor, ourTrust, ourVisibility, ourKeywords, ourDomain, contentGap, onClose, onOpenTrust,
}: {
  competitor: any;
  ourTrust: number | null;
  ourVisibility: number | null;
  ourKeywords: number;
  ourDomain: string;
  contentGap: SeoCompetitorContentGapRow[];
  onClose: () => void;
  onOpenTrust: () => void;
}) {
  const theirDT = linkStrengthOf(competitor);
  // Their visibility only from our rank checks (competitor.source 'ours', our
  // formula, the same as yours); the old rank tracker's visibility is its own
  // score and is never shown. Not read is null (a dash), never 0.
  const theirVis: number | null = competitor.source === 'ours' && typeof competitor.visibility_score === 'number' ? competitor.visibility_score : null;
  const theirKw = Number(competitor.keywords) || 0;
  const theirTop10: number | null = typeof competitor.top10 === 'number' ? competitor.top10 : null;
  const ourVis: number | null = typeof ourVisibility === 'number' ? ourVisibility : null;
  const positions: Array<{ keywordId: string; keyword: string; position: number | null; ourPosition: number | null }> = Array.isArray(competitor.positions) ? competitor.positions : [];

  // Head-to-head comparison data. Only metrics measured for BOTH sides are
  // compared: there is no authority score of ours for your own site yet (our
  // link strength comes with the link checks) and no traffic estimate for it,
  // so those rows are left out instead of drawing you at 0.
  const comparison = [
    ...(ourTrust != null && theirDT != null ? [{ metric: 'Link strength', you: Number(ourTrust), them: theirDT }] : []),
    ...(ourVis != null && theirVis != null ? [{ metric: 'Visibility (ours)', you: Math.round(ourVis * 10) / 10, them: Math.round(theirVis * 10) / 10 }] : []),
    // Page one against page one when our rank checks counted theirs; else the keyword count.
    theirTop10 != null ? { metric: 'Page one', you: ourKeywords, them: theirTop10 } : { metric: 'Keywords', you: ourKeywords, them: theirKw },
  ];

  // Content gap rows involving this competitor
  const relevantGap = contentGap.filter((g) => g.competitorPositions.some((c) => c.domain === competitor.domain));

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 12, width: '94vw', maxWidth: 1000, maxHeight: '88vh', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5 }}>Competitor Detail</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0B1C24', marginTop: 2 }}>{competitor.domain}</div>
            {competitor.added_at && (
              <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>Tracked since {new Date(competitor.added_at).toLocaleDateString()}</div>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#999', padding: '0 6px' }}>&times;</button>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {/* Stat row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 18 }}>
            <CompStatCell label={LINK_STRENGTH_LABEL} value={theirDT ?? '—'} sub={theirDT != null ? '0–100 scale' : 'comes with the link checks'} accent="#1D9E75" />
            <CompStatCell label="Visibility (ours)" value={theirVis != null ? `${theirVis.toFixed(1)}%` : '—'} sub={theirVis != null ? 'our formula, as yours' : 'from our rank checks'} accent="#FEC82C" />
            <CompStatCell label="Keywords" value={theirKw ? theirKw.toLocaleString() : '—'} sub="of yours they rank for" accent="#7B61FF" />
            <CompStatCell label="On page one" value={theirTop10 ?? '—'} sub={competitor.shareOfTop10 != null ? `${competitor.shareOfTop10}% of page-one places` : 'from our rank checks'} accent="#2D9CDB" />
          </div>

          {/* Head-to-Head */}
          <div style={{ background: '#F8FAFC', borderRadius: 8, padding: '14px 16px', marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginBottom: 10 }}>Head-to-Head: {ourDomain} vs {competitor.domain}</div>
            <div style={{ height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={comparison} margin={{ top: 5, right: 15, left: 10, bottom: 5 }}>
                  <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#5A7A8A' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#5A7A8A' }} />
                  <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="you" name={ourDomain} fill={brandColor("#EF6C33")} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="them" name={competitor.domain} fill="#2D9CDB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Their positions beside yours on your keywords (our rank checks) */}
          {positions.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginBottom: 8 }}>
                Positions on your keywords ({positions.length})
              </div>
              <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
                    <th style={{ textAlign: 'left', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Keyword</th>
                    <th style={{ textAlign: 'right', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Their Pos</th>
                    <th style={{ textAlign: 'right', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Your Pos</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.slice(0, 50).map((p) => (
                    <tr key={p.keywordId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 6px', fontWeight: 500, color: '#0B1C24' }}>{p.keyword}</td>
                      <td style={{ textAlign: 'right', padding: '6px 6px' }}>{p.position != null ? `#${p.position}` : 'Not found'}</td>
                      <td style={{ textAlign: 'right', padding: '6px 6px' }}>{p.ourPosition != null ? `#${p.ourPosition}` : 'Not found'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Relevant content gaps */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginBottom: 8 }}>
              Keyword Gap with {competitor.domain} ({relevantGap.length})
            </div>
            {relevantGap.length > 0 ? (
              <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
                    <th style={{ textAlign: 'left', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Keyword</th>
                    <th style={{ textAlign: 'right', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Volume</th>
                    <th style={{ textAlign: 'right', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Their Pos</th>
                    <th style={{ textAlign: 'right', padding: '6px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Your Pos</th>
                  </tr>
                </thead>
                <tbody>
                  {relevantGap.slice(0, 50).map((g) => {
                    const theirPos = g.competitorPositions.find((c) => c.domain === competitor.domain)?.position ?? null;
                    return (
                      <tr key={g.keywordId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '6px 6px', fontWeight: 500, color: '#0B1C24' }}>{g.keyword}</td>
                        <td style={{ textAlign: 'right', padding: '6px 6px' }}>{g.searchVolume != null ? g.searchVolume.toLocaleString() : '—'}</td>
                        <td style={{ textAlign: 'right', padding: '6px 6px', fontWeight: 600, color: '#1D9E75' }}>{theirPos != null ? `#${theirPos}` : '—'}</td>
                        <td style={{ textAlign: 'right', padding: '6px 6px', color: g.ourPosition == null ? '#D85A30' : '#5A7A8A' }}>
                          {g.ourPosition == null ? 'Not ranking' : `#${g.ourPosition}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: 16, background: '#F8FAFC', borderRadius: 6, fontSize: 12, color: '#5A7A8A', textAlign: 'center' }}>
                No unique content gaps identified between you and {competitor.domain} yet. Either you\u2019re competitive on their top keywords, or gap data is still building.
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, paddingTop: 16, borderTop: '1px solid #eee' }}>
            <button onClick={onOpenTrust} style={{ padding: '8px 14px', fontSize: 12, fontWeight: 600, background: '#0B1C24', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>View Link Strength →</button>
            {competitor.url && (
              <a href={competitor.url} target="_blank" rel="noreferrer" style={{ padding: '8px 14px', fontSize: 12, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: '1px solid #2D9CDB', borderRadius: 6, cursor: 'pointer', textDecoration: 'none' }}>
                Visit Site ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompStatCell({ label, value, sub, accent }: { label: string; value: React.ReactNode; sub: string; accent: string }) {
  return (
    <div style={{ background: '#F8FAFC', borderLeft: `3px solid ${accent}`, borderRadius: 6, padding: '10px 12px' }}>
      <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#0B1C24', marginTop: 4 }}>{value}</div>
      <div style={{ fontSize: 9, color: '#94A3B8', marginTop: 2 }}>{sub}</div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Widget components
// ────────────────────────────────────────────────────────────────

function WidgetContainer({ title, subtitle, action, children }: { title: string; subtitle?: string; action: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0B1C24' }}>{title}</div>
          {subtitle && <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{subtitle}</div>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function DomainTrustLeaderboard({ competitors, ourTrust, ourDomain }: { competitors: any[]; ourTrust: number | null; ourDomain: string }) {
  // Build a ranked list including "us" for visual comparison
  // Your own site is drawn only when a score of ours exists for it; a missing
  // score is never drawn as 0.
  // Competitors are drawn only with a link strength of ours; none is never drawn as 0.
  const entries = [
    ...(ourTrust != null ? [{ name: ourDomain, dt: Number(ourTrust), isYou: true }] : []),
    ...competitors.filter((c) => linkStrengthOf(c) != null).map((c) => ({ name: c.domain || c.competitor, dt: linkStrengthOf(c) as number, isYou: false })),
  ].sort((a, b) => b.dt - a.dt);
  if (!entries.length) {
    return (
      <div style={{ padding: 16, background: '#F8FAFC', borderRadius: 6, fontSize: 12, color: '#5A7A8A', lineHeight: 1.6 }}>
        No link strength yet. {LINK_STRENGTH_PENDING}
      </div>
    );
  }

  return (
    <div style={{ height: Math.max(220, 40 * entries.length) }}>
      <ResponsiveContainer>
        <BarChart data={entries} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#5A7A8A' }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#0B1C24' }} width={180} />
          <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} formatter={(v: any) => [String(v), LINK_STRENGTH_LABEL]} />
          <Bar dataKey="dt" radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 10, fill: '#0B1C24', fontWeight: 600 }}>
            {entries.map((e, i) => (
              <Cell key={i} fill={e.isYou ? brandColor('#EF6C33') : '#2D9CDB'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function CompetitorCard({ competitor, rank, maxKeywords, onClick }: { competitor: any; rank: number; maxKeywords: number; onClick: () => void }) {
  const dt = linkStrengthOf(competitor);
  const kw = Number(competitor.keywords) || 0;
  const dtColor = dt == null ? '#5A7A8A' : dt >= 70 ? '#1D9E75' : dt >= 40 ? WARNING_COLORS.text : '#D85A30';
  const kwPct = maxKeywords > 0 ? (kw / maxKeywords) * 100 : 0;
  return (
    <div
      style={{ background: '#F8FAFC', borderLeft: `3px solid ${dtColor}`, borderRadius: 8, padding: '14px 16px', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#0B1C24', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
          {competitor.domain}
        </div>
        <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 600 }}>#{rank}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 10 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: dtColor }}>{dt ?? '—'}</span>
        <span style={{ fontSize: 10, color: '#5A7A8A' }}>link strength (ours)</span>
      </div>
      <div style={{ fontSize: 10, color: '#5A7A8A', marginBottom: 4 }}>
        Your keywords they rank for: <strong style={{ color: '#0B1C24' }}>{kw || '—'}</strong>
        {typeof competitor.top10 === 'number' && <> · on page one: <strong style={{ color: '#0B1C24' }}>{competitor.top10}</strong></>}
      </div>
      {kw > 0 && (
        <div style={{ height: 4, background: '#e2e8f0', borderRadius: 99, marginBottom: 8 }}>
          <div style={{ width: `${kwPct}%`, height: '100%', background: dtColor, borderRadius: 99 }} />
        </div>
      )}
      <button
        onClick={onClick}
        style={{ marginTop: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, background: 'transparent', color: dtColor, border: `1px solid ${dtColor}`, borderRadius: 4, cursor: 'pointer', alignSelf: 'flex-start' }}
      >
        See Details →
      </button>
    </div>
  );
}

function ShareOfVoice({ share, ourDomain }: { share: ShareOfTop10; ourDomain: string }) {
  // Share of page one: of every page-one place the site and its competitors
  // hold across the site's keywords, the share each holds (our rank checks).
  // Not counted yet is said in words, never drawn as 0.
  if (!share || share.you == null) {
    return (
      <div style={{ padding: 16, background: '#F8FAFC', borderRadius: 6, fontSize: 12, color: '#5A7A8A', lineHeight: 1.6 }}>
        Share of page one is counted from our rank checks. It shows here once they have read your competitors' positions on your keywords.
      </div>
    );
  }
  const entries = [
    { name: ourDomain, value: share.you, top10: share.yourTop10, isYou: true },
    ...share.competitors.map((c) => ({ name: c.domain, value: c.share ?? 0, top10: c.top10 ?? 0, isYou: false })),
  ].filter((e) => e.value > 0);

  const COLORS = [brandColor('#EF6C33'), '#2D9CDB', '#1D9E75', '#7B61FF', '#FEC82C', '#D85A30', brandColor('#0C4A60'), '#4285F4', '#94A3B8', '#6B9402', '#C55'];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'center' }}>
      <div style={{ height: 260 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={entries} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} stroke="#fff" strokeWidth={2}>
              {entries.map((e, i) => <Cell key={i} fill={e.isYou ? brandColor('#EF6C33') : COLORS[(i + 1) % COLORS.length]} />)}
            </Pie>
            <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} formatter={(v: any, n: any) => [`${v}%`, n]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div>
        {entries.map((e, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, marginBottom: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: e.isYou ? brandColor('#EF6C33') : COLORS[(i + 1) % COLORS.length] }} />
            <span style={{ flex: 1, color: '#0B1C24', fontWeight: e.isYou ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}{e.isYou ? ' (you)' : ''}</span>
            <span style={{ color: '#5A7A8A', fontSize: 10 }}>{e.top10} on page one</span>
            <span style={{ width: 48, textAlign: 'right', fontWeight: 600, color: '#0B1C24' }}>{e.value.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Full Report modal
// ────────────────────────────────────────────────────────────────

function CompetitorsDetailsModal({
  activeTab, setActiveTab, onClose, competitors, contentGap, ourTrust, share, ourDomain, ourVisibility,
  competitorDomain, setCompetitorDomain, submitting, addError, onAddCompetitor, maxCompetitors,
}: {
  activeTab: ModalTab;
  setActiveTab: (t: ModalTab) => void;
  onClose: () => void;
  competitors: any[];
  contentGap: SeoCompetitorContentGapRow[];
  ourTrust: number | null;
  share: ShareOfTop10;
  ourDomain: string;
  ourVisibility: number | null;
  competitorDomain: string;
  setCompetitorDomain: (s: string) => void;
  submitting: boolean;
  addError: string | null;
  onAddCompetitor: () => void;
  maxCompetitors: number;
}) {
  const tabs: Array<{ id: ModalTab; label: string }> = [
    { id: 'added', label: 'Added Competitors' },
    { id: 'trust-analysis', label: 'Link strength' },
    { id: 'content-gap', label: 'Content Gap' },
    { id: 'share-of-voice', label: 'Share of page one' },
    { id: 'add', label: '+ Add Competitor' },
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 12, width: '94vw', maxWidth: 1100, maxHeight: '88vh', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5 }}>Competitors</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0B1C24', marginTop: 2 }}>Full Report</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#999', padding: '0 6px' }}>&times;</button>
        </div>

        <div style={{ display: 'flex', padding: '0 16px', borderBottom: '1px solid #eee', overflowX: 'auto' }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '10px 16px', fontSize: 12, fontWeight: 600,
                background: 'transparent',
                color: activeTab === t.id ? '#0B1C24' : '#94A3B8',
                border: 'none',
                borderBottom: activeTab === t.id ? '2px solid #0B1C24' : '2px solid transparent',
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {activeTab === 'added' && <AddedCompetitorsTab competitors={competitors} />}
          {activeTab === 'trust-analysis' && <TrustAnalysisTab competitors={competitors} ourTrust={ourTrust} ourDomain={ourDomain} />}
          {activeTab === 'content-gap' && <ContentGapTab contentGap={contentGap} />}
          {activeTab === 'share-of-voice' && <ShareOfVoiceTab share={share} ourDomain={ourDomain} />}
          {activeTab === 'add' && (
            <AddCompetitorTab
              competitorDomain={competitorDomain}
              setCompetitorDomain={setCompetitorDomain}
              submitting={submitting}
              addError={addError}
              onAddCompetitor={onAddCompetitor}
              maxCompetitors={maxCompetitors}
              currentCount={competitors.length}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function AddedCompetitorsTab({ competitors }: { competitors: any[] }) {
  return (
    <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
          <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Competitor</th>
          <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>{LINK_STRENGTH_LABEL}</th>
          <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Your Keywords They Rank For</th>
          <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Added</th>
        </tr>
      </thead>
      <tbody>
        {competitors.length === 0 ? (
          <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: '#94A3B8' }}>No competitors tracked yet.</td></tr>
        ) : competitors.map((c, i) => (
          <tr key={c.id ?? i} style={{ borderBottom: '1px solid #f1f5f9' }}>
            <td style={{ padding: '8px 6px', fontWeight: 500 }}>
              {c.url ? <a href={c.url} target="_blank" rel="noreferrer" style={{ color: '#2D9CDB', textDecoration: 'none' }}>{c.domain}</a> : c.domain}
            </td>
            <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600 }}>{linkStrengthOf(c) ?? '—'}</td>
            <td style={{ textAlign: 'right', padding: '8px 6px' }}>{c.keywords ?? '—'}</td>
            <td style={{ textAlign: 'right', padding: '8px 6px', color: '#5A7A8A' }}>{c.added_at ? new Date(c.added_at).toLocaleDateString() : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TrustAnalysisTab({ competitors, ourTrust, ourDomain }: { competitors: any[]; ourTrust: number | null; ourDomain: string }) {
  // No authority score of ours exists for your own site yet (our link strength
  // comes with the link checks). Until it does, the tab lists the competitors'
  // figures and makes no you-versus-them claim: no "Your DT 0", no "stronger
  // than you", no gap measured from a zero that was never measured.
  if (ourTrust == null) return <TrustListOnly competitors={competitors} ourDomain={ourDomain} />;
  const ours = Number(ourTrust);
  const scored = competitors.filter((c) => linkStrengthOf(c) != null);
  const above = scored.filter((c) => (linkStrengthOf(c) as number) > ours);
  const below = scored.filter((c) => (linkStrengthOf(c) as number) < ours);
  const avgComp = scored.length > 0
    ? Math.round(scored.reduce((s, c) => s + (linkStrengthOf(c) as number), 0) / scored.length)
    : 0;
  const topComp = [...scored].sort((a, b) => (linkStrengthOf(b) as number) - (linkStrengthOf(a) as number))[0];
  const topCompDT = topComp ? linkStrengthOf(topComp) as number : 0;

  const benchmarkData = [
    { name: 'You', value: ours, color: brandColor('#EF6C33') },
    { name: 'Avg Competitor', value: avgComp, color: '#2D9CDB' },
    { name: 'Top Competitor', value: topCompDT, color: '#D85A30' },
  ];

  const gapToTop = topCompDT - ours;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
        <div style={{ background: '#F8FAFC', borderLeft: brandColor('3px solid #EF6C33'), borderRadius: 6, padding: '10px 12px' }}>
          <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Your link strength</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0B1C24', marginTop: 4 }}>{ours}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{ourDomain}</div>
        </div>
        <div style={{ background: '#F8FAFC', borderLeft: '3px solid #D85A30', borderRadius: 6, padding: '10px 12px' }}>
          <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Stronger than you</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#D85A30', marginTop: 4 }}>{above.length}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>need to close the gap</div>
        </div>
        <div style={{ background: '#F8FAFC', borderLeft: '3px solid #1D9E75', borderRadius: 6, padding: '10px 12px' }}>
          <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Weaker than you</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#1D9E75', marginTop: 4 }}>{below.length}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>you outrank them</div>
        </div>
      </div>

      {/* Benchmark chart */}
      <div style={{ background: '#F8FAFC', borderRadius: 8, padding: '14px 16px', marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginBottom: 10, display: 'inline-flex', alignItems: 'center' }}>
          Benchmark: your link strength vs the market
        </div>
        <div style={{ height: 180 }}>
          <ResponsiveContainer>
            <BarChart data={benchmarkData} layout="vertical" margin={{ top: 5, right: 30, left: 90, bottom: 5 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#5A7A8A' }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#0B1C24' }} width={120} />
              <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 10, fill: '#0B1C24', fontWeight: 600 }}>
                {benchmarkData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 8, lineHeight: 1.6 }}>
          <strong>{LINK_STRENGTH_LABEL}</strong> is our 0-100 figure for how strongly other websites link to a site, from the link checks.
          {gapToTop > 15 && <span style={{ color: '#D85A30', fontWeight: 600 }}> Your top competitor leads by {gapToTop} points — focus on acquiring high-authority backlinks.</span>}
          {gapToTop > 0 && gapToTop <= 15 && <span style={{ color: brandColor('#EF6C33') }}> You're within striking distance of the top competitor ({gapToTop} points back).</span>}
          {gapToTop <= 0 && scored.length > 0 && <span style={{ color: '#1D9E75', fontWeight: 600 }}> You lead the tracked competitive set on link strength.</span>}
        </div>
      </div>

      <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginBottom: 8 }}>Gap vs your link strength</div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
            <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Competitor</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Theirs</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Gap</th>
            <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Position</th>
          </tr>
        </thead>
        <tbody>
          {scored.map((c, i) => {
            const theirs = linkStrengthOf(c) as number;
            const gap = theirs - ours;
            const color = gap > 0 ? '#D85A30' : gap < 0 ? '#1D9E75' : '#5A7A8A';
            return (
              <tr key={c.id ?? i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '8px 6px', fontWeight: 500 }}>{c.domain}</td>
                <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600 }}>{theirs}</td>
                <td style={{ textAlign: 'right', padding: '8px 6px', color, fontWeight: 600 }}>{gap > 0 ? `+${gap}` : gap}</td>
                <td style={{ padding: '8px 6px', fontSize: 11, color }}>
                  {gap > 0 ? 'Above you — close the gap' : gap < 0 ? 'Below you — maintain lead' : 'Tied'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ContentGapTab({ contentGap }: { contentGap: SeoCompetitorContentGapRow[] }) {
  const [search, setSearch] = React.useState('');
  const [minVolume, setMinVolume] = React.useState<number | ''>('');
  const [sortKey, setSortKey] = React.useState<'bestComp' | 'volume' | 'competitors'>('bestComp');

  const rows = React.useMemo(() => contentGap.map((g) => {
    const sorted = [...g.competitorPositions].sort((a, b) => a.position - b.position);
    const bestComp = sorted[0];
    return { ...g, sorted, bestCompDomain: bestComp?.domain ?? '—', bestCompPos: bestComp?.position ?? null };
  }), [contentGap]);

  const filtered = rows.filter((r) => {
    if (search && !r.keyword.toLowerCase().includes(search.toLowerCase())) return false;
    if (minVolume !== '' && (r.searchVolume == null || r.searchVolume < Number(minVolume))) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === 'volume') return (b.searchVolume ?? 0) - (a.searchVolume ?? 0);
    if (sortKey === 'competitors') return (b.competitorPositions.length) - (a.competitorPositions.length);
    return (a.bestCompPos ?? 99) - (b.bestCompPos ?? 99);
  });

  if (contentGap.length === 0) {
    return (
      <div>
        <div style={{ fontSize: 12, color: '#5A7A8A', lineHeight: 1.6, marginBottom: 16 }}>
          Content gap analysis surfaces keywords your competitors rank top-10 for but you don't — your highest-ROI content targets.
        </div>
        <div style={{ padding: 20, background: '#F8FAFC', borderRadius: 8, textAlign: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#0B1C24', marginBottom: 6 }}>Data accumulating</div>
          <p style={{ fontSize: 12, color: '#5A7A8A', maxWidth: 520, margin: '0 auto', lineHeight: 1.6 }}>
            Gaps show when at least one competitor ranks in the top 10 for a keyword and you don't. If your competitors are newly added, allow about 24 hours for the first full check.
          </p>
        </div>
        <ConsultingUpsell
          headline="{agency} can identify your top content gap opportunities now using manual research"
          subtext="Our strategists combine live search results, competitor research, and human insight to surface 20+ high-opportunity keywords immediately."
          serviceType="SEO Strategy"
          triggerPage="seo-competitors-gap"
        />
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 12, color: '#5A7A8A', lineHeight: 1.6, marginBottom: 14 }}>
        {contentGap.length} keyword{contentGap.length === 1 ? '' : 's'} where at least one tracked competitor ranks in the top 10 and you don't. Sorted by best competitor position (most actionable first).
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search keywords…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '6px 10px', fontSize: 12, border: '1px solid #d5e0e8', borderRadius: 4, width: 240 }}
        />
        <input
          type="number"
          placeholder="Min search volume"
          value={minVolume}
          onChange={(e) => setMinVolume(e.target.value === '' ? '' : Number(e.target.value))}
          style={{ padding: '6px 10px', fontSize: 12, border: '1px solid #d5e0e8', borderRadius: 4, width: 160 }}
        />
        <select value={sortKey} onChange={(e) => setSortKey(e.target.value as any)} style={{ padding: '6px 10px', fontSize: 12, border: '1px solid #d5e0e8', borderRadius: 4 }}>
          <option value="bestComp">Sort: Best competitor position</option>
          <option value="volume">Sort: Search volume</option>
          <option value="competitors">Sort: # competitors in top 10</option>
        </select>
        <div style={{ marginLeft: 'auto', fontSize: 11, color: '#5A7A8A', alignSelf: 'center' }}>
          {sorted.length} of {contentGap.length} gaps
        </div>
      </div>

      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
            <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Keyword</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Volume</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Your Pos</th>
            <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Best Competitor</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Their Pos</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}># Comp Top 10</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.keywordId} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '8px 6px', fontWeight: 500, color: '#0B1C24' }}>{r.keyword}</td>
              <td style={{ textAlign: 'right', padding: '8px 6px' }}>{r.searchVolume != null ? r.searchVolume.toLocaleString() : '—'}</td>
              <td style={{ textAlign: 'right', padding: '8px 6px', color: r.ourPosition == null ? '#D85A30' : '#5A7A8A', fontWeight: r.ourPosition == null ? 600 : 400 }}>
                {r.ourPosition == null ? 'Not ranking' : `#${r.ourPosition}`}
              </td>
              <td style={{ padding: '8px 6px', fontSize: 11, color: '#5A7A8A' }}>{r.bestCompDomain}</td>
              <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600, color: '#1D9E75' }}>#{r.bestCompPos}</td>
              <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600 }}>{r.competitorPositions.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShareOfVoiceTab({ share, ourDomain }: { share: ShareOfTop10; ourDomain: string }) {
  // Not counted yet: a dash and why, never 0% and "to close".
  const measured = !!share && share.you != null;
  const rows = measured
    ? [{ name: ourDomain, share: share!.you as number | null, top10: share!.yourTop10 as number | null, isYou: true },
       ...share!.competitors.map((c) => ({ name: c.domain, share: c.share, top10: c.top10, isYou: false }))]
        .sort((a, b) => (b.share ?? -1) - (a.share ?? -1))
    : [];
  const top = rows.find((r) => !r.isYou && r.share != null) || null;

  return (
    <div>
      <div style={{ fontSize: 12, color: '#5A7A8A', lineHeight: 1.6, marginBottom: 16 }}>
        Share of page one: of every page-one place you and your competitors hold on your keywords, the share each holds. From our rank checks.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
        <div style={{ background: '#F8FAFC', borderLeft: brandColor('3px solid #EF6C33'), borderRadius: 6, padding: '10px 12px' }}>
          <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Your Share</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: brandColor('#EF6C33'), marginTop: 4 }}>{measured ? `${share!.you}%` : '—'}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{measured ? `${share!.yourTop10} of ${share!.places} page-one places` : 'not counted yet'}</div>
        </div>
        <div style={{ background: '#F8FAFC', borderLeft: '3px solid #D85A30', borderRadius: 6, padding: '10px 12px' }}>
          <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Top Competitor Share</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#D85A30', marginTop: 4 }}>{top ? `${top.share}%` : '—'}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{top?.name || '—'}</div>
        </div>
        <div style={{ background: '#F8FAFC', borderLeft: '3px solid #2D9CDB', borderRadius: 6, padding: '10px 12px' }}>
          <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Market Gap</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#2D9CDB', marginTop: 4 }}>{measured && top ? `${Math.abs((top.share as number) - (share!.you as number)).toFixed(1)}%` : '—'}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{!measured ? 'needs our rank checks' : !top ? 'no competitor counted' : (share!.you as number) >= (top.share as number) ? 'you lead' : 'to close'}</div>
        </div>
      </div>

      <ShareOfVoice share={share} ourDomain={ourDomain} />

      {measured && (
        <>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginTop: 20, marginBottom: 8 }}>Full share breakdown</div>
          <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
                <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Rank</th>
                <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Domain</th>
                <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>On page one</th>
                <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>Share %</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f1f5f9', background: e.isYou ? brandColor('rgba(239,108,51,0.05)') : 'transparent' }}>
                  <td style={{ padding: '8px 6px', color: '#94A3B8', fontWeight: 600 }}>#{i + 1}</td>
                  <td style={{ padding: '8px 6px', fontWeight: e.isYou ? 700 : 500, color: e.isYou ? brandColor('#EF6C33') : '#0B1C24' }}>
                    {e.name}{e.isYou ? ' (you)' : ''}
                  </td>
                  <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600 }}>{e.top10 ?? '—'}</td>
                  <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600, color: e.isYou ? brandColor('#EF6C33') : '#0B1C24' }}>{e.share != null ? `${e.share.toFixed(1)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

function AddCompetitorTab({
  competitorDomain, setCompetitorDomain, submitting, addError, onAddCompetitor, maxCompetitors, currentCount,
}: {
  competitorDomain: string;
  setCompetitorDomain: (s: string) => void;
  submitting: boolean;
  addError: string | null;
  onAddCompetitor: () => void;
  maxCompetitors: number;
  currentCount: number;
}) {
  const agencyName = useAgencyName(); // the agency serving this business, from data (lib/agencyName.ts)
  const atLimit = currentCount >= maxCompetitors;
  return (
    <div style={{ maxWidth: 500 }}>
      <div style={{ fontSize: 13, color: '#0B1C24', marginBottom: 14 }}>
        Track a new competitor's SEO performance alongside yours. {maxCompetitors - currentCount} slots remaining on your tier.
      </div>
      <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 500, color: '#0B1C24' }}>Competitor domain</label>
      <input
        type="text"
        value={competitorDomain}
        onChange={(e) => setCompetitorDomain(e.target.value)}
        placeholder="e.g. competitor.com"
        disabled={submitting || atLimit}
        onKeyDown={(e) => { if (e.key === 'Enter' && !submitting) onAddCompetitor(); }}
        style={{ width: '100%', padding: '8px 12px', borderRadius: 6, fontSize: 13, border: '1px solid #d5e0e8', marginBottom: 12, boxSizing: 'border-box' }}
      />
      {addError && (
        <div style={{ fontSize: 12, color: '#D85A30', marginBottom: 12, padding: '6px 10px', background: 'rgba(216,90,48,0.08)', borderRadius: 4 }}>
          {addError}
        </div>
      )}
      {atLimit && (
        <div style={{ fontSize: 12, color: WARNING_COLORS.text, marginBottom: 12, padding: '6px 10px', background: WARNING_COLORS.tint, borderRadius: 4 }}>
          {fillAgency("You've reached your tier's competitor limit. Upgrade to Authority for up to 10 competitors, or contact {agency} for custom tracking.", agencyName)}
        </div>
      )}
      <button
        onClick={onAddCompetitor}
        disabled={!competitorDomain.trim() || submitting || atLimit}
        style={{ padding: '8px 20px', fontSize: 13, fontWeight: 600, background: atLimit ? '#CBD5E1' : '#0B1C24', color: '#fff', border: 'none', borderRadius: 6, cursor: atLimit || submitting ? 'not-allowed' : 'pointer' }}
      >
        {submitting ? 'Adding…' : 'Add Competitor'}
      </button>
    </div>
  );
}

// The Link strength tab while no score of ours exists for your own site: the
// competitors' figures, highest first, and one plain line saying why there is
// no you-versus-them comparison yet.
function TrustListOnly({ competitors, ourDomain }: { competitors: any[]; ourDomain: string }) {
  const rows = [...competitors].sort((a, b) => (linkStrengthOf(b) ?? -1) - (linkStrengthOf(a) ?? -1));
  return (
    <div>
      <div style={{ fontSize: 12, color: '#5A7A8A', background: '#F8FAFC', borderRadius: 8, padding: '12px 14px', marginBottom: 14, lineHeight: 1.6 }}>
        There is no authority score for {ourDomain} yet, so this tab does not compare you with your competitors.
        {LINK_STRENGTH_LABEL} comes with the link checks, for your website and theirs; until then each shows a dash.
        The Competitors page counts the sites linking to you on the latest link check.
      </div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#F8FAFC' }}>
            <th style={{ textAlign: 'left', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600, textTransform: 'uppercase' }}>Competitor</th>
            <th style={{ textAlign: 'right', padding: '8px 6px', fontSize: 10, color: '#5A7A8A', fontWeight: 600 }}>{LINK_STRENGTH_LABEL}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c, i) => (
            <tr key={c.id ?? i} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '8px 6px', fontWeight: 500 }}>{c.domain}</td>
              <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600 }}>{linkStrengthOf(c) ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
