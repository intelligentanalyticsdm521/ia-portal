import { pluginFallbackWords } from './pluginFallbackWords';
import { OwnSiteData, PluginSlowReporter } from '../../sites/OwnSiteData';
import React, { useEffect, useMemo, useState } from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { ReportButton } from '../../../components/insights/ReportButton';
import { WebsiteInquiries } from './WebsiteInquiries';
import { SpamStoppedLine } from '../../sites/SpamStoppedLine';
import { StaticSiteOverview } from '../../sites/StaticSiteOverview';
import { isWordPressSite } from '../../arionNavMap';
import { useSiteOps, type HostingHealth } from '../../sites/siteOpsApi';
import { NoWebsitePanel } from '../../components/AddWebsiteLink';
import { useArionInsightsPayload } from '../../../hooks/useArionInsightsPayload';
import { WebsiteAiUpdate, WebsiteAiUpdateCard, useAiUpdateOpen } from '../../build/WebsiteAiUpdate';
import {
  Card, HealthRow, Loading, EmptyPanel, SidebarCard, ConsultingUpsell,
  HealthScoreRing, DetailsModal,
} from '../../components/Ui';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area, Legend,
} from 'recharts';
import { BRAND } from "../../../config/brand";
import { sslStatusLabel } from '../../pluginStatusWords';

/**
 * Website Overview — visual-first "home" for the Website section.
 * Tells the digital-presence story in one pane: composite health score,
 * publishing momentum, plugin inventory, security posture, server/cron
 * environment, integrations, recent activity.
 */
/**
 * A static website (published as plain files, no WordPress) gets its own
 * overview (found clicking ARION sites piece 6: this page showed "IA Plugin
 * not reachable" and WordPress-only tiles with no data). The inquiries stay.
 */
export function WebsiteOverview() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  // Update my whole site with AI (6 Nov 2026): one button here; the wizard opens in place, signed in.
  const [aiOpen, setAiOpen] = useAiUpdateOpen();
  const [pluginTrouble, setPluginTrouble] = useState(false);
  if (activeSiteId && aiOpen) return <WebsiteAiUpdate key={activeSiteId} siteId={activeSiteId} onClose={() => setAiOpen(false)} />;
  const aiCard = activeSiteId && selectedSite ? <WebsiteAiUpdateCard onOpen={() => setAiOpen(true)} /> : null;
  if (activeSiteId && selectedSite && !isWordPressSite(selectedSite as any)) {
    return (
      <div>
        {aiCard}
        <StaticSiteOverview siteId={activeSiteId} />
        <SpamStoppedLine siteId={activeSiteId} />
        <WebsiteInquiries siteId={activeSiteId} arionApi={arionApi} />
      </div>
    );
  }
  /* The inquiries sit HERE, beside the overview and not inside it (Codex phone r8, 9 Dec 2026): the overview swaps itself for
     Loading while it reads, and anything inside it was unmounted and read again afterwards (one site switch read forms and
     spam-summary twice). Here they stay mounted and keep their own loading line, so one switch is one read of each. */
  return (
    <>
      {activeSiteId && <OwnSiteData siteId={activeSiteId} trouble={pluginTrouble} />}
      {aiCard}
      <WordPressSiteOverview onTrouble={setPluginTrouble} />
      {activeSiteId && (
        <div style={{ marginTop: 14, marginBottom: 14 }} data-website-inquiries>
          {/* Is the robot check enough? This month's received / stopped / got through (22 Oct 2026). */}
          <SpamStoppedLine siteId={activeSiteId} />
          <WebsiteInquiries siteId={activeSiteId} arionApi={arionApi} />
        </div>
      )}
      {/* Below the inquiries, as it always was; it lives here too so nothing swaps it out. */}
      {activeSiteId && (
        <ConsultingUpsell
          headline="Your website is the foundation: let {agency} handle hosting, security, and uptime"
          subtext="Full-service managed WordPress with {agency}'s proactive monitoring. Zero downtime, automatic updates, quarterly optimization reviews."
          serviceType="IT & Hosting Management"
          triggerPage="website-overview"
        />
      )}
    </>
  );
}

