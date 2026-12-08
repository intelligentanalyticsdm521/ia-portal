// idaHelpContext.ts - the platform's help that goes WITH a question to IDA's AI
// answer (D-ASKIDA-CANNED-HELP-MISSES-QUESTION, Brandon 16 Nov 2026: "I'm selling
// this as a smart AI").
//
// A how-to question no help card covers goes to IDA (POST /argus/do, LUMEN's doer).
// The doer reads the business's data with its tools, but it never had the
// platform's How To pages, so "how do I post to LinkedIn" had nothing to answer
// from. The Portal holds those pages (help/topics.ts) and the help index, so it
// sends the few pieces that fit the question: the best pages from the index, and
// for a Help topic, its How To sections that share the most words with the
// question. LUMEN puts them in the question as "Platform help" and answers from them
// (services/argus/doer/loop.js contextLine).
//
// IDA Basic's own sections go first (D-ASK-IDA-PANEL-MISSES-QUESTIONS-THE-BANK-PASSES, stage-1 pre-walk 27 Nov 2026):
// the pieces used to come only from the help-index word search, a different and older finder than IDA Basic's engine.
// "someone booked online where do i see it" carried no piece at all and the AI said it had no steps; "change the billing
// date on a subscription" carried Plan & Pricing. Now the engine's answer (or its "Do you mean" options) and its next
// best sections lead, with the meaning model's near sections when the panel has them, and the word search fills the rest.
//
// PURE: no React, no fetch. test/ask-ida-connect-channel.test.mjs, test/ask-ida-panel-path.test.mjs.

import { searchHelp, tokenize, goodHit, prepareIndex, type HelpEntry, type HelpIndex } from "./helpAnswer";
import { topicById, pathWords } from "../help/topics";
import { idaBasic, resolve, retrieve } from "./idaBasic/engine";
import { buildCorpus, type SectionDoc } from "./idaBasic/corpus";

export interface HelpExcerpt {
  /** "Blog and social posts: Steps: connect LinkedIn, Facebook or Instagram". */
  title: string;
  /** "Digital Presence → Creative Studio → Social Hub". */
  path: string;
  text: string;
  /**
   * The page the piece's steps start on (the section's own Open, else its topic's; a help-index page's own address).
   * LUMEN shows it as a link under IDA's answer when the answer names that page (doer/loop.js helpOpenFor,
   * D-PBP-S6-WORKFLOWS-IDA, 29 Nov 2026). Left out when there is none.
   */
  open?: { label: string; href: string };
}

/** How much help travels with one question (LUMEN clips to the same). */
export const HELP_EXCERPTS_MAX = 3;

/** The title LUMEN's doer reads as "what the owner sees on this page right now" (doer/loop.js ON_SCREEN_TITLE). */
export const ON_SCREEN_TITLE = "On screen now";
/**
 * Pages whose screen goes with the question: every page of the app (D-S4-IDA-CANT-SEE, 29 Nov 2026). It was only the
 * Insights pages (D-PBP-S1-INSIGHTS-OVERVIEW-IDA); asked on NPS, Referrals, Proposals, Call list, Conversations, Tasks or
 * Deals, IDA's AI had nothing of the page and opened with "I can't see the list from here". Not the Ask IDA page itself
 * (its screen is the chat).
 */
