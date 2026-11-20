/**
 * AI Search Results, on OUR tables (SEO without the old tracker, run 2,
 * 16 Oct 2026; scope SCOPE_SEO_TOOLS_WITHOUT_SERANKING sections 3 and 5.5).
 *
 * Reads arion-api GET /arion/seo/ai-search/ours (routes/arion/seoAi.js),
 * which answers from the AI answer runner's stored answers
 * (arion.seo_ai_answer): each prompt asked on each engine once a week, the
 * answer text, whether the business was named and where, the pages cited,
 * the date. Google AI Overviews and AI Mode on Growth; ChatGPT, Gemini and
 * Claude added on Authority. Perplexity is never an engine. The visibility
 * score is OUR formula, labelled ours, with its words under "How we score it".
 * Nothing checked yet says "No check yet", never a made-up zero.
 *
 * Layout:
 *   1. Header InfoCard with metadata bar + "See Full Report" button
 *   2. Hero row: totals + per-engine mention counts
 *   3. Engine Breakdown widget
 *   4. Mentions, current against prior
 *   5. Our visibility score by engine
 *   6. Top Source Pages (bar + table)
 *   7. Competitor Mentions (bar + table)
 *   8. How we score it, the glossary panel and ConsultingUpsell
 *   9. Full-report modal with 5 tabs: Rankings / Engines / Sources / Competitors / Prompts
 */
import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  Legend,
  Cell,
} from 'recharts';
import { useArionContext } from '../../useArionContext';
import { useFeatureGate } from '../../../hooks/useFeatureGate';
import { useArionData } from '../../useArionData';
import {
  AddonUpsell,
  EmptyPanel,
  Loading,
  ConsultingUpsell,
  ErrorBanner,
  InfoCard,
} from '../../components/Ui';
import { GlossaryIcon, GlossaryPanel } from '../../components/Glossary';
import type {
  SeoAiSearchResponse,
  SeoAiSearchOursResponse,
  SeoAiOursPromptAnswer,
  SeoAiEngine,
  SeoAiPromptRanking,
  SeoAiSourcePage,
  SeoAiCompetitorMention,
} from '../../../lib/arionApi';
import { SEO_ADDON_REQUIRED } from '../../../lib/arionApi';
import { NO_CHECK_YET, HOW_WE_SCORE_TITLE, HOW_WE_SCORE_SUB, SEARCH_NO_CHECK_INTRO, SEARCH_NO_ANSWER, visibilityText, visibilityBars, checkedEngines } from './seoAiWords';
import { brandColor, WARNING_COLORS } from "../../../config/brand";
import { formatDeadlineDay } from "../../../lib/businessDates";

// ────────────────────────────────────────────────────────────────
// Constants & helpers
// ────────────────────────────────────────────────────────────────

const ENGINE_COLORS: Record<string, string> = {
  chatgpt: '#10A37F',
  gemini: '#1A73E8',
  ai_mode: '#F4B400',
  ai_overview: '#4285F4',
};

const ENGINE_LABELS: Record<string, string> = {
  chatgpt: 'ChatGPT',
  gemini: 'Gemini',
  ai_mode: 'AI Mode',
  ai_overview: 'AI Overview',
  claude: 'Claude',
};

// Self-serve engines, in tier order (the Growth pair first, then Authority's three).
const SELF_SERVE_ENGINE_KEYS = ['ai_overview', 'ai_mode', 'chatgpt', 'gemini', 'claude'] as const;

function engineColor(baseName: string | undefined): string {
  return (baseName && ENGINE_COLORS[baseName]) || '#5A7A8A';
}

function engineLabel(baseName: string | undefined, fallback?: string): string {
  return (baseName && ENGINE_LABELS[baseName]) || fallback || 'Unknown';
}

function truncate(s: string, n: number): string {
  if (!s) return '';
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function prettyUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.host + u.pathname.replace(/\/$/, '');
  } catch {
    return url;
  }
}

function formatDelta(n: number | null | undefined, goodWhenPositive = true): { text: string; color: string; arrow: string } {
  if (n == null || n === 0) return { text: '—', color: '#5A7A8A', arrow: '' };
  const good = (n > 0) === goodWhenPositive;
  return {
    text: `${n > 0 ? '+' : ''}${Math.round(Number(n) * 10) / 10}`,
    color: good ? '#1D9E75' : '#D85A30',
    arrow: n > 0 ? '▲' : '▼',
  };
}

// ────────────────────────────────────────────────────────────────
// Main component
// ────────────────────────────────────────────────────────────────

type DetailTab = 'rankings' | 'engines' | 'sources' | 'competitors' | 'prompts';

