// chatFlow.ts - a website chat workflow (a chat "playbook") drawn in the one
// flow builder. PURE (no React, no fetch) so test/ imports it directly.
//
// Scope section 0 (decided): the chat keeps its own real-time runner (a chat
// answers a visitor in two seconds, one turn at a time, with visitor rules),
// but its DEFINITION is drawn and edited in the same builder as every flow.
// LUMEN answers the playbook tree as a flow definition (phase 3):
//
// LUMEN src/routes/chatWorkflows.js (f50ddde) with services/chatWorkflows/asFlow.js:
//   GET /api/v1/chat-workflows/:id/as-flow
//     -> { data: { playbook_id, name, status, version, definition, catalog } }
//        definition = the one definition shape (lib/flowDefinition.ts) with a
//        "chat" connector: start chat.chat_message; entry "rules.opening" (the
//        opening question, a chat.choose); steps say / ask / choose / run_tool
//        / do / handoff / end / rule. A "choose" is a split whose outcomes are
//        its buttons: node.outcomes = { "<button label>": "<node id>" | null },
//        with config.links for a button that opens a web address.
//   PUT /api/v1/chat-workflows/:id/as-flow { definition, name? }   (admins)
//     -> the same answer, or 422 { error: "not_valid", message, errors:
//        [{ node_id, message }] } (the playbook's own validator decides).
//
// The steps' list comes in the answer's `catalog`. When the answer carries
// none, CHAT_CONNECTOR below stands in: a copy of LUMEN's CHAT_CATALOG, which
// no plan unlocks one by one (the website chat card itself is shown only to a
// business whose plan has chat workflows).
import {
  emptyDefinition, missingRequired, nodeExits, normalizeCatalog, parseDefinition, reachableIds,
  type CatalogConnector, type CatalogStep, type FlowDefinition, type ValidateResult,
} from "./flowDefinition";

const enc = (s: string) => encodeURIComponent(s);

/** The as-flow route (read and write) for one chat workflow. */
export const CHAT_AS_FLOW = (playbookId: string) => `/api/v1/chat-workflows/${enc(playbookId)}/as-flow`;

/** What an Ask step can ask for: LUMEN services/chatWorkflows/asFlow.js FIELD_OPTIONS, the same values in the same order. */
const CHAT_ASK_FIELDS = [
  { value: "name", label: "Their name" },
  { value: "business", label: "Their business name" },
  { value: "website", label: "Their website" },
  { value: "email", label: "Their email" },
  { value: "phone", label: "Their phone number" },
  { value: "note", label: "What they need" },
  { value: "free_text", label: "An answer in their own words" },
];

/** What a Do something step does: LUMEN asFlow.js DO_KINDS, the same values in the same order. */
const CHAT_DO_KINDS = [
  { value: "create_lead", label: "Save them as a lead" },
  { value: "alert_owner", label: "Tell you" },
  { value: "email_visitor", label: "Email the visitor what they asked for" },
  { value: "enrol_journey", label: "Start a journey for them" },
  { value: "call_now", label: "Offer a call now" },
];

const chatStep = (key: string, kind: CatalogStep["kind"], display_name: string, description: string, form: CatalogStep["form"] = []): CatalogStep => ({
  step_key: `chat.${key}`, connector_key: "chat", kind, display_name, description, form, outcomes: [], feature_key: null, allowed: true, needs: null, category: null,
});

/**
 * The chat's steps when the answer brings no list of its own. A copy of LUMEN
 * services/chatWorkflows/asFlow.js CHAT_CATALOG, step for step (keys, kinds,
 * fields, required), so a step the builder adds is one LUMEN's toPlaybook can
 * turn back; test/chat-flow-contract.test.mjs pins the two sides.
 *   rules.opening is the opening question (a chat.choose whose buttons are the
 *   services); chat.rule is a built-in answer (price, complaint) a button can
 *   point at, edited with the chat's rules.
 */
