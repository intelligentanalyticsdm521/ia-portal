// lib/websiteChat.ts - the Website chat card's settings (SPARK > Leads > Lead sources > Website
// chat), PURE. "Ask your business", Phase 1 and Phase 2 (SCOPE_ASK_YOUR_BUSINESS_2026-11-15; approved
// mockup walks/MOCKUP_ASK_YOUR_BUSINESS_2026-11-15.html, A1 and A2; LUMEN migrations 317 and 320).
// Phase 2 adds IDA Basic for websites: How your chat replies picks it (SPARK Pro and up, the catalog
// key spark_website_chat_answers), with Your answers, Answer from my website, Never quote a price and
// the question limit (3, 5, 10, No limit; a new business starts at 5).
//
// What the card holds, what it saves (PUT /api/v1/chat/sites/:siteId) and the config its live
// preview hands to the widget. The preview is the WEBSITE'S OWN FILE (LUMEN /api/v1/chat-widget.js
// in preview mode); this file only builds the settings it is drawn with, by the same rules LUMEN
// uses (services/chat/look.js lookFor and ctaFor, services/chat/intake.js answerFor). The Portal
// test test/website-chat-settings.test.mjs runs both on the same input when the LUMEN checkout is
// beside this one, so the preview cannot say something the website would not.

export type NameMode = "ask" | "custom" | "q";
export type IconMode = "logo" | "mark" | "q";
export type Position = "right" | "left";
export type PageRule = "all" | "only" | "except";
export type CtaKind = "call" | "book" | "custom";
export type ReplyMode = "intake" | "basic";
/** After how many answers IDA Basic for websites goes back to IDA Intake; 0 = No limit (LUMEN look.js). */
export type QuestionLimit = 3 | 5 | 10 | 0;
export const QUESTION_LIMITS: readonly QuestionLimit[] = [3, 5, 10, 0];
export const DEFAULT_QUESTION_LIMIT: QuestionLimit = 5;

/** A website row's chat settings as GET /chat/sites serves them (every one NULL until saved). */
export interface ChatLookColumns {
  greeting?: string | null;
  name_mode?: string | null;
  custom_name?: string | null;
  icon_mode?: string | null;
  mark_url?: string | null;
  color?: string | null;
  position?: string | null;
  page_rule?: string | null;
  page_list_json?: string | null;
  reply_mode?: string | null;
  cta_kind?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  cta_wording?: string | null;
  intake_topics_json?: string | null;
  /** IDA Basic for websites (migration 320). NULL: on / off / 5. */
  answer_from_site?: boolean | null;
  no_prices?: boolean | null;
  question_limit?: number | null;
}

/** One of Your answers (GET /chat/sites/:siteId/answers). */
export interface ChatAnswer {
  id: number;
  question: string;
  answer: string;
  link: { url: string; title: string | null } | null;
}

/** One IDA Intake topic found on the website (GET /chat/sites/:siteId/intake). */
export interface IntakeTopic {
  key: string;
  id: string;
  found: string;
  label: string;
  url: string | null;
  hidden: boolean;
  answer: string;
  words?: string;
  /** The menu group it sits in ("Digital Presence"), null for none. */
  group?: string | null;
  group_id?: string | null;
  group_url?: string | null;
}

export interface CardState {
  greeting: string;
  nameMode: NameMode;
  customName: string;
  iconMode: IconMode;
  markUrl: string;
  /** null = the brand kit's primary (My Brand). */
  color: string | null;
  position: Position;
  pageRule: PageRule;
  pages: string[];
  ctaKind: CtaKind;
  ctaLabel: string;
  ctaUrl: string;
  wording: string;
  /** The owner's hide and rename, keyed by topic key. */
  topics: Record<string, { hidden?: boolean; label?: string }>;
  /** How your chat replies: IDA Intake, or IDA Basic for websites (Pro and up). */
  replyMode: ReplyMode;
  answerFromSite: boolean;
  noPrices: boolean;
  questionLimit: QuestionLimit;
}

