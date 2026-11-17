// SparkCapacityBanner — ONE banner for every SPARK allowance the client can
// run out of: email sends, contacts, and the Lead Inbox.
//
// LOCKED 2026-09-04 (LEADGEN_POST_CAPTURE_SCOPE §9 "Banners";
// SPARK_LEADS_ADDON_DEFINITION "Banners everywhere"): 60% yellow · 75% orange · 90%+ red.
// CHANGED 16 Nov 2026 (walks/MOCKUP_PLAN_LIMITS_2026-11-16 Question 2, Recommended answer built):
// one start for every plan limit, 80% orange, red from 90% and when full; the yellow 60% step is
// gone, so a banner on any screen means you are close. Below 80% it renders nothing — a bar that is
// always on screen stops being a warning. The same look is every product's near-limit banner now
// (components/planLimit/PlanLimit.tsx). The thresholds live in ONE place per side: services/leadgen/
// inboxCapacity.bandFor on the server, BAND_AT here.
//
// Every consumer passes the same three things: how much is used, the cap, and
// what the client can DO about it. A banner that says "you're nearly full" and
// nothing else just makes people anxious.

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, Info, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useProductAccess } from "../../hooks/useProductAccess";
import { usePlanPrices } from "../../hooks/usePlanPrices";
import { tierOf } from "../../lib/entitlements";
import { dismissLimitNote, leftWords, limitKindOf, limitNotes, subscribeLimitNotes, wayUpButtons, type PlanCap } from "../../lib/planLimit";
import { sparkUsageVersion, subscribeSparkUsage } from "../../lib/sparkUsageRefresh";

export type CapacityBand = "warning" | "high" | "critical";

/** The locked thresholds. Shared with the server's bandFor(). */
const BAND_AT: Array<{ at: number; band: CapacityBand }> = [
  { at: 90, band: "critical" },
  { at: 80, band: "high" },
];

export function bandFor(pct: number): CapacityBand | null {
  for (const b of BAND_AT) if (pct >= b.at) return b.band;
  return null;
}

const STYLE: Record<CapacityBand, { wrap: string; icon: string; strong: string }> = {
  // yellow → orange → red, in that order, so the colour alone tells you how bad it is.
  warning:  { wrap: "border-amber-200 bg-amber-50 text-amber-900",   icon: "text-amber-600",  strong: "text-amber-950" },
  high:     { wrap: "border-orange-300 bg-orange-50 text-orange-900", icon: "text-orange-600", strong: "text-orange-950" },
  critical: { wrap: "border-rose-300 bg-rose-50 text-rose-900",       icon: "text-rose-600",   strong: "text-rose-950" },
};

export interface SparkCapacityBannerProps {
  /** What is filling up, in the client's words: "Lead Inbox", "Contacts", "Emails this month". */
  label: string;
  used: number;
  /** null = no limit (a SPARK Leads package, an enterprise contract) → nothing renders. */
  cap: number | null;
  /** True when the allowance genuinely has no ceiling. */
  unlimited?: boolean;
  /** The one thing the client can do about it — a button or a link. */
  action?: ReactNode;
  /**
   * Extra sentence for the full state, e.g. the Lead Inbox's "an inquiry from
   * your own website still comes through" (C7).
   */
  fullNote?: ReactNode;
  /** Force the banner on even below 80% — used when the thing is already full. */
  alwaysShow?: boolean;
  /** The server's own sentence (a near-limit note, 3.9), shown in place of the banner's "is 80% full" line. */
  sentence?: ReactNode;
  /** The "100 contacts left" line under the sentence (MOCKUP_PLAN_LIMITS section 5a). */
  left?: ReactNode;
  /** The x that closes the banner; no x without it. */
  onClose?: () => void;
  className?: string;
}

/**
 * The banner's percent, never rounded up (D-SPARK-BANNER-NO-LEFT-NO-CLOSE, 17 Nov 2026): 398 of 500 is
 * 79.6%, so no banner (the 80% start, Question 2) and never "80% full". PURE.
 */
export function capacityPct(used: number, cap: number): number {
  return Math.min(100, (used / cap) * 100);
}

/**
 * The near-limit sentence for SPARK contacts when no add's note is on the page (a page opened at 80%):
 * LUMEN lib/sparkContactCap.js contactNearWords, word for word. PURE.
 */
export function contactNearSentence(used: number, cap: number, free: boolean): string {
  const n = (x: number) => x.toLocaleString("en-US");
  const way = free ? "Upgrade to a paid SPARK plan for more." : "Choose a bigger contact volume on Plan & Pricing for more.";
  return `You have ${n(used)} ${used === 1 ? "contact" : "contacts"} of the ${n(cap)} your SPARK plan includes. ${way}`;
}