export const CHAT_CONNECTOR: CatalogConnector = {
  connector_key: "chat",
  product_key: "spark",
  display_name: "Website chat",
  sort: 5,
  steps: [
    chatStep("chat_message", "start", "A visitor writes in the chat", "Starts when someone opens your website chat and writes."),
    chatStep("say", "action", "ARGUS says", "A message the visitor reads.", [{ key: "text", label: "What ARGUS says", type: "textarea", required: true }]),
    chatStep("ask", "action", "Ask the visitor", "Asks for one thing and keeps the answer.", [
      { key: "prompt", label: "The question", type: "text", required: true },
      { key: "field", label: "What it asks for", type: "select", required: true, options: CHAT_ASK_FIELDS },
      { key: "key", label: "A name for the answer", type: "text", when: { field: "free_text" }, required: true },
    ]),
    chatStep("choose", "split", "Offer buttons", "The visitor picks one button; each button goes its own way.", [{ key: "text", label: "What ARGUS says above the buttons", type: "text", required: true }]),
    chatStep("run_tool", "action", "Run one of your tools", "Calls one of your own tools with what the visitor said and waits for its answer.", [{ key: "tool_id", label: "Tool", type: "tool", required: true }]),
    chatStep("do", "action", "Do something for them", "Saves them as a lead, tells you, emails them, starts a journey or offers a call.", [{ key: "kind", label: "What to do", type: "select", required: true, options: CHAT_DO_KINDS }]),
    chatStep("handoff", "action", "Hand it to you", "Tells the visitor someone will reply and puts it in Needs you.", [{ key: "text", label: "What ARGUS tells the visitor", type: "text", required: true }]),
    chatStep("end", "end", "End", "ARGUS offers the opening buttons again.", [{ key: "text", label: "What ARGUS says last (optional)", type: "text" }]),
    chatStep("rule", "end", "A built-in answer", "The chat's own answer to a price question or a complaint (set under the chat's rules)."),
  ],
};

/** The opening question's step id in every chat (LUMEN asFlow.js OPENING_ID). */
export const CHAT_OPENING_ID = "rules.opening";

/**
 * Steps the palette never offers. A built-in answer (chat.rule) is drawn so a
 * button can point at it, but it is the chat's own price or complaint answer,
 * edited with the chat's rules: LUMEN's toPlaybook turns back only the ones it
 * drew (ids rules.price, rules.hold) and refuses a new one.
 */
const NOT_ADDABLE = new Set(["chat.rule"]);

/** True when the palette may offer this step (every step but a start and a built-in answer). */
export function isAddable(step: Pick<CatalogStep, "step_key" | "kind">): boolean {
  return step.kind !== "start" && !NOT_ADDABLE.has(step.step_key);
}

export interface ChatFlow {
  playbook_id: string;
  name: string;
  live: boolean;
  definition: FlowDefinition;
  catalog: CatalogConnector[];
  /** false = the answer brought no step list and CHAT_CONNECTOR stands in. */
  catalogFromServer: boolean;
}

/** GET / PUT as-flow answer -> what the builder shows. */
export function normalizeChatFlow(body: unknown, playbookId: string): ChatFlow {
  const b = (body && typeof body === "object" && !Array.isArray(body)) ? body as Record<string, unknown> : {};
  const o = (b.data && typeof b.data === "object" && !Array.isArray(b.data)) ? b.data as Record<string, unknown> : b;
  const rawCatalog = o.catalog ?? o.connectors ?? (o.connector ? [o.connector] : null);
  const catalog = rawCatalog ? normalizeCatalog({ data: Array.isArray(rawCatalog) ? rawCatalog : [rawCatalog] }) : [];
  const rawDef = o.definition ?? o.definition_json ?? o.flow;
  const parsed = rawDef ? parseDefinition(rawDef) : emptyDefinition(CHAT_CONNECTOR.steps[0].step_key);
  // A chat has no leave-when tags or stage goal: those belong to flows about
  // people over days, so they are never added to a chat's definition.
  const stated = rawDef && typeof rawDef === "object" ? rawDef as Record<string, unknown> : null;
  return {
    playbook_id: String(o.playbook_id ?? o.id ?? playbookId),
    name: String(o.name || "Website chat"),
    live: o.status === "live" || o.live === true,
    definition: { ...parsed, exit_tags: stated && Array.isArray(stated.exit_tags) ? parsed.exit_tags : [], goal: stated && stated.goal ? parsed.goal : null },
    catalog: catalog.length ? catalog : [CHAT_CONNECTOR],
    catalogFromServer: catalog.length > 0,
  };
}