export const DEFAULT_WORDING = "Book your consultation here.";
export const INTAKE_GREETING = "Hi! What do you need?";
export const BOOK_LABEL = "Book a time";
export const NEUTRAL = "#0F172A";
export const POWERED = { words: "Powered by IDA AI", mark_path: "/api/v1/ida-demo/mark.svg" } as const;
export const OTHER_LABEL = "Something else";
export const OTHER_ANSWER = "Happy to help. Type what you need below.";
export const AFTER_LABEL = "Or pick what you need:";
export const ALL_REPLY = "Here's everything we offer. Pick one:";
/** IDA Basic for websites' own lines (LUMEN services/chat/basic.js). */
export const PERSON_LINE = "Sure. Pick the easiest way:";
export const DONT_KNOW_LINE = "I don't know that one. Here is how to reach us:";
export const BASIC_PLACEHOLDER = "Type a question";
/** The preview cannot read your pages: what it says for a question none of Your answers holds. */
export const PREVIEW_PAGES_LINE = "On your website, IDA answers this from your pages and your answers.";

const HEX = /^#[0-9a-f]{6}$/i;
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

function jsonList(text: string | null | undefined): string[] {
  try { const v = JSON.parse(text || "null"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}
function jsonObject(text: string | null | undefined): Record<string, { hidden?: boolean; label?: string }> {
  try { const v = JSON.parse(text || "null"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
}

/** Dark words on a light color, white on a dark one (LUMEN look.js textOn). */
export function textOn(hex: string | null | undefined): string {
  const h = HEX.test(String(hex || "")) ? String(hex).slice(1) : NEUTRAL.slice(1);
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? "#0B1020" : "#FFFFFF";
}

/** A page address as the rule keeps it ("/careers/"), or null (LUMEN look.js cleanPath). */
export function cleanPath(v: string): string | null {
  let s = String(v || "").trim();
  if (!s) return null;
  s = s.replace(/^https?:\/\/[^/]+/i, "").split("#")[0].split("?")[0];
  if (!s.startsWith("/")) s = `/${s}`;
  s = s.replace(/\/{2,}/g, "/");
  return s.length > 200 ? null : s;
}

/** The card's starting point: the website's saved settings, else the defaults a new business gets. */
export function cardStateFrom(row: ChatLookColumns, meta: { phone?: string | null } = {}): CardState {
  const hasPhone = !!String(meta.phone || "").replace(/[^0-9]/g, "");
  return {
    greeting: row.greeting || "",
    nameMode: pick(row.name_mode, ["ask", "custom", "q"] as const, "ask"),
    customName: row.custom_name || "",
    iconMode: pick(row.icon_mode, ["logo", "mark", "q"] as const, "logo"),
    markUrl: row.mark_url || "",
    color: HEX.test(String(row.color || "")) ? String(row.color).toUpperCase() : null,
    position: pick(row.position, ["right", "left"] as const, "right"),
    pageRule: pick(row.page_rule, ["all", "only", "except"] as const, "all"),
    pages: jsonList(row.page_list_json),
    ctaKind: pick(row.cta_kind, ["call", "book", "custom"] as const, hasPhone ? "call" : "custom"),
    ctaLabel: row.cta_label || "",
    ctaUrl: row.cta_url || "",
    wording: row.cta_wording || DEFAULT_WORDING,
    topics: jsonObject(row.intake_topics_json),
    replyMode: row.reply_mode === "basic" ? "basic" : "intake",
    answerFromSite: row.answer_from_site == null ? true : !!row.answer_from_site,
    noPrices: !!row.no_prices,
    questionLimit: QUESTION_LIMITS.includes(Number(row.question_limit) as QuestionLimit) && row.question_limit != null ? (Number(row.question_limit) as QuestionLimit) : DEFAULT_QUESTION_LIMIT,
  };
}

/** What Save sends: every card field, how the chat replies, and IDA Basic for websites' settings. */
export function savePayload(s: CardState) {
  return {
    greeting: s.greeting.trim() || null,
    name_mode: s.nameMode,
    custom_name: s.customName.trim() || null,
    icon_mode: s.iconMode,
    mark_url: s.markUrl.trim() || null,
    color: s.color,
    position: s.position,
    page_rule: s.pageRule,
    page_list: s.pageRule === "all" ? [] : s.pages,
    reply_mode: s.replyMode,
    cta_kind: s.ctaKind,
    cta_label: s.ctaLabel.trim() || null,
    cta_url: s.ctaUrl.trim() || null,
    cta_wording: s.wording.trim() || null,
    intake_topics: s.topics,
    answer_from_site: s.answerFromSite,
    no_prices: s.noPrices,
    question_limit: s.questionLimit,
  };
}

/** Why Save cannot go yet, in words, or null. */
export function cardProblem(s: CardState): string | null {
  if (s.nameMode === "custom" && !s.customName.trim()) return "Type the name for your chat, or pick Ask with your business name.";
  if (s.iconMode === "mark" && !s.markUrl.trim()) return "Upload your mark, or pick another icon.";
  if (s.color && !HEX.test(s.color)) return "A color is written like #3AAED4.";
  if (s.pageRule !== "all" && !s.pages.length) return "Add at least one page, or pick Every page.";
  if (s.ctaKind === "custom" && (!s.ctaLabel.trim() || !s.ctaUrl.trim())) return "Give your own button its words and its link.";
  if (s.ctaKind === "book" && !s.ctaUrl.trim()) return "Add the link to your booking page.";
  const link = s.ctaUrl.trim();
  if (link && !/^https?:\/\/\S+$/i.test(link) && !/^\/(?!\/)\S*$/.test(link)) return "Your button's link has to start with https:// or /.";
  return null;
}

export interface Brand { color?: string | null; logo_url?: string | null }

/** The bubble's face (LUMEN look.js lookFor, the same rule). */
export function lookFrom(s: CardState, businessName: string | null | undefined, brand: Brand) {
  const biz = String(businessName || "").trim() || "us";
  const ask = `Ask ${biz}`;
  const label = s.nameMode === "custom" && s.customName.trim() ? s.customName.trim() : ask;
  const color = s.color && HEX.test(s.color) ? s.color.toUpperCase() : HEX.test(String(brand.color || "")) ? String(brand.color).toUpperCase() : NEUTRAL;
  const logo = String(brand.logo_url || "").trim() || null;
  const mark = s.markUrl.trim() || null;
  const icon = s.iconMode === "q" ? { kind: "q", url: null }
    : s.iconMode === "mark" && mark ? { kind: "mark", url: mark }
      : logo ? { kind: "logo", url: logo } : { kind: "none", url: null };
  const list = s.pages.map(cleanPath).filter((x): x is string => !!x);
  return {
    name_mode: s.nameMode,
    label,
    header: s.nameMode === "q" ? biz : label,
    bubble_text: s.nameMode === "q" ? "?" : label,
    icon,
    color,
    text_color: textOn(color),
    position: s.position,
    pages: { rule: s.pageRule === "all" || !list.length ? "all" : s.pageRule, list: s.pageRule === "all" ? [] : list },
  };
}

/** A phone as a tel: link, or null (LUMEN look.js telOf). */
export function telOf(phone: string | null | undefined): string | null {
  const digits = String(phone || "").trim().replace(/[^0-9+]/g, "").replace(/(?!^)\+/g, "");
  return /^[+]?[0-9]{7,15}$/.test(digits) ? `tel:${digits}` : null;
}

function onSite(url: string | null, domain: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const d = String(domain || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  return d ? `https://${d}${url}` : url;
}

/** The wording and button(s) (LUMEN look.js ctaFor, the same rule). */
export function ctaFrom(s: CardState, phone: string | null | undefined, domain?: string | null) {
  const wording = s.wording.trim() || DEFAULT_WORDING;
  const tel = telOf(phone);
  const shown = String(phone || "").trim();
  const buttons: Array<{ id: string; label: string; type: "link"; url: string; tel?: boolean; primary?: boolean }> = [];
  const url = onSite(s.ctaUrl.trim() || null, domain);
  if (s.ctaKind === "call" && tel) buttons.push({ id: "cta-call", label: `Call ${shown}`, type: "link", url: tel, tel: true, primary: true });
  if (s.ctaKind === "book" && url) buttons.push({ id: "cta-book", label: s.ctaLabel.trim() || BOOK_LABEL, type: "link", url, primary: true });
  if (s.ctaKind === "custom" && url && s.ctaLabel.trim()) buttons.push({ id: "cta-own", label: s.ctaLabel.trim(), type: "link", url, primary: true });
  if (tel && s.ctaKind !== "call") buttons.push({ id: "cta-call", label: `Call ${shown}`, type: "link", url: tel, tel: true, primary: !buttons.length });
  return { wording, buttons };
}

/** "Intelligent Analytics offers" when the name fits a sentence, else "we offer" (LUMEN intake.js who). */
function offers(business: string | null | undefined): string {
  const b = String(business || "").trim();
  return b && b.length <= 40 && b.toLowerCase() !== "us" ? `${b} offers` : "we offer";
}

/**
 * A topic's generic answer (LUMEN intake.js answerFor): the site's own casing, the business named,
 * never an address in the words ("Yes, Intelligent Analytics offers Web Design.").
 */
export function answerFor(label: string, business?: string | null): string {
  const what = String(label || "").trim().replace(/[.!?]+$/, "");
  return `Yes, ${offers(business)} ${what}.`;
}

/** The topic's page as a button (LUMEN intake.js pageButton). */
export function pageButton(label: string, url: string | null) {
  if (!url) return null;
  return { id: "page", label: `See ${String(label || "").trim()}`.slice(0, 80), type: "link" as const, url };
}

/** "Here's what Intelligent Analytics offers in Digital Presence:" (LUMEN intake.js groupReply). */
export function groupReply(label: string, business?: string | null): string {
  return `Here's what ${offers(business)} in ${String(label || "").trim()}:`;
}

/** The topics with the card's hide and rename applied, as visitors would see them. */
export function topicsShown(found: IntakeTopic[], s: CardState, business?: string | null) {
  return found.map((t) => {
    const o = s.topics[t.key] || {};
    const label = String(o.label || "").trim() || t.found;
    return { ...t, label, hidden: o.hidden === true, answer: answerFor(label, business), page: pageButton(label, t.url) };
  });
}

/** The menu's groups of the shown topics, in order; only when there are two or more (LUMEN groupsOf). */
export function groupsShown(shown: Array<IntakeTopic & { hidden: boolean }>, business?: string | null) {
  const map = new Map<string, { id: string; label: string; url: string | null; topic_ids: string[]; reply: string }>();
  for (const t of shown) {
    if (t.hidden || !t.group || !t.group_id) continue;
    if (!map.has(t.group_id)) map.set(t.group_id, { id: t.group_id, label: t.group, url: t.group_url || null, topic_ids: [], reply: groupReply(t.group, business) });
    map.get(t.group_id)!.topic_ids.push(t.id);
  }
  const groups = [...map.values()];
  return groups.length >= 2 ? groups : [];
}

/**
 * The config the preview draws: the widget's own shape (LUMEN GET /chat/:siteKey/config), built
 * from what is on the card right now.
 */
export function previewConfig(s: CardState, ctx: {
  businessName: string | null | undefined; brand: Brand; phone?: string | null; domain?: string | null;
  hoursLine?: string | null; ack?: string | null; topics: IntakeTopic[]; answers?: ChatAnswer[];
}) {
  const look = lookFrom(s, ctx.businessName, ctx.brand);
  const cta = ctaFrom(s, ctx.phone, ctx.domain);
  const all = topicsShown(ctx.topics, s, ctx.businessName);
  const shown = all.filter((t) => !t.hidden);
  const groups = groupsShown(all, ctx.businessName);
  const grouped = new Set(groups.flatMap((g) => g.topic_ids));
  const buttons = groups.length
    ? [...groups.map((g) => ({ id: g.id, label: g.label, type: "choice" as const })), ...shown.filter((t) => !grouped.has(t.id)).map((t) => ({ id: t.id, label: t.label, type: "choice" as const }))]
    : shown.map((t) => ({ id: t.id, label: t.label, type: "choice" as const }));
  if (buttons.length) buttons.push({ id: "other", label: OTHER_LABEL, type: "choice" });
  // IDA Basic for websites: the first two of Your answers open the chat (mockup B3), else the topics.
  const basic = s.replyMode === "basic";
  const answers = ctx.answers || [];
  const chips = basic && answers.length
    ? { kind: "buttons", node_id: "ida-basic", basic: true, buttons: answers.slice(0, 2).map((a) => ({ id: `a${a.id}`, label: a.question.slice(0, 80), type: "choice" as const })) }
    : null;
  return {
    enabled: true,
    business: { name: String(ctx.businessName || "").trim() || "us", logo_url: ctx.brand.logo_url || null, color: look.color },
    look,
    powered: POWERED,
    greeting: s.greeting.trim() || INTAKE_GREETING,
    hours_line: ctx.hoursLine || null,
    ack_preview: ctx.ack || "Thanks, we've got that.",
    poll_ms: 600000,
    playbook: null,
    intake: {
      placeholder: basic ? BASIC_PLACEHOLDER : "Type what you need",
      opening: chips || { kind: "buttons", node_id: "ida-intake", intake: true, cta: null, buttons_label: null, ...(buttons.length > 8 ? { more_after: 6 } : {}), buttons },
      topics: shown.map((t) => ({ id: t.id, label: t.label, answer: t.answer, words: t.words || "", page: t.page, group_id: t.group_id || null })),
      groups,
      other_answer: OTHER_ANSWER,
      all_reply: ALL_REPLY,
      cta,
    },
    // The widget's preview answers a chip, a question one of Your answers holds, and asking for a
    // person the way the website does; the question limit counts its answers the same way.
    basic: basic ? {
      answers: answers.map((a) => ({ id: a.id, question: a.question, answer: a.answer, source: a.link })),
      person_line: PERSON_LINE,
      dont_know_line: DONT_KNOW_LINE,
      preview_line: PREVIEW_PAGES_LINE,
      limit: s.questionLimit,
    } : null,
  };
}

/** The preview frame's page: a plain site top bar, the widget file in preview mode, the settings. */
export function previewDocument(apiBase: string, config: unknown, open: boolean, businessName: string): string {
  const base = String(apiBase || "").replace(/\/+$/, "");
  const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
  // JSON inside a <script>: "<" written as < so no "</script>" in a business's words can end it.
  const data = JSON.stringify({ config, open }).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">`
    + `<style>body{margin:0;font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#f8fafc;min-height:100vh}`
    + `.bar{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#fff;border-bottom:1px solid #e2e8f0;font-weight:800;font-size:13px;color:#0f172a}`
    + `.hero{padding:22px 14px;color:#334155}.hero b{display:block;font-size:16px;color:#0f172a;margin-bottom:6px}.l{height:8px;border-radius:4px;background:#e2e8f0;margin:8px 0;width:70%}</style></head>`
    + `<body><div class="bar">${esc(businessName || "Your website")}<span style="font-weight:600;color:#64748b">Preview</span></div>`
    + `<div class="hero"><b>${esc(businessName || "Your website")}</b><div class="l"></div><div class="l" style="width:50%"></div></div>`
    + `<script>window.IA_CHAT_PREVIEW=${data};</script>`
    + `<script src="${esc(base)}/api/v1/chat-widget.js" data-api="${esc(base)}" data-site="preview" data-preview="1"></script>`
    + `</body></html>`;
}
