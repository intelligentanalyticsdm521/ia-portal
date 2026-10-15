// doors.ts — OLIVER's roles, switched where they live
// (contract ARGUS employees phase 1 §0.1.4, §C.5; OLIVER's roles since 15 Oct).
//
// PURE (no React, no import.meta) so test/argus-team-lib reads the shapes.
//
// In phase 1 the three OLIVER jobs keep their own homes: the Quote-to-Cash and
// Field Ops switches in oliver.*_agent_tenant_config (the chaser flows'
// reminder steps read the Quote-to-Cash bit too, so moving it would send a
// second email about the same money), and the review ask. The agent page is
// a DOOR onto those homes: it reads and writes them with the routes they
// already answer. One store, two doors — never a second copy of the switch.
//
// The review ask (flow phase 3, 15 Oct 2026): it was the OLIVER automation rule
// review_request_after_job, and oliver-api's rule routes (/automations/rules,
// /automations/runs) were deleted with the rule engine. It is now the system
// flow oliver_review_request, owned by setting:oliver_rule:review_request_after_job;
// the door reads it with platform-api GET /me/flows/by-source and switches it
// with POST /me/flows/by-source/switch.
//
// The words for the knobs are the OLIVER Agents page's own, moved here when
// that page was deleted.

import type { AgentSettingsResponse, AgentSummary } from "../../agents/types";
import { NOT_ADMIN_WORDS, PLAN_PRICING_ROUTE, statusOfError, teamRefusal, type JobDoor, type JobView, type TeamLink } from "../../../lib/team";

export interface DoorKnob {
  field: string;
  label: string;
  hint?: string;
  type?: "number" | "text";
  min?: number;
  max?: number;
  suffix?: string;
  placeholder?: string;
}

/** The OLIVER Agents page's own words for each knob, moved unchanged. */
export const DOOR_KNOBS: Readonly<Record<"qtc" | "fieldops", DoorKnob[]>> = Object.freeze({
  qtc: [
    {
      field: "quote_followup_days",
      label: "Chase a quote after",
      hint: "How long to wait for an answer before it writes the first nudge.",
      min: 1, max: 90, suffix: "days",
    },
    {
      field: "dunning_days_csv",
      label: "Remind about an unpaid invoice after",
      hint: "Days past due, separated by commas. Three reminders at most.",
      type: "text", placeholder: "3,7,14", suffix: "days overdue",
    },
  ],
  fieldops: [
    {
      field: "confidence_percent",
      label: "Only name someone when it is at least",
      hint: "Below this it hands the job back to you instead of guessing.",
      min: 0, max: 100, suffix: "% sure",
    },
  ],
});

/**
 * platform-api GET /me/flows/by-source → data: the flow the rule's setting owns
 * (null: never switched on), when its last message went, and whether the
 * newest run missed since (from the flow's own History).
 */
export interface DoorSettingFlow {
  flow: { flow_id: string; name?: string | null; status: string; template_key?: string | null } | null;
  last_sent_at: string | null;
  last_miss_at: string | null;
}

/**
 * The OLIVER rule a door names -> the system flow template that replaced it
 * (oliver-api lib/systemFlows.js RULE_TEMPLATES, the one map). Only the rules a
 * door can name are here.
 */
export const RULE_DOOR_TEMPLATES: Readonly<Record<string, string>> = Object.freeze({
  review_request_after_job: "oliver_review_request",
});

/** The setting that owns a rule's flow (core.flow.source_ref). */
export const ruleDoorSource = (ruleKey: string): string => `setting:oliver_rule:${ruleKey}`;

/**
 * The doors a role took over with the jobs it absorbed (scope §2.1, 15 Oct):
 * OLIVER's Customer Outreach (oliver.outreach) absorbed the quote and invoice
 * follow-ups (its own door, Quote-to-Cash) AND the review asks, whose switch
 * is the review ask's flow. platform-api's door_json names only the first, so
 * the card adds the second here. Keyed by the NEW role key only: a server
 * still on the old keys sends oliver.review_asks as its own row, which already
 * carries that door, so nothing is shown twice.
 */
