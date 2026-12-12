import { useState } from "react";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useArgusDoApi, useArgusDoEnabled } from "../../hooks/useArgusDo";
import { ArgusDailySummary } from "../argus/do/ArgusDailySummary";
import { TimeOffNeedsYou } from "../oliver/TimeOffNeedsYou";
import { WaitingOnReplyNeedsYou } from "../WaitingOnReply";
import { PayrollNeedsYou } from "../stella/PayrollNeedsYou";
import { EngagementAlertCallout } from "../insights/EngagementAlertCallout";
import { CommandDashboard, HomeAtAGlance } from "../../pages/command/CommandDashboard";
import { CommandAlerts } from "../../pages/command/CommandAlerts";

export function OverviewTab() {
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const argusDoApi = useArgusDoApi();
  const argusDoOn = useArgusDoEnabled(useEffectiveTenantId()) === true;

  if (showAllAlerts) {
    return (
      <section className="iadm-card">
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
      <HomeAtAGlance />
      {/* Phone Home (Codex phone r5, 9 Dec 2026): Digital Presence set-up items, one tap to the Dashboard list. */}
      <div className="order-[-1] md:order-none"><EngagementAlertCallout platform="arion" variant="homeLink" /></div>
      {argusDoOn && <ArgusDailySummary api={argusDoApi} />}
      <WaitingOnReplyNeedsYou />
      <TimeOffNeedsYou />
      <PayrollNeedsYou />

      <div className="contents md:block">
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
