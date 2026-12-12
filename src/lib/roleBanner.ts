// roleBanner — the top banner card of a role's page (SCOPE_ARGUS_NAVIGATION_2026-10-31
// v2, approved 31 Oct 2026). Brandon: "I'd suggest we also bring in the
// settings and allow them to add the process document, or answer a few
// questions, as well as turning on the ask me or automatic or off, similar to
// what you have now but just like a top banner card."
//
//   How it works                 Off | Ask me first | Automatic
//   How it learns your business  Add your process document | Answer a few questions,
//                                and where its Playbook came from
//   When it writes               the schedule, the next run and what it writes, Schedule
//
// How it works is the role's existing switch and mode, in one control: the
// same write (PUT /me/team/jobs/:role { enabled?, mode? }, hooks/useTeam.ts
// useJobWriter) and the same rules (lib/team.ts jobRowState): Automatic only
// where the role allows it and the plan does (it needs the Business plan), no
// switch-on the plan refuses, and a role that always asks never shows Automatic.
//
// PURE: no React, no MSAL, no import.meta (test/argus-role-page.test.mjs).
import { jobRowState, shownMode, NEEDS_BUSINESS_WORDS, AUTOMATIC_NEEDS_BUSINESS_WORDS, type JobMode, type JobView } from "./team";
import { DOC_SOURCE_WORDS, readsPlaybook } from "./agentKnowledge";
import { planNeedsSetup as planWordsNeedSetup } from "./planNeedsSetup";

export type HowItWorks = "off" | "ask" | "automatic";

export const HOW_WORDS: Readonly<Record<HowItWorks, string>> = Object.freeze({
  off: "Off",
  ask: "Ask me first",
  automatic: "Automatic",
});

export const BANNER_WORDS = Object.freeze({
  how: "How it works",
  learns: "How it learns your business",
  when: "When it writes",
  addDocument: "Add your process document",
  answerQuestions: "Answer a few questions",
  // IDA runs your social media (approved 16 Nov 2026, question 1): the plan chat in Ask IDA, a third way in.
  talkWithIda: "Talk it through with IDA",
  schedule: "Schedule",
  writeNow: "Write now",
  runNow: "Run it now",
  nextRun: "Next run",
  writes: "What it writes",
  noSetupYet: "Setting it up from your own process document comes later for this role. Until then it works from its standard Playbook.",
  researchIsChat: "Research works inside Ask IDA: ask there, and it answers with its sources.",
  openChat: "Open Ask IDA",
});

export interface HowChoice { value: HowItWorks; label: string; disabled: boolean; why: string | null }

export interface HowState {
  /** switch: the three choices · door: the switch where it lives · none: words only */
  control: "switch" | "door" | "none";
  current: HowItWorks;
  choices: HowChoice[];
  /** Words in place of the control (not built yet, locked), or under it. */
  lockLine: string | null;
  gateLine: { words: string; link?: { label: string; to: string } } | null;
  modeLine: string | null;
  automaticLine: { words: string; link?: { label: string; to: string } } | null;
  problemLine: string | null;
  paused: boolean;
}

type BannerJob = Pick<JobView, "state" | "setting_home" | "mode_rule" | "lock_words" | "on_team" | "enabled" | "available" | "automatic" | "problem" | "mode">;

/** What How it works shows, from the role's view and the plan's answer (lib/team.ts jobRowState). */
export function howItWorks(job: BannerJob, planAutomatic: boolean | null = null): HowState {
  const st = jobRowState(job, planAutomatic);
  const current: HowItWorks = job.enabled !== true ? "off" : shownMode(job) === "automatic" ? "automatic" : "ask";
  const base = {
    control: st.control, current, lockLine: st.lockLine, gateLine: st.gateLine, modeLine: st.modeLine,
    automaticLine: st.automaticLine, problemLine: st.problemLine, paused: st.paused,
  };
  if (st.control !== "switch") return { ...base, choices: [] };
  const cantOn = st.switchLocked ? (st.gateLine?.words || null) : null;
  const choices: HowChoice[] = [
    { value: "off", label: HOW_WORDS.off, disabled: false, why: null },
    { value: "ask", label: HOW_WORDS.ask, disabled: !!cantOn && current === "off", why: current === "off" ? cantOn : null },
  ];
  // A role that always asks never shows Automatic (lib/team.ts jobRowState, M19).
  if (st.modeControl) {
    const blocked = st.automaticLine
      ? (st.automaticLine.words === AUTOMATIC_NEEDS_BUSINESS_WORDS ? NEEDS_BUSINESS_WORDS : st.automaticLine.words)
      : (cantOn && current === "off" ? cantOn : null);
    choices.push({ value: "automatic", label: HOW_WORDS.automatic, disabled: !!blocked, why: blocked });
  }
  return { ...base, choices };
}

