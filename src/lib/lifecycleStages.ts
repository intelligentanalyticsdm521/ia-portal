// lib/lifecycleStages.ts — the customer lifecycle's words, for every screen.
//
// Brandon, 20 Oct 2026: "the default should be Lead > Prospect > Customer >
// Past Customer > Re-engaged Customer ... Then a moderate one where we have
// qualified prospect, proposal sent, etc. then the detailed, or advanced.
// Call them basic, moderate, advanced."
//
// The codes are the ones LUMEN's one stage writer takes (lib/lifecycleTransitions
// STAGE_LABELS and PRESET_STAGES are the same lists); a screen shows these
// words, never a code.

export type LifecyclePreset = "basic" | "moderate" | "advanced";

export const PRESETS: LifecyclePreset[] = ["basic", "moderate", "advanced"];

export const PRESET_LABELS: Record<LifecyclePreset, string> = { basic: "Basic", moderate: "Moderate", advanced: "Advanced" };

export const STAGE_LABELS: Record<string, string> = {
  lead: "Lead",
  engaged_prospect: "Engaged prospect",
  prospect: "Prospect",
  qualified_prospect: "Qualified prospect",
  proposal_sent: "Proposal sent",
  proposal_lapsed: "Proposal lapsed",
  negotiation: "Negotiation",
  active_customer: "Customer",
  past_customer: "Past customer",
  repeat_customer: "Re-engaged customer",
  disqualified: "Disqualified",
};

export const PRESET_STAGES: Record<LifecyclePreset, string[]> = {
  basic: ["lead", "prospect", "active_customer", "past_customer", "repeat_customer"],
  moderate: ["lead", "prospect", "qualified_prospect", "proposal_sent", "active_customer", "past_customer", "repeat_customer"],
  advanced: [
    "lead", "engaged_prospect", "qualified_prospect", "prospect", "proposal_sent",
    "proposal_lapsed", "negotiation", "active_customer", "past_customer",
    "repeat_customer", "disqualified",
  ],
};

/**
 * A Lead Inbox lead's stage as a stage code (20 Oct 2026: a person still in
 * the Lead Inbox has a stage too). Nothing, or a word that is not a stage,
 * reads as Lead; the Lead Inbox's old words read as the stage they mean (LUMEN
 * lifecycleTransitions.leadStageOf is the same rule). PURE.
 */
export const OLD_LEAD_WORDS: Record<string, string> = {
  new: "lead", contacted: "lead", qualified: "qualified_prospect", customer: "active_customer", lost: "disqualified",
};
export function leadStageOf(raw: string | null | undefined): string {
  const v = String(raw ?? "").trim().toLowerCase();
  if (!v) return "lead";
  if (STAGE_LABELS[v]) return v;
  return OLD_LEAD_WORDS[v] || "lead";
}

/** "Prospect: 16 people (12 in your Lead Inbox, 4 in contacts)": the counts for one stage, in words. PURE. */
export function stageCountWords(stage: string, counts: { counts?: Record<string, number>; inbox_counts?: Record<string, number>; contact_counts?: Record<string, number> }): string {
  const total = Number(counts.counts?.[stage]) || 0;
  const inbox = Number(counts.inbox_counts?.[stage]) || 0;
  // The page's total is contacts + Lead Inbox (LUMEN settingsView), so the rest are in contacts.
  const contacts = Math.max(0, total - inbox);
  const people = `${total} ${total === 1 ? "person" : "people"}`;
  if (!inbox) return `${people} now`;
  return `${people} now (${inbox} in your Lead Inbox, ${contacts} in contacts)`;
}

/** A stage in words ("Re-engaged customer"); an unknown code with its underscores as spaces. PURE. */
export function stageLabel(code: string | null | undefined): string {
  const c = String(code || "");
  if (!c) return "No lifecycle status yet";
  return STAGE_LABELS[c] || c.replace(/_/g, " ");
}

/** Any stored preset name (basic, simplified, simple, moderate, detailed, advanced) as Basic / Moderate / Advanced. PURE. */
export function presetOf(raw: string | null | undefined): LifecyclePreset {
  const v = String(raw || "").toLowerCase();
  if (v === "detailed" || v === "advanced") return "advanced";
  if (v === "moderate") return "moderate";
  return "basic";
}

export function presetLabel(raw: string | null | undefined): string {
  return PRESET_LABELS[presetOf(raw)];
}

/** The automatic rules a business can switch (LUMEN lifecycleTransitions RULE_KEYS). */
export type LifecycleRule =
  | "inquiry_prospect" | "accepted_customer" | "reengaged" | "past_customer_sweep"
  | "booked" | "proposal_sent" | "negotiation" | "proposal_lapsed";

export const RULE_KEYS: LifecycleRule[] = [
  "inquiry_prospect", "accepted_customer", "reengaged", "past_customer_sweep", "booked", "proposal_sent", "negotiation", "proposal_lapsed",
];

