// automaticWarning.ts - the warning shown whenever a person switches any IDA action from Ask me first to
// automatic (Brandon, 16 Nov 2026: "IDA AI can make mistakes. We always recommend reviewing before
// anything is posted or sent." with Keep reviewing / Turn on anyway, audit-logged), whichever writer
// does the work (an established AI provider or IDA's own).
//
// Every control that makes work go out without a person's yes asks components/ida/AutomaticWarning.tsx
// (useConfirmAutomatic) first: a job's How it works (hooks/useTeam.ts useJobWriter: the role banner, the
// job rows, The Responder, ARION reviews), ARION's setup panel, a workflow's Runs, What IDA may do (Always),
// and a flow's "Ask me before each day's emails go out". test/automatic-warning.test.mjs pins each one.
// Both answers are written to the Audit Log (platform-api POST /audit/log); Turn on anyway goes ahead only
// once its record is written.
//
// PURE (no React, no MSAL, no import.meta).

/** Brandon's words, 16 Nov 2026, word for word. */
export const AUTOMATIC_WARNING = "IDA AI can make mistakes. We always recommend reviewing before anything is posted or sent.";

export const AUTOMATIC_WORDS = Object.freeze({
  title: "Turn on automatic?",
  keep: "Keep reviewing",
  anyway: "Turn on anyway",
  /** The line naming what changes, under the warning. */
  what: (what: string) => `${what} will go out without waiting for your yes.`,
  /** After Keep reviewing: what the control says (nothing changed). */
  kept: "Nothing changed: it still asks you first.",
  /** Turn on anyway could not be recorded: nothing changes until it can be. */
  notRecorded: "We couldn't record this just now, so nothing changed. Try again.",
});

/** The Audit Log actions (platform.audit_log.action, at most 80 characters). */
export const AUDIT_ACTIONS = Object.freeze({
  anyway: "ida.automatic_warning.turn_on_anyway",
  keep: "ida.automatic_warning.keep_reviewing",
});

/** What a control is switching, for the warning and the record. */
export interface AutomaticChange {
  /** What goes out on its own, in the person's words: "ARION - Social", "New leads workflow", "Send emails". */
  what: string;
  /** Which kind of control (job, workflow, permission, flow_approval, setup). */
  kind: "job" | "workflow" | "permission" | "flow_approval" | "setup";
  /** The thing's own id (job key, workflow id, permission kind, flow id). */
  id?: string | null;
  /** Its product, for the Audit Log's product column. */
  product?: string | null;
}

/**
 * Does this change turn a piece of work automatic that was not? A job's write: the result is enabled AND
 * automatic, and before it was not both. PURE.
 */
export function jobGoesAutomatic(
  job: { enabled?: boolean | null; mode?: string | null } | null | undefined,
  patch: { enabled?: boolean; mode?: string },
): boolean {
  const was = !!job && job.enabled === true && job.mode === "automatic";
  const enabled = patch.enabled !== undefined ? patch.enabled : job?.enabled === true;
  const mode = patch.mode !== undefined ? patch.mode : job?.mode;
  return !was && enabled === true && mode === "automatic";
}

/** A two-way mode (review | automatic, ask | always): going to the automatic one from anything else. PURE. */
export function modeGoesAutomatic(from: string | null | undefined, to: string | null | undefined, automaticValue = "automatic"): boolean {
  return to === automaticValue && from !== automaticValue;
}

/** The Audit Log row for an answer. PURE. */
export function auditBody(change: AutomaticChange, answer: "anyway" | "keep", where: string | null = null) {
  return {
    product: String(change.product || "ida").slice(0, 20),
    action: AUDIT_ACTIONS[answer],
    entityType: change.kind,
    entityId: change.id ?? null,
    summary: answer === "anyway"
      ? `${change.what}: turned on automatic after the warning`
      : `${change.what}: kept on Ask me first after the warning`,
    metadata: { warning: AUTOMATIC_WARNING, answer, what: change.what, where },
  };
}
