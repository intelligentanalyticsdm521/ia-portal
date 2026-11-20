// chatPreview.ts - every finished draft shown IN Ask IDA's chat the way it will look (D-IDA-NOT-A-REAL-CHAT,
// 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "Those chats are supposed to work just fucking like chatgpt and claude chats. I talk to
// you you have the agents work then I can preview in the chat even if it's built in the social hub. Like it still
// gets built in the right spot but like just like here you show me the previews and whatnot." And: "so I can't use
// my software because I can't view the fucking things in the god damn chat".
//
// The month plan's card (components/argus/knowledge/ContentPlanChatCard.tsx) shows each written draft as a preview
// (components/argus/knowledge/DraftDocs.tsx: a document card in the chat, DraftReader in the right pane) built from what the screens already read, nothing new on the
// server:
//   the plan row        ARION GET /arion/content-plan?with_drafts (title, words, channels, kind, status)
//   Needs you's row     ARION's waiting list (a blog post's article HTML, cover picture, website preview; a social
//                       post's caption per network and picture), the same row Needs you previews
//   Social Hub's week   ARION GET /arion/social-week?start= (a reel's MP4, a post's picture, captions per network)
// and a small link to where it lives (Social Hub > Drafts, Website > Posts).
//
// Numbers: the drafts are numbered 1, 2, 3 in date order (draftNumbers), so the owner can say "approve 1, 3 and 5".
// PURE: no React, no fetch.
import { carouselSlides, draftView, type DraftKind, type DraftView } from "./draftPreview";
import type { PlanItem } from "./agentKnowledge";
import type { WeekDraft } from "./socialHub";

export type DraftShape = "blog" | "reel" | "carousel" | "post";

/** What a plan row becomes: a blog post, a reel, a carousel or a social post. PURE. */
export function shapeOf(item: Pick<PlanItem, "role_key" | "content_type">): DraftShape {
  const t = String(item.content_type || "").toLowerCase();
  if (t === "blog_post" || (item.role_key === "arion.blog" && !t.startsWith("social"))) return "blog";
  if (t.includes("reel") || t.includes("video")) return "reel";
  if (t.includes("carousel")) return "carousel";
  return "post";
}

export const SHAPE_WORDS: Readonly<Record<DraftShape, string>> = Object.freeze({ blog: "Blog post", reel: "Reel", carousel: "Carousel", post: "Social post" });

/** The preview kind DraftPreview draws. PURE. */
export const previewKindOf = (item: Pick<PlanItem, "role_key" | "content_type">): DraftKind => (shapeOf(item) === "blog" ? "blog" : "social");

/**
 * The written drafts, numbered in date order (1 = the earliest), the way the chat lists them and the way the owner
 * names them ("approve 1, 3 and 5"). Ties keep the plan's own order. PURE.
 */
export function draftNumbers(drafts: PlanItem[]): Array<{ n: number; item: PlanItem }> {
  const t = (i: PlanItem) => { const x = i.planned_at ? Date.parse(i.planned_at) : NaN; return Number.isFinite(x) ? x : Number.MAX_SAFE_INTEGER; };
  return drafts.map((item, at) => ({ item, at })).sort((a, b) => t(a.item) - t(b.item) || a.at - b.at).map((x, i) => ({ n: i + 1, item: x.item }));
}

/** The Mondays (YYYY-MM-DD) of every week that touches the month YYYY-MM: Social Hub reads a week by its Monday. PURE. */
export function mondaysOf(month: string): string[] {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return [];
  const y = Number(m[1]); const mo = Number(m[2]) - 1;
  const first = new Date(Date.UTC(y, mo, 1));
  const last = new Date(Date.UTC(y, mo + 1, 0));
  const back = (first.getUTCDay() + 6) % 7; // days since Monday
  const out: string[] = [];
  for (let d = new Date(Date.UTC(y, mo, 1 - back)); d <= last; d = new Date(d.getTime() + 7 * 86_400_000)) out.push(d.toISOString().slice(0, 10));
  return out;
}