export function SeoAiSearch() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const [activeTab, setActiveTab] = React.useState<DetailTab | null>(null);
  // The add-on rung this page needs is the catalog's (arion_seo_ai_search:
  // add-on seo at its addon_min_tier); the per-engine rungs are arion-api's
  // (engine.unlocked / engine.tierRequired). Nothing here states a rung.
  const featureGate = useFeatureGate();

  const { data, loading, errorCode } = useArionData<SeoAiSearchOursResponse | null>(
    () => (activeSiteId ? arionApi.getSeoAiSearchOurs(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );

  if (loading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No ARION site selected." />;

  const hasSeoAddon = selectedSite?.seoAddonTier != null && errorCode !== SEO_ADDON_REQUIRED;
  if (!hasSeoAddon) {
    return (
      <AddonUpsell
        title="SEO Tools: Add-on not active"
        description="AI Search Results are included with the SEO add-on at Growth (Google AI Overviews and AI Mode) and Authority (adds ChatGPT, Gemini and Claude)."
        price="$99.99"
        planName="Growth"
      />
    );
  }

  // Lock preview when arion-api says the site's rung is below this page, or
  // the catalog answer refuses the page for this business.
  if (data?.tierGated === true || featureGate.locked('arion_seo_ai_search')) {
    return <TierGatedPreview needs={featureGate.needs('arion_seo_ai_search')} />;
  }

  if (!data || data.connected === false) {
    return (
      <div>
        <InfoCard title="AI Search Results">
          <p style={{ margin: 0, fontSize: 12 }}>
            Tracking your brand presence across AI search engines.
          </p>
        </InfoCard>
        <div style={{ marginTop: 16 }}>
          <ErrorBanner message={data?.message || 'The AI search results could not be read just now.'} />
        </div>
      </div>
    );
  }

  if (data.checked === false) {
    return <NoCheckYet data={data} site={selectedSite.primaryDomain || selectedSite.wpUrl || 'Site'} />;
  }

  const engines = data.engines ?? [];
  const agg = data.aggregate;
  // The five engines our checks ask (Perplexity is never one).
  const heroEngineKeys: string[] = [...SELF_SERVE_ENGINE_KEYS];
  const totalEngines = heroEngineKeys.length;
  const trackedCount = engines.filter((e) => e.unlocked).length;
  // Engines an upgrade would add, as arion-api names them.
  const upgradeEngines = engines.filter((e) => !e.unlocked);
  const upgradeRung = upgradeEngines.length ? String(upgradeEngines[0].tierRequired || '') : '';

  const totalMentions = agg?.totalMentions ?? 0;
  const priorTotalMentions = engines.reduce((sum, e) => sum + (e.prior?.mentions ?? 0), 0);
  const mentionsDelta = totalMentions - priorTotalMentions;

  // Our visibility score: the average of the engines checked (null = nothing checked).
  const visibilityScore = agg?.visibilityScore ?? null;
  const priorScores = engines.map((e) => e.prior?.visibilityScore).filter((v): v is number => v != null);
  const priorVisibility = priorScores.length ? priorScores.reduce((a, b) => a + b, 0) / priorScores.length : null;
  const visibilityDelta = visibilityScore != null && priorVisibility != null ? Math.round((visibilityScore - priorVisibility) * 10) / 10 : 0;

  const uniquePromptsMentioned = agg?.uniquePromptsMentioned ?? 0;
  const totalPromptsTracked = agg?.totalPromptsTracked ?? 0;

  const rangeDays = data.range?.days ?? 30;
  // The charts show only what was checked: no bar of 0 for an engine never asked.
  const scoreBars = visibilityBars(engines);
  const mentionEngines = checkedEngines(engines);

  // Pre-compute per-engine view-model keyed by baseName
  const engineByBase = new Map<string, SeoAiEngine>();
  engines.forEach((e) => engineByBase.set(e.baseName, e));

  return (
    <div>
      <InfoCard title={`AI Search Results: ${selectedSite.primaryDomain || selectedSite.wpUrl || 'Site'}`}>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
          <MetaItem label="Tracked engines" value={`${trackedCount} of ${totalEngines}`} />
          <MetaItem label="Mentions this period" value={String(totalMentions)} />
          <MetaItem label="Our visibility score" value={visibilityText(visibilityScore)} />
          <MetaItem label="Date range" value={`Last ${rangeDays}d`} />
          <div style={{ marginLeft: 'auto' }}>
            <button
              onClick={() => setActiveTab('rankings')}
              style={{ padding: '7px 16px', fontSize: 12, fontWeight: 600, background: '#0B1C24', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
            >
              See Full Report →
            </button>
          </div>
        </div>
      </InfoCard>

      {/* Hero row 1 — aggregate stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 14 }}>
        <HeroStatCard
          label="Total Mentions"
          value={totalMentions}
          sub="mentions this period"
          delta={mentionsDelta}
          deltaLabel="vs prior period"
          color="#10A37F"
          termKey="ai_mentions"
          onSeeDetails={() => setActiveTab('rankings')}
        />
        <HeroStatCard
          label="Our Visibility Score"
          value={visibilityText(visibilityScore)}
          sub="our formula, see How we score it"
          delta={visibilityDelta}
          deltaLabel="vs prior"
          color="#2D9CDB"
          termKey="ai_visibility"
          onSeeDetails={() => setActiveTab('engines')}
        />
        <HeroStatCard
          label="Engines Tracked"
          value={`${trackedCount} / ${totalEngines}`}
          sub={upgradeEngines.length
            ? `Upgrade${upgradeRung ? ` to ${upgradeRung.charAt(0).toUpperCase()}${upgradeRung.slice(1)}` : ''} for ${upgradeEngines.map((e) => engineLabel(e.baseName, e.label)).join(' + ')}`
            : 'All AI engines active'}
          color="#1A73E8"
          onSeeDetails={() => setActiveTab('engines')}
        />
        <HeroStatCard
          label="Prompts Mentioned"
          value={`${uniquePromptsMentioned} / ${totalPromptsTracked}`}
          sub="unique prompts with a mention"
          color="#4285F4"
          onSeeDetails={() => setActiveTab('prompts')}
        />
      </div>

      {/* Hero row 2 — per-engine mentions */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${totalEngines}, 1fr)`, gap: 12, marginTop: 12 }}>
        {heroEngineKeys.map((key) => {
          const eng = engineByBase.get(key);
          const locked = !eng || !eng.unlocked;
          return (
            <EngineMiniHeroCard
              key={key}
              baseName={key}
              label={ENGINE_LABELS[key]}
              mentions={eng?.current?.mentions ?? 0}
              delta={eng?.delta?.mentions ?? 0}
              avgPosition={eng?.current?.avgPosition ?? null}
              locked={locked}
              tierRequired={eng?.tierRequired}
              onSeeDetails={() => setActiveTab('engines')}
            />
          );
        })}
      </div>

      {/* Engine Breakdown widget */}
      <div style={{ marginTop: 22 }}>
        <WidgetContainer
          title="Engine Breakdown"
          subtitle="Per-engine mention counts, visibility, and prompt coverage"
          action={
            <button
              onClick={() => setActiveTab('engines')}
              style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}
            >
              Full engine detail →
            </button>
          }
        >
          {engines.length === 0 ? (
            <AwaitingData message={`${NO_CHECK_YET}. Each prompt is asked on each engine once a week.`} />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
              {engines.map((e) => (
                <EngineBreakdownCard key={e.engineId} engine={e} onOpen={() => setActiveTab('engines')} />
              ))}
            </div>
          )}
        </WidgetContainer>
      </div>

      {/* Mentions Over Time */}
      <div style={{ marginTop: 22 }}>
        <WidgetContainer
          title="Mentions: Current vs Prior"
          subtitle="Grouped comparison by AI engine"
          action={null}
        >
          {mentionEngines.length === 0 ? (
            <AwaitingData message={`${NO_CHECK_YET}.`} />
          ) : (
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={mentionEngines.map((e) => ({
                    name: e.label || engineLabel(e.baseName),
                    baseName: e.baseName,
                    current: e.current?.mentions ?? 0,
                    prior: e.prior?.mentions ?? 0,
                  }))}
                  margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,156,219,0.12)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A7A8A' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5A7A8A' }} allowDecimals={false} />
                  <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="prior" fill="#CBD5E1" name="Prior period" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="current" name="Current period" radius={[4, 4, 0, 0]}>
                    {mentionEngines.map((e) => (
                      <Cell key={e.engineId} fill={engineColor(e.baseName)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </WidgetContainer>
      </div>

      {/* Visibility Score comparison + Top Sources — 2-col grid */}
      <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 12 }}>
        <WidgetContainer title="Our Visibility Score by Engine" subtitle="Our formula, 0 to 100 (see How we score it)" action={null}>
          {scoreBars.length === 0 ? (
            <AwaitingData message={`${NO_CHECK_YET}.`} />
          ) : (
            <div style={{ height: Math.max(220, scoreBars.length * 42) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={scoreBars.map((b) => ({ ...b, name: b.name || engineLabel(b.baseName) }))}
                  margin={{ top: 6, right: 20, left: 8, bottom: 6 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,156,219,0.12)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#5A7A8A' }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fill: '#0B1C24' }} />
                  <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} formatter={(v: any) => `${v} of 100`} />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {scoreBars.map((e) => (
                      <Cell key={e.engineId} fill={engineColor(e.baseName)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </WidgetContainer>

        <WidgetContainer
          title="Top Source Pages"
          subtitle="Your URLs most frequently cited by AI engines"
          action={
            <button
              onClick={() => setActiveTab('sources')}
              style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}
            >
              See all →
            </button>
          }
        >
          <TopSourcePagesWidget pages={agg?.topSourcePages ?? []} onOpen={() => setActiveTab('sources')} />
        </WidgetContainer>
      </div>

      {/* Competitor Mentions */}
      <div style={{ marginTop: 22 }}>
        <WidgetContainer
          title="Competitor Mentions"
          subtitle="Who gets cited in AI responses across your tracked prompts"
          action={
            <button
              onClick={() => setActiveTab('competitors')}
              style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}
            >
              See all →
            </button>
          }
        >
          <CompetitorMentionsWidget mentions={agg?.competitorMentions ?? []} />
        </WidgetContainer>
      </div>

      <div style={{ marginTop: 22 }}>
        <HowWeScore formula={data.formula} />
      </div>

      <GlossaryPanel termKeys={['ai_mentions', 'ai_sources', 'ai_visibility']} title="What do these AI terms mean?" />

      <ConsultingUpsell
        headline="AI search is the new SEO front. {agency} helps you get cited."
        subtext="Content-for-AI strategy, prompt coverage analysis, and brand-entity optimization."
        serviceType="SEO Strategy"
        triggerPage="seo-ai-search"
      />

      {activeTab && (
        <AiSearchDetailsModal
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onClose={() => setActiveTab(null)}
          data={data}
        />
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Shared small components
// ────────────────────────────────────────────────────────────────

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginTop: 2 }}>{value}</div>
    </div>
  );
}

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

function AwaitingData({ message }: { message: string }) {
  return (
    <div style={{ padding: 24, background: '#F8FAFC', borderRadius: 8, textAlign: 'center', color: '#5A7A8A', fontSize: 12, lineHeight: 1.6 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#0B1C24', marginBottom: 6 }}>{NO_CHECK_YET}</div>
      <p style={{ margin: '0 auto', maxWidth: 520 }}>{message}</p>
    </div>
  );
}

/** Our formula, in words, from the route (lib/seoAi/visibility.js on arion-api). */
function HowWeScore({ formula }: { formula?: SeoAiSearchOursResponse['formula'] }) {
  return (
    <WidgetContainer title={HOW_WE_SCORE_TITLE} subtitle={HOW_WE_SCORE_SUB} action={null}>
      {formula?.words?.length ? (
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.7, color: 'var(--text-muted)' }}>
          {formula.words.map((w) => <li key={w}>{w}</li>)}
        </ul>
      ) : (
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>{HOW_WE_SCORE_SUB}</p>
      )}
    </WidgetContainer>
  );
}

/** Nothing checked yet: said plainly, with why and what will be checked. */
function NoCheckYet({ data, site }: { data: SeoAiSearchOursResponse; site: string }) {
  const included = (data.engines || []).filter((e) => e.unlocked).map((e) => e.label);
  return (
    <div>
      <InfoCard title={`AI Search Results: ${site}`}>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
          <MetaItem label="Status" value={NO_CHECK_YET} />
          <MetaItem label="Prompts" value={String(data.aggregate?.totalPromptsTracked ?? 0)} />
          <MetaItem label="Engines in your plan" value={included.join(', ') || '—'} />
        </div>
      </InfoCard>
      <div style={{ marginTop: 16 }}>
        <WidgetContainer title={NO_CHECK_YET} action={null}>
          {data.feed?.message && <p style={{ marginTop: 0, fontSize: 13, fontWeight: 600 }}>{data.feed.message}</p>}
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>{SEARCH_NO_CHECK_INTRO}</p>
        </WidgetContainer>
      </div>
      <div style={{ marginTop: 16 }}>
        <HowWeScore formula={data.formula} />
      </div>
    </div>
  );
}

function CardSeeDetailsButton({ color, onClick, label }: { color: string; onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        marginTop: 10,
        padding: '6px 12px',
        fontSize: 11,
        fontWeight: 600,
        background: 'transparent',
        color,
        border: `1px solid ${color}`,
        borderRadius: 4,
        cursor: 'pointer',
        alignSelf: 'flex-start',
      }}
    >
      {label || 'See Details →'}
    </button>
  );
}

function SummaryStat({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ padding: '10px 12px', background: '#F8FAFC', borderRadius: 6 }}>
      <div style={{ fontSize: 10, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: color || '#0B1C24', marginTop: 2 }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Hero cards
// ────────────────────────────────────────────────────────────────

function HeroStatCard({
  label,
  value,
  sub,
  delta,
  deltaLabel,
  color,
  termKey,
  onSeeDetails,
}: {
  label: string;
  value: string | number;
  sub?: string;
  delta?: number | null;
  deltaLabel?: string;
  color: string;
  termKey?: string;
  onSeeDetails: () => void;
}) {
  const d = delta != null ? formatDelta(delta, true) : null;
  return (
    <div
      style={{
        background: '#F8FAFC',
        borderLeft: `3px solid ${color}`,
        borderRadius: 8,
        padding: '14px 16px',
        minHeight: 140,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ fontSize: 10, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center' }}>
        {label}
        {termKey && <GlossaryIcon termKey={termKey} size={11} />}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#0B1C24', marginTop: 4, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 4 }}>{sub}</div>}
      {d && (
        <div style={{ fontSize: 11, color: d.color, fontWeight: 600, marginTop: 6 }}>
          {d.arrow} {d.text.replace(/^[-+]/, '')} {deltaLabel || ''}
        </div>
      )}
      <div style={{ marginTop: 'auto' }}>
        <CardSeeDetailsButton color={color} onClick={onSeeDetails} />
      </div>
    </div>
  );
}

function EngineMiniHeroCard({
  baseName,
  label,
  mentions,
  delta,
  avgPosition,
  locked,
  tierRequired,
  onSeeDetails,
}: {
  baseName: string;
  label: string;
  mentions: number;
  delta: number;
  avgPosition: number | null;
  locked: boolean;
  tierRequired?: string;
  onSeeDetails: () => void;
}) {
  const color = engineColor(baseName);
  if (locked) {
    // The rung is arion-api's (engine.tierRequired); with none named, the
    // card says the plan does not include it and names no rung of its own.
    const req = (tierRequired || '').toLowerCase();
    const reqLabel = req ? `${req.charAt(0).toUpperCase()}${req.slice(1)}` : '';
    return (
      <div
        style={{
          background: '#F8FAFC',
          border: '1px dashed #CBD5E1',
          borderRadius: 8,
          padding: '14px 16px',
          minHeight: 140,
          display: 'flex',
          flexDirection: 'column',
          opacity: 0.85,
        }}
      >
        <div style={{ fontSize: 10, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 6 }}>Locked</div>
        <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 4 }}>
          {reqLabel ? `Upgrade to ${reqLabel}` : 'Not in your plan'}
        </div>
        <div style={{ marginTop: 'auto', fontSize: 11, color: '#5A7A8A', fontStyle: 'italic' }}>
          Not tracked on current tier
        </div>
      </div>
    );
  }
  const d = formatDelta(delta, true);
  return (
    <div
      style={{
        background: '#F8FAFC',
        borderLeft: `3px solid ${color}`,
        borderRadius: 8,
        padding: '14px 16px',
        minHeight: 140,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ fontSize: 10, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: '#0B1C24', marginTop: 4, lineHeight: 1 }}>{mentions}</div>
      <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 4 }}>mentions this period</div>
      <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 11 }}>
        <span style={{ color: d.color, fontWeight: 600 }}>
          {d.arrow} {d.text.replace(/^[-+]/, '')} vs prior
        </span>
        {avgPosition != null && (
          <span style={{ color: '#5A7A8A' }}>avg pos {Math.round(avgPosition * 10) / 10}</span>
        )}
      </div>
      <div style={{ marginTop: 'auto' }}>
        <CardSeeDetailsButton color={color} onClick={onSeeDetails} />
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Tier-gated preview
// ────────────────────────────────────────────────────────────────

function TierGatedPreview({ needs }: { needs: string }) {
  // The engines this tracker covers. Which rung unlocks each one is
  // arion-api's answer (engine.tierRequired), shown on the live page; the
  // page's own rung is the catalog's `needs`.
  const engines = [
    { key: 'ai_overview', label: 'Google AI Overviews' },
    { key: 'ai_mode', label: 'Google AI Mode' },
    { key: 'chatgpt', label: 'ChatGPT' },
    { key: 'gemini', label: 'Gemini' },
    { key: 'claude', label: 'Claude' },
  ];
  return (
    <div>
      <InfoCard title="AI Search Results">
        <p style={{ margin: 0, fontSize: 12 }}>
          Track how your brand appears in AI search responses from Google AI Overviews, Google AI Mode, ChatGPT, Gemini and Claude.
        </p>
      </InfoCard>
      <div style={{ marginTop: 16, padding: 48, background: '#F8FAFC', borderRadius: 12, textAlign: 'center' }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#0B1C24', marginBottom: 8 }}>
          AI Search Tracking needs {needs}
        </div>
        <p style={{ fontSize: 13, color: '#5A7A8A', maxWidth: 520, margin: '0 auto 20px', lineHeight: 1.6 }}>
          AI search is changing how customers discover businesses. Google's AI Overviews and AI Mode, ChatGPT, and Gemini are increasingly the first stop. This tracker monitors whether your brand gets cited in their responses and which of your pages they reference as sources.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, maxWidth: 760, margin: '0 auto 24px' }}>
          {engines.map((e) => (
            <div key={e.key} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '14px 10px', opacity: 0.7 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#0B1C24' }}>{e.label}</div>
            </div>
          ))}
        </div>
        <button style={{ padding: '10px 24px', background: brandColor('#EF6C33'), color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          Upgrade to {needs}
        </button>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Engine Breakdown
// ────────────────────────────────────────────────────────────────

function EngineBreakdownCard({ engine, onOpen }: { engine: SeoAiEngine; onOpen: () => void }) {
  const color = engineColor(engine.baseName);
  if (!engine.unlocked) {
    return (
      <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: 8, padding: 14, opacity: 0.85 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#0B1C24' }}>{engine.label}</div>
        <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 4 }}>Locked: requires {engine.tierRequired}</div>
      </div>
    );
  }
  const d = formatDelta(engine.delta?.mentions ?? 0);
  return (
    <div style={{ background: '#fff', border: `1px solid #e2e8f0`, borderLeft: `3px solid ${color}`, borderRadius: 8, padding: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0B1C24' }}>{engine.label}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>
            {engine.region || 'United States'} · {engine.lang || 'en'}
          </div>
        </div>
        <span style={{ fontSize: 10, fontWeight: 600, color: '#1D9E75', background: '#ECFDF5', padding: '2px 8px', borderRadius: 4 }}>
          Unlocked
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginTop: 12 }}>
        <SummaryStat label="Mentions" value={engine.current?.mentions ?? 0} sub={`${d.arrow} ${d.text.replace(/^[-+]/, '')} vs prior`} color={color} />
        <SummaryStat label="Our visibility" value={visibilityText(engine.current?.visibilityScore)} />
        <SummaryStat label="Avg Position" value={engine.current?.avgPosition != null ? Math.round(engine.current.avgPosition * 10) / 10 : '—'} />
        <SummaryStat label="Prompts" value={`${engine.current?.promptsCount ?? 0}`} sub={`${engine.current?.linkedCount ?? 0} with citation`} />
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8 }}>
        {engine.lastCheckedFor ? `Last checked ${engine.lastCheckedFor}` : NO_CHECK_YET}
      </div>
      {engine.upstreamErrors && engine.upstreamErrors.length > 0 && (
        <div style={{ marginTop: 10, fontSize: 10, color: '#D85A30', background: 'rgba(216,90,48,0.06)', border: '1px solid rgba(216,90,48,0.2)', padding: '6px 8px', borderRadius: 4 }}>
          {engine.upstreamErrors[0]}
        </div>
      )}
      <CardSeeDetailsButton color={color} onClick={onOpen} label="View Engine Detail →" />
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Top source pages widget
// ────────────────────────────────────────────────────────────────

function TopSourcePagesWidget({ pages, onOpen }: { pages: SeoAiSourcePage[]; onOpen: () => void }) {
  if (!pages || pages.length === 0) {
    return <AwaitingData message="No pages cited yet. Pages show here once AI answers list them as sources." />;
  }
  const top = pages.slice(0, 6);
  return (
    <div>
      <div style={{ height: Math.max(160, top.length * 32) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={top.map((p) => ({ name: truncate(prettyUrl(p.url), 38), count: p.citationCount }))}
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,156,219,0.12)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#5A7A8A' }} />
            <YAxis dataKey="name" type="category" width={180} tick={{ fontSize: 10, fill: '#0B1C24' }} />
            <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
            <Bar dataKey="count" fill="#1D9E75" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table style={{ width: '100%', marginTop: 10, fontSize: 11, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600 }}>URL</th>
            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600, width: 70 }}>Citations</th>
            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600 }}>Engines</th>
          </tr>
        </thead>
        <tbody>
          {top.map((p) => (
            <tr key={p.url} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '6px 4px', color: '#0B1C24' }}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: '#2D9CDB', textDecoration: 'none' }}>
                  {truncate(prettyUrl(p.url), 50)}
                </a>
              </td>
              <td style={{ padding: '6px 4px', fontWeight: 600 }}>{p.citationCount}</td>
              <td style={{ padding: '6px 4px' }}>
                <EngineBadges engines={p.engines} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {pages.length > top.length && (
        <div style={{ marginTop: 8, textAlign: 'right' }}>
          <button
            onClick={onOpen}
            style={{ fontSize: 11, fontWeight: 600, background: 'transparent', color: '#2D9CDB', border: 'none', cursor: 'pointer' }}
          >
            +{pages.length - top.length} more →
          </button>
        </div>
      )}
    </div>
  );
}

