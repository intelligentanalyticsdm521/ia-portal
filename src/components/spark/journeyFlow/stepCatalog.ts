// stepCatalog — THE ONE TABLE of journey steps the visual builder offers.
//
// Every row is a step type the LUMEN journey engine actually runs: the
// canonical names in CANONICAL_STEP_TYPES (LUMEN-API src/lib/automationRuntime.js
// line 152). The engine also accepts five aliases (add_tag, untag, move_stage,
// wait_n_days, task_call; line 143) and rewrites them into these canonical
// steps before it runs them, so an alias found on an older journey is shown as
// the canonical row it becomes (CANONICAL_OF) and never offered for new steps.
// test/journey-flow-catalog.test.mjs reads the engine file and fails if this
// table and the engine's list ever disagree.
//
// Each form field names the config key EXACTLY as the engine reads it (the
// line is beside each row). The form never shows a raw JSON box.
//
// Colors: the owning product's color from productTheme (SPARK for the
// messaging and contact steps, OLIVER for the call task), and the general
// Intelligent Analytics accent for steps no single product owns (timing,
// branches, goal, end).
//
// Required settings: each row's `required` rule is what the engine needs
// before the step does anything (the line it is read on is beside the row).
// The check (validate.ts) reads the rule from here, so the check and the
// engine stay one list.
import type { ComponentType } from "react";
import {
  Mail, MessageSquare, Clock, Tag, Tags, PencilLine, Gauge, MailOpen,
  Workflow, PhoneCall, Flag, CircleStop,
} from "lucide-react";
import { productColor, IA_ACCENT } from "../../../config/productTheme";

export type StepGroup = "Messages" | "Timing" | "Contact" | "Branches" | "Other";

/** The palette's groups, in the order they are shown. */
export const STEP_GROUPS: StepGroup[] = ["Messages", "Timing", "Contact", "Branches", "Other"];

/**
 * Where a field's choices come from. "static" uses `options`; the others are
 * lists the modal loads from the business's own SPARK data.
 */
export type FieldSource = "static" | "emailTemplates" | "smsTemplates" | "tags" | "sparkTasks";

export interface StepField {
  /** The config key the engine reads. A dot means nested: "when.equals" is cfg.when.equals. */
  key: string;
  label: string;
  kind: "number" | "text" | "textarea" | "select";
  source?: FieldSource;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  help?: string;
}

export interface StepCatalogEntry {
  type: string;
  /** What an owner reads on the card and in the palette. */
  label: string;
  /** One sentence for the palette. */
  description: string;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  /** The product this step belongs to; "ia" = no single product. */
  product: "spark" | "oliver" | "ia";
  color: string;
  group: StepGroup;
  /** True for the two branch types: they have a yes side and a no side. */
  forks: boolean;
  /** True when the journey stops here (nothing comes after). */
  ends: boolean;
  fields: StepField[];
  /** Config a new step of this type starts with. */
  defaults: Record<string, unknown>;
  /**
   * What the engine needs in this step's settings before it does anything.
   * `anyOf` lists groups of config keys: the step is ready when every key in
   * at least one group has a value (with `positive`, a number above 0).
   * Without it the engine skips the step, so the check refuses Switch on.
   * `message` finishes the sentence that starts with the step's name.
   */
  required?: { anyOf: string[][]; positive?: boolean; message: string };
}

/** The contact columns update_field may write (automationRuntime.js line 398). */
export const UPDATE_FIELD_COLUMNS: Array<{ value: string; label: string }> = [
  { value: "lifecycle_stage", label: "Stage" },
  { value: "first_name", label: "First name" },
  { value: "last_name", label: "Last name" },
  { value: "company", label: "Company" },
  { value: "title", label: "Job title" },
  { value: "source", label: "Source" },
  { value: "contact_intelligence_score", label: "Score" },
];

