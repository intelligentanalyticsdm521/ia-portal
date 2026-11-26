// flowDefinition.ts - everything the new flow builder decides about a flow,
// kept PURE (no React, no fetch, no import.meta) so test/ imports it directly.
//
// Contract: SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13, phase 1 (SPARK journeys on
// the one process-flow engine). One definition shape everywhere:
//
//   { version: 1,
//     start: { step_key, config },
//     nodes: [ { id, step_key, config, next? , outcomes? } ],
//     entry: "n1",
//     exit_tags: [...], goal: { field, equals } }
//
// The step list is never written here: it comes from GET /me/flows/catalog
// (core.flow_step_type), each entry with its form (form_json), its outcomes
// (splits) and whether this business's plan allows it (allowed / needs).
// This file turns that answer into what the screen shows, turns a node's
// config into form values and back, and makes every change to the graph
// (insert, delete, re-point) as a new definition.

import { parseOutputs, parseSample, conditionSummary, switchSummary, switchExits, exitWords, refWords, isRef, CONDITION_STEP, SWITCH_STEP, type StepOutput } from "./flowConditions";
import { isContainer, CONTAINERS, EACH_STEP, UNTIL_STEP, eachLimitWords, untilLimitWords, innermostContainer, bodyExitOf } from "./flowLoops";

// -- wire shapes -------------------------------------------------------------

export type StepKind = "start" | "action" | "split" | "wait" | "end";
// "webhook" picks an outbound webhook connection (LUMEN webhook subscriptions);
// "webhook_in" picks an inbound one (platform-api /me/flows/connections, the
// Custom connector's "A webhook receives a call", migration 057);
// "stella_report" picks a STELLA saved report (stella.run_report, 058); "tool"
// picks one of the business's own tools a website chat step can call.
// Phase 4 (SCOPE 7.2, 15 Oct 2026), only the pickers a catalog row's
// form_json reaches (platform-api migration 065): "flow" picks another of the
// business's switched-on flows (never this one); "playbook" picks a website
// chat workflow; "channels" ticks email / text / push; "field" picks a field
// the product can read (a typed name when the catalog lists none). A date on
// a record is plain fields (date_field select, direction select, days, time),
// review stars a number field (gte, 1 to 5) and Inside business hours has no
// form, so none of those has a picker of its own.
// The Power Automate model (19 Oct 2026): "condition" is a Condition's rules
// (the Condition editor, lib/flowConditions.ts), "switch" a Switch's cases.
export type FieldType =
  | "text" | "number" | "select" | "campaign" | "list" | "tag" | "weekday" | "weekdays" | "time" | "days" | "textarea" | "webhook" | "webhook_in" | "stella_report" | "tool"
  | "flow" | "playbook" | "channels" | "field" | "condition" | "switch"
  // Phase 2 of the Power Automate model (19 Oct 2026): "Paste a sample" (one JSON object; its fields become outputs).
  | "sample_json"
  // 20 Oct 2026: an on/off switch ("Include leads still in the Lead Inbox", "Hold the rest until the test is decided").
  | "toggle"
  // Phase 3 (20 Oct 2026): Apply to each's list, picked from the trigger or a step above (lib/flowLoops.ts).
  | "list_ref"
  // 28 Oct 2026 (the default cold Lead Journey): holidays a send day still sends on, ticked from HOLIDAYS.
  | "holidays";

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
  /** Shown only while another field holds this value ({ field: "free_text" }); required only while shown. */
  when?: Record<string, string>;
  /** number / days only: the smallest and the largest value the field takes (the catalog's min and max). */
  min?: number;
  max?: number;
  /** A line under the field in plain words (the catalog's help). */
  help?: string;
  /** What an empty choice means (27 Oct 2026: Repeat's "weekly"): a select shows that choice's words for empty. */
  default?: string;
  /** sample_json only: how the sample's fields become outputs (platform-api lib/flows/sampleOutputs.js). */
  sample?: { prefix: string; flatten: boolean; labelPrefix: string };
}

export interface CatalogStep {
  step_key: string;
  connector_key: string;
  kind: StepKind;
  display_name: string;
  description: string;
  form: FormField[];
  outcomes: string[];
  feature_key: string | null;
  /** true = in this business's plan; false = locked; null = could not tell. */
  allowed: boolean | null;
  /** The plan that unlocks it ("SPARK Pro"), when locked. */
  needs: string | null;
  /** What the step does (trigger, condition, message, people, agent, timing, control) when the catalog says; stepCategory reads it. */
  category: string | null;
  /** Who a start brings ("person", "business", "any") when the catalog says; an End reads "the flow is done" for a business. */
  subject?: string | null;
  /**
   * false = the catalog says the row cannot be added now (active false,
   * availability coming_soon or hidden, addable false): the library does not
   * offer it, while a step already on the canvas still reads in words.
   */
  addable?: boolean;
  /** What the step produces (19 Oct 2026): dynamic content, Conditions, "Produces: ..." on its card. */
  outputs?: StepOutput[];
  /** An old tile a newer step replaced ("global.condition"): offered as a preset of that step. */
  replaced_by?: string | null;
  /**
   * An outside app's start or step only (25 Nov 2026, lib/flowConnectedApps.ts): true = it can be
   * put in a workflow; false = listed as "Not set up yet" with unavailable_reason, never pickable.
   * Absent on every step of IDA's own.
   */
  available?: boolean;
  unavailable_reason?: string | null;
}

/** What a business's connection to an outside app is (platform-api lib/flows/catalogConnectedApps.js connectionState). */
export type AppConnectionState = "connected" | "needs_reconnect" | "not_connected" | "not_set_up" | "coming" | "unknown";

/** An outside app as a workflow connector (QuickBooks Online, Gusto, Xero): GET /me/flows/catalog?apps=1 only. */
export interface CatalogApp {
  /** The Integrations hub's key ("quickbooks"). */
  key: string;
  /** The name in a sentence ("QuickBooks": Connect QuickBooks). */
  short_name: string;
  status: "live" | "not_set_up" | "coming";
  /** "Coming Q2 2027", "Not set up yet". */
  status_words: string | null;
  reason: string | null;
  connection: { state: AppConnectionState; account_name: string | null };
}

export interface CatalogConnector {
  connector_key: string;
  product_key: string | null;
  display_name: string;
  sort: number;
  steps: CatalogStep[];
  /** Set when the connector is an outside app, never for IDA's own. */
  app?: CatalogApp;
}

export interface FlowNodeDef {
  id: string;
  step_key: string;
  config: Record<string, unknown>;
  next?: string | null;
  outcomes?: Record<string, string | null>;
}

export interface FlowDefinition {
  version: 1;
  start: { step_key: string; config: Record<string, unknown> };
  nodes: FlowNodeDef[];
  entry: string | null;
  exit_tags: string[];
  goal: { field: string; equals: string } | null;
  /**
   * 28 Oct 2026 (the default cold Lead Journey): the template it was made from
   * and the events that end a run (booked, replied, unsubscribed, bounced,
   * became_customer). Kept as they came, so a save from the builder never drops them.
   */
  template?: { key: string; version?: number; options?: Record<string, unknown> } | null;
  exit_when?: string[];
}

/** A one-button fix Check offers with a warning (21 Oct 2026: read The last email sent instead of a send not on every path). */
export interface CheckFix { kind: "use_last_send"; node: string }

export interface ValidateResult {
  errors: Array<{ node_id: string | null; message: string }>;
  warnings: Array<{ node_id: string | null; message: string; fix?: CheckFix } | string>;
}

// -- the words ---------------------------------------------------------------

/** Plain words for the machine values a form or an outcome can carry. */
const VALUE_WORDS: Record<string, string> = {
  new_leads_days: "New leads from the last few days",
  on_list: "People on a list",
  has_tag: "People with a tag",
  // 27 Oct 2026: the lifecycle rules and Just your business (platform-api catalogSeed WHO_ENTERS).
  stage_is: "People in a lifecycle status",
  stage_for_days: "People in a lifecycle status for at least a number of days",
  just_business: "Just your business, once each time",
  lead_promoted: "A lead becomes a contact",
  list_added: "Someone is added to a list",
  tag_added: "A tag is added to someone",
  form_submitted: "A website inquiry comes in",
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
  from_score: "From their score (hot leads first)",
  opened: "Opened",
  clicked: "Clicked",
  not_opened: "Did not open",
  yes: "Yes",
  no: "No",
  next: "Next",
};

/** A select's choice in the catalog's own words ("active_customer" -> "Customer"), else valueWords. PURE. */
export function optionLabel(step: Pick<CatalogStep, "form"> | undefined, key: string, value: unknown): string {
  const v = String(value ?? "");
  const f = (step?.form || []).find((x) => x.key === key && (x.options || []).some((o) => o.value === v));
  return f?.options?.find((o) => o.value === v)?.label || valueWords(v);
}

