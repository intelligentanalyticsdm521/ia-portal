// ProductWorkflowsPage - ARION -> Workflows and STELLA -> Workflows.
//
// Process-flow phase 3 (scope 0.1, Brandon 13 Oct 2026: "One backend design.
// Front end filters based on tags."). One store of flows (core.flow); each
// product's menu is the same list filtered by its tag, opening the same
// builder as SPARK Journeys, OLIVER Workflows and ARGUS Workflows. A flow made
// elsewhere that gained an ARION or STELLA step shows here once its owner
// answered "Also show this under ARION Workflows?" yes. Steps the plan does
// not include show locked in the builder with the plan they need; the page
// itself is gated by the product's flow key (arion_flows, stella_flows).
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { FlowsList } from "../../components/flows/FlowsList";

export type WorkflowsProduct = "arion" | "stella";

/** What each product's page says. The product is the flow tag and the builder's accent. */
export const PRODUCT_WORKFLOWS: Record<WorkflowsProduct, { name: string; subtitle: string; empty: string; placeholder: string }> = {
  arion: {
    name: "ARION",
    subtitle: "Steps that run on their own when something happens on your website: a form is sent, a review comes in, a page is published.",
    empty: "No workflows yet. Start one with New workflow, or from a template. A journey or workflow made elsewhere with a website step can show here too.",
    placeholder: "Website inquiry follow-up",
  },
  stella: {
    name: "STELLA",
    subtitle: "Steps that run on their own when something happens in your books: an expense is booked, a month is closed, a report is due.",
    empty: "No workflows yet. Start one with New workflow, or from a template. A workflow made elsewhere with a STELLA step can show here too.",
    placeholder: "Monthly report to my accountant",
  },
};

export function ProductWorkflowsPage({ product }: { product: WorkflowsProduct }) {
  const words = PRODUCT_WORKFLOWS[product];
  return (
    <OliverPageWrapper title="Workflows" subtitle={words.subtitle} loading={false} error={null}>
      <FlowsList tag={product} newTags={[product]} newLabel="New workflow" noun="workflow" eyebrow={`${words.name} · Workflow`} product={product} templates
        emptyWords={words.empty} namePlaceholder={words.placeholder} />
    </OliverPageWrapper>
  );
}

export default ProductWorkflowsPage;