/** Contact fields a goal can compare (the goal case reads vars.contact[field], line 631). */
export const GOAL_FIELDS: Array<{ value: string; label: string }> = [
  { value: "lifecycle_stage", label: "Stage" },
  { value: "contact_intelligence_score", label: "Score" },
  { value: "company", label: "Company" },
  { value: "first_name", label: "First name" },
  { value: "last_name", label: "Last name" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
];

const spark = productColor("spark");
const oliver = productColor("oliver");
// Neutral steps use IA_ACCENT, which is the same orange as SPARK today; giving the general brand its own color is Brandon's call (left as is on 2026-10-13).

export const STEP_CATALOG: StepCatalogEntry[] = [
  {
    // send_email: automationRuntime.js 231 (template_key | template_id), 240 (subject && body_html), 247 (body_text)
    type: "send_email", label: "Send an email", description: "Email the contact, from a saved template or words you write here.",
    icon: Mail, product: "spark", color: spark, group: "Messages", forks: false, ends: false,
    fields: [
      { key: "template_key", label: "Email template", kind: "select", source: "emailTemplates", help: "Pick a saved template, or leave it empty and write the email below." },
      { key: "subject", label: "Subject", kind: "text", placeholder: "Welcome aboard" },
      { key: "body_html", label: "Message", kind: "textarea", placeholder: "Hi {{contact.first_name}}, ...", help: "Used when no template is picked. Both a subject and a message are needed." },
    ],
    defaults: {},
    // skipped "no template or subject/body": automationRuntime.js 231, 240, 250
    required: { anyOf: [["template_key"], ["template_id"], ["subject", "body_html"]], message: "needs a template, or both a subject and a message." },
  },
  {
    // send_sms: automationRuntime.js 270 (template_key | template_id), 284 (message)
    type: "send_sms", label: "Send a text", description: "Text the contact, from a saved template or words you write here.",
    icon: MessageSquare, product: "spark", color: spark, group: "Messages", forks: false, ends: false,
    fields: [
      { key: "template_key", label: "Text template", kind: "select", source: "smsTemplates", help: "Pick a saved template, or leave it empty and write the text below." },
      { key: "message", label: "Message", kind: "textarea", placeholder: "Hi {{contact.first_name}}, ..." },
    ],
    defaults: {},
    // skipped "no template or message": automationRuntime.js 270, 284
    required: { anyOf: [["template_key"], ["template_id"], ["message"]], message: "needs a template or a message." },
  },
  {
    // wait: addWait, automationRuntime.js 112 (minutes), 113 (hours), 114 (days)
    type: "wait", label: "Wait", description: "Pause before the next step.",
    icon: Clock, product: "ia", color: IA_ACCENT, group: "Timing", forks: false, ends: false,
    fields: [
      { key: "days", label: "Days", kind: "number" },
      { key: "hours", label: "Hours", kind: "number" },
      { key: "minutes", label: "Minutes", kind: "number" },
    ],
    defaults: { days: 1 },
    // addWait adds nothing when all three are empty or 0: automationRuntime.js 112-114
    required: { anyOf: [["days"], ["hours"], ["minutes"]], positive: true, message: "needs a number of days, hours or minutes above 0." },
  },
  {
    // tag: automationRuntime.js 320 (tag_name)
    type: "tag", label: "Add a tag", description: "Put a tag on the contact.",
    icon: Tag, product: "spark", color: spark, group: "Contact", forks: false, ends: false,
    fields: [{ key: "tag_name", label: "Tag", kind: "select", source: "tags", help: "Pick a tag, or type a new one; it is made the first time it is used." }],
    defaults: {},
    // skipped "no tag_name": automationRuntime.js 320
    required: { anyOf: [["tag_name"]], message: "needs a tag." },
  },
  {
    // remove_tag: automationRuntime.js 364 (tag_name)
    type: "remove_tag", label: "Remove a tag", description: "Take a tag off the contact.",
    icon: Tags, product: "spark", color: spark, group: "Contact", forks: false, ends: false,
    fields: [{ key: "tag_name", label: "Tag", kind: "select", source: "tags" }],
    defaults: {},
    // skipped "no tag_name": automationRuntime.js 364
    required: { anyOf: [["tag_name"]], message: "needs a tag." },
  },
  {
    // update_field: automationRuntime.js 393 (field), 398 (allowed columns), 404 (value)
    type: "update_field", label: "Update a field", description: "Set one field on the contact, such as their stage.",
    icon: PencilLine, product: "spark", color: spark, group: "Contact", forks: false, ends: false,
    fields: [
      { key: "field", label: "Field", kind: "select", source: "static", options: UPDATE_FIELD_COLUMNS },
      { key: "value", label: "New value", kind: "text" },
    ],
    defaults: { field: "lifecycle_stage" },
    // skipped "no field": automationRuntime.js 393
    required: { anyOf: [["field"]], message: "needs a field to change." },
  },
  {
    // branch_score: automationRuntime.js 413 (gte)
    type: "branch_score", label: "Branch on score", description: "Yes when the contact's score is at least the number you set.",
    icon: Gauge, product: "ia", color: IA_ACCENT, group: "Branches", forks: true, ends: false,
    fields: [{ key: "gte", label: "Score at least", kind: "number", help: "Yes when the score is this number or higher; no otherwise." }],
    defaults: { gte: 50 },
  },
  {
    // branch_email_opened: automationRuntime.js 416 (reads no config)
    type: "branch_email_opened", label: "Branch on email opened", description: "Yes when the contact has opened or clicked one of your emails.",
    icon: MailOpen, product: "ia", color: IA_ACCENT, group: "Branches", forks: true, ends: false,
    fields: [],
    defaults: {},
  },
  {
    // subautomation_call: automationRuntime.js 460 (task_id), 468 (task_name)
    type: "subautomation_call", label: "Run a sub-automation", description: "Run one of your saved SPARK tasks, then carry on.",
    icon: Workflow, product: "spark", color: spark, group: "Other", forks: false, ends: false,
    fields: [{ key: "task_id", label: "Saved task", kind: "select", source: "sparkTasks" }],
    defaults: {},
    // "task not found" without task_id or task_name: automationRuntime.js 460, 468, 478
    required: { anyOf: [["task_id"], ["task_name"]], message: "needs a saved task." },
  },
  {
    // crm_task_create: automationRuntime.js 558 (title), 561 (task_type), 562 (priority), 569 (due_in_days), 579 (body)
    // priority values: LUMEN db/migrations/058 line 96 (low, normal, high, urgent)
    type: "crm_task_create", label: "Create a call task", description: "Put a task on your team's list to call or follow up with the contact.",
    icon: PhoneCall, product: "oliver", color: oliver, group: "Other", forks: false, ends: false,
    fields: [
      { key: "title", label: "Task", kind: "text", placeholder: "Call to welcome them" },
      { key: "task_type", label: "Kind", kind: "select", source: "static", options: [
        { value: "call", label: "Call" }, { value: "follow_up", label: "Follow up" },
        { value: "email", label: "Email" }, { value: "meeting", label: "Meeting" },
      ] },
      { key: "due_in_days", label: "Due in (days)", kind: "number" },
      { key: "priority", label: "Priority", kind: "select", source: "static", options: [
        { value: "low", label: "Low" }, { value: "normal", label: "Normal" },
        { value: "high", label: "High" }, { value: "urgent", label: "Urgent" },
      ] },
      { key: "body", label: "Notes", kind: "textarea" },
    ],
    defaults: { task_type: "call", due_in_days: 1, priority: "normal" },
    // skipped "no title": automationRuntime.js 558
    required: { anyOf: [["title"]], message: "needs the task written." },
  },
  {
    // goal: automationRuntime.js 626 (when), 627 (when.contact_field), 628 (when.equals), 650 (name)
    type: "goal", label: "Goal reached", description: "Stop the journey for anyone who already matches, such as a stage of customer.",
    icon: Flag, product: "ia", color: IA_ACCENT, group: "Other", forks: false, ends: false,
    fields: [
      { key: "name", label: "Goal name", kind: "text", placeholder: "Became a customer" },
      { key: "when.contact_field", label: "When this field", kind: "select", source: "static", options: GOAL_FIELDS },
      { key: "when.equals", label: "Equals", kind: "text", help: "People who match leave the journey here; everyone else goes on to the next step." },
    ],
    defaults: { when: { contact_field: "lifecycle_stage", equals: "customer" } },
    // matches nobody without when.contact_field: automationRuntime.js 627-630
    required: { anyOf: [["when.contact_field", "when.equals"]], message: "needs a field and the value it should equal." },
  },
  {
    // end: automationRuntime.js 658 (reads no config)
    type: "end", label: "End", description: "The journey stops here.",
    icon: CircleStop, product: "ia", color: IA_ACCENT, group: "Other", forks: false, ends: true,
    fields: [],
    defaults: {},
  },
];

/** The engine's aliases (automationRuntime.js line 143), shown as the canonical step. */
export const CANONICAL_OF: Record<string, string> = {
  add_tag: "tag", untag: "remove_tag", move_stage: "update_field",
  wait_n_days: "wait", task_call: "subautomation_call",
};

const BY_TYPE = new Map(STEP_CATALOG.map((e) => [e.type, e]));

/**
 * An alias step as the canonical step + config the engine turns it into.
 * Mirrors normalizeStep (automationRuntime.js lines 180-200) so the form can
 * edit an older alias step with the canonical fields, and saving it stores
 * what the engine would run anyway.
 */
export function toCanonical(stepType: string, cfg: Record<string, unknown>): { stepType: string; config: Record<string, unknown> } {
  const t = String(stepType || "").trim();
  switch (t) {
    case "add_tag":
      return { stepType: "tag", config: { ...cfg, tag_name: cfg.tag_name || cfg.tag } };
    case "move_stage":
      return { stepType: "update_field", config: { ...cfg, field: "lifecycle_stage", value: cfg.stage ?? cfg.value } };
    case "wait_n_days": {
      const amount = Number(cfg.amount);
      const n = Number.isFinite(amount) && amount > 0 ? amount : 1;
      const unit = String(cfg.unit || "days").toLowerCase();
      if (unit === "hours") return { stepType: "wait", config: { ...cfg, hours: n } };
      if (unit === "weeks") return { stepType: "wait", config: { ...cfg, days: n * 7 } };
      return { stepType: "wait", config: { ...cfg, days: n } };
    }
    default:
      return { stepType: CANONICAL_OF[t] || t, config: cfg };
  }
}

/** The catalog row for a stored step type (aliases resolved), or null when unknown. */
export function catalogEntry(stepType: string | null | undefined): StepCatalogEntry | null {
  const t = String(stepType || "").trim();
  return BY_TYPE.get(t) || BY_TYPE.get(CANONICAL_OF[t] || "") || null;
}

/** Does this step have a yes side and a no side? */
export function isForkStep(stepType: string | null | undefined): boolean {
  return !!catalogEntry(stepType)?.forks;
}

/** Does the journey stop at this step? */
export function isEndStep(stepType: string | null | undefined): boolean {
  return !!catalogEntry(stepType)?.ends;
}

/** The catalog grouped for the palette, in STEP_GROUPS order. */
export function catalogByGroup(): Array<{ group: StepGroup; entries: StepCatalogEntry[] }> {
  return STEP_GROUPS.map((group) => ({ group, entries: STEP_CATALOG.filter((e) => e.group === group) }))
    .filter((g) => g.entries.length > 0);
}

/** A stored config (string, object or null) as an object. Never throws. */
export function parseStepConfig(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === "object") return { ...(raw as Record<string, unknown>) };
  if (typeof raw === "string") {
    try {
      const v = JSON.parse(raw);
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch { return {}; }
  }
  return {};
}

/** Read a dotted key ("when.equals") out of a config. */
export function readConfigKey(cfg: Record<string, unknown>, key: string): unknown {
  let cur: unknown = cfg;
  for (const part of key.split(".")) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** A copy of the config with a dotted key set. Empty strings remove the key. */
export function writeConfigKey(cfg: Record<string, unknown>, key: string, value: unknown): Record<string, unknown> {
  const parts = key.split(".");
  const out: Record<string, unknown> = { ...cfg };
  let cur = out;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    const next = cur[p] && typeof cur[p] === "object" ? { ...(cur[p] as Record<string, unknown>) } : {};
    cur[p] = next;
    cur = next;
  }
  const last = parts[parts.length - 1];
  if (value === "" || value === undefined || value === null) delete cur[last];
  else cur[last] = value;
  return out;
}

/**
 * The end of the sentence saying what a step still needs ("needs a tag."), or
 * null when its settings have what the engine needs. Reads the row's
 * `required` rule; an older alias step is read as the step the engine runs it
 * as, so `add_tag { tag }` counts as a tag.
 */
export function missingRequired(stepType: string, rawConfig: unknown): string | null {
  const rule = catalogEntry(stepType)?.required;
  if (!rule) return null;
  const cfg = toCanonical(stepType, parseStepConfig(rawConfig)).config;
  const filled = (key: string): boolean => {
    const v = readConfigKey(cfg, key);
    if (v === undefined || v === null) return false;
    if (rule.positive) return Number(v) > 0;
    return String(v).trim() !== "";
  };
  return rule.anyOf.some((group) => group.every(filled)) ? null : rule.message;
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** One line of the step's key setting, for the card: "7 days", the tag name, the subject. */
export function stepSummary(stepType: string, rawConfig: unknown): string {
  const t = catalogEntry(stepType)?.type || stepType;
  const c = parseStepConfig(rawConfig);
  const s = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
  switch (t) {
    case "send_email":
      if (s(c.template_key)) return `Template: ${s(c.template_key)}`;
      if (c.template_id != null) return `Template #${s(c.template_id)}`;
      return s(c.subject) ? `Subject: ${s(c.subject)}` : "No email chosen yet";
    case "send_sms":
      if (s(c.template_key)) return `Template: ${s(c.template_key)}`;
      if (c.template_id != null) return `Template #${s(c.template_id)}`;
      return s(c.message) ? s(c.message) : "No text written yet";
    case "wait": {
      // An alias (wait_n_days) stores amount + unit; show what it becomes.
      if (stepType === "wait_n_days") {
        const n = Number(c.amount) > 0 ? Number(c.amount) : 1;
        const unit = String(c.unit || "days").toLowerCase();
        return plural(n, unit === "hours" ? "hour" : unit === "weeks" ? "week" : "day");
      }
      const parts: string[] = [];
      if (Number(c.days)) parts.push(plural(Number(c.days), "day"));
      if (Number(c.hours)) parts.push(plural(Number(c.hours), "hour"));
      if (Number(c.minutes)) parts.push(plural(Number(c.minutes), "minute"));
      return parts.length ? parts.join(", ") : "No time set (goes straight on)";
    }
    case "tag":
    case "remove_tag": {
      const name = s(c.tag_name) || s(c.tag);
      return name || "No tag chosen yet";
    }
    case "update_field": {
      const field = stepType === "move_stage" ? "lifecycle_stage" : s(c.field);
      const value = stepType === "move_stage" ? s(c.stage ?? c.value) : s(c.value);
      if (!field) return "No field chosen yet";
      const label = UPDATE_FIELD_COLUMNS.find((f) => f.value === field)?.label || field;
      return `${label} = ${value || "(empty)"}`;
    }
    case "branch_score":
      return `Score at least ${Number(c.gte || 0)}`;
    case "branch_email_opened":
      return "Opened or clicked an email?";
    case "subautomation_call":
      if (c.task_id != null && s(c.task_id)) return `Task #${s(c.task_id)}`;
      return s(c.task_name) || "No task chosen yet";
    case "crm_task_create": {
      const title = s(c.title);
      if (!title) return "No task written yet";
      return c.due_in_days != null && s(c.due_in_days) ? `${title}, due in ${plural(Number(c.due_in_days), "day")}` : title;
    }
    case "goal": {
      const when = (c.when && typeof c.when === "object" ? c.when : {}) as Record<string, unknown>;
      if (!s(when.contact_field)) return s(c.name) || "No goal set yet";
      const label = GOAL_FIELDS.find((f) => f.value === s(when.contact_field))?.label || s(when.contact_field);
      return `${label} is ${s(when.equals) || "(empty)"}`;
    }
    case "end":
      return "The journey stops here";
    default:
      return `Unknown step "${stepType}"`;
  }
}
