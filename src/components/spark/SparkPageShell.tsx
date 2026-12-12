import { type ReactNode } from "react";
import { isTierGateError, type TierGateError } from "../../hooks/useOliverApi";
import { OliverUpgradeGate } from "../OliverUpgradeGate";
import FeatureLocked from "../FeatureLocked";
import { isComingSoonError } from "../../lib/planRefusal";
import { SparkTooltip } from "./SparkTooltip";
import { UsageChip } from "./UsageChip";
// P5 — "you have new leads": the banner on the first SPARK page after a
// scheduled run, and the toast when a run finishes while you are in the app.
// Mounted once here so no page opts in (and the Lead Inbox page is untouched).
import { NewLeadsBanner, NewLeadsToast } from "./NewLeadsBanner";
// Item 5.6 (MOCKUP_EMAIL_SENDING_LIMITS screen 2): while the send guard holds this
// business's marketing, every SPARK page says so under its header. Mounted here once.
import { SendingPausedBanner } from "./SendingPausedBanner";
// The base structure (design decisions 28 Nov 2026, BASE-1 and BASE-8): the
// shared page header and the one loading and error state OLIVER and STELLA
// draw too.
import { PageHeader } from "../oliver/ui/PageHeader";
import { PageLoading, PageError } from "../oliver/ui/PageState";

interface SparkPageShellProps {
  title: string;
  subtitle?: string;
  /** Plain-English explanation of what this page is and when to use it.
   *  Renders as a (?) icon next to the subtitle that shows a tooltip on hover. */
  help?: ReactNode;
  /** Top-LEFT slot in the sticky header, before the title.
   *  Back buttons live here (standing convention 2026-09-15, Brandon): the way
   *  back is always the first thing in the header, never mixed into the
   *  right-hand action group with Edit / Delete. */
  leading?: ReactNode;
  /** Right-side actions in the sticky header (e.g. primary "+ New" button) */
  actions?: ReactNode;
  /** Optional inline horizontal stat strip directly under the header */
  stats?: ReactNode;
  /** Optional pill filter row above the page body */
  filters?: ReactNode;
  /** Page body — usually a table or grid */
  children: ReactNode;
  error?: unknown;
  loading?: boolean;
  /** Shown inside another page (a tab, a section under a calendar): no sticky
   *  header and no lead banners, the title as a section heading. ARION
   *  navigation, 22 Oct 2026 (Brand kit, Social Studio, now Social Hub). */
  embedded?: boolean;
  /** "base" = the base list page (design decisions 28 Nov 2026): the page sits
   *  in the same frame as OLIVER Invoices (.arion-page), under the shared
   *  PageHeader with the SPARK eyebrow, the usage meters and the actions on its
   *  right, not sticky. SPARK Campaigns is the first page on it; the rest keep
   *  the SPARK card frame until each one is moved and walked. */
  frame?: "base";
  /** Base frame only: above the header (the page's report links, as Invoices has them). */
  above?: ReactNode;
  /** The header's meters in place of SPARK's usage chip: a page outside SPARK shows its own limits
   *  (RR-a5.1 / PBP-54, 28 Nov 2026: Social Hub and Canvas Studio show networks connected and posts
   *  this month, never SPARK's emails, texts and contacts). Left out = SPARK's UsageChip, as before.
   *  false = no meters at all (Brand kit, D-PBP-S5-BRANDKIT-METERS, 29 Nov 2026); Media Studio passes its storage. */
  meters?: ReactNode;
  /** The subtitle wraps instead of being cut to one line (the Call list puts its summary there on a short window, Codex r8). */
  wrapSubtitle?: boolean;
}

/**
 * SparkPageShell — Brevo/HubSpot-style page chrome for interactive SPARK pages.
 *
 * Differences from OliverPageWrapper:
 * - Sticky page header bar at top (title + count + actions stay visible on scroll)
 * - Inline stat strip (not a 4-card grid)
 * - Pill filter row directly above content
 * - No wrapping card around the page body — table/grid sits directly on a light
 *   background so the data feels primary
 * - Tighter vertical rhythm (12px between sections, not 24px)
 *
 * Use this instead of OliverPageWrapper on all interactive SPARK pages.
 */
