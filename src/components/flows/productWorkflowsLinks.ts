// productWorkflowsLinks — each product's door into the one Workflow Builder.
//
// 23 Oct 2026 (Brandon): "we shouldn't have anything with it's own menu item,
// they should fit into another appropriate menu navigation if they are still
// needed as their own nav screen. Nothing is 'on it's own'." ARION's Workflows
// section held one row, and OLIVER's Workflows row was the one flow list
// filtered to OLIVER. Both are gone from the menu, the way STELLA's went the
// same day (stella/stellaDashboard STELLA_WORKFLOWS_LINK): a product's
// workflows are ARGUS > Workflows filtered to it (?tag=<product>), and the
// product's Dashboard links there.
//
// The plan does not change: the product's own key still gates its workflows
// (ArgusWorkflowsPage walls the filtered list on WORKFLOW_PRODUCT_FILTERS
// gate), and a person whose menu held the old row still gets the link.
//
// Pure (no React), so a node test can read it.

export type ProductWorkflowsLinkProduct = "arion" | "oliver";

export interface ProductWorkflowsLink {
  route: string;
  label: string;
  detail: string;
  /** The key that held the old menu row, and still gates the product's workflows. */
  gate: string;
  /** data-tour on the Dashboard link, for the page tour. */
  tour: string;
}

export const PRODUCT_WORKFLOWS_LINKS: Readonly<Record<ProductWorkflowsLinkProduct, ProductWorkflowsLink>> = Object.freeze({
  arion: {
    route: "/app/services/argus_workflows?tag=arion",
    label: "Workflows for your website",
    detail: "Steps that run on their own when a form is sent, a review comes in or a page is published. They live in the one Workflow Builder, under Automations & Integrations.",
    gate: "arion_flows",
    tour: "arion-dashboard-workflows",
  },
  oliver: {
    route: "/app/services/argus_workflows?tag=oliver",
    label: "Workflows for your office",
    detail: "Steps that run on their own when a booking is confirmed, a job is finished or an invoice is paid. They live in the one Workflow Builder, under Automations & Integrations.",
    gate: "oliver_automations",
    tour: "oliver-dashboard-workflows",
  },
});

/**
 * Is the link for this person? null = every page (an owner). A role-filtered
 * person (OLIVER's office roles) gets it when their menu held the old row, or
 * has ARGUS > Workflows.
 */
export function productWorkflowsLinkFor(product: ProductWorkflowsLinkProduct, allowedServiceKeys: string[] | null): boolean {
  if (!allowedServiceKeys) return true;
  return allowedServiceKeys.includes(PRODUCT_WORKFLOWS_LINKS[product].gate) || allowedServiceKeys.includes("argus_workflows");
}

/**
 * Old OLIVER address -> its new home (ARION's is arion/arionNavMap
 * MOVED_ARION_KEYS). ServiceRouter redirects, keeping the old address's query
 * (?flow= opens that workflow).
 */
export const MOVED_WORKFLOW_KEYS: Readonly<Record<string, string>> = Object.freeze({
  oliver_automations: "argus_workflows?tag=oliver",
});

export function movedWorkflowTarget(key: string | null | undefined, search = ""): string | null {
  const to = key ? MOVED_WORKFLOW_KEYS[key] : undefined;
  if (!to) return null;
  const [base, q] = to.split("?");
  const params = new URLSearchParams(q || "");
  new URLSearchParams(search || "").forEach((v, k) => { if (!params.has(k)) params.set(k, v); });
  const qs = params.toString();
  return `/app/services/${base}${qs ? `?${qs}` : ""}`;
}
