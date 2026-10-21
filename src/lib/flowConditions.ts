// flowConditions.ts - the Power Automate model in the builder (ARGUS Process
// Flow rescope, phase 1, 19 Oct 2026). PURE: no React, no fetch, so test/
// imports it directly.
//
// Brandon, 19 Oct 2026: "I should just be able to say send a campaign, then
// create an if statement off the step above it and have it recognize the
// outcomes for the step above it and say if opened or engaged branch."
//
//   outputs          every catalog step says what it PRODUCES (GET /me/flows/catalog
//                    `outputs`: key, label, type, choices, pending)
//   dynamic content  the values a step can read: the Trigger (the person) and
//                    each step ABOVE it, grouped by the step's card name; a
//                    value goes in a Condition's rule or, as a token
//                    ({{trigger.first_name}}, {{n3.task_id}}), in any text field
//   Condition        global.condition: rules (value, operator, value), Any / All,
//                    "Decide after" days and hours; If yes / If no
//   Switch           global.switch: one value, its cases, Anything else
//   presets          the four old split tiles (catalog `replaced_by`) insert a
//                    Condition already filled in
// platform-api lib/flows/condition.js is the engine's side of the same words.
import type { CatalogStep, FlowDefinition, FlowNodeDef, InsertAt } from "./flowDefinition";
import { EACH_STEP, CONTAINERS, isContainer, containerBody, containerExitWords } from "./flowLoops";

export const CONDITION_STEP = "global.condition";
export const SWITCH_STEP = "global.switch";
export const TRIGGER = "trigger";
/** The old "Opened or clicked?" tile read the run's newest send; a Condition made from it may say so. */
export const LAST_SEND = "last_send";

export type OutputType = "text" | "number" | "boolean" | "date" | "choice" | "list";

export interface StepOutput {
  key: string;
  label: string;
  type: OutputType;
  choices?: Array<{ value: string; label: string }>;
  /** Not known when the step runs; it arrives later (an open, a call outcome). */
  pending?: boolean;
  /** Phase 2: why a value is never known today, in plain words (an email's Replied). */
  note?: string;
  /** Phase 2: made from the sample the owner pasted (a webhook's body field). */
  sample?: boolean;
  /** Phase 3: a list's items' fields (an invoice's line items), offered inside Apply to each. */
  items?: Array<{ key: string; label: string; type: OutputType }>;
}

export interface OutputRef { node: string; output: string }
export interface ConditionRule { left: OutputRef | null; op: string; right?: unknown }
export interface ConditionConfig { match?: "any" | "all"; rules?: ConditionRule[]; decide_after?: { days?: number; hours?: number } | null }
export interface SwitchCase { value: string; label?: string }
export interface SwitchConfig { left?: OutputRef | null; cases?: SwitchCase[]; decide_after?: { days?: number; hours?: number } | null }

const TYPES: OutputType[] = ["text", "number", "boolean", "date", "choice", "list"];

/** outputs from the catalog row (a list or JSON), read tolerantly. */
export function parseOutputs(raw: unknown): StepOutput[] {
  let v: unknown = raw;
  if (typeof raw === "string") { try { v = JSON.parse(raw); } catch { v = []; } }
  if (!Array.isArray(v)) return [];
  const out: StepOutput[] = [];
  for (const x of v) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const key = String(o.key ?? "").trim();
    if (!key) continue;
    const type = (TYPES as string[]).includes(String(o.type)) ? (String(o.type) as OutputType) : "text";
    const choices = Array.isArray(o.choices)
      ? (o.choices as unknown[]).filter((c) => c && typeof c === "object").map((c) => ({ value: String((c as Record<string, unknown>).value ?? ""), label: String((c as Record<string, unknown>).label ?? (c as Record<string, unknown>).value ?? "") }))
      : undefined;
    const items = Array.isArray(o.items)
      ? (o.items as unknown[]).filter((i) => i && typeof i === "object" && String((i as Record<string, unknown>).key ?? "").trim())
        .map((i) => { const x = i as Record<string, unknown>; return { key: String(x.key), label: String(x.label ?? x.key), type: (TYPES as string[]).includes(String(x.type)) ? (String(x.type) as OutputType) : "text" as OutputType }; })
      : undefined;
    out.push({
      key, label: String(o.label ?? key), type, ...(choices ? { choices } : {}), ...(o.pending === true ? { pending: true } : {}),
      ...(typeof o.note === "string" && o.note.trim() ? { note: o.note.trim() } : {}), ...(o.sample === true ? { sample: true } : {}),
      ...(items && items.length ? { items } : {}),
    });
  }
  return out;
}

/* -- a pasted sample's fields (phase 2, 19 Oct 2026; the Power Automate way) ------
   The same rules as platform-api lib/flows/sampleOutputs.js: the sample is one
   JSON object; each top-level field is an output, nested objects flattened one
   level ("order.total") when the field says flatten; a key that could not be a
   token is left out; at most MAX_SAMPLE_OUTPUTS. */

