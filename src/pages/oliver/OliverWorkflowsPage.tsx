// OliverWorkflowsPage - OLIVER -> Workflow & Automations -> Workflows.
//
// Process-flow phase 2 (SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13 section 0.1):
// one store of flows, each menu a filtered view. The Workflows tab is the flow
// list filtered by the "oliver" tag, opening the same builder as SPARK Journeys
// and ARGUS Workflows. A flow made in SPARK that gained an OLIVER step shows
// here once its owner answered "Also show this under OLIVER Workflows?" yes.
//
// Rules and Message templates (15 Oct 2026, verdict M2): OLIVER's rule library
// (oliver.automation_rule) still runs on oliver-api's rule runner
// (lib/automationDispatcher.js) and sends booking and invoice confirmations,
// assigns crews, makes invoices and asks for reviews. Until phase 3 turns each
// rule into a template flow, its switch, its runs and its messages live on
// these two tabs (scope D3: the switch stays on the feature's page). They are
// the deleted OliverAutomationsPage's code, reused as components.
import { useSearchParams } from "react-router-dom";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { FlowsList } from "../../components/flows/FlowsList";
import { OliverRulesTab } from "../../components/oliver/automations/OliverRulesTab";
import { OliverMessageTemplatesTab } from "../../components/oliver/automations/OliverMessageTemplatesTab";
import { OLIVER_TAB } from "../../config/productTheme";

export type OliverWorkflowsTab = "workflows" | "rules" | "messages";

/** The tabs, Workflows first. */
export const OLIVER_WORKFLOWS_TABS: Array<{ key: OliverWorkflowsTab; label: string }> = [
  { key: "workflows", label: "Workflows" },
  { key: "rules", label: "Rules" },
  { key: "messages", label: "Message templates" },
];

/** ?tab= -> the tab; anything else is Workflows. */
export function oliverWorkflowsTabFrom(v: string | null): OliverWorkflowsTab {
  return v === "rules" || v === "messages" ? v : "workflows";
}

export function OliverWorkflowsPage() {
  const [params, setParams] = useSearchParams();
  const tab = oliverWorkflowsTabFrom(params.get("tab"));
  const setTab = (t: OliverWorkflowsTab) => setParams(t === "workflows" ? {} : { tab: t }, { replace: true });
  return (
    <OliverPageWrapper
      title="Workflows"
      subtitle="Steps that run on their own when something happens: a booking is confirmed, a job is finished, an invoice is paid."
      loading={false}
      error={null}
    >
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" data-oliver-workflows-tabs>
        {OLIVER_WORKFLOWS_TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={`rounded-lg border px-3.5 py-1.5 text-[13px] font-semibold ${tab === t.key ? OLIVER_TAB.on : OLIVER_TAB.off}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "workflows" && (
        <FlowsList tag="oliver" newTags={["oliver"]} newLabel="New workflow" noun="workflow" eyebrow="OLIVER · Workflow" product="oliver" templates
          emptyWords="No workflows yet. Start one with New workflow, or from a template. A SPARK journey with an OLIVER step can show here too." />
      )}
      {tab === "rules" && <OliverRulesTab />}
      {tab === "messages" && <OliverMessageTemplatesTab />}
    </OliverPageWrapper>
  );
}

export default OliverWorkflowsPage;
