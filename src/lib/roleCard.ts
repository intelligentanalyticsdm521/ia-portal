// roleCard.ts - what a role's card on ARGUS -> Agents -> <agent> needs beyond
// its switch (scope SCOPE_PLATFORM_AGENTS_2026-10-15 sections 2.2, 2.3, 2.6;
// agents phase B).
//
//   What I changed   GET /me/team/:role/changes: each change to the role's own
//                    settings, with the reason; a change the role made to its
//                    own settings can be undone (the old value is written
//                    back); every setting the role may learn has a lock, and a
//                    locked setting is never changed by the role.
//   Open the steps   the role is a flow on the one engine: its card opens that
//                    flow in the one builder.
//   Needs you and History   the engine's held runs and runs of the flows tagged
//                    with the agent (isAgentFlow).
//
// PURE: no React, no fetch, no import.meta, so test/role-card.test.mjs reads
// exactly what the card shows and sends. Shapes are read tolerantly: the
// platform-api answer for phase B is new, and an older server (no :role path,
// no ids, no locks) must leave the card saying less, never something untrue.
import { AGENT_KEYS, AGENT_PRODUCT, nextRunWords, roleKeyOf, type AgentKey, type JobView, type VarDef } from "./team";

// -- paths ----------------------------------------------------------------------

export const ROLE_CHANGE_PATHS = Object.freeze({
  /** Phase B: the role's changes, each with an undo when it has one. */
  list: (role: string) => `/me/team/${encodeURIComponent(roleKeyOf(role))}/changes`,
  /** Phase 1's path: the same rows without undo (an older server). */
  legacy: (jobKey: string) => `/me/team/jobs/${encodeURIComponent(jobKey)}/changes`,
  /** Writes the change's old value back. */
  undo: (role: string, changeId: string) =>
    `/me/team/${encodeURIComponent(roleKeyOf(role))}/changes/${encodeURIComponent(changeId)}/undo`,
});

// -- one change -------------------------------------------------------------------

export interface RoleChange {
  /** The setting event's id; null when the server sends none (then it cannot be undone from here). */
  id: string | null;
  at: string;
  /** The server's sentence ("Moved the post time to 9 am"). */
  words: string;
  /** Why, when the server says ("Posts at 9 am got twice the likes"). */
  reason: string | null;
  /** Who: a person's name, or null for the role itself or a script. */
  actor: string | null;
  /** The setting it changed (a var key), when it was one. */
  varKey: string | null;
  /** True when the role changed its own setting from its results (learning). */
  byRole: boolean;
  /** The server says this change can be undone. */
  undoable: boolean;
  /** Already undone (when, if the server says). */
  undone: boolean;
  /** The server's own undo address, when it sends one. */
  undoPath: string | null;
}

export interface RoleChangesAnswer {
  changes: RoleChange[];
  /** The settings the owner locked, when the answer says; null when it says nothing. */
  locked: string[] | null;
  /** The settings the role may change about itself (and so may be locked), when the answer lists them. */
  lockable: Array<{ key: string; label: string }> | null;
}

/** A list of settings, as a map of definitions ({ run_time: { label } }) or a list ([{ var, label }] or names). */
export function settingList(raw: unknown): Array<{ key: string; label: string }> | null {
  if (Array.isArray(raw)) {
    const out = raw.map((x) => {
      if (typeof x === "string") return x.trim() ? { key: x.trim(), label: x.trim() } : null;
      if (!x || typeof x !== "object") return null;
      const o = x as Record<string, unknown>;
      const key = str(o.var) || str(o.key) || str(o.name);
      return key ? { key, label: str(o.label) || key } : null;
    }).filter((x): x is { key: string; label: string } => !!x);
    return out;
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>).map(([key, def]) => ({
      key, label: (def && typeof def === "object" ? str((def as Record<string, unknown>).label) : null) || key,
    }));
  }
  return null;
}

const str = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s ? s : null;
};

const truthy = (v: unknown): boolean => v === true || v === 1 || v === "1" || v === "true";

/** One row from the server, whatever it calls its fields. */
export function toRoleChange(raw: unknown): RoleChange | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const words = str(o.words) || str(o.summary) || str(o.message);
  if (!words) return null;
  const undo = o.undo && typeof o.undo === "object" ? (o.undo as Record<string, unknown>) : null;
  const kind = String(o.actor_kind || o.by || o.source || "").toLowerCase();
  const undoneAt = str(o.undone_at) || str(o.reverted_at);
  return {
    id: str(o.id) || str(o.event_id) || str(o.setting_event_id) || str(o.change_id),
    at: String(o.at || o.created_at || o.changed_at || ""),
    words,
    reason: str(o.reason) || str(o.why),
    actor: str(o.actor),
    varKey: str(o.var) || str(o.var_key) || str(o.setting) || (o.field && !["enabled", "mode", "playbook", "vars"].includes(String(o.field)) ? str(o.field) : null),
    byRole: kind === "role" || kind === "agent" || kind === "learning" || truthy(o.learned) || truthy(o.by_role),
    undoable: truthy(o.undoable) || truthy(o.can_undo) || (undo ? undo.allowed !== false && undo.ok !== false : false),
    undone: !!undoneAt || truthy(o.undone),
    undoPath: (undo && str(undo.path)) || str(o.undo_path),
  };
}