export const MAX_SAMPLE_OUTPUTS = 60;
export const MAX_SAMPLE_CHARS = 20000;
const SAMPLE_KEY_RE = /^[A-Za-z_][\w-]{0,63}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** The pasted text as one JSON object, or null (empty, not JSON, not an object, too long). */
export function parseSample(text: unknown): Record<string, unknown> | null {
  if (isPlainObject(text)) return text;
  if (typeof text !== "string" || !text.trim() || text.length > MAX_SAMPLE_CHARS) return null;
  try {
    const v = JSON.parse(text);
    return isPlainObject(v) ? v : null;
  } catch {
    return null;
  }
}

/** A sample value's type: yes/no, number, list, date (an ISO date or time), else text. */
export function sampleType(v: unknown): OutputType {
  if (typeof v === "boolean") return "boolean";
  if (typeof v === "number" && Number.isFinite(v)) return "number";
  if (Array.isArray(v)) return "list";
  if (typeof v === "string" && ISO_DATE_RE.test(v.trim())) return "date";
  return "text";
}

/** The outputs a pasted sample makes. */
export function sampleOutputs(text: unknown, opts: { prefix?: string; flatten?: boolean; labelPrefix?: string } = {}): StepOutput[] {
  const body = parseSample(text);
  if (!body) return [];
  const prefix = opts.prefix || "";
  const labelPrefix = opts.labelPrefix || "";
  const out: StepOutput[] = [];
  const add = (key: string, label: string, v: unknown) => {
    if (out.length >= MAX_SAMPLE_OUTPUTS) return;
    // Phase 3: a list of objects offers its first item's fields (Apply to each reads them).
    const items = Array.isArray(v) && isPlainObject(v[0])
      ? Object.entries(v[0] as Record<string, unknown>).filter(([k]) => SAMPLE_KEY_RE.test(k)).slice(0, 30).map(([k, w]) => ({ key: k, label: k, type: isPlainObject(w) ? "text" as OutputType : sampleType(w) }))
      : [];
    out.push({ key, label: `${labelPrefix}${label}`, type: isPlainObject(v) ? "text" : sampleType(v), sample: true, ...(items.length ? { items } : {}) });
  };
  for (const [k, v] of Object.entries(body)) {
    if (out.length >= MAX_SAMPLE_OUTPUTS) break;
    if (!SAMPLE_KEY_RE.test(k)) continue;
    if (opts.flatten && isPlainObject(v)) {
      for (const [j, w] of Object.entries(v)) if (SAMPLE_KEY_RE.test(j)) add(`${prefix}${k}.${j}`, `${k}.${j}`, w);
      continue;
    }
    add(`${prefix}${k}`, k, v);
  }
  return out;
}

/** What a node's pasted samples make (a webhook start's body, Call a webhook's answer). */
export function nodeSampleOutputs(step: Pick<CatalogStep, "form"> | undefined, config: Record<string, unknown> | undefined): StepOutput[] {
  const out: StepOutput[] = [];
  for (const f of step?.form || []) {
    if (f.type !== "sample_json" || !f.sample) continue;
    for (const o of sampleOutputs(config?.[f.key], f.sample)) if (!out.some((x) => x.key === o.key)) out.push(o);
  }
  return out;
}

/** A node's outputs: what its pasted sample makes, then the catalog's own (the engine's outputsForNode). */
export function nodeOutputs(step: CatalogStep | undefined, config: Record<string, unknown> | undefined): StepOutput[] {
  const own = step?.outputs || [];
  const sample = nodeSampleOutputs(step, config);
  return sample.length ? [...sample.filter((x) => !own.some((y) => y.key === x.key)), ...own] : own;
}

/**
 * Phase 3: a node's outputs in its flow: its own, and for an Apply to each one
 * per field its list's items carry ("The current item: Description"), the
 * engine's nodeOutputsIn (platform-api lib/flows/loops.js).
 */
export function nodeOutputsIn(def: FlowDefinition, index: Map<string, CatalogStep>, node: FlowNodeDef | undefined, depth = 0): StepOutput[] {
  if (!node) return [];
  const own = nodeOutputs(index.get(node.step_key), node.config);
  if (node.step_key !== EACH_STEP || depth > 2) return own;
  const ref = node.config?.items;
  if (!isRef(ref)) return own;
  const src = ref.node === TRIGGER ? nodeOutputs(index.get(def.start.step_key), def.start.config)
    : nodeOutputsIn(def, index, def.nodes.find((n) => n.id === ref.node), depth + 1);
  const list = src.find((o) => o.key === ref.output);
  return [...own, ...(list?.items || []).map((f) => ({ key: `item.${f.key}`, label: `The current item: ${f.label}`, type: f.type }))];
}

