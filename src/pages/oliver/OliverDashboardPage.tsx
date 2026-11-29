// OLIVER > Dashboard.
//
// 28 Nov 2026 (design decisions RR-o1.1 to o1.3, DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28;
// mockup walks/MOCKUP_READINESS_REDESIGNS_2026-11.html screen o1): the 13 stacked sections are
// kept, moved under tabs (Brandon 20 Nov: "buttons/tabs switch panes, no long scrolls").
//   On top     the header (a "Trend score" chip that opens Insights, Invoices, Open job board),
//              the three numbers (Customers owe you, Late, Today) and Do today.
//   Today      the Today card (headline, today's schedule, collected today, last 7 days), today's
//              jobs, new service requests. Opens first.
//   This week  Weekly Glance, Upcoming jobs.
//   Money      the full Insights strip (Trend score, sparkline, Open Insights, Open ARGUS), the four
//              tiles, Customers in arrears, Recent payments, Upcoming subscriptions.
//   Activity   Recent activity, Workflows for your office.
//   Set up (n) Set up payments, Moving from QuickBooks?, Suggested next steps, Finish your Stripe
//              setup. The tab goes away when nothing is left.
// Gate D: test/oliver-designs-1128.test.mjs lists every section of the page before this change and
// fails while one has no home.
import { Component, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ResponsiveContainer, AreaChart, Area, Tooltip,
} from "recharts";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useOliverLocations } from "../../hooks/useOliverLocations";
import { withLocation } from "../../lib/oliverLocations";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useProductInsightsPayload } from "../../hooks/useProductInsightsPayload";
import { oliverTrendScore } from "../../analytics/healthSummary";
import { useFlowsApi } from "../../hooks/useFlows";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { PageHeader, Button, StatusBadge, KPICard, NumberRow } from "../../components/oliver/ui";
import {
  dashTabs, pickDashTab, setupCount as countSetup, money2, todayNumber, isLocalToday,
  doTodayRows, DO_TODAY_EMPTY, glanceCount, glanceWeekWords, isBookingRequest, type DashTab,
} from "../../lib/oliverDashboard";
import { EngagementAlertCallout } from "../../components/insights/EngagementAlertCallout";
import { Sparkline } from "../../components/iainsights/Sparkline";
// OliverSetupCard removed 2026-06-17 — single onboarding nag lives on
// Command Center (UnifiedSetupCard). Don't add it back here.
import { SetupHints, visibleHints, type SetupHint } from "../../components/SetupHints";
import { MoveFromQuickBooksLine } from "../../components/MoveFromQuickBooksLine";
import { useHasStella } from "../../hooks/useHasStella";
import { ProductWorkflowsLink } from "../../components/flows/ProductWorkflowsLink";
import { PRODUCT_WORKFLOWS_LINKS } from "../../components/flows/productWorkflowsLinks";
import { Sparkles, ArrowUpRight, Calendar as CalendarIcon, Users as UsersIcon, Globe, Zap, MessageSquare } from "lucide-react";
import { CalendarModal } from "../../components/oliver/customer/CalendarModal";
import { jobColor, factsFromScheduleEvent } from "../../oliver/jobStatusColors";
import { CustomerModal } from "../../components/oliver/customer/CustomerModal";
// F-Stripe-Client-Side (2026-06-23) — dual-path Stripe Connect picker.
// Shown above all other dashboard content when the tenant hasn't yet
// connected Stripe (charges_enabled !== true). Replaces the founder
// wizard step: clients pick their own path inside their own portal.
import { SetupPaymentsCard } from "../../oliver/components/SetupPaymentsCard";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { brandColor, BRAND } from "../../config/brand";