function EngineBadges({ engines }: { engines: string[] }) {
  if (!engines || engines.length === 0) return <span style={{ color: '#94A3B8' }}>—</span>;
  return (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {engines.map((e) => {
        const color = engineColor(e);
        return (
          <span
            key={e}
            style={{
              fontSize: 9,
              fontWeight: 600,
              background: `${color}18`,
              color,
              border: `1px solid ${color}40`,
              padding: '2px 6px',
              borderRadius: 3,
              textTransform: 'uppercase',
              letterSpacing: 0.3,
            }}
          >
            {engineLabel(e, e)}
          </span>
        );
      })}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Competitor mentions widget
// ────────────────────────────────────────────────────────────────

function CompetitorMentionsWidget({ mentions }: { mentions: SeoAiCompetitorMention[] }) {
  if (!mentions || mentions.length === 0) {
    return <AwaitingData message="Competitor mentions appear once AI responses name rival brands. If you are not seeing competitors, you may be the dominant brand in your prompts: nice problem to have." />;
  }
  const top = mentions.slice(0, 10);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <div style={{ height: Math.max(200, top.length * 26) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={top.map((m) => ({ name: truncate(m.competitor, 28), count: m.count }))}
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,156,219,0.12)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#5A7A8A' }} />
            <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 10, fill: '#0B1C24' }} />
            <RTooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
            <Bar dataKey="count" fill={brandColor("#EF6C33")} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600 }}>Competitor</th>
            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600, width: 70 }}>Mentions</th>
            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600 }}>Engines</th>
          </tr>
        </thead>
        <tbody>
          {top.map((m) => (
            <tr key={m.competitor} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '6px 4px', color: '#0B1C24', fontWeight: 500 }}>{m.competitor}</td>
              <td style={{ padding: '6px 4px', fontWeight: 600 }}>{m.count}</td>
              <td style={{ padding: '6px 4px' }}>
                <EngineBadges engines={m.engines} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Full-report modal (5 tabs)
// ────────────────────────────────────────────────────────────────

function AiSearchDetailsModal({
  activeTab,
  setActiveTab,
  onClose,
  data,
}: {
  activeTab: DetailTab;
  setActiveTab: (tab: DetailTab) => void;
  onClose: () => void;
  data: SeoAiSearchResponse;
}) {
  const tabs: Array<{ key: DetailTab; label: string }> = [
    { key: 'rankings', label: 'Rankings' },
    { key: 'engines', label: 'Engines' },
    { key: 'sources', label: 'Source Pages' },
    { key: 'competitors', label: 'Competitors' },
    { key: 'prompts', label: 'Prompts' },
  ];

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
      onClick={onClose}
    >
      <div
        style={{ background: '#fff', borderRadius: 12, maxWidth: 1100, width: '94vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5 }}>AI Search</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0B1C24', marginTop: 2 }}>Full Report</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#999', padding: '0 4px' }}>
            &times;
          </button>
        </div>
        <div style={{ padding: '10px 24px 0', borderBottom: '1px solid #eee', display: 'flex', gap: 6 }}>
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              style={{
                padding: '10px 14px',
                fontSize: 12,
                fontWeight: activeTab === t.key ? 700 : 500,
                background: 'transparent',
                color: activeTab === t.key ? '#0B1C24' : '#5A7A8A',
                border: 'none',
                borderBottom: activeTab === t.key ? '2px solid #2D9CDB' : '2px solid transparent',
                cursor: 'pointer',
                marginBottom: -1,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          {activeTab === 'rankings' && <RankingsTab data={data} />}
          {activeTab === 'engines' && <EnginesTab data={data} />}
          {activeTab === 'sources' && <SourcesTab data={data} />}
          {activeTab === 'competitors' && <CompetitorsTab data={data} />}
          {activeTab === 'prompts' && <PromptsTab data={data} />}
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Tab: Rankings
// ────────────────────────────────────────────────────────────────

type PromptRow = {
  engineId: string;
  engineBaseName: string;
  engineLabel: string;
  prompt: SeoAiPromptRanking;
};

function RankingsTab({ data }: { data: SeoAiSearchResponse }) {
  const [engineFilter, setEngineFilter] = React.useState<string>('all');
  const [mentionedOnly, setMentionedOnly] = React.useState<boolean>(false);

  const rows: PromptRow[] = React.useMemo(() => {
    const out: PromptRow[] = [];
    for (const e of data.engines || []) {
      for (const p of e.recentPrompts || []) {
        out.push({ engineId: e.engineId, engineBaseName: e.baseName, engineLabel: e.label, prompt: p });
      }
    }
    return out;
  }, [data]);

  const filtered = rows.filter((r) => {
    if (engineFilter !== 'all' && r.engineBaseName !== engineFilter) return false;
    if (mentionedOnly && !r.prompt.mentioned) return false;
    return true;
  });

  if (rows.length === 0) {
    return <AwaitingData message={`${NO_CHECK_YET}.`} />;
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <label style={{ fontSize: 11, color: '#5A7A8A' }}>
          Engine:&nbsp;
          <select
            value={engineFilter}
            onChange={(e) => setEngineFilter(e.target.value)}
            style={{ fontSize: 11, padding: '4px 8px', border: '1px solid #d5e0e8', borderRadius: 4 }}
          >
            <option value="all">All engines</option>
            {(data.engines || []).map((e) => (
              <option key={e.engineId} value={e.baseName}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 11, color: '#5A7A8A', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={mentionedOnly} onChange={(e) => setMentionedOnly(e.target.checked)} />
          Mentioned only
        </label>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#5A7A8A' }}>
          Showing {filtered.length} of {rows.length}
        </span>
      </div>
      {filtered.length === 0 ? (
        <AwaitingData message="No rows match the current filters." />
      ) : (
        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
              <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 120 }}>Engine</th>
              <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600 }}>Prompt</th>
              <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 90 }}>Mentioned</th>
              <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 70 }}>Position</th>
              <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 90 }}>Citations</th>
              <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 100 }}>Date</th>
              <th style={{ padding: '8px 6px', color: 'var(--text-muted)', fontWeight: 600 }}>Answer</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, i) => (
              <tr key={`${r.engineId}-${r.prompt.promptId}-${i}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '8px 6px' }}>
                  <EngineBadges engines={[r.engineBaseName]} />
                </td>
                <td style={{ padding: '8px 6px', color: '#0B1C24' }} title={r.prompt.prompt}>
                  {truncate(r.prompt.prompt, 80)}
                </td>
                <td style={{ padding: '8px 6px', fontWeight: 600, color: r.prompt.mentioned ? '#1D9E75' : '#D85A30' }}>
                  {r.prompt.mentioned ? '✓' : '✗'}
                </td>
                <td style={{ padding: '8px 6px' }}>
                  {r.prompt.position != null ? r.prompt.position : <span style={{ color: '#94A3B8' }}>—</span>}
                </td>
                <td style={{ padding: '8px 6px' }} title={(r.prompt.citationUrls || []).join('\n')}>
                  {r.prompt.citationUrls?.length ? `${r.prompt.citationUrls.length} link${r.prompt.citationUrls.length === 1 ? '' : 's'}` : <span style={{ color: '#94A3B8' }}>—</span>}
                </td>
                <td style={{ padding: '8px 6px', color: '#5A7A8A' }}>
                  {r.prompt.date || '—'}
                </td>
                <td style={{ padding: '8px 6px', minWidth: 220 }}>
                  <AnswerDetails p={r.prompt as SeoAiOursPromptAnswer} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Tab: Engines
// ────────────────────────────────────────────────────────────────

/** The stored answer, opened on a click: its text (or that none was shown) and the pages it cited. */
function AnswerDetails({ p }: { p: SeoAiOursPromptAnswer }) {
  const cited = p.citations?.length ? p.citations : (p.citationUrls || []).map((url) => ({ url, domain: prettyUrl(url), title: null, source: null }));
  return (
    <details>
      <summary style={{ cursor: 'pointer', fontSize: 11 }}>{p.shown === false ? 'No answer shown' : 'Read the answer'}</summary>
      <div style={{ marginTop: 6, fontSize: 11, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
        {p.shown === false || !p.answerText ? SEARCH_NO_ANSWER : p.answerText}
      </div>
      {cited.length > 0 && (
        <div style={{ marginTop: 6, fontSize: 10 }}>
          <div style={{ fontWeight: 600 }}>Cited pages</div>
          {cited.map((c) => (
            <div key={c.url}>
              <a href={c.url} target="_blank" rel="noopener noreferrer">{c.title || truncate(prettyUrl(c.url), 60)}</a>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}

function EnginesTab({ data }: { data: SeoAiSearchResponse }) {
  const [expanded, setExpanded] = React.useState<string | null>(data.engines?.[0]?.engineId || null);

  if (!data.engines || data.engines.length === 0) {
    return <AwaitingData message={`${NO_CHECK_YET}.`} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.engines.map((e) => {
        const color = engineColor(e.baseName);
        const open = expanded === e.engineId;
        return (
          <div key={e.engineId} style={{ border: '1px solid #e2e8f0', borderLeft: `3px solid ${color}`, borderRadius: 8, overflow: 'hidden' }}>
            <button
              onClick={() => setExpanded(open ? null : e.engineId)}
              style={{
                width: '100%',
                padding: '12px 14px',
                background: '#F8FAFC',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 13,
                fontWeight: 700,
                color: '#0B1C24',
              }}
            >
              <span>
                {e.label}{' '}
                <span style={{ fontSize: 10, fontWeight: 500, color: '#5A7A8A', marginLeft: 8 }}>
                  {e.region || 'global'} · {e.lang || 'en'}
                </span>
              </span>
              <span style={{ fontSize: 11, color: '#5A7A8A' }}>{open ? '▲' : '▼'}</span>
            </button>
            {open && (
              <div style={{ padding: 14 }}>
                {!e.unlocked ? (
                  <AwaitingData message={`Locked: requires ${e.tierRequired}`} />
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                      <SummaryStat label="Mentions" value={e.current?.mentions ?? 0} sub={`prior ${e.prior?.mentions ?? 0}`} color={color} />
                      <SummaryStat label="Our visibility" value={visibilityText(e.current?.visibilityScore)} sub={`prior ${visibilityText(e.prior?.visibilityScore)}`} />
                      <SummaryStat label="Avg Position" value={e.current?.avgPosition != null ? Math.round(e.current.avgPosition * 10) / 10 : '—'} />
                      <SummaryStat label="Prompts" value={e.current?.promptsCount ?? 0} />
                      <SummaryStat label="Linked" value={e.current?.linkedCount ?? 0} />
                    </div>
                    <div style={{ marginTop: 14, fontSize: 12, fontWeight: 700, color: '#0B1C24' }}>Recent prompts</div>
                    {(!e.recentPrompts || e.recentPrompts.length === 0) ? (
                      <AwaitingData message={`${NO_CHECK_YET} on this engine.`} />
                    ) : (
                      <table style={{ width: '100%', marginTop: 8, fontSize: 11, borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600 }}>Prompt</th>
                            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600, width: 80 }}>Mentioned</th>
                            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600, width: 60 }}>Pos</th>
                            <th style={{ padding: '6px 4px', color: '#5A7A8A', fontWeight: 600 }}>Citations</th>
                          </tr>
                        </thead>
                        <tbody>
                          {e.recentPrompts.map((p, i) => (
                            <tr key={`${p.promptId}-${i}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '6px 4px' }} title={p.prompt}>{truncate(p.prompt, 70)}</td>
                              <td style={{ padding: '6px 4px', fontWeight: 600, color: p.mentioned ? '#1D9E75' : '#D85A30' }}>
                                {p.mentioned ? '✓' : '✗'}
                              </td>
                              <td style={{ padding: '6px 4px' }}>{p.position ?? '—'}</td>
                              <td style={{ padding: '6px 4px' }}>
                                {p.citationUrls?.length ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {p.citationUrls.slice(0, 3).map((u) => (
                                      <a key={u} href={u} target="_blank" rel="noopener noreferrer" style={{ color: '#2D9CDB', textDecoration: 'none', fontSize: 10 }}>
                                        {truncate(prettyUrl(u), 48)}
                                      </a>
                                    ))}
                                    {p.citationUrls.length > 3 && (
                                      <span style={{ fontSize: 10, color: '#5A7A8A' }}>+{p.citationUrls.length - 3} more</span>
                                    )}
                                  </div>
                                ) : (
                                  <span style={{ color: '#94A3B8' }}>—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {e.upstreamErrors && e.upstreamErrors.length > 0 && (
                      <div style={{ marginTop: 10, fontSize: 11, color: '#D85A30', background: 'rgba(216,90,48,0.06)', border: '1px solid rgba(216,90,48,0.2)', padding: '8px 10px', borderRadius: 4 }}>
                        {e.upstreamErrors.join(' — ')}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Tab: Sources
// ────────────────────────────────────────────────────────────────

function SourcesTab({ data }: { data: SeoAiSearchResponse }) {
  const [sortBy, setSortBy] = React.useState<'count' | 'url'>('count');
  const pages = data.aggregate?.topSourcePages ?? [];

  if (pages.length === 0) {
    return <AwaitingData message="No pages cited yet. Pages show here once AI answers list them as sources." />;
  }

  const sorted = [...pages].sort((a, b) => {
    if (sortBy === 'count') return b.citationCount - a.citationCount;
    return a.url.localeCompare(b.url);
  });

  return (
    <div>
      <div style={{ marginBottom: 10, fontSize: 11, color: '#5A7A8A' }}>
        {pages.length} unique page{pages.length === 1 ? '' : 's'} cited · Sort by{' '}
        <button
          onClick={() => setSortBy('count')}
          style={{ background: 'none', border: 'none', color: sortBy === 'count' ? '#2D9CDB' : '#5A7A8A', fontWeight: sortBy === 'count' ? 700 : 400, cursor: 'pointer', fontSize: 11 }}
        >
          citations
        </button>
        {' · '}
        <button
          onClick={() => setSortBy('url')}
          style={{ background: 'none', border: 'none', color: sortBy === 'url' ? '#2D9CDB' : '#5A7A8A', fontWeight: sortBy === 'url' ? 700 : 400, cursor: 'pointer', fontSize: 11 }}
        >
          URL
        </button>
      </div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600 }}>URL</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 90 }}>Citations</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600 }}>Cited by</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => (
            <tr key={p.url} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '8px 6px' }}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: '#2D9CDB', textDecoration: 'none' }}>
                  {prettyUrl(p.url)}
                </a>
              </td>
              <td style={{ padding: '8px 6px', fontWeight: 600 }}>{p.citationCount}</td>
              <td style={{ padding: '8px 6px' }}>
                <EngineBadges engines={p.engines} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Tab: Competitors
