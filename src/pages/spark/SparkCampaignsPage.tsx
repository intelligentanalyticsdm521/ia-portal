import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
// The email-send half of the shared 60/75/90 banner (LOCKED 2026-09-04) — the
// same component the contacts page and the Lead Inbox use.
import { SparkUsageCapacityBanner } from "../../components/spark/SparkCapacityBanner";
import { EmbeddedReportChart, type ReportSeriesResponse } from "../../components/reporting/EmbeddedReportChart";
import { SparkCampaignComposerModal } from "../../components/spark/SparkCampaignComposerModal";
import { campaignToOpen } from "../../lib/draftPreview";
import { ReportBar } from '../../components/insights/ReportBar';
import { useProductInsightsPayload } from '../../hooks/useProductInsightsPayload';
import { PRODUCT_COLORS } from "../../config/productTheme";
// 27 Oct 2026: system sends never list; a journey's campaign shows its real sends.
import { isSystemCampaign, rowNumbers, openRateText, clickRateText, loadAllCampaigns, type CampaignListRowData } from "../../lib/campaignListRow";
// Draft / Ready / Archived, Used by, and the campaign window (27 Oct 2026, D-CAMPAIGN-SENDS-DESIGN).
import { lifecycleOf, lifecycleBadgeClass, LIFECYCLE_WORDS, sendStateNote, usedByText } from "../../lib/campaignWindow";
import { SparkCampaignWindow } from "../../components/spark/SparkCampaignWindow";
import { brandColor } from "../../config/brand";

/** lumen.campaign_ab_test rows, as GET /api/v1/ab-tests returns them. */
interface AbTestRow {
  id: number;
  variant_a_campaign_id: number;
  variant_b_campaign_id: number;
  winner_metric: string;
  status: string;
  winner_variant: string | null;
}

interface Campaign extends CampaignListRowData {
  id: number;
  name: string;
  // DB column is `type`, not `channel` — V1 list page was filtering by a
  // non-existent field and showed "No campaigns yet" even though create
  // worked.
  type: "email" | "sms";
  status: string;
  // The list endpoint SELECTs c.*, so the campaign counters DO come back on
  // every row (verified 2026-07-28 against the live endpoint). An older
  // comment here claimed otherwise, which is why the Open Rate column was
  // hardcoded to an em-dash and never showed a number.
  recipient_count?: number;
  total_sent?: number;
  total_opened?: number;
  total_clicked?: number;
  sent_at: string | null;
  created_at: string;
  subject?: string | null;
}

