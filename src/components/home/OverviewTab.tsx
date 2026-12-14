import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useArgusDoApi, useArgusDoEnabled } from "../../hooks/useArgusDo";
import { ArgusDailySummary } from "../argus/do/ArgusDailySummary";
import { TimeOffNeedsYou } from "../oliver/TimeOffNeedsYou";
import { WaitingOnReplyNeedsYou } from "../WaitingOnReply";
import { PayrollNeedsYou } from "../stella/PayrollNeedsYou";
import { EngagementAlertCallout } from "../insights/EngagementAlertCallout";
import { CommandDashboard, HomeAtAGlance } from "../../pages/command/CommandDashboard";
import { CommandAlerts } from "../../pages/command/CommandAlerts";
import { OverviewBriefing } from "./OverviewBriefing";

export function OverviewTab() {
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [showNumbers, setShowNumbers] = useState(false);
  // Any click that goes to Home (the rail's Home, the Overview tab) closes Your numbers or Alerts and shows the briefing:
  // each such click is a new history entry with its own key (clicked 12 Dec: from Your numbers, Home and Overview did
  // nothing, only Back to Overview worked). Opening a pane does not navigate, so this never closes one as it opens.
  const { key: visit } = useLocation();
  useEffect(() => { setShowNumbers(false); setShowAllAlerts(false); }, [visit]);
  const argusDoApi = useArgusDoApi();
  const argusDoOn = useArgusDoEnabled(useEffectiveTenantId()) === true;
  // A pane opened from low on the page starts at its own top (clicked 12 Dec: Your numbers opened scrolled to its bottom).
  const paneTop = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!showNumbers && !showAllAlerts) return;
    // After the pane's first paint (the Portal's <main> scrolls; a scroll in the same frame was undone by layout).
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => paneTop.current?.scrollIntoView({ block: "start" })));
    return () => cancelAnimationFrame(frame);
  }, [showNumbers, showAllAlerts]);

  if (showNumbers) {
    return (
      <>
        <section className="iadm-card scroll-mt-4 [overflow-anchor:none]" ref={paneTop}>
          <div className="iadm-card-body flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Your numbers</h2>
            <button type="button" onClick={() => setShowNumbers(false)} className="text-sm font-medium text-[#8B3DFF] hover:underline" data-home-numbers-back>
              Back to Overview
            </button>
          </div>
        </section>
        <div className="contents md:block md:[overflow-anchor:none]">
          <CommandDashboard />
        </div>
      </>
    );
  }

  if (showAllAlerts) {
    return (
      <section className="iadm-card scroll-mt-4 [overflow-anchor:none]" ref={paneTop}>
        <div className="iadm-card-body">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Alerts</h2>
            <button type="button" onClick={() => setShowAllAlerts(false)} className="text-sm font-medium text-[#8B3DFF] hover:underline">
              Back to Overview
            </button>
          </div>
          <CommandAlerts />
        </div>
      </section>
    );
  }

  return (
    <>
      <OverviewBriefing />
      <HomeAtAGlance />
      <div className="order-[-1] md:order-none"><EngagementAlertCallout platform="arion" variant="homeLink" /></div>
      {argusDoOn && <ArgusDailySummary api={argusDoApi} />}
      <WaitingOnReplyNeedsYou />
      <TimeOffNeedsYou />
      <PayrollNeedsYou />

      {/* Your numbers (step 2, shorter Overview): on md+ the Dashboard is one click away; on a phone it stays inline
          exactly as today (its "contents" wrapper lets the four OLIVER measures sit under the greeting). */}
      <section className="iadm-card hidden md:block" data-home-numbers-card>
        <div className="iadm-card-body flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Your numbers</h2>
            <p className="mt-1 text-sm text-gray-600">Jobs, invoices, requests, revenue and growth measures, with quick actions.</p>
          </div>
          <button type="button" onClick={() => setShowNumbers(true)} className="shrink-0 text-sm font-medium text-[#8B3DFF] hover:underline" data-home-numbers-open>
            See your numbers
          </button>
        </div>
      </section>
      <div className="contents md:hidden">
        <CommandDashboard />
      </div>

      <section className="iadm-card" aria-label="Needs attention">
        <div className="iadm-card-body flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Needs attention</h2>
            <p className="mt-1 text-sm text-gray-600">Review your alerts and anything that needs attention.</p>
          </div>
          <button type="button" onClick={() => setShowAllAlerts(true)} className="shrink-0 text-sm font-medium text-[#8B3DFF] hover:underline">
            See all
          </button>
        </div>
      </section>
    </>
  );
}
