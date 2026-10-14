// OliverWorkflowsPage - OLIVER -> Workflow & Automations -> Workflows.
//
// Process-flow phase 2 (SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13 section 0.1):
// one store of flows, each menu a filtered view. This page is the flow list
// filtered by the "oliver" tag, opening the same builder as SPARK Journeys and
// ARGUS Workflows. A flow made in SPARK that gained an OLIVER step shows here
// once its owner answered "Also show this under OLIVER Workflows?" with yes.
//
// It REPLACES OliverAutomationsPage (deleted 2026-10-14): that page's rule
// switches ran on OLIVER's own rule runner and its seeded default automations
// were rows nothing ran; the rule library becomes templates here.
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { FlowsList } from "../../components/flows/FlowsList";

export function OliverWorkflowsPage() {
  return (
    <OliverPageWrapper
      title="Workflows"
      subtitle="Steps that run on their own when something happens: a booking is confirmed, a job is finished, an invoice is paid."
      loading={false}
      error={null}
    >
      <FlowsList tag="oliver" newTags={["oliver"]} newLabel="New workflow" noun="workflow" eyebrow="OLIVER · Workflow" product="oliver" templates
        emptyWords="No workflows yet. Start one with New workflow, or from a template. A SPARK journey with an OLIVER step can show here too." />
    </OliverPageWrapper>
  );
}

export default OliverWorkflowsPage;