// ────────────────────────────────────────────────────────────────

function CompetitorsTab({ data }: { data: SeoAiSearchResponse }) {
  const [sortBy, setSortBy] = React.useState<'count' | 'name'>('count');
  const items = data.aggregate?.competitorMentions ?? [];

  if (items.length === 0) {
    return <AwaitingData message="Competitor mentions populate once AI engines cite rival brands within your tracked prompts." />;
  }

  const sorted = [...items].sort((a, b) => {
    if (sortBy === 'count') return b.count - a.count;
    return a.competitor.localeCompare(b.competitor);
  });

  return (
    <div>
      <div style={{ marginBottom: 10, fontSize: 11, color: '#5A7A8A' }}>
        {items.length} competitor{items.length === 1 ? '' : 's'} cited · Sort by{' '}
        <button
          onClick={() => setSortBy('count')}
          style={{ background: 'none', border: 'none', color: sortBy === 'count' ? '#2D9CDB' : '#5A7A8A', fontWeight: sortBy === 'count' ? 700 : 400, cursor: 'pointer', fontSize: 11 }}
        >
          mentions
        </button>
        {' · '}
        <button
          onClick={() => setSortBy('name')}
          style={{ background: 'none', border: 'none', color: sortBy === 'name' ? '#2D9CDB' : '#5A7A8A', fontWeight: sortBy === 'name' ? 700 : 400, cursor: 'pointer', fontSize: 11 }}
        >
          name
        </button>
      </div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600 }}>Competitor</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 90 }}>Mentions</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600 }}>Cited in</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((m) => (
            <tr key={m.competitor} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '8px 6px', color: '#0B1C24', fontWeight: 500 }}>{m.competitor}</td>
              <td style={{ padding: '8px 6px', fontWeight: 600 }}>{m.count}</td>
              <td style={{ padding: '8px 6px' }}>
                <EngineBadges engines={m.engines} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Tab: Prompts
