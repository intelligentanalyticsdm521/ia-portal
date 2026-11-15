// ArgusWebhooksPage - ARGUS > Connections > Webhooks (/app/services/argus/webhooks).
//
// 12 Nov 2026 (Brandon): SPARK's Webhooks page (CRM & Marketing > Journeys & Automations >
// Webhooks) and its Webhook deliveries move into ARGUS > Connections as ONE Webhooks page beside
// Webhook connections. Three groups, clearly apart:
//   1. Workflow webhook connections: the existing page (flow_custom_steps), one link away.
//   2. SPARK events: SPARK's event subscriptions and the delivery log as two tabs. These ARE the
//      SPARK pages (SparkWebhooksPage, SparkWebhookDeliveriesPage) drawn embedded, so every
//      control they had is here (Gate D list: knowledge-base/projects/
//      PARITY_SPARK_WEBHOOKS_TO_ARGUS_2026-11-12.md; test/argus-webhooks-move.test.mjs).
//   3. Inbound webhooks (added 12 Nov 2026, Brandon): SPARK's Inbound webhooks page, other systems
//      sending leads in, drawn embedded as its own third group (not a tab of SPARK events: those
//      are messages going OUT, this is the other direction, and it has its own list and detail).
// The gate is SPARK's: the route is wrapped in SPARK's product gate and the spark_webhooks plan
// wall (App.tsx); the Deliveries tab and the Inbound group each add their own key's wall.
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Send, ListChecks, Webhook, Inbox } from "lucide-react";
import { SparkWebhooksPage } from "../spark/SparkWebhooksPage";
import { SparkWebhookDeliveriesPage } from "../spark/SparkWebhookDeliveriesPage";
import { SparkInboundWebhooksPage } from "../spark/SparkInboundWebhooksPage";
import { PlanWall } from "../../components/PlanWall";
import {
  ARGUS_WEBHOOKS_ROUTE, DELIVERIES_GATE_KEY, INBOUND_GATE_KEY, WEBHOOKS_GROUPS, WEBHOOKS_INTRO, WEBHOOKS_TABS, WEBHOOKS_TITLE,
  webhooksTab, type WebhooksTab,
} from "../../lib/argusWebhooks";

const TAB_ICON: Record<WebhooksTab, typeof Send> = { subscriptions: Send, deliveries: ListChecks };

export function ArgusWebhooksPage() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const tab = webhooksTab(search);

  function open(next: WebhooksTab) {
    const q = new URLSearchParams(search.replace(/^\?/, ""));
    if (next === "deliveries") q.set("tab", "deliveries"); else q.delete("tab");
    const qs = q.toString();
    navigate(qs ? `${ARGUS_WEBHOOKS_ROUTE}?${qs}` : ARGUS_WEBHOOKS_ROUTE);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6" data-argus-webhooks>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">{WEBHOOKS_TITLE}</h1>
        <p className="mt-1 text-sm text-gray-500">{WEBHOOKS_INTRO}</p>
      </section>

      <section className="rounded-lg border bg-white p-4" data-webhooks-group="connections">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <Webhook className="h-4 w-4 text-gray-500" /> {WEBHOOKS_GROUPS.connections.label}
            </h2>
            <p className="mt-1 text-xs text-gray-500">{WEBHOOKS_GROUPS.connections.sentence}</p>
          </div>
          <Link to={WEBHOOKS_GROUPS.connections.to} className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            {WEBHOOKS_GROUPS.connections.link}
          </Link>
        </div>
      </section>

      <section className="rounded-lg border bg-white p-4" data-webhooks-group="spark">
        <h2 className="text-sm font-semibold text-gray-900">{WEBHOOKS_GROUPS.spark.label}</h2>
        <p className="mt-1 text-xs text-gray-500">{WEBHOOKS_GROUPS.spark.sentence}</p>
        <div role="tablist" aria-label={WEBHOOKS_GROUPS.spark.label} className="mt-3 flex w-fit items-center gap-1 rounded-lg bg-slate-100 p-1">
          {WEBHOOKS_TABS.map((t) => {
            const Icon = TAB_ICON[t.id];
            const on = t.id === tab;
            return (
              <button key={t.id} type="button" role="tab" aria-selected={on} data-webhooks-tab={t.id} onClick={() => open(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${on ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
        <div role="tabpanel">
          {tab === "deliveries" ? (
            <PlanWall serviceKey={DELIVERIES_GATE_KEY}>
              <SparkWebhookDeliveriesPage embedded />
            </PlanWall>
          ) : (
            <SparkWebhooksPage embedded />
          )}
        </div>
      </section>

      <section className="rounded-lg border bg-white p-4" data-webhooks-group="inbound">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <Inbox className="h-4 w-4 text-gray-500" /> {WEBHOOKS_GROUPS.inbound.label}
        </h2>
        <p className="mt-1 text-xs text-gray-500">{WEBHOOKS_GROUPS.inbound.sentence}</p>
        <PlanWall serviceKey={INBOUND_GATE_KEY}>
          <SparkInboundWebhooksPage embedded />
        </PlanWall>
      </section>
    </div>
  );
}

export default ArgusWebhooksPage;