/** Do until's rules may read the steps inside it too (they run before it checks): the groups above, then the ones inside. */
export function untilGroups(def: FlowDefinition, nodeId: string, index: Map<string, CatalogStep>): DynamicGroup[] {
  const above = dynamicGroups(def, nodeId, index);
  const inside = [...containerBody(def, nodeId)];
  const order = def.nodes.map((n) => n.id).filter((id) => inside.includes(id));
  for (const id of order) {
    const n = def.nodes.find((m) => m.id === id);
    const outputs = nodeOutputsIn(def, index, n);
    const st = n ? index.get(n.step_key) : undefined;
    if (!n || !st || !outputs.length || above.some((g) => g.node === id)) continue;
    above.push({ node: id, label: `${st.display_name} (step ${def.nodes.indexOf(n) + 1}, inside)`, outputs });
  }
  return above;
}

/** An output's type in words, for the value picker ("Invoice total · number"). */
export const TYPE_WORDS: Record<OutputType, string> = { text: "words", number: "number", boolean: "yes or no", date: "date", choice: "one of a list", list: "list" };

/** One output as the value picker lists it: its label, its type, and whether it arrives later or is not known yet. */
export function outputOptionWords(o: StepOutput): string {
  return `${o.label} · ${TYPE_WORDS[o.type] || "words"}${o.note ? " (not known yet)" : o.pending ? " (arrives later)" : ""}`;
}

/** "Produces: Opened, Clicked, ..." for a step card's hover; "" when it produces nothing. A node's pasted sample counts. */
export function producesWords(step: CatalogStep | Pick<CatalogStep, "outputs"> | undefined, config?: Record<string, unknown>): string {
  const list = config && step && "form" in step ? nodeOutputs(step as CatalogStep, config) : step?.outputs || [];
  return list.length ? `Produces: ${list.map((o) => o.label).join(", ")}` : "";
}

/* -- the operators ----------------------------------------------------------- */

export const OPERATORS_BY_TYPE: Record<OutputType, string[]> = {
  text: ["is", "is_not", "contains", "starts_with", "is_one_of", "is_empty", "is_not_empty"],
  number: ["is", "is_not", "gt", "lt", "gte", "lte", "is_one_of", "is_empty", "is_not_empty"],
  boolean: ["is", "is_not"],
  date: ["before", "after", "within_days", "is_empty", "is_not_empty"],
  choice: ["is", "is_not", "is_one_of", "is_empty", "is_not_empty"],
  list: ["contains", "is_one_of", "is_empty", "is_not_empty"],
};

export const OPERATOR_WORDS: Record<string, string> = {
  is: "is", is_not: "is not", contains: "contains", starts_with: "starts with", gt: "is more than", lt: "is less than",
  gte: "is at least", lte: "is at most", is_empty: "is empty", is_not_empty: "is not empty", is_one_of: "is one of",
  before: "is before", after: "is after", within_days: "is within (days of now)",
};

/** The operators a value of this type takes. */
export function operatorsFor(type: OutputType | undefined): string[] {
  return OPERATORS_BY_TYPE[type || "text"] || OPERATORS_BY_TYPE.text;
}
export const needsRight = (op: string) => op !== "is_empty" && op !== "is_not_empty";

export const isRef = (v: unknown): v is OutputRef =>
  !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as OutputRef).node === "string" && !!(v as OutputRef).node && typeof (v as OutputRef).output === "string" && !!(v as OutputRef).output;

/* -- the steps above ----------------------------------------------------------- */

function targets(n: FlowNodeDef): string[] {
  const out: string[] = [];
  if (n.next) out.push(n.next);
  for (const v of Object.values(n.outcomes || {})) if (v) out.push(v);
  return out;
}

/** The node ids that come before `id` on some path (its steps above), in the flow's order. */
export function stepsAbove(def: FlowDefinition, id: string | null): string[] {
  if (!id) return [];
  const preds = new Map<string, Set<string>>();
  const add = (t: string, from: string) => {
    if (!preds.has(t)) preds.set(t, new Set());
    preds.get(t)!.add(from);
  };
  for (const n of def.nodes) for (const t of targets(n)) add(t, n.id);
  // Phase 3: the steps inside a loop or a group run before what comes after it.
  for (const n of def.nodes) {
    if (!isContainer(n.step_key)) continue;
    const body = containerBody(def, n.id);
    for (const exit of CONTAINERS[n.step_key].exits) {
      const t = n.outcomes?.[exit];
      if (t) for (const b of body) add(t, b);
    }
  }
  const seen = new Set<string>();
  const stack = [...(preds.get(id) || [])];
  while (stack.length) {
    const x = stack.pop() as string;
    if (seen.has(x)) continue;
    seen.add(x);
    for (const p of preds.get(x) || []) stack.push(p);
  }
  seen.delete(id);
  // The flow's order: the order a person meets them from the first step.
  const order: string[] = [];
  const visit = new Set<string>();
  const queue = def.entry ? [def.entry] : [];
  while (queue.length) {
    const x = queue.shift() as string;
    if (visit.has(x)) continue;
    visit.add(x);
    order.push(x);
    const n = def.nodes.find((m) => m.id === x);
    if (n) queue.push(...targets(n));
  }
  return order.filter((x) => seen.has(x));
}

