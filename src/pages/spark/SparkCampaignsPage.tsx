import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HandoffHomeBar } from "../../components/myBrand/HandoffHomeBar";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useBreakpoint } from "../../hooks/useBreakpoint";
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
import { searchesAllStatuses } from "../../lib/campaignListView";
import { isSystemCampaign, rowNumbers, openedWords, clickedWords, appOriginOf, statusBadgeOf, loadAllCampaigns, type CampaignListRowData } from "../../lib/campaignListRow";
// Draft / Ready / Archived, Used by, and the campaign window (27 Oct 2026, D-CAMPAIGN-SENDS-DESIGN).
import { lifecycleOf, lifecycleBadgeClass, LIFECYCLE_WORDS, sendStateNote, usedByText } from "../../lib/campaignWindow";
import { SparkCampaignWindow } from "../../components/spark/SparkCampaignWindow";
import { brandColor } from "../../config/brand";
// The base list page (design decisions 28 Nov 2026, BASE-2/4/5/6/7/9): the same
// header, buttons, filters, table, sort, paging and empty card as OLIVER
// Invoices and STELLA Ledger.
import { Button, DataTable, EmptyState, FilterBar, FilterPills, Pager, PHONE_PAGE_SIZE, sortRows, type Column, type SortState } from "../../components/oliver/ui";
import {
  CAMPAIGN_STATUS_PILLS, CAMPAIGN_CHANNEL_PILLS, CAMPAIGN_PAGE_SIZE, LIFECYCLE_ORDER,
  campaignStatusCounts, filterCampaigns, lastSentSortValue, noCampaignsTitle, type CampaignStatusFilter,
  openingStatus, latestSendSummary,
} from "../../lib/campaignListView";
import { pageSlice, pinFirst } from "../../lib/paging";
import type { Lifecycle } from "../../lib/campaignWindow";
import type { RowNumbers } from "../../lib/campaignListRow";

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

