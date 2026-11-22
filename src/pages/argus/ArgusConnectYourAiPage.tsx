// ArgusConnectYourAiPage - ARGUS > Connections > Integrations > Connect your AI
// (/app/services/argus/connect-your-ai). Brandon, 16 Nov 2026 (answer 5 on
// walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html): list "Connect your AI" on Integrations as a free
// integration "whose page says 'This connection is completed inside Claude / ChatGPT / Grok. Here are
// the steps.' with each app's current steps".
//
//   Integrations (back, top left)
//   Connect your AI  FREE
//   the lead line, then: the connector address with Copy and "Usage rates may apply." (where it is on and
//   the plan allows it), or what the plan needs, or that it is not switched on yet; the three apps' steps
//   (the same cards as Settings > IDA > Connect your AI, current vendor steps); where to manage it.
// The address and the state are LUMEN's GET /argus/connect-ai (hooks/useConnectYourAi). Words: lib/connectYourAi.ts.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { BRAND } from "../../config/brand";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useConnectAiSwitch, type ConnectAiSwitch } from "../../hooks/useConnectYourAi";
import { AppStepCards, PlanNeeded } from "../ida/ConnectYourAiView";
import {
  ADDRESS_TITLE, BASIC_WORDS, CONNECT_AI_ROUTE, COPIED_WORDS, COPY_WORDS, INTEGRATION_BACK, INTEGRATION_BADGE, INTEGRATION_LEAD,
  INTEGRATION_MANAGE_BEFORE, INTEGRATION_MANAGE_PATH, INTEGRATION_TITLE, LOOK_ONLY_PLAN_WORDS, OFF_WORDS, USAGE_LINE, USAGE_RATES_WORDS, addressLine,
} from "../../lib/connectYourAi";

const CARD = "flex min-w-0 flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3.5";
const BTN = "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50";

export const INTEGRATIONS_ROUTE = "/app/services/forge_integrations";

/** The page body, given the switch (a test hands its own). */
export function ConnectYourAiIntegration({ sw, platformName, copy }: { sw: ConnectAiSwitch; platformName: string; copy?: (t: string) => Promise<void> }) {
  const [copied, setCopied] = useState(false);
  const doCopy = async () => {
    if (!sw.connectorUrl) return;
    try { await (copy || ((t: string) => navigator.clipboard.writeText(t)))(sw.connectorUrl); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-6" data-argus-connect-ai data-tour="argus-connect-ai">
      <Link to={INTEGRATIONS_ROUTE} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900" data-argus-connect-ai-back>
        <ChevronLeft size={16} aria-hidden="true" />{INTEGRATION_BACK}
      </Link>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          {INTEGRATION_TITLE}
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800" data-argus-connect-ai-badge>{INTEGRATION_BADGE}</span>
        </h1>
        <p className="mt-1 text-sm text-gray-600" data-argus-connect-ai-lead>{INTEGRATION_LEAD}</p>
      </section>

      {sw.enabled === null ? (
        <p className="text-sm text-slate-500" role="status">Loading...</p>
      ) : sw.enabled ? (
        <section className={CARD} data-connect-ai-address>
          <h2 className="text-sm font-bold text-slate-900">{ADDRESS_TITLE}</h2>
          {sw.connectorUrl && (
            <div className="flex flex-wrap items-center gap-2">
              <code className="break-all text-[13px] text-slate-900" data-connect-ai-url>{sw.connectorUrl}</code>
              <button type="button" className={BTN} onClick={() => void doCopy()} data-connect-ai-copy>{copied ? COPIED_WORDS : COPY_WORDS}</button>
            </div>
          )}
          <p className="text-xs text-slate-600">{addressLine(platformName)}</p>
          <p className="text-xs text-slate-600" data-connect-ai-usage>{USAGE_LINE} <strong>{USAGE_RATES_WORDS}</strong></p>
          {sw.acts === false && <p className="rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 ring-1 ring-amber-200" role="status" data-connect-ai-looks-only>{sw.words || LOOK_ONLY_PLAN_WORDS}</p>}
        </section>
      ) : sw.reason === "basic" ? (
        <PlanNeeded unread={false} basic={sw.words || BASIC_WORDS} />
      ) : sw.reason === "plan" || sw.reason === "plan_unread" ? (
        <PlanNeeded unread={sw.reason === "plan_unread"} />
      ) : (
        <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200" role="status" data-connect-ai-off>{OFF_WORDS}</p>
      )}

      <AppStepCards />

      {sw.rollout && (
        <p className="text-xs text-slate-600" data-argus-connect-ai-manage>
          {INTEGRATION_MANAGE_BEFORE}<Link to={CONNECT_AI_ROUTE} className="font-bold text-slate-900 underline">{INTEGRATION_MANAGE_PATH}</Link>.
        </p>
      )}
    </div>
  );
}

export function ArgusConnectYourAiPage() {
  const businessId = useEffectiveTenantId();
  const sw = useConnectAiSwitch(businessId);
  return <ConnectYourAiIntegration sw={sw} platformName={BRAND.platformName} />;
}

export default ArgusConnectYourAiPage;