export function SparkCampaignsPage() {
  // Reports covering THIS function (Brandon 2026-08-14). Above any early
  // return — a hook below one runs on some renders only.
  const insightsPayload = useProductInsightsPayload('spark').payload;

  const { get, ready } = useSparkApi();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  // A/B tests live inside the campaign now (13 Oct): the list shows A with a
  // badge and folds B under it instead of listing it as its own row.
  const [abTests, setAbTests] = useState<AbTestRow[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"email" | "sms">("email");
  // F-90 — dead "Create Campaign" button now opens the composer modal.
  const [composerOpen, setComposerOpen] = useState(false);
  // 2026-06-20 — click a row to open the composer in edit mode. Brandon
  // flagged the campaign list rows were dead clicks: drafts couldn't be
  // re-opened to refine or send. editCampaignId drives the modal — null
  // when creating, set when editing/viewing an existing campaign.
  const [editCampaignId, setEditCampaignId] = useState<number | null>(null);
  // ?new=1 opens New campaign once (23 Oct 2026: the old AI Writer address lands
  // here, where "Write with AI" is in the composer), then drops from the address.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (params.get("new") !== "1") return;
    setEditCampaignId(null);
    setComposerOpen(true);
    const next = new URLSearchParams(params);
    next.delete("new");
    setParams(next, { replace: true });
  }, [params, setParams]);
  // ?campaign=<id>&open=1 (Needs you's "Open the draft campaign", 27 Oct 2026)
  // opens the composer on that campaign once, then drops from the address.
  useEffect(() => {
    const id = campaignToOpen(params);
    if (id == null) return;
    setEditCampaignId(id);
    setComposerOpen(true);
    const next = new URLSearchParams(params);
    next.delete("campaign");
    next.delete("open");
    setParams(next, { replace: true });
  }, [params, setParams]);
  /**
   * Id of the campaign created in this session, used to mark its row for the
   * walkthrough.
   *
   * The first attempt pinned the walkthrough to a campaign NAMED "Test
   * campaign", which broke the moment Brandon typed a different name — the
   * step just reported "I can't find that control". Keying on the id the
   * composer hands back works whatever the user calls it, and still can't
   * point at a record they didn't just make.
   */
  const [justCreatedId, setJustCreatedId] = useState<number | null>(null);
  // A campaign that is Ready or Archived opens its window (Totals, Sends, What
  // went out, Revisions); a Draft opens the composer, as before.
  const [windowId, setWindowId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    try {
      // Every page, not LUMEN's first 25: a new draft sorts after the sent
      // campaigns, so it was on a page the list never read (13 Nov 2026).
      // The A/B tests are asked for at the same moment, not after the list
      // (7 Dec 2026, D-CAMPAIGNS-SLOW-OPEN: the two calls ran one behind the
      // other, and the chart's call a third behind them). Not fatal: without
      // them the list shows every campaign as a plain row.
      const abReq = get<{ data: AbTestRow[] }>("/api/v1/ab-tests").catch(() => null);
      setCampaigns(await loadAllCampaigns<Campaign>(get));
      const ab = await abReq;
      setAbTests(ab?.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [get, ready]);

  useEffect(() => { load(); }, [load]);

  const byId = useMemo(() => new Map(campaigns.map((c) => [c.id, c])), [campaigns]);
  /**
   * Test keyed by its A campaign, the B ids folded under an A, and a note for
   * each B that stays on its own row. B folds only when its status equals A's:
   * a B whose send or schedule failed stays a draft, and folding it would hide
   * the one row that shows it never went out.
   */
  const { abByA, foldedB, bNote } = useMemo(() => {
    const abByA = new Map<number, AbTestRow>();
    const foldedB = new Set<number>();
    const bNote = new Map<number, string>();
    for (const t of abTests) {
      const a = Number(t.variant_a_campaign_id), b = Number(t.variant_b_campaign_id);
      const ca = byId.get(a);
      if (!ca) continue;
      abByA.set(a, t);
      const cb = byId.get(b);
      if (!cb) continue;
      const sa = String(ca.status || "").toLowerCase(), sb = String(cb.status || "").toLowerCase();
      if (sa === sb) foldedB.add(b);
      else bNote.set(b, sb === "draft" ? "B half not sent" : `B half ${sb}, A is ${sa}`);
    }
    return { abByA, foldedB, bNote };
  }, [abTests, byId]);
  // System sends (TRANSACTIONAL / Welcome rows) are not campaigns, whatever the API sends.
  const filtered = campaigns.filter((c) => c.type === tab && !foldedB.has(c.id) && !isSystemCampaign(c));

  // v7.2 — Embedded campaign performance chart. Fetcher closes over the
  // current tab (email vs sms) so toggling the tab refreshes the chart.
  const fetchPerf = useCallback(async (days: number): Promise<ReportSeriesResponse> => {
    const channel = tab; // "email" | "sms"
    const r = await get<{ data: { totals: any; series: any[] } }>(`/api/v1/campaigns/perf?days=${days}&channel=${channel}`);
    return { totals: r.data?.totals || {}, series: r.data?.series || [] };
  }, [get, tab]);

  const perfMetrics = useMemo(() => ([
    { key: "sends",   label: "Sends",   color: "#1A7DB5" },
    { key: "opens",   label: "Opens",   color: "#16A34A" },
    { key: "clicks",  label: "Clicks",  color: "#EAB308" },
    { key: "bounces", label: "Bounces", color: "#DC2626", bars: true },
  ]), []);

  // loading stays off the shell on purpose: the shell hides its children while loading, so the
  // chart and the usage banner only began their own calls once the list had come back
  // (7 Dec 2026, D-CAMPAIGNS-SLOW-OPEN). The list shows its own Loading row below.
  return (
    <SparkPageShell title="Campaigns" subtitle="Email and SMS campaign management" error={error} loading={false}>
      <SparkUsageCapacityBanner metric="emails" className="mb-3" />
      <ReportBar product="spark" detail={insightsPayload?.detail} reports={[
        { id: 'spark_campaigns', label: 'Campaign results' },
        { id: 'spark_send_times', label: 'Best send times' },
        { id: 'spark_bounce_domains', label: 'Bounces by domain' },
      ]} />
      <div className="p-6 space-y-4">
        {/* v7.2 — Embedded Campaign Performance from the IA Insights Trends
            engine. Date toggles + "View full report" link to the full
            Campaign Performance trend on the SPARK Trends page. */}
        {/* compact: this page exists to work your campaign LIST — the chart is
            context. Full size pushed the table below the fold. */}
        <EmbeddedReportChart
          title="Campaign performance"
          subtitle={`Daily engagement for ${tab.toUpperCase()} campaigns`}
          fetcher={fetchPerf}
          metrics={perfMetrics}
          fullReportRoute="/app/services/spark_ia_insights_trends?area=campaign_performance"
          accent={brandColor("#EF6C33")}
          initialRange="last30"
          compact
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
            {(["email", "sms"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                {t === "email" ? "Email" : "SMS"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {/* Templates is a campaign tool, not a top-level destination — the
                map moves it out of nav and opens it from here. Without this
                link, hiding the nav item would strand the library. */}
            <Link
              to="/app/services/spark_templates"
              data-tour="campaign-templates"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Templates
            </Link>
            <button
              data-tour="new-campaign"
              onClick={() => { setEditCampaignId(null); setComposerOpen(true); }}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              + New campaign
            </button>
          </div>
        </div>

        {/* Phone (mobile app scope, Phase 2): Name, Status and Open rate fit a
            phone; Sent to and Last sent hide below 768px, and anything wider
            scrolls inside the card rather than pushing the page. */}
        <div className="rounded-xl bg-white ring-1 ring-gray-200 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-slate-500 uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Used by</th>
                <th className="px-4 py-3 max-md:hidden">Sent to</th>
                <th className="px-4 py-3">Open rate</th>
                <th className="px-4 py-3">Click rate</th>
                <th className="px-4 py-3 max-md:hidden">Last sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((c) => {
                // The A row of a folded A/B test counts both halves.
                const t0 = abByA.get(c.id);
                const nums = rowNumbers(c, !!t0 && foldedB.has(Number(t0.variant_b_campaign_id)));
                // Draft / Ready / Archived: a campaign that went out (either
                // half of its A/B test) is never Draft.
                const life = lifecycleOf({ ...c, sent_count: nums.sent });
                const note = sendStateNote(c);
                return (
                <tr
                  key={c.id}
                  // Walkthrough hook: ONLY the draft this session just created.
                  // Not "the first draft" (which could be someone else's work)
                  // and not name-matched (which broke when the user typed their
                  // own name). If the save failed there's no marked row, so the
                  // runner stops rather than pointing at the wrong campaign.
                  data-tour={c.status === "draft" && c.id === justCreatedId ? "campaign-open" : undefined}
                  onClick={() => {
                    if (life === "draft") { setEditCampaignId(c.id); setComposerOpen(true); }
                    else setWindowId(c.id);
                  }}
                  className="hover:bg-gray-50 cursor-pointer"
                  title={life === "draft" ? "Open to edit + send" : "Open to see its sends, what went out and its revisions"}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {c.name}
                    {bNote.has(c.id) && (
                      <div className="mt-0.5 text-xs font-normal text-amber-700" data-tour="campaign-ab-b-unsent">
                        {bNote.get(c.id)}
                      </div>
                    )}
                    {(() => {
                      const t = abByA.get(c.id);
                      if (!t) return null;
                      const b = byId.get(Number(t.variant_b_campaign_id));
                      return (
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-normal text-slate-500" data-tour="campaign-ab-badge">
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{ color: PRODUCT_COLORS.spark, border: `1px solid ${PRODUCT_COLORS.spark}` }}
                          >
                            A/B
                          </span>
                          <span>
                            {(c.subject || "No subject")} / {(b?.subject || "No subject")}, winner by {t.winner_metric === "click_rate" ? "clicks" : "opens"}
                          </span>
                          <Link
                            to={`/app/services/spark_ab_tests?test=${t.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium hover:underline"
                            style={{ color: PRODUCT_COLORS.spark }}
                          >
                            Results
                          </Link>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3" data-tour="campaign-status">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${lifecycleBadgeClass(life)}`}>
                      {LIFECYCLE_WORDS[life]}
                    </span>
                    {note && <div className="mt-0.5 text-[11px] text-slate-500">{note}</div>}
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs" data-tour="campaign-in-journey" title={c.journeys?.length ? "A journey sends this campaign one person at a time" : undefined}>
                    {usedByText(c.journeys)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-md:hidden" data-tour="campaign-sent-count">{nums.sent.toLocaleString()}</td>
                  <td
                    className="px-4 py-3 text-slate-600"
                    data-tour="campaign-open-rate"
                    title={nums.tracked === 0 && nums.sent ? "These emails carried no open or click tracking, so opens cannot be known for them." : undefined}
                  >
                    {openRateText(nums)}
                  </td>
                  <td className="px-4 py-3 text-slate-600" data-tour="campaign-click-rate">{clickRateText(nums)}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs max-md:hidden">{nums.lastSentAt ? new Date(nums.lastSentAt).toLocaleDateString() : "—"}</td>
                </tr>
                );
              })}
              {loading && campaigns.length === 0 && (
                <tr data-tour="campaigns-loading">
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">Loading campaigns…</td>
                </tr>
              )}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                    No {tab} campaigns yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SparkCampaignComposerModal
        open={composerOpen}
        onClose={() => { setComposerOpen(false); setEditCampaignId(null); load(); }}
        onCreated={(id) => {
          // Remember the new draft's id so its row carries the walkthrough
          // hook. Deleting it clears the mark (the row is gone), and editing
          // an existing draft passes its own id, which is harmless.
          if (id) setJustCreatedId(id);
          setComposerOpen(false);
          setEditCampaignId(null);
          load();
        }}
        editCampaignId={editCampaignId}
      />

      <SparkCampaignWindow
        open={windowId != null}
        campaignId={windowId}
        onClose={() => setWindowId(null)}
        onEdit={(id) => { setWindowId(null); setEditCampaignId(id); setComposerOpen(true); }}
        onChanged={load}
      />
    </SparkPageShell>
  );
}