export const ABSORBED_DOORS: Readonly<Record<string, ReadonlyArray<JobDoor>>> = Object.freeze({
  "oliver.outreach": Object.freeze([{ kind: "oliver_rule", rule_key: "review_request_after_job" }]) as ReadonlyArray<JobDoor>,
});

/** One door's identity (its home): "oliver_agent:qtc", "oliver_rule:review_request_after_job". */
export function doorId(door: JobDoor): string {
  return door.kind === "oliver_agent" ? `oliver_agent:${door.section || ""}` : `oliver_rule:${door.rule_key || ""}`;
}

/**
 * Every door one role's card shows, each once: the server's list (doors), else
 * its one door, then the doors of the jobs it absorbed. A role with no door of
 * its own has none.
 */
export function roleDoors(job: Pick<JobView, "job_key" | "door"> & { doors?: JobDoor[] | null }): JobDoor[] {
  const own: JobDoor[] = Array.isArray(job.doors) && job.doors.length ? job.doors : job.door ? [job.door] : [];
  if (!own.length) return [];
  const out: JobDoor[] = [];
  const seen = new Set<string>();
  for (const d of [...own, ...(ABSORBED_DOORS[job.job_key] || [])]) {
    const id = doorId(d);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(d);
  }
  return out;
}

/** The name of one part of a role with several doors (the card shows each with its own switch). */
const DOOR_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "oliver_agent:qtc": "Quote and invoice follow-ups",
  "oliver_agent:fieldops": "Who takes each job",
  "oliver_rule:review_request_after_job": "Review asks after a job",
});
export function doorLabel(door: JobDoor): string {
  return DOOR_LABELS[doorId(door)] || "This part";
}

export interface DoorState {
  /** null = we could not read the home, so the switch is not shown as off. */
  enabled: boolean | null;
  knobs: DoorKnob[];
  values: Record<string, number | string | boolean | null>;
  paused: boolean;
  pausedReason: string | null;
  haltedAt: string | null;
  /** The last run that actually sent (status success). */
  lastSentAt: string | null;
  /** The newest run, when it did NOT send (skipped or failed): said as such, never as "Last sent". */
  lastMissAt: string | null;
}

/** The read paths a door needs, by kind: oliver-api for an agent, platform-api for a rule's flow. */
export function doorReads(door: JobDoor): string[] {
  if (door.kind === "oliver_agent") return ["/agents/settings"];
  return [`/me/flows/by-source?source_ref=${encodeURIComponent(ruleDoorSource(door.rule_key || ""))}`];
}

/** What the door's home says, in the shape a job row shows. */
export function doorState(
  door: JobDoor,
  agents: AgentSettingsResponse | null,
  ruleFlow: DoorSettingFlow | null,
): DoorState {
  if (door.kind === "oliver_agent") {
    const a: AgentSummary | undefined = agents?.agents?.find((x) => x.key === door.section);
    return {
      enabled: a ? !!a.enabled : null,
      knobs: door.section ? [...DOOR_KNOBS[door.section]] : [],
      values: a?.settings ? { ...a.settings } : {},
      paused: !!a?.paused,
      pausedReason: a?.paused_reason || null,
      haltedAt: a?.halted_at || null,
      lastSentAt: null,
      lastMissAt: null,
    };
  }
  // Read: on when its flow is switched on; a flow never made, or paused, is off.
  // Not read: null, never shown as off.
  return {
    enabled: ruleFlow ? ruleFlow.flow?.status === "active" : null,
    knobs: [],
    values: {},
    paused: false,
    pausedReason: null,
    haltedAt: null,
    lastSentAt: ruleFlow?.last_sent_at || null,
    lastMissAt: ruleFlow?.last_miss_at || null,
  };
}

export type DoorChange =
  | { enabled: boolean }
  | { knob: { field: string; value: number | string } }
  | { resume: true };

/**
 * The one write a door makes, with the route its home already answers.
 * null when that home has no such control (a rule has only its switch) — the
 * caller sends nothing, rather than a write that means something else.
 */