export function SparkCapacityBanner({
  label, used, cap, unlimited = false, action, fullNote, alwaysShow = false, sentence, left, onClose, className = "",
}: SparkCapacityBannerProps) {
  if (unlimited || cap == null || !Number.isFinite(cap) || cap <= 0) return null;

  const exact = capacityPct(used, cap);
  // Shown whole, rounded down: "79% full" at 79.6%, never 80%.
  const pct = Math.floor(exact);
  const band = bandFor(exact);
  if (!band && !alwaysShow) return null;

  const s = STYLE[band ?? "warning"];
  const remaining = Math.max(0, cap - used);
  const full = remaining <= 0;
  const Icon = full ? AlertTriangle : Info;

  return (
    <div className={`rounded-xl border px-4 py-3 ${s.wrap} ${className}`} role="status">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Icon className={`h-4 w-4 mt-0.5 flex-shrink-0 ${s.icon}`} aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-sm">
              {sentence ? sentence : full ? (
                <>
                  <strong className={s.strong}>{label} is full</strong>
                  {": "}
                  {used.toLocaleString()} of {cap.toLocaleString()}.
                </>
              ) : (
                <>
                  <strong className={s.strong}>{label} is {pct}% full</strong>
                  {": "}
                  {used.toLocaleString()} of {cap.toLocaleString()}{left ? "." : `, ${remaining.toLocaleString()} left.`}
                </>
              )}
            </div>
            {full && fullNote && <div className="mt-1 text-xs opacity-90">{fullNote}</div>}
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" title="Close" data-testid="spark-capacity-close" className="-mr-1 -mt-1 flex-shrink-0 rounded p-1 hover:bg-white/60 sm:order-last">
            <X className="h-4 w-4" />
          </button>
        )}
        {/* Phone (17 Nov walk, step 28): the way-up button may not keep the sentence's line wide;
            below sm it takes its own full-width line and its words wrap, so it never runs off. */}
        {action && !left && <div className="w-full min-w-0 sm:w-auto sm:flex-shrink-0">{action}</div>}
      </div>

      <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/70 overflow-hidden">
        <div
          className={`h-full transition-all ${
            band === "critical" ? "bg-rose-500" : band === "high" ? "bg-orange-500" : "bg-amber-400"
          }`}
          style={{ width: `${Math.max(2, pct)}%` }}
        />
      </div>
      {left && (
        <div className="mt-1.5 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="text-xs font-semibold" data-testid="spark-capacity-left">{left}</div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// The two plan allowances that already live on /api/v1/usage: contacts and the
// monthly email send. Same banner, same thresholds — the Lead Inbox feeds its
// own numbers because they come with the inbox list.
// ─────────────────────────────────────────────────────────────────────────────

interface UsageResponse {
  data: {
    usage: { emails_sent: number; contacts_count: number };
    limits: { emails_per_month: number; contacts_max: number };
  };
}

export function SparkUsageCapacityBanner({ metric, className }: { metric: "contacts" | "emails"; className?: string }) {
  const { get, ready } = useSparkApi();
  const [usage, setUsage] = useState<UsageResponse["data"] | null>(null);
  // 3.9 plan limits (MOCKUP_PLAN_LIMITS_2026-11-16 section 5a): the server's sentence from the add's
  // near-limit note, and a button that names the plan and its price in place of "See your plan".
  const notes = useSyncExternalStore(subscribeLimitNotes, limitNotes, limitNotes);
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const prices = usePlanPrices("spark");
  // D-USAGE-STRIP-STALE-AFTER-SAVE: read again when the page says its contacts changed.
  const version = useSyncExternalStore(subscribeSparkUsage, sparkUsageVersion, sparkUsageVersion);
  // The x (MOCKUP_PLAN_LIMITS 5a): closed at this count; the next add that moves the count shows it again.
  const [closedAt, setClosedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await get<UsageResponse>("/api/v1/usage");
        if (!cancelled) setUsage(r?.data ?? null);
      } catch {
        // No banner is better than a broken page — the Plans + Usage page still
        // shows the full picture.
        if (!cancelled) setUsage(null);
      }
    })();
    return () => { cancelled = true; };
  }, [get, ready, version]);

  if (!usage) return null;
  const isContacts = metric === "contacts";
  const cap = isContacts ? usage.limits.contacts_max : usage.limits.emails_per_month;
  // Enterprise contracts come back as a bespoke (effectively unlimited) number.
  const unlimited = !Number.isFinite(cap) || cap > 1_000_000_000;

  const used = isContacts ? usage.usage.contacts_count : usage.usage.emails_sent;
  const kind = isContacts ? "contacts" : "emails";
  const note = notes.find((c) => limitKindOf(c) === kind) || null;
  const shape: PlanCap = {
    setting: isContacts ? "CAP_SPARK_CONTACTS_ENFORCE" : "", limit: cap, used, unit: isContacts ? "contacts" : "emails a month",
    wayUp: { kind: "upgrade", label: "" }, sentence: note?.sentence || "",
  };
  const tier = tierOf(payload, "spark");
  const way = wayUpButtons(shape, { tier, prices })[0];
  // 3.9 section 5a: the sentence (the add's note, else the same words for a page opened near the plan),
  // "100 contacts left", the way up, and the x.
  const free = String(tier || "lite").toLowerCase() === "lite";
  const words = note?.sentence || (isContacts && !unlimited && cap > 0 ? contactNearSentence(used, cap, free) : undefined);
  if (closedAt !== null && closedAt === used) return null;

  return (
    <SparkCapacityBanner
      className={className}
      label={isContacts ? "Your contact plan" : "Your email sends this month"}
      used={used}
      cap={cap}
      unlimited={unlimited}
      sentence={words}
      left={leftWords(shape) || undefined}
      onClose={() => { setClosedAt(used); if (note) dismissLimitNote(note); }}
      action={
        <a
          href={way.href}
          data-testid="spark-capacity-wayup"
          className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-lg border border-current/30 bg-white/80 px-3 py-1.5 text-xs font-semibold hover:bg-white"
        >
          <span>{way.label}</span>
          {way.detail && <span className="font-normal">{way.detail}</span>}
        </a>
      }
    />
  );
}

export default SparkCapacityBanner;
