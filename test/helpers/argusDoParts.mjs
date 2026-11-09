// test/helpers/argusDoParts.mjs - one of every Part the /argus/do contract names
// (scope SCOPE_ARGUS_DOES_IT_2026-11-06, Turn = { parts: Part[] }), shared by
// test/argus-do-lib.test.mjs and test/argus-do-render.test.mjs.
export const ALL_PARTS = [
  { type: "text", text: "About $48,200 for January to March, 12% more than last year." },
  { type: "link", label: "Open the forecast in Insights", href: "/app/services/spark_sales_forecast" },
  { type: "sources", text: "From: Insights > Sales forecast, your booked jobs and 9 open quotes." },
  { type: "suggestions", items: [{ id: "s1", title: "Win back 142 customers", why: "Quiet for 90+ days.", kind: "do", ask: "Email the 142 quiet customers a win-back offer" }, { id: "s2", title: "Turn on Quote follow-up", why: "So it happens on its own.", kind: "turn_on", ask: "Turn on Quote follow-up" }] },
  { type: "permission", request: { id: "req-1", kind: "send.campaign", tool: "campaign.schedule", title: "ARGUS wants to send an email campaign", bullets: ["To 142 customers quiet 90+ days"], previews: [{ label: "See it", href: "/app/services/spark_campaigns?id=c1" }], usageText: "Uses about 1% of this month's AI usage.", undoText: "You can undo it until it sends.", alwaysLabel: "Always allow campaigns under 200 people", limit: { maxRecipients: 200 } } },
  { type: "steps", items: [{ label: "Found 142 customers", state: "done" }, { label: "Writing the email", state: "working" }, { label: "Scheduling", state: "failed" }] },
  { type: "done", summary: "\"Spring is coming\" goes to 142 customers Tuesday at 9:00 am.", links: [{ label: "Open it", href: "/app/services/spark_campaigns?id=c1" }], undo: { actionId: "act-1", until: "it sends" } },
  { type: "refused", text: "Refunds are Never for your business. Only you can change that, in Settings." },
];