export interface DynamicGroup { node: string; label: string; outputs: StepOutput[] }

/**
 * The dynamic content a step may read: the Trigger first, then each step
 * above it with what it produces (grouped by the step's card name; two of the
 * same kind are told apart by their step number). Only steps that produce
 * something are listed.
 */
export function dynamicGroups(def: FlowDefinition, nodeId: string | null, index: Map<string, CatalogStep>): DynamicGroup[] {
  const out: DynamicGroup[] = [];
  const start = index.get(def.start.step_key);
  // Phase 2: a webhook start's pasted sample adds the body's fields.
  const triggerOutputs = nodeOutputs(start, def.start.config);
  if (triggerOutputs.length) out.push({ node: TRIGGER, label: "Trigger", outputs: triggerOutputs });
  for (const id of stepsAbove(def, nodeId)) {
    const n = def.nodes.find((m) => m.id === id);
    const st = n ? index.get(n.step_key) : undefined;
    const outputs = n ? nodeOutputsIn(def, index, n) : [];
    if (!n || !st || !outputs.length) continue;
    out.push({ node: id, label: `${st.display_name} (step ${def.nodes.indexOf(n) + 1})`, outputs });
  }
  return out;
}

/* -- the step above (21 Oct 2026) ------------------------------------------------ */
//
// Brandon: "I thought that it checked the step before it and then provided a
// yes/no path." A new Condition (or Switch) reads the step directly above it:
// under Send a campaign, "Opened is yes OR Clicked is yes"; under Create a call
// task, "Call outcome is ...". When more than one send (or a send and something
// else) leads into it, it reads The last email sent: whichever email this
// person got. Its value picker lists the step above first, then The last email
// sent whenever a send is above it.

export const SEND_STEP_KEYS = ["spark.send_campaign", "spark.send_email"];
const isSend = (def: FlowDefinition, id: string) => SEND_STEP_KEYS.includes(def.nodes.find((n) => n.id === id)?.step_key || "");

/** Who leads straight into `id`: the steps whose next or outcome names it (TRIGGER when it is the first step). */
export function stepsDirectlyAbove(def: FlowDefinition, id: string): string[] {
  const out: string[] = [];
  if (def.entry === id) out.push(TRIGGER);
  for (const n of def.nodes) if (n.id !== id && targets(n).includes(id)) out.push(n.id);
  return out;
}

/**
 * What a new check under `id` reads: the nearest step above that produces
 * something (a Wait in between produces nothing, so it looks past it), on
 * every path in; LAST_SEND when the paths in bring different steps and one is
 * a send; null when nothing above produces a value. PURE.
 */
export function readableAbove(def: FlowDefinition, id: string, index: Map<string, CatalogStep>): string | null {
  const found = new Set<string>();
  const seen = new Set<string>([id]);
  const stack = stepsDirectlyAbove(def, id);
  while (stack.length && found.size < 10) {
    const x = stack.pop() as string;
    if (seen.has(x)) continue;
    seen.add(x);
    if (x === TRIGGER) { found.add(TRIGGER); continue; }
    const n = def.nodes.find((m) => m.id === x);
    if (!n) continue;
    if (nodeOutputsIn(def, index, n).length) { found.add(x); continue; }
    stack.push(...stepsDirectlyAbove(def, x));
  }
  const list = [...found];
  if (list.length === 1) return list[0] === TRIGGER ? null : list[0];
  if (list.some((x) => x !== TRIGGER && isSend(def, x))) return LAST_SEND;
  return null;
}

/** The outputs a check reads from `node` (LAST_SEND: a send's). */
function outputsAt(def: FlowDefinition, index: Map<string, CatalogStep>, node: string): StepOutput[] {
  if (node === LAST_SEND) return (index.get("spark.send_campaign") || index.get("spark.send_email"))?.outputs || [];
  const n = def.nodes.find((m) => m.id === node);
  return n ? nodeOutputsIn(def, index, n) : [];
}

/** A step's main output: the one still to come (a call's outcome), else its first yes-or-no, else its first. */
function mainOutput(outputs: StepOutput[]): StepOutput | null {
  return outputs.find((o) => o.pending) || outputs.find((o) => o.type === "boolean") || outputs[0] || null;
}

