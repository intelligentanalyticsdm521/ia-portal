// argusWebhooks.ts - ARGUS > Connections > Webhooks (12 Nov 2026).
//
// Brandon, 12 Nov 2026: SPARK's Webhooks page (CRM & Marketing > Journeys & Automations >
// Webhooks: SPARK's event subscriptions plus Webhook deliveries) MOVES into ARGUS > Connections
// as ONE Webhooks page beside Webhook connections; old addresses redirect to the new place.
// (11 Nov 2026: integrations, webhooks "and whatnot" move to ARGUS.)
//
// THE GATE DOES NOT MOVE. The page is still SPARK's feature: its keys are SPARK's catalog keys
// (spark_webhooks, spark_webhook_deliveries), the route is wrapped in SPARK's product gate and the
// spark_webhooks plan wall (App.tsx), and the menu row locks on SPARK, not on ARGUS
// (MOVED_ROW_PRODUCT). A business without SPARK gets the same answer it got on the SPARK page.

/** The page's address: nested under ARGUS so the rail and menu stay on ARGUS (AppShell deriveProduct). */
export const ARGUS_WEBHOOKS_ROUTE = "/app/services/argus/webhooks";

/** The feature key that gates the page and its Deliveries tab (platform-api catalog rows, unchanged). */
export const WEBHOOKS_GATE_KEY = "spark_webhooks";
export const DELIVERIES_GATE_KEY = "spark_webhook_deliveries";
/** The Inbound webhooks group keeps the key its own page had (12 Nov 2026): its own plan wall. */
export const INBOUND_GATE_KEY = "spark_inbound_webhooks";
/** The product whose subscription the page needs (ProductGate). */
export const WEBHOOKS_PRODUCT = "spark";

/**
 * A menu row that moved into another product's menu keeps its own product's lock: the row sits in
 * ARGUS's menu, but SPARK being off (not ARGUS being off) is what locks it, as it did in SPARK's.
 */
export const MOVED_ROW_PRODUCT: Readonly<Record<string, string>> = Object.freeze({
  spark_webhooks: "spark",
  spark_webhook_deliveries: "spark",
});

export type WebhooksTab = "subscriptions" | "deliveries";
export const WEBHOOKS_TABS: ReadonlyArray<{ id: WebhooksTab; label: string }> = Object.freeze([
  { id: "subscriptions", label: "Event subscriptions" },
  { id: "deliveries", label: "Deliveries" },
]);

/** The open tab from the address (?tab=deliveries); Event subscriptions otherwise. */
export function webhooksTab(search: string | null | undefined): WebhooksTab {
  const q = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  return q.get("tab") === "deliveries" ? "deliveries" : "subscriptions";
}

/**
 * Where an old SPARK address lands (ServiceRouter, before the catalog lookup), keeping its own
 * query: /app/services/spark_webhooks opens Event subscriptions, spark_webhook_deliveries the
 * Deliveries tab, spark_inbound_webhooks the page (its Inbound webhooks group is the third box).
 * Null for every other key.
 */
export function movedWebhooksTarget(serviceKey: string | null | undefined, search = ""): string | null {
  const key = String(serviceKey || "");
  if (key !== WEBHOOKS_GATE_KEY && key !== DELIVERIES_GATE_KEY && key !== INBOUND_GATE_KEY) return null;
  const q = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  if (key === DELIVERIES_GATE_KEY) q.set("tab", "deliveries");
  const qs = q.toString();
  return qs ? `${ARGUS_WEBHOOKS_ROUTE}?${qs}` : ARGUS_WEBHOOKS_ROUTE;
}

/** The words on the page (one place, so help and tests read the same). */
export const WEBHOOKS_TITLE = "Webhooks";
export const WEBHOOKS_INTRO = "Every web address your business sends to or is called on, in one place: your workflows' webhook connections, and the SPARK events other systems are told about.";
export const WEBHOOKS_GROUPS = Object.freeze({
  connections: {
    label: "Workflow webhook connections",
    sentence: "Web addresses your workflows use: another system starts a workflow, or a workflow calls another system.",
    link: "Open Webhook connections",
    to: "/app/services/flow_custom_steps",
  },
  spark: {
    label: "SPARK events",
    sentence: "Tell another system the moment something happens in SPARK, like a new contact or a booked call. Every message is signed, retried and logged.",
  },
  inbound: {
    label: "Inbound webhooks",
    sentence: "Other systems send leads and events in: Stripe, Typeform, Zapier and the like. Each receiver has its own web address and makes or updates a contact, or starts an automation.",
  },
});
