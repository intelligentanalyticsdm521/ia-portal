// OliverWorkflowsPage - OLIVER -> Workflow & Automations -> Workflows.
//
// Process-flow phase 2 (SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13 section 0.1):
// one store of flows, each menu a filtered view. This page is the flow list
// filtered by the "oliver" tag, opening the same builder as SPARK Journeys and
// ARGUS Workflows. A flow made in SPARK that gained an OLIVER step shows here
// once its owner answered "Also show this under OLIVER Workflows?" yes.
//
// Phase 3 (15 Oct 2026): OLIVER's rules (booking and invoice confirmations,
// auto-assign, invoice on complete, review requests) and the quote follow-up
// and overdue invoice reminders are each the business's own system flow
// (platform-api templates oliver_*; oliver-api lib/systemFlows.js switched
// them from the old rule switches). They are listed here with every other
// OLIVER flow: Switch on / Switch off is their switch, History is their runs,
// and a message step's form is the wording. The Rules and Message templates
// tabs, the rule engine they drove and oliver-api's rule routes are deleted.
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