/** A new Condition's rules, read from the step above (null: nothing above produces a value). PURE. */
export function defaultConditionConfig(def: FlowDefinition, id: string, index: Map<string, CatalogStep>): ConditionConfig | null {
  const node = readableAbove(def, id, index);
  if (!node) return null;
  const outputs = outputsAt(def, index, node);
  // An email: opened or clicked, after 2 days when the send is straight above (an open takes time).
  if (node === LAST_SEND || isSend(def, node)) {
    const has = (k: string) => outputs.some((o) => o.key === k);
    const rules = ["opened", "clicked"].filter((k) => has(k) || node === LAST_SEND).map((k) => ({ left: { node, output: k }, op: "is", right: true }));
    if (rules.length) {
      const straight = stepsDirectlyAbove(def, id).some((x) => x !== TRIGGER && (x === node || (node === LAST_SEND && isSend(def, x))));
      return { match: "any", rules, decide_after: straight ? { days: 2, hours: 0 } : null };
    }
  }
  const o = mainOutput(outputs);
  if (!o) return null;
  const op = o.type === "boolean" || o.type === "choice" ? "is" : operatorsFor(o.type)[0];
  return { match: "all", rules: [{ left: { node, output: o.key }, op, right: o.type === "boolean" ? true : "" }], decide_after: null };
}

/** A new Switch's value, read from the step above: a send's Opened or clicked, else its first choice (with its cases). PURE. */
export function defaultSwitchConfig(def: FlowDefinition, id: string, index: Map<string, CatalogStep>): SwitchConfig | null {
  const node = readableAbove(def, id, index);
  if (!node) return null;
  const outputs = outputsAt(def, index, node);
  const o = outputs.find((x) => x.key === "engagement") || outputs.find((x) => x.type === "choice") || null;
  if (!o) return null;
  const cases = (o.choices || []).filter((c) => c.value !== "default").map((c) => ({ value: c.value, label: c.label }));
  return { left: { node, output: o.key }, cases: o.key === "engagement" ? cases.filter((c) => c.value !== "not_opened" && c.value !== "none") : cases, decide_after: null };
}

/**
 * The value picker of a Condition or a Switch: the step above first ("The
 * step above: ..."), then The last email sent when a send is above it, then
 * the Trigger and the other steps above. PURE.
 */
export function conditionGroups(def: FlowDefinition, nodeId: string, index: Map<string, CatalogStep>): DynamicGroup[] {
  const groups = dynamicGroups(def, nodeId, index);
  const aboveId = readableAbove(def, nodeId, index);
  const out: DynamicGroup[] = [];
  const above = aboveId && aboveId !== LAST_SEND ? groups.find((g) => g.node === aboveId) : undefined;
  if (above) out.push({ ...above, label: `The step above: ${above.label}` });
  const sendAbove = groups.some((g) => g.node !== TRIGGER && isSend(def, g.node));
  const sendOutputs = outputsAt(def, index, LAST_SEND);
  if (sendAbove && sendOutputs.length) out.push({ node: LAST_SEND, label: "The last email sent (whichever email this person got)", outputs: sendOutputs });
  for (const g of groups) if (g !== above) out.push(g);
  return out;
}

/** Check's "Use The last email sent": the check's rules (or its Switch value) that read `readNode` read The last email sent instead. PURE. */
export function readLastSendInstead(def: FlowDefinition, nodeId: string, readNode: string): FlowDefinition {
  const swap = (r: unknown) => (isRef(r) && r.node === readNode ? { node: LAST_SEND, output: r.output } : r);
  return {
    ...def,
    nodes: def.nodes.map((n) => {
      if (n.id !== nodeId) return n;
      const cfg = { ...(n.config || {}) } as Record<string, unknown>;
      if (Array.isArray(cfg.rules)) cfg.rules = (cfg.rules as ConditionRule[]).map((r) => ({ ...r, left: swap(r.left) as OutputRef | null, ...(r.right !== undefined ? { right: swap(r.right) } : {}) }));
      if (cfg.left) cfg.left = swap(cfg.left);
      return { ...n, config: cfg };
    }),
  };
}

/** The output a reference names (the trigger's, a step's, or the last email sent's), or null. */
export function outputOf(ref: OutputRef | null | undefined, def: FlowDefinition, index: Map<string, CatalogStep>): StepOutput | null {
  if (!isRef(ref)) return null;
  if (ref.node === TRIGGER) return nodeOutputs(index.get(def.start.step_key), def.start.config).find((o) => o.key === ref.output) || null;
  if (ref.node === LAST_SEND) {
    const send = index.get("spark.send_campaign") || index.get("spark.send_email");
    return send?.outputs?.find((o) => o.key === ref.output) || null;
  }
  const n = def.nodes.find((m) => m.id === ref.node);
  return (n && nodeOutputsIn(def, index, n).find((o) => o.key === ref.output)) || null;
}