/** A split whose outcomes are its own (no fixed list in the catalog): a chat's buttons. */
export function hasOwnOutcomes(step: Pick<CatalogStep, "kind" | "outcomes"> | undefined): boolean {
  return !!step && step.kind === "split" && step.outcomes.length === 0;
}

/**
 * Set a split's own outcomes (a chat's buttons) to these labels, in order.
 * A label that stays keeps where it went, and so does a renamed one (`renamed`
 * maps the new label to the old); a new one goes nowhere yet; blanks and
 * repeats are dropped.
 */
export function setNodeOutcomes(def: FlowDefinition, nodeId: string, labels: string[], renamed: Record<string, string> = {}): FlowDefinition {
  const clean: string[] = [];
  for (const l of labels) { const t = l.trim(); if (t && !clean.includes(t)) clean.push(t); }
  return {
    ...def,
    nodes: def.nodes.map((n) => {
      if (n.id !== nodeId) return n;
      const was = n.outcomes || {};
      return { ...n, outcomes: Object.fromEntries(clean.map((l) => [l, was[l] ?? (renamed[l] !== undefined ? was[renamed[l]] ?? null : null)])) };
    }),
  };
}

/**
 * The check the builder makes on its own (a chat workflow has no server
 * validate call; its save refuses with the server's list). The same rules the
 * flow engine's validate states: a start, a first step, every step known,
 * required fields filled, every outcome wired, nothing pointing nowhere.
 */
export function localCheck(def: FlowDefinition, index: Map<string, CatalogStep>): ValidateResult {
  const errors: ValidateResult["errors"] = [];
  const warnings: Array<{ node_id: string | null; message: string }> = [];
  const start = index.get(def.start.step_key);
  if (!start || start.kind !== "start") errors.push({ node_id: "start", message: "Pick how it starts." });
  else {
    const miss = missingRequired(start.form, def.start.config);
    if (miss.length) errors.push({ node_id: "start", message: `Still needed: ${miss.join(", ")}.` });
  }
  const ids = new Set(def.nodes.map((n) => n.id));
  if (!def.entry || !ids.has(def.entry)) errors.push({ node_id: null, message: "Add the first step." });
  for (const n of def.nodes) {
    const step = index.get(n.step_key);
    if (!step) { errors.push({ node_id: n.id, message: "This step is not in the list any more. Delete it and add one from the list." }); continue; }
    const miss = missingRequired(step.form, n.config);
    if (miss.length) errors.push({ node_id: n.id, message: `Still needed: ${miss.join(", ")}.` });
    const exits = nodeExits(n, step);
    if (step.kind === "split") {
      if (!exits.length) errors.push({ node_id: n.id, message: hasOwnOutcomes(step) ? "Add at least one button." : "This split has no answers." });
      for (const x of exits) if (!x.to) errors.push({ node_id: n.id, message: `"${x.label}" goes nowhere yet.` });
    }
    for (const x of exits) if (x.to && !ids.has(x.to)) errors.push({ node_id: n.id, message: "It leads to a step that is not there any more." });
  }
  const reachable = reachableIds(def, index);
  for (const n of def.nodes) if (!reachable.has(n.id)) warnings.push({ node_id: n.id, message: "Nothing leads to this step, so it never runs." });
  return { errors, warnings };
}

/** The body of a refused SPARK call (lib/sparkApi throws "SPARK API <status>: <body>"), parsed, or null. */
export function sparkErrorBody(err: unknown): unknown {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const m = /^SPARK API \d+: ([\s\S]*)$/.exec(msg);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}
