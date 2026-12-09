import { useState } from "react";
import { useAppState } from "../app/AppState";
import { CommandDashboard } from "./command/CommandDashboard";
import { CommandCalendar } from "./command/CommandCalendar";
import { CommandAlerts } from "./command/CommandAlerts";
import { greetingFor } from "../lib/greeting";
import { useEffectiveTenantId } from "../lib/tenantContext";
import { useArgusDoApi, useArgusDoEnabled } from "../hooks/useArgusDo";
import { ArgusDailySummary } from "../components/argus/do/ArgusDailySummary";
// Paid time off (mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08, D17 decision 2): waiting time off requests under "Needs you".
import { TimeOffNeedsYou } from "../components/oliver/TimeOffNeedsYou";
// People waiting on a reply (Conversations and Service Requests together), 8 Dec 2026, Q5.
import { WaitingOnReplyNeedsYou } from "../components/WaitingOnReply";
// STELLA Payroll setup: the lines the morning Iowa check left (Brandon 8 Dec 2026).
import { PayrollNeedsYou } from "../components/stella/PayrollNeedsYou";
import { EngagementAlertCallout } from "../components/insights/EngagementAlertCallout";

type Tab = "dashboard" | "calendar" | "alerts";

export function OverviewPage() {
  const { active } = useAppState();
  const [tab, setTab] = useState<Tab>("dashboard");
  // ARGUS does it (scope SCOPE_ARGUS_DOES_IT_2026-11-06, mockup tab 7): the daily summary card, only when it is on for the business.
  const argusDoApi = useArgusDoApi();
  const argusDoOn = useArgusDoEnabled(useEffectiveTenantId()) === true;

  return (
    // insights-shell (2026-07-26): home matches the insights surfaces —
    // 80% of the content area, max 1600px, centered.
    // Codex phone round 2 (9 Dec 2026): on a phone this is a column so the four OLIVER measures (inside the Dashboard
    // tab) can sit right under the greeting (order); from md up it is the block it was, nothing moves.
    <div className="insights-shell flex flex-col gap-4 px-2 md:block md:space-y-4 lg:px-0">
      <section className="iadm-card order-[-2] md:order-none">
        <div className="iadm-card-body flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Home</h1>
            <p className="mt-1 text-sm text-gray-600">
              {greetingFor(new Date().getHours())}. Here's what's happening at{" "}
              <span className="font-medium">{active?.tenant?.tenantFullName || active?.tenant?.tenantName || "your business"}</span>.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 text-xs text-gray-500">
            <div>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
            {/* Codex rest r4 (product-scores-agree): the product score cards sit far down Home; one jump to them. */}
            {tab === "dashboard" && (
              <a href="#home-product-scores" data-home-scores-jump className="font-medium text-[#EF6C33] hover:underline"
                onClick={(e) => { e.preventDefault(); document.getElementById("home-product-scores")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
                Product scores ↓
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Phone Home (Codex phone r5, 9 Dec 2026): Digital Presence set-up items, one tap to the Dashboard list. */}
      <div className="order-[-1] md:order-none"><EngagementAlertCallout platform="arion" variant="homeLink" /></div>
      {argusDoOn && <ArgusDailySummary api={argusDoApi} />}
      <WaitingOnReplyNeedsYou />
      <TimeOffNeedsYou />
      <PayrollNeedsYou />

      <nav className="flex border-b border-gray-200">
        {(["dashboard", "calendar", "alerts"] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px capitalize ${
              tab === t ? "border-[#EF6C33] text-[#EF6C33]" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}>
            {t}
          </button>
        ))}
      </nav>

      <div className="contents md:block">
        {tab === "dashboard" && <CommandDashboard />}
        {tab === "calendar" && <CommandCalendar />}
        {tab === "alerts" && <CommandAlerts />}
      </div>
    </div>
  );
}
