/**
 * design/social.ts — Social mode's own checks (phase 4), beside the brand
 * checks every mode runs.
 *
 *   · the post against its CONTENT PLAN item: does it talk about the planned
 *     topic, and is it late for the plan's date;
 *   · readability in a feed: a headline longer than a thumb-stop allows;
 *   · the platform's safe zone: words a story's top bar or reply box covers.
 *
 * Pure: the date is handed in, never read from a clock, so the tests (and a
 * preview) answer the same way every time.
 */
import type { DesignDoc } from "./schema";
import { textOf } from "./html";
import type { BrandFinding } from "./brandChecks";

export interface PlanItem {
  /** What the plan says this post is about ("spring clean-up offer"). */
  topic: string;
  /** YYYY-MM-DD the plan wants it out by. */
  due?: string;
  /** Channels the plan put it on. */
  channels?: string[];
}

export type SocialFinding = BrandFinding & { rule: "plan-topic" | "plan-late" | "feed-length" | "safe-zone" };

const STOP = new Set(["the", "a", "an", "and", "or", "for", "of", "to", "in", "on", "our", "your", "with", "at", "by", "is", "this"]);

function words(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}

export function socialChecks(doc: DesignDoc, o: { plan?: PlanItem | null; today: string }): SocialFinding[] {
  const out: SocialFinding[] = [];
  const ws = doc.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets));
  const text = ws.map((w) => [w.content.text, w.content.body, w.content.label].map((v) => textOf(v)).join(" ")).join(" ");
  const H = doc.size?.height ?? 1080;
  const story = (doc.size?.name ?? "").includes("story");

  for (const w of ws) {
    if (w.type === "heading") {
      const t = textOf(w.content.text);
      if (t.length > 70) out.push({ rule: "feed-length", id: w.id, message: `The headline is ${t.length} characters; in a feed people read about 40.`, fix: "Cut it to the one thing you want them to do." });
    }
    if (story && w.frame && (w.type === "heading" || w.type === "text" || w.type === "button")) {
      const top = w.frame.y, bottom = w.frame.y + w.frame.h;
      if (top < H * 0.14 || bottom > H * 0.86) out.push({ rule: "safe-zone", id: w.id, message: "Part of this sits where the story's top bar or reply box covers it.", fix: "Keep words between 14% and 86% of the height." });
    }
  }

  if (o.plan) {
    const want = words(o.plan.topic);
    const have = new Set(words(text));
    const hits = want.filter((w) => have.has(w)).length;
    if (want.length && hits === 0) {
      out.push({ rule: "plan-topic", id: ws[0]?.id ?? "", message: `Your content plan has this post about "${o.plan.topic}", and the post does not mention it.`, fix: "Name the topic in the headline, or pick the plan item this post is for." });
    }
    if (o.plan.due && o.today > o.plan.due) {
      out.push({ rule: "plan-late", id: ws[0]?.id ?? "", message: `The plan wanted this out by ${o.plan.due}.`, fix: "Post it today, or move the date in the plan." });
    }
  }
  return out;
}
