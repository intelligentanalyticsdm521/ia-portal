// useFlows - platform-api /me/flows bound to the signed-in business, the way
// useTeamApi binds /me/team. The returned object is memoised (stable
// identity), so a screen that lists it in an effect's deps fetches once
// (convention_data_fetching).
import { useCallback, useMemo } from "react";
import { useAccessToken } from "../auth/useAccessToken";
import { useEffectiveTenantId } from "../lib/tenantContext";
import * as api from "../lib/flowsApi";
import type { FlowDefinition } from "../lib/flowDefinition";

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "";

export function useFlowsApi() {
  const tenantId = useEffectiveTenantId();
  const { getToken } = useAccessToken();
  const params = useCallback(async (): Promise<api.FlowCallParams> => {
    const t = await getToken();
    return { baseUrl: PLATFORM_API_BASE, bearerToken: t.accessToken, tenantId: tenantId as string };
  }, [tenantId, getToken]);
  const ready = !!tenantId && !!PLATFORM_API_BASE;

  const list = useCallback(async (tag?: string | null) => api.listFlows(await params(), tag), [params]);
  const create = useCallback(async (input: { name: string; tags: string[]; definition: FlowDefinition }) => api.createFlow(await params(), input), [params]);
  const get = useCallback(async (id: string) => api.getFlow(await params(), id), [params]);
  const save = useCallback(async (id: string, patch: Parameters<typeof api.saveFlow>[2]) => api.saveFlow(await params(), id, patch), [params]);
  const validate = useCallback(async (id: string, definition?: FlowDefinition) => api.validateFlow(await params(), id, definition), [params]);
  const activate = useCallback(async (id: string) => api.activateFlow(await params(), id), [params]);
  const pause = useCallback(async (id: string) => api.pauseFlow(await params(), id), [params]);
  const enroll = useCallback(async (id: string, keys: string[]) => api.enrollPeople(await params(), id, keys), [params]);
  const runs = useCallback(async (id: string, opts?: { status?: string; limit?: number }) => api.listRuns(await params(), id, opts), [params]);
  const retry = useCallback(async (id: string, runId: string) => api.retryRun(await params(), id, runId), [params]);
  const decideRun = useCallback(async (id: string, runId: string, d: "approve" | "skip") => api.decideRun(await params(), id, runId, d), [params]);
  const catalog = useCallback(async (opts?: { apps?: boolean }) => api.getCatalog(await params(), opts), [params]);
  const approvals = useCallback(async (id: string) => api.listApprovals(await params(), id), [params]);
  const decide = useCallback(async (id: string, approvalId: string, d: "approve" | "decline") => api.decideApproval(await params(), id, approvalId, d), [params]);
  // 20 Oct 2026: "Not this one" on an approval card, and the Trigger card's "Run now".
  const skipPerson = useCallback(async (id: string, approvalId: string, runId: string) => api.skipApprovalPerson(await params(), id, approvalId, runId), [params]);
  const runNow = useCallback(async (id: string) => api.runFlowNow(await params(), id), [params]);
  const templates = useCallback(async (tag?: string | null) => api.listTemplates(await params(), tag), [params]);
  const fromTemplate = useCallback(async (input: { template_key: string; name?: string; tags?: string[] }) => api.createFromTemplate(await params(), input), [params]);
  const connections = useCallback(async () => api.listConnections(await params()), [params]);
  const createConnection = useCallback(async (input: { name: string }) => api.createConnection(await params(), input), [params]);
  const updateConnection = useCallback(async (id: string, patch: { name?: string; is_active?: boolean }) => api.updateConnection(await params(), id, patch), [params]);
  const deleteConnection = useCallback(async (id: string) => api.deleteConnection(await params(), id), [params]);
  const rotateConnectionSecret = useCallback(async (id: string) => api.rotateConnectionSecret(await params(), id), [params]);
  const settingFlow = useCallback(async (sourceRef: string) => api.getSettingFlow(await params(), sourceRef), [params]);
  const switchSetting = useCallback(async (input: { source_ref: string; template_key: string; on: boolean }) => api.switchSettingFlow(await params(), input), [params]);

  return useMemo(
    () => ({ ready, params, list, create, get, save, validate, activate, pause, enroll, runs, retry, decideRun, catalog, approvals, decide, skipPerson, runNow, templates, fromTemplate, connections, createConnection, updateConnection, deleteConnection, rotateConnectionSecret, settingFlow, switchSetting }),
    [ready, params, list, create, get, save, validate, activate, pause, enroll, runs, retry, decideRun, catalog, approvals, decide, skipPerson, runNow, templates, fromTemplate, connections, createConnection, updateConnection, deleteConnection, rotateConnectionSecret, settingFlow, switchSetting],
  );
}