/**
 * The one write a choice makes (PUT /me/team/jobs/:role), or null when the
 * role is already that way. Off switches it off and leaves its mode; Ask me
 * first and Automatic switch it on (when it is off) and set the mode, in one save.
 */
export function howPatch(job: Pick<JobView, "enabled" | "mode" | "mode_rule">, choice: HowItWorks): { enabled?: boolean; mode?: JobMode } | null {
  const on = job.enabled === true;
  if (choice === "off") return on ? { enabled: false } : null;
  const want: JobMode = choice === "automatic" ? "automatic" : "review";
  const mode = shownMode(job);
  const patch: { enabled?: boolean; mode?: JobMode } = {};
  if (!on) patch.enabled = true;
  if (mode !== want) patch.mode = want;
  return Object.keys(patch).length ? patch : null;
}

/**
 * Whether the banner's How it learns your business offers Add your process
 * document | Answer a few questions: every role whose agent reads its written
 * Playbook before it works (lib/agentKnowledge.ts PLAYBOOK_READERS), unless
 * the business does not have the product or the agent is coming soon. Any
 * other role says its setup comes later (BANNER_WORDS.noSetupYet). PURE.
 */
export function offersSetup(roleKey: string | null | undefined, standing: string | null | undefined): boolean {
  return readsPlaybook(roleKey) && standing !== "not_owned" && standing !== "coming_soon";
}

/**
 * The plan was refused because this role has no Playbook yet (ARION 409 NO_PLAYBOOK from Plan next month, or
 * arion_not_set_up from IDA's month plan). D-ARION-SOCIAL-PLAN-SETUP-POINTER (DEV 10 Dec 2026): the refusal said "Set
 * up ARION at the top of this page" and the page had no control by that name, so the Plan tab now puts Set up ARION
 * right under the message. PURE (duck-typed on ArionApiError's status and body).
 */
export function planNeedsSetup(err: unknown): boolean {
  // A message already in words (D-SOCIAL-PLAN-NEXT-MONTH-DEAD-END, 12 Dec 2026) is read by its words.
  if (typeof err === "string") return planWordsNeedSetup(err);
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: unknown; body?: unknown };
  if (e.status !== 409) return false;
  const inner = e.body && typeof e.body === "object" ? (e.body as { error?: unknown }).error : null;
  const code = inner && typeof inner === "object" ? (inner as { code?: unknown }).code : inner;
  return typeof code === "string" && /^(no_playbook|arion_not_set_up)$/i.test(code);
}

/** The Plan tab's words when the role is not set up (planNeedsSetup), and its button. PURE. */
export const PLAN_SETUP_WORDS = Object.freeze({
  line: (roleName: string) => `${roleName} isn't set up yet: it has no Playbook, your way of working that the plan follows. Nothing was planned.`,
  how: "Set it up by answering a few questions, then press Plan next month again.",
  button: "Set up ARION",
});

/** The setup source line ("Playbook version 4, from your document, Oct 28, 2026"), in lib/agentKnowledge.ts's words. */
export function setupLine(active: { version: number | null; source: string | null; created_at: string | null } | null): string | null {
  if (!active) return null;
  const parts: string[] = [];
  parts.push(active.version != null ? `Playbook version ${active.version}` : "Playbook in use");
  if (active.source) parts.push(DOC_SOURCE_WORDS[active.source] || active.source);
  const d = active.created_at ? new Date(active.created_at) : null;
  if (d && !Number.isNaN(d.getTime())) parts.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
  return parts.join(", ");
}

/**
 * The Plan tab of a role that does not plan a month ahead (every role but
 * ARION's Blog and Social): what starts its work, in the banner's When it
 * writes words (lib/roleSchedule.ts whenItWrites), and Research's chat line. PURE.
 */
export function planTabWords(roleName: string, when: { scheduled: boolean; schedule: string }, isChat = false): string {
  const why = isChat
    ? BANNER_WORDS.researchIsChat
    : when.scheduled ? `It writes ${when.schedule.charAt(0).toLowerCase()}${when.schedule.slice(1)}.` : when.schedule;
  return `${roleName} does not plan a month ahead. ${why}`;
}
