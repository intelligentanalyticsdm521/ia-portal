// flowsApi.ts - the Portal's client for platform-api /me/flows (the one
// process-flow engine, phase 1: SPARK journeys).
//
// Contract: SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13. Same base, token and
// business header as the other /me calls (lib/platformApi.ts teamRequest).
// A refusal keeps its status and body, so an activate that the check refused
// can list its errors (lib/flowDefinition.ts errorsFromBody).
//
// The answers are read tolerantly: a body may be bare or wrapped in { data }.
import { emergencyActAsHeaders } from "./emergencyActAs";
import { PlatformApiError } from "./platformApi";
import { normalizeCatalog, normalizeRuns, normalizeTemplates, parseDefinition, parseTags, type CatalogConnector, type FlowDefinition, type FlowRun, type FlowTemplate, type ValidateResult } from "./flowDefinition";
import { createdInbound, normalizeInbound, type InboundConnection } from "./webhookConnections";
import { catalogPath, withoutConnectedApps } from "./flowConnectedApps";

export interface FlowCallParams {
  baseUrl: string;
  bearerToken: string;
  tenantId: string;
}

export interface FlowSummary {
  flow_id: string;
  name: string;
  tags: string[];
  status: "active" | "paused" | string;
  published_version: number | null;
  updated_at: string | null;
  runs_active: number;
  runs_done: number;
}

export interface FlowDetail extends FlowSummary {
  definition: FlowDefinition;
  published_definition: FlowDefinition | null;
  approval_required: boolean;
  reentry: "once" | "always";
}

/** One person a pending send-day card would send to (20 Oct 2026). */
export interface ApprovalPerson {
  flow_run_id: string;
  contact_id: number | null;
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
}

export interface FlowApproval {
  flow_approval_id: string;
  send_day: string;
  status: "pending" | "approved" | "declined" | string;
  held_runs: number;
  decided_at: string | null;
  decided_by: string | null;
  /** Who it would send to (a pending card only; empty when the names could not be read). */
  people: ApprovalPerson[];
}

/** POST /me/flows/:id/run-now's answer: the sentence and the counts. */
export interface RunNowAnswer {
  ok: boolean;
  entered: number;
  already_in: number;
  matched: number;
  promoted_leads: number;
  message: string;
  notes: string[];
}

/** A person on an approval card in words: "Pat Lee, Harbor Plumbing"; the name alone, the business alone, else "Someone". PURE. */
export function approvalPersonWords(p: Pick<ApprovalPerson, "first_name" | "last_name" | "name" | "company">): string {
  const full = [p.first_name, p.last_name].map((s) => String(s ?? "").trim()).filter(Boolean).join(" ") || String(p.name ?? "").trim();
  const company = String(p.company ?? "").trim();
  if (full && company) return `${full}, ${company}`;
  return full || company || "Someone";
}

export interface EnrollAnswer { entered: number; skipped: { already_in: number; not_yours: number } }

async function flowRequest<T>(params: FlowCallParams, path: string, init: { method: string; body?: unknown } = { method: "GET" }): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(`${params.baseUrl.replace(/\/$/, "")}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${params.bearerToken}`,
        "Content-Type": "application/json",
        "x-tenant-key": params.tenantId,
        ...emergencyActAsHeaders(),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: controller.signal,
    });
  } catch (err) {
    const e = err as { name?: string; message?: string };
    throw new PlatformApiError(e?.name === "AbortError" ? "The platform did not answer in 20 seconds. Try again." : (e?.message || "The platform could not be reached."), 0, null);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let body: unknown = null;
  if (text) { try { body = JSON.parse(text); } catch { body = { raw: text }; } }
  if (!res.ok) {
    const b = body as { words?: string; message?: string; error?: string } | null;
    throw new PlatformApiError(b?.words || b?.message || b?.error || `Request failed (${res.status})`, res.status, body);
  }
  return body as T;
}

function unwrap(body: unknown): Record<string, unknown> {
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const b = body as Record<string, unknown>;
    if (b.data && typeof b.data === "object" && !Array.isArray(b.data)) return b.data as Record<string, unknown>;
    if (b.flow && typeof b.flow === "object") return b.flow as Record<string, unknown>;
    return b;
  }
  return {};
}

export function toSummary(o: Record<string, unknown>): FlowSummary {
  return {
    flow_id: String(o.flow_id || o.id || ""),
    name: String(o.name || ""),
    tags: parseTags(o.tags),
    status: String(o.status || "paused"),
    published_version: o.published_version == null ? null : Number(o.published_version),
    updated_at: o.updated_at ? String(o.updated_at) : null,
    runs_active: Number(o.runs_active || 0),
    runs_done: Number(o.runs_done || 0),
  };
}

