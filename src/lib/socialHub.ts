// socialHub.ts - Social Hub's Plan and Drafts (IDA runs your social media, approved by Brandon
// 16 Nov 2026: "yeah that mockup looks great ... But yes this is approved." =
// walks/MOCKUP_IDA_RUNS_YOUR_SOCIALS_2026-11-16 with all 13 Recommended answers).
//
//   Tabs        Calendar | Drafts N | Posts and results | Plan (28 Nov 2026 order; mockup sections 2 and 3
//               named them). Calendar is the default; ?tab=drafts, ?tab=posts and ?tab=plan open the others.
//   Plan        the SAME document as Settings > IDA > Agents > ARION - Social > Playbook (question 2:
//               one document, two doors), under the plan's twelve generic headings.
//   Drafts      a week of drafts from arion-api GET /arion/social-week (question 4): reels with their
//               screens, captions per network, the plan's day and time, Approve the week (question 7),
//               Approve / Change something / Open in Canvas Studio / Skip; a post the owner writes is a
//               prompt (never words IDA made up); TikTok is "Post it yourself" with the MP4 (question 11).
//   Usage       the week's IDA Advanced use in plain words, never units (question 10).
//
// PURE: no React, no fetch (components/myBrand/SocialPlanTab.tsx and SocialDraftsTab.tsx draw it).

/**
 * The tabs (RR-a5.2 and a5.3, design decisions 28 Nov 2026; the names are the 16 Nov approved ones, only
 * their order and the filter's home changed): Calendar | Drafts N | Posts and results | Plan.
 *   Posts and results  a real tab now (it used to scroll the page to "Every post"): the status filter
 *                      row (All, Scheduled, Published, Drafts, the platform and the search) lives inside it,
 *                      over the list of posts, then Every post and Google Business posts.
 *   Approvals          a header button with its count (it never was a tab: it opens SPARK > Approvals).
 */
export type SocialHubTab = "calendar" | "drafts" | "posts" | "plan";
export const SOCIAL_HUB_TABS: ReadonlyArray<{ key: SocialHubTab; label: string }> = Object.freeze([
  { key: "calendar", label: "Calendar" },
  { key: "drafts", label: "Drafts" },
  { key: "posts", label: "Posts and results" },
  { key: "plan", label: "Plan" },
] as Array<{ key: SocialHubTab; label: string }>);

/**
 * The tab a page address asks for (?tab=); anything else is the Calendar. ?posts=google (where the old
 * Business Profile > Posts address lands) is the Google Business posts inside Posts and results. PURE.
 */
export function tabFrom(params: URLSearchParams | { get: (k: string) => string | null }): SocialHubTab {
  const t = params.get("tab");
  if (t === "drafts" || t === "plan" || t === "posts") return t;
  return params.get("posts") === "google" ? "posts" : "calendar";
}

/** The header button that opens SPARK > Approvals, with the number waiting ("Approvals (1)"). PURE. */
export const APPROVALS_LABEL = "Approvals";
export function approvalsLabel(waiting: number | null | undefined): string {
  return waiting && waiting > 0 ? `${APPROVALS_LABEL} (${waiting})` : APPROVALS_LABEL;
}

/** Where the Approvals button goes (the business-tier approval queue, as today). */
export const APPROVALS_ROUTE = "/app/services/spark_approvals";
export const PLAN_WITH_IDA = "Plan with IDA";
export const CHANGE_WITH_IDA = "Change it with IDA";

/** The Social plan's headings (arion-api lib/socialPlan/plan.js PLAN_HEADINGS, the same twelve). */
export const PLAN_HEADINGS: readonly string[] = Object.freeze([
  "Who it's for", "What social should do", "Accounts", "Voice", "Series", "Mix", "When", "Reels", "Pictures", "Rules", "Approvals", "How we judge it",
]);

const norm = (s: string) => String(s || "").toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