/**
 * What puts someone on each stage, for one ladder: the stage, then its lines.
 * A line with a `rule` has a switch; `days` marks the Past customer line's
 * day count; `booking` marks OLIVER's "A booking is confirmed" line (its own
 * setting, OLIVER's qualify_trigger). PURE.
 */
export interface StageRuleLine { text: string; rule?: LifecycleRule; days?: true; booking?: true }

export function stageRules(preset: LifecyclePreset): Array<{ stage: string; label: string; lines: StageRuleLine[] }> {
  const prospectStage = preset === "basic" ? "prospect" : "qualified_prospect";
  const bookedTo = stageLabel(prospectStage);
  const lines: Record<string, StageRuleLine[]> = {
    lead: [{ text: "You add someone yourself (from a business card, or typed in), or they come from Lead Gen. They wait in your Lead Inbox until you move them to your contacts." }],
    engaged_prospect: [{ text: "You move people here yourself, or a workflow's Modify lifecycle step does." }],
    prospect: [
      { text: "A website form, inquiry, website chat or intake comes in: Prospect, in your Lead Inbox. They count toward your Lead Inbox, not your contacts, until you move them.", rule: "inquiry_prospect" },
      ...(preset === "basic" ? [
        { text: `A call on your Call list is marked Booked: ${bookedTo}.`, rule: "booked" as LifecycleRule },
        { text: `A booking is confirmed (OLIVER): ${bookedTo}.`, booking: true as const },
      ] : []),
    ],
    qualified_prospect: [
      { text: `A call on your Call list is marked Booked: ${bookedTo}.`, rule: "booked" },
      { text: `A booking is confirmed (OLIVER): ${bookedTo}.`, booking: true },
      { text: "Or a workflow's Modify lifecycle step puts them here." },
    ],
    proposal_sent: [{ text: "A proposal is sent to them: Proposal sent.", rule: "proposal_sent" }],
    proposal_lapsed: [{ text: "A sent proposal passes its date with no answer: Proposal lapsed.", rule: "proposal_lapsed" }],
    negotiation: [{ text: "A revised proposal is sent to them: Negotiation.", rule: "negotiation" }],
    active_customer: [{ text: "A quote or proposal is accepted, or a subscription or job starts: Customer. A first payment counts too.", rule: "accepted_customer" }],
    past_customer: [{ text: "No subscription, accepted quote or proposal, or job for", rule: "past_customer_sweep", days: true }],
    repeat_customer: [{ text: "A Past customer accepts a quote or proposal again, or starts a subscription or job: Re-engaged customer. Switched off, they go back to Customer.", rule: "reengaged" }],
    disqualified: [{ text: "You move people here yourself, or a workflow's Modify lifecycle step does." }],
  };
  return PRESET_STAGES[preset].map((stage) => ({ stage, label: stageLabel(stage), lines: lines[stage] || [] }));
}

/** SPARK -> Settings -> Customer lifecycle's settings (LUMEN GET/PUT /api/v1/lifecycle/settings). */
export interface LifecycleSettings {
  preset: LifecyclePreset;
  past_customer_days: number;
  rules: Record<LifecycleRule, boolean>;
  counts: Record<string, number>;
  /** 20 Oct 2026: the people still in the Lead Inbox at each stage, and those in contacts. */
  inbox_counts: Record<string, number>;
  contact_counts: Record<string, number>;
  kept_off_ladder: number;
  days_min: number;
  days_max: number;
}

/** The settings a screen sent back, read safely. PURE. */
export function readSettings(raw: unknown): LifecycleSettings {
  const d = (raw && typeof raw === "object" ? (raw as { data?: unknown }).data ?? raw : {}) as Record<string, unknown>;
  const rules = {} as Record<LifecycleRule, boolean>;
  const r = (d.rules && typeof d.rules === "object" ? d.rules : {}) as Record<string, unknown>;
  for (const k of RULE_KEYS) rules[k] = r[k] !== false;
  const n = Number(d.past_customer_days);
  return {
    preset: presetOf(String(d.preset || "basic")),
    past_customer_days: Number.isInteger(n) ? n : 180,
    rules,
    counts: (d.counts && typeof d.counts === "object" ? d.counts : {}) as Record<string, number>,
    inbox_counts: (d.inbox_counts && typeof d.inbox_counts === "object" ? d.inbox_counts : {}) as Record<string, number>,
    contact_counts: (d.contact_counts && typeof d.contact_counts === "object" ? d.contact_counts : (d.counts && typeof d.counts === "object" ? d.counts : {})) as Record<string, number>,
    kept_off_ladder: Number(d.kept_off_ladder) || 0,
    days_min: Number(d.days_min) || 30,
    days_max: Number(d.days_max) || 365,
  };
}

/** How many people a ladder would leave on a stage it does not show (they keep it). PURE. */
export function keptOff(preset: LifecyclePreset, counts: Record<string, number>): number {
  const ladder = PRESET_STAGES[preset];
  return Object.entries(counts).filter(([st]) => !ladder.includes(st)).reduce((n, [, c]) => n + (Number(c) || 0), 0);
}
