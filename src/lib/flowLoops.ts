// flowLoops - Apply to each, Do until, the Group (scope) and retry policies in
// the one builder (ARGUS Process Flow rescope, phase 3, 20 Oct 2026;
// platform-api lib/flows/loops.js is the engine's side and holds the same rules).
//
// A container is a step with named exits, like a Condition: one exit leads to
// the steps INSIDE it, the others to what comes after. A path inside ends by
// stopping (a "+" with nothing after it): the workflow then goes back to the
// container, which goes round again or moves on. The canvas draws a box around
// the steps inside each container (groupBoxes).
//
//   global.apply_to_each  "For each item" (inside) and "After the last one"
//   global.do_until       "Each time round" (inside) and "After the last one"
//   global.scope          "Inside the group", "If it succeeds", "If it fails"
//
// A step's retry policy (config.retry): { policy: "none" } / { policy:
// "fixed" | "exponential", count, minutes }; no policy = the usual tries.
// PURE: no React, no DOM, no imports of values (types only).
import type { FlowDefinition, FlowNodeDef, CatalogStep } from "./flowDefinition";

export const EACH_STEP = "global.apply_to_each";
export const UNTIL_STEP = "global.do_until";
export const SCOPE_STEP = "global.scope";

export type ContainerKind = "each" | "until" | "scope";
export const CONTAINERS: Record<string, { kind: ContainerKind; body: string; exits: string[] }> = {
  [EACH_STEP]: { kind: "each", body: "each", exits: ["after"] },
  [UNTIL_STEP]: { kind: "until", body: "repeat", exits: ["after"] },
  [SCOPE_STEP]: { kind: "scope", body: "inside", exits: ["succeeded", "failed"] },
};
export const isContainer = (stepKey: string | null | undefined): boolean => !!stepKey && Object.prototype.hasOwnProperty.call(CONTAINERS, stepKey);
export const bodyExitOf = (stepKey: string | null | undefined): string | null => (stepKey && isContainer(stepKey) ? CONTAINERS[stepKey].body : null);

/** Each container exit in words (the canvas labels and the "Where each answer goes" list). */
export const CONTAINER_EXIT_WORDS: Record<string, string> = {
  each: "For each item", after: "After the last one", repeat: "Each time round",
  inside: "Inside the group", succeeded: "If it succeeds", failed: "If it fails",
};
export function containerExitWords(node: FlowNodeDef | undefined, exit: string): string | null {
  return node && isContainer(node.step_key) ? CONTAINER_EXIT_WORDS[exit] || null : null;
}

function targets(n: FlowNodeDef): string[] {
  const out: string[] = [];
  if (n.outcomes) for (const v of Object.values(n.outcomes)) if (v) out.push(v);
  if (n.next) out.push(n.next);
  return out;
}

/** The ids of the steps inside one container: everything its inside exit reaches. */
export function containerBody(def: FlowDefinition, containerId: string): Set<string> {
  const byId = new Map(def.nodes.map((n) => [n.id, n]));
  const c = byId.get(containerId);
  const body = new Set<string>();
  const entry = c ? c.outcomes?.[bodyExitOf(c.step_key) || ""] : null;
  const stack = entry ? [entry] : [];
  while (stack.length) {
    const id = stack.pop() as string;
    if (body.has(id) || !byId.has(id)) continue;
    body.add(id);
    stack.push(...targets(byId.get(id) as FlowNodeDef));
  }
  return body;
}

/** For each step inside a container, its innermost container (the one whose box is smallest). */
export function innermostContainer(def: FlowDefinition): Map<string, string> {
  const bodies = def.nodes.filter((n) => isContainer(n.step_key)).map((n) => ({ id: n.id, body: containerBody(def, n.id) }));
  const out = new Map<string, string>();
  for (const n of def.nodes) {
    const holding = bodies.filter((b) => b.body.has(n.id)).sort((a, b) => a.body.size - b.body.size);
    if (holding.length) out.set(n.id, holding[0].id);
  }
  return out;
}

/** What a "+" with nothing after it inside a container says: the workflow goes back to it. */
export function backWords(def: FlowDefinition, nodeId: string): string | null {
  const c = innermostContainer(def).get(nodeId);
  if (!c) return null;
  const node = def.nodes.find((n) => n.id === c);
  return CONTAINERS[node?.step_key || ""]?.kind === "scope" ? "End of the group" : "Back to the loop";
}

/** A box around the steps inside each container, in canvas pixels, the outermost first (drawn under the cards). */
export function groupBoxes(
  def: FlowDefinition,
  at: (id: string) => { x: number; y: number } | null,
  size: { w: number; h: number },
  index: Map<string, CatalogStep>,
  pad = 14,
): Array<{ id: string; kind: ContainerKind; label: string; x: number; y: number; w: number; h: number; depth: number }> {
  const out: Array<{ id: string; kind: ContainerKind; label: string; x: number; y: number; w: number; h: number; depth: number }> = [];
  const containers = def.nodes.filter((n) => isContainer(n.step_key));
  for (const c of containers) {
    const pts = [...containerBody(def, c.id)].map((id) => at(id)).filter((p): p is { x: number; y: number } => !!p);
    if (!pts.length) continue;
    const depth = containers.filter((o) => o.id !== c.id && containerBody(def, o.id).has(c.id)).length;
    const x0 = Math.min(...pts.map((p) => p.x)) - pad, y0 = Math.min(...pts.map((p) => p.y)) - pad - 12;
    const x1 = Math.max(...pts.map((p) => p.x)) + size.w + pad, y1 = Math.max(...pts.map((p) => p.y)) + size.h + pad + 18;
    const name = index.get(c.step_key)?.display_name || "Group";
    const kind = CONTAINERS[c.step_key].kind;
    out.push({ id: c.id, kind, label: kind === "scope" ? `Inside ${name}` : `Inside ${name}: runs ${kind === "each" ? "for each item" : "until it stops"}`, x: x0, y: y0, w: x1 - x0, h: y1 - y0, depth });
  }
  return out.sort((a, b) => a.depth - b.depth);
}

