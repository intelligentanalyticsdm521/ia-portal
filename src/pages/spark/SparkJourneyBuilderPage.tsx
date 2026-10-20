// SparkJourneyBuilderPage - SPARK -> Journeys & Automations -> Journeys.
//
// 2026-10-14 (process-flow phase 1): journeys run on the one process-flow
// engine. The page lists the flows tagged "spark" (core.flow, via platform-api
// /me/flows); New journey creates one and opens FlowBuilderModal.
//
// Phase 2 (2026-10-14): "Start from a template" makes a journey from a flow
// template (the four recipes that used to be switches on the deleted
// Automations page: welcome, nudge quiet contacts, win back, birthday).
//
// Phase 3 (2026-10-15): the "Legacy journeys" section (lumen.automation rows)
// and the legacy editor it opened (components/spark/journeyFlow/*) are
// DELETED. The page is only core.flow.
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { FlowsList } from "../../components/flows/FlowsList";

export function SparkJourneyBuilderPage() {
  return (
    <SparkPageShell
      title="Journeys"
      subtitle="Steps that run for each person on their own: emails, waits, tags and calls."
      help="New workflow makes a workflow and opens it in the builder; Start from a template makes one with its steps laid out. Pick a trigger from the list on the left (on a schedule, when something happens, or by hand), then click steps on the left to add them; each one's options open on the right. Switch on starts it."
      loading={false}
      error={null}
    >
      <FlowsList tag="spark" newTags={["spark"]} newLabel="New workflow" noun="workflow" eyebrow="SPARK · Workflow" product="spark" templates
        emptyWords="No workflows here yet. Start one with New workflow, or from a template." />
    </SparkPageShell>
  );
}

export default SparkJourneyBuilderPage;
