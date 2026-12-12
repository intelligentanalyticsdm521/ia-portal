// components/home/PlanTab.tsx - Home > Plan (build step 4 of the approved Home redesign, behind HOME_TEAM). Hosts the
// SAME Strategic Business Plan screen Ask IDA shows (PlanTabsPage when SBP_TABS, else StrategicBusinessPlanPage), with
// no chat beside it: asking from it opens the Ask IDA panel (PlanTabsPage's own onAsk fallback). The plan uses its
// own ?tab=/plan=/sub= words; Home keeps ?home=plan (lib/homeTabs.ts), so the two never collide.
import { Link } from "react-router-dom";
import { IDA_MANAGERS_ENABLED, SBP_TABS } from "../../config/featureFlags";
import { chatViewRoute } from "../../lib/agentNav";
import { PlanTabsPage } from "../../pages/ida/PlanTabsPage";
import { StrategicBusinessPlanPage } from "../../pages/ida/StrategicBusinessPlanPage";

export function PlanTab() {
  if (!IDA_MANAGERS_ENABLED) {
    return (
      <div className="min-w-0" data-home-plan>
        <div className="iadm-card">
          <div className="iadm-card-body">
            Your Strategic Business Plan comes with IDA as your manager.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0" data-home-plan>
      <div className="mb-4 flex items-center justify-end gap-4 text-sm text-muted-foreground">
        <Link to={chatViewRoute("plan")} className="shrink-0 hover:underline" style={{ color: "#8B3DFF" }}>
          Talk it through with IDA in the full chat
        </Link>
      </div>
      {SBP_TABS ? <PlanTabsPage /> : <StrategicBusinessPlanPage />}
    </div>
  );
}
