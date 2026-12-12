// EngagementAlertCallout — the big top-of-dashboard call-out (Brandon
// 2026-07-26): every platform dashboard leads with its open engagement
// alerts, not just the home Alerts tab. Same feed (core.engagement_alert via
// LUMEN), filtered to one platform, top two by severity. Renders nothing
// when the tenant is in good shape — zero footprint is the success state.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { launchJourneyStep } from "../walkthroughs/walkthroughLaunchBus";
import { useBreakpoint } from "../../hooks/useBreakpoint";

interface EngagementAlert {
  id: number;
  key: string;
  platform: string;
  severity: "setup" | "risk" | "stale";
  title: string;
  description: string;
  href?: string | null;
  walkthroughId?: string | null;
}

const STYLE: Record<EngagementAlert["severity"], { box: string; chip: string; label: string }> = {
  setup: { box: "border-sky-300 bg-sky-50", chip: "bg-sky-600", label: "GET SET UP" },
  risk:  { box: "border-rose-300 bg-rose-50", chip: "bg-rose-600", label: "NEEDS ATTENTION" },
  stale: { box: "border-amber-300 bg-amber-50", chip: "bg-amber-600", label: "GONE QUIET" },
};

/** How many set-up rows the phone card shows before "Show all" (Codex phone r5, 9 Dec 2026). */
export const PHONE_SETUP_VISIBLE = 3;