// ─── Inline error boundary ───────────────────────────────────────────────────
// Containment-only. A runtime exception in any new dashboard section should
// hide that section, not white-screen the whole page. Logs to console so a
// browser tab can still surface the underlying error during debugging.
class DashSectionBoundary extends Component<
  { label: string; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(err: Error, info: unknown) {
    // eslint-disable-next-line no-console
    console.error(`[OliverDashboard] ${this.props.label} crashed`, err, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="card" style={{
          background: "#FEF3C7", border: "1px solid #FDE68A",
          color: "#78350F", fontSize: 12, padding: 12,
        }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{this.props.label} unavailable</div>
          <div style={{ opacity: 0.85 }}>
            This section hit a runtime error and was hidden so the rest of the dashboard can render.
            Check the browser console for details.
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface TodaySummary {
  jobs_today: number;
  jobs_done_today: number;
  revenue_today: number;
  revenue_this_week: number;
  revenue_last_week: number;
  revenue_wow_pct: number | null;
  open_requests: number;
  overdue_invoices: number;
  overdue_amount: number;
  disputes_open: number;
  sparkline: Array<{ day: string; revenue: number }>;
  headline: {
    tone: "alert" | "warn" | "info" | "ok";
    message: string;
    action: { label: string; to: string };
  };
}

interface DashboardStats {
  activeJobs: number;
  revenue: number;
  openInvoices: number;
  workers: number;
}
interface ActivityEvent {
  id: string;
  description: string;
  type: string;
  timestamp?: string;
  created_at?: string;
}
interface BillingOverview {
  revenue: number;
  outstanding: number;
  overdue: number;
  paid_count: number;
  open_count: number;
  overdue_count: number;
  draft_count: number;
  upcoming_subscriptions: Array<{ subscription_id: string; service_name: string; amount: number; current_period_end: string; status: string }>;
  recent_payments: Array<{ payment_id: string; amount: number; type: string; paid_at: string; invoice_number?: string; customer_name?: string }>;
}
interface OpsOverview {
  upcoming_jobs: Array<{ job_id: string; job_number: string; title: string; status: string; scheduled_start: string; customer_name?: string; assigned_to?: string }>;
  open_requests: Array<{ job_id: string; job_number: string; title: string; created_at: string; customer_notes?: string; customer_name?: string }>;
}
interface StripeStatus {
  connected: boolean;
  readyToCharge?: boolean;
  detailsSubmitted?: boolean;
  chargesEnabled?: boolean;
}
interface OnboardingStatus {
  onboarding_completed_at: string | null;
  all_required_complete: boolean;
  completed_count: number;
  total_steps: number;
}
interface ArrearsCustomer {
  contact_id: string;
  customer_name: string;
  company_name?: string;
  email?: string;
  outstanding: number;
  overdue: number;
  open_count: number;
  overdue_count: number;
  max_days_late?: number;
}

function fmtMoney(n?: number | null) {
  return `$${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
function fmtRelative(d?: string) {
  if (!d) return "—";
  const ms = Date.now() - new Date(d).getTime();
  const days = Math.floor(ms / 86400000);
  if (days < 0) {
    const future = Math.abs(days);
    if (future === 0) return "today";
    if (future === 1) return "tomorrow";
    return `in ${future} days`;
  }
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(d).toLocaleDateString();
}

export function OliverDashboardPage() {
  // Calendar Modal — opens from Weekly Glance widget + "Open full calendar"
  // link. Accepts an optional initialDate to deep-link the calendar to a
  // specific day when clicked from the Glance widget.
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarInitialDate, setCalendarInitialDate] = useState<string | undefined>(undefined);
  // Job focus from Weekly Glance chip click — opens CustomerModal on that job
  const [focusJobId, setFocusJobId] = useState<string | null>(null);
  const { get, post, patch, del, ready } = useOliverApi();
  // Multi-location: the header picker scopes the operational widgets.
  const loc = useOliverLocations();
  const sel = loc.selectedLocationId;
  const spark = useSparkApi();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [billing, setBilling] = useState<BillingOverview | null>(null);
  const [ops, setOps] = useState<OpsOverview | null>(null);
  const [arrears, setArrears] = useState<ArrearsCustomer[]>([]);
  const [stripeStatus, setStripeStatus] = useState<StripeStatus | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingStatus | null>(null);
  const [today, setToday] = useState<TodaySummary | null>(null);
  // "Moving from QuickBooks?" (approved 18 Nov 2026, Q1): the same line as STELLA's Finish
  // setting up, until a move has come over. GET /imports/move answers for every business.
  const hasStella = useHasStella();
  const [moveDone, setMoveDone] = useState<boolean | null>(null);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    get<{ move_id: string } | null>("/imports/move")
      .then((m) => { if (!cancelled) setMoveDone(!!m); })
      .catch(() => { if (!cancelled) setMoveDone(null); });
    return () => { cancelled = true; };
  }, [ready, get]);
  // FIX B4 (2026-06-22) — real signals for the two SetupHints that were
  // previously hardcoded `show: true`. `activeAutomationsCount` counts the
  // switched-on OLIVER workflows (GET /me/flows?tag=oliver, process-flow
  // phase 2; the rule switches page it used to count is deleted). `signupFormPublished` is best-effort —
  // see the TODO above the hint definition; today the endpoint always
  // returns a config so we treat it as "always published" until backend
  // exposes a real `published` flag.
  const [activeAutomationsCount, setActiveAutomationsCount] = useState<number | null>(null);
  // The Trend score is Home's and Insights' number (healthSummary.oliverTrendScore over OLIVER's own metrics), not LUMEN's
  // prior-scores table, which is empty until a monthly snapshot is written (it read "not yet" beside 66).
  const trendPayload = useProductInsightsPayload("oliver").payload;
  const iaTrendScore = useMemo(() => oliverTrendScore(trendPayload), [trendPayload]);
  const [iaTrendHistory, setIaTrendHistory] = useState<Array<{ period_end: string; score: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  // F-Stripe-Client-Side (2026-06-23) — toast slot for ?stripe_connected=1
  // (success) and ?stripe_error=<code> (Standard OAuth callback failure).
  // Set once on mount from window.location.search, then we scrub the
  // params via replaceState so a refresh doesn't replay the toast.
  const [stripeToast, setStripeToast] = useState<
    | { tone: "success"; message: string }
    | { tone: "error"; message: string }
    | null
  >(null);

  // F-Stripe-Client-Side (2026-06-23) — Read Stripe-return params on mount.
  // The Express return URL and the Standard OAuth callback both land here:
  //   • ?stripe_connected=1     → success toast
  //   • ?stripe_error=<code>    → red toast with friendly code mapping
  // We strip the params with replaceState so a refresh doesn't replay the
  // toast and the URL stays clean.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("stripe_connected");
    const errCode = params.get("stripe_error");
    if (!connected && !errCode) return;

    if (connected === "1") {
      setStripeToast({
        tone: "success",
        message: "Stripe connected: you can now invoice customers.",
      });
    } else if (errCode) {
      const friendly: Record<string, string> = {
        invalid_state: "Stripe link expired or was tampered with. Please try again.",
        state_signature_mismatch: "Stripe link couldn't be verified. Please try again.",
        state_expired: "Stripe link timed out. Please try again (links expire after 15 minutes).",
        oauth_state_expired: "Stripe link timed out. Please try again (links expire after 15 minutes).",
        oauth_denied: "You declined the Stripe connection. Try again when you're ready.",
        token_exchange_failed: "Stripe couldn't finish the connection. Please try again.",
        no_account_id: "Stripe didn't return an account. Please try again.",
        missing_params: "Stripe sent us back without the expected info. Please try again.",
      };
      setStripeToast({
        tone: "error",
        message: friendly[errCode] || `Couldn't finish Stripe setup (${errCode}). Please try again.`,
      });
    }

    // Scrub the params so a refresh doesn't replay the toast.
    params.delete("stripe_connected");
    params.delete("stripe_error");
    const newSearch = params.toString();
    const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "") + window.location.hash;
    window.history.replaceState({}, "", newUrl);
  }, []);

  // v6.8 — Pull OLIVER IA Insights summary from LUMEN-API (presence score + 12-period history)
  useEffect(() => {
    if (!spark.ready) return;
    let cancelled = false;
    (async () => {
      try {
        const hist = await spark.get<{ data: Array<{ period_end: string; score: number }> }>(
          `/api/v1/ia-insights/score-history?product=oliver&reportKey=presence&limit=12`
        ).catch(() => null);
        if (cancelled) return;
        setIaTrendHistory((hist?.data || []).filter((r) => r && r.period_end));
      } catch { /* swallow */ }
    })();
    return () => { cancelled = true; };
  }, [spark]);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      setLoading(true); setError(null);
      try {
        const [s, a, b, o, ar, st, ob, t] = await Promise.all([
          get<DashboardStats>(withLocation("/dashboard/stats", sel)),
          get<ActivityEvent[]>(withLocation("/dashboard/activity", sel)),
          get<BillingOverview>(withLocation("/overview/billing", sel)),
          get<OpsOverview>(withLocation("/overview/operations", sel)),
          get<ArrearsCustomer[]>(withLocation("/overview/arrears?limit=5", sel)).catch(() => [] as ArrearsCustomer[]),
          get<StripeStatus>("/settings/stripe").catch(() => null),
          get<OnboardingStatus>("/onboarding/status").catch(() => null),
          get<TodaySummary>(withLocation("/dashboard/today", sel)).catch(() => null),
        ]);
        setStats(s); setActivity(a || []); setBilling(b); setOps(o); setArrears(ar || []); setStripeStatus(st); setOnboarding(ob); setToday(t);
      } catch (e) { setError(e); }
      finally { setLoading(false); }
    })();
  }, [get, ready, sel]);

  // The "Turn on a workflow" hint: switched-on OLIVER workflows. Soft-fail
  // (null hides the hint) so a flake never nags.
  const flows = useFlowsApi();
  useEffect(() => {
    if (!flows.ready) return;
    let cancelled = false;
    flows.list("oliver")
      .then((rows) => { if (!cancelled) setActiveAutomationsCount(rows.filter((f) => f.status === "active").length); })
      .catch(() => { if (!cancelled) setActiveAutomationsCount(null); });
    return () => { cancelled = true; };
  }, [flows]);

  // Prefer the guided onboarding banner when wizard hasn't been completed.
  // Falls back to the original Stripe-only banner if /onboarding/status fails.
  // Always render the inline setup card — it self-decides visibility
  // (fail-open: shows whenever onboarding is outstanding, hides only when
  // genuinely 100% complete). Plus a Stripe-only nag for the edge case where
  // onboarding completed but the Stripe account later regressed.
  const stripeRegressed = !!onboarding?.all_required_complete && !!stripeStatus && !stripeStatus.readyToCharge;

  // F-118 — dashboard setup hints. Lightweight, dismissable nudges that
  // complement the big setup card. Each hint is per-tenant, persistent (the
  // dismissal is localStorage-keyed by hint id), and only shows when the
  // data indicates the action hasn't been taken.
  const oliverHints: SetupHint[] = useMemo(() => ([
    {
      id: "oliver_no_workers",
      icon: UsersIcon,
      title: "Invite your crew",
      body: "You haven't added any workers yet. Workers see jobs in the crew portal and can be assigned via the job board.",
      cta: { label: "Add a worker", to: "/app/services/oliver_workers" },
      show: !!stats && (stats.workers ?? 0) === 0,
      accent: "#FEC82C",
    },
    {
      id: "oliver_portals_not_published",
      icon: Globe,
      title: "Publish your customer portal",
      body: "Your customer portal isn't live yet. Pick a subdomain or bring your own domain so customers can self-serve.",
      cta: { label: "Open portal hub", to: "/app/services/oliver_portals_hub" },
      show: !!onboarding && onboarding.all_required_complete === false,
      accent: "#1A3A4A",
    },
    {
      id: "oliver_no_automations",
      icon: Zap,
      title: "Switch on a workflow",
      body: "A booking is confirmed, a job is finished, an invoice is paid: a workflow does the next step for you. Start with one from a template.",
      cta: { label: "Open Workflows for your office", to: PRODUCT_WORKFLOWS_LINKS.oliver.route },
      // FIX B4 (2026-06-22) — was hardcoded `show: true`. Now reads the
      // count of switched-on OLIVER workflows. `null` =
      // request didn't complete; hide so we don't nag on a flake.
      show: activeAutomationsCount === 0,
      accent: "#16A34A",
    },
    {
      id: "oliver_signup_form",
      icon: MessageSquare,
      title: "Customize your signup form",
      body: "Tell customers exactly what you need at signup, preferred contact, service address, key questions, instead of the defaults.",
      cta: { label: "Edit signup form", to: "/app/services/oliver_workflow_settings#signup-form" },
      // FIX B4 (2026-06-22) — was hardcoded `show: true`. Safe default
      // is `false`: nagging every tenant about a form they may have
      // already customized is worse than missing the nudge.
      // TODO(oliver-dashboard): /customer-signup/config does NOT expose a
      // `published` or `customized` flag today. Backend needs to add one
      // (e.g. `is_default` = whether they've ever saved a non-default
      // config). Flip this to `!data?.portal?.signup_form_published` /
      // `signup?.is_default` once that field ships.
      show: false,
      accent: "#7C3AED",
    },
  ]), [stats, onboarding, activeAutomationsCount]);

  // ── Set up (n): what is left to set up (RR-o1.3). The tab goes away when it is 0. ──
  const [hintTick, setHintTick] = useState(0);
  const paymentsCard = !!stripeStatus && stripeStatus.chargesEnabled !== true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hintsShown = useMemo(() => visibleHints(oliverHints).length, [oliverHints, hintTick]);
  const setupLeft = countSetup({ paymentsCard, quickBooksLine: moveDone === false, hints: hintsShown, paymentsRegressed: stripeRegressed });

  // ── The tabs live in the address (?tab=), so Back and a shared link keep them. ──
  const [params, setParams] = useSearchParams();
  const tab: DashTab = pickDashTab(params.get("tab"), setupLeft);
  const tabs = dashTabs(setupLeft);
  const { isPhone } = useBreakpoint();
  function openTab(next: DashTab) {
    const p = new URLSearchParams(params);
    if (next === "today") p.delete("tab"); else p.set("tab", next);
    setParams(p, { replace: true });
  }

  // ── The three numbers on top and Do today (RR-o1.1): only numbers already on this page. ──
  const todaysJobs = useMemo(
    () => (ops?.upcoming_jobs || []).filter((j) => isLocalToday(j.scheduled_start))
      .sort((a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime()),
    [ops],
  );
  const todayTile = todayNumber(today?.jobs_today ?? todaysJobs.length, todaysJobs[0]?.scheduled_start);
  const doToday = doTodayRows({
    overdueCount: billing?.overdue_count ?? 0,
    overdueAmount: billing?.overdue ?? 0,
    oldestDaysLate: arrears.reduce((m, a) => Math.max(m, Number(a.max_days_late || 0)), 0),
    // D-PBP-S2-HOME-UI (29 Nov): the count, never the length of the 10-row preview list, so the
    // Dashboard, Home and Service Requests say the same number (was 5 / 12 / 13).
    openRequests: today?.open_requests ?? ops?.open_requests?.length ?? 0,
    draftInvoices: billing?.draft_count ?? 0,
  });

  const topBanner: React.ReactNode = (
    <>
      {moveDone === false && (
        <div className="mb-4" aria-label="Finish setting up">
          <MoveFromQuickBooksLine hasStella={hasStella} />
        </div>
      )}
      <SetupHints hints={oliverHints} onDismiss={() => setHintTick((n) => n + 1)} />
      {stripeRegressed && (
      <div className="card" style={{
        background: "linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)",
        border: "1px solid #F59E0B",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div style={{ minWidth: 0, flex: "1 1 260px" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#92400E", marginBottom: 4 }}>
              {stripeStatus.connected ? "Finish your Stripe setup to start collecting payments" : "Connect Stripe to start collecting payments"}
            </div>
            <div style={{ fontSize: 12, color: "#78350F", lineHeight: 1.5 }}>
              {stripeStatus.connected
                ? "Your Stripe account exists but isn't ready to accept charges yet. Finish onboarding (bank account, ID verification) to start sending invoices and accepting payments."
                : "OLIVER routes every invoice and payment through Stripe Connect: money flows directly to your bank, not to us. Setup takes about 5 minutes."}
            </div>
          </div>
          <Link to="/app/services/oliver_settings" style={{ flexShrink: 0 }}>
            <Button variant="primary">
              {stripeStatus.connected ? "Finish setup" : "Connect Stripe"}
            </Button>
          </Link>
        </div>
      </div>
      )}
    </>
  );

  return (
    <OliverPageWrapper title="Dashboard" subtitle="Overview" error={error} loading={loading}>
      <PageHeader
        title="Dashboard"
        subtitle="Everything happening in your business right now"
        actions={
          <>
            {/* RR-o1.2: the chip opens Insights; the full strip stays in the Money tab. */}
            <TrendScoreChip score={iaTrendScore} />
            <Link to="/app/services/oliver_invoices"><Button variant="secondary">Invoices</Button></Link>
            <Link to="/app/services/oliver_job_board"><Button variant="primary">Open job board</Button></Link>
          </>
        }
      />

      {/* Engagement alerts call-out (2026-07-26) — the platform's open
          alerts lead the dashboard, not just the home Alerts tab. */}
      <EngagementAlertCallout platform="oliver" />

      {/* F-Stripe-Client-Side (2026-06-23) — return-from-Stripe toast.
          Cleared on next mount once the URL params are scrubbed. */}
      {stripeToast && (
        <div
          style={{
            marginBottom: 12, padding: "10px 14px", borderRadius: 8,
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
            background: stripeToast.tone === "success" ? "#D1FAE5" : "#FEE2E2",
            border: `1px solid ${stripeToast.tone === "success" ? "#6EE7B7" : "#FCA5A5"}`,
            color: stripeToast.tone === "success" ? "#065F46" : "#991B1B",
            fontSize: 12, fontWeight: 600,
          }}
        >
          <span>{stripeToast.message}</span>
          <button
            type="button"
            onClick={() => setStripeToast(null)}
            aria-label="Dismiss"
            style={{
              background: "transparent", border: "none", padding: 4, cursor: "pointer",
              color: "inherit", fontSize: 14, lineHeight: 1, opacity: 0.7,
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* RR-o1.1: the three numbers on top. "Customers owe you" is the same total as Invoices. */}
      <div data-tour="oliver-dashboard-numbers" data-dash-numbers>
        <NumberRow>
          <KPICard label="Customers owe you" value={money2(billing?.outstanding)} hint={`${billing?.open_count ?? 0} open invoice${(billing?.open_count ?? 0) === 1 ? "" : "s"}`} />
          <KPICard
            label="Late"
            value={money2(billing?.overdue)}
            valueColor={(billing?.overdue ?? 0) > 0 ? "#D97706" : undefined}
            hint={`${billing?.overdue_count ?? 0} invoice${(billing?.overdue_count ?? 0) === 1 ? "" : "s"} past due`}
          />
          <KPICard label="Today" value={todayTile.value} hint={todayTile.hint} />
        </NumberRow>
      </div>

      {/* Do today: what needs you, from the numbers above. Each button opens the page where it is done. */}
      <div className="card" data-tour="oliver-dashboard-do-today" data-do-today>
        <div className="card-hdr"><div className="card-ttl">Do today</div></div>
        {doToday.length === 0 ? (
          <div style={{ padding: "8px 0", color: "#5A7A8A", fontSize: 12 }}>{DO_TODAY_EMPTY}</div>
        ) : (
          doToday.map((r) => (
            <div key={r.key} className="hrow" data-do-today-row={r.key} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>{r.title}</div>
                <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 1 }}>{r.line}</div>
              </div>
              <Link to={r.to} style={{ flexShrink: 0 }}>
                <Button variant={r.primary ? "primary" : "secondary"}>{r.button}</Button>
              </Link>
            </div>
          ))
        )}
      </div>

      {/* The tabs (RR-o1.1 / o1.3). Today opens first. */}
      <div className="ptabs" role="tablist" aria-label="Dashboard" data-tour="oliver-dashboard-tabs" style={{ marginBottom: 12 }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            data-tour={`oliver-dashboard-tab-${t.key}`}
            className={`ptab${tab === t.key ? " active" : ""}`}
            onClick={() => openTab(t.key)}
          >
            {isPhone ? t.phoneLabel : t.label}
          </button>
        ))}
      </div>

      {tab === "today" && (
        <div role="tabpanel" data-dash-pane="today">
          {today && (
            <DashSectionBoundary label="Today narrative">
              <TodayHero today={today} />
            </DashSectionBoundary>
          )}

          <div className="two-col">
            <div className="card">
              <div className="card-hdr">
                <div>
                  <div className="card-ttl">Today's schedule</div>
                  <div className="card-sub">Jobs on today's schedule</div>
                </div>
                <button
                  onClick={() => setCalendarOpen(true)}
                  style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: 11, color: "#1A7DB5", display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <CalendarIcon className="h-3 w-3" /> Open calendar
                </button>
              </div>
              {!todaysJobs.length ? (
                <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                  Nothing on today's schedule.
                </div>
              ) : (
                todaysJobs.slice(0, 8).map((j) => (
                  <button key={j.job_id} type="button" className="hrow" onClick={() => setFocusJobId(j.job_id)}
                    style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", background: "none", border: "none", textAlign: "left", cursor: "pointer" }}>
                    <StatusBadge status={j.status} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: "#0B1C24" }}>
                        {[j.title || "(untitled)", j.customer_name].filter(Boolean).join(" · ")}
                      </div>
                      <div style={{ fontSize: 10, color: "#5A7A8A", marginTop: 1 }}>
                        {new Date(j.scheduled_start).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}{j.assigned_to && ` · ${j.assigned_to}`}
                      </div>
                    </div>
                    <div style={{ fontSize: 10, color: "#5A7A8A", fontFamily: "monospace" }}>{j.job_number}</div>
                  </button>
                ))
              )}
            </div>

            <div className="card">
              <div className="card-hdr">
                <div>
                  <div className="card-ttl">New service requests</div>
                  <div className="card-sub">Awaiting review from the customer portal</div>
                </div>
                <Link to="/app/services/oliver_service_requests" style={{ fontSize: 11, color: "#1A7DB5", textDecoration: "none" }}>View all →</Link>
              </div>
              {!ops?.open_requests?.length ? (
                <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                  No open requests right now.
                </div>
              ) : (
                ops.open_requests.slice(0, 5).map((r) => (
                  <div key={r.job_id} className="hrow" style={{ display: "block", padding: "9px 0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>{r.title || "Service request"}</span>
                      <span style={{ fontSize: 10, color: "#5A7A8A" }}>{fmtRelative(r.created_at)}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 2 }}>{r.customer_name}</div>
                    {r.customer_notes && (
                      <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 4, lineHeight: 1.4, fontStyle: "italic" }}>
                        "{r.customer_notes.slice(0, 120)}{r.customer_notes.length > 120 ? "…" : ""}"
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "week" && (
        <div role="tabpanel" data-dash-pane="week">
          <DashSectionBoundary label="Weekly Glance">
            <WeeklyGlance
              onOpenCalendar={(initialDate) => {
                setCalendarInitialDate(initialDate);
                setCalendarOpen(true);
              }}
              onOpenJob={(jobId) => setFocusJobId(jobId)}
            />
          </DashSectionBoundary>

          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-ttl">Upcoming jobs</div>
                <div className="card-sub">Scheduled, assigned, or dispatched: next 14 days</div>
              </div>
              <button
                onClick={() => setCalendarOpen(true)}
                style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: 11, color: "#1A7DB5", display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <CalendarIcon className="h-3 w-3" /> Open calendar
              </button>
            </div>
            {!ops?.upcoming_jobs?.length ? (
              <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                No upcoming jobs. New requests appear here when scheduled.
              </div>
            ) : (
              ops.upcoming_jobs.slice(0, 8).map((j) => (
                <div key={j.job_id} className="hrow" style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <StatusBadge status={j.status} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: "#0B1C24" }}>
                      {j.title || "(untitled)"} · {j.customer_name || "—"}
                    </div>
                    <div style={{ fontSize: 10, color: "#5A7A8A", marginTop: 1 }}>
                      {fmtRelative(j.scheduled_start)} {j.assigned_to && `· ${j.assigned_to}`}
                    </div>
                  </div>
                  <div style={{ fontSize: 10, color: "#5A7A8A", fontFamily: "monospace" }}>{j.job_number}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "money" && (
        <div role="tabpanel" data-dash-pane="money">
          {/* RR-o1.2: the full strip stays here (sparkline, Open Insights, Open ARGUS). */}
          <DashSectionBoundary label={`${BRAND.platformShortName} Insights`}>
            <OliverIAInsightsGlance trendScore={iaTrendScore} trendHistory={iaTrendHistory} />
          </DashSectionBoundary>

          <div className="stat-row" data-tour="oliver-dashboard-money">
            <div className="stat-card">
              <div className="stat-lbl">Active jobs</div>
              <div className="stat-val">{stats?.activeJobs ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-lbl">Revenue (paid)</div>
              <div className="stat-val">{fmtMoney(billing?.revenue)}</div>
              <div className="stat-delta neu">{billing?.paid_count ?? 0} paid invoices</div>
            </div>
            <div className="stat-card">
              <div className="stat-lbl">Outstanding</div>
              <div className="stat-val">{fmtMoney(billing?.outstanding)}</div>
              <div className="stat-delta neu">{billing?.open_count ?? 0} open</div>
            </div>
            <div className="stat-card">
              <div className="stat-lbl">Overdue</div>
              <div className="stat-val" style={{ color: (billing?.overdue ?? 0) > 0 ? "#D97706" : undefined }}>
                {fmtMoney(billing?.overdue)}
              </div>
              <div className="stat-delta neu">{billing?.overdue_count ?? 0} past due</div>
            </div>
          </div>

          <div className="two-col">
            <div className="card">
              <div className="card-hdr">
                <div>
                  <div className="card-ttl">Customers in arrears</div>
                  <div className="card-sub">Highest outstanding balances, overdue first</div>
                </div>
                <Link to="/app/services/oliver_reminders" style={{ fontSize: 11, color: "#1A7DB5", textDecoration: "none" }}>View reminders →</Link>
              </div>
              {!arrears.length ? (
                <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                  All customers are paid up: nothing outstanding.
                </div>
              ) : (
                arrears.slice(0, 5).map((a) => (
                  <Link
                    key={a.contact_id}
                    to="/app/services/oliver_contacts"
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    <div className="hrow" style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <span className={`hdot ${a.overdue > 0 ? "warn" : "neu"}`} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 500, color: "#0B1C24" }}>
                          {a.company_name || a.customer_name}
                          {a.overdue_count > 0 && (
                            <span style={{
                              display: "inline-block", marginLeft: 8, fontSize: 9, fontWeight: 600,
                              padding: "1px 6px", borderRadius: 999, background: "#FEE2E2", color: "#991B1B",
                            }}>
                              {a.overdue_count} overdue
                              {a.max_days_late ? ` · ${a.max_days_late}d late` : ""}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 10, color: "#5A7A8A", marginTop: 1 }}>{a.open_count} open invoice{a.open_count === 1 ? "" : "s"}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: a.overdue > 0 ? "#DC2626" : "#0B1C24" }}>
                          {fmtMoney(a.outstanding)}
                        </div>
                        {a.overdue > 0 && (
                          <div style={{ fontSize: 10, color: "#DC2626" }}>{fmtMoney(a.overdue)} overdue</div>
                        )}
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>

            <div className="card">
              <div className="card-hdr">
                <div>
                  <div className="card-ttl">Recent payments</div>
                  <div className="card-sub">Last 10 successful payments</div>
                </div>
                <Link to="/app/services/oliver_payments" style={{ fontSize: 11, color: "#1A7DB5", textDecoration: "none" }}>View all →</Link>
              </div>
              {!billing?.recent_payments?.length ? (
                <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                  No payments yet.
                </div>
              ) : (
                billing.recent_payments.slice(0, 8).map((p) => (
                  <div key={p.payment_id} className="hrow" style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <span className={`hdot ${p.type === "refund" ? "warn" : "ok"}`} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: "#0B1C24" }}>
                        {p.customer_name || "—"} {p.invoice_number && <span style={{ fontFamily: "monospace", color: "#5A7A8A", fontSize: 11 }}>· {p.invoice_number}</span>}
                      </div>
                      <div style={{ fontSize: 10, color: "#5A7A8A", marginTop: 1 }}>{fmtRelative(p.paid_at)}</div>
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: p.type === "refund" ? "#9333EA" : "#059669" }}>
                      {p.type === "refund" ? "−" : ""}{fmtMoney(p.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Upcoming subscriptions (full width) */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-ttl">Upcoming subscriptions</div>
                <div className="card-sub">Renewals in next 30 days</div>
              </div>
              <Link to="/app/services/oliver_recurring" style={{ fontSize: 11, color: "#1A7DB5", textDecoration: "none" }}>View all →</Link>
            </div>
              {!billing?.upcoming_subscriptions?.length ? (
                <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                  No upcoming subscription renewals.
                </div>
              ) : (
                billing.upcoming_subscriptions.slice(0, 8).map((s) => (
                  <div key={s.subscription_id} className="hrow" style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <span className="hdot ok" />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: "#0B1C24" }}>{s.service_name || "Subscription"}</div>
                      <div style={{ fontSize: 10, color: "#5A7A8A", marginTop: 1 }}>{fmtRelative(s.current_period_end)}</div>
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>{fmtMoney(s.amount)}</div>
                  </div>
                ))
              )}
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div role="tabpanel" data-dash-pane="activity">
          {/* Recent activity stream */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-ttl">Recent activity</div>
                <div className="card-sub">Status changes, transitions, system events</div>
              </div>
              <Link to="/app/services/oliver_activity_log" style={{ fontSize: 11, color: "#1A7DB5", textDecoration: "none" }}>View all →</Link>
            </div>
            {!activity.length ? (
              <div style={{ padding: "16px 0", color: "#5A7A8A", fontSize: 12, fontStyle: "italic" }}>
                No activity yet.
              </div>
            ) : (
              activity.slice(0, 10).map((e) => (
                <div key={e.id} className="hrow" style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <StatusBadge status={e.type || "info"} />
                  <div style={{ flex: 1, fontSize: 12, color: "#0B1C24" }}>{e.description}</div>
                  <div style={{ fontSize: 10, color: "#5A7A8A" }}>{fmtRelative(e.timestamp ?? e.created_at)}</div>
                </div>
              ))
            )}
          </div>

          {/* 23 Oct 2026: OLIVER's workflows have no menu row; they are the one
              Workflow Builder filtered to OLIVER (flows/productWorkflowsLinks). */}
          <ProductWorkflowsLink product="oliver" accent="#B45309" className="mb-3" />
        </div>
      )}

      {tab === "setup" && (
        <div role="tabpanel" data-dash-pane="setup">
          <div style={{ fontSize: 12, color: "#5A7A8A", margin: "0 0 10px" }}>
            What is left to set up. This tab goes away when it is all done.
          </div>
          {/* F-Stripe-Client-Side (2026-06-23) — dual-path Stripe Connect picker,
              shown until charges are fully enabled. */}
          {paymentsCard && (
            <DashSectionBoundary label="Set up payments">
              <SetupPaymentsCard />
            </DashSectionBoundary>
          )}
          {topBanner}
        </div>
      )}

      {calendarOpen && (
        <CalendarModal
          initialDate={calendarInitialDate}
          onClose={() => { setCalendarOpen(false); setCalendarInitialDate(undefined); }}
        />
      )}

      {focusJobId && (
        <CustomerModal
          focusJobId={focusJobId}
          onClose={() => setFocusJobId(null)}
          api={{ get, post, patch, del }}
        />
      )}
    </OliverPageWrapper>
  );
}

// ─── The header's Trend score chip (RR-o1.2) ───────────────────────────────
// A small chip that opens Insights. The full strip, with its sparkline and the
// Open ARGUS link, is in the Money tab.
function TrendScoreChip({ score }: { score: number | null }) {
  const color = score == null ? "#94A3B8" : score >= 70 ? "#16A34A" : score >= 50 ? "#B45309" : "#DC2626";
  return (
    <Link
      to="/app/services/oliver_ia_insights_health"
      data-tour="oliver-dashboard-trend-chip"
      title="Open Insights"
      style={{
        display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "4px 10px",
        borderRadius: 999, border: "1px solid #E2E8F0", background: "#fff",
        fontSize: 12, fontWeight: 600, color: "#0F172A", textDecoration: "none", whiteSpace: "nowrap",
      }}
    >
      <Sparkles className="h-3.5 w-3.5" style={{ color: "#B45309" }} />
      Trend score <span style={{ color, fontVariantNumeric: "tabular-nums" }}>{score != null ? score : "not yet"}</span>
    </Link>
  );
}

// ─── Today's hero card ─────────────────────────────────────────────────────
// Narrative + headline + 7-day sparkline. Replaces the old "row of numbers"
// landing experience with a glanceable summary plus a one-sentence "what
// needs attention right now".
function TodayHero({ today }: { today: TodaySummary }) {
  const palette: Record<TodaySummary["headline"]["tone"], { bg: string; border: string; text: string; icon: string }> = {
    alert: { bg: "linear-gradient(90deg, #FEE2E2 0%, #FECACA 100%)", border: "#FCA5A5", text: "#991B1B", icon: "!" },
    warn:  { bg: "linear-gradient(90deg, #FEF3C7 0%, #FEF9C3 100%)", border: "#FDE68A", text: "#92400E", icon: "!" },
    info:  { bg: "linear-gradient(90deg, #DBEAFE 0%, #BFDBFE 100%)", border: "#93C5FD", text: "#1E40AF", icon: "i" },
    ok:    { bg: "linear-gradient(90deg, #D1FAE5 0%, #A7F3D0 100%)", border: "#6EE7B7", text: "#065F46", icon: "✓" },
  };
  // Defensive: backend should always send a headline, but if not, fall back
  // to an "ok / quiet day" message instead of throwing on palette[undefined].tone.
  const headline = today.headline ?? {
    tone: "ok" as const,
    message: "Nothing urgent right now.",
    action: { label: "Open job board", to: "/app/services/oliver_job_board" },
  };
  const c = palette[headline.tone] ?? palette.ok;
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();
  // Defensive: sparkline may be missing/null on first deploy or on tenants
  // with no revenue history. Treat as empty array → renders the "no revenue"
  // empty state instead of crashing on .map of undefined.
  const sparkline = Array.isArray(today.sparkline) ? today.sparkline : [];
  const max = Math.max(...sparkline.map((s) => s.revenue), 0);
  // Phone (mobile app scope): the three-across strip becomes two across with
  // the 7-day chart underneath, and the headline's button drops under the text.
  const { isPhone } = useBreakpoint();

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      {/* Headline narrative banner */}
      <div style={{
        padding: 16, background: c.bg, borderBottom: `1px solid ${c.border}`,
        display: "flex", alignItems: "center", gap: 14, flexWrap: isPhone ? "wrap" : undefined,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: "50%",
          background: c.text, color: "#fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 700, fontSize: 16, flexShrink: 0,
        }}>{c.icon}</div>
        <div style={{ flex: 1, minWidth: isPhone ? "calc(100% - 50px)" : undefined }}>
          <div style={{ fontSize: 11, color: c.text, opacity: 0.75, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
            {greeting}
          </div>
          <div style={{ fontSize: 14, color: c.text, fontWeight: 600, lineHeight: 1.4, marginTop: 2 }}>
            {headline.message}
          </div>
        </div>
        <Link
          to={headline.action?.to || "/app/services/oliver_job_board"}
          style={{
            padding: "8px 16px", borderRadius: 8, background: c.text, color: "#fff",
            fontSize: 12, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap", flexShrink: 0,
            ...(isPhone ? { width: "100%", minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 } : null),
          }}
        >
          {headline.action?.label || "Open"} →
        </Link>
      </div>

      {/* Stat strip: today's jobs + revenue + sparkline */}
      <div style={{ display: "grid", gridTemplateColumns: isPhone ? "1fr 1fr" : "1fr 1fr 2fr", gap: 0 }}>
        <div style={{ padding: 16, borderRight: "1px solid #E5E7EB" }}>
          <div style={{ fontSize: 11, color: "#5A7A8A", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
            Today's schedule
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 6 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "#1A3A4A", fontFamily: "monospace" }}>{today.jobs_today}</span>
            {today.jobs_today > 0 && (
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>
                · {today.jobs_done_today} done
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 4 }}>
            job{today.jobs_today === 1 ? "" : "s"} scheduled
          </div>
        </div>

        <div style={{ padding: 16, borderRight: "1px solid #E5E7EB" }}>
          <div style={{ fontSize: 11, color: "#5A7A8A", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
            Collected today
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 6 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "#059669", fontFamily: "monospace" }}>
              ${Number(today.revenue_today).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
          </div>
          {today.revenue_wow_pct != null ? (
            <div style={{ fontSize: 11, marginTop: 4, fontWeight: 600,
                          color: today.revenue_wow_pct >= 0 ? "#059669" : "#B91C1C" }}>
              {today.revenue_wow_pct >= 0 ? "▲" : "▼"} {Math.abs(today.revenue_wow_pct)}% WoW
            </div>
          ) : (
            <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 4 }}>this week</div>
          )}
        </div>

        <div style={{ padding: 16, position: "relative", ...(isPhone ? { gridColumn: "1 / -1", borderTop: "1px solid #E5E7EB" } : null) }}>
          <div style={{ fontSize: 11, color: "#5A7A8A", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
            Last 7 days revenue
          </div>
          {max > 0 ? (
            <div style={{ height: 70, marginTop: 4 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparkline} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashSpark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1A7DB5" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#1A7DB5" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    formatter={(v) => `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    labelFormatter={(label) => new Date(label).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                    contentStyle={{ borderRadius: 6, fontSize: 11, padding: 6 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#1A7DB5" strokeWidth={2} fill="url(#dashSpark)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: 70, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#94A3B8", fontStyle: "italic" }}>
              No revenue in the last 7 days
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─ OLIVER IA Insights at-a-glance (v6.8) ───────────────────────────────────
function OliverIAInsightsGlance({
  trendScore,
  trendHistory,
}: {
  trendScore: number | null;
  trendHistory: Array<{ period_end: string; score: number }>;
}) {
  // Founder spec 2026-05-26: compact header strip — no big colored band,
  // score + sparkline + nav buttons all on one row.
  const scoreColor = trendScore == null
    ? "#94A3B8"
    : trendScore >= 70 ? "#16A34A"
    : trendScore >= 50 ? "#EAB308"
    : "#DC2626";
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap",
      background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10,
      padding: "10px 14px", margin: "12px 0",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <Sparkles className="h-4 w-4" style={{ color: "#FEC82C", flexShrink: 0 }} />
        <span style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>{BRAND.platformShortName} Insights</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 0.4, color: "#64748B", fontWeight: 600 }}>
          Trend Score
        </span>
        <span style={{ fontSize: 18, fontWeight: 700, color: scoreColor, fontVariantNumeric: "tabular-nums" }}>
          {trendScore != null ? trendScore : "—"}
        </span>
        {trendHistory.length > 1 && (
          <Sparkline data={trendHistory} color={scoreColor} width={80} height={22} showBands={false} />
        )}
      </div>
      <div style={{ flex: 1, fontSize: 11, color: "#64748B", minWidth: 200 }}>
        {trendScore != null
          ? "Composite across Ops Health, Revenue, Cash Flow, Win Rate, Retention, Capacity, Service Line, Seasonal."
          : "Reports populate after 30 days of jobs/invoices/payments."}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <Link to="/app/services/oliver_ia_insights_health" style={{
          fontSize: 11, color: brandColor("#0C4A60"), textDecoration: "none",
          padding: "5px 10px", border: "1px solid #cbd5e1", borderRadius: 6,
          display: "inline-flex", alignItems: "center", gap: 3,
        }}>
          Open Insights <ArrowUpRight className="h-3 w-3" />
        </Link>
        <Link to="/app/services/argus_health" style={{
          fontSize: 11, color: brandColor("#0C4A60"), textDecoration: "none",
          padding: "5px 10px", border: "1px solid #cbd5e1", borderRadius: 6,
          display: "inline-flex", alignItems: "center", gap: 3,
        }}>
          Open ARGUS <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WeeklyGlance — 7-day strip showing next week's job load at-a-glance.
// Founder spec 2026-05-26 — the dashboard's primary calendar surface.
// Click a day to drill into that date via the CalendarModal; click a job
// chip to open it directly.
// ─────────────────────────────────────────────────────────────────────────────
interface WeeklyGlanceEvent {
  id: string;
  type?: "job" | "booking";
  title: string;
  /** date is an alias of scheduled_start sent by the backend. */
  date?: string;
  scheduled_start?: string;
  scheduled_end?: string;
  status: string;
  customer_name?: string | null;
  worker_id?: string | null;
  worker_name?: string | null;
  reschedule_requested?: boolean | null;
}

function WeeklyGlance({
  onOpenCalendar,
  onOpenJob,
}: {
  onOpenCalendar: (initialDate?: string) => void;
  onOpenJob: (jobId: string) => void;
}) {
  const { get, ready } = useOliverApi();
  const loc = useOliverLocations();
  const [events, setEvents] = useState<WeeklyGlanceEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // 7-day window starting today
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const days = useMemo(() => {
    const arr: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, [today]);
  // /schedule/calendar treats end as midnight (scheduled_start <= @end), so the
  // seventh day's jobs were cut off; ask up to the day after it, in local days.
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const startStr = ymd(today);
  const endStr = ymd(new Date(days[6].getFullYear(), days[6].getMonth(), days[6].getDate() + 1));

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await get<WeeklyGlanceEvent[]>(withLocation(`/schedule/calendar?start=${startStr}&end=${endStr}`, loc.selectedLocationId));
        if (!cancelled) setEvents(data || []);
      } catch {
        if (!cancelled) setEvents([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [get, ready, startStr, endStr, loc.selectedLocationId]);

  // Backend returns one row per (job, worker_assignment) — a job assigned to 3
  // workers arrives as 3 rows with the same id. Dedupe by id for chip display
  // (counts + chips per day should reflect unique jobs/bookings, not rows).
  const dedupedEvents = useMemo(() => {
    const seen = new Set<string>();
    const out: WeeklyGlanceEvent[] = [];
    for (const ev of events) {
      if (!ev?.id || seen.has(ev.id)) continue;
      seen.add(ev.id);
      out.push(ev);
    }
    return out;
  }, [events]);

  // Build a YYYY-MM-DD key from an event using the user's local timezone so
  // a 9am-local job lands on today's column even if the API returns a UTC
  // timestamp. Using toISOString() here would shift it to the wrong day.
  function eventLocalDayKey(ev: WeeklyGlanceEvent): string | null {
    const raw = ev.scheduled_start || ev.date;
    if (!raw) return null;
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return null;
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // Same conversion for the day columns themselves so keys are comparable.
  function localDayKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  const eventsByDay = useMemo(() => {
    const map = new Map<string, WeeklyGlanceEvent[]>();
    for (const ev of dedupedEvents) {
      const key = eventLocalDayKey(ev);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(ev);
    }
    // Sort each day's events by start time so the displayed chips are
    // chronological (matches the user's mental model of "what's first today").
    for (const list of map.values()) {
      list.sort((a, b) => {
        const ta = new Date(a.scheduled_start || a.date || 0).getTime();
        const tb = new Date(b.scheduled_start || b.date || 0).getTime();
        return ta - tb;
      });
    }
    return map;
  }, [dedupedEvents]);

  const todayKey = localDayKey(today);
  const { isPhone } = useBreakpoint();

  // PHONE: "Today" as an agenda (mobile app scope, Phase 1 OLIVER "Today:
  // schedule and jobs"). Seven narrow columns of 9px chips are unreadable at
  // 390px, so each day is a heading and each job a full-width 52px row you can
  // tap; empty days collapse to one line.
  if (isPhone) {
    return (
      <div className="card" data-week-agenda>
        <div className="card-hdr" style={{ flexWrap: "wrap", gap: 8 }}>
          <div>
            <div className="card-ttl">Today and this week</div>
            <div className="card-sub">{glanceCount(dedupedEvents).words} in the next 7 days</div>
          </div>
          <button
            type="button"
            onClick={() => onOpenCalendar()}
            style={{ minHeight: 44, background: "none", border: "none", padding: "0 4px", fontSize: 14, color: "#1A7DB5", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <CalendarIcon className="h-4 w-4" /> Schedule
          </button>
        </div>
        {loading ? (
          <div style={{ padding: 12, fontSize: 13, color: "#94A3B8" }}>Loading…</div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {days.map((d) => {
              const key = localDayKey(d);
              const dayEvents = eventsByDay.get(key) || [];
              const isToday = key === todayKey;
              const label = isToday ? "Today" : d.toLocaleDateString("en-US", { weekday: "long" });
              const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
              return (
                <section key={key} aria-label={`${label} ${date}`}>
                  <button
                    type="button"
                    onClick={() => onOpenCalendar(key)}
                    style={{
                      width: "100%", minHeight: 40, display: "flex", alignItems: "baseline", justifyContent: "space-between",
                      background: "none", border: "none", padding: "0 2px", textAlign: "left",
                    }}
                  >
                    <span style={{ fontSize: 14, fontWeight: 700, color: isToday ? "#1A7DB5" : "#0B1C24" }}>
                      {label} <span style={{ fontWeight: 500, color: "#5A7A8A" }}>{date}</span>
                    </span>
                    <span style={{ fontSize: 12, color: "#5A7A8A" }}>
                      {dayEvents.length === 0 ? "No jobs" : glanceCount(dayEvents).words}
                    </span>
                  </button>
                  {dayEvents.length > 0 && (
                    <div style={{ display: "grid", gap: 6 }}>
                      {dayEvents.map((ev) => {
                        const jc = jobColor(factsFromScheduleEvent(ev));
                        const t = ev.scheduled_start
                          ? new Date(ev.scheduled_start).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
                          : "Any time";
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => (ev.type === "booking" ? onOpenCalendar(key) : onOpenJob(ev.id))}
                            style={{
                              display: "flex", alignItems: "center", gap: 10, minHeight: 52, width: "100%",
                              padding: "8px 12px", textAlign: "left", background: "#fff",
                              border: "1px solid #E5E7EB", borderLeft: `4px solid ${jc.solid}`, borderRadius: 10,
                            }}
                          >
                            <span style={{ width: 64, flexShrink: 0, fontSize: 12, fontWeight: 600, color: "#1A3A4A" }}>{t}</span>
                            <span style={{ minWidth: 0, flex: 1 }}>
                              <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: "#0B1C24", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {ev.title || "(untitled)"}
                              </span>
                              <span style={{ display: "block", fontSize: 12, color: "#5A7A8A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {[ev.customer_name, ev.worker_name, ev.type === "booking" ? (isBookingRequest(ev) ? "booking request" : "booking") : jc.label].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-hdr">
        <div>
          <div className="card-ttl">Weekly Glance</div>
          <div className="card-sub" data-glance-count>{glanceWeekWords(dedupedEvents)} · click a day or job to drill in</div>
        </div>
        <button
          onClick={() => onOpenCalendar()}
          style={{
            background: "none", border: "none", padding: 0, cursor: "pointer",
            fontSize: 11, color: "#1A7DB5",
            display: "inline-flex", alignItems: "center", gap: 4,
          }}
        >
          <CalendarIcon className="h-3 w-3" /> Open full calendar →
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
        {days.map((d) => {
          const key = localDayKey(d);
          const dayEvents = eventsByDay.get(key) || [];
          const isToday = key === todayKey;
          const dow = d.toLocaleDateString("en-US", { weekday: "short" });
          const dom = d.getDate();
          return (
            <button
              key={key}
              type="button"
              onClick={() => onOpenCalendar(key)}
              style={{
                display: "flex", flexDirection: "column", gap: 4,
                background: isToday ? "#E8F4FB" : "#fff",
                border: `1px solid ${isToday ? "#1A7DB5" : "#E5E7EB"}`,
                borderRadius: 8, padding: "8px 6px",
                cursor: "pointer", textAlign: "left",
                minHeight: 110,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{
                  fontSize: 10, color: isToday ? "#1A7DB5" : "#5A7A8A",
                  textTransform: "uppercase", letterSpacing: 0.4, fontWeight: 700,
                }}>
                  {dow}
                </span>
                <span style={{
                  fontSize: 14, fontWeight: 700,
                  color: isToday ? "#1A7DB5" : "#0B1C24",
                }}>
                  {dom}
                </span>
              </div>
              {loading ? (
                <span style={{ fontSize: 10, color: "#94A3B8", fontStyle: "italic" }}>—</span>
              ) : dayEvents.length === 0 ? (
                <span style={{ fontSize: 10, color: "#94A3B8" }}>No jobs</span>
              ) : (
                <>
                  <span style={{ fontSize: 10, color: "#5A7A8A", fontWeight: 600 }}>
                    {glanceCount(dayEvents).words}
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {dayEvents.slice(0, 3).map((ev) => {
                      // The one job colour map (src/oliver/jobStatusColors):
                      // the same colour this job has on every calendar.
                      const jc = jobColor(factsFromScheduleEvent(ev));
                      const c = { bg: jc.solid, fg: jc.onSolid };
                      const t = ev.scheduled_start
                        ? new Date(ev.scheduled_start).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
                        : "";
                      const tip = [
                        t,
                        ev.title || "(untitled)",
                        ev.customer_name ? `· ${ev.customer_name}` : "",
                        ev.worker_name ? `· ${ev.worker_name}` : "",
                        ev.type === "booking" ? (isBookingRequest(ev) ? "· booking request" : "· booking") : "",
                        `· ${jc.label}`,
                      ].filter(Boolean).join(" ");
                      return (
                        <span
                          key={ev.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            // Bookings aren't jobs yet — clicking should drill into
                            // the day so the user can convert/inspect it from there.
                            if (ev.type === "booking") onOpenCalendar(key);
                            else onOpenJob(ev.id);
                          }}
                          style={{
                            background: c.bg, color: c.fg,
                            padding: "1px 4px", borderRadius: 3,
                            fontSize: 9, fontWeight: 500,
                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                            cursor: "pointer",
                          }}
                          title={tip}
                        >
                          {t ? `${t} · ` : ""}{ev.title || "(untitled)"}
                        </span>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <span style={{ fontSize: 9, color: "#94A3B8" }}>+ {dayEvents.length - 3} more</span>
                    )}
                  </div>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
