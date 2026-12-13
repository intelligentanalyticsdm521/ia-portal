import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ArrowUpRight } from "lucide-react";
import { useAppState } from "../../app/AppState";
import { useEnabledServices } from "../../hooks/useEnabledServices";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useSparkApi } from "../../hooks/useSparkApi";
import { Sparkline } from "../../components/iainsights/Sparkline";
import { useArionInsightsRead } from "../../hooks/useArionInsightsPayload";
import { useProductInsightsPayload } from "../../hooks/useProductInsightsPayload";
import { GetStartedCard } from "../../components/command/GetStartedCard";
import { UnifiedSetupCard } from "../../components/command/UnifiedSetupCard";
// Onboarding V3 Phase 3 — personalized "do your first X" task list. NEW
// surface; co-exists with UnifiedSetupCard (F-87/F-124) and GetStartedCard
// (v7.0) per Brandon's "don't break existing banners" rule.
import { WalkthroughPanel } from "../../components/walkthroughs/WalkthroughPanel";
import { BRAND } from "../../config/brand";
import { money2 } from "../../lib/oliverDashboard";
import { noScoreNeeds, noScoreWhy } from "../../lib/noScoreWhy";
import { businessPulseFor } from "../../analytics/insightsData";
import { useStellaScore } from "../../hooks/useStellaScore";
import { basisNote } from "../../lib/stellaPeriod";
import { homeQuotesWaitingLabel } from "../../lib/oliver/phoneRows";

// Each card pulls one piece of data; failures degrade gracefully (card shows "—").
interface OliverDashboardToday {
  jobs_today: number;
  jobs_done_today: number;
  revenue_today: number;
  open_requests: number;
  overdue_invoices: number;
  overdue_amount: number;
  disputes_open: number;
  revenue_this_week: number;
  revenue_last_week: number;
}
interface OliverDashboardStats {
  activeJobs: number;
  revenue: number;        // month-to-date
  openInvoices: number;
  workers: number;
}
// 8 Dec 2026 (Codex): Home showed late invoices and requests but not drafts or the total owed.
interface OliverBillingFacts { outstanding: number; draft_count: number; open_count: number }
interface SparkNpsSummary { nps: number; total: number; }
interface SparkGrowth { growth_velocity_score: number; new_contacts: number; deals_won: number; }

