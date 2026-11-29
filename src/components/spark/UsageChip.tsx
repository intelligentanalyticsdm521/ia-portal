import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { Inbox, Mail, MessageSquare, Target, Users } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import {
  LEAD_GEN_LABEL, LEAD_INBOX_LABEL, leadGenHover, leadInboxHover, showLeadGen,
  type LeadGenMeter, type LeadInboxMeter,
} from "../../lib/leadsMeter";
import { sparkUsageVersion, subscribeSparkUsage } from "../../lib/sparkUsageRefresh";
import { useProductAccess } from "../../hooks/useProductAccess";

// UsageChip — compact tier-usage chip rendered in the SparkPageHeader on
// every Spark*Page. Replaces the deleted "Tier usage" card on the old
// Overview dashboard. Pills (Emails / SMS / Contacts / Lead Inbox / Lead Gen)
// showing current / cap. Clicks through to the Plans + Usage page where the
// full per-metric detail (progress bars + reset date) lives.
//
// Lead Inbox and Lead Gen (Brandon, 20-21 Oct 2026; lib/leadsMeter.ts): two
// names so they are never confused. Lead Inbox = people now in the inbox
// against its capacity (25% of the contact cap + the monthly Leads
// allowance). Lead Gen = leads used against this month's allowance + the
// extra (one-time) leads, with a hover line per bucket; shown only with a
// Leads package or one-time leads.
// Both come from LUMEN /api/v1/usage; a meter the server could not read is
// left out, never guessed.

interface UsageResponse {
  data: {
    tier: string;
    usage: { emails_sent: number; sms_sent: number; contacts_count: number; leads_issued: number };
    limits: { emails_per_month: number; sms_per_month: number; contacts_max: number };
    lead_inbox?: LeadInboxMeter | null;
    lead_gen?: LeadGenMeter | null;
  };
}

interface MetricProps {
  label: string;
  used: number;
  /** null = no cap: the count alone */
  limit: number | null;
  icon: React.ComponentType<{ className?: string }>;
  hover?: string;
  meter?: string;
}

function pct(used: number, limit: number | null) {
  return !limit ? 0 : Math.min(100, Math.round((used / limit) * 100));
}

/** One meter (exported so another product's own limits use the same look: components/myBrand/SocialLimitsChip.tsx). */
export function MetricPill({ label, used, limit, icon: Icon, hover, meter }: MetricProps) {
  const p = pct(used, limit);
  // Color the number itself by saturation so the chip telegraphs "near
  // cap" without needing a second visual element (kept compact for the
  // header bar).
  const color = p >= 90 ? "text-rose-600" : p >= 70 ? "text-amber-600" : "text-slate-700";
  return (
    <span className="spark-usage-pill inline-flex items-baseline gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 whitespace-nowrap" title={hover} data-usage-meter={meter}>
      <Icon className="h-3 w-3 text-slate-400 self-center" />
      <span className="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">{label}</span>
      <span className={`text-[11px] font-bold tabular-nums ${color}`}>{used.toLocaleString()}</span>
      {limit != null && <span className="text-[10px] text-slate-400 tabular-nums">/ {limit.toLocaleString()}</span>}
    </span>
  );
}

export function UsageChip() {
  const { get, ready } = useSparkApi();
  const [usage, setUsage] = useState<UsageResponse["data"] | null>(null);
  // Phone (mobile app scope, Phase 2): five meters were five rows above every
  // SPARK page. A phone shows one "Plan and usage" link, plus any meter that
  // is 70% used or more, so a warning is never hidden.
  const { isPhone } = useBreakpoint();
  // D-USAGE-STRIP-STALE-AFTER-SAVE (17 Nov 2026): read again when a page says its contacts changed.
  const version = useSyncExternalStore(subscribeSparkUsage, sparkUsageVersion, sparkUsageVersion);
  // D-MEDIA-STUDIO-SPARK-STRIP-WITHOUT-SPARK (17 Nov 2026): the shell draws this strip on pages outside
  // SPARK too (Creative Studio > Media Studio). A business without SPARK (the rail's "SPARK is not part
  // of your plan", the same answer) sees no SPARK meters there.
  const noSpark = useProductAccess().isLockedOnRail("spark") === true;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const raw = await get<UsageResponse>("/api/v1/usage");
        if (!cancelled) setUsage(raw?.data ?? null);
      } catch {
        // Silent: a missing chip is better than a broken page header. The
        // Plans + Usage link is still reachable from the top nav.
        if (!cancelled) setUsage(null);
      }
    })();
    return () => { cancelled = true; };
  }, [get, ready, version]);

  if (!usage || noSpark) return null;

  if (isPhone) {
    const pct = (used: number, limit: number | null | undefined) => (limit ? used / limit : 0);
    const hot: Array<{ label: string; used: number; limit: number | null | undefined; icon: typeof Mail }> = [
      { label: "Emails", used: usage.usage.emails_sent, limit: usage.limits.emails_per_month, icon: Mail },
      { label: "SMS", used: usage.usage.sms_sent, limit: usage.limits.sms_per_month, icon: MessageSquare },
      { label: "Contacts", used: usage.usage.contacts_count, limit: usage.limits.contacts_max, icon: Users },
    ].filter((m) => pct(m.used, m.limit) >= 0.7);
    return (
      <Link to="/app/services/spark_usage" className="spark-usage-strip hover:opacity-90 transition" data-usage-strip="phone">
        {hot.map((m) => <MetricPill key={m.label} label={m.label} used={m.used} limit={m.limit ?? null} icon={m.icon} />)}
        <span className="spark-usage-strip__plan inline-flex min-h-[44px] items-center text-[13px] text-[#EF6C33] font-semibold">Plan and usage →</span>
      </Link>
    );
  }

  return (
    // ONE group (Brandon, 21 Oct 2026): every meter and "View plan" on one
    // line at desktop width, equal gaps, the same height; on a narrow screen
    // it wraps into an even grid (styles/index.css .spark-usage-strip).
    <Link
      to="/app/services/spark_usage"
      title="View your plan and full usage detail"
      className="spark-usage-strip hover:opacity-90 transition"
      data-usage-strip
    >
      <MetricPill label="Emails" used={usage.usage.emails_sent} limit={usage.limits.emails_per_month} icon={Mail} />
      <MetricPill label="SMS" used={usage.usage.sms_sent} limit={usage.limits.sms_per_month} icon={MessageSquare} />
      <MetricPill label="Contacts" used={usage.usage.contacts_count} limit={usage.limits.contacts_max} icon={Users} />
      {usage.lead_inbox && (
        <MetricPill
          label={LEAD_INBOX_LABEL}
          used={usage.lead_inbox.count}
          limit={usage.lead_inbox.unlimited ? null : usage.lead_inbox.cap}
          icon={Inbox}
          hover={leadInboxHover(usage.lead_inbox)}
          meter="lead_inbox"
        />
      )}
      {showLeadGen(usage.lead_gen) && (
        <MetricPill
          label={LEAD_GEN_LABEL}
          used={usage.lead_gen.used}
          limit={usage.lead_gen.allowance}
          icon={Target}
          hover={leadGenHover(usage.lead_gen)}
          meter="lead_gen"
        />
      )}
      <span className="spark-usage-strip__plan text-[10px] text-[#EF6C33] font-semibold hover:underline">View plan →</span>
    </Link>
  );
}

export default UsageChip;
