// oliverRules - the pure half of OLIVER -> Workflow & Automations -> Workflows
// -> Rules and Message templates (process-flow phase 2 fix, 15 Oct 2026).
//
// OLIVER's rule library (oliver.automation_rule, run by oliver-api
// lib/automationDispatcher.js emit()) still sends booking and invoice
// confirmations, assigns crews, makes invoices when a job is finished and asks
// for reviews. Until phase 3 turns each rule into a template flow, its switch,
// its runs and its messages need a screen. The routes (oliver-api
// routes/automations.js, business admins only):
//   GET    /automations/rules                       the switches
//   PATCH  /automations/rules/:key   { is_enabled } switch one on or off
//   POST   /automations/rules/:key/test-fire        run it once with sample details
//   GET    /automations/runs?limit=100              what fired
//   GET    /automations/templates                   the messages
//   PATCH  /automations/templates/:key/:channel     save this business's wording
//   DELETE /automations/templates/:key/:channel     put back the standard wording
import { valueWords } from "./flowDefinition";

export interface AutomationRule {
  key: string;
  name: string;
  description?: string | null;
  category: string;
  trigger_event: string;
  action_type: string;
  /** The catalog key this rule needs, or null when OLIVER is enough. */
  feature?: string | null;
  /** oliver-api's answer for that key: false = not in the plan, null = undecided, true = included. */
  in_plan?: boolean | null;
  /** What to buy, in the catalog's words, when in_plan is false. */
  needs?: string | null;
  is_system?: boolean;
  is_enabled: boolean;
  effective_params?: Record<string, unknown> | null;
  tenant_overrides_params?: boolean;
}

export interface MessageTemplate {
  key: string;
  channel: "email" | "sms" | "push";
  system_subject?: string | null;
  system_body?: string;
  effective_subject?: string | null;
  effective_body: string;
  tenant_customized: boolean;
  tenant_updated_at?: string | null;
}

export interface RuleRun {
  run_id: string;
  rule_key: string;
  trigger_event: string;
  entity_type?: string | null;
  entity_id?: string | null;
  status: "success" | "failed" | "skipped";
  skip_reason?: string | null;
  error_message?: string | null;
  fired_at: string;
}

/** A list from oliver-api: a bare array, or { data: [...] } when the client did not unwrap it. */
export function listFrom<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === "object" && Array.isArray((body as { data?: unknown }).data)) return (body as { data: T[] }).data;
  return [];
}

/** The rule library's groups, in the order a business reads them. */
export const RULE_CATEGORIES: Array<{ key: string; label: string }> = [
  { key: "customer_comms", label: "Customer messages" },
  { key: "billing", label: "Billing and payments" },
  { key: "orchestration", label: "Jobs and crews" },
  { key: "lifecycle", label: "Customer stages" },
];

/**
 * The rules grouped for the screen: the known groups first, in order, then
 * any group the library adds later under its own name. A rule is never
 * dropped for being in a group this screen does not know.
 */
export function groupRules(rules: AutomationRule[]): Array<{ key: string; label: string; rules: AutomationRule[] }> {
  const by = new Map<string, AutomationRule[]>();
  for (const r of rules) {
    const k = r.category || "other";
    if (!by.has(k)) by.set(k, []);
    by.get(k)!.push(r);
  }
  const out: Array<{ key: string; label: string; rules: AutomationRule[] }> = [];
  for (const c of RULE_CATEGORIES) {
    const list = by.get(c.key);
    if (list?.length) out.push({ ...c, rules: list });
    by.delete(c.key);
  }
  for (const [k, list] of by) out.push({ key: k, label: valueWords(k) || "Other", rules: list });
  return out;
}

/**
 * Is this rule locked by the plan? Only a decided "not in the plan" locks
 * (undecided is not a refusal). The words name the catalog's needs, never a
 * tier written here.
 */
export function ruleLock(rule: Pick<AutomationRule, "in_plan" | "needs">): { locked: boolean; needs: string } {
  return { locked: rule.in_plan === false, needs: (rule.needs || "").trim() || "a higher plan" };
}

/**
 * Can the switch move to `next`? A locked rule can always be switched off,
 * never on (oliver-api refuses that PATCH too).
 */
export function canSwitch(rule: Pick<AutomationRule, "in_plan" | "needs">, next: boolean): boolean {
  return !(ruleLock(rule).locked && next);
}

/** "booking.confirmed" -> "Booking confirmed". */
export function eventWords(event: string): string {
  return valueWords(String(event || "").replace(/\./g, " "));
}

/** What a rule does, from its action code: "send_email_customer" -> "Sends an email". */
export function actionWords(action: string): string {
  const a = String(action || "");
  if (a.startsWith("send_email")) return "Sends an email";
  if (a.startsWith("send_sms")) return "Sends a text";
  if (a.startsWith("send_push")) return "Sends a phone notification";
  return valueWords(a);
}

/** A run's status in plain words. */
export function runStatusWords(status: string): string {
  return status === "success" ? "Done" : status === "failed" ? "Failed" : status === "skipped" ? "Skipped" : valueWords(status);
}

/** One run's second line: what started it and, when it did not go through, why. */
export function runDetailWords(run: RuleRun): string {
  const parts = [eventWords(run.trigger_event)];
  if (run.entity_type) parts.push(valueWords(run.entity_type));
  if (run.skip_reason) parts.push(`skipped: ${valueWords(run.skip_reason)}`);
  if (run.error_message) parts.push(run.error_message.slice(0, 120));
  return parts.join(" · ");
}

/** The rule's name for a run row, from the rule list when it is loaded. */
export function ruleNameFor(rules: AutomationRule[], key: string): string {
  return rules.find((r) => r.key === key)?.name || valueWords(key);
}

/** The template's name on screen: "booking_confirmed" -> "Booking confirmed". */
export function templateName(key: string): string {
  return valueWords(String(key || "").replace(/\./g, " "));
}

/** The channel in plain words. */
export function channelWords(channel: string): string {
  return channel === "email" ? "Email" : channel === "sms" ? "Text" : channel === "push" ? "Phone notification" : valueWords(channel);
}

/** The sample details a test fire sends in place of a real booking or invoice. */
export const TEST_FIRE_SAMPLE: Record<string, string> = {
  customer_first: "Test", customer_name: "Test Customer",
  business_name: "Your Business", service_name: "Test Service",
  amount: "$100", invoice_number: "INV-99999",
  job_date: "Tomorrow", job_time: "10:00 AM",
  plan_name: "Test Plan", renewal_date: "next week",
};

/** The merge fields a message can use. */
export const MERGE_FIELDS = ["customer_first", "business_name", "amount", "invoice_number", "service_name", "job_date", "job_time"];