export function toDetail(body: unknown): FlowDetail {
  const o = unwrap(body);
  const published = o.published_definition ?? o.published_definition_json ?? null;
  return {
    ...toSummary(o),
    definition: parseDefinition(o.definition ?? o.definition_json),
    published_definition: published ? parseDefinition(published) : null,
    approval_required: o.approval_required === true || o.approval_required === 1,
    reentry: o.reentry === "always" ? "always" : "once",
  };
}

/** GET /me/flows?tag= (no tag = every flow, ARGUS -> Workflows -> All). */
export async function listFlows(params: FlowCallParams, tag?: string | null): Promise<FlowSummary[]> {
  const body = await flowRequest<unknown>(params, `/me/flows${tag ? `?tag=${encodeURIComponent(tag)}` : ""}`);
  const b = body as { data?: unknown; flows?: unknown } | unknown[];
  const list = Array.isArray(b) ? b : Array.isArray((b as { data?: unknown }).data) ? (b as { data: unknown[] }).data : Array.isArray((b as { flows?: unknown }).flows) ? (b as { flows: unknown[] }).flows : [];
  return (list as unknown[]).filter((x) => x && typeof x === "object").map((x) => toSummary(x as Record<string, unknown>));
}

export async function createFlow(params: FlowCallParams, input: { name: string; tags: string[]; definition: FlowDefinition }): Promise<FlowDetail> {
  return toDetail(await flowRequest<unknown>(params, "/me/flows", { method: "POST", body: input }));
}

export async function getFlow(params: FlowCallParams, flowId: string): Promise<FlowDetail> {
  return toDetail(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}`));
}

export async function saveFlow(
  params: FlowCallParams,
  flowId: string,
  patch: { name?: string; tags?: string[]; definition?: FlowDefinition; approval_required?: boolean; reentry?: "once" | "always" },
): Promise<FlowDetail> {
  return toDetail(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}`, { method: "PUT", body: patch }));
}

export async function validateFlow(params: FlowCallParams, flowId: string, definition?: FlowDefinition): Promise<ValidateResult> {
  const o = unwrap(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/validate`, { method: "POST", body: definition ? { definition } : {} }));
  return { errors: Array.isArray(o.errors) ? o.errors as ValidateResult["errors"] : [], warnings: Array.isArray(o.warnings) ? o.warnings as ValidateResult["warnings"] : [] };
}

/** Switch on. A refusal is a PlatformApiError whose body carries the errors list. */
export async function activateFlow(params: FlowCallParams, flowId: string): Promise<FlowDetail> {
  return toDetail(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/activate`, { method: "POST", body: {} }));
}

export async function pauseFlow(params: FlowCallParams, flowId: string): Promise<FlowDetail> {
  return toDetail(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/pause`, { method: "POST", body: {} }));
}

export async function enrollPeople(params: FlowCallParams, flowId: string, personKeys: string[]): Promise<EnrollAnswer> {
  const o = unwrap(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/enroll`, { method: "POST", body: { person_keys: personKeys } }));
  const s = (o.skipped && typeof o.skipped === "object") ? o.skipped as Record<string, unknown> : {};
  return { entered: Number(o.entered || 0), skipped: { already_in: Number(s.already_in || 0), not_yours: Number(s.not_yours || 0) } };
}

export async function listRuns(params: FlowCallParams, flowId: string, opts: { status?: string; limit?: number } = {}): Promise<FlowRun[]> {
  const q = new URLSearchParams();
  if (opts.status) q.set("status", opts.status);
  q.set("limit", String(opts.limit ?? 50));
  return normalizeRuns(await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/runs?${q.toString()}`));
}

/** What Approve / Skip on a run held at an agent's decision step came to. */
export type RunDecisionAnswer =
  | { ok: true; decision: "approved" | "skipped"; alreadyDecided: boolean; resumed: boolean }
  | { ok: false; status: number; sentence: string };

/**
 * POST /me/flows/:id/runs/:runId/decide { decision: "approve" | "skip" }: the
 * owner's answer for a run held at an agent's decision step (agents phase B).
 * A refusal (400, 403, 404, 409: the run is not waiting on that answer) comes
 * back as { ok: false, sentence } with the server's own sentence, so the card
 * can say it; anything else (no answer, 5xx) throws.
 */
export async function decideRun(params: FlowCallParams, flowId: string, runId: string, decision: "approve" | "skip"): Promise<RunDecisionAnswer> {
  try {
    const b = await flowRequest<{ decision?: string; already_decided?: boolean; resumed?: boolean }>(
      params, `/me/flows/${encodeURIComponent(flowId)}/runs/${encodeURIComponent(runId)}/decide`, { method: "POST", body: { decision } });
    const d = b?.decision === "skipped" || b?.decision === "approved" ? b.decision : decision === "skip" ? "skipped" : "approved";
    return { ok: true, decision: d, alreadyDecided: b?.already_decided === true, resumed: b?.resumed === true };
  } catch (err) {
    if (err instanceof PlatformApiError && [400, 403, 404, 409].includes(err.status)) {
      return { ok: false, status: err.status, sentence: err.message || "That run is not waiting on your answer." };
    }
    throw err;
  }
}

/** The line a card shows after Approve / Skip. PURE. */
export function runDecisionWords(a: RunDecisionAnswer, flowName: string): string {
  if (!a.ok) return a.sentence;
  if (a.alreadyDecided) return `That was already answered, and the first answer stands. ${flowName} goes on with it.`;
  return a.decision === "approved" ? `Approved. ${flowName} moves on now.` : `Skipped. ${flowName} does nothing more with it.`;
}

export async function retryRun(params: FlowCallParams, flowId: string, runId: string): Promise<void> {
  await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/runs/${encodeURIComponent(runId)}/retry`, { method: "POST", body: {} });
}