export function SparkPageShell({
  title, subtitle, help, leading, actions, stats, filters, children, error, loading, embedded, frame, above, meters, wrapSubtitle,
}: SparkPageShellProps) {
  if (frame === "base" && !embedded) {
    const header = (
      <PageHeader
        product="spark"
        title={title}
        subtitle={subtitle}
        help={help}
        leading={leading}
        meta={isTierGateError(error) ? undefined : <UsageChip />}
        actions={isTierGateError(error) ? undefined : actions}
      />
    );
    if (isTierGateError(error)) {
      return (
        <div className="arion-page" data-page-frame="base">
          {header}
          <OliverUpgradeGate
            needs={(error as TierGateError).needs}
            tierRequired={(error as TierGateError).tierRequired}
            currentTier={(error as TierGateError).currentTier}
            featureName={title}
          />
        </div>
      );
    }
    return (
      <div className="arion-page" data-page-frame="base">
        <NewLeadsBanner />
        <NewLeadsToast />
        {above}
        {header}
        <SendingPausedBanner />
        {stats}
        {filters}
        {loading ? <PageLoading /> : error ? <PageError error={error} /> : children}
      </div>
    );
  }

  if (embedded) {
    // 12 Nov 2026 (ARGUS > Connections > Webhooks holds SPARK's Webhooks pages as tabs): the
    // embedded form keeps the (?) explanation and the plan card a refused call shows, so a page
    // drawn inside another one loses neither.
    if (isComingSoonError(error)) {
      return (
        <section className="mt-4">
          <h2 className="mb-3 text-base font-semibold text-slate-900">{title}</h2>
          <ComingSoonLock title={title} message={error.message} />
        </section>
      );
    }
    if (isTierGateError(error)) {
      return (
        <section className="mt-4">
          <h2 className="mb-3 text-base font-semibold text-slate-900">{title}</h2>
          <OliverUpgradeGate
            needs={(error as TierGateError).needs}
            tierRequired={(error as TierGateError).tierRequired}
            currentTier={(error as TierGateError).currentTier}
            featureName={title}
          />
        </section>
      );
    }
    return (
      <section className="mt-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {(subtitle || help) && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                {subtitle}
                {help && <SparkTooltip content={help} maxWidth={320} side="bottom" />}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {stats && <div className="spark-stat-strip-wrap">{stats}</div>}
        {filters && <div className="spark-filter-row">{filters}</div>}
        {loading && <PageLoading />}
        {error && !loading ? <PageError error={error} title="Something went wrong loading this part of the page." reload={false} /> : null}
        {!loading && !error ? children : null}
      </section>
    );
  }

  // 8 Dec 2026 (production, an ARION Free business's Media Studio): a page that is not open yet shows the
  // lock card, never "Something went wrong loading this page" with the API's JSON under it.
  if (isComingSoonError(error)) {
    return (
      <div className="spark-page">
        <SparkPageHeader title={title} subtitle={subtitle} leading={leading} />
        <div className="spark-page-body">
          <ComingSoonLock title={title} message={error.message} />
        </div>
      </div>
    );
  }

  if (isTierGateError(error)) {
    return (
      <div className="spark-page">
        <SparkPageHeader title={title} subtitle={subtitle} leading={leading} meters={meters} />
        <div className="spark-page-body">
          <OliverUpgradeGate
            needs={(error as TierGateError).needs}
            tierRequired={(error as TierGateError).tierRequired}
            currentTier={(error as TierGateError).currentTier}
            featureName={title}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="spark-page">
      <NewLeadsBanner />
      <NewLeadsToast />
      <SparkPageHeader title={title} subtitle={subtitle} help={help} leading={leading} actions={actions} meters={meters} wrapSubtitle={wrapSubtitle} />
      <SendingPausedBanner />
      {stats && <div className="spark-stat-strip-wrap">{stats}</div>}
      {filters && <div className="spark-filter-row">{filters}</div>}
      <div className="spark-page-body">
        {loading && <PageLoading />}
        {error && !loading ? <PageError error={error} /> : null}
        {!loading && !error ? children : null}
      </div>
    </div>
  );
}

/** The lock card (FeatureLocked) for a page that is not open yet: "Coming soon" where the plan goes, the API's words, nothing to buy. */
export function ComingSoonLock({ title, message }: { title: string; message: string }) {
  return <FeatureLocked name={title} requiredPlan="Coming soon" heading="Coming soon" sentence={message} hidePlans />;
}

interface SparkPageHeaderProps {
  title: string;
  subtitle?: string;
  help?: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
  meters?: ReactNode;
  wrapSubtitle?: boolean;
}
function SparkPageHeader({ title, subtitle, help, leading, actions, meters, wrapSubtitle }: SparkPageHeaderProps) {
  return (
    <div className="spark-page-header">
      {/* Top-left slot — the way back, before the title. */}
      {leading && <div className="flex items-center gap-2 flex-shrink-0">{leading}</div>}
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-slate-900 truncate">{title}</h1>
        {subtitle && (
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <span className={wrapSubtitle ? "min-w-0" : "truncate"}>{subtitle}</span>
            {help && <SparkTooltip content={help} maxWidth={320} side="bottom" />}
          </p>
        )}
      </div>
      {/* Usage chip — auto-injected on EVERY Spark*Page via the shell. No
          per-page opt-in. Replaces the deleted "Tier usage" dashboard
          card. Links to /app/services/spark_usage for full per-metric
          detail. Hidden silently when usage fetch fails so the header
          can't break the page. */}
      {/* Wraps (never clips): five meters do not fit one line on a narrow window. */}
      <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
        {meters ?? <UsageChip />}
        {/* The buttons wrap too: two of them (Newsletter Studio's New issue and From a website post,
            Social Hub's New post and the old Design a post) ran off the card at 1024px (22 Oct 2026). */}
        {actions && <div className="flex flex-wrap items-center gap-2 min-w-0">{actions}</div>}
      </div>
    </div>
  );
}