/** "Send a campaign: Clicked", "Trigger: First name", "The last email sent: Opened or clicked". */
export function refWords(ref: OutputRef | null | undefined, def: FlowDefinition, index: Map<string, CatalogStep>): string {
  if (!isRef(ref)) return "Pick a value";
  const o = outputOf(ref, def, index);
  const label = o?.label || ref.output;
  if (ref.node === TRIGGER) return `Trigger: ${label}`;
  if (ref.node === LAST_SEND) return `The last email sent: ${label}`;
  const n = def.nodes.find((m) => m.id === ref.node);
  const st = n ? index.get(n.step_key) : undefined;
  return `${st?.display_name || "A step that is gone"}: ${label}`;
}

/** The token a dynamic content pick inserts in a text field. */
export const tokenFor = (ref: OutputRef) => `{{${ref.node}.${ref.output}}}`;
// Phase 2: an output may be a flattened body field ({{trigger.order.total}}) or have a dash.
// 20 Oct 2026: and a fallback after a bar ({{trigger.first_name|there}}), the engine's tokens.js.
const TOKEN_RE = /\{\{\s*([A-Za-z][\w-]*)\.([A-Za-z_][\w-]*(?:\.[A-Za-z_][\w-]*)?)\s*(?:\|([^{}]*?))?\s*\}\}/g;

/** The tokens in a text, each with its words, for the chips under the field (only ours: trigger or a step of this flow). */
export function tokenChips(text: string, def: FlowDefinition, index: Map<string, CatalogStep>): Array<{ token: string; words: string; known: boolean }> {
  const out: Array<{ token: string; words: string; known: boolean }> = [];
  if (typeof text !== "string" || !text.includes("{{")) return out;
  const ids = new Set(def.nodes.map((n) => n.id));
  for (const m of text.matchAll(TOKEN_RE)) {
    const ref = { node: m[1], output: m[2] };
    if (ref.node !== TRIGGER && !ids.has(ref.node)) continue;
    if (out.some((x) => x.token === m[0])) continue;
    out.push({ token: m[0], words: refWords(ref, def, index), known: !!outputOf(ref, def, index) });
  }
  return out;
}

/** Put a token at the caret (or the end), with a space between it and the words around it. */
export function insertToken(text: string, token: string, at: number | null = null): { text: string; caret: number } {
  const s = String(text ?? "");
  const i = at === null || at < 0 || at > s.length ? s.length : at;
  const before = s.slice(0, i);
  const after = s.slice(i);
  const pre = before && !/\s$/.test(before) ? " " : "";
  const post = after && !/^\s/.test(after) ? " " : "";
  const out = `${before}${pre}${token}${post}${after}`;
  return { text: out, caret: before.length + pre.length + token.length };
}

/* -- the Condition and the Switch ------------------------------------------------ */

/** A Switch's ways: each case value with its label, then Anything else. */
export function switchExits(config: SwitchConfig | Record<string, unknown> | undefined): Array<{ value: string; label: string }> {
  const out: Array<{ value: string; label: string }> = [];
  for (const c of Array.isArray((config as SwitchConfig)?.cases) ? (config as SwitchConfig).cases! : []) {
    const value = String(c?.value ?? "").trim();
    if (!value || value === "default" || out.some((x) => x.value === value)) continue;
    out.push({ value, label: String(c?.label || value) });
  }
  return [...out, { value: "default", label: "Anything else" }];
}

/** A way out of a Condition or Switch, in words: "If yes", "If no", a case's label, "Anything else". */
export function exitWords(node: FlowNodeDef | undefined, exit: string): string | null {
  if (!node) return null;
  if (node.step_key === CONDITION_STEP && (exit === "yes" || exit === "no")) return exit === "yes" ? "If yes" : "If no";
  if (node.step_key === SWITCH_STEP) return switchExits(node.config).find((x) => x.value === exit)?.label || exit;
  // Phase 3: Apply to each, Do until and the Group.
  return containerExitWords(node, exit);
}

/** A case's value for a choice the person picked (its label), e.g. Booked -> booked. */
export function choiceValue(output: StepOutput | null, typed: string): string {
  const t = typed.trim();
  const c = output?.choices?.find((x) => x.label.toLowerCase() === t.toLowerCase() || x.value.toLowerCase() === t.toLowerCase());
  return c ? c.value : t;
}