function WordPressSiteOverview({ onTrouble }: { onTrouble?: (trouble: boolean) => void }) {
  const { selectedSite, activeSiteId, arionApi, loading } = useArionContext();
  // With the other hooks, above any early return: a hook placed after one
  // runs on some renders and not others, which is an instant crash.
  const insights = useArionInsightsPayload();
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyResult, setApplyResult] = useState<any>(null);

  const siteId = activeSiteId;
  const fetchIfId = <T,>(fn: (s: string) => Promise<T>) =>
    siteId ? fn(siteId) : Promise.resolve(null);

  const { data: overview, loading: ovL } = useArionData(() => fetchIfId(arionApi.getOverview), [siteId]);
  const { data: hosting, loading: hL } = useArionData(() => fetchIfId(arionApi.getHosting), [siteId]);
  // Our own hosting checks (uptime, certificate), the same read as Hosting > Overview.
  const siteOps = useSiteOps();
  const [checks, setChecks] = useState<HostingHealth | null>(null);
  useEffect(() => {
    let live = true;
    setChecks(null);
    if (siteId) siteOps.hostingHealth(siteId).then((v) => { if (live) setChecks(v); }).catch(() => { /* the cards say -- */ });
    return () => { live = false; };
  }, [siteOps, siteId]);
  const { data: pluginStatusEnv, loading: psL } = useArionData(() => fetchIfId(arionApi.getPluginStatus), [siteId]);
  const { data: updatesEnv, loading: upL } = useArionData(() => fetchIfId(arionApi.getPluginUpdates), [siteId]);
  const { data: secEnv, loading: secL } = useArionData(() => fetchIfId(arionApi.getPluginSecurity), [siteId]);
  const { data: wfFullEnv } = useArionData(() => fetchIfId(arionApi.getPluginWordfenceFull), [siteId]);
  const { data: eventsEnv, loading: evL } = useArionData(() => siteId ? arionApi.getPluginSecurityEvents(siteId, 10) : Promise.resolve(null), [siteId]);
  const { data: perfEnv, loading: perfL } = useArionData(() => fetchIfId(arionApi.getPluginPerformance), [siteId]);
  const { data: pluginInv, loading: pluginInvL } = useArionData(() => fetchIfId(arionApi.getPluginPlugins), [siteId]);
  const { data: paceEnv } = useArionData(() => fetchIfId(arionApi.getPluginContentPace), [siteId]);
  const { data: seoAgg } = useArionData(() => fetchIfId(arionApi.getPluginContentAggregate), [siteId]);
  const { data: pagespeed } = useArionData(() => fetchIfId(arionApi.getPagespeedHistory), [siteId]);

  // The plugin list may come back as { plugins: [...] } or as an error object
  // (a site whose plugin is not connected): never call .filter on that (22 Oct
  // 2026: "plugins.filter is not a function" took the whole Overview down).
  const plugins: any[] = useMemo(() => {
    const d = (pluginInv as any)?.data;
    if (Array.isArray(d)) return d;
    if (Array.isArray(d?.plugins)) return d.plugins;
    return [];
  }, [pluginInv]);
  const pluginBreakdown = useMemo(() => {
    const total = plugins.length;
    const active = plugins.filter((p) => p.active).length;
    const outdated = plugins.filter((p) => p.update_available).length;
    const outdatedActive = plugins.filter((p) => p.active && p.update_available).length;
    const inactive = total - active;
    return { total, active, inactive, outdated, outdatedActive };
  }, [plugins]);

  const paceData = useMemo(() => (paceEnv as any)?.data?.months || [], [paceEnv]);

  const ov = overview as Record<string, any> | null;
  const h = (hosting as Record<string, any>) ?? {};
  const health = h.health ?? {};
  const content = h.content ?? {};

  const pluginStatus = (pluginStatusEnv as any)?.plugin_status || 'unknown';
  const pluginConnected = pluginStatus === 'connected';
  const pluginData = (pluginStatusEnv as any)?.data || {};

  const updates = (updatesEnv as any)?.data || null;
  const totalUpdates = (updates?.plugin_update_count || 0) + (updates?.theme_update_count || 0) + (updates?.core_update ? 1 : 0);

  const secData = (secEnv as any)?.data || {};
  const wf = secData.wordfence || null;
  const core = secData.core_health || null;

  const wfFull = (wfFullEnv as any)?.data || null;
  const firewallScore = wfFull?.firewall_score ?? null;
  const scanScore = wfFull?.scan_score ?? null;

  const perfData = (perfEnv as any)?.data || {};
  const srv = perfData.server || null;
  const cron = perfData.cron || null;
  const ls = perfData.litespeed || null;

  const recentEvents = (eventsEnv as any)?.data?.events || [];

  const seoData = (seoAgg as any)?.data || null;

  // Latest PSI run for health score
  const latestPsi = useMemo(() => {
    const snapshots: any[] = (pagespeed as any)?.data?.snapshots || [];
    return snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;
  }, [pagespeed]);
  const mobilePerf = latestPsi?.mobileScore ?? latestPsi?.mobile?.performance ?? null;

  // ── Composite Site Health Score ──────────────────────────────────────
  // Weighted blend: Security 25% · Performance 25% · SEO 20% · Content 15% · Updates 15%
  const healthScore = useMemo(() => {
    const scores: Array<{ weight: number; value: number | null; label: string }> = [];
    // Security
    const wfOverall = wfFull?.overall_score ?? (firewallScore != null && scanScore != null ? Math.round((firewallScore + scanScore) / 2) : null);
    scores.push({ weight: 25, value: wfOverall, label: 'security' });
    // Performance
    scores.push({ weight: 25, value: typeof mobilePerf === 'number' ? mobilePerf : null, label: 'performance' });
    // SEO — content-aggregate response is { summary, seo }, so go via seoData.seo
    // Fall back to completeness-based coverage_score when posts haven't been
    // re-saved in the editor yet (so no rank_math_seo_score).
    const seoVal = seoData?.seo?.avg_seo_score ?? seoData?.seo?.coverage_score ?? null;
    scores.push({ weight: 20, value: seoVal, label: 'seo' });
    // Content — score based on recency (paceData last month has posts?)
    const contentScore = (() => {
      if (!paceData || paceData.length === 0) return null;
      const last3 = paceData.slice(-3);
      const recent = last3.reduce((s: number, m: any) => s + (m.posts || 0) + (m.pages || 0), 0);
      if (recent >= 3) return 90;
      if (recent >= 1) return 65;
      return 30;
    })();
    scores.push({ weight: 15, value: contentScore, label: 'content' });
    // Updates — inverse of pending updates count; only when the site reported
    // its updates (a site with no update data, a static one, is not "100").
    const updateScore = !updates ? null : totalUpdates === 0 ? 100 : totalUpdates <= 2 ? 80 : totalUpdates <= 5 ? 55 : 30;
    scores.push({ weight: 15, value: updateScore, label: 'updates' });

    const usable = scores.filter((s) => s.value != null);
    if (usable.length === 0) return { score: null, breakdown: scores };
    const totalWeight = usable.reduce((s, i) => s + i.weight, 0);
    const weighted = usable.reduce((s, i) => s + (i.value as number) * i.weight, 0);
    return { score: Math.round(weighted / totalWeight), breakdown: scores };
  }, [wfFull, firewallScore, scanScore, mobilePerf, seoData, paceData, totalUpdates, updates]);

  if (loading || ovL || hL) return <>{onTrouble && <PluginSlowReporter on={onTrouble} />}<Loading /></>;
  // No website yet: say so and offer Add a website (22 Oct 2026; it had no way in).
  if (!selectedSite) return <NoWebsitePanel />;

  const wpVersion = srv?.wp_version || pluginData?.last_health_check?.wp_version || health.wordpressVersion || h.wordpress?.version || '—';
  const phpVersion = srv?.php_version || pluginData?.last_health_check?.php_version || health.phpVersion || '—';

  const pieData = [
    { name: 'Up to date', value: Math.max(0, pluginBreakdown.active - pluginBreakdown.outdatedActive), color: '#1D9E75' },
    { name: 'Needs update', value: pluginBreakdown.outdatedActive, color: '#D97706' },
    { name: 'Inactive', value: pluginBreakdown.inactive, color: '#94A3B8' },
  ].filter((d) => d.value > 0);

  const healthStory = (() => {
    const s = healthScore.score;
    const missing = healthScore.breakdown.filter((b) => b.value == null).map((b) => b.label);
    const missingNote = missing.length > 0
      ? ` Note: ${missing.join(' + ')} ${missing.length === 1 ? 'score is' : 'scores are'} not yet available: they\'ll populate once data flows in.`
      : '';
    if (s == null) return `Health score is initializing. ${missing.length > 0 ? 'Waiting on: ' + missing.join(', ') + '.' : 'Plugin data still loading.'}`;
    if (s >= 85) return `Your website is in excellent shape across the ${healthScore.breakdown.filter((b) => b.value != null).length} axes we can measure.${missingNote}`;
    if (s >= 70) return `Your website is healthy overall with a few opportunities to improve: check the breakdown below.${missingNote}`;
    if (s >= 50) return `Your website has some attention-worthy issues. Focus on the lowest-scoring areas first.${missingNote}`;
    return `Your website needs immediate attention. Address the lowest-scoring areas now.${missingNote}`;
  })();

  const handleApplyDefaults = async () => {
    if (!activeSiteId || applyBusy) return;
    setApplyBusy(true);
    setApplyResult(null);
    try {
      const res: any = await arionApi.applyPluginIADefaults(activeSiteId);
      setApplyResult(res?.data || { results: {} });
    } catch (err: any) {
      setApplyResult({ error: err?.message || 'Unknown error' });
    } finally {
      setApplyBusy(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <ReportButton detail={insights?.detail} reportId="page_reachability" />
      </div>

      {!pluginConnected && onTrouble && <PluginSlowReporter on={onTrouble} delayMs={0} />}
      {!pluginConnected && (
        <div style={{ background: '#FEF3C7', borderLeft: '4px solid #D97706', padding: '10px 14px', marginBottom: 14, borderRadius: 4, fontSize: 13 }}>
          <strong style={{ color: '#78350F' }}>⚠ IA Plugin not reachable</strong>
          <span style={{ marginLeft: 10, color: '#0B1C24', fontSize: 12 }}>
            {pluginFallbackWords(latestPsi?.timestamp)}
          </span>
        </div>
      )}

      {/* IA Defaults action bar — applies recommended config across every
          protected plugin (LiteSpeed, Shield Security, Rank Math, WP Mail SMTP,
          Safe SVG) and triggers a fresh PageSpeed run */}
      {pluginConnected && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
          <button
            onClick={() => setApplyOpen(true)}
            style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: '#fff', color: '#0B1C24', border: '1px solid #CBD5E1', borderRadius: 6, cursor: 'pointer' }}
          >
            ⚙ Apply {BRAND.platformShortName} Defaults
          </button>
        </div>
      )}

      {/* ─── Composite Health Score hero ─── */}
      <Card title="Overall website health">
        <HealthScoreRing score={healthScore.score} label="Health" size={180}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{healthStory}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginTop: 10 }}>
            {healthScore.breakdown.map((b) => {
              const missing = b.value == null;
              return (
                <a
                  key={b.label}
                  href={
                    b.label === 'performance' ? '/app/services/arion_website_performance_cache' :
                    b.label === 'security' ? '/app/services/arion_website_security_overview' :
                    b.label === 'seo' ? '/app/services/arion_website_content_seo_overview' :
                    b.label === 'content' ? '/app/services/arion_website_content' :
                    b.label === 'updates' ? '/app/services/arion_website_security_overview?tab=plugins' : '#'
                  }
                  style={{ textDecoration: 'none' }}
                >
                  <div style={{
                    background: missing ? '#FFFBEB' : '#F8FAFC',
                    padding: 10, borderRadius: 6,
                    border: missing ? '1px dashed #D97706' : '1px solid transparent',
                    transition: 'transform 0.1s',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = '')}
                  >
                    <div style={{ fontSize: 9, color: '#5A7A8A', textTransform: 'uppercase', letterSpacing: 0.5 }}>{b.label}</div>
                    <div style={{
                      fontSize: 18, fontWeight: 700, marginTop: 4,
                      color: missing ? '#D97706' : (b.value as number) >= 80 ? '#1D9E75' : (b.value as number) >= 50 ? '#D97706' : '#D85A30',
                    }}>
                      {missing ? 'No data' : b.value}
                    </div>
                    <div style={{ fontSize: 9, color: missing ? '#D97706' : '#94A3B8', marginTop: 2 }}>
                      {missing ? 'Click to fix →' : `weight ${b.weight}%`}
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </HealthScoreRing>
      </Card>

      {/* Top stats row — big numbers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 14, marginBottom: 14 }}>
        <StatTile label="Pending updates" value={upL ? '…' : updates ? totalUpdates : '—'} tone={totalUpdates > 0 ? 'warn' : 'ok'} href="/app/services/arion_website_security_overview?tab=plugins" linkLabel="Review updates →" />
        <StatTile label="Critical health issues" value={secL ? '…' : (core?.critical_count ?? '—')} tone={core?.critical_count > 0 ? 'err' : 'ok'} href="/app/services/arion_website_security_overview" linkLabel="Open security →" />
        <StatTile label="Blocked attacks (24h)" value={secL ? '…' : (wf?.installed ? (wf.blocked_attacks_24h ?? 0).toLocaleString() : '—')} tone={wf?.blocked_attacks_24h > 100 ? 'warn' : 'ok'} href="/app/services/arion_website_security_overview" linkLabel="Security events →" />
        <StatTile label="Published content" value={String(content.posts ?? 0)} tone="ok" sub={`${content.pages ?? 0} pages`} href="/app/services/arion_website_content" linkLabel="Content →" />
      </div>

      {/* Publishing pace + plugin inventory */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 12, marginBottom: 14 }}>
        <Card title="Publishing momentum (last 12 months)">
          {paceData.length === 0 ? (
            <Empty message="No publishing history yet." />
          ) : (
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={paceData} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EEF2" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#5A7A8A' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#5A7A8A' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="posts" name="Posts" stackId="1" stroke="#0284c7" fill="#0284c7" fillOpacity={0.6} />
                  <Area type="monotone" dataKey="pages" name="Pages" stackId="1" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Plugin inventory">
          {pluginInvL ? (
            <div style={{ padding: 20, color: '#5A7A8A', fontSize: 12 }}>Loading…</div>
          ) : plugins.length === 0 ? (
            <Empty message="No plugin inventory available." />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 140, height: 140 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={2}>
                      {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1, fontSize: 12 }}>
                <div style={{ fontSize: 11, color: '#5A7A8A', marginBottom: 8 }}>
                  {pluginBreakdown.total} plugins installed
                </div>
                {pieData.map((d) => (
                  <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
                    <span style={{ width: 10, height: 10, background: d.color, borderRadius: 2, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{d.name}</span>
                    <strong>{d.value}</strong>
                  </div>
                ))}
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #eef2f5' }}>
                  <a href="/app/services/arion_website_security_overview?tab=plugins" style={{ fontSize: 11, color: 'var(--arion-sky)' }}>Manage plugins →</a>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="dash-layout">
        <div>
          {/* Security posture + Integrations */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Card title="Security posture">
              {secL ? (
                <div style={{ padding: 10, color: '#5A7A8A', fontSize: 12 }}>Loading…</div>
              ) : !pluginConnected ? (
                <Empty message="Plugin not reachable: connect to see live security status." />
              ) : (
                <div>
                  <HealthRow status={wf?.firewall_enabled ? 'ok' : wf?.installed ? 'err' : 'warn'} label="Shield firewall" value={wf?.installed ? (wf.firewall_enabled ? 'Active' : 'Disabled') : 'Not installed'} />
                  <HealthRow status={firewallScore != null && firewallScore >= 70 ? 'ok' : firewallScore != null ? 'warn' : 'warn'} label="Firewall score" value={firewallScore != null ? `${firewallScore}%` : '—'} />
                  <HealthRow status={scanScore != null && scanScore >= 70 ? 'ok' : scanScore != null ? 'warn' : 'warn'} label="Scan score" value={scanScore != null ? `${scanScore}%` : '—'} />
                  <HealthRow status={core?.critical_count === 0 ? 'ok' : 'err'} label="WP Site Health critical" value={core?.critical_count ?? '—'} />
                  <HealthRow status={wf?.blocked_attacks_24h == null ? 'warn' : 'ok'} label="Blocked attacks (24h)" value={wf?.blocked_attacks_24h != null ? wf.blocked_attacks_24h.toLocaleString() : '—'} />
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #eef2f5', textAlign: 'right' }}>
                    <a href="/app/services/arion_website_security_overview" style={{ fontSize: 12, color: 'var(--arion-sky)' }}>View full security →</a>
                  </div>
                </div>
              )}
            </Card>

            <Card title="Integrations">
              <HealthRow status={ov?.integrations?.googleSearchConsole ? 'ok' : 'warn'} label="Google Search Console" value={ov?.integrations?.googleSearchConsole ? 'Connected' : 'Not connected'} />
              <HealthRow status={ov?.integrations?.googleBusinessProfile ? 'ok' : 'warn'} label="Google Business Profile" value={ov?.integrations?.googleBusinessProfile ? 'Connected' : 'Not connected'} />
              <HealthRow status={ov?.integrations?.seRankingProject ? 'ok' : 'warn'} label="SEO tracking" value={ov?.integrations?.seRankingProject ? 'Connected' : 'Not connected'} />
              <HealthRow status={ov?.integrations?.googleAnalytics ? 'ok' : 'warn'} label="Google Analytics" value={ov?.integrations?.googleAnalytics ? 'Connected' : 'Not connected'} />
              <HealthRow status={ov?.integrations?.bingWebmaster ? 'ok' : 'warn'} label="Bing Webmaster Tools" value={ov?.integrations?.bingWebmaster ? 'Connected' : 'Not connected'} />
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #eef2f5', textAlign: 'right' }}>
                <a href="/app/settings?tab=Connected%20Accounts" style={{ fontSize: 12, color: 'var(--arion-sky)' }}>Manage connected accounts →</a>
              </div>
            </Card>
          </div>

          {/* Update backlog bars */}
          <div style={{ marginBottom: 12 }}>
            <Card title="Update backlog">
              {upL ? (
                <div style={{ padding: 20, color: '#5A7A8A', fontSize: 12 }}>Loading…</div>
              ) : (
                <>
                  <div style={{ height: 140 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { name: 'Plugins', count: updates?.plugin_update_count || 0 },
                          { name: 'Themes', count: updates?.theme_update_count || 0 },
                          { name: 'Core', count: updates?.core_update ? 1 : 0 },
                        ]}
                        margin={{ top: 5, right: 15, left: 0, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5EEF2" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A7A8A' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#5A7A8A' }} allowDecimals={false} />
                        <Tooltip contentStyle={{ fontSize: 11 }} />
                        <Bar dataKey="count" fill="#0284c7" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 11, color: '#5A7A8A', textAlign: 'right' }}>
                    <a href="/app/services/arion_website_security_overview?tab=plugins" style={{ color: 'var(--arion-sky)' }}>Review all updates →</a>
                  </div>
                </>
              )}
            </Card>
          </div>

          {/* Server + cron */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Card title="Server environment">
              {perfL ? (
                <div style={{ padding: 10, color: '#5A7A8A', fontSize: 12 }}>Loading…</div>
              ) : !srv ? (
                <Empty message="Server info unavailable: plugin not reachable." />
              ) : (
                <div>
                  <HealthRow status="ok" label="PHP version" value={srv.php_version} />
                  <HealthRow status="ok" label="MySQL version" value={srv.mysql_version || '—'} />
                  <HealthRow status="ok" label="WordPress version" value={srv.wp_version} />
                  <HealthRow status={srv.ssl_enabled ? 'ok' : 'err'} label="SSL" value={srv.ssl_enabled ? 'Enabled' : 'Disabled'} />
                  <HealthRow status={srv.opcache_enabled ? 'ok' : 'warn'} label="OPcache" value={srv.opcache_enabled ? 'Enabled' : 'Disabled'} />
                  <HealthRow status="ok" label="Memory limit" value={srv.memory_limit} />
                  {srv.wp_debug && <HealthRow status="warn" label="WP_DEBUG" value="Enabled (disable in production)" />}
                </div>
              )}
            </Card>

            <Card title="Background tasks">
              {perfL ? (
                <div style={{ padding: 10, color: '#5A7A8A', fontSize: 12 }}>Loading…</div>
              ) : !cron ? (
                <Empty message="Cron info unavailable." />
              ) : (
                <div>
                  <HealthRow status="ok" label="Queued events" value={cron.queued_events?.toLocaleString() ?? '0'} />
                  <HealthRow status={cron.overdue_events > 0 ? 'warn' : 'ok'} label="Overdue events (>1h)" value={cron.overdue_events ?? 0} />
                  <HealthRow status={cron.disabled ? 'warn' : 'ok'} label="WP_CRON disabled" value={cron.disabled ? 'Yes' : 'No'} />
                  {ls?.installed && (
                    <>
                      <HealthRow status={ls.cache_enabled ? 'ok' : 'warn'} label="Page cache" value={ls.cache_enabled ? 'Enabled' : 'Disabled'} />
                      <HealthRow status={ls.object_cache ? 'ok' : 'warn'} label="Object cache" value={ls.object_cache ? 'Enabled' : 'Disabled'} />
                    </>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* Recent activity timeline */}
          <Card title="Recent activity">
            {evL ? (
              <div style={{ padding: 8, color: '#5A7A8A', fontSize: 12 }}>Loading…</div>
            ) : recentEvents.length === 0 ? (
              <Empty message="No plugin-reported events yet. Publishing content, activating plugins, or security alerts will appear here." />
            ) : (
              <div>
                {recentEvents.slice(0, 8).map((e: any) => (
                  <div key={e.event_id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '6px 0', borderBottom: '1px solid #f5f5f5' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ fontSize: 9, fontWeight: 600, padding: '1px 6px', borderRadius: 3, background: e.severity === 'critical' ? '#FEF2F2' : e.severity === 'warning' ? '#FEF3C7' : '#F1F5F9', color: e.severity === 'critical' ? '#991B1B' : e.severity === 'warning' ? '#78350F' : '#64748B', textTransform: 'uppercase' }}>{e.severity}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{e.event_type}</span>
                      <span style={{ color: '#5A7A8A' }}>{e.title || ''}</span>
                    </div>
                    <span style={{ color: '#94A3B8', fontSize: 11 }}>{e.occurred_at ? new Date(e.occurred_at).toLocaleString() : ''}</span>
                  </div>
                ))}
                <div style={{ marginTop: 10, textAlign: 'right' }}>
                  <a href="/app/services/arion_website_security_overview" style={{ fontSize: 12, color: 'var(--arion-sky)' }}>View all events →</a>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right sidebar */}
        <div className="info-sidebar">
          <SidebarCard label="PHP Version" value={String(phpVersion)} />
          <SidebarCard label="WordPress" value={String(wpVersion)} />
          <SidebarCard label="Plugin version" value={pluginData?.plugin_version ? `v${pluginData.plugin_version}` : '—'} />
          <SidebarCard label="Pages" value={String(content.pages ?? '—')} />
          <SidebarCard label="Posts" value={String(content.posts ?? '—')} />
          {/* Our own checks, never a fixed word (22 Oct 2026). */}
          <SidebarCard
            label="Uptime this month"
            value={checks?.uptimeMonth.percent != null ? `${checks.uptimeMonth.percent}%` : '--'}
            valueClass={checks?.uptimeMonth.percent != null ? (checks.uptimeMonth.percent >= 99 ? 'success' : 'warning') : undefined}
          />
          <SidebarCard
            label="Certificate"
            value={checks?.certificate.daysLeft != null ? (checks.certificate.daysLeft > 0 ? `${checks.certificate.daysLeft} days left` : 'Expired') : (health.sslStatus ? sslStatusLabel(health.sslStatus) : '--')}
            valueClass={checks?.certificate.daysLeft != null ? (checks.certificate.daysLeft > 14 ? 'success' : 'warning') : undefined}
          />
        </div>
      </div>

      {/* Website inquiries + the per-form "Send this form to my SPARK inbox"
          switch (features audit row 41, 2026-10-11). The only screen that
          shows an ARION-only business what its website took. */}
      {psL && <div style={{ padding: 6, fontSize: 11, color: '#94A3B8' }}>Checking plugin status…</div>}

      {/* Apply / Restore IA Defaults modal */}
      <DetailsModal
        open={applyOpen}
        onClose={() => { setApplyOpen(false); setApplyResult(null); }}
        eyebrow="Site configuration"
        title={`Apply ${BRAND.platformShortName} Defaults`}
        width={720}
      >
        <div style={{ fontSize: 13, color: '#0B1C24', lineHeight: 1.6, marginBottom: 14 }}>
          This applies {BRAND.platformShortName}'s recommended configuration across every managed plugin. Safe to run any time: this is also the "Restore Defaults" action if someone has changed settings you want back.
        </div>
        <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 6, marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#0B1C24', marginBottom: 8 }}>What this does</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#5A7A8A', lineHeight: 1.8 }}>
            <li><strong>LiteSpeed Cache</strong>: page + mobile + browser cache, CSS/JS minify, image optimization + WebP, lazy-load, DB cleanup (~30 settings)</li>
            <li><strong>Shield Security</strong>: firewall ON, brute-force protection, require 2FA for admins, all scans enabled, block fake bots, hide WP version (~20 settings)</li>
            <li><strong>Rank Math SEO</strong>: headless support, readability analysis, sitemap generation</li>
            <li><strong>WP Mail SMTP</strong>: sets From email/name to your admin email + site name (doesn't touch SMTP credentials)</li>
            <li><strong>Safe SVG</strong>: verifies active</li>
            <li><strong>PageSpeed test</strong>: fires a fresh mobile + desktop run so you see the before/after impact</li>
          </ul>
        </div>
        {applyResult && !applyResult.error && (
          <div style={{ background: '#F0FDF4', borderLeft: '3px solid #1D9E75', padding: 12, borderRadius: 4, marginBottom: 12, fontSize: 12 }}>
            <strong style={{ color: '#065F46' }}>✓ Defaults applied at {new Date(applyResult.applied_at || Date.now()).toLocaleTimeString()}</strong>
            <div style={{ marginTop: 8, fontSize: 11, color: '#0B1C24' }}>
              {Object.entries(applyResult.results || {}).map(([name, r]: any) => (
                <div key={name} style={{ padding: '2px 0' }}>
                  <strong style={{ textTransform: 'capitalize' }}>{name.replace(/_/g, ' ')}:</strong>{' '}
                  {r.skipped ? <span style={{ color: '#94A3B8' }}>{r.skipped.replace(/_/g, ' ')}</span>
                    : <span>{r.applied || 0}{r.total ? ` / ${r.total}` : ''} settings applied{r.errors?.length ? `, ${r.errors.length} error(s)` : ''}</span>}
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: '#5A7A8A' }}>A fresh PageSpeed run has been queued. Check the Core Web Vitals page in ~90 seconds.</div>
          </div>
        )}
        {applyResult?.error && (
          <div style={{ background: '#FEF2F2', borderLeft: '3px solid #D85A30', padding: 12, borderRadius: 4, marginBottom: 12, fontSize: 12, color: '#991B1B' }}>
            {applyResult.error}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={() => { setApplyOpen(false); setApplyResult(null); }}
            style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: '#fff', color: '#0B1C24', border: '1px solid #CBD5E1', borderRadius: 6, cursor: 'pointer' }}
          >
            Close
          </button>
          <button
            onClick={handleApplyDefaults}
            disabled={applyBusy}
            style={{ padding: '8px 18px', fontSize: 12, fontWeight: 600, background: '#0B1C24', color: '#fff', border: 'none', borderRadius: 6, cursor: applyBusy ? 'not-allowed' : 'pointer', opacity: applyBusy ? 0.5 : 1 }}
          >
            {applyBusy ? 'Applying…' : (applyResult ? 'Run again' : 'Apply Defaults')}
          </button>
        </div>
      </DetailsModal>
    </div>
  );
}

function StatTile({ label, value, tone, href, linkLabel, sub }: { label: string; value: React.ReactNode; tone: 'ok' | 'warn' | 'err'; href?: string; linkLabel?: string; sub?: string }) {
  const colors: Record<string, { bg: string; border: string; text: string; valueText: string }> = {
    ok:    { bg: '#F0FDF4', border: '#1D9E75', text: '#065F46', valueText: '#0B1C24' },
    warn:  { bg: '#FEF3C7', border: '#D97706', text: '#78350F', valueText: '#92400E' },
    err:   { bg: '#FEF2F2', border: '#D85A30', text: '#991B1B', valueText: '#991B1B' },
  };
  const c = colors[tone];
  return (
    <div style={{ background: c.bg, borderLeft: `3px solid ${c.border}`, borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 10, color: c.text, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: c.valueText, marginTop: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 2 }}>{sub}</div>}
      {href && linkLabel && (
        <div style={{ marginTop: 6 }}>
          <a href={href} style={{ fontSize: 10, color: c.text, fontWeight: 600, textDecoration: 'none' }}>{linkLabel}</a>
        </div>
      )}
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return <div style={{ padding: 10, color: '#5A7A8A', fontSize: 12, background: '#F8FAFC', borderRadius: 4 }}>{message}</div>;
}