// ────────────────────────────────────────────────────────────────

type PromptAggregate = {
  promptId: string;
  prompt: string;
  enginesMentioning: Set<string>;
  enginesWithCompetitors: Set<string>;
  latestDate: string | null;
  totalCitations: number;
};

function PromptsTab({ data }: { data: SeoAiSearchResponse }) {
  const aggregated = React.useMemo(() => {
    const map = new Map<string, PromptAggregate>();
    for (const e of data.engines || []) {
      for (const p of e.recentPrompts || []) {
        const key = p.promptId || p.prompt;
        let entry = map.get(key);
        if (!entry) {
          entry = {
            promptId: p.promptId,
            prompt: p.prompt,
            enginesMentioning: new Set(),
            enginesWithCompetitors: new Set(),
            latestDate: null,
            totalCitations: 0,
          };
          map.set(key, entry);
        }
        if (p.mentioned) entry.enginesMentioning.add(e.baseName);
        if (p.competitors && p.competitors.length > 0) entry.enginesWithCompetitors.add(e.baseName);
        entry.totalCitations += p.citationUrls?.length ?? 0;
        if (p.date && (!entry.latestDate || p.date > entry.latestDate)) entry.latestDate = p.date;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.enginesMentioning.size - a.enginesMentioning.size);
  }, [data]);

  if (aggregated.length === 0) {
    return <AwaitingData message={`${NO_CHECK_YET}.`} />;
  }

  return (
    <div>
      <div style={{ fontSize: 11, color: '#5A7A8A', marginBottom: 10 }}>
        Showing {aggregated.length} unique prompt{aggregated.length === 1 ? '' : 's'} deduped across engines
      </div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600 }}>Prompt</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 120 }}>You mentioned</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 120 }}>Competitors cited</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 80 }}>Citations</th>
            <th style={{ padding: '8px 6px', color: '#5A7A8A', fontWeight: 600, width: 100 }}>Latest</th>
          </tr>
        </thead>
        <tbody>
          {aggregated.map((p, i) => (
            <tr key={`${p.promptId}-${i}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '8px 6px' }} title={p.prompt}>{truncate(p.prompt, 80)}</td>
              <td style={{ padding: '8px 6px', fontWeight: 600, color: p.enginesMentioning.size > 0 ? '#1D9E75' : '#D85A30' }}>
                {p.enginesMentioning.size} engine{p.enginesMentioning.size === 1 ? '' : 's'}
              </td>
              <td style={{ padding: '8px 6px', color: p.enginesWithCompetitors.size > 0 ? WARNING_COLORS.text : '#5A7A8A' }}>
                {p.enginesWithCompetitors.size} engine{p.enginesWithCompetitors.size === 1 ? '' : 's'}
              </td>
              <td style={{ padding: '8px 6px' }}>{p.totalCitations}</td>
              <td style={{ padding: '8px 6px', color: '#5A7A8A' }}>
                {p.latestDate ? formatDeadlineDay(p.latestDate, { year: "numeric", month: "numeric", day: "numeric" }) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