/** One rule in words: "Send a campaign: Clicked is yes". */
export function ruleWords(rule: ConditionRule, def: FlowDefinition, index: Map<string, CatalogStep>): string {
  if (!rule || !isRef(rule.left)) return "Pick a value";
  const o = outputOf(rule.left, def, index);
  const op = OPERATOR_WORDS[rule.op] || rule.op;
  if (!needsRight(rule.op)) return `${refWords(rule.left, def, index)} ${op}`;
  let right: string;
  if (isRef(rule.right)) right = refWords(rule.right, def, index);
  else if (o?.type === "boolean") right = rule.right === true || String(rule.right).toLowerCase() === "yes" || String(rule.right).toLowerCase() === "true" ? "yes" : "no";
  else if (Array.isArray(rule.right)) right = rule.right.map((v) => o?.choices?.find((c) => c.value === String(v))?.label || String(v)).join(", ");
  else right = `"${o?.choices?.find((c) => c.value === String(rule.right ?? ""))?.label || String(rule.right ?? "")}"`;
  return `${refWords(rule.left, def, index)} ${op} ${right}`;
}

/** A Condition card's line: "If Clicked is yes or Opened is yes, after 2 days". */
export function conditionSummary(config: ConditionConfig | Record<string, unknown>, def: FlowDefinition, index: Map<string, CatalogStep>): string {
  const c = config as ConditionConfig;
  const rules = Array.isArray(c.rules) ? c.rules.filter((r) => r && isRef(r.left)) : [];
  if (!rules.length) return "Add a rule";
  const join = c.match === "all" ? " and " : " or ";
  const words = rules.map((r) => {
    const o = outputOf(r.left, def, index);
    const full = ruleWords(r, def, index);
    return o ? full.replace(/^[^:]*: /, "") : full;
  });
  return `If ${words.join(join)}${decideWords(c.decide_after)}`;
}

/** A Switch card's line: "On Call outcome: Booked, Called, anything else". */
export function switchSummary(config: SwitchConfig | Record<string, unknown>, def: FlowDefinition, index: Map<string, CatalogStep>): string {
  const c = config as SwitchConfig;
  if (!isRef(c.left)) return "Pick the value to look at";
  const o = outputOf(c.left, def, index);
  const cases = switchExits(c).slice(0, -1).map((x) => x.label);
  return `On ${o?.label || c.left.output}: ${cases.length ? `${cases.join(", ")}, anything else` : "add a case"}${decideWords(c.decide_after)}`;
}

/** ", decides after 2 days 3 hours" / "" (decides now). */
export function decideWords(d: { days?: number; hours?: number } | null | undefined): string {
  const days = Number(d?.days) || 0, hours = Number(d?.hours) || 0;
  if (days <= 0 && hours <= 0) return "";
  const parts: string[] = [];
  if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  if (hours) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  return `, decides after ${parts.join(" ")}`;
}

/* -- presets: the old split tiles ------------------------------------------------- */

const SEND_KEYS = ["spark.send_campaign", "spark.send_email"];

/** The nearest send at or above a "+" (the step the new Condition reads), or null. */
export function nearestSendAbove(def: FlowDefinition, at: InsertAt | null): string | null {
  if (!at || at.fromId == null) return null;
  const from = def.nodes.find((n) => n.id === at.fromId);
  if (from && SEND_KEYS.includes(from.step_key)) return from.id;
  const above = stepsAbove(def, at.fromId);
  for (let i = above.length - 1; i >= 0; i--) {
    const n = def.nodes.find((m) => m.id === above[i]);
    if (n && SEND_KEYS.includes(n.step_key)) return n.id;
  }
  return null;
}

/**
 * The Condition an old split tile becomes when picked from the library:
 *   Opened or clicked?  Clicked is yes OR Opened is yes on the nearest send above, decide after 2 days
 *   Score is at least   the person's score is at least (fill in the number)
 *   Has a tag?          the person's tags contain (fill in the tag)
 *   Field equals        the person's first name is (pick the field, fill in the value)
 */
export function presetConfig(legacyKey: string, def: FlowDefinition, at: InsertAt | null): ConditionConfig {
  const key = legacyKey.split(".").pop() || legacyKey;
  if (key === "split_engagement") {
    const send = nearestSendAbove(def, at);
    const left = (output: string): OutputRef | null => (send ? { node: send, output } : null);
    return { match: "any", rules: [{ left: left("clicked"), op: "is", right: true }, { left: left("opened"), op: "is", right: true }], decide_after: { days: 2, hours: 0 } };
  }
  if (key === "split_score") return { match: "all", rules: [{ left: { node: TRIGGER, output: "score" }, op: "gte", right: "" }], decide_after: null };
  if (key === "split_tag") return { match: "all", rules: [{ left: { node: TRIGGER, output: "tags" }, op: "contains", right: "" }], decide_after: null };
  return { match: "all", rules: [{ left: { node: TRIGGER, output: "first_name" }, op: "is", right: "" }], decide_after: null };
}

/** The presets the library offers: the catalog rows a Condition replaced (catalog `replaced_by`). */
export function conditionPresets(steps: CatalogStep[]): CatalogStep[] {
  return steps.filter((s) => s.replaced_by === CONDITION_STEP && s.kind !== "start");
}