/**
 * The plan as headed sections, in the plan's order, then any other heading the owner used (nothing is
 * dropped; text before the first heading is "About this plan"). PURE.
 */
export function planSections(md: string): Array<{ heading: string; text: string }> {
  const out = new Map<string, string[]>();
  let current = "";
  const known = PLAN_HEADINGS.map(norm);
  for (const raw of String(md || "").split(/\r?\n/)) {
    const line = raw.trim();
    const h = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    const colon = /^([A-Za-z' ]{3,40}):\s*(.*)$/.exec(line);
    let heading: string | null = null;
    let rest = "";
    if (h) heading = h[1].replace(/[*_]/g, "").replace(/[.:]$/, "").trim();
    else if (colon && known.includes(norm(colon[1]))) { heading = colon[1].trim(); rest = colon[2]; }
    if (heading) {
      current = PLAN_HEADINGS.find((x) => norm(x) === norm(heading!)) || heading;
      if (!out.has(current)) out.set(current, []);
      if (rest) out.get(current)!.push(rest);
      continue;
    }
    if (!out.has(current)) out.set(current, []);
    out.get(current)!.push(raw);
  }
  const text = (k: string) => (out.get(k) || []).join("\n").trim();
  const rows: Array<{ heading: string; text: string }> = [];
  if (text("")) rows.push({ heading: "About this plan", text: text("") });
  for (const hd of PLAN_HEADINGS) if (text(hd)) rows.push({ heading: hd, text: text(hd) });
  for (const k of out.keys()) if (k && !PLAN_HEADINGS.includes(k) && text(k)) rows.push({ heading: k, text: text(k) });
  return rows;
}

/**
 * A section's words with a table in them (the Series heading: "Series | Format | How often | Where | Ends",
 * mockup section 2) as the words before it, the table, and the words after it; null when there is no table.
 * Only pipe rows ("| a | b |") are a table; a separator row ("|---|") is left out. Nothing is dropped. PURE.
 */
export function tableOf(text: string): { before: string; head: string[]; rows: string[][]; after: string } | null {
  const lines = String(text || "").split(/\r?\n/);
  const isRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
  const first = lines.findIndex(isRow);
  if (first < 0) return null;
  let last = first;
  while (last + 1 < lines.length && isRow(lines[last + 1])) last++;
  const cells = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  const body = lines.slice(first, last + 1).filter((l) => !/^\s*\|?\s*:?-{3,}/.test(l)).map(cells);
  if (body.length < 2) return null;
  return { before: lines.slice(0, first).join("\n").trim(), head: body[0], rows: body.slice(1), after: lines.slice(last + 1).join("\n").trim() };
}

/** "Version 2 · saved by Brandon, Mon 16 Nov · IDA reads it before every draft". PURE. */
export function planVersionLine(doc: { version: number | null; created_by: string | null; created_at: string | null } | null): string | null {
  if (!doc) return null;
  const when = doc.created_at ? new Date(doc.created_at) : null;
  const date = when && !Number.isNaN(when.getTime()) ? when.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }) : null;
  return [doc.version != null ? `Version ${doc.version}` : "Saved", doc.created_by || date ? `saved${doc.created_by ? ` by ${doc.created_by}` : ""}${date ? `, ${date}` : ""}` : null, "IDA reads it before every draft"].filter(Boolean).join(" · ");
}

// -- the week (GET /arion/social-week) ------------------------------------------------------------------

export type DraftStatus = "waiting" | "approved" | "scheduled" | "skipped" | "writing" | "failed";

export interface WeekDraft {
  itemId: string | null;
  outputId: string | null;
  kind: "reel" | "post" | "carousel";
  yours: boolean;
  status: DraftStatus;
  series: string | null;
  title: string | null;
  plannedAt: string | null;
  whenWords: string | null;
  screens: string[];
  caption: string | null;
  captions: Partial<Record<"facebook" | "instagram" | "linkedin", string>>;
  channels: string[];
  tiktok: boolean;
  imageUrl: string | null;
  videoUrl: string | null;
  visualBy: "canvas" | "ai" | null;
  visualNote: string | null;
  prompt: string | null;
  handoffError: string | null;
}