export const ON_SCREEN_PAGES = /^\/app\/(?!services\/argus_chat(?:$|[/?#]))\S+$/;
// 3000: a list page (Call list, 29 Nov) used 1500 on its filters and showed IDA one row of eight.
const ON_SCREEN_CHARS = 3000;

/**
 * What the owner sees on the page the chat is open on, as the first help piece, so IDA's answer quotes the page's own
 * numbers, names and empty states (Overview said Revenue Collected $1.9k a month down 90%; IDA answered with invoiced
 * totals and pointed at Digital Presence). `about`: the page's own write-up from the help index (what the page is for),
 * so "what are companies for" on Companies is answered from Companies. The piece carries the page's Open with its
 * on-screen name (D-S4-IDA-NO-CARD: Open Dashboard, Open NPS, Open Segments), which LUMEN shows first. null off a page
 * of the app or with no text. PURE: the caller reads the page's text.
 */
export function onScreenExcerpt(pathname: string, pageName: string | null | undefined, mainText: string | null | undefined, about: string | null = null): HelpExcerpt | null {
  const path = String(pathname || "").split(/[?#]/)[0].replace(/\/+$/, "");
  if (!ON_SCREEN_PAGES.test(path)) return null;
  const text = String(mainText || "").replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim();
  if (!text) return null;
  const name = String(pageName || "").trim();
  const lead = about && about.trim() ? `${name || "This page"} is for: ${about.trim()}\n` : "";
  const piece: HelpExcerpt = { title: ON_SCREEN_TITLE, path: name || "this page", text: clip(lead + text, ON_SCREEN_CHARS) };
  if (name && /^\/app\//.test(path)) piece.open = { label: `Open ${name}`, href: path };
  return piece;
}

/**
 * The page's words as the owner reads them, without the menus (D-S4-IDA-CANT-SEE): a page's text started with its
 * side menu and tab names, which used up the piece before the counts. Reads the DOM; "" without one.
 */
export function pageTextOf(main: { innerText?: string; querySelectorAll?: (s: string) => ArrayLike<{ innerText?: string }> } | null | undefined): string {
  if (!main) return "";
  let text = String(main.innerText || "");
  const skip = main.querySelectorAll ? Array.from(main.querySelectorAll("nav, aside, [data-ida-skip]")) : [];
  for (const n of skip) {
    const t = String(n.innerText || "").trim();
    if (t.length > 2) text = text.replace(t, "");
  }
  return text;
}

/** The help pieces with the page's own screen first: the screen plus at most HELP_EXCERPTS_MAX others. PURE. */
export function withOnScreen(help: readonly HelpExcerpt[], screen: HelpExcerpt | null): HelpExcerpt[] {
  return screen ? [screen, ...help.slice(0, HELP_EXCERPTS_MAX)] : help.slice(0, HELP_EXCERPTS_MAX);
}
export const HELP_EXCERPT_CHARS = 1500;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** A topic's How To sections, best first by how many of the question's words they share. */
function bestSections(topicId: string, qTokens: Set<string>, max: number): HelpExcerpt[] {
  const t = topicById(topicId);
  if (!t) return [];
  const scored = t.sections.map((s) => {
    const body = [s.heading, ...(s.text || []), ...(s.steps || []).map((x, i) => `${i + 1}. ${x}`)].join("\n");
    const words = new Set(tokenize(body));
    let shared = 0;
    for (const w of qTokens) if (words.has(w)) shared++;
    // The heading names what the section is for: its words count twice.
    for (const w of new Set(tokenize(s.heading))) if (qTokens.has(w)) shared++;
    return { s, body, shared };
  }).filter((x) => x.shared > 0).sort((a, b) => b.shared - a.shared);
  return scored.slice(0, max).map(({ s, body }) => ({ title: `${t.title}: ${s.heading}`, path: pathWords(t.path), text: clip(body, HELP_EXCERPT_CHARS), ...openOf(s.open || t.open) }));
}

/** { open } for a piece, when the page is a Portal address; {} otherwise. */
function openOf(o: { label: string; route: string } | null | undefined): { open?: { label: string; href: string } } {
  return o && /^\/app\//.test(o.route) && /^Open \S/.test(o.label) ? { open: { label: o.label, href: o.route } } : {};
}

function entryExcerpt(e: HelpEntry): HelpExcerpt {
  const steps = (e.steps || []).map((x, i) => `${i + 1}. ${x}`).join("\n");
  const route = (e as HelpEntry & { route?: string }).route;
  return { title: e.name, path: (e.path || []).join(" → "), text: clip([e.answer || "", steps].filter(Boolean).join("\n"), HELP_EXCERPT_CHARS), ...openOf(route ? { label: `Open ${e.name}`, route } : null) };
}

/**
 * The line in front of a piece whose page is not switched on yet (D-PBP-S5-MAILBOXES-IDA, 29 Nov 2026): IDA's AI gets the
 * same "Coming soon" IDA Basic says (idaBasic/route.ts comingSoonLine), so it never answers with the plan counts alone.
 */
function comingSoonPrefix(d: SectionDoc, index: HelpIndex | null): string {
  if (!index) return "";
  const e = prepareIndex(index).byId.get(`topic:${d.topicId}`);
  return String(e?.feature?.availability || "").toLowerCase() === "coming_soon" ? `Coming soon: ${e?.name || "this page"} is not switched on yet; its page is there to look around.\n` : "";
}

/** One IDA Basic section as a piece: the same title, path and body bestSections gives for it. */
function sectionExcerpt(d: SectionDoc, index: HelpIndex | null = null): HelpExcerpt {
  const body = comingSoonPrefix(d, index) + [d.heading, ...(d.text || []), ...(d.steps || []).map((x, i) => `${i + 1}. ${x}`)].join("\n");
  return { title: `${d.topicTitle}: ${d.heading}`, path: d.path, text: clip(body, HELP_EXCERPT_CHARS), ...openOf(d.open || topicById(d.topicId)?.open) };
}

/** How many of the pieces IDA Basic's engine leads with (the word search keeps at least one place). */
export const ENGINE_LEAD_MAX = 2;

/**
 * IDA Basic's sections for the question, best first: its answer (and the section beside it), or the sections of its
 * "Do you mean", or a troubleshooting section; then its next best by the same search. [] when it has none.
 */
function engineSections(q: string, meaning: ReadonlyMap<string, number> | null, here: string | null = null): { lead: SectionDoc[]; next: SectionDoc[] } {
  try {
    const corpus = buildCorpus();
    const lead: SectionDoc[] = [];
    const r = idaBasic(q, [], { corpus, meaning, here });
    if (r.kind === "answer") { lead.push(r.doc); if (r.also) lead.push(r.also); }
    else if (r.kind === "choose") lead.push(...r.options);
    else if (r.kind === "trouble" && r.doc) lead.push(r.doc);
    const next = retrieve(resolve(q, [], corpus), corpus, { limit: HELP_EXCERPTS_MAX, meaning, here }).map((h) => h.doc);
    return { lead, next };
  } catch {
    return { lead: [], next: [] };
  }
}

/**
 * The words the help is searched with (ask-ida-pass3-1208, test bank x01#2): a correction or a short follow-up ("No, I
 * mean the rate for my second location") is searched together with the owner's question before it ("Where is the sales
 * tax setting?"), so IDA gets that topic's How To (Steps: add a sales tax rate) and not only pages about locations.
 * Anything else is searched as itself. PURE.
 */
const FOLLOW_ON = /^\s*((no|nope|nah|actually|wait|sorry)\b[\s,.!-]*((i|we) (mean|meant)\b)?|(i|we) (mean|meant)\b|what about\b|and (the|my|for)\b|how about\b|same for\b)/i;
export function helpQueryOf(text: string, lastAsked: string | null | undefined): string {
  const t = String(text || "").trim();
  const before = String(lastAsked || "").trim();
  if (!before || before === t) return t;
  return FOLLOW_ON.test(t) || (t.split(/\s+/).length <= 6 && /\b(it|that|this|them|those|there)\b/i.test(t)) ? `${before} ${t}` : t;
}

/**
 * The help that fits a question, at most HELP_EXCERPTS_MAX pieces; [] when nothing fits. `meaning`: the meaning model's
 * near sections the panel already fetched for IDA Basic (lib/idaBasic/serverCorpus.ts semanticMap), or null.
 */
export function helpExcerptsFor(question: string, index: HelpIndex, meaning: ReadonlyMap<string, number> | null = null, here: string | null = null): HelpExcerpt[] {
  const q = String(question || "").trim();
  if (!q) return [];
  const out: HelpExcerpt[] = [];
  const seen = new Set<string>();
  const add = (p: HelpExcerpt) => {
    if (out.length >= HELP_EXCERPTS_MAX || seen.has(p.title) || !p.text) return;
    seen.add(p.title);
    out.push(p);
  };
  const engine = engineSections(q, meaning, here);
  for (const d of engine.lead.slice(0, ENGINE_LEAD_MAX)) add(sectionExcerpt(d, index));
  // No answer and no "Do you mean" from the engine: its best section still leads (the word search can find nothing).
  if (!engine.lead.length && engine.next.length) add(sectionExcerpt(engine.next[0], index));
  const { hits } = searchHelp(q, index, 4);
  const qTokens = new Set(tokenize(q));
  for (const h of hits) {
    if (!goodHit(h) || out.length >= HELP_EXCERPTS_MAX) continue;
    const pieces = h.entry.kind === "topic" && h.entry.topic ? bestSections(h.entry.topic, qTokens, 2) : [entryExcerpt(h.entry)];
    for (const p of pieces) add(p);
  }
  // Places still free: the engine's next best sections.
  for (const d of engine.next) add(sectionExcerpt(d, index));
  return out;
}