/** The answer of GET /me/team/:role/changes (or the older path), read tolerantly. */
export function normalizeRoleChanges(body: unknown): RoleChangesAnswer {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const inner = (b.data && typeof b.data === "object" && !Array.isArray(b.data) ? b.data : b) as Record<string, unknown>;
  const list = Array.isArray(body) ? body : Array.isArray(inner.changes) ? inner.changes : Array.isArray(inner.events) ? inner.events : Array.isArray(b.data) ? (b.data as unknown[]) : [];
  const lockedRaw = inner.locked_vars ?? inner.locked;
  const locked = Array.isArray(lockedRaw) ? lockedRaw.map(String) : null;
  const lockable = settingList(inner.lockable ?? inner.learnable ?? inner.settings ?? null);
  return { changes: (list as unknown[]).map(toRoleChange).filter((c): c is RoleChange => !!c), locked, lockable };
}

/**
 * May this change be undone from the card? Only a change the server says can
 * be undone, that has an id to name, and that is not undone already. A guard
 * that fails closed: no id, no flag, no button.
 */
export function canUndo(c: Pick<RoleChange, "id" | "undoable" | "undone">): boolean {
  return !!c.id && c.undoable === true && c.undone !== true;
}

/** Where Undo posts: the server's own address first, else the phase-B route. */
export function undoPathFor(role: string, c: Pick<RoleChange, "id" | "undoPath">): string | null {
  if (c.undoPath && c.undoPath.startsWith("/me/team/")) return c.undoPath;
  return c.id ? ROLE_CHANGE_PATHS.undo(role, c.id) : null;
}

/** The line under a change: why, and who (the role itself says "I changed this"). */
export function changeByline(c: Pick<RoleChange, "reason" | "actor" | "byRole" | "undone">): string | null {
  const parts: string[] = [];
  if (c.reason) parts.push(`Why: ${c.reason}`);
  if (c.byRole) parts.push("I changed this myself.");
  else if (c.actor) parts.push(`By ${c.actor}.`);
  if (c.undone) parts.push("Undone.");
  return parts.length ? parts.join(" ") : null;
}

// -- locks --------------------------------------------------------------------------

/**
 * Does the role's card carry "What I changed" (its own changes, Undo, a lock
 * per setting)? A role switched on ARGUS -> Agents does, and so does a role
 * switched where it lives (OLIVER's Customer Outreach): its switch and its
 * mode stay with its product, but its locks are kept on the platform, and
 * PUT /me/team/jobs/:role takes locked_vars for it (agents phase B fix round
 * 3). A role with no switch at all changes nothing about itself.
 */
export function showsRoleChanges(control: "switch" | "door" | "none"): boolean {
  return control === "switch" || control === "door";
}

/**
 * The settings that can be locked: the role's own settings (var_defs), the
 * ones it learns that its description does not carry (the view's learnable
 * list, or the changes answer's), each once, in the card's words.
 */
export function lockableVars(
  job: Pick<JobView, "var_defs"> & { learnable?: unknown; learnable_defs?: unknown },
  answer?: Pick<RoleChangesAnswer, "lockable"> | null,
): Array<{ key: string; label: string }> {
  const out = new Map<string, string>();
  for (const [key, def] of Object.entries(job.var_defs || {}) as Array<[string, VarDef]>) out.set(key, (def?.label || key).trim());
  for (const list of [settingList(job.learnable ?? job.learnable_defs ?? null), answer?.lockable ?? null]) {
    for (const v of list || []) if (!out.has(v.key)) out.set(v.key, v.label);
  }
  return [...out.entries()].map(([key, label]) => ({ key, label }));
}

/** The locked settings: the role's own answer first, then the changes answer. Never guessed. */
export function lockedVarsOf(job: { locked_vars?: unknown } | null | undefined, answer?: RoleChangesAnswer | null): string[] {
  const own = job && Array.isArray(job.locked_vars) ? (job.locked_vars as unknown[]).map(String) : null;
  return own ?? answer?.locked ?? [];
}

/**
 * The body that locks or unlocks one setting (PUT /me/team/jobs/:key, the one
 * writer). It sends the whole list so the other locks are kept: unlocking one
 * setting never unlocks another.
 */
export function lockPatch(current: readonly string[], varKey: string, lock: boolean): { locked_vars: string[] } {
  const set = new Set(current.map(String));
  if (lock) set.add(varKey);
  else set.delete(varKey);
  return { locked_vars: [...set].sort() };
}

export function lockWords(label: string, locked: boolean): string {
  return locked ? `${label}: locked. I never change it myself.` : `${label}: I may change it when the results say so.`;
}

// -- the role's flow ------------------------------------------------------------------

/**
 * The role's own flow on the engine, when the server names it: the role's
 * view (flow / flow_id) or the weekly_flow answer of the last switch.
 */