/** The Monday (YYYY-MM-DD, UTC) of the week holding this instant. PURE. */
export function mondayOf(ms: number): string {
  const d = new Date(ms);
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  return new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
}

/**
 * The Mondays of the weeks that hold the month's written social drafts, from each draft's OWN date (a row can sit in
 * another week than its plan month: Cold Start's December rows were moved to 25 Nov, 20 Nov 2026 click). Half a day
 * either side covers the business's time zone. PURE.
 */
export function weeksToRead(_month: string, drafts: PlanItem[]): string[] {
  const need = new Set<string>();
  for (const d of drafts) {
    if (shapeOf(d) === "blog" || !d.output_id || !d.planned_at) continue;
    const at = Date.parse(d.planned_at);
    if (!Number.isFinite(at)) continue;
    need.add(mondayOf(at - 14 * 3_600_000));
    need.add(mondayOf(at + 14 * 3_600_000));
  }
  return [...need].sort();
}

/** Any row the waiting list sends: its id and detail. */
export interface WaitingLike { id?: string | number; detail?: unknown }

/**
 * The view one written draft is previewed from: Needs you's row when it is there (the article, the cover, the
 * captions), else the plan row's own words; for a social post, Social Hub's week adds the reel's MP4, the picture
 * and the captions; a carousel's slides come from its words. PURE.
 */
export function viewForDraft(item: PlanItem, waiting: WaitingLike | null, week: WeekDraft | null): DraftView {
  const base = waiting
    ? draftView({ id: waiting.id ?? item.output_id ?? item.item_id, detail: waiting.detail })
    : draftView({ id: item.output_id || item.item_id, detail: { title: item.draft_title || item.topic, body: item.draft_body || "", channels: item.channels } });
  const shape = shapeOf(item);
  const view: DraftView = { ...base, title: base.title || item.draft_title || item.topic, body: base.body || item.draft_body || null };
  if (shape === "blog") return view;
  const chans = (week?.channels?.length ? week.channels : view.channels.length ? view.channels : item.channels).map((c) => String(c).toLowerCase()).filter((c) => c && c !== "website");
  const captions: Record<string, string> = { ...(view.captions || {}) };
  if (week) for (const [k, v] of Object.entries(week.captions)) if (v) captions[k] = v;
  return {
    ...view,
    body: week?.caption || view.body,
    captions: Object.keys(captions).length ? captions : view.captions,
    channels: chans,
    imageUrl: week?.imageUrl || view.imageUrl,
    videoUrl: shape === "reel" ? (week?.videoUrl || null) : null,
    slides: shape === "carousel" ? carouselSlides(item.draft_body || view.body, view.title) : null,
  };
}

/** A reel with no MP4 yet: its screens' words stand in (Social Hub draws the same). PURE. */
export function reelScreens(week: WeekDraft | null): string[] {
  return week && !week.videoUrl ? week.screens : [];
}

/** Where the draft lives, for the small link under its preview. PURE. */
export function homeOf(item: Pick<PlanItem, "role_key" | "content_type">): { label: string; href: string } {
  return shapeOf(item) === "blog"
    ? { label: "Open in Website Studio", href: "/app/services/arion_website_posts" }
    : { label: "Open in Social Hub", href: "/app/services/my_brand_calendar?tab=drafts" };
}

/** The draft's state in words, for the preview's head. PURE. */
export function draftStateWords(item: Pick<PlanItem, "draft_status" | "status">): string {
  const s = String(item.draft_status || "");
  if (s === "approved" || s === "edited") return "Approved: it goes out on its date";
  if (s === "rejected") return "Skipped";
  if (s === "escalated") return "Held for a person to check";
  if (s === "pending") return "Waiting for your yes";
  return item.status === "drafted" ? "Written" : "Being written";
}

/** The drafts still waiting for the owner's yes (Approve all). PURE. */
export function approvableOf(drafts: PlanItem[]): PlanItem[] {
  return drafts.filter((d) => d.draft_status === "pending" && !!d.output_id);
}