/** The phone's set-up rows, one per line: Not done, the title, an arrow that opens it. */
function SetupRows({ items, limit }: { items: EngagementAlert[]; limit: number }) {
  return (
    <ul className="divide-y divide-slate-200" data-setup-checklist>
      {items.slice(0, limit).map((a) => {
        const row: ReactNode = (
          <>
            <span className="flex-shrink-0 rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold text-white">NOT DONE</span>
            <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">{a.title}</span>
            <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-500" aria-hidden />
          </>
        );
        const cls = "flex min-h-[44px] w-full items-center gap-2 px-3 py-2 text-left";
        return (
          <li key={a.id}>
            {a.href ? <Link to={a.href} className={cls}>{row}</Link>
              : a.walkthroughId ? <button type="button" onClick={() => launchJourneyStep(a.walkthroughId!, "explain")} className={cls}>{row}</button>
                : <div className={cls}>{row}</div>}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * variant "full" (default): the call-out as it was. "top": the phone's compact set-up card (first three, Show all),
 * drawn above the site picker. "homeLink": one row on Home that opens the Dashboard's list. hideSetupOnPhone: the
 * Dashboard's own call-out leaves the set-up rows to the top card on a phone.
 */
export function EngagementAlertCallout({ platform, onSetupCount, variant = "full", hideSetupOnPhone = false }: {
  platform: "spark" | "oliver" | "arion";
  onSetupCount?: (n: number) => void;
  variant?: "full" | "top" | "homeLink";
  hideSetupOnPhone?: boolean;
}) {
  const spark = useSparkApi();
  // A phone shows the set-up items as a compact checklist (one row each, Not done and an arrow): six cards were a long
  // scroll (Codex phone regrade, 9 Dec 2026). Wider screens keep the cards.
  const { isPhone } = useBreakpoint();
  const [alerts, setAlerts] = useState<EngagementAlert[]>([]);
  const [setupCount, setSetupCount] = useState(0);

  const load = useCallback(async () => {
    if (!spark.ready) return;
    try {
      if (variant === "full" && !(hideSetupOnPhone && isPhone)) await spark.post("/api/v1/engagement-alerts/run", {}).catch(() => {});
      else if (variant === "top") await spark.post("/api/v1/engagement-alerts/run", {}).catch(() => {});
      const r = await spark.get<{ data: { alerts: EngagementAlert[] } }>("/api/v1/engagement-alerts");
      const mine = (r.data?.alerts || []).filter((a) => a.platform === platform);
      const nSetup = mine.filter((a) => a.severity === "setup").length;
      setSetupCount(nSetup);
      onSetupCount?.(nSetup);
      // every set-up item shows (the count above says how many), then other alerts up to two in all
      const setup = mine.filter((x) => x.severity === "setup");
      setAlerts([...setup, ...mine.filter((x) => x.severity !== "setup")].slice(0, Math.max(2, setup.length)));
    } catch { /* callout is additive — the dashboard renders regardless */ }
  }, [spark, platform, onSetupCount, variant, hideSetupOnPhone, isPhone]);

  useEffect(() => { load(); }, [load]);

  async function dismiss(id: number) {
    try {
      await spark.post(`/api/v1/engagement-alerts/${id}/dismiss`, {});
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch { /* leave visible */ }
  }

  const [showAll, setShowAll] = useState(false);
  const setupItems = alerts.filter((a) => a.severity === "setup");
  if (variant === "homeLink") {
    if (!isPhone || setupCount === 0) return null;
    return (
      <Link to="/app/services/arion_dashboard" data-home-setup-link className="mb-3 flex min-h-[48px] items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-left">
        <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">Digital Presence: {setupCount} {setupCount === 1 ? "thing" : "things"} to set up</span>
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-500" aria-hidden />
      </Link>
    );
  }
  if (variant === "top") {
    if (!isPhone || setupItems.length === 0) return null;
    const more = setupItems.length > PHONE_SETUP_VISIBLE;
    return (
      <section className="mb-3 overflow-hidden rounded-lg border border-sky-300 bg-sky-50" id="setup-checklist" data-setup-callout data-setup-top>
        <div className="px-3 pt-2 text-sm font-bold text-slate-900" data-setup-count>
          Set-up items ({setupCount})
          <span className="block text-[11px] font-normal text-slate-600">About your first website; each item names it.</span>
        </div>
        <SetupRows items={setupItems} limit={showAll ? setupItems.length : PHONE_SETUP_VISIBLE} />
        {more && (
          <button type="button" data-setup-show-all onClick={() => setShowAll((v) => !v)} className="min-h-[44px] w-full border-t border-sky-200 px-3 text-sm font-semibold text-sky-800">
            {showAll ? "Show fewer" : `Show all (${setupItems.length})`}
          </button>
        )}
      </section>
    );
  }
  if (!alerts.length) return null;
  return (
    <div className="space-y-2 mb-4" data-setup-callout>
      {setupCount > 0 && !(hideSetupOnPhone && isPhone) && (
        <div className="text-xs font-semibold text-slate-700" data-setup-count>
          {setupCount} {setupCount === 1 ? "thing" : "things"} to set up
          {platform === "arion" ? <span className="font-normal text-slate-500">. These are about your first website (each one names it), not the website picked at the top.</span> : null}
        </div>
      )}
      {isPhone && !hideSetupOnPhone && setupItems.length > 0 && (
        <div className="rounded-lg border border-sky-300 bg-sky-50"><SetupRows items={setupItems} limit={setupItems.length} /></div>
      )}
      {alerts.filter((a) => !(isPhone && a.severity === "setup")).map((a) => {
        const s = STYLE[a.severity] || STYLE.stale;
        return (
          <div key={a.id} className={`rounded-lg border-2 px-4 py-3 ${s.box}`}>
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold text-white flex-shrink-0 ${s.chip}`}>{s.label}</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900">{a.title}</div>
                <div className="text-xs text-slate-600 mt-0.5">{a.description}</div>
                <div className="mt-2 flex items-center gap-3">
                  {a.walkthroughId && (
                    <button onClick={() => launchJourneyStep(a.walkthroughId!, "explain")}
                      className="rounded bg-[#0B1C24] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#123246]">
                      Show me how
                    </button>
                  )}
                  {a.href && <Link to={a.href} className="text-xs font-semibold underline text-slate-700">Open →</Link>}
                </div>
              </div>
              <button onClick={() => dismiss(a.id)} className="text-slate-400 hover:text-slate-700" aria-label="Dismiss alert">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default EngagementAlertCallout;
