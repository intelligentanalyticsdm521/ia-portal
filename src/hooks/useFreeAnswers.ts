// useFreeAnswers - what the free answers read: the help index, the business's
// plan answer and workflow names, and the business's own data (GETs on our
// own APIs only). Shared by Ask ARGUS (the chat bubble,
// components/argus/AskArgusPanel.tsx) and ARGUS AI's free step
// (pages/argus/AskArgusPage.tsx), so both answer "how do I / where is" the
// same way, with no model (Brandon, 21 Oct 2026).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSparkApi } from "./useSparkApi";
import { useOliverApi } from "./useOliverApi";
import { useStellaApi } from "./useStellaApi";
import { useFlowsApi } from "./useFlows";
import { useCredits } from "./useCredits";
import { useAppState } from "../app/AppState";
import { useSocialConnectionsReader } from "./useSocialConnectionsReader";
import { useGoogleBusinessReader } from "./useGoogleBusinessReader";
import { featuresOf, type EntitlementPayload } from "../lib/entitlements";
import { WAITING_PATHS, isWaitingItem } from "../lib/team";
import { CHAT_WF } from "../lib/chatWorkflows";
import { matchIntent } from "../components/argus/argusIntents";
import { searchJourneySteps } from "../journeys";
import HELP_INDEX_JSON from "../help/helpIndex.json";
import { brandHelpWords } from "../help/brandHelpWords";
import { BRAND } from "../config/brand";
import type { HelpIndex } from "../lib/helpAnswer";
import type { DataSources } from "../lib/askArgusData";
import type { LocalDeps } from "../lib/askArgus";

// In the brand of the page's address: "IA Insights" reads "IDA Insights" on the IDA address (help/brandHelpWords.ts).
export const HELP_INDEX = brandHelpWords(HELP_INDEX_JSON as unknown as HelpIndex, BRAND.platformShortName);

export function useFreeAnswers(payload: EntitlementPayload | null | undefined) {
  const spark = useSparkApi();
  const oliver = useOliverApi();
  // 17 Nov 2026 (IDA Ultra's Profit Analyst): "what's my profit per hour on weekly mowing" reads the business's own Profit plan.
  const stella = useStellaApi();
  const flowsApi = useFlowsApi();
  const usageApi = useCredits();
  const { active } = useAppState();
  // 16 Nov 2026: "how do I connect my LinkedIn page" says whether it is connected (one GET, hooks/useSocialConnectionsReader.ts).
  const socialConnections = useSocialConnectionsReader();
  // 16 Nov 2026: "how do I connect my Google Business Profile" says whether it is, and who connects it (hooks/useGoogleBusinessReader.ts).
  const googleBusiness = useGoogleBusinessReader();
  const business = active?.tenant?.tenantFullName || active?.tenant?.tenantName || null;
  // The business's workflow names, so "what does <workflow> do" is read as that workflow (one read per visit).
  const [flowNames, setFlowNames] = useState<string[]>([]);
  useEffect(() => {
    if (!flowsApi.ready) return;
    let gone = false;
    flowsApi.list().then((rows) => { if (!gone) setFlowNames(rows.map((r) => r.name)); }).catch(() => { /* a name the chat doesn't know is asked as "which one?" */ });
    return () => { gone = true; };
  }, [flowsApi]);
  const features = useMemo(() => featuresOf(payload ?? null), [payload]);
  const localDeps = useMemo(() => ({ matchIntent, searchSteps: searchJourneySteps, help: { index: HELP_INDEX, features, flowNames } }) satisfies LocalDeps, [features, flowNames]);

  // The business's own setup, from its own data: GETs on our APIs, never Research, never a model.
  const sources = useCallback((): DataSources => ({
    lumenGet: (path) => spark.get(path),
    flows: flowsApi.ready ? { list: flowsApi.list, get: flowsApi.get, catalog: flowsApi.catalog, approvals: flowsApi.approvals, held: (id) => flowsApi.runs(id, { status: "held" }) } : null,
    // Needs you outside the flows: the chat's items and the SPARK agent's drafts (both on LUMEN).
    needsYou: async () => {
      const [chatItems, agentItems] = await Promise.all([
        spark.get<{ data?: unknown[] }>(CHAT_WF.needsYou).then((r) => (r?.data || []).length).catch(() => 0),
        spark.get<{ data?: { rows?: Parameters<typeof isWaitingItem>[0][] } }>(WAITING_PATHS.spark).then((r) => (r?.data?.rows || []).filter(isWaitingItem).length).catch(() => 0),
      ]);
      return chatItems + agentItems;
    },
    usage: usageApi.ready ? { balance: usageApi.balance } : null,
    features,
    products: (payload?.products as DataSources["products"]) || null,
    usagePlan: payload?.usage_plan || null,
    socialConnections,
    googleBusiness,
    business,
    // 16 Nov 2026 (IDA Basic): "what should I work on today" reads OLIVER's invoices and jobs.
    oliverGet: oliver.ready ? (path) => oliver.get(path) : null,
    profitPlan: stella.ready ? () => stella.get<import("../lib/profitPlan").ProfitPayload>("/profit-plan") : null,
    // 19 Nov 2026 (N-ASK-IDA-ENGAGEMENT): "how can I increase engagement" puts the last 30 days' social numbers in front.
    socialSummary: () => spark.get<import("../lib/idaBasic/route").SocialSummaryLike>("/api/v1/my-brand/social/analytics/summary?days=30"),
    // The last 30 days' failed social posts, for a support ticket's prefill (never shown on screen).
    recentSocialErrors: async () => {
      const day = (d: Date) => d.toISOString().slice(0, 10);
      const to = new Date();
      const from = new Date(to.getTime() - 30 * 86400000);
      const r = await spark.get<unknown>(`/api/v1/my-brand/social/posts?from=${day(from)}&to=${day(to)}`);
      const rows = (Array.isArray(r) ? r : ((r as { data?: unknown[] })?.data || [])) as Array<Record<string, unknown>>;
      const out: string[] = [];
      for (const p of rows) {
        const targets = (p.targets as Array<Record<string, unknown>> | undefined) || [];
        for (const t of targets) if (t.status === "failed") out.push(`${String(t.platform)}: ${String(t.error_class || t.error_message || "failed")} (${String(p.scheduled_for || p.created_at || "").slice(0, 10)})`);
        if (!targets.length && p.status === "failed" && p.error_reason) out.push(String(p.error_reason));
      }
      return out.slice(0, 8);
    },
  }), [spark, oliver, stella, flowsApi, usageApi, features, payload, socialConnections, googleBusiness, business]);

  return { features, flowNames, localDeps, sources, business };
}