export function doorWrite(door: JobDoor, change: DoorChange): { method: "PUT" | "POST"; path: string; body: Record<string, unknown> } | null {
  if (door.kind === "oliver_agent") {
    // No section, no write: a guessed section would switch some other job.
    if (door.section !== "qtc" && door.section !== "fieldops") return null;
    const section = door.section;
    let patch: Record<string, unknown>;
    if ("enabled" in change) patch = { enabled: change.enabled };
    else if ("knob" in change) patch = { [change.knob.field]: change.knob.value };
    else patch = { paused: false };
    return { method: "PUT", path: "/agents/settings", body: { [section]: patch } };
  }
  if (!("enabled" in change) || !door.rule_key) return null;
  const template = RULE_DOOR_TEMPLATES[door.rule_key];
  // A rule no flow replaces has no switch to write (never a guessed template).
  if (!template) return null;
  return { method: "POST", path: "/me/flows/by-source/switch", body: { source_ref: ruleDoorSource(door.rule_key), template_key: template, on: change.enabled } };
}

/** Where a door's switch lives, for the refusal sentence ("switched where it lives"). */
export function doorPlace(door: JobDoor): string {
  if (door.kind === "oliver_rule") return "OLIVER → Workflow & Automations → Workflows";
  return "ARGUS → Agents → OLIVER";
}

/**
 * What a door's row shows in place of, or beside, its switch (fails closed):
 *   locked  the business doesn't have the product, or its plan doesn't cover
 *           the job: the plain sentence and its link, no switch to press on
 *   unread  the home could not be read: say so, and show no switch
 *   switch  the switch; `canSwitchOn` false keeps an on-but-no-longer-allowed
 *           job switchable OFF only, with the plan sentence beside it
 */
export type DoorRowView =
  | { control: "locked"; words: string; link?: TeamLink }
  | { control: "unread"; words: string }
  | { control: "switch"; canSwitchOn: boolean; gate: { words: string; link?: TeamLink } | null };

export function doorRowView(
  job: Pick<JobView, "display_name" | "available">,
  state: Pick<DoorState, "enabled">,
  notOwnedWords: string | null,
): DoorRowView {
  if (notOwnedWords) return { control: "locked", words: notOwnedWords, link: { label: "Plan & Pricing", to: PLAN_PRICING_ROUTE } };
  const gate = job.available || { ok: false, decided: false };
  const refused = gate.decided === true && gate.ok === false;
  const gateLine = refused ? { words: (gate.words || "").trim() || "Your plan doesn't include this job yet.", link: gate.link } : null;
  if (state.enabled === null) {
    return { control: "unread", words: `We couldn't read whether ${job.display_name} is on just now. Open the page again to retry.` };
  }
  if (refused && state.enabled !== true) return { control: "locked", words: gateLine!.words, link: gateLine!.link };
  return { control: "switch", canSwitchOn: !refused, gate: gateLine };
}

/** OLIVER's codes for "your plan doesn't include this" (oliverApi maps three of them to tier_gate; automations answers tier_not_met). */
const TIER_CODES = /^(feature_not_in_plan|tier_not_met|tier_gate|tier_required|tier_upgrade_required|feature_not_available)$/;

/**
 * A refused door write, as a plain sentence (§0.3): a plan refusal says the
 * job's own plan sentence (never "Automation rule 'x' requires pro tier"),
 * anything else goes through the same refusal words as a team switch.
 */
export function doorRefusalWords(err: unknown, job: Pick<JobView, "available">): string {
  const e = (err && typeof err === "object" ? err : {}) as { type?: unknown; code?: unknown; body?: { error?: unknown } };
  const code = String(e.type ?? e.code ?? e.body?.error ?? "");
  if (TIER_CODES.test(code)) {
    const w = (job.available?.words || "").trim();
    return w || "Your plan doesn't include this job yet, so nothing changed. See Plan & Pricing.";
  }
  if (statusOfError(err) === 403) return NOT_ADMIN_WORDS;
  return teamRefusal(err);
}