export function roleFlowId(job: unknown): string | null {
  if (!job || typeof job !== "object") return null;
  const o = job as Record<string, unknown>;
  const nested = (k: string) => (o[k] && typeof o[k] === "object" ? str((o[k] as Record<string, unknown>).flow_id) : null);
  return nested("flow") || str(o.flow_id) || nested("role_flow") || nested("weekly_flow");
}

/**
 * The setting that owns a business's copy of a role's flow (platform-api
 * lib/flows/roleFlows.js roleFlowSource): GET /me/flows/by-source finds it.
 */
export function roleFlowSource(jobKey: string): string {
  return `setting:role:${roleKeyOf(jobKey)}`;
}

/**
 * Is this flow one of the agent's? Phase B's role flows are tagged with the
 * product and "agent"; phase 3's weekly flows with the product and "argus".
 * ARGUS's own flows carry "agent" and "argus" and no other agent's product, so
 * ARION's weekly flow is never listed under ARGUS.
 */
export function isAgentFlow(tags: readonly string[] | null | undefined, agent: AgentKey): boolean {
  const t = new Set((tags || []).map((x) => String(x).toLowerCase().trim()));
  if (agent === "argus") {
    return t.has("agent") && t.has("argus")
      && !AGENT_KEYS.some((a) => a !== "argus" && t.has(AGENT_PRODUCT[a]));
  }
  return t.has(AGENT_PRODUCT[agent]) && (t.has("agent") || t.has("argus"));
}

/**
 * Does the card offer "Open the steps"? A live role the platform keeps
 * (setting_home team) always does: its flow is found by its setting if the
 * view does not name it. A door role (OLIVER's Customer Outreach, Scheduling)
 * is switched in its product, so it offers its steps only once its flow exists
 * (the view names it).
 */
export function offersSteps(job: Pick<JobView, "state" | "setting_home">): boolean {
  if (job.state !== "live") return false;
  if (job.setting_home === "team") return true;
  return job.setting_home === "door" && !!roleFlowId(job);
}

/** Said after the role's usual timing when it has a flow: the start in its steps is what runs it. */
export const BUILDER_START_WINS = "unless you changed when it starts in its steps";

/**
 * The card's "Next run": lib/team.ts nextRunWords, and, for a role with a flow
 * whose line comes from the role's usual timing (trigger_words), the one line
 * that the start set in the builder wins (the card does not read the flow's
 * start).
 */
export function roleNextRunWords(
  job: Pick<JobView, "state" | "trigger_words" | "enabled"> & { next_run_at?: string | null },
  now: number = Date.now(),
): string | null {
  const words = nextRunWords(job, now);
  if (!words || !roleFlowId(job) || !words.startsWith("Next run: ")) return words;
  const at = job.next_run_at ? Date.parse(job.next_run_at) : NaN;
  if (Number.isFinite(at) && at > now) return words;
  return `${words}, ${BUILDER_START_WINS}.`;
}

/** The words on "Open the steps" when there is no flow to open yet. */
export function noFlowWords(job: Pick<JobView, "enabled">): string {
  return job.enabled === true
    ? "Its steps are being set up. Try again in a minute."
    : "Switch it on first: its steps are made the first time it is switched on.";
}

// -- the card's run line (agents phase C items 1 and 2) -----------------------------------

/** A weekly start that found the last run still waiting for the owner (platform-api noteSkippedStart, outcome start_skipped). */
export const SKIPPED_START_WORDS = "Skipped this week's start: the last run still waits for you in Needs you.";
/** The same skip while the last run is still going, not waiting for anyone. */
export const SKIPPED_START_BUSY_WORDS = "Skipped this week's start: the last run has not finished yet.";
/** The role reached its daily share of the month's credits (platform-api roleCreditGate, outcome role_daily_cap). */
export const DAILY_CAP_WORDS = "Today's share is used; it goes on tomorrow.";

/** The runs a card reads to find its live run (the engine never keeps two live runs of one role for a business). */
export const ROLE_NOTE_RUNS = 5;

const LIVE_RUN = new Set(["active", "waiting", "held"]);

/** Just the run and step fields the card reads (lib/flowDefinition.ts FlowRun). */
export interface RunLike {
  status: string;
  entered_at: string | null;
  steps: ReadonlyArray<{ outcome: string | null }>;
}

/**
 * The role card's extra line from its flow's runs (GET /me/flows/:id/runs):
 * the live run's newest History row. A skipped weekly start says so (the
 * Needs you words only while that run is held, waiting for the owner); today's
 * share used says it goes on tomorrow. Anything else, or no live run, adds no line.
 */
export function roleRunNote(runs: ReadonlyArray<RunLike> | null | undefined): string | null {
  const live = (runs || []).filter((r) => LIVE_RUN.has(r.status));
  if (!live.length) return null;
  const run = live.reduce((a, b) => ((b.entered_at || "") > (a.entered_at || "") ? b : a));
  const newest = run.steps.length ? run.steps[run.steps.length - 1] : null;
  if (newest?.outcome === "start_skipped") return run.status === "held" ? SKIPPED_START_WORDS : SKIPPED_START_BUSY_WORDS;
  if (newest?.outcome === "role_daily_cap") return DAILY_CAP_WORDS;
  return null;
}