export function CommandDashboard() {
  const { activeTenantId } = useAppState();
  const { enabledServices } = useEnabledServices();
  const oliver = useOliverApi();
  const spark = useSparkApi();

  const hasOliver = enabledServices.has("oliver_dashboard") || enabledServices.has("oliver_jobs");
  const hasSpark = enabledServices.has("spark_overview") || enabledServices.has("spark_contacts");

  const [oliverToday, setOliverToday] = useState<OliverDashboardToday | null>(null);
  const [oliverStats, setOliverStats] = useState<OliverDashboardStats | null>(null);
  const [oliverBilling, setOliverBilling] = useState<OliverBillingFacts | null>(null);
  const [sparkNps, setSparkNps] = useState<SparkNpsSummary | null>(null);
  const [sparkGrowth, setSparkGrowth] = useState<SparkGrowth | null>(null);
  // Distinguishes 'still loading' from 'we asked and it failed'. Without it a
  // dead feed shows 'Loading focus items…' forever.
  const [oliverFailed, setOliverFailed] = useState(false);

  // 15 Nov 2026 (Command Center load review): the four figure calls run side by
  // side instead of one after another (they waited on each other: about 3 s for
  // /dashboard/today before the rest even started). Same calls, same cards.
  const load = useCallback(async () => {
    const jobs: Promise<void>[] = [];
    if (hasOliver && oliver.ready) {
      // 2026-09-01 — DOUBLE UNWRAP. lib/oliverApi already strips the
      // { data: ... } envelope, so reading `.data` on the result was always
      // undefined: every OLIVER card on this dashboard rendered "—", and
      // Today's focus rendered NOTHING AT ALL (its all-clear line requires
      // oliverToday to be truthy, and its loading line requires both feeds to
      // be null — with spark loading and oliver undefined, neither branch
      // matched). That is the "there are no focus items" report.
      // sparkApi below deliberately does NOT unwrap, so `.data` is correct there.
      jobs.push((async () => {
        try { setOliverToday(await oliver.get<OliverDashboardToday>("/dashboard/today")); }
        catch (e) { console.warn("[CommandDashboard] /dashboard/today failed:", e); setOliverFailed(true); }
      })());
      jobs.push((async () => {
        try { setOliverStats(await oliver.get<OliverDashboardStats>("/dashboard/stats")); }
        catch (e) { console.warn("[CommandDashboard] /dashboard/stats failed:", e); }
      })());
    }
    if (hasOliver && oliver.ready) {
      jobs.push((async () => {
        try { setOliverBilling(await oliver.get<OliverBillingFacts>("/overview/billing")); }
        catch (e) { console.warn("[CommandDashboard] /overview/billing failed:", e); }
      })());
    }
    if (hasSpark && spark.ready) {
      jobs.push((async () => {
        try {
          const r = await spark.get<{ data: { nps: number; total: number } }>("/api/v1/nps/summary?days=30");
          setSparkNps(r.data);
        } catch { /* skip */ }
      })());
      jobs.push((async () => {
        try {
          const r = await spark.get<{ data: SparkGrowth }>("/api/v1/insights/growth-velocity?days=30");
          setSparkGrowth(r.data);
        } catch { /* skip */ }
      })());
    }
    await Promise.all(jobs);
  }, [oliver, spark, hasOliver, hasSpark]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="contents md:flex md:flex-col md:gap-4">
      {/* Onboarding — ONE unified card opens the unified ClientTenantModal.
          Replaces the three legacy per-product setup cards. */}
      <UnifiedSetupCard />

      {/* v7.0 — Get Started checklist (moved here from per-product Trends pages). */}
      <GetStartedCard />

      {/* Onboarding V3 Phase 3 — personalized "do your first X" task list. */}
      <WalkthroughPanel variant="dashboard" />

      {/* Codex phone round 2 (9 Dec 2026): the four OLIVER measures (late invoices, new requests, drafts, what
          customers owe) sat under the setup cards, the Walkthrough panel and the Insights strip. On a phone only,
          the card grid comes right under the greeting (order -1; the page is a column on a phone and its
          root lets these children join it); from md up it stays where it was (md:order-none). */}
      <div data-home-oliver-cards className="order-[-1] grid grid-cols-2 gap-3 md:order-none md:grid-cols-3 lg:grid-cols-4">
        {/* OLIVER cards */}
        {hasOliver && (
          <>
            <Card label="Jobs today" value={oliverToday?.jobs_today ?? "—"} accent="blue" href="/app/services/oliver_job_board" />
            <Card phoneFirst label="Overdue invoices" hint={oliverToday?.overdue_invoices ? `${money2(oliverToday.overdue_amount)} past due` : undefined} value={oliverToday?.overdue_invoices ?? "—"} accent={oliverToday?.overdue_invoices ? "rose" : "gray"} href="/app/services/oliver_invoices?filter=unpaid" />
            <Card phoneFirst label="Open service requests" value={oliverToday?.open_requests ?? "—"} accent="amber" href="/app/services/oliver_service_requests" />
            <Card phoneFirst label="Draft invoices" value={oliverBilling?.draft_count ?? "-"} accent={oliverBilling?.draft_count ? "amber" : "gray"} href="/app/services/oliver_invoices?filter=draft" />
            <Card phoneFirst label="Customers owe you" hint={oliverBilling?.outstanding ? "all unpaid, late or not" : undefined} value={oliverBilling ? money2(oliverBilling.outstanding) : "-"} accent={oliverBilling?.outstanding ? "rose" : "gray"} href="/app/services/oliver_invoices?view=chase" />
            <Card label="Disputes open" value={oliverToday?.disputes_open ?? "—"} accent={oliverToday?.disputes_open ? "rose" : "gray"} href="/app/services/oliver_disputes" />
            <Card label="Active jobs" value={oliverStats?.activeJobs ?? "—"} href="/app/services/oliver_job_board?view=list&status=scheduled" />
            <Card label="Revenue today" value={oliverToday ? `$${Number(oliverToday.revenue_today).toLocaleString()}` : "—"} accent="emerald" href="/app/services/oliver_billing_overview" />
            <Card label="MTD revenue" value={oliverStats ? `$${Number(oliverStats.revenue).toLocaleString()}` : "—"} accent="emerald" href="/app/services/oliver_billing_overview" />
            <Card label="Workers active" value={oliverStats?.workers ?? "—"} accent="blue" href="/app/services/oliver_workers" />
          </>
        )}
        {/* SPARK cards */}
        {hasSpark && (
          <>
            <Card label="Velocity score" value={sparkGrowth?.growth_velocity_score ?? "—"} accent="emerald" href="/app/services/spark_insights" />
            <Card label="New contacts (30d)" value={sparkGrowth?.new_contacts ?? "—"} accent="blue" href="/app/services/spark_contacts" />
            <Card label="Deals won (30d)" value={sparkGrowth?.deals_won ?? "—"} accent="emerald" href="/app/services/spark_deals" />
            <Card label="NPS (30d)" value={sparkNps?.nps != null ? sparkNps.nps : "—"} accent={sparkNps && sparkNps.nps >= 50 ? "emerald" : sparkNps && sparkNps.nps < 0 ? "rose" : "amber"} href="/app/services/spark_nps" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="iadm-card">
          <div className="iadm-card-body">
            <h3 className="text-base font-semibold">Quick actions</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {hasOliver && <Link to="/app/services/oliver_job_board?new=job" className="px-3 py-2 border rounded-md hover:bg-gray-50">+ New job</Link>}
              {hasOliver && <Link to="/app/services/oliver_proposals" className="px-3 py-2 border rounded-md hover:bg-gray-50">+ New proposal</Link>}
              {hasSpark && <Link to="/app/services/spark_campaigns?new=1" className="px-3 py-2 border rounded-md hover:bg-gray-50">+ New campaign</Link>}
              {hasSpark && <Link to="/app/services/spark_deals?new=1" className="px-3 py-2 border rounded-md hover:bg-gray-50" data-testid="home-new-deal">+ New deal</Link>}
              {hasSpark && <Link to="/app/services/spark_newsletter" className="px-3 py-2 border rounded-md hover:bg-gray-50">+ Newsletter issue</Link>}
            </div>
          </div>
        </div>

        <div className="iadm-card">
          <div className="iadm-card-body">
            <h3 className="text-base font-semibold">Today's focus</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              {oliverToday?.overdue_invoices ? <li>💰 {oliverToday.overdue_invoices} overdue invoices ({money2(oliverToday.overdue_amount)}): send reminders.</li> : null}
              {oliverToday?.overdue_invoices && oliverBilling ? <li data-owed-vs-late className="text-gray-600">{owedVsLateLine(oliverBilling.outstanding, oliverToday.overdue_amount)}</li> : null}
              {oliverToday?.open_requests ? <li>📋 {oliverToday.open_requests} new service requests waiting: respond before they go cold.</li> : null}
              {oliverBilling?.draft_count ? <li>📝 {oliverBilling.draft_count} draft invoice{oliverBilling.draft_count === 1 ? "" : "s"} not sent yet: review and send.</li> : null}
              {oliverToday?.disputes_open ? <li>⚠ {oliverToday.disputes_open} Stripe disputes need response.</li> : null}
              {sparkGrowth?.new_contacts === 0 ? <li>👥 No new contacts in 30 days: capture forms may need attention.</li> : null}
              {sparkNps && sparkNps.nps < 0 ? <li>🔴 NPS is negative: talk to a detractor today.</li> : null}
              {!oliverToday && !sparkGrowth && !oliverFailed && <li className="text-gray-500">Loading focus items…</li>}
              {oliverFailed && !oliverToday && <li className="text-amber-700">Couldn&apos;t load today&apos;s OLIVER figures: the rest of this page is still accurate.</li>}
              {(oliverToday || sparkGrowth)
                && !oliverToday?.overdue_invoices && !oliverToday?.open_requests && !oliverToday?.disputes_open
                && !(sparkGrowth && sparkGrowth.new_contacts === 0)
                && (!sparkNps || sparkNps.nps >= 0)
                && <li className="text-emerald-700">✅ No critical signals: keep going.</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Codex phone round 2 (9 Dec 2026, trust 2): Home said 15 overdue invoices ($8,750.28) next to Customers owe you
 *  $13,151.19 and never said why they differ. One plain line: the card's own words, both totals to the cent. */
/** The four invoicing numbers that need the owner, each with the list it opens. PURE. */
export function invoicingStripItems(
  today: { overdue_invoices?: number; overdue_amount?: number; open_requests?: number } | null | undefined,
  billing: { outstanding?: number; draft_count?: number } | null | undefined,
  reads: { today: MoneyRead; billing: MoneyRead } = { today: "done", billing: "done" },
): Array<{ key: string; label: string; value: string; hint?: string; href: string; hot: boolean }> {
  // A number still being read shows "…", never "-" (Codex live grade r4, 13 Dec 2026).
  const blank = (r: MoneyRead) => (r === "reading" ? "…" : "-");
  const n = (v: number | undefined, r: MoneyRead) => (v == null ? blank(r) : String(v));
  return [
    { key: "owed", label: "Owed", value: billing ? money2(billing.outstanding) : blank(reads.billing), href: "/app/services/oliver_invoices?view=chase", hot: !!billing?.outstanding },
    { key: "late", label: "Late", value: n(today?.overdue_invoices, reads.today), hint: today?.overdue_invoices ? `${money2(today.overdue_amount)} past due` : undefined, href: "/app/services/oliver_invoices?filter=unpaid", hot: !!today?.overdue_invoices },
    { key: "to-send", label: "To send", value: n(billing?.draft_count, reads.billing), hint: "draft invoices", href: "/app/services/oliver_invoices?filter=draft", hot: !!billing?.draft_count },
    { key: "requests", label: "Requests", value: n(today?.open_requests, reads.today), hint: "waiting for an answer", href: "/app/services/oliver_service_requests", hot: !!today?.open_requests },
  ];
}

export type MoneyRead = "reading" | "done" | "failed";
/** How long At a glance waits on a read before saying it could not be read (UAT click 13 Dec 2026: with OLIVER's UAT
 *  server hung, the money and OLIVER/Pulse/ARGUS chips showed "…" for minutes; these clients have no timeout). */
export const GLANCE_READ_DEADLINE_MS = 25_000;
/** Said under the money numbers when a read failed (Codex live grade r4, 13 Dec 2026): never a silent "-". PURE. */
export function moneyUnreadWords(reads: { today: MoneyRead; billing: MoneyRead }): string | null {
  const lost = [reads.billing === "failed" && "Owed and To send", reads.today === "failed" && "Late and Requests"].filter(Boolean) as string[];
  if (!lost.length) return null;
  return `${lost.join(" and ")} could not be read. Reload the page to read ${lost.length > 1 ? "them" : "it"} again.`;
}

/** Codex phone r10 (layout 3): the two money jumps at the very top of Home on a phone. PURE. */
export function phoneMoneyLinks(
  today: { overdue_invoices?: number; overdue_amount?: number } | null | undefined,
  billing: { outstanding?: number } | null | undefined,
): Array<{ key: "overdue" | "chase" | "quotes"; label: string; href: string; hot: boolean }> {
  const n = today?.overdue_invoices;
  return [
    { key: "overdue", label: n == null ? "Overdue invoices" : `Overdue invoices: ${n}${n ? ` · ${money2(today?.overdue_amount)}` : ""}`, href: "/app/services/oliver_invoices?filter=unpaid", hot: !!n },
    { key: "chase", label: billing ? `Who to chase: ${money2(billing.outstanding)} owed` : "Who to chase", href: "/app/services/oliver_invoices?view=chase", hot: !!billing?.outstanding },
    { key: "quotes", label: homeQuotesWaitingLabel(null), href: "/app/services/oliver_quotes?status=waiting", hot: false },
  ];
}

/** Codex phone round 2 (9 Dec 2026): one plain line saying why owed and late differ, both totals to the cent. */
export function owedVsLateLine(owed: number | null | undefined, late: number | null | undefined): string {
  return `${money2(owed)} owed in all; ${money2(late)} of it is past due.`;
}

function Card({ label, value, accent = "gray", href, hint, phoneFirst }: { label: string; value: string | number; accent?: "gray" | "emerald" | "amber" | "rose" | "blue"; href: string; hint?: string; phoneFirst?: boolean }) {
  const colors: Record<string, string> = {
    emerald: "text-emerald-600",
    amber: "text-amber-600",
    rose: "text-rose-600",
    blue: "text-blue-600",
    gray: "text-gray-900",
  };
  return (
    <Link to={href} className={`iadm-card hover:bg-gray-50 transition-colors${phoneFirst ? " order-[-1] md:order-none" : ""}`}>
      <div className="iadm-card-body p-3">
        <div className="text-xs uppercase text-gray-500">{label}</div>
        <div className={`text-2xl font-semibold mt-1 ${colors[accent]}`}>{value}</div>
        {hint ? <div className="mt-0.5 text-[11px] text-gray-500">{hint}</div> : null}
      </div>
    </Link>
  );
}

// ─ Codex rest r5 (product-scores-agree): ONE "At a glance" row under the greeting ──────────────────────────────
// The product score chips (each linking to its Insights) and the invoicing numbers that need the owner, in one
// card. It is a row on a wide screen and wraps to a column on a narrow one; nothing is pinned over anything.
export interface ScoreChip { key: string; label: string; score: number | null; href: string; why: string | null; basis?: string; reading?: boolean; failed?: boolean; notOnPlan?: boolean }
/** A chip whose read failed: how much data exists is not known, so it never says "Needs a month of …". */
export const SCORE_UNREAD_WORDS = "Could not be read";
/** A product the business's plan does not include (its API answers 403): never "Needs a month of …". */
export const SCORE_NOT_ON_PLAN_WORDS = "Not on your plan";

/** The score chips, in the order Home has always shown them. PURE: the roll-up's numbers in, the chips out. */
export function scoreChips(
  pulse: { pulse: number | null; components: Record<"arion" | "spark" | "oliver" | "argus", number | null> } | null,
  stella: { show: boolean; score: number | null; basis?: string; reading?: boolean } = { show: false, score: null },
  reading: ReadonlySet<string> = new Set(),
  failed: ReadonlySet<string> = new Set(),
  notOnPlan: ReadonlySet<string> = new Set(),
): ScoreChip[] {
  const c = pulse?.components;
  // A chip whose numbers are still being read says nothing yet: "Needs a month of numbers" is a claim, only made once
  // the read is done (UAT click 13 Dec 2026: every chip said it while loading, then showed 56-73).
  const chip = (key: string, label: string, score: number | null | undefined, href: string): ScoreChip => {
    // A roll-up (Pulse, ARGUS) with a source still reading or failed shows no number either: a number from part of
    // its sources would look whole (Codex live grade r3, 13 Dec 2026).
    const busy = reading.has(key) || (key === "stella" && score == null && !!stella.reading);
    const lost = !busy && failed.has(key);
    const shown = busy || lost ? null : score ?? null;
    const off = shown == null && !busy && !lost && notOnPlan.has(key);
    const why = shown != null || busy ? null : lost ? `${label}'s numbers could not be read. Reload the page to read them again.` : off ? `${label} is not on this business's plan, so it has no score.` : noScoreWhy(key);
    return { key, label, score: shown, href, why, ...(busy ? { reading: true } : {}), ...(lost ? { failed: true } : {}), ...(off ? { notOnPlan: true } : {}) };
  };
  return [
    chip("pulse", "Pulse", pulse?.pulse, "/app/services/argus_health"),
    chip("arion", "ARION", c?.arion, "/app/services/arion_ia_insights_health"),
    chip("spark", "SPARK", c?.spark, "/app/services/spark_ia_insights_health"),
    chip("oliver", "OLIVER", c?.oliver, "/app/services/oliver_ia_insights_health"),
    ...(stella.show ? [{ ...chip("stella", "STELLA", stella.score, "/app/services/stella_ia_insights_trends"), basis: basisNote(stella.basis) }] : []),
    chip("argus", "ARGUS", c?.argus, "/app/services/argus_health"),
  ];
}

function scoreColor(s: number | null): string {
  if (s == null) return "#94A3B8";
  if (s >= 70) return "#16A34A";
  if (s >= 50) return "#CA8A04";
  return "#DC2626";
}

/** The same client-side roll-up the Health pages compute, so a chip can never disagree with the page it links to. */
function useHomePulse() {
  const { activeTenantId } = useAppState();
  const arion = useArionInsightsRead();
  const arionPayload = arion.payload;
  const spark = useProductInsightsPayload("spark");
  const oliver = useProductInsightsPayload("oliver");
  const sparkPayload = spark.payload;
  const oliverPayload = oliver.payload;
  // Past the deadline, a read still pending counts as failed (these clients have no timeout of their own).
  const [late, setLate] = useState(false);
  useEffect(() => {
    setLate(false);
    const t = setTimeout(() => setLate(true), GLANCE_READ_DEADLINE_MS);
    return () => clearTimeout(t);
  }, [activeTenantId]);
  const pending = useMemo(() => {
    const r = new Set<string>();
    if (!arion.done) r.add("arion");
    if (spark.status === "loading") r.add("spark");
    if (oliver.status === "loading") r.add("oliver");
    return r;
  }, [arion.done, spark.status, oliver.status]);
  const reading = useMemo(() => {
    const r = new Set<string>(late ? [] : pending);
    // Pulse and ARGUS roll up the three: still reading while any of them is.
    if (r.size) { r.add("pulse"); r.add("argus"); }
    return r;
  }, [late, pending]);
  // 403 from a product's insights read: that product is not on the plan, an answer (not a failed read).
  const sparkOff = spark.status === "error" && (spark.error as { status?: number } | null)?.status === 403;
  const oliverOff = oliver.status === "error" && (oliver.error as { status?: number } | null)?.status === 403;
  const failed = useMemo(() => {
    const f = new Set<string>(late ? pending : []);
    if (arion.failed) f.add("arion");
    if (spark.status === "error" && !sparkOff) f.add("spark");
    if (oliver.status === "error" && !oliverOff) f.add("oliver");
    if (f.size) { f.add("pulse"); f.add("argus"); }
    return f;
  }, [arion.failed, spark.status, oliver.status, sparkOff, oliverOff, late, pending]);
  const notOnPlan = useMemo(() => {
    const n = new Set<string>();
    if (arion.notOnPlan) n.add("arion");
    if (sparkOff) n.add("spark");
    if (oliverOff) n.add("oliver");
    return n;
  }, [arion.notOnPlan, sparkOff, oliverOff]);
  return useMemo(() => {
    if (!activeTenantId) return null;
    const bp = businessPulseFor(activeTenantId, { arionPayload, sparkPayload, oliverPayload });
    return { pulse: bp.pulse, components: { arion: bp.components.arion, spark: bp.components.spark, oliver: bp.components.oliver, argus: bp.argus.score }, reading, failed, notOnPlan, late };
  }, [activeTenantId, arionPayload, sparkPayload, oliverPayload, reading, failed, notOnPlan, late]);
}

export function HomeAtAGlance() {
  const { enabledServices } = useEnabledServices();
  const oliver = useOliverApi();
  const pulse = useHomePulse();
  const hasOliver = enabledServices.has("oliver_dashboard") || enabledServices.has("oliver_jobs");
  const [today, setToday] = useState<OliverDashboardToday | null>(null);
  const [billing, setBilling] = useState<OliverBillingFacts | null>(null);
  const [reads, setReads] = useState<{ today: MoneyRead; billing: MoneyRead }>({ today: "reading", billing: "reading" });
  // The business the money is read for: a switch reads again and drops the last business's answers (Codex r7).
  const { activeTenantId: moneyBusiness } = useAppState();
  // Whose money is held: on the first render after a switch the held totals belong to the last business, so they are
  // not shown until this business's read has started (Codex r8).
  const [moneyFor, setMoneyFor] = useState<string | null>(null);
  useEffect(() => {
    if (!hasOliver || !oliver.ready) return;
    // A repeat read starts empty: the last read's totals never sit next to "reading" or "could not be read" (Codex r5).
    setToday(null);
    setBilling(null);
    setReads({ today: "reading", billing: "reading" });
    setMoneyFor(moneyBusiness ?? null);
    // Only this read's answers count (a superseded read never writes), and past the deadline a read still pending says
    // it could not be read, while a late answer still fills in (Codex live grade r6).
    let live = true;
    const timer = setTimeout(() => {
      if (live) setReads((r) => ({ today: r.today === "reading" ? "failed" : r.today, billing: r.billing === "reading" ? "failed" : r.billing }));
    }, GLANCE_READ_DEADLINE_MS);
    void oliver.get<OliverDashboardToday>("/dashboard/today").then(
      (t) => { if (live) { setToday(t); setReads((r) => ({ ...r, today: "done" })); } },
      () => { if (live) setReads((r) => ({ ...r, today: "failed" })); });
    void oliver.get<OliverBillingFacts>("/overview/billing").then(
      (b) => { if (live) { setBilling(b); setReads((r) => ({ ...r, billing: "done" })); } },
      () => { if (live) setReads((r) => ({ ...r, billing: "failed" })); });
    return () => { live = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasOliver, oliver.ready, moneyBusiness]);
  const ownMoney = moneyFor === (moneyBusiness ?? null);
  const shownToday = ownMoney ? today : null;
  const shownBilling = ownMoney ? billing : null;
  const shownReads: { today: MoneyRead; billing: MoneyRead } = ownMoney ? reads : { today: "reading", billing: "reading" };
  const hasStella = enabledServices.has("stella_dashboard") || enabledServices.has("stella_ledger");
  // STELLA's own score, the one its Insights hero and Automations & Integrations > Insights > Score by product show (one source: useStellaScore).
  const stellaScore = useStellaScore(hasStella);
  const chips = scoreChips(pulse, { show: hasStella, score: stellaScore.score, basis: stellaScore.basis, reading: stellaScore.reading && !pulse?.late }, pulse?.reading,
    pulse?.late && stellaScore.reading ? new Set([...(pulse?.failed ?? []), "stella"]) : pulse?.failed, pulse?.notOnPlan);
  return (
    <div data-home-at-a-glance className="order-[-2] iadm-card md:order-none" role="group" aria-label="At a glance">
      <div className="iadm-card-body flex flex-col gap-2 py-2.5 lg:flex-row lg:items-center lg:gap-6">
        {hasOliver && (
          <div className="order-first grid gap-2 md:hidden" data-home-phone-money>
            {phoneMoneyLinks(shownToday, shownBilling).map((l) => (
              <Link key={l.key} to={l.href} data-home-phone-money-link={l.key}
                className={`flex min-h-[44px] items-center rounded-lg border px-3 text-sm font-semibold no-underline ${l.hot ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-800"}`}>
                {l.label}
              </Link>
            ))}
          </div>
        )}
        <span className="text-xs font-semibold uppercase text-gray-500 max-md:order-3">At a glance</span>
        <div className="flex flex-wrap items-center gap-2 max-md:order-4" data-home-score-chips aria-label="Product scores">
          {chips.map((c) => (
            <Link key={c.key} to={c.href} data-home-score-chip={c.key} title={c.why || (c.basis ? `STELLA score on the ${c.basis}, the one STELLA Insights shows` : undefined)}
              className="inline-flex items-baseline gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs no-underline hover:bg-slate-50">
              <span className="font-semibold text-slate-600">{c.label}</span>
              <span className="text-sm font-bold tabular-nums" style={{ color: scoreColor(c.score) }}>{c.score ?? (c.reading ? "…" : "-")}</span>
              {c.score == null && !c.reading && <span className={`text-[10px] ${c.failed ? "text-amber-800" : "text-slate-500"}`}>{c.failed ? SCORE_UNREAD_WORDS : c.notOnPlan ? SCORE_NOT_ON_PLAN_WORDS : noScoreNeeds(c.key)}</span>}
              {c.basis && c.score != null && <span className="text-[10px] text-slate-500" data-home-chip-basis>{c.basis}</span>}
            </Link>
          ))}
        </div>
        {hasOliver && (
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 max-md:order-2" data-home-invoicing-strip role="group" aria-label="What needs you today">
            {invoicingStripItems(shownToday, shownBilling, shownReads).map((i) => (
              <Link key={i.key} to={i.href} data-home-strip-item={i.key} className="flex items-baseline gap-1.5 no-underline hover:underline">
                <span className={`text-base font-semibold ${i.hot ? "text-rose-600" : "text-gray-900"}`}>{i.value}</span>
                <span className="text-sm text-gray-700">{i.label}</span>
                {i.hint && <span className="text-xs text-gray-500">{i.hint}</span>}
              </Link>
            ))}
            {moneyUnreadWords(shownReads) && <p className="w-full text-xs text-amber-800" data-home-money-unread>{moneyUnreadWords(shownReads)}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
