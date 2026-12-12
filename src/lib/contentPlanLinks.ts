// lib/contentPlanLinks.ts - where the month's content plan is opened from outside ARION (agent output r3, 9 Dec 2026).
//
// Codex looked for this month's plan from CRM & Marketing > Dashboard and took three wrong turns. The plans are ARION's
// Blog Posts and Social Media roles' (Settings > IDA > Agents > ARION > Plan); this is the one list of their addresses and
// words, read by the SPARK Overview card and by anything else that points at them. Same labels as ARION's own
// "Open the ... plan" links (arion-api lib/contentPlan/planMonthDoor.js).

import { agentRoute } from "./team";
import { chatViewRoute } from "./agentNav";

export const CONTENT_PLAN_WORDS = Object.freeze({
  title: "This month's content plan",
  body: "The blog posts and social posts planned for the month, each with its preview, written and waiting for your OK.",
});

/**
 * A written plan piece's own draft: ARION's Needs you for that role, opened on that one item (?item=), with its preview and Edit
 * (agent output r4, 9 Dec 2026, Codex r10: "Written: waiting in Needs you" opened nothing). null for a piece with no draft. PURE.
 */
export function planDraftHref(status: string, outputId: string | null | undefined, blog: boolean): string | null {
  return status === "drafted" && outputId ? agentRoute("arion", "needs-you", blog ? "arion.blog" : "arion.social", outputId) : null;
}

/**
 * Where a plan row's Preview opens its piece: Ask IDA's Documents entry, with that piece's preview already open in the
 * Documents panel (Codex r13 preview-a-document: View showed the plan's details, and the draft was a second search away).
 * Only a written piece, or a first draft waiting for notes, has one. PURE.
 */
export function planPreviewHref(status: string, itemId: string | null | undefined): string | null {
  return (status === "drafted" || status === "questions") && itemId ? `${chatViewRoute("documents")}&doc=${encodeURIComponent(itemId)}` : null;
}

/** This month as the plan's address names it ("2026-12"), in the browser's own calendar. PURE. */
export function planMonthOf(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** The two plans' links, opening on THIS month (the plan page opens on next month when no month is named). PURE. */
export function contentPlanLinks(now: Date = new Date()): ReadonlyArray<{ role: string; label: string; to: string }> {
  const month = planMonthOf(now);
  return [
    { role: "arion.social", label: "Open the Social Media plan", to: `/app/services/argus_agent_arion?role=arion.social&tab=plan&month=${month}` },
    { role: "arion.blog", label: "Open the Blog Posts plan", to: `/app/services/argus_agent_arion?role=arion.blog&tab=plan&month=${month}` },
  ];
}