/** A campaign as the list shows it: its numbers (both halves of a folded A/B test) and Draft / Ready / Archived. */
type CampaignRow = Campaign & { nums: RowNumbers; life: Lifecycle };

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
  // "Loading…" replaces the list on the FIRST read only. A reload after a save,
  // a delete or a status move keeps the list (and an open window) on screen
  // while it reads; it took the whole list away for a moment, which is what
  // the Self Guided reopen step tripped over (28 Nov 2026).
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [tab, setTab] = useState<"email" | "sms">("email");
  // Status pills, search, sort and paging (BASE-5/6/7, 28 Nov 2026).
  const [status, setStatus] = useState<CampaignStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const { isPhone } = useBreakpoint();
  useEffect(() => { setPage(1); }, [tab, status, search, sort]);
  const navigate = useNavigate();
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
    // A link that names a campaign opens THAT campaign: wait for the list, then a draft opens its
    // composer and a sent one its window (Codex 8 Dec: Home's Done yesterday link showed another draft).
    if (!loadedOnce) return;
    const row = campaigns.find((c) => c.id === id);
    if (row && lifecycleOf(row) !== "draft") {
      setWindowId(id);
    } else {
      setEditCampaignId(id);
      setComposerOpen(true);
    }
    const next = new URLSearchParams(params);
    next.delete("campaign");
    next.delete("open");
    setParams(next, { replace: true });
  }, [params, setParams, loadedOnce, campaigns]);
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
      // (7 Dec 2026, D-CAMPAIGNS-SLOW-OPEN). Not fatal: without them the list
      // shows every campaign as a plain row.
      const abReq = get<{ data: AbTestRow[] }>("/api/v1/ab-tests").catch(() => null);
      setCampaigns(await loadAllCampaigns<Campaign>(get));
      const ab = await abReq;
      setAbTests(ab?.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setLoadedOnce(true);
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
  const channelRows: CampaignRow[] = filtered.map((c) => {
    // The A row of a folded A/B test counts both halves.
    const t0 = abByA.get(c.id);
    const nums = rowNumbers(c, !!t0 && foldedB.has(Number(t0.variant_b_campaign_id)));
    // Draft / Ready / Archived: a campaign that went out (either half of its
    // A/B test) is never Draft.
    const life = lifecycleOf({ ...c, sent_count: nums.sent });
    return { ...c, nums, life };
  });
  // The pill counts follow the search box, as Invoices' do.
  const counts = campaignStatusCounts(filterCampaigns(channelRows, "all", search));
  // Typing in the search looks in EVERY status (Codex base-structure r2: a search under Sent missed the drafts); the pill the
  // owner picked stays, and "Searching all statuses" says so. Each row already shows its status.
  const searchingAll = searchesAllStatuses(search);
  const shownRows = filterCampaigns(channelRows, searchingAll ? "all" : status, search);
  // Opens on Sent when anything has been sent, so the newest sent campaign is the first row with no filter click
  // (Codex r3, 9 Dec 2026). Once, after the first read: a pill the owner picks afterwards stays.
  const openedOn = useRef(false);
  useEffect(() => {
    if (!loadedOnce || openedOn.current) return;
    openedOn.current = true;
    const first = openingStatus(campaignStatusCounts(channelRows));
    if (first !== "all") setStatus(first);
  }, [loadedOnce, channelRows]);
  // A draft made from the SMS tab as Email Basic (or the other way round) lives
  // on the other channel: the list moves there once, so the new row is on screen.
  const madeChannel = justCreatedId != null ? campaigns.find((c) => c.id === justCreatedId)?.type : undefined;
  const shownFor = useRef<number | null>(null);
  useEffect(() => {
    if (justCreatedId == null || !madeChannel || shownFor.current === justCreatedId) return;
    shownFor.current = justCreatedId;
    if (madeChannel !== tab) setTab(madeChannel);
  }, [justCreatedId, madeChannel, tab]);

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

  const openRow = (c: CampaignRow) => {
    if (c.life === "draft") { setEditCampaignId(c.id); setComposerOpen(true); }
    else setWindowId(c.id);
  };

  const columns: Column<CampaignRow>[] = [
    {
      key: "name", header: "Name", sortable: true, phone: "title",
      sortAccessor: (c) => (c.name || "").toLowerCase(),
      render: (c) => (
        <div>
          <span className="font-medium text-slate-900">{appOriginOf(c.name).name}</span>
          {appOriginOf(c.name).label && (
            <span className="ml-2 rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800" data-campaign-app-origin title="Saved here by your own AI app">{appOriginOf(c.name).label}</span>
          )}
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
        </div>
      ),
    },
    {
      key: "status", header: "Status", sortable: true, phone: "status",
      sortAccessor: (c) => LIFECYCLE_ORDER[c.life],
      render: (c) => {
        // A campaign that went out reads Sent with its day in the badge itself; Ready means ready to send (Codex 8 Dec).
        const badge = statusBadgeOf(c, sendStateNote(c));
        const note = badge.note;
        return (
          <span data-tour="campaign-status" className="inline-block">
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${badge.sent ? "bg-sky-100 text-sky-800" : lifecycleBadgeClass(c.life)}`} data-campaign-badge={badge.label}>
              {badge.label}
            </span>
            {note && <span className="mt-0.5 block text-[11px] text-slate-500">{note}</span>}
          </span>
        );
      },
    },
    {
      key: "usedBy", header: "Used by",
      render: (c) => (
        <span className="text-xs text-slate-600" data-tour="campaign-in-journey" title={c.journeys?.length ? "A journey sends this campaign one person at a time" : undefined}>
          {usedByText(c.journeys)}
        </span>
      ),
    },
    {
      key: "sent", header: "Sent to",
      render: ({ nums }) => <span data-tour="campaign-sent-count">{nums.sent.toLocaleString()}</span>,
    },
    {
      key: "open", header: "Open rate",
      render: ({ nums }) => (
        <span
          data-tour="campaign-open-rate"
          title={nums.tracked === 0 && nums.sent ? "These emails carried no open or click tracking, so opens cannot be known for them." : undefined}
        >
          {openedWords(nums)}
        </span>
      ),
    },
    {
      key: "click", header: "Click rate",
      render: ({ nums }) => <span data-tour="campaign-click-rate">{clickedWords(nums)}</span>,
    },
    {
      key: "lastSent", header: "Last sent", sortable: true,
      sortAccessor: (c) => lastSentSortValue(c.nums),
      render: ({ nums }) => <span className="text-xs text-slate-500">{nums.lastSentAt ? new Date(nums.lastSentAt).toLocaleDateString() : "—"}</span>,
    },
  ];
  // Sort every matching campaign, THEN cut the page: a header click sorts the whole list.
  // The draft just made comes first on page 1, whatever the sort (found on the
  // 28 Nov click-through: a new draft sorts after the sent campaigns, so with
  // pages of 25 it landed on page 2 and the Self Guided step "There it is: open
  // it back up" had no row to light; D-CAMPAIGNS-NEW-DRAFT-OFF-PAGE-1).
  // The Sent pill opens newest send first until a header is clicked.
  const effectiveSort: SortState = sort ?? (status === "sent" ? { key: "lastSent", direction: "desc" } : null);
  const sortedRows = pinFirst(sortRows(shownRows, columns, effectiveSort), (c) => c.id === justCreatedId);
  // D-PHONE390-CAMPAIGNS (29 Nov 2026): 25 cards a page ran to 8 screens at 390; a phone pages ten at a time.
  const perPage = isPhone ? PHONE_PAGE_SIZE : CAMPAIGN_PAGE_SIZE;
  const pageRows = pageSlice(sortedRows, page, perPage);

  const newCampaign = () => { setEditCampaignId(null); setComposerOpen(true); };

  // loading stays off the shell on purpose: the shell draws nothing else while loading, so the
  // chart and the usage banner only began their own calls once the list had come back
  // (7 Dec 2026, D-CAMPAIGNS-SLOW-OPEN). The list shows its own Loading line below.
  return (
    <SparkPageShell
      frame="base"
      title="Campaigns"
      subtitle="Email and SMS campaign management"
      error={error}
      loading={false}
      above={
        <ReportBar product="spark" detail={insightsPayload?.detail} reports={[
          { id: 'spark_campaigns', label: 'Campaign results' },
          { id: 'spark_send_times', label: 'Best send times' },
          { id: 'spark_bounce_domains', label: 'Bounces by domain' },
        ]} />
      }
      actions={
        <>
          {/* Templates is a campaign tool, not a top-level destination — the
              map moves it out of nav and opens it from here. Without this
              button, hiding the nav item would strand the library. */}
          <Button
            variant="secondary"
            data-tour="campaign-templates"
            onClick={() => navigate("/app/services/spark_templates")}
            title="Your saved email layouts"
          >
            Templates
          </Button>
          <Button variant="primary" data-tour="new-campaign" onClick={newCampaign} title="Start a new email or SMS campaign">
            + New campaign
          </Button>
        </>
      }
    >
      <SparkUsageCapacityBanner metric="emails" className="mb-3" />
      {/* AI hand-off batches (16 Nov 2026): ?batch=<id> from the Needs you card shows that batch's email drafts here. */}
      <HandoffHomeBar home="email_campaign" onOpen={(id) => { const n = Number(id); if (Number.isFinite(n)) { setEditCampaignId(n); setComposerOpen(true); } }} />

      {/* Email / SMS first, then the status pills with counts, search on the right. */}
      <FilterBar
        leading={<FilterPills pills={CAMPAIGN_CHANNEL_PILLS} active={tab} onChange={(k) => setTab(k as "email" | "sms")} dataTour="campaign-list-channel" />}
        pills={CAMPAIGN_STATUS_PILLS.map((p) => ({ ...p, count: counts[p.key] }))}
        activePill={status}
        onPillChange={(k) => setStatus(k as CampaignStatusFilter)}
        pillsDataTour="campaign-status-pills"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name or subject…"
        searchDataTour="campaign-search"
      />

      {!loadedOnce && !error ? (
        <div className="px-4 py-8 text-center text-sm text-slate-400" data-tour="campaigns-loading">Loading campaigns…</div>
      ) : channelRows.length === 0 ? (
        <EmptyState
          title={noCampaignsTitle(tab)}
          description="A campaign is one message to a group of people: write it, then send it now or at a time you pick."
          action={<Button variant="primary" onClick={newCampaign}>+ New campaign</Button>}
        />
      ) : (
        <>
          {searchingAll && <div className="mb-2 text-xs font-medium text-slate-600" data-campaign-search-all role="status">Searching all statuses</div>}
          {status === "sent" && !searchingAll && (() => {
            const latest = latestSendSummary(channelRows);
            const target = latest?.id != null ? channelRows.find((c) => c.id === latest.id) : null;
            return latest ? (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950" data-latest-send>
                <span>{latest.text}</span>
                {target && <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" data-latest-send-open onClick={() => openRow(target)}>Open its totals</button>}
              </div>
            ) : null;
          })()}
          <DataTable
            rows={pageRows}
            columns={columns}
            rowKey={(c) => String(c.id)}
            onRowClick={openRow}
            sort={effectiveSort}
            onSortChange={setSort}
            emptyMessage="No campaigns match these filters."
            rowAttrs={(c) => ({
              // Walkthrough hook: ONLY the draft this session just created.
              // Not "the first draft" (which could be someone else's work)
              // and not name-matched (which broke when the user typed their
              // own name). If the save failed there's no marked row, so the
              // runner stops rather than pointing at the wrong campaign.
              "data-tour": c.status === "draft" && c.id === justCreatedId ? "campaign-open" : undefined,
              // Any campaign's row, for the Tour's "A send bigger than what is left today" stop (D-TOUR768-CRM-STOP191).
              "data-campaign-row": c.status,
              title: c.life === "draft" ? "Open to edit + send" : "Open to see its sends, what went out and its revisions",
            })}
          />
          <Pager
            page={page}
            total={sortedRows.length}
            perPage={perPage}
            onPage={setPage}
            prevTitle="The campaigns before these"
            nextTitle="The next campaigns"
            testId="campaign-pager"
          />
        </>
      )}

      {/* The chart sits BELOW the list (Codex r3, 9 Dec 2026): who opened comes first, the Campaign performance
          chart is context. It is still BASE-17's chart, from the IA Insights Trends engine (date toggles, the
          four totals, "View full report"). compact: this page exists to work
          the campaign LIST; the chart is context. */}
      <div style={{ marginBottom: 14 }} data-tour="campaign-performance">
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
      </div>

      <SparkCampaignComposerModal
        open={composerOpen}
        onClose={() => { setComposerOpen(false); setEditCampaignId(null); load(); }}
        onCreated={(id) => {
          // Remember the new draft's id so its row carries the walkthrough
          // hook. Deleting it clears the mark (the row is gone), and editing
          // an existing draft passes its own id, which is harmless.
          if (id) {
            setJustCreatedId(id);
            // Nothing may hide it: every status, no search, page 1, its own channel.
            setStatus("all");
            setSearch("");
            setPage(1);
          }
          setComposerOpen(false);
          setEditCampaignId(null);
          load();
        }}
        // Deleted: its row goes at once (the list kept it on screen until it had
        // read every page again, 28 Nov 2026 click-through).
        onDeleted={(id) => setCampaigns((prev) => prev.filter((c) => c.id !== id))}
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