/* -- History ----------------------------------------------------------------- */

/** One output's value as words: yes / no, a choice's label, a list, a date. */
export function outputValueWords(value: unknown, output: StepOutput | undefined): string {
  if (value === null || value === undefined || value === "") return "empty";
  if (Array.isArray(value)) return value.length ? value.map(String).join(", ") : "none";
  if (output?.type === "boolean" || typeof value === "boolean") return value === true || value === 1 || String(value).toLowerCase() === "true" ? "yes" : "no";
  if (output?.type === "choice") return output.choices?.find((c) => c.value === String(value))?.label || String(value);
  if (output?.type === "date") {
    const d = new Date(String(value));
    return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  return String(value);
}

/** A History step's outputs as lines, in the order the step declares them; a pending one says it is still to come. */
export function outputLines(outputs: Record<string, unknown> | null | undefined, pending: string[] | null | undefined, step: CatalogStep | undefined, config?: Record<string, unknown>): Array<{ key: string; label: string; words: string; pending: boolean }> {
  if (!outputs || typeof outputs !== "object") return [];
  const declared = nodeOutputs(step, config);
  const keys = declared.length ? declared.map((o) => o.key).filter((k) => k in outputs) : Object.keys(outputs);
  const wait = new Set(pending || []);
  return keys.map((k) => {
    const o = declared.find((x) => x.key === k);
    const isPending = wait.has(k);
    return { key: k, label: o?.label || k, words: isPending ? "not known yet" : outputValueWords(outputs[k], o), pending: isPending };
  });
}

/* -- an old split tile, changed to a Condition by the owner ------------------------- */

/** "Field equals" fields -> the trigger value that carries the same thing (platform-api definition.js READ_FIELD_OUTPUTS). */
export const READ_FIELD_OUTPUTS: Record<string, string> = {
  first_name: "first_name", last_name: "last_name", company: "business", title: "title", source: "lead_source",
  contact_intelligence_tier: "tier", email_unsubscribed: "unsubscribed", is_oliver_customer: "is_customer",
  address_city: "city", address_state: "state", address_zip: "zip", preferred_locale: "language",
};

/**
 * The Condition (or Switch) an old split node becomes, as the engine reads it
 * (platform-api lib/flows/definition.js upgradeLegacyNode), or null when it
 * stays as it is (a stage: SPARK reads a stage word its own way). "Opened or
 * clicked?" reads the nearest send above it here (the engine reads the run's
 * last send, the same email on a straight line).
 */
export function legacyNodeAsCondition(def: FlowDefinition, node: FlowNodeDef): FlowNodeDef | null {
  const key = node.step_key.split(".").pop() || "";
  const cfg = (node.config || {}) as Record<string, unknown>;
  const out = node.outcomes || {};
  if (key === "split_engagement") {
    const pred = def.nodes.find((n) => n.next === node.id || Object.values(n.outcomes || {}).includes(node.id));
    const send = (pred && (SEND_KEYS.includes(pred.step_key) ? pred.id : nearestSendAbove(def, { fromId: pred.id, exit: "next" }))) || LAST_SEND;
    return {
      id: node.id, step_key: SWITCH_STEP,
      config: { left: { node: send, output: "engagement" }, cases: [{ value: "clicked", label: "Clicked" }, { value: "opened", label: "Opened" }] },
      outcomes: { clicked: out.clicked ?? null, opened: out.opened ?? null, default: out.not_opened ?? null },
    };
  }
  const condition = (rule: ConditionRule): FlowNodeDef => ({
    id: node.id, step_key: CONDITION_STEP, config: { match: "all", rules: [rule], decide_after: null },
    outcomes: { yes: out.yes ?? null, no: out.no ?? null },
  });
  if (key === "split_score") return condition({ left: { node: TRIGGER, output: "score" }, op: "gte", right: Number(cfg.gte) || 0 });
  if (key === "split_tag") return condition({ left: { node: TRIGGER, output: "tags" }, op: "contains", right: String(cfg.tag_name ?? "").trim() });
  if (key === "read_field") {
    const output = READ_FIELD_OUTPUTS[String(cfg.field ?? "").trim()];
    return output ? condition({ left: { node: TRIGGER, output }, op: "is", right: cfg.equals ?? "" }) : null;
  }
  return null;
}

/** The flow with one old split node changed to its Condition or Switch (unchanged when it cannot be). */
export function legacyAsCondition(def: FlowDefinition, nodeId: string): FlowDefinition {
  const node = def.nodes.find((n) => n.id === nodeId);
  const next = node ? legacyNodeAsCondition(def, node) : null;
  if (!next) return def;
  return { ...def, nodes: def.nodes.map((n) => (n.id === nodeId ? next : n)) };
}