/**
 * The step list. `apps: true` (the workflow builder with VITE_WORKFLOW_CONNECTED_APPS on) also asks
 * for outside apps as connectors (QuickBooks Online, Gusto, Xero: lib/flowConnectedApps.ts). Every
 * other caller gets the catalog as it was, and an answer that carries apps nobody asked for is
 * stripped here, so a half-built step never reaches a screen that did not ask for it.
 */
export async function getCatalog(params: FlowCallParams, opts: { apps?: boolean } = {}): Promise<CatalogConnector[]> {
  const c = normalizeCatalog(await flowRequest<unknown>(params, catalogPath(opts.apps === true, "/me/flows/catalog")));
  return opts.apps === true ? c : withoutConnectedApps(c);
}

export async function listApprovals(params: FlowCallParams, flowId: string): Promise<FlowApproval[]> {
  const body = await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/approvals`);
  const b = body as { data?: unknown } | unknown[];
  const list = Array.isArray(b) ? b : Array.isArray((b as { data?: unknown }).data) ? (b as { data: unknown[] }).data : [];
  return (list as unknown[]).filter((x) => x && typeof x === "object").map((x) => {
    const o = x as Record<string, unknown>;
    return {
      flow_approval_id: String(o.flow_approval_id || o.id || ""),
      send_day: String(o.send_day || "").slice(0, 10),
      status: String(o.status || "pending"),
      held_runs: Number(o.held_runs || 0),
      decided_at: o.decided_at ? String(o.decided_at) : null,
      decided_by: o.decided_by ? String(o.decided_by) : null,
      people: (Array.isArray(o.people) ? o.people : []).filter((p) => p && typeof p === "object").map((p) => {
        const r = p as Record<string, unknown>;
        const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
        return {
          flow_run_id: String(r.flow_run_id || ""),
          contact_id: Number.isInteger(Number(r.contact_id)) && r.contact_id !== null ? Number(r.contact_id) : null,
          name: t(r.name), first_name: t(r.first_name), last_name: t(r.last_name), company: t(r.company),
        };
      }).filter((p) => p.flow_run_id),
    };
  });
}

export async function decideApproval(params: FlowCallParams, flowId: string, approvalId: string, decision: "approve" | "decline"): Promise<void> {
  await flowRequest<unknown>(params, `/me/flows/${encodeURIComponent(flowId)}/approvals/${encodeURIComponent(approvalId)}/${decision}`, { method: "POST", body: {} });
}

/** "Not this one" (20 Oct 2026): that person comes off the card before Send them; their run ends "skipped by you". */
export async function skipApprovalPerson(params: FlowCallParams, flowId: string, approvalId: string, runId: string): Promise<{ held_runs: number | null }> {
  const b = await flowRequest<{ held_runs?: number | null }>(params, `/me/flows/${encodeURIComponent(flowId)}/approvals/${encodeURIComponent(approvalId)}/runs/${encodeURIComponent(runId)}/skip`, { method: "POST", body: {} });
  return { held_runs: b?.held_runs ?? null };
}

/** The Trigger card's "Run now" (20 Oct 2026): the clock trigger fires once, now, with its own Who enters and limit. */
export async function runFlowNow(params: FlowCallParams, flowId: string): Promise<RunNowAnswer> {
  const b = await flowRequest<Partial<RunNowAnswer>>(params, `/me/flows/${encodeURIComponent(flowId)}/run-now`, { method: "POST", body: {} });
  return {
    ok: b?.ok !== false, entered: Number(b?.entered || 0), already_in: Number(b?.already_in || 0), matched: Number(b?.matched || 0),
    promoted_leads: Number(b?.promoted_leads || 0), message: String(b?.message || ""), notes: Array.isArray(b?.notes) ? b!.notes!.map(String) : [],
  };
}

/** GET /me/flows/templates (?tag= narrows it to one menu's). The templates a flow can start from. */
export async function listTemplates(params: FlowCallParams, tag?: string | null): Promise<FlowTemplate[]> {
  return normalizeTemplates(await flowRequest<unknown>(params, `/me/flows/templates${tag ? `?tag=${encodeURIComponent(tag)}` : ""}`));
}

/** POST /me/flows/from-template { template_key, name?, tags? } -> the new flow (paused), ready to open in the builder. */
export async function createFromTemplate(params: FlowCallParams, input: { template_key: string; name?: string; tags?: string[] }): Promise<FlowDetail> {
  return toDetail(await flowRequest<unknown>(params, "/me/flows/from-template", { method: "POST", body: input }));
}

// -- a setting's own flow (phase 3) ---------------------------------------------
// A switch that lives on another page (ARGUS -> Your team -> the office
// administrator's review asks, which was the OLIVER rule review_request_after_job)
// reads and writes the system flow its setting owns.

export interface SettingFlow {
  flow: { flow_id: string; name?: string | null; status: string; template_key?: string | null } | null;
  last_sent_at: string | null;
  last_miss_at: string | null;
}

/** GET /me/flows/by-source?source_ref= -> the flow the setting owns (null: never switched on), last sent, last missed. */
export async function getSettingFlow(params: FlowCallParams, sourceRef: string): Promise<SettingFlow> {
  const b = await flowRequest<{ data?: SettingFlow }>(params, `/me/flows/by-source?source_ref=${encodeURIComponent(sourceRef)}`);
  const d = (b && b.data) || { flow: null, last_sent_at: null, last_miss_at: null };
  return { flow: d.flow || null, last_sent_at: d.last_sent_at || null, last_miss_at: d.last_miss_at || null };
}

/** POST /me/flows/by-source/switch { source_ref, template_key, on }: made from its template the first time, switched on, or paused. */
export async function switchSettingFlow(params: FlowCallParams, input: { source_ref: string; template_key: string; on: boolean }): Promise<{ switched_on: boolean; action: string; paused_reason: string | null }> {
  const b = await flowRequest<{ switched_on?: boolean; action?: string; paused_reason?: string | null }>(params, "/me/flows/by-source/switch", { method: "POST", body: input });
  return { switched_on: !!b?.switched_on, action: b?.action || "none", paused_reason: b?.paused_reason ?? null };
}

// -- inbound webhook connections (phase 3, the Custom connector) ---------------
// GET/POST /me/flows/connections, PUT/DELETE /me/flows/connections/:id and
// POST /me/flows/connections/:id/secret (platform-api routes/me/flowConnections.js).
// Read through lib/webhookConnections.ts.

export async function listConnections(params: FlowCallParams): Promise<InboundConnection[]> {
  return normalizeInbound(await flowRequest<unknown>(params, "/me/flows/connections"), params.baseUrl);
}

/** Makes one; the secret comes back this once and is never shown again. */
export async function createConnection(params: FlowCallParams, input: { name: string }): Promise<{ connection: InboundConnection; secret: string | null }> {
  return createdInbound(await flowRequest<unknown>(params, "/me/flows/connections", { method: "POST", body: input }), params.baseUrl);
}

/** Rename and / or switch: the route takes { name?, status: "active" | "paused" }. */
export async function updateConnection(params: FlowCallParams, id: string, patch: { name?: string; is_active?: boolean }): Promise<void> {
  const body: Record<string, unknown> = {};
  if (patch.name !== undefined) body.name = patch.name;
  if (patch.is_active !== undefined) body.status = patch.is_active ? "active" : "paused";
  await flowRequest<unknown>(params, `/me/flows/connections/${encodeURIComponent(id)}`, { method: "PUT", body });
}

/** A new secret; the old one stops at once. Comes back this once. */
export async function rotateConnectionSecret(params: FlowCallParams, id: string): Promise<{ connection: InboundConnection; secret: string | null }> {
  return createdInbound(await flowRequest<unknown>(params, `/me/flows/connections/${encodeURIComponent(id)}/secret`, { method: "POST", body: {} }), params.baseUrl);
}

export async function deleteConnection(params: FlowCallParams, id: string): Promise<void> {
  await flowRequest<unknown>(params, `/me/flows/connections/${encodeURIComponent(id)}`, { method: "DELETE" });
}