/** "not_opened" -> "Did not open"; an unknown value -> its words with spaces. */
export function valueWords(v: string): string {
  if (VALUE_WORDS[v]) return VALUE_WORDS[v];
  const s = String(v || "").replace(/[_-]+/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Every week on these days" (27 Oct 2026): the boxes Mon..Sun, as getDay values (Sunday is 0, shown last). */
export const WEEKDAY_BOXES: Array<{ value: number; short: string }> = [
  { value: 1, short: "Mon" }, { value: 2, short: "Tue" }, { value: 3, short: "Wed" }, { value: 4, short: "Thu" },
  { value: 5, short: "Fri" }, { value: 6, short: "Sat" }, { value: 0, short: "Sun" },
];

/** A weekdays value ([2, 3, 4] or "2,3,4") -> the days 0-6 ticked, Monday first, each once. PURE. */
export function weekdayList(v: unknown): number[] {
  const list = Array.isArray(v) ? v : String(v ?? "").split(",");
  const on = new Set<number>();
  for (const x of list) {
    const s = String(x ?? "").trim();
    const n = Number(s);
    if (s !== "" && Number.isInteger(n) && n >= 0 && n <= 6) on.add(n);
  }
  return WEEKDAY_BOXES.map((b) => b.value).filter((d) => on.has(d));
}

/**
 * The holidays a send day skips (28 Oct 2026, the default cold Lead Journey;
 * platform-api lib/flows/coldLeadJourney.js), in the year's order. The
 * "holidays" field ticks the ones the business still sends on (send_on_holidays).
 */
export const HOLIDAYS: ReadonlyArray<{ key: string; label: string }> = Object.freeze([
  { key: "new_years_day", label: "New Year's Day" },
  { key: "mlk_day", label: "Martin Luther King Jr. Day" },
  { key: "presidents_day", label: "Presidents' Day" },
  { key: "memorial_day", label: "Memorial Day" },
  { key: "juneteenth", label: "Juneteenth" },
  { key: "independence_day", label: "Independence Day" },
  { key: "labor_day", label: "Labor Day" },
  { key: "columbus_day", label: "Columbus Day" },
  { key: "veterans_day", label: "Veterans Day" },
  { key: "thanksgiving", label: "Thanksgiving" },
  { key: "christmas", label: "Christmas Day" },
]);

/** A holidays value (["juneteenth"] or "juneteenth,labor_day") -> the known keys, each once, in the year's order. PURE. */
export function holidayList(v: unknown): string[] {
  const list = Array.isArray(v) ? v : String(v ?? "").split(",");
  const on = new Set(list.map((x) => String(x ?? "").trim()).filter(Boolean));
  return HOLIDAYS.map((h) => h.key).filter((k) => on.has(k));
}

export function holidayLabel(key: string): string {
  return HOLIDAYS.find((h) => h.key === key)?.label || key;
}

/** "Monthly on the [first ... last]" (27 Oct 2026, platform-api catalogSeed NTH_CHOICES). */
const NTH_WORDS: Record<string, string> = { "1": "first", "2": "second", "3": "third", "4": "fourth", last: "last" };

/**
 * The On a schedule start's Repeat in words (27 Oct 2026): "Every Tuesday at
 * 9:00 AM", "Every Tuesday, Wednesday and Thursday at 9:00 AM", "Every day at
 * 9:00 AM", "Monthly on the last Thursday at 10:00 AM",
 * "Monthly on day 15 at 10:00 AM". No Repeat stored is weekly (every start
 * before Repeat existed). PURE.
 */
export function scheduleWords(c: Record<string, unknown>): string {
  const at = timeWords(c.time || "09:00");
  const repeat = String(c.repeat ?? "").trim() || "weekly";
  const day = WEEKDAYS[Number(c.weekday)];
  if (repeat === "daily") return `Every day at ${at}`;
  // 27 Oct 2026: "Every Tuesday, Wednesday and Thursday at 9:00 AM".
  if (repeat === "weekly_days") {
    const days = weekdayList(c.weekdays).map((d) => WEEKDAYS[d]);
    return days.length ? `Every ${listWords(days)} at ${at}` : `Every week on (pick the days) at ${at}`;
  }
  if (repeat === "monthly_weekday") {
    const nth = NTH_WORDS[String(c.nth ?? "")];
    return `Monthly on the ${nth || "(pick which)"} ${c.weekday === undefined || c.weekday === "" || !day ? "day" : day} at ${at}`;
  }
  if (repeat === "monthly_day") {
    const d = Number(c.day_of_month);
    return `Monthly on day ${Number.isInteger(d) && d >= 1 && d <= 28 ? d : "(pick 1 to 28)"} at ${at}`;
  }
  return `Every ${c.weekday === undefined || c.weekday === "" || !day ? "a day" : day} at ${at}`;
}

/** "09:30" -> "9:30 AM". Anything else comes back as given. */
export function timeWords(t: unknown): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? ""));
  if (!m) return String(t ?? "");
  const h = Number(m[1]);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${ampm}`;
}

// -- the catalog answer --------------------------------------------------------

function parseJsonish<T>(v: unknown, fallback: T): T {
  if (v == null || v === "") return fallback;
  if (typeof v === "string") {
    try { return JSON.parse(v) as T; } catch { return fallback; }
  }
  return v as T;
}

const FIELD_TYPES: FieldType[] = [
  "text", "number", "select", "campaign", "list", "tag", "weekday", "weekdays", "time", "days", "textarea", "webhook", "webhook_in", "stella_report", "tool",
  "flow", "playbook", "channels", "field", "condition", "switch", "sample_json", "toggle", "list_ref", "holidays",
];

/** Other names a catalog row may give the phase-4 pickers; read as the picker they mean. */
const FIELD_TYPE_ALIASES: Record<string, FieldType> = {
  workflow: "flow", flow_id: "flow", flow_picker: "flow",
  chat_playbook: "playbook", playbook_id: "playbook",
  channel: "channels", notify_channels: "channels",
  contact_field: "field", record_field: "field", field_picker: "field",
};

/** A form_json type, read tolerantly ("Chat playbook", "chat-playbook", an alias); unknown = text. */
export function fieldTypeOf(t: unknown): FieldType {
  const s = String(t ?? "").trim();
  if ((FIELD_TYPES as string[]).includes(s)) return s as FieldType;
  const n = s.toLowerCase().replace(/[\s-]+/g, "_");
  if ((FIELD_TYPES as string[]).includes(n)) return n as FieldType;
  return FIELD_TYPE_ALIASES[n] || "text";
}

/** form_json (a string or a parsed list) -> the fields, options in plain words. */
export function parseForm(formJson: unknown): FormField[] {
  const raw = parseJsonish<unknown>(formJson, []);
  const list = Array.isArray(raw) ? raw : (raw && typeof raw === "object" && Array.isArray((raw as { fields?: unknown }).fields) ? (raw as { fields: unknown[] }).fields : []);
  const out: FormField[] = [];
  for (const f of list) {
    if (!f || typeof f !== "object") continue;
    const o = f as Record<string, unknown>;
    const key = String(o.key || "").trim();
    if (!key) continue;
    const type = fieldTypeOf(o.type);
    const options = Array.isArray(o.options)
      ? (o.options as unknown[]).map((x) => {
          if (x && typeof x === "object") {
            const ox = x as Record<string, unknown>;
            const value = String(ox.value ?? ox.key ?? "");
            return { value, label: String(ox.label ?? valueWords(value)) };
          }
          return { value: String(x), label: valueWords(String(x)) };
        })
      : undefined;
    const when = o.when && typeof o.when === "object" && !Array.isArray(o.when)
      ? Object.fromEntries(Object.entries(o.when as Record<string, unknown>).map(([k, v]) => [k, String(v)]))
      : null;
    // required_when_shown (LUMEN's chat steps): required, and missingRequired only counts shown fields.
    const required = !!o.required || (!!when && !!o.required_when_shown);
    const extra: Partial<FormField> = {};
    // A number's limits (065: review stars max 5, a record date's days max 365).
    if (type === "number" || type === "days") {
      const min = limitOf(o.min), max = limitOf(o.max);
      if (min !== null) extra.min = min;
      if (max !== null) extra.max = max;
    }
    if (typeof o.help === "string" && o.help.trim()) extra.help = o.help.trim();
    if (o.default !== undefined && o.default !== null && String(o.default).trim() !== "") extra.default = String(o.default);
    if (type === "sample_json") {
      extra.sample = { prefix: typeof o.prefix === "string" ? o.prefix : "", flatten: o.flatten === true, labelPrefix: typeof o.label_prefix === "string" ? o.label_prefix : "" };
    }
    out.push({ key, label: String(o.label || valueWords(key)), type, ...(options ? { options } : {}), ...(required ? { required: true } : {}), ...(when ? { when } : {}), ...extra });
  }
  return out;
}

/** A min / max from form_json: a finite number (or a numeric string), else null. */
function limitOf(v: unknown): number | null {
  if (v === null || v === undefined || v === "" || typeof v === "boolean") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * A review is 1 to 5 stars whatever the row says: the stars field of a
 * review-stars condition (065's oliver.review_stars sends max 5 and no min)
 * takes at least 1 and at most 5, so 0 stars is refused on the screen and
 * never reaches Check or OLIVER (which answers bad_stars, and the run fails).
 */
function withStepLimits(stepKey: string, form: FormField[]): FormField[] {
  const k = stepKey.split(".").pop() || stepKey;
  if (!/review_stars|split_stars/.test(k)) return form;
  return form.map((f) => (f.type === "number" && /^(gte|stars|min_stars)$/.test(f.key)
    ? { ...f, min: f.min ?? 1, max: f.max ?? 5 }
    : f));
}

/** What the catalog says about a row being offered now: active, availability, addable, coming_soon. */
function addableOf(s: Record<string, unknown>): boolean {
  const off = (v: unknown) => v === false || v === 0 || v === "0" || String(v).toLowerCase() === "false";
  if (s.active !== undefined && s.active !== null && off(s.active)) return false;
  if (s.addable !== undefined && s.addable !== null && off(s.addable)) return false;
  if (s.coming_soon === true || s.coming_soon === 1) return false;
  const availability = String(s.availability ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  return availability !== "coming_soon" && availability !== "hidden";
}

/**
 * May the library offer this row now? false when the catalog says it cannot be
 * added (inactive, coming soon), and for the End: every workflow has its one
 * End on the canvas already (21 Oct 2026).
 */
export function catalogOffers(step: Pick<CatalogStep, "addable"> & { step_key?: string }): boolean {
  return step.addable !== false && step.step_key !== END_STEP_KEY;
}

function normalizeStep(s: Record<string, unknown>, connectorKey: string): CatalogStep | null {
  const step_key = String(s.step_key || s.key || "").trim();
  if (!step_key) return null;
  const kind = String(s.kind || "action") as StepKind;
  const outcomes = parseJsonish<unknown>(s.outcomes ?? s.outcomes_json, []);
  const allowedRaw = s.allowed;
  return {
    step_key,
    connector_key: String(s.connector_key || connectorKey || step_key.split(".")[0]),
    kind: (["start", "action", "split", "wait", "end"] as string[]).includes(kind) ? kind : "action",
    display_name: String(s.display_name || s.label || valueWords(step_key.split(".").pop() || step_key)),
    description: String(s.description || ""),
    form: withStepLimits(step_key, parseForm(s.form ?? s.form_json)),
    outcomes: Array.isArray(outcomes) ? (outcomes as unknown[]).map(String) : [],
    feature_key: s.feature_key ? String(s.feature_key) : null,
    allowed: allowedRaw === true ? true : allowedRaw === false ? false : s.feature_key ? null : true,
    needs: s.needs ? String(s.needs) : null,
    category: s.category ? String(s.category) : null,
    subject: s.subject ? String(s.subject) : null,
    addable: addableOf(s),
    outputs: parseOutputs(s.outputs ?? s.outputs_json),
    replaced_by: s.replaced_by ? String(s.replaced_by) : null,
    ...(s.available === true || s.available === false ? { available: s.available, unavailable_reason: s.unavailable_reason ? String(s.unavailable_reason) : null } : {}),
  };
}

const APP_STATUSES = ["live", "not_set_up", "coming"];
const APP_STATES = ["connected", "needs_reconnect", "not_connected", "not_set_up", "coming", "unknown"];

/** A connector's `app` block, read strictly: anything not shaped like one is not an app. */
function normalizeApp(raw: unknown): CatalogApp | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const a = raw as Record<string, unknown>;
  const key = String(a.key || "").trim();
  if (!key) return undefined;
  const status = APP_STATUSES.includes(String(a.status)) ? String(a.status) as CatalogApp["status"] : "not_set_up";
  const c = (a.connection && typeof a.connection === "object" ? a.connection : {}) as Record<string, unknown>;
  const state = APP_STATES.includes(String(c.state)) ? String(c.state) as AppConnectionState : "unknown";
  return {
    key,
    short_name: String(a.short_name || key),
    status,
    status_words: a.status_words ? String(a.status_words) : null,
    reason: a.reason ? String(a.reason) : null,
    connection: { state, account_name: c.account_name ? String(c.account_name) : null },
  };
}

/**
 * GET /me/flows/catalog -> connectors with their steps, sorted. Accepts the
 * groups as `data`, `connectors` or a bare list, each group's steps as
 * `steps` or `step_types`; a flat list of steps is grouped by connector_key.
 */
export function normalizeCatalog(body: unknown): CatalogConnector[] {
  const b = (body && typeof body === "object" && !Array.isArray(body)) ? body as Record<string, unknown> : {};
  const top = Array.isArray(body) ? body : Array.isArray(b.data) ? b.data : Array.isArray(b.connectors) ? b.connectors : (b.data && typeof b.data === "object" && Array.isArray((b.data as Record<string, unknown>).connectors)) ? (b.data as Record<string, unknown>).connectors as unknown[] : [];
  const groups = new Map<string, CatalogConnector>();
  const ensure = (key: string, g: Record<string, unknown> = {}): CatalogConnector => {
    let c = groups.get(key);
    if (!c) {
      c = {
        connector_key: key,
        product_key: g.product_key ? String(g.product_key) : null,
        display_name: String(g.display_name || valueWords(key)),
        sort: Number(g.sort ?? 999),
        steps: [],
      };
      const app = normalizeApp(g.app);
      if (app) c.app = app;
      groups.set(key, c);
    }
    return c;
  };
  for (const item of top as unknown[]) {
    if (!item || typeof item !== "object") continue;
    const g = item as Record<string, unknown>;
    const steps = Array.isArray(g.steps) ? g.steps : Array.isArray(g.step_types) ? g.step_types : null;
    if (steps) {
      const key = String(g.connector_key || g.key || "custom");
      const c = ensure(key, g);
      for (const s of steps as unknown[]) {
        const n = s && typeof s === "object" ? normalizeStep(s as Record<string, unknown>, key) : null;
        if (n) c.steps.push(n);
      }
    } else if (g.step_key) {
      const n = normalizeStep(g, String(g.connector_key || ""));
      if (n) ensure(n.connector_key).steps.push(n);
    }
  }
  return [...groups.values()].sort((a, b) => a.sort - b.sort || a.display_name.localeCompare(b.display_name));
}

export function catalogIndex(catalog: CatalogConnector[]): Map<string, CatalogStep> {
  const m = new Map<string, CatalogStep>();
  for (const c of catalog) for (const s of c.steps) m.set(s.step_key, s);
  return m;
}

export function connectorOf(catalog: CatalogConnector[], connectorKey: string): CatalogConnector | undefined {
  return catalog.find((c) => c.connector_key === connectorKey);
}

/**
 * Can this step be picked? Locked (allowed false) says what the plan needs;
 * undecided (null) can be picked and the engine holds it until the answer is
 * known, which the screen says.
 */
export function stepLock(step: Pick<CatalogStep, "allowed" | "needs">): { locked: boolean; words: string | null } {
  if (step.allowed === false) return { locked: true, words: `Needs ${step.needs || "a higher plan"}` };
  if (step.allowed === null) return { locked: false, words: "We could not check your plan; it runs once we can." };
  return { locked: false, words: null };
}

/**
 * A whole palette group the plan does not include (every step locked, an
 * ARION group for a business without ARION Pro): the one line its header says,
 * naming the plan when the steps agree on it. null = something in it can be added.
 */
export function groupLock(steps: Array<Pick<CatalogStep, "allowed" | "needs">>): string | null {
  if (!steps.length || steps.some((s) => s.allowed !== false)) return null;
  const needs = [...new Set(steps.map((s) => s.needs || ""))];
  return needs.length === 1 && needs[0] ? `Needs ${needs[0]}` : "Not in your plan";
}

// -- the steps library (phase 4, Brandon 15 Oct 2026) ---------------------------
//
// The builder's left pane groups steps by WHAT THEY DO, the way Power Automate
// does, never by product: Triggers, Conditions, Messages, People and records,
// Agents, Timing and control. The product is only a tile's color and badge (an
// ARION trigger sits under Triggers in ARION's color). The catalog's `category`
// column decides when the server sends it; until it does, the kind and the key
// say what the step does.

export type FlowStepCategory = "trigger" | "condition" | "message" | "people" | "agent" | "timing" | "control";

const CATEGORIES: FlowStepCategory[] = ["trigger", "condition", "message", "people", "agent", "timing", "control"];

/** The left pane's groups, in order. */
export const LIBRARY_GROUPS: Array<{ key: string; label: string; categories: FlowStepCategory[]; blurb: string }> = [
  { key: "triggers", label: "Triggers", categories: ["trigger"], blurb: "What starts it. Pick one; it goes on the Trigger card." },
  { key: "conditions", label: "Conditions", categories: ["condition"], blurb: "Ask a question and go one way or the other." },
  { key: "messages", label: "Messages", categories: ["message"], blurb: "What gets sent." },
  { key: "people", label: "People and records", categories: ["people"], blurb: "Change the person or a record." },
  { key: "agents", label: "Agents", categories: ["agent"], blurb: "Have an agent draft or do something." },
  { key: "timing", label: "Timing and control", categories: ["timing", "control"], blurb: "Wait, end, or hand off." },
];

/**
 * What a step does: the catalog's category column when it says (the column
 * always wins), else the kind and the key. The key rules are only the
 * fallback for a catalog that does not send the column yet; phase 4's rows
 * land in the same groups either way (test/flow-builder-phase4-forms.test.mjs).
 */
export function stepCategory(step: Pick<CatalogStep, "step_key" | "kind" | "category">): FlowStepCategory {
  const col = String(step.category ?? "").trim().toLowerCase();
  if (col && (CATEGORIES as string[]).includes(col)) return col as FlowStepCategory;
  if (step.kind === "start") return "trigger";
  if (step.kind === "split") return "condition";
  if (step.kind === "wait" || step.kind === "end") return "timing";
  const k = step.step_key.split(".").pop() || step.step_key;
  if (/^wait|^end$/.test(k)) return "timing";
  if (/^ask_|^run_marketer|^publish|research|playbook|^draft/.test(k)) return "agent";
  if (/webhook|run_tool|call_tool|run_report|start_workflow|start_flow|start_another|enter_flow|enroll_flow|run_flow|approval/.test(k)) return "control";
  if (/send_inquiry_to_spark/.test(k)) return "people";
  if (/^send_|^notify|message|^say$|^ask$|^choose$|^handoff$|^chat/.test(k)) return "message";
  return "people";
}

/** The group a step is listed under. */
export function libraryGroupOf(step: Pick<CatalogStep, "step_key" | "kind" | "category">): string {
  const c = stepCategory(step);
  return (LIBRARY_GROUPS.find((g) => g.categories.includes(c)) || LIBRARY_GROUPS[LIBRARY_GROUPS.length - 1]).key;
}

function lowerFirst(s: string): string {
  // "A booking is confirmed" -> "a booking is confirmed"; "SPARK ..." keeps its name.
  return /^[A-Z][A-Z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
}

/** The Trigger card's line: "When this runs: every Tuesday at 9:00 AM" / "When a booking is confirmed". */
export function triggerWords(step: CatalogStep | undefined, config: Record<string, unknown>): string {
  if (!step) return "Pick a trigger under Triggers on the left";
  const k = step.step_key;
  const c = config || {};
  if (k.endsWith("start_schedule")) return `When this runs: ${lowerFirst(stepSummary(step, c))}${perRunWords(c)}`;
  if (k.endsWith("start_daily")) return `When this runs: every day${c.time ? ` at ${timeWords(c.time)}` : ""}${perRunWords(c)}`;
  if (k.endsWith("start_weekly")) return `When this runs: every week${c.weekday !== undefined && c.weekday !== "" ? ` on ${WEEKDAYS[Number(c.weekday)] ?? "a day"}` : ""}`;
  if (k.endsWith("start_event")) return c.event ? `When ${lowerFirst(valueWords(String(c.event)))}` : "Pick what starts it";
  if (k.endsWith("start_manual")) return "When you add people";
  // A date on a record (phase 4): "When this runs: 3 days before a job's start".
  const rd = recordDateParts(step.form, c);
  if (rd) return `When this runs: ${recordDatePhrase(rd, "a")}${rd.thing && c.time ? ` at ${timeWords(c.time)}` : ""}`;
  if (/record_date|date_on_record/.test(k)) return "When this runs: pick a date on a record";
  return `When ${lowerFirst(step.display_name)}`;
}

// -- phase 4 pickers: the words and the values ------------------------------------

const RECORD_DATE_KEYS = /^(date_field|record_date|which_date|date_key|record_field_date)$/;

/** The field that says which date on a record (065: the date_field select). */
export function recordDateField(form: FormField[]): FormField | null {
  return form.find((f) => RECORD_DATE_KEYS.test(f.key)) || null;
}

export interface RecordDateParts { date: string; thing: string; days: number; direction: "before" | "after" }

/**
 * Which date, how many days and before or after, from what is filled in
 * (065: date_field, days, direction); a negative number of days with no
 * before / after means before. null = the step has no date on a record.
 */
export function recordDateParts(form: FormField[], config: Record<string, unknown>): RecordDateParts | null {
  const f = recordDateField(form || []);
  if (!f) return null;
  const c = config || {};
  const date = String(c[f.key] ?? "").trim();
  const daysKey = c.days !== undefined ? "days" : c.offset_days !== undefined ? "offset_days" : "days";
  const dirKey = c.direction !== undefined ? "direction" : c.before_after !== undefined ? "before_after" : "direction";
  const raw = Number(c[daysKey]);
  const n = Number.isFinite(raw) ? raw : 0;
  const dirRaw = String(c[dirKey] ?? "").trim().toLowerCase();
  const direction: "before" | "after" = dirRaw === "after" && n >= 0 ? "after" : "before";
  const opt = (f.options || []).find((o) => o.value === date);
  const known: Record<string, string> = { job_start: "job's start", booking_start: "booking's start", invoice_due: "invoice's due date" };
  const thing = !date ? "" : known[date] || (opt ? opt.label.replace(/^(a|an|the)\s+/i, "") : valueWords(date)).replace(/^[A-Z](?![A-Z])/, (ch) => ch.toLowerCase());
  return { date, thing, days: Math.abs(n), direction };
}

/** "3 days before a job's start", "on the day of an invoice's due date"; article "the" for a step inside the run. */
export function recordDatePhrase(p: RecordDateParts, article: "a" | "the"): string {
  if (!p.thing) return "pick which date";
  const art = article === "the" ? "the" : /^[aeiou]/i.test(p.thing) ? "an" : "a";
  if (!p.days) return `on the day of ${art} ${p.thing}`;
  return `${p.days} day${p.days === 1 ? "" : "s"} ${p.direction} ${art} ${p.thing}`;
}

/**
 * The fields "Field equals" offers when the catalog row lists none: the ones
 * the product's read-field action reads (LUMEN src/routes/internal/flowActions.js
 * READ_FIELDS for SPARK, 15 Oct 2026). A product with no list here gets a typed
 * field name. When platform-api sends the fields as the row's options, those win
 * and this list is not read.
 */
export const READ_FIELD_CHOICES: Record<string, Array<{ value: string; label: string }>> = {
  spark: [
    { value: "lifecycle_stage", label: "Lifecycle status" },
    { value: "source", label: "Where they came from" },
    { value: "first_name", label: "First name" },
    { value: "last_name", label: "Last name" },
    { value: "company", label: "Company" },
    { value: "title", label: "Job title" },
    { value: "contact_intelligence_tier", label: "Lead tier" },
    { value: "email_unsubscribed", label: "Unsubscribed from email" },
    { value: "is_oliver_customer", label: "Is an OLIVER customer" },
  ],
};

/** What a "field" picker offers: the row's own options, else the product's read-field list, else nothing (a typed name). */
export function fieldChoices(field: Pick<FormField, "options">, connectorKey: string | null | undefined): Array<{ value: string; label: string }> {
  if (field.options && field.options.length) return field.options;
  return READ_FIELD_CHOICES[String(connectorKey || "")] || [];
}

/** The ways "notify me" can reach the owner when the catalog row lists none. */
export const CHANNEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "email", label: "Email" },
  { value: "text", label: "Text" },
  { value: "push", label: "Push notification" },
];

/** A channels value (a list, or "email,push") -> the list. */
export function channelList(v: unknown): string[] {
  const list = Array.isArray(v) ? v.map(String) : String(v ?? "").split(",");
  return [...new Set(list.map((s) => s.trim()).filter(Boolean))];
}

/** ["email", "text"] -> "email and text"; three -> "email, text and push". */
function listWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** What the "start another workflow" picker lists: the business's switched-on flows, never this one. */
export function flowChoices(flows: Array<{ flow_id: string; name: string; status: string }>, selfId: string | null | undefined): Array<{ value: string; label: string }> {
  return (flows || [])
    .filter((f) => f && f.flow_id && f.status === "active" && String(f.flow_id).toLowerCase() !== String(selfId ?? "").toLowerCase())
    .map((f) => ({ value: String(f.flow_id), label: f.name || "A workflow with no name" }));
}

/** What the "run a chat playbook" picker lists: every website chat workflow, an off one said so. */
export function playbookChoices(rows: Array<{ playbook_id: string; name: string; status?: string | null; site_label?: string | null }>): Array<{ value: string; label: string }> {
  return (rows || [])
    .filter((r) => r && r.playbook_id)
    .map((r) => ({
      value: String(r.playbook_id),
      label: `${r.name || "A chat workflow"}${r.site_label ? ` (${r.site_label})` : ""}${r.status === "off" ? " (switched off)" : ""}`,
    }));
}

/** A field's option label for a value, else the value in words. */
function optionWords(form: FormField[], key: string, v: unknown): string {
  const s = String(v ?? "");
  const f = form.find((x) => x.key === key);
  const opt = f?.options?.find((o) => o.value === s);
  return opt ? opt.label : valueWords(s);
}

function firstText(c: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = c[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return "";
}

function capitalize(s: string): string { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

/** Where a tile lands when nothing was picked: the end of the main line (before its End, if it has one). */
export function lineEnd(def: FlowDefinition, index: Map<string, CatalogStep>): InsertAt {
  let at: InsertAt = { fromId: null, exit: "next" };
  const seen = new Set<string>();
  let id: string | null = def.entry;
  while (id && !seen.has(id)) {
    seen.add(id);
    const node = def.nodes.find((n) => n.id === id);
    if (!node) break;
    const exits = nodeExits(node, index.get(node.step_key));
    if (!exits.length) return at;
    const open = exits.find((x) => !x.to) || exits[0];
    at = { fromId: node.id, exit: open.label };
    id = open.to;
  }
  return at;
}

/** Where a tile lands after the selected card: its first open exit, or the line into an End. */
export function insertAfter(def: FlowDefinition, id: string, index: Map<string, CatalogStep>): InsertAt {
  const node = def.nodes.find((n) => n.id === id);
  if (!node) return lineEnd(def, index);
  const exits = nodeExits(node, index.get(node.step_key));
  if (exits.length) return { fromId: id, exit: (exits.find((x) => !x.to) || exits[0]).label };
  if (def.entry === id) return { fromId: null, exit: "next" };
  for (const n of def.nodes) {
    if (n.next === id) return { fromId: n.id, exit: "next" };
    for (const [o, to] of Object.entries(n.outcomes || {})) if (to === id) return { fromId: n.id, exit: o };
  }
  return lineEnd(def, index);
}

/** "after Score is at least (Yes)", "as the first step": where the next tile goes, in words. */
export function insertWords(at: InsertAt, def: FlowDefinition, index: Map<string, CatalogStep>): string {
  if (at.fromId == null) return def.entry ? "before the first step" : "as the first step";
  const i = def.nodes.findIndex((n) => n.id === at.fromId);
  const name = i >= 0 ? index.get(def.nodes[i].step_key)?.display_name || `step ${i + 1}` : "that step";
  return at.exit === "next" ? `after ${name}` : `after ${name}, for "${exitWords(def.nodes[i], at.exit) || valueWords(at.exit)}"`;
}

/**
 * A click on the canvas's own gray background (not a card, a "+" or a line):
 * true only when the click landed on the element that listens for it, so a
 * card's, a plus's or a line's own click never closes the right pane.
 */
export function isBackgroundClick(e: { target: unknown; currentTarget: unknown }): boolean {
  return !!e && e.target != null && e.target === e.currentTarget;
}

// -- forms ---------------------------------------------------------------------

/** The value a fresh step starts with, per field type. */
function fieldDefault(f: FormField): unknown {
  // A Condition starts with no rules; a Switch with no cases (their editors add them).
  if (f.type === "condition" || f.type === "switch") return [];
  if (f.type === "weekday") return 1;
  if (f.type === "weekdays" || f.type === "holidays") return [];
  if (f.type === "time") return "09:00";
  if (f.type === "days") return f.key === "minutes" || f.key === "hours" ? 0 : 7;
  if (f.type === "number") return f.key === "minutes" || f.key === "hours" ? 0 : "";
  if (f.type === "select") return f.options && f.options.length ? f.options[0].value : "";
  if (f.type === "channels") {
    const opts = f.options && f.options.length ? f.options : CHANNEL_OPTIONS;
    return [opts.some((o) => o.value === "email") ? "email" : opts[0].value];
  }
  return "";
}

export function defaultConfig(form: FormField[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of form) out[f.key] = fieldDefault(f);
  return out;
}

/** A stored config value -> what the input holds (always a string). */
export function toFormValue(f: FormField, v: unknown): string {
  if (f.type === "toggle") return v === true || v === "true" ? "true" : "";
  if (v === undefined || v === null) return "";
  if (f.type === "channels") return channelList(v).join(",");
  if (Array.isArray(v)) return v.map(String).join(",");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/** What the input holds -> the stored config value (numbers for number-like fields; "" stays ""). */
export function fromFormValue(f: FormField, s: string): unknown {
  if (f.type === "toggle") return s === "true";
  // Phase 3: Apply to each's list is a reference to a step's output ({ node, output }).
  if (f.type === "list_ref") {
    try { const v = JSON.parse(s); return v && typeof v === "object" && !Array.isArray(v) ? v : ""; } catch { return ""; }
  }
  if (f.type === "channels") return channelList(s);
  if (f.type === "weekdays") return weekdayList(s);
  if (f.type === "holidays") return holidayList(s);
  if (f.type === "weekday" || f.type === "number" || f.type === "days") {
    if (s.trim() === "") return "";
    const n = Number(s);
    return Number.isFinite(n) ? n : s;
  }
  if (f.type === "campaign" || f.type === "list" || f.type === "webhook" || f.type === "tool") {
    if (s.trim() === "") return "";
    const n = Number(s);
    return Number.isFinite(n) && /^\d+$/.test(s.trim()) ? n : s;
  }
  return s;
}

/**
 * Which fields the form shows for the values picked so far. A start's rule or
 * event picks which one of days / list / tag it needs; every other field always
 * shows.
 */
export function visibleFields(form: FormField[], config: Record<string, unknown>): FormField[] {
  // A field that says when it shows (the catalog's `when`) follows that; the
  // rule/event list below is for catalog rows that do not say.
  // 28 Oct 2026: a chooser left empty counts as its own default (a call task's
  // Due reads "A day of the week" when nothing is stored, so its day shows).
  const valueOf = (k: string): string => {
    const v = String(config[k] ?? "");
    if (v !== "") return v;
    return form.find((x) => x.key === k && x.default !== undefined)?.default ?? "";
  };
  const all = form;
  form = form.filter((f) => !f.when || Object.entries(f.when).every(([k, v]) => {
    const raw = String(config[k] ?? "");
    // A row written for the empty value ({ repeat: "" }) still shows for empty.
    if (raw === "" && v === "") return !all.some((x) => x !== f && x.key === f.key && x.when && x.when[k] === valueOf(k));
    return valueOf(k) === v;
  }));
  const rule = String(config.rule ?? config.event ?? "");
  const hasChooser = form.some((f) => f.key === "rule" || f.key === "event");
  if (!hasChooser) return form;
  const needs: Record<string, string[]> = {
    days: ["new_leads_days"],
    list_id: ["on_list", "list_added"],
    tag: ["has_tag", "tag_added"],
  };
  return form.filter((f) => !!f.when || !needs[f.key] || needs[f.key].includes(rule));
}

/** Required fields (of those shown) that are empty: the form says so before the server does. */
export function missingRequired(form: FormField[], config: Record<string, unknown>): string[] {
  return visibleFields(form, config)
    .filter((f) => f.required && (config[f.key] === undefined || config[f.key] === null || String(config[f.key]).trim() === ""))
    .map((f) => f.label);
}

/** The smallest value a number field takes: the catalog's min, else 0 for days (never less than zero). */
export function fieldMin(f: Pick<FormField, "type" | "min">): number | undefined {
  if (typeof f.min === "number") return f.min;
  return f.type === "days" ? 0 : undefined;
}

/**
 * Filled-in numbers (of the fields shown) under the field's min or over its
 * max, each as a plain sentence: "Stars at least (1 to 5): pick a number from
 * 1 to 5." The form says so, and Check and Switch on stop here before the
 * server is asked (0 stars never reaches Check).
 */
export function fieldProblems(form: FormField[], config: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const f of visibleFields(form, config)) {
    // Phase 2 (19 Oct 2026): a pasted sample must be one JSON object, or its fields cannot be read.
    if (f.type === "sample_json") {
      const v = config[f.key];
      if (v !== undefined && v !== null && String(v).trim() !== "" && !parseSample(v)) out.push(`${f.label}: paste what one call sends, the text that starts with { and ends with }.`);
      continue;
    }
    if (f.type !== "number" && f.type !== "days") continue;
    const v = config[f.key];
    if (v === undefined || v === null || String(v).trim() === "") continue;
    const n = Number(v);
    if (!Number.isFinite(n)) { out.push(`${f.label}: type a number.`); continue; }
    const min = fieldMin(f);
    const max = typeof f.max === "number" ? f.max : undefined;
    if ((min !== undefined && n < min) || (max !== undefined && n > max)) {
      out.push(min !== undefined && max !== undefined
        ? `${f.label}: pick a number from ${min} to ${max}.`
        : min !== undefined ? `${f.label}: pick ${min} or more.` : `${f.label}: pick ${max} or less.`);
    }
  }
  return out;
}

/** Every number out of its limits in the trigger and the steps, as Check lines (node "start" for the trigger). */
export function definitionFieldProblems(def: FlowDefinition, index: Map<string, CatalogStep>): ValidateResult["errors"] {
  const out: ValidateResult["errors"] = [];
  const start = index.get(def.start.step_key);
  if (start) for (const m of fieldProblems(start.form, def.start.config || {})) out.push({ node_id: "start", message: m });
  for (const n of def.nodes) {
    const st = index.get(n.step_key);
    if (st) for (const m of fieldProblems(st.form, n.config || {})) out.push({ node_id: n.id, message: m });
  }
  return out;
}

/**
 * A card's line for a node: a Condition or a Switch in words ("If Clicked is
 * yes or Opened is yes, decides after 2 days"), any other step as stepSummary.
 */
export function nodeSummary(
  node: FlowNodeDef, def: FlowDefinition, index: Map<string, CatalogStep>,
  names: Parameters<typeof stepSummary>[2] = {},
): string {
  if (node.step_key === CONDITION_STEP) return conditionSummary(node.config, def, index);
  if (node.step_key === SWITCH_STEP) return switchSummary(node.config, def, index);
  // Phase 3: the containers say what they go through and when they stop.
  if (node.step_key === EACH_STEP) {
    const ref = node.config?.items;
    return isRef(ref) ? `For each of ${refWords(ref, def, index)}, ${eachLimitWords(node.config)}` : "Pick the list to go through";
  }
  if (node.step_key === UNTIL_STEP) {
    const rules = Array.isArray(node.config?.rules) ? node.config.rules : [];
    return rules.length ? `Until ${conditionSummary(node.config, def, index).replace(/^If /, "")}; ${untilLimitWords(node.config)}` : "Pick when it stops";
  }
  if (isContainer(node.step_key)) return "If a step inside does not work, it goes the If it fails way";
  // An End after a business-subject trigger (no person in it) says the flow is done.
  if (node.step_key === END_STEP_KEY && !String(node.config?.reason ?? "").trim() && index.get(def.start?.step_key)?.subject === "business") return "The flow is done";
  return stepSummary(index.get(node.step_key), node.config, names);
}

/**
 * A message template's name by its key (14 Nov 2026), from SPARK's email-templates
 * list: the business's own row first (LUMEN lists it before the system one), else
 * null. Never the key itself.
 */
export function templateNameFor(rows: ReadonlyArray<{ template_key?: string | null; name?: string | null }>, key: unknown): string | null {
  const k = String(key ?? "").trim();
  if (!k) return null;
  const row = (rows || []).find((r) => String(r?.template_key ?? "") === k && String(r?.name ?? "").trim());
  return row ? String(row.name).trim() : null;
}

/** One line under a card's name: what this step does with what is filled in. */
export function stepSummary(
  step: CatalogStep | undefined,
  config: Record<string, unknown>,
  names: { campaign?: (id: unknown) => string | null; list?: (id: unknown) => string | null; flow?: (id: unknown) => string | null; playbook?: (id: unknown) => string | null; template?: (key: unknown) => string | null } = {},
): string {
  if (!step) return "This step is not in the list any more";
  const c = config || {};
  const k = step.step_key;
  if (k.endsWith("start_schedule")) return scheduleWords(c);
  // 27 Oct 2026 (SCOPE_NEWSLETTER_AND_WINBACK): the newsletter and win-back steps.
  if (k.endsWith("send_newsletter")) {
    const n = names.list?.(c.list_id);
    return c.list_id ? `Sends your newest newsletter to ${n || `list ${c.list_id}`}, once per issue` : "Pick the list";
  }
  if (k.endsWith("split_stage_days")) {
    const label = optionLabel(step, "stage", c.stage);
    return c.stage && c.days ? `In ${label} for at least ${String(c.days)} days?` : "Pick a lifecycle status and the days";
  }
  if (k.endsWith("give_coupon")) {
    return c.percent_off && c.days ? `${String(c.percent_off)}% off the first month, one use, good for ${String(c.days)} days` : "Set the percent off and the days";
  }
  if (k.endsWith("start_event")) return c.event ? valueWords(String(c.event)) : "Pick what starts it";
  if (k.endsWith("start_manual")) return "You add people yourself";
  // 28 Oct 2026 (the default cold Lead Journey).
  if (k.endsWith("wait_same_time")) {
    const w = Math.max(1, Math.floor(Number(c.weeks) || 1));
    return `Until the same day and time, ${w} week${w === 1 ? "" : "s"} after they started`;
  }
  if (k.endsWith("flag_for_review")) return "Flags them for review in your Lead Inbox";
  if (k.endsWith("wait_until")) return `Until ${WEEKDAYS[Number(c.weekday)] ?? "a day"} at ${timeWords(c.time || "09:00")}`;
  if (k.endsWith(".wait")) {
    const parts: string[] = [];
    const d = Number(c.days) || 0, h = Number(c.hours) || 0, m = Number(c.minutes) || 0;
    if (d) parts.push(`${d} day${d === 1 ? "" : "s"}`);
    if (h) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
    if (m) parts.push(`${m} minute${m === 1 ? "" : "s"}`);
    return parts.length ? `For ${parts.join(", ")}` : "Set how long";
  }
  if (k.endsWith("send_campaign")) {
    const n = names.campaign?.(c.campaign_id);
    return c.campaign_id ? `Sends ${n || `campaign ${c.campaign_id}`}` : "Pick a campaign";
  }
  // 14 Nov 2026 (demo videos): a template is named by its name, never its key
  // ("Template marketing.win_back_90day" was on the card); unknown, it is "a saved email".
  if (k.endsWith("send_email")) {
    if (c.subject) return `"${String(c.subject)}"`;
    if (!c.template_key) return "Write the email";
    const n = names.template?.(c.template_key);
    return n ? `Sends the "${n}" email` : "Sends a saved email template";
  }
  if (k.endsWith("add_tag")) return c.tag_name ? `Adds "${String(c.tag_name)}"` : "Pick a tag";
  if (k.endsWith("remove_tag")) return c.tag_name ? `Removes "${String(c.tag_name)}"` : "Pick a tag";
  if (k.endsWith("split_tag")) return c.tag_name ? `Do they have "${String(c.tag_name)}"?` : "Pick a tag";
  if (k.endsWith("split_score")) return c.gte !== undefined && c.gte !== "" ? `Is their score ${String(c.gte)} or more?` : "Set the score";
  if (k.endsWith("split_engagement")) return "Did they open or click the last email?";
  if (k.endsWith("update_field")) return c.field ? `Sets ${String(c.field)}` : "Pick a field";
  if (k.endsWith("set_stage")) return c.stage ? `Lifecycle status: ${valueWords(String(c.stage))}` : "Pick a lifecycle status";
  if (k.endsWith("create_call_task")) return c.title ? `"${String(c.title)}"` : "A call for your team";
  if (k.endsWith("rescore")) return "Scores them again now";
  if (k.endsWith(".end")) {
    const why = String(c.reason ?? "").trim();
    return why ? `Why they leave: ${why}` : "The person leaves the flow";
  }
  const phase4 = phase4Summary(step, c, names);
  if (phase4) return phase4;
  // Website chat steps (the chat connector) and other steps that carry words.
  if (k.endsWith(".ask")) return c.prompt || c.text ? `Asks "${String(c.prompt || c.text)}"` : "Write the question";
  if (k.endsWith(".choose")) return c.text ? `"${String(c.text)}" with buttons` : "Offers buttons";
  if (k.endsWith(".handoff")) return c.text ? `"${String(c.text)}", then you answer` : "Hands the chat to you";
  if (k.endsWith(".run_tool") || k.endsWith(".call_tool")) return c.tool_name || c.tool ? `Runs ${String(c.tool_name || c.tool)}` : "Pick a tool";
  if (typeof c.text === "string" && c.text.trim()) return `"${c.text.trim()}"`;
  return step.description || step.display_name;
}

/**
 * The card line for the phase-4 steps (SCOPE 7.2): what each one does with
 * what is filled in, never its key. Read by the key's last part first, then by
 * the picker its form carries, so a row named a little differently still
 * reads right. null = not a phase-4 step.
 */
function phase4Summary(
  step: CatalogStep,
  c: Record<string, unknown>,
  names: { list?: (id: unknown) => string | null; flow?: (id: unknown) => string | null; playbook?: (id: unknown) => string | null },
): string | null {
  const k = step.step_key.split(".").pop() || step.step_key;
  const form = step.form || [];
  const typed = (t: FieldType) => form.find((f) => f.type === t) || null;
  const isStart = step.kind === "start";

  // A date on a record: a trigger or a wait.
  const rd = recordDateParts(form, c);
  if (isStart && (rd || /record_date|date_on_record/.test(k))) return rd && rd.thing ? capitalize(recordDatePhrase(rd, "a")) : "Pick which date";
  if (!isStart && (rd || /wait_until_date|wait_record_date|wait_for_date|wait_date/.test(k))) return rd && rd.thing ? `Until ${recordDatePhrase(rd, "the")}` : "Pick the date to wait for";
  if (isStart) return null;

  // Conditions
  const fieldF = typed("field");
  if (/field_equals|split_field$|read_field$/.test(k) || (fieldF && step.kind === "split")) {
    const key = fieldF?.key || "field";
    const field = String(c[key] ?? "").trim();
    if (!field) return "Pick a field";
    const fw = fieldF ? (fieldChoices(fieldF, step.connector_key).find((o) => o.value === field)?.label || valueWords(field)) : optionWords(form, key, field);
    const eq = firstText(c, ["equals", "value", "equals_value"]);
    return eq ? `Is ${lowerFirst(fw)} "${eq}"?` : `Pick what ${lowerFirst(fw)} should be`;
  }
  // Inside business hours (065: no form; the engine reads the business's saved hours).
  if (/business_hours|inside_hours|open_hours|opening_hours/.test(k)) return "Is it inside your business hours?";
  if (/has_plan|has_product|split_plan|split_product/.test(k)) {
    // global.has_plan: does this business have the product, on the plan picked or higher.
    const key = ["product", "product_key", "plan", "feature_key"].find((x) => firstText(c, [x]));
    if (!key) return "Pick a product or plan";
    const tier = firstText(c, ["tier"]);
    const tierWords = tier && tier !== "any" ? ` (${optionWords(form, "tier", tier)})` : "";
    return `Does your business have ${optionWords(form, key, c[key])}${tierWords}?`;
  }
  if (/review_stars|split_stars/.test(k)) {
    const n = Number(c.gte ?? c.stars ?? c.min_stars);
    return Number.isFinite(n) && n > 0 ? `Is the review ${n} star${n === 1 ? "" : "s"} or more?` : "Set the stars";
  }

  // Messages
  if (/send_text|send_sms/.test(k)) {
    const msg = firstText(c, ["message", "text", "body"]);
    return msg ? `Texts "${msg}"` : "Write the text";
  }
  const chF = typed("channels");
  if (/notify/.test(k) || chF) {
    const ch = channelList(c[chF?.key || "channels"]);
    const opts = chF?.options && chF.options.length ? chF.options : CHANNEL_OPTIONS;
    const words = ch.map((v) => (opts.find((o) => o.value === v)?.label || valueWords(v)).toLowerCase());
    const msg = firstText(c, ["message", "text", "subject"]);
    if (!words.length) return "Pick how you hear about it";
    return `Tells you by ${listWords(words)}${msg ? `: "${msg}"` : ""}`;
  }

  // People and records
  if (/add_note/.test(k)) {
    const note = firstText(c, ["note", "text", "body"]);
    return note ? `Adds the note "${note}"` : "Write the note";
  }
  if (/add_to_list|list_add|^add_list/.test(k) || /remove_from_list|list_remove|^remove_list/.test(k)) {
    const add = !/remove/.test(k);
    const id = c.list_id ?? c.list;
    if (id === undefined || id === null || id === "") return "Pick a list";
    const n = names.list?.(id);
    return `${add ? "Adds them to" : "Takes them off"} ${n || `list ${String(id)}`}`;
  }
  if (/create_deal/.test(k)) {
    const title = firstText(c, ["title", "name", "deal_name"]);
    const value = firstText(c, ["value", "amount"]);
    return title ? `Creates the deal "${title}"${value ? ` worth ${value}` : ""}` : "Creates a deal for them";
  }
  if (/service_request/.test(k)) {
    const t = firstText(c, ["title", "summary", "subject", "description"]);
    return t ? `Creates the service request "${t}"` : "Creates a service request for them";
  }

  // Agents
  const pbF = typed("playbook");
  if (/playbook/.test(k) || pbF) {
    const id = c[pbF?.key || "playbook_id"];
    if (id === undefined || id === null || id === "") return "Pick a chat playbook";
    const n = names.playbook?.(id);
    return `Runs the chat playbook ${n ? `"${n}"` : String(id)}`;
  }
  if (/research/.test(k)) {
    const topic = firstText(c, ["question", "topic", "brief", "prompt"]);
    return topic ? `ARGUS researches "${topic}"` : "ARGUS researches them";
  }

  // Timing and control
  const flowF = typed("flow");
  if (/start_workflow|start_flow|start_another|enter_flow|enroll_flow|run_flow/.test(k) || flowF) {
    const id = c[flowF?.key || "flow_id"];
    if (id === undefined || id === null || id === "") return "Pick a workflow";
    const n = names.flow?.(id);
    return n ? `Puts them into "${n}"` : "Puts them into a workflow that is off or gone";
  }
  return null;
}

// -- the Send a campaign picker ---------------------------------------------------

/** A row of GET /api/v1/campaigns, as far as the picker reads it. */
export interface CampaignChoiceRow {
  id: number | string;
  name: string;
  type?: string | null;
  kind?: string | null;
  category?: string | null;
  campaign_type?: string | null;
  is_transactional?: boolean | number | null;
  /** Draft / Ready / Archived (LUMEN migration 224); absent from an older LUMEN. */
  lifecycle_status?: string | null;
}

/** A row of GET /api/v1/ab-tests (lumen.campaign_ab_test). */
export interface AbPairRow { variant_a_campaign_id: number | string; variant_b_campaign_id: number | string }

function isTransactionalCampaign(c: CampaignChoiceRow): boolean {
  if (c.is_transactional === true || c.is_transactional === 1) return true;
  for (const v of [c.kind, c.category, c.campaign_type]) if (String(v || "").toLowerCase() === "transactional") return true;
  // System sends are stored as campaigns named "TRANSACTIONAL — ..." (owner alerts, "Lead search complete").
  return /^\s*transactional\b/i.test(String(c.name || ""));
}

/**
 * What the Send a campaign step can pick: marketing email campaigns only, and
 * of an A/B pair only the A side (the step sends A or B per person itself).
 * Transactional system sends, text campaigns and "(B)" halves are left out
 * (dev click 14 Oct 21:40Z). `ab` marks the A side of a running test.
 */
export function journeyCampaignChoices(campaigns: CampaignChoiceRow[], abTests: AbPairRow[] = []): Array<{ id: number | string; name: string; ab: boolean }> {
  const bIds = new Set(abTests.map((t) => String(t.variant_b_campaign_id)));
  const aIds = new Set(abTests.map((t) => String(t.variant_a_campaign_id)));
  const out: Array<{ id: number | string; name: string; ab: boolean }> = [];
  for (const c of campaigns || []) {
    if (!c || c.id == null) continue;
    if (isTransactionalCampaign(c)) continue;
    if (String(c.type || "email").toLowerCase() === "sms") continue;
    // Ready campaigns only (D-CAMPAIGN-SENDS-DESIGN, 27 Oct 2026): a Draft is
    // still being written and an Archived one is put away. A row with no status
    // (an older LUMEN) is kept. The campaign a step already names stays on the
    // step's list (FlowBuilderModal adds it back).
    const life = String(c.lifecycle_status || "").toLowerCase();
    if (life && life !== "ready") continue;
    const name = String(c.name || "");
    if (bIds.has(String(c.id)) || /\(B\)\s*$/.test(name)) continue;
    const ab = aIds.has(String(c.id)) || /\(A\)\s*$/.test(name);
    out.push({ id: c.id, name: ab ? name.replace(/\s*\(A\)\s*$/, "") : name, ab });
  }
  return out;
}

// -- the definition --------------------------------------------------------------

export const DEFAULT_EXIT_TAGS = ["replied", "booked", "not-now", "dnc"];

export function emptyDefinition(startKey = "spark.start_manual"): FlowDefinition {
  return {
    version: 1,
    start: { step_key: startKey, config: {} },
    nodes: [],
    entry: null,
    exit_tags: [...DEFAULT_EXIT_TAGS],
    goal: { field: "lifecycle_stage", equals: "booked" },
  };
}

/** The End step's key. Every path in a flow reaches one (20 Oct 2026). */
export const END_STEP_KEY = "global.end";

/** A flow made from a New button: a Trigger card and one End card (n1). */
export function newFlowDefinition(startKey = "spark.start_manual"): FlowDefinition {
  return { ...emptyDefinition(startKey), nodes: [{ id: "n1", step_key: END_STEP_KEY, config: {} }], entry: "n1" };
}

/*
 * ONE START, ONE END (Brandon, 21 Oct 2026): "there is always a start and an
 * end, then you add steps between them and when a step branches and then has
 * multiple outcomes everything still leads to the end step ... just default it
 * to go to the end step unless we've added a step in the path." A next or an
 * outcome left blank MEANS the End: the canvas draws it into the one End card
 * (toGraph), the Go to list says "End", and the engine runs the End there.
 * Inside Apply to each, Do until or a Group a blank path still goes back to
 * the container. platform-api lib/flows/definition.js holds the same rule.
 */

/** The End's id when a flow has none stored (the engine's End, and the one ensureOneEnd adds). */
export const END_ID = "end";

/** The flow's one End node's id (the first, if a flow saved before 21 Oct has several), or null. */
export function endIdOf(def: FlowDefinition): string | null {
  return def.nodes.find((n) => n.step_key === END_STEP_KEY)?.id ?? null;
}

/** Does a blank `exit` of this node go to the End? Not inside a container (it goes back there), and never a container's own way inside. */
export function blankGoesToEnd(def: FlowDefinition, node: FlowNodeDef, exit: string, inner: Map<string, string> = innermostContainer(def)): boolean {
  if (node.step_key === END_STEP_KEY) return false;
  if (isContainer(node.step_key) && exit === bodyExitOf(node.step_key)) return false;
  return !inner.has(node.id);
}

/**
 * A definition with exactly one End, the same rule as migration 083 and
 * platform-api mergeEnds: several Ends -> the first kept, every next, outcome
 * and the entry that named another points at it, its "why they leave" text
 * its own or the first other End's; none -> one added ("end", or the next
 * free "end_<n>"), and a flow with no first step starts at it. A stored
 * retry policy (config.retry, phase 3) is dropped: retry is standard now.
 * Returns the same object when nothing changes.
 */
export function ensureOneEnd(def: FlowDefinition): FlowDefinition {
  const hasRetry = def.nodes.some((n) => n.config && Object.prototype.hasOwnProperty.call(n.config, "retry"));
  const ends = def.nodes.filter((n) => n.step_key === END_STEP_KEY);
  if (ends.length === 1 && !hasRetry) return def;
  const out = clone(def);
  if (hasRetry) for (const n of out.nodes) if (n.config && "retry" in n.config) { const { retry: _r, ...rest } = n.config; n.config = rest; }
  if (!ends.length) {
    const ids = new Set(out.nodes.map((n) => n.id));
    let id = END_ID;
    for (let i = 1; ids.has(id); i++) id = `${END_ID}_${i}`;
    out.nodes.push({ id, step_key: END_STEP_KEY, config: {} });
    if (!out.entry) out.entry = id;
    return out;
  }
  if (ends.length === 1) return out;
  const keep = ends[0].id;
  const extra = new Set(ends.slice(1).map((n) => n.id));
  const why = (n: FlowNodeDef | undefined) => String(n?.config?.reason ?? "").trim();
  const firstOther = ends.slice(1).map(why).find(Boolean);
  const to = (v: string | null | undefined) => (v && extra.has(v) ? keep : v);
  out.nodes = out.nodes.filter((n) => !(n.step_key === END_STEP_KEY && extra.has(n.id)));
  for (const n of out.nodes) {
    if (n.next !== undefined) n.next = to(n.next) ?? null;
    if (n.outcomes) n.outcomes = Object.fromEntries(Object.entries(n.outcomes).map(([k, v]) => [k, to(v) ?? null]));
    if (n.id === keep && !why(n) && firstOther) n.config = { ...(n.config || {}), reason: firstOther };
  }
  out.entry = to(out.entry) ?? null;
  return out;
}

/** Whatever the server stored (a string or an object) -> a complete definition. */
export function parseDefinition(raw: unknown): FlowDefinition {
  const d = parseJsonish<Record<string, unknown> | null>(raw, null);
  if (!d || typeof d !== "object") return emptyDefinition();
  const start = (d.start && typeof d.start === "object") ? d.start as Record<string, unknown> : {};
  const nodes = Array.isArray(d.nodes) ? (d.nodes as unknown[]) : [];
  return {
    version: 1,
    start: { step_key: String(start.step_key || "spark.start_manual"), config: (start.config && typeof start.config === "object") ? { ...(start.config as Record<string, unknown>) } : {} },
    nodes: nodes.filter((n) => n && typeof n === "object" && (n as FlowNodeDef).id).map((n) => {
      const o = n as Record<string, unknown>;
      const node: FlowNodeDef = { id: String(o.id), step_key: String(o.step_key || ""), config: (o.config && typeof o.config === "object") ? { ...(o.config as Record<string, unknown>) } : {} };
      if (o.next !== undefined) node.next = o.next == null ? null : String(o.next);
      if (o.outcomes && typeof o.outcomes === "object") {
        node.outcomes = Object.fromEntries(Object.entries(o.outcomes as Record<string, unknown>).map(([k, v]) => [k, v == null ? null : String(v)]));
      }
      return node;
    }),
    entry: d.entry == null ? null : String(d.entry),
    exit_tags: Array.isArray(d.exit_tags) ? (d.exit_tags as unknown[]).map(String) : [...DEFAULT_EXIT_TAGS],
    goal: d.goal && typeof d.goal === "object" && (d.goal as Record<string, unknown>).field
      ? { field: String((d.goal as Record<string, unknown>).field), equals: String((d.goal as Record<string, unknown>).equals ?? "") }
      : null,
    ...(d.template && typeof d.template === "object" && !Array.isArray(d.template)
      ? { template: JSON.parse(JSON.stringify(d.template)) as FlowDefinition["template"] } : {}),
    ...(Array.isArray(d.exit_when) ? { exit_when: (d.exit_when as unknown[]).map(String) } : {}),
  };
}

/** The next free id: n1, n2, ... */
export function nextNodeId(def: FlowDefinition): string {
  let max = 0;
  for (const n of def.nodes) {
    const m = /^n(\d+)$/.exec(n.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `n${max + 1}`;
}

/** Where a node goes, in drawing order: a split's outcomes in the catalog's order, else its one next. */
export function nodeExits(node: FlowNodeDef, step: CatalogStep | undefined): Array<{ label: string; to: string | null }> {
  if (step?.kind === "end") return [];
  // A Switch: one way per case, then Anything else (its config says them, not the catalog).
  if (node.step_key === SWITCH_STEP) return switchExits(node.config).map((x) => ({ label: x.value, to: node.outcomes?.[x.value] ?? null }));
  if (step?.kind === "split" || (node.outcomes && !step)) {
    const names = step?.outcomes.length ? step.outcomes : Object.keys(node.outcomes || {});
    return names.map((o) => ({ label: o, to: node.outcomes?.[o] ?? null }));
  }
  return [{ label: "next", to: node.next ?? null }];
}

/**
 * The graph layout.ts lays out: one node per step, one edge per wired exit,
 * and (21 Oct 2026) one edge into the End for every exit left blank outside
 * the containers, so every path is drawn into the one End card.
 */
export function toGraph(def: FlowDefinition, index: Map<string, CatalogStep>) {
  const endId = endIdOf(def);
  const inner = innermostContainer(def);
  return def.nodes.map((n) => ({
    id: n.id,
    data: n,
    edges: nodeExits(n, index.get(n.step_key))
      .map((e, slot) => ({ to: (e.to || (endId && blankGoesToEnd(def, n, e.label, inner) ? endId : "")) as string, label: e.label, slot }))
      .filter((e) => e.to != null && e.to !== ""),
  }));
}

export type InsertAt = { fromId: string | null; exit: string };

function clone(def: FlowDefinition): FlowDefinition {
  return JSON.parse(JSON.stringify(def)) as FlowDefinition;
}

/** Who points at `id` right now (the start, or a node's exit). */
function pointersTo(def: FlowDefinition, id: string): Array<{ fromId: string | null; exit: string }> {
  const out: Array<{ fromId: string | null; exit: string }> = [];
  if (def.entry === id) out.push({ fromId: null, exit: "next" });
  for (const n of def.nodes) {
    if (n.next === id) out.push({ fromId: n.id, exit: "next" });
    for (const [o, to] of Object.entries(n.outcomes || {})) if (to === id) out.push({ fromId: n.id, exit: o });
  }
  return out;
}

function targetAt(def: FlowDefinition, at: InsertAt): string | null {
  if (at.fromId == null) return def.entry;
  const n = def.nodes.find((x) => x.id === at.fromId);
  if (!n) return null;
  return at.exit === "next" ? n.next ?? null : n.outcomes?.[at.exit] ?? null;
}

function pointAt(def: FlowDefinition, at: InsertAt, to: string | null) {
  if (at.fromId == null) { def.entry = to; return; }
  const n = def.nodes.find((x) => x.id === at.fromId);
  if (!n) return;
  if (at.exit === "next") n.next = to;
  else n.outcomes = { ...(n.outcomes || {}), [at.exit]: to };
}

/**
 * Put a new step where a "+" was clicked. What used to follow that spot
 * follows the new step (a split: on its first outcome; an end: nothing, so
 * what followed is left Not connected and the result says so).
 */
export function insertNode(def: FlowDefinition, at: InsertAt, step: CatalogStep): { def: FlowDefinition; id: string; detached: string | null } {
  const out = clone(def);
  const id = nextNodeId(out);
  const old = targetAt(out, at);
  const node: FlowNodeDef = { id, step_key: step.step_key, config: defaultConfig(step.form) };
  let detached: string | null = null;
  if (isContainer(step.step_key)) {
    // Phase 3: Apply to each, Do until, the Group. What followed this spot comes
    // after the container; the steps inside start empty (their own "+"), and a
    // Group's If it fails way is for the owner to pick.
    const c = CONTAINERS[step.step_key];
    node.outcomes = Object.fromEntries([[c.exits[0], old], [c.body, null], ...c.exits.slice(1).map((e) => [e, null])]);
  } else if (step.step_key === SWITCH_STEP) {
    // A Switch starts with Anything else carrying on to what followed; cases are added in its editor.
    node.outcomes = { default: old };
  } else if (step.kind === "split" && step.outcomes.length === 0) {
    // A split whose answers are its own (a chat's buttons) starts with one,
    // carrying on to what followed, so nothing after this spot is lost.
    node.outcomes = { "Button 1": old };
  } else if (step.kind === "split") {
    node.outcomes = Object.fromEntries(step.outcomes.map((o, i) => [o, i === 0 ? old : null]));
  } else if (step.kind === "end") {
    detached = old;
  } else {
    node.next = old;
  }
  out.nodes.push(node);
  pointAt(out, at, id);
  return { def: out, id, detached };
}

/**
 * Delete a step. Whatever pointed at it now points where it went (a split:
 * its first outcome's step). A split's other outcomes are left Not connected
 * and returned in `detached`.
 */
export function removeNode(def: FlowDefinition, id: string, index: Map<string, CatalogStep>): { def: FlowDefinition; detached: string[] } {
  const out = clone(def);
  const node = out.nodes.find((n) => n.id === id);
  if (!node) return { def: out, detached: [] };
  const exits = nodeExits(node, index.get(node.step_key));
  const cont = exits.length ? exits[0].to : null;
  const detached = exits.slice(1).map((e) => e.to).filter((t): t is string => !!t && t !== cont);
  for (const p of pointersTo(out, id)) pointAt(out, p, cont === id ? null : cont);
  out.nodes = out.nodes.filter((n) => n.id !== id);
  return { def: out, detached };
}

/** Point one exit of a node (or the start) at another node, or at nothing. */
export function setExit(def: FlowDefinition, at: InsertAt, to: string | null): { ok: true; def: FlowDefinition } | { ok: false; error: string } {
  if (at.fromId != null && at.fromId === to) return { ok: false, error: "A step cannot lead to itself." };
  if (to != null && !def.nodes.some((n) => n.id === to)) return { ok: false, error: "That step is not in this workflow." };
  const out = clone(def);
  pointAt(out, at, to);
  return { ok: true, def: out };
}

/** Stable JSON: object keys sorted at every level, so two definitions compare by meaning. */
export function stableDefinitionJson(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(stableDefinitionJson).join(',') + ']';
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return '{' + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stableDefinitionJson(o[k])).join(',') + '}';
  }
  return JSON.stringify(value ?? null);
}

/** True when two definitions mean the same journey (key order and undefined fields ignored). */
export function sameDefinition(a: FlowDefinition | null | undefined, b: FlowDefinition | null | undefined): boolean {
  if (!a || !b) return false;
  return stableDefinitionJson(a) === stableDefinitionJson(b);
}

export function setNodeConfig(def: FlowDefinition, id: string, config: Record<string, unknown>): FlowDefinition {
  const out = clone(def);
  const n = out.nodes.find((x) => x.id === id);
  if (n) n.config = { ...config };
  return out;
}

export function setStart(def: FlowDefinition, stepKey: string, config: Record<string, unknown>): FlowDefinition {
  const out = clone(def);
  out.start = { step_key: stepKey, config: { ...config } };
  return out;
}

// -- the check -----------------------------------------------------------------

/**
 * The server's validate answer -> the lines the screen lists, each naming the
 * step in words ("Send a campaign (step 2): Pick a campaign"), errors first,
 * and the set of node ids to ring.
 */
export function checkLines(result: ValidateResult | null | undefined, def: FlowDefinition, index: Map<string, CatalogStep>): {
  lines: Array<{ level: "error" | "warning"; nodeId: string | null; text: string; fix?: CheckFix }>;
  errorIds: Set<string>;
  warningIds: Set<string>;
} {
  const lines: Array<{ level: "error" | "warning"; nodeId: string | null; text: string; fix?: CheckFix }> = [];
  const errorIds = new Set<string>();
  const warningIds = new Set<string>();
  const where = (nodeId: string | null): string => {
    if (!nodeId) return "";
    if (nodeId === "start") return "Trigger: ";
    const i = def.nodes.findIndex((n) => n.id === nodeId);
    if (i < 0) return "";
    const s = index.get(def.nodes[i].step_key);
    return `${s?.display_name || "A step"} (step ${i + 1}): `;
  };
  for (const e of result?.errors || []) {
    const id = e && e.node_id ? String(e.node_id) : null;
    if (id) errorIds.add(id);
    lines.push({ level: "error", nodeId: id, text: `${where(id)}${e.message}` });
  }
  // A step nobody can reach never runs, so it is something to fix even
  // though the server lists it as a warning (dev click 14 Oct 21:50Z).
  const reachable = reachableIds(def, index);
  const known = new Set(def.nodes.map((n) => n.id));
  const warnLines: typeof lines = [];
  for (const w of result?.warnings || []) {
    const id = typeof w === "string" ? null : (w.node_id ? String(w.node_id) : null);
    const msg = typeof w === "string" ? w : w.message;
    const fix = typeof w === "string" ? undefined : w.fix;
    const unreachable = !!id && known.has(id) && !reachable.has(id);
    if (unreachable) {
      errorIds.add(id as string);
      lines.push({ level: "error", nodeId: id, text: `${where(id)}${msg}` });
    } else {
      if (id) warningIds.add(id);
      warnLines.push({ level: "warning", nodeId: id, text: `${where(id)}${msg}`, ...(fix && fix.kind === "use_last_send" ? { fix } : {}) });
    }
  }
  return { lines: [...lines, ...warnLines], errorIds, warningIds };
}

/** The node ids a person can reach from the first step (a blank path reaches the End). */
export function reachableIds(def: FlowDefinition, index: Map<string, CatalogStep>): Set<string> {
  const seen = new Set<string>();
  const byId = new Map(def.nodes.map((n) => [n.id, n]));
  const endId = endIdOf(def);
  const inner = innermostContainer(def);
  const stack = def.entry ? [def.entry] : [];
  while (stack.length) {
    const id = stack.pop() as string;
    if (seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    const n = byId.get(id) as FlowNodeDef;
    for (const x of nodeExits(n, index.get(n.step_key))) {
      if (x.to) stack.push(x.to);
      else if (endId && blankGoesToEnd(def, n, x.label, inner)) stack.push(endId);
    }
  }
  return seen;
}

/** The line over the check's list: "2 to fix, 1 to look at" or "Nothing to fix, 3 to look at". */
export function checkSummary(lines: Array<{ level: "error" | "warning" }>): string {
  const fix = lines.filter((l) => l.level === "error").length;
  const look = lines.filter((l) => l.level === "warning").length;
  const fixWords = fix ? `${fix} to fix` : "Nothing to fix";
  return look ? `${fixWords}, ${look} to look at` : fixWords;
}

/** The banner after Check, from the same lines. */
export function checkBanner(lines: Array<{ level: "error" | "warning" }>): { kind: "error" | "info"; text: string } {
  const fix = lines.filter((l) => l.level === "error").length;
  const look = lines.filter((l) => l.level === "warning").length;
  if (fix) return { kind: "error", text: "The check found things to fix. They are listed above the canvas." };
  if (look) return { kind: "info", text: `Nothing to fix. ${look === 1 ? "One thing" : `${look} things`} to look at ${look === 1 ? "is" : "are"} listed above the canvas.` };
  return { kind: "info", text: "Every step is connected and has what it needs." };
}

/** An activate or validate refusal body -> its errors list (or null when it has none). */
export function errorsFromBody(body: unknown): ValidateResult | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const inner = (b.data && typeof b.data === "object") ? b.data as Record<string, unknown> : b;
  const errors = Array.isArray(inner.errors) ? inner.errors : Array.isArray(b.errors) ? b.errors : null;
  if (!errors) return null;
  const warnings = Array.isArray(inner.warnings) ? inner.warnings : [];
  return {
    errors: (errors as unknown[]).map((e) => (typeof e === "string" ? { node_id: null, message: e } : { node_id: (e as Record<string, unknown>).node_id ? String((e as Record<string, unknown>).node_id) : null, message: String((e as Record<string, unknown>).message || "") })),
    warnings: warnings as ValidateResult["warnings"],
  };
}

// -- tags (which product's Workflows a flow shows under) --------------------------

/** "spark,argus" or ["spark","argus"] -> ["spark","argus"]. */
export function parseTags(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw.map(String) : String(raw ?? "").split(",");
  return [...new Set(list.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

/**
 * Adding a step from another product: the connector to offer as a new tag, or
 * null when the flow already shows there (global and custom steps never ask).
 */
export function tagToOffer(tags: string[], step: Pick<CatalogStep, "connector_key">): string | null {
  const k = step.connector_key;
  // Global and custom steps belong to no product's menu; ARGUS -> Workflows
  // already lists every flow, so an ARGUS step never needs the question.
  if (!k || k === "global" || k === "custom" || k === "argus") return null;
  return tags.includes(k) ? null : k;
}

// -- runs (History) ----------------------------------------------------------------

export interface RunStep {
  node_id: string | null;
  step_key: string | null;
  status: string;
  outcome: string | null;
  sentence: string | null;
  started_at: string | null;
  attempt: number;
  /** What the step produced (19 Oct 2026), and the keys still to come. */
  outputs?: Record<string, unknown> | null;
  pending?: string[];
  /** Phase 3: which time round of which loop it ran in ("n4#2"), when it ran inside one. */
  iteration?: string | null;
}

export interface FlowRun {
  flow_run_id: string;
  person_key: string;
  person_name: string | null;
  /** The business's name on a business-level run (person_key "business:<id>"), when the list API gives it. */
  business_name?: string | null;
  status: string;
  current_node_id: string | null;
  entered_at: string | null;
  ended_at: string | null;
  end_reason: string | null;
  steps: RunStep[];
}

function sentenceOf(detail: unknown): string | null {
  const d = parseJsonish<unknown>(detail, null);
  if (!d) return null;
  if (typeof d === "string") return d;
  if (typeof d === "object") {
    const o = d as Record<string, unknown>;
    const s = o.sentence ?? o.message ?? o.words ?? o.reason ?? o.error;
    return s == null ? null : String(s);
  }
  return null;
}

export function normalizeRuns(body: unknown): FlowRun[] {
  const b = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const list = Array.isArray(body) ? body : Array.isArray(b.data) ? b.data : Array.isArray(b.runs) ? b.runs : [];
  return (list as unknown[]).filter((r) => r && typeof r === "object").map((r) => {
    const o = r as Record<string, unknown>;
    const steps = Array.isArray(o.steps) ? o.steps as unknown[] : [];
    return {
      flow_run_id: String(o.flow_run_id || o.id || ""),
      person_key: String(o.person_key || ""),
      person_name: o.person_name ? String(o.person_name) : o.name ? String(o.name) : null,
      business_name: o.business_name ? String(o.business_name) : null,
      status: String(o.status || ""),
      current_node_id: o.current_node_id ? String(o.current_node_id) : null,
      entered_at: o.entered_at ? String(o.entered_at) : null,
      ended_at: o.ended_at ? String(o.ended_at) : null,
      end_reason: o.end_reason ? String(o.end_reason) : null,
      steps: steps.filter((s) => s && typeof s === "object").map((s) => {
        const x = s as Record<string, unknown>;
        return {
          node_id: x.node_id ? String(x.node_id) : null,
          step_key: x.step_key ? String(x.step_key) : null,
          status: String(x.status || ""),
          outcome: x.outcome ? String(x.outcome) : null,
          sentence: sentenceOf(x.detail ?? x.detail_json),
          started_at: x.started_at ? String(x.started_at) : null,
          attempt: Number(x.attempt || 1),
          ...(x.iteration ? { iteration: String(x.iteration) } : {}),
          ...(x.outputs && typeof x.outputs === "object" && !Array.isArray(x.outputs)
            ? { outputs: x.outputs as Record<string, unknown>, pending: Array.isArray(x.pending) ? (x.pending as unknown[]).map(String) : [] }
            : {}),
        };
      }),
    };
  });
}

const RUN_STATUS_WORDS: Record<string, string> = {
  active: "Moving through",
  waiting: "Waiting",
  held: "Held",
  done: "Finished",
  exited: "Left early",
  failed: "Stopped on a problem",
};
export function runStatusWords(s: string): string { return RUN_STATUS_WORDS[s] || valueWords(s); }

const STEP_STATUS_WORDS: Record<string, string> = {
  ok: "Done",
  skipped: "Skipped",
  failed: "Did not work",
  held: "Held",
  waiting: "Waiting",
};
export function stepStatusWords(s: string): string { return STEP_STATUS_WORDS[s] || valueWords(s); }

/** "How many people each run" on a clock start (19 Oct 2026): " · up to 10 people each run", or nothing. */
export function perRunWords(c: Record<string, unknown>): string {
  const n = Number(c?.max_per_run);
  // 20 Oct 2026: "Include leads still in the Lead Inbox" on New leads from the last N days.
  const inbox = c?.include_inbox_leads === true && String(c?.rule ?? "") === "new_leads_days" ? " · Lead Inbox leads too" : "";
  if (!Number.isInteger(n) || n <= 0) return inbox;
  return ` · up to ${n} ${n === 1 ? "person" : "people"} each run${orderWords(c)}${inbox}`;
}

/**
 * "Who goes first" (27 Oct 2026, platform-api catalogSeed ORDER_DEFAULTS):
 * what empty means per rule, and the words after the per-run limit.
 */
export const ORDER_DEFAULTS: Record<string, string> = { new_leads_days: "score_desc", on_list: "oldest_first", has_tag: "oldest_first" };
const ORDER_WORDS: Record<string, string> = { score_desc: "highest score first", oldest_first: "oldest first" };
/** ", highest score first" for a rule that has the order (empty = the rule's default), else nothing. PURE. */
export function orderWords(c: Record<string, unknown>): string {
  const dflt = ORDER_DEFAULTS[String(c?.rule ?? "")];
  if (!dflt) return "";
  const v = String(c?.order ?? "").trim();
  return `, ${ORDER_WORDS[v] || ORDER_WORDS[dflt]}`;
}

/** A clock trigger (every week, every day): the ones Run now fires (20 Oct 2026). PURE. */
export function isClockTrigger(stepKey: string | null | undefined): boolean {
  return stepKey === "spark.start_schedule" || stepKey === "spark.start_daily";
}

/** Why a run ended, in words. */
export function endReasonWords(r: string | null): string | null {
  if (!r) return null;
  // "end" = the End step finished the run; its own History line already says so.
  if (r === "end") return null;
  if (r === "no_next") return "There was no step after the last one.";
  if (r === "goal") return "They reached the goal.";
  if (r.startsWith("exit_tag")) return `They got an exit tag${r.includes(":") ? ` (${r.split(":").slice(1).join(":")})` : ""}.`;
  // 20 Oct 2026: "Not this one" on an approval card, and a lead dismissed from the Lead Inbox.
  if (r === "skipped by you") return "You took them off the approval card, so nothing was sent.";
  if (r === "left: the lead was dismissed") return "They left: the lead was dismissed from your Lead Inbox.";
  return r;
}

/** "contact:123" -> 123 (or null). */
export function contactIdOf(personKey: string): number | null {
  const m = /^contact:(\d+)$/.exec(String(personKey || ""));
  return m ? Number(m[1]) : null;
}

/**
 * Who a run is for, in words, or null when the line should name only the
 * workflow (agents phase B fix round 5): a person's name (or email), "A contact", or for
 * a business-level run (person_key "business:<id>", a role's weekly run) the
 * business's name when the list API gives it. A raw "business:" key never
 * reaches the screen.
 */
export function runSubjectWords(run: Pick<FlowRun, "person_key" | "person_name" | "business_name">): string | null {
  if (run.person_name) return run.person_name;
  const key = String(run.person_key || "");
  // 14 Nov 2026 (demo videos: History read "Contact 90293915"): platform-api sends the
  // contact's name, else their email (person_name); a person it could not name reads
  // "A contact" / "A lead", never their database id.
  if (contactIdOf(key) != null || /^contact:\d+\|/i.test(key)) return "A contact";
  if (/^lead:\d+(\||$)/i.test(key)) return "A lead";
  if (/^business:/i.test(key)) return run.business_name || null;
  if (/^record:/i.test(key)) return recordSubjectWords(key);
  return null;
}

/**
 * A record-keyed run ("record:quote:<id>", "record:booking:<id>": the chasers
 * and OLIVER's Customer Outreach) in words: the kind of record, never the key
 * (phase B fix round 6). An unknown kind reads as nothing, so the line names
 * only the workflow.
 */
export function recordSubjectWords(key: string): string | null {
  const m = /^record:([a-z_]+):/i.exec(String(key || ""));
  if (!m) return null;
  const words: Record<string, string> = {
    quote: "a quote", invoice: "an invoice", booking: "a booking", job: "a job",
    service_request: "a service request", request: "a service request", review: "a Google review", inquiry: "an inquiry",
  };
  return words[m[1].toLowerCase()] || null;
}

/** Contact ids -> the person keys the enroll route takes, deduplicated. */
export function personKeysFor(contactIds: Array<number | string>): string[] {
  const out: string[] = [];
  for (const id of contactIds) {
    const s = String(id).trim();
    if (!/^\d+$/.test(s)) continue;
    const k = `contact:${s}`;
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

/** The enroll answer in one sentence. */
export function enrollWords(r: { entered?: number; skipped?: { already_in?: number; not_yours?: number } } | null | undefined): string {
  const entered = Number(r?.entered || 0);
  const already = Number(r?.skipped?.already_in || 0);
  const notYours = Number(r?.skipped?.not_yours || 0);
  const parts = [`${entered} ${entered === 1 ? "person" : "people"} entered`];
  if (already) parts.push(`${already} already in it`);
  if (notYours) parts.push(`${notYours} not found in your contacts`);
  return `${parts.join(", ")}.`;
}

// -- templates ("Start from a template") ----------------------------------------

export interface FlowTemplate {
  template_key: string;
  name: string;
  description: string;
  /** Which menus a flow made from it shows under (its connector tags). */
  tags: string[];
  /** false = the plan does not include what it needs; null = could not tell. */
  allowed: boolean | null;
  /** The plan it needs, in the catalog's words ("OLIVER Pro"); null when not sent. */
  needs: string | null;
}

/**
 * The plan a locked template needs, read tolerantly: a top-level needs or
 * plan_needed, else the first locked step's needs (platform-api sends
 * locked: [{ node_id, message, needs }]).
 */
export function templateNeeds(o: Record<string, unknown>): string | null {
  for (const v of [o.needs, o.plan_needed]) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  if (Array.isArray(o.locked)) {
    for (const l of o.locked as unknown[]) {
      const n = l && typeof l === "object" ? (l as Record<string, unknown>).needs : null;
      if (typeof n === "string" && n.trim()) return n.trim();
    }
  }
  return null;
}

/** GET /me/flows/templates -> the templates, in the order sent. Bare list, { data } or { templates }. */
export function normalizeTemplates(body: unknown): FlowTemplate[] {
  const b = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const list = Array.isArray(body) ? body : Array.isArray(b.data) ? b.data : Array.isArray(b.templates) ? b.templates : [];
  const out: FlowTemplate[] = [];
  for (const t of list as unknown[]) {
    if (!t || typeof t !== "object") continue;
    const o = t as Record<string, unknown>;
    const key = String(o.template_key ?? o.key ?? o.id ?? "").trim();
    if (!key) continue;
    const tags = parseTags(o.tags ?? o.home_product ?? o.product ?? "");
    out.push({
      template_key: key,
      name: String(o.name ?? o.display_name ?? o.title ?? valueWords(key)),
      description: String(o.description ?? ""),
      tags,
      allowed: o.allowed === false ? false : o.allowed === true ? true : o.allowed === undefined ? true : null,
      needs: templateNeeds(o),
    });
  }
  return out;
}

/** The templates one menu offers: its own tag's (or untagged ones); no tag (ARGUS) = every template. */
export function templatesFor(templates: FlowTemplate[], tag?: string | null): FlowTemplate[] {
  if (!tag) return templates;
  return templates.filter((t) => t.tags.length === 0 || t.tags.includes(tag));
}

// -- ARGUS -> Workflows: Needs you and History across every flow ----------------

export interface FlowRef { flow_id: string; name: string; tags: string[] }

/** A person on a send-day card (20 Oct 2026; lib/flowsApi.ts ApprovalPerson). */
export interface ApprovalCardPerson { flow_run_id: string; contact_id: number | null; name: string | null; first_name: string | null; last_name: string | null; company: string | null }

/** One thing waiting for the owner, from any flow. `decision` marks a run held at an agent's decision step (Approve / Skip on the card). */
export type FlowNeedsYouItem =
  | { kind: "approval"; flow: FlowRef; approval_id: string; send_day: string; held_runs: number; people: ApprovalCardPerson[] }
  | { kind: "draft"; flow: FlowRef; run_id: string; person: string | null; step: string; sentence: string | null; since: string | null; decision?: true };

/** The engine's own decision step of an agent's role flow (platform-api lib/flows/roleFlows.js DECISION_STEP). */
export const ROLE_DECISION_STEP = "argus.role_decision";

/**
 * A run held at an agent's decision step ("Ask me first, or go ahead"): the
 * run is held and its last step is that step, held. Only such a run takes
 * Approve / Skip (POST /me/flows/:id/runs/:runId/decide); the server refuses
 * any other. PURE.
 */
export function heldAtDecision(run: Pick<FlowRun, "status" | "steps" | "current_node_id">): boolean {
  if (run.status !== "held") return false;
  const last = run.steps.length ? run.steps[run.steps.length - 1] : null;
  if (!last || last.step_key !== ROLE_DECISION_STEP || last.status !== "held") return false;
  return !run.current_node_id || !last.node_id || last.node_id === run.current_node_id;
}

/**
 * What waits for the owner across every flow: each flow's pending send-day
 * approvals, and runs held on an ARGUS step (an employee's draft that has not
 * been approved yet). A run held only because the plan could not be read is
 * not the owner's to decide (the engine asks again in 15 minutes), so it is
 * left out; runs held on an approval card are counted by the card.
 */
export function flowNeedsYou(
  perFlow: Array<{ flow: FlowRef; approvals: Array<{ flow_approval_id: string; send_day: string; status: string; held_runs: number; people?: ApprovalCardPerson[] }>; heldRuns: FlowRun[] }>,
  stepName: (stepKey: string | null) => string,
): FlowNeedsYouItem[] {
  const out: FlowNeedsYouItem[] = [];
  for (const f of perFlow) {
    for (const a of f.approvals) {
      if (a.status !== "pending") continue;
      out.push({ kind: "approval", flow: f.flow, approval_id: a.flow_approval_id, send_day: a.send_day, held_runs: a.held_runs, people: Array.isArray(a.people) ? a.people : [] });
    }
    for (const r of f.heldRuns) {
      if (r.status !== "held") continue;
      const last = r.steps.length ? r.steps[r.steps.length - 1] : null;
      const key = last?.step_key || null;
      if (!key || !key.startsWith("argus.")) continue;
      out.push({
        kind: "draft", flow: f.flow, run_id: r.flow_run_id,
        person: runSubjectWords(r),
        step: stepName(key), sentence: last?.sentence || null, since: last?.started_at || r.entered_at,
        ...(heldAtDecision(r) ? { decision: true as const } : {}),
      });
    }
  }
  return out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "approval" ? -1 : 1));
}

/** History across flows: every run with its flow, failed first, then newest first. */
export function mergeFlowHistory(perFlow: Array<{ flow: FlowRef; runs: FlowRun[] }>, limit = 100): Array<FlowRun & { flow: FlowRef }> {
  const all = perFlow.flatMap((f) => f.runs.map((r) => ({ ...r, flow: f.flow })));
  const t = (r: FlowRun) => { const n = Date.parse(r.ended_at || r.entered_at || ""); return Number.isNaN(n) ? 0 : n; };
  all.sort((a, b) => (a.status === "failed" ? 0 : 1) - (b.status === "failed" ? 0 : 1) || t(b) - t(a));
  return all.slice(0, limit);
}

// -- SPARK -> Webhooks -> Use in a flow -----------------------------------------

/** The catalog's "Call a webhook" step (custom.call_webhook), if this business's list has it. */
export function findWebhookStep(catalog: CatalogConnector[]): CatalogStep | null {
  for (const c of catalog) for (const s of c.steps) if (s.step_key === "custom.call_webhook" || /\.call_webhook$/.test(s.step_key)) return s;
  return null;
}

/** Which form field holds the webhook connection: a "webhook" picker, else a key naming it, else webhook_id. */
export function webhookFieldKey(step: Pick<CatalogStep, "form">): string {
  const byType = step.form.find((f) => f.type === "webhook");
  if (byType) return byType.key;
  const byKey = step.form.find((f) => /webhook|connection|subscription/i.test(f.key));
  return byKey ? byKey.key : "webhook_id";
}

/**
 * The Custom connector's start "A webhook receives a call" (custom.start_webhook,
 * phase 3), if this business's list has it: a start on the custom connector
 * with an inbound connection picker, or whose key names a webhook.
 */
export function findWebhookStart(catalog: CatalogConnector[]): CatalogStep | null {
  for (const c of catalog) {
    for (const s of c.steps) {
      if (s.kind !== "start" || s.connector_key !== "custom") continue;
      if (s.form.some((f) => f.type === "webhook_in") || /webhook|hook/.test(s.step_key)) return s;
    }
  }
  return null;
}

/** Which form field of that start holds the connection: the "webhook_in" picker, else a key naming it, else connection_id. */
export function connectionFieldKey(step: Pick<CatalogStep, "form">): string {
  const byType = step.form.find((f) => f.type === "webhook_in");
  if (byType) return byType.key;
  const byKey = step.form.find((f) => /connection|hook/i.test(f.key));
  return byKey ? byKey.key : "connection_id";
}

/** What a connection field stores: the connection's id when the field is named for an id (connection_id), else its key. */
export function connectionValue(fieldKey: string, conn: { id: string; key: string }): string {
  return /(^|_)id$/i.test(fieldKey) ? conn.id : conn.key;
}

/** A new flow that starts when this inbound connection receives a call (no steps yet). */
export function webhookStartDefinition(step: CatalogStep, conn: { id: string; key: string }): FlowDefinition {
  const def = newFlowDefinition(step.step_key);
  const field = connectionFieldKey(step);
  return { ...def, start: { step_key: step.step_key, config: { ...defaultConfig(step.form), [field]: connectionValue(field, conn) } } };
}

/** A new flow whose one step calls this webhook connection (people are added by hand until a start is picked). */
export function webhookFlowDefinition(step: CatalogStep, webhookId: number | string): FlowDefinition {
  const def = emptyDefinition();
  const config = { ...defaultConfig(step.form), [webhookFieldKey(step)]: webhookId };
  return { ...def, nodes: [{ id: "n1", step_key: step.step_key, config, next: "n2" }, { id: "n2", step_key: END_STEP_KEY, config: {} }], entry: "n1" };
}
