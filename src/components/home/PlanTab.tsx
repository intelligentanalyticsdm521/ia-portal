// components/home/PlanTab.tsx - Home > Plan (Home redesign, behind HOME_TEAM). Rewritten by Claude 12 Dec 2026
// (Brandon: only Claude writes IDA code).
//
// Shows the SAME Strategic Business Plan screen Ask IDA shows (PlanTabsPage with SBP_TABS, else
// StrategicBusinessPlanPage), with no chat beside it: Ask IDA from the plan opens the Ask IDA panel (the page's own
// fallback). The plan keeps its own ?tab=/plan=/sub= words; Home's word is ?home=plan, so the two never collide.
// Without IDA as your manager there is no plan, so the tab says what brings it and offers no chat.
import { Link } from "react-router-dom";
import { IDA_MANAGERS_ENABLED, SBP_TABS } from "../../config/featureFlags";
import { chatViewRoute } from "../../lib/agentNav";
import { PlanTabsPage } from "../../pages/ida/PlanTabsPage";
import { StrategicBusinessPlanPage } from "../../pages/ida/StrategicBusinessPlanPage";

export function PlanTab() {
  return (
    <div className="min-w-0" data-home-plan>
      {IDA_MANAGERS_ENABLED ? (
        <>
          <p className="mb-4 text-right text-sm">
            <Link to={chatViewRoute("plan")} className="hover:underline" style={{ color: "#8B3DFF" }}>
              Talk it through with IDA in the full chat
            </Link>
          </p>
          {SBP_TABS ? <PlanTabsPage /> : <StrategicBusinessPlanPage />}
        </>
      ) : (
        <div className="iadm-card">
          <div className="iadm-card-body">Your Strategic Business Plan comes with IDA as your manager.</div>
        </div>
      )}
    </div>
  );
}