/* -- iterations in History ---------------------------------------------------- */

/** "n4#2/n9#1" -> "Item 2 of Apply to each (step 3), time round 1 of Do until (step 5)". */
export function iterationWords(iteration: string | null | undefined, def: FlowDefinition | null, index: Map<string, CatalogStep>): string | null {
  if (!iteration) return null;
  const parts = String(iteration).split("/").map((p) => {
    const m = /^(.+)#(\d+)$/.exec(p);
    if (!m) return null;
    const node = def?.nodes.find((n) => n.id === m[1]);
    const name = node ? `${index.get(node.step_key)?.display_name || "a loop"} (step ${(def?.nodes.indexOf(node) ?? 0) + 1})` : "a loop";
    return node?.step_key === UNTIL_STEP ? `time round ${m[2]} of ${name}` : `item ${m[2]} of ${name}`;
  }).filter((x): x is string => !!x);
  if (!parts.length) return null;
  const s = parts.join(", ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* -- the containers' cards ------------------------------------------------------ */

/** "Up to 100 items", "At most 10 times round or 30 days". */
export function eachLimitWords(config: Record<string, unknown>): string {
  const n = Number(config?.limit);
  return Number.isInteger(n) && n > 0 ? `up to ${n} item${n === 1 ? "" : "s"}` : "up to 100 items";
}
export function untilLimitWords(config: Record<string, unknown>): string {
  const c = Number(config?.max_count), d = Number(config?.max_days);
  const times = Number.isInteger(c) && c > 0 ? c : 10, days = Number.isInteger(d) && d > 0 ? d : 30;
  return `at most ${times} time${times === 1 ? "" : "s"} round or ${days} day${days === 1 ? "" : "s"}`;
}

/* -- retry policies --------------------------------------------------------------- */

export type RetryPolicy = { policy: "none" } | { policy: "fixed" | "exponential"; count: number; minutes: number };
export const RETRY_CHOICES: Array<{ value: string; label: string }> = [
  { value: "", label: "Try again the usual way (after 1 minute, 5 minutes, 30 minutes, 2 hours and 12 hours)" },
  { value: "none", label: "Do not try again" },
  { value: "fixed", label: "Try again, the same gap each time" },
  { value: "exponential", label: "Try again, waiting twice as long each time" },
];
export const MAX_RETRY_COUNT = 10;
export const MAX_RETRY_MINUTES = 1440;

/** The step's retry policy as the form shows it (null = the usual way). */
export function retryOf(config: Record<string, unknown> | undefined): RetryPolicy | null {
  const r = config?.retry as Record<string, unknown> | undefined;
  if (!r || typeof r !== "object") return null;
  if (r.policy === "none") return { policy: "none" };
  if (r.policy === "fixed" || r.policy === "exponential") return { policy: r.policy, count: Number(r.count) || 3, minutes: Number(r.minutes) || 5 };
  return null;
}

/** The config with this retry policy (null takes it out: the usual way). */
export function withRetry(config: Record<string, unknown>, retry: RetryPolicy | null): Record<string, unknown> {
  const { retry: _old, ...rest } = config || {};
  return retry ? { ...rest, retry } : rest;
}

/** "Tries 3 more times, 5 minutes apart"; null for the usual way. */
export function retryWords(retry: RetryPolicy | null): string | null {
  if (!retry) return null;
  if (retry.policy === "none") return "If it does not work, it does not try again.";
  const t = `${retry.count} more time${retry.count === 1 ? "" : "s"}`;
  return retry.policy === "fixed"
    ? `If it does not work, it tries ${t}, ${retry.minutes} minute${retry.minutes === 1 ? "" : "s"} apart.`
    : `If it does not work, it tries ${t}, first after ${retry.minutes} minute${retry.minutes === 1 ? "" : "s"}, then twice as long each time (never more than a day).`;
}

/** What is wrong with the numbers (the server's Check says the same). */
export function retryProblems(retry: RetryPolicy | null): string[] {
  if (!retry || retry.policy === "none") return [];
  const out: string[] = [];
  if (!Number.isInteger(retry.count) || retry.count < 1 || retry.count > MAX_RETRY_COUNT) out.push(`Say how many more tries, from 1 to ${MAX_RETRY_COUNT}.`);
  if (!Number.isInteger(retry.minutes) || retry.minutes < 1 || retry.minutes > MAX_RETRY_MINUTES) out.push(`Say how many minutes to wait, from 1 to ${MAX_RETRY_MINUTES}.`);
  return out;
}

/* -- Apply to each's list, as the form holds it ------------------------------------- */

/** The form's text for a list reference (the stored config keeps { node, output }). */
export function listRefText(ref: { node: string; output: string } | null): string {
  return ref ? JSON.stringify({ node: ref.node, output: ref.output }) : "";
}

/** The list reference a form's text holds, or null. */
export function listRefOf(text: string): { node: string; output: string } | null {
  try {
    const v = text ? JSON.parse(text) : null;
    return v && typeof v === "object" && typeof v.node === "string" && typeof v.output === "string" ? { node: v.node, output: v.output } : null;
  } catch { return null; }
}