export interface SocialWeek {
  start: string;
  end: string;
  label: string;
  drafts: WeekDraft[];
  countsWords: string;
  waiting: number;
  usageWords: string;
  share: number | null;
  askAbove: number | null;
  overAskAbove: boolean;
}

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const sOrNull = (v: unknown) => s(v) || null;
const STATUSES: readonly DraftStatus[] = ["waiting", "approved", "scheduled", "skipped", "writing", "failed"];
/** Only an https address (or a Portal path) is ever put on a page. */
const safeUrl = (v: unknown) => { const u = s(v); return /^https:\/\//.test(u) || /^\/(?!\/)/.test(u) ? u : null; };

/** One draft from the server, read leniently; an unknown kind or status is read as a post / waiting. PURE. */
export function readDraft(v: unknown): WeekDraft | null {
  if (!isRec(v)) return null;
  const kind = v.kind === "reel" || v.kind === "carousel" ? v.kind : "post";
  const caps = isRec(v.captions) ? v.captions : {};
  const captions: WeekDraft["captions"] = {};
  for (const ch of ["facebook", "instagram", "linkedin"] as const) if (s(caps[ch])) captions[ch] = s(caps[ch]);
  return {
    itemId: sOrNull(v.item_id), outputId: sOrNull(v.output_id), kind, yours: v.yours === true,
    status: STATUSES.includes(v.status as DraftStatus) ? (v.status as DraftStatus) : "waiting",
    series: sOrNull(v.series), title: sOrNull(v.title), plannedAt: sOrNull(v.planned_at), whenWords: sOrNull(v.when_words),
    screens: (Array.isArray(v.screens) ? v.screens : []).map(s).filter(Boolean).slice(0, 6),
    caption: sOrNull(v.caption), captions,
    channels: (Array.isArray(v.channels) ? v.channels : []).map((c) => s(c).toLowerCase()).filter(Boolean),
    tiktok: v.tiktok === true,
    imageUrl: safeUrl(v.image_url), videoUrl: safeUrl(v.video_url),
    visualBy: v.visual_by === "canvas" || v.visual_by === "ai" ? v.visual_by : null,
    visualNote: sOrNull(v.visual_note), prompt: sOrNull(v.prompt), handoffError: sOrNull(v.handoff_error),
  };
}

/** GET /arion/social-week's answer ({ data } or bare). PURE. */
export function readWeek(body: unknown): SocialWeek {
  const d = isRec(body) && isRec(body.data) ? body.data : isRec(body) ? body : {};
  const w = isRec(d.week) ? d.week : {};
  const u = isRec(d.usage) ? d.usage : {};
  const share = typeof u.share === "number" && Number.isFinite(u.share) ? u.share : null;
  return {
    start: s(w.start), end: s(w.end), label: s(w.label) || "Next week",
    drafts: (Array.isArray(d.drafts) ? d.drafts : []).map(readDraft).filter((x): x is WeekDraft => !!x),
    countsWords: s(d.counts_words), waiting: typeof d.waiting === "number" ? d.waiting : 0,
    usageWords: s(u.words) || usageLine(share),
    share, askAbove: typeof d.ask_above === "number" ? d.ask_above : null, overAskAbove: d.over_ask_above === true,
  };
}

/** The usage line when the server sent none (question 10's words). PURE. */
export function usageLine(share: number | null): string {
  const pct = share == null ? null : share < 1 ? "less than 1%" : `about ${Math.round(share)}%`;
  return `${pct ? `Writing this week used ${pct} of this month's IDA Advanced usage.` : "Writing this week uses a little of this month's IDA Advanced usage."} Reels and pictures made by Canvas Studio count as part of the same IDA job.`;
}

/** The week's head: "Week of Mon 23 Nov · 3 reels, 1 post". PURE. */
export function weekHead(w: SocialWeek): string {
  return w.countsWords && w.countsWords !== "nothing yet" ? `${w.label} · ${w.countsWords}` : w.label;
}

/** The drafts Approve the week approves (waiting, not the owner's own, with a draft). PURE. */
export function approvable(w: SocialWeek): WeekDraft[] {
  return w.drafts.filter((d) => d.status === "waiting" && !d.yours && !!d.outputId);
}

/** "Approve the week (4)". PURE. */
export function approveWeekLabel(w: SocialWeek): string {
  return `Approve the week (${approvable(w).length})`;
}

/** The card's words about what made the picture or reel. PURE. */
export function visualWords(d: WeekDraft): string | null {
  if (d.visualNote) return d.visualNote;
  if (d.visualBy === "canvas") return `Made by Canvas Studio, ${d.kind === "reel" ? "reel template" : "post template"}, your brand kit · counts as part of this IDA job`;
  if (d.visualBy === "ai") return "An AI picture, as your plan allows (IDA Advanced usage)";
  return null;
}

/** The networks a draft goes to, in words, and which ones IDA can't post to yet (question 11). PURE. */
export const NETWORK_NAMES: Readonly<Record<string, string>> = Object.freeze({ facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", tiktok: "TikTok", google: "Google", youtube: "YouTube" });
export function postItYourself(d: WeekDraft): boolean {
  return d.tiktok && d.kind === "reel";
}
export const TIKTOK_WORDS = "TikTok isn't connected yet, so post this one yourself: download the MP4 and upload it in TikTok.";

/** The words Change something sends to Ask IDA for one draft ("a chat on one draft", mockup section 4). PURE. */
export function changeDraftAsk(d: WeekDraft): string {
  return `Change the ${d.kind}${d.title ? ` "${d.title}"` : ""}${d.whenWords ? ` planned for ${d.whenWords}` : ""}: `;
}

/** Canvas Studio's address for a draft's reel or picture (Open in Canvas Studio). */
export const CANVAS_ROUTE = "/app/services/my_brand_templates";

/** The download address of a reel (the signed address with ?download=1). PURE. */
export function downloadUrl(videoUrl: string | null): string | null {
  if (!videoUrl) return null;
  return `${videoUrl}${videoUrl.includes("?") ? "&" : "?"}download=1`;
}

/** The arion-api paths (arion-api mounts them under /arion; the client tries /api/v1 when not found). */
export const SOCIAL_WEEK_PATHS = Object.freeze({
  week: (start?: string | null) => `/arion/social-week${start ? `?start=${encodeURIComponent(start)}` : ""}`,
  approve: "/arion/social-week/approve",
  skip: (outputId: string) => `/arion/social-week/${encodeURIComponent(outputId)}/skip`,
  /** This business's post style, in words (7 Dec 2026: infographics by default). */
  style: "/arion/social-style",
});

/** A business's post style as Social Hub > Plan shows it (arion-api GET /arion/social-style). */
export interface PostStyle { style: "infographic" | "tldr"; words: string; from: "plan" | "setting" | "default" }
export const POST_STYLE_LABEL = "Post style";
/** Where the style can be changed, in words (the plan is the one place the owner changes how IDA works). */
export const POST_STYLE_CHANGE = "To change it, say so in your plan's Pictures section (Edit, or Change it with IDA).";
/** GET /arion/social-style's answer ({ data } or bare), or null when it is not a style. PURE. */
export function readPostStyle(body: unknown): PostStyle | null {
  const b = (body && typeof body === "object" && "data" in (body as Record<string, unknown>) ? (body as { data: unknown }).data : body) as Record<string, unknown> | null;
  if (!b || (b.style !== "infographic" && b.style !== "tldr") || typeof b.words !== "string" || !b.words.trim()) return null;
  return { style: b.style, words: b.words.trim(), from: b.from === "plan" || b.from === "setting" ? b.from : "default" };
}
