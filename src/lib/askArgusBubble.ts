// askArgusBubble.ts - Ask ARGUS, the chat bubble at the bottom right of every
// page (Brandon, 21 Oct 2026: "ask argus is not a freaking nav menu it's
// literally on your screen, it's the bottom right chat bubble").
//
//   What it answers   where things are and how they work (the help index), and
//                     the business's own setup from its own data (the Call
//                     list, a workflow in plain steps, leads left, campaigns,
//                     approvals, the plan): lib/helpAnswer.ts and
//                     lib/askArgusData.ts, the same answerer ARGUS AI
//                     uses for its free step.
//   This page         it knows the page it is open on, so "how does this work"
//                     means this page (pageEntryFor + THIS_PAGE).
//   Never a model     routeBubble can only return answer, data or ticket: a
//                     question that would go to Research on the menu page is
//                     answered from the help index here, or pointed at ARGUS
//                     Research. Nothing in this file or the bubble's panel can
//                     reach the Research address (test/ask-argus-bubble.test.mjs,
//                     with its mutation check).
//
// PURE: no React, no fetch, no import.meta.

import { recommendationAsked, recommendationWhyWords } from "./homeRecommendWhy";
import { RECOMMENDATION_PARTIAL } from "./homeWeek";
import { routeLocally, ARGUS_AI_ROUTE, ARGUS_AI_TITLE, type ChatMessage, type LocalDeps } from "./askArgus";
import { answerHelp, asksHowItWorks, helpCovers, helpWords, prepareIndex, toCard, tokenize, type FeatureAnswerLike, type HelpEntry, type HelpIndex } from "./helpAnswer";
import type { DataIntent } from "./askArgusData";
import { basicRoute, type LogEntry } from "./idaBasic/route";
import { intentOf, type Turn } from "./idaBasic/engine";

// 11 Nov 2026: Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html). The free help
// here is IDA Basic; AI work is IDA Advanced (lib/askIda.ts).
export const BUBBLE_TITLE = "Ask IDA";
export const BUBBLE_INTRO = "Ask where something is or how it works, or about your own setup: your call list, workflows, leads and plan. IDA Basic answers for free: no AI usage.";
export const BUBBLE_PLACEHOLDER = "Ask where something is, or how it works";

/** A question about Ask IDA or the bubble itself (the old names still find it). */
const ABOUT = /\b(ask ida|ask argus|chat bubble|this chat|argus ai)\b/i;
export const ABOUT_WORDS =
  `Ask IDA is this chat, on every page: the bubble at the bottom right, the side panel, or the full page (Ask IDA, at the top of the left rail). IDA Basic answers where things are and how they work, and questions about your own setup (your call list, your workflows, your leads, your plan), for free: no AI usage. For AI work (research with sources, or writing a post, a campaign or a reply), IDA Advanced does it on ${ARGUS_AI_TITLE}, or the AI inside the builder that does the job. Those use your AI usage. Anything that sends, posts or changes something waits for your OK on a card first, and IDA never charges a card.`;

/** No free answer: said plainly, with ARGUS AI, the walkthroughs and the team. */
export const NOT_HERE_WORDS =
  `I answer where things are and how they work, from the platform's help and your own setup, for free (IDA Basic). I couldn't find a page that matches that. Try asking with the page's name, take a walkthrough, or ask the team. For AI work, like research or writing, IDA Advanced does it on ${ARGUS_AI_TITLE}.`;

/**
 * The free help found a page near the question but its words don't say how to do
 * what was asked (D-ASKIDA-CANNED-HELP-MISSES-QUESTION, 16 Nov 2026). The bubble says
 * so and shows the page; a business where IDA does work asks IDA's AI instead.
 */
export const CLOSEST_WORDS =
  `I don't have steps for exactly that in the help. This is the closest page. ${ARGUS_AI_TITLE} can answer the whole question with IDA Advanced, or ask the team.`;

/** The line under a page answer that has a tour (Brandon: "That's in ... Need a tutorial? Click here."). */
export const TUTORIAL_WORDS = "Need a tutorial? Press Show me.";

/**
 * A request for AI work ("write me a proposal", "draft a blog"): the free chat
 * (IDA Basic) never writes (it never uses AI). It says where the builder that
 * writes it is, and offers Ask IDA's full page (IDA Advanced); both use the
 * business's AI usage.
 */
export const AI_WORK = /^(please,? )?((can|could|would|will) you |i (need|want) (you )?to |i'?d like (you )?to |help me )?(write|draft|compose|generate|rewrite|summarize|summarise|research|come up with|brainstorm)\b/i;
/** The builder whose AI does each kind of writing (help index ids); the first match wins. */
export const AI_BUILDERS: ReadonlyArray<{ words: RegExp; entry: string; what: string }> = Object.freeze([
  { words: /\b(proposal|quote|estimate|bid)s?\b/i, entry: "oliver_proposals", what: "The proposal builder writes it with you" },
  { words: /\b(blog|article)s?\b/i, entry: "arion_website_posts", what: "The blog post editor writes it with you" },
  { words: /\b(web ?page|landing page|website|page)s?\b/i, entry: "arion_website_pages", what: "The website builder writes it with you" },
  { words: /\b(social|facebook|instagram|linkedin|post|caption)s?\b/i, entry: "my_brand_calendar", what: "Social posts are written in the post builder" },
  // 23 Oct 2026: no AI Writer page; Write with AI is in the campaign composer.
  { words: /\b(email|e-mail|campaign|newsletter|subject line|text message|sms)(e?s)?\b/i, entry: "spark_ai_writer", what: "Write with AI in the campaign composer writes it with you" },
]);

/** Plan & Pricing, where IDA Basic's upgrade sentence sends the owner. */
export const IDA_UPGRADE_ROUTE = "/app/settings/plan-pricing";
export const IDA_UPGRADE_LABEL = "Open Plan & Pricing";

/**
 * basicOnly (19 Nov 2026, IDA does work by level): the business's IDA level is Basic, and this is LUMEN's upgrade
 * sentence. The answer is IDA Basic's (where the builder is) with that sentence and Plan & Pricing, never "Ask IDA
 * does the work" (it can't for this business).
 */
export function aiWorkMessage(text: string, index: HelpIndex, features?: Record<string, FeatureAnswerLike> | null, basicOnly?: string | null): Omit<ChatMessage, "id" | "at" | "from"> {
  const p = prepareIndex(index);
  const b = AI_BUILDERS.find((x) => x.words.test(text));
  const e = b ? p.byId.get(b.entry) : null;
  const card = e ? toCard(e, features ?? null, p.byId) : null;
  const where = card && b ? ` ${b.what}: ${card.path}.` : "";
  if (basicOnly) {
    return {
      text: `That's AI work. ${basicOnly}${where}`,
      ...(card ? { pages: [card] } : {}),
      cta: { label: IDA_UPGRADE_LABEL, to: IDA_UPGRADE_ROUTE },
    };
  }
  return {
    text: `That's AI work. IDA Basic, the free help here, doesn't use AI, so it stays free.${where} Or ask on ${ARGUS_AI_TITLE}, where IDA Advanced does the work. Both use your AI usage.`,
    ...(card ? { pages: [card] } : {}),
    cta: { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE },
  };
}

/** "How does this work", "what is this page", "explain this": about the page the bubble is open on. */
export const THIS_PAGE = /\b(this|current) (page|screen|view)\b|^(so,? )?(how does (this|it) work|how do i use (this|it)|what (is|does) this( do)?|what am i looking at|explain (this|it)|what can i do here|help( me)?( here)?)\s*[?.!]*$/i;

export function asksAboutThisPage(text: string): boolean {
  return THIS_PAGE.test(text.trim());
}

const routeOf = (r: string | null) => (r || "").split(/[?#]/)[0].replace(/\/+$/, "");

/**
 * The help entry for the page on screen: a page (or a setting) whose address is
 * this one; else the longest address this one starts with. null: the index has
 * no write-up for this screen.
 */
export function pageEntryFor(pathname: string, index: HelpIndex): HelpEntry | null {
  const here = routeOf(pathname);
  if (!here) return null;
  const rank = (e: HelpEntry) => (e.kind === "page" ? 0 : e.kind === "setting" ? 1 : 2);
  const pages = index.entries.filter((e) => (e.kind === "page" || e.kind === "setting") && e.route);
  const exact = pages.filter((e) => routeOf(e.route) === here).sort((a, b) => rank(a) - rank(b) || (a.parent ? 1 : 0) - (b.parent ? 1 : 0));
  if (exact.length) return exact[0];
  const under = pages.filter((e) => routeOf(e.route).length > 1 && here.startsWith(`${routeOf(e.route)}/`))
    .sort((a, b) => routeOf(b.route).length - routeOf(a.route).length || rank(a) - rank(b));
  return under[0] || null;
}

/** The answer to "how does this work" on a page: what it is, where it is, its steps, Open and Show me. */
export function thisPageMessage(entry: HelpEntry | null, index: HelpIndex, features?: Record<string, FeatureAnswerLike> | null): Omit<ChatMessage, "id" | "at" | "from"> {
  if (!entry) {
    return { text: "I don't have a write-up for this screen yet. Take a walkthrough, or ask the team and we'll answer.", walkthroughs: true, ticket: true };
  }
  const card = toCard(entry, features ?? null, prepareIndex(index).byId);
  return { text: `You're on ${card.name}.\n\n${helpWords({ kind: "one", cards: [card] }, true)}`, pages: [card] };
}

/** The quick starts on an empty bubble chat. */
export function bubbleStarts(entry: HelpEntry | null): ReadonlyArray<{ label: string; text: string }> {
  return [
    ...(entry ? [{ label: `How does ${entry.name} work?`, text: "How does this page work?" }] : []),
    { label: "What is Ask IDA?", text: "What can Ask IDA answer?" },
    { label: "Take a tour", text: "Take a tour of the platform" },
    { label: "I'm stuck", text: "I'm stuck" },
  ];
}

/** What the bubble does with a question. There is no Research here: every kind is free. */
export type BubbleRoute =
  | { kind: "answer"; message: Omit<ChatMessage, "id" | "at" | "from">; log?: LogEntry | null }
  | { kind: "data"; intent: DataIntent; flowName?: string; asked?: string; limit?: string | null }
  | { kind: "ticket" };

/** The only kinds the bubble may act on. */
export const BUBBLE_KINDS: ReadonlyArray<BubbleRoute["kind"]> = Object.freeze(["answer", "data", "ticket"]);

export interface BubbleDeps extends LocalDeps {
  help: NonNullable<LocalDeps["help"]>;
  /** The conversation before this question, oldest first (IDA Basic follows its subject: "disconnect it"). */
  turns?: readonly Turn[];
  /** The business's name, for the support ticket's prefill. */
  business?: string | null;
  /** IDA Basic's upgrade sentence when the business's IDA level is Basic (hooks/useArgusDo.ts useIdaBasicOnly). */
  idaBasicOnly?: string | null;
  /** IDA Basic's meaning model's near sections for this question (LUMEN, hooks/useIdaBasicSemantic.ts), or null. */
  meaning?: ReadonlyMap<string, number> | null;
  /** The chat is already working on the month plan (a content card is in it): "approve 1 and 3" is a reply to it. */
  inContent?: boolean;
}

/** A chat's messages as IDA Basic's conversation (the last 12). */
export function turnsOf(messages: ReadonlyArray<Pick<ChatMessage, "from" | "text" | "basic">>): Turn[] {
  return messages.slice(-12).map((m) => ({ from: m.from === "you" ? "you" : "ida", text: m.text, basic: m.basic ?? null }));
}

/** A one-page answer with a tour offers it ("Need a tutorial?"). No answer says it was free (16 Nov 2026: usage shows in the usage meter only). */
const withNote = (m: Omit<ChatMessage, "id" | "at" | "from">): Omit<ChatMessage, "id" | "at" | "from"> => {
  const tutorial = m.pages?.length === 1 && m.pages[0].stepId && !m.pages[0].topic && !m.text.includes(TUTORIAL_WORDS) ? `${m.text}\n${TUTORIAL_WORDS}` : m.text;
  return { ...m, text: tutorial };
};

/**
 * THE NO-MODEL GUARD for the bubble. Whatever routeLocally says, the bubble
 * answers here: a Research question (or a yes / no with nothing waiting) is
 * answered from the help index when a page fits, else pointed at ARGUS
 * Research. Nothing is ever sent on.
 */
export function freeOnly(route: ReturnType<typeof routeLocally>, text: string, deps: BubbleDeps): BubbleRoute {
  if (route.kind === "answer") return { kind: "answer", message: withNote(route.message) };
  if (route.kind === "data" || route.kind === "ticket") return route;
  const found = answerHelp(text, deps.help.index, deps.help.features ?? null);
  if (found.kind !== "none" && helpCovers(text, found)) return { kind: "answer", message: withNote({ text: helpWords(found, asksHowItWorks(text)), pages: found.cards }) };
  // A page that comes close but does not say how to do THIS (16 Nov 2026): said so, never passed off as the answer.
  // On a business where IDA does work, lib/argusDo.ts doRoute sends this question to IDA's AI answer instead.
  if (found.kind !== "none") return { kind: "answer", message: { text: `${CLOSEST_WORDS}\n\n${helpWords(found)}`, pages: found.cards, cta: { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE }, ticket: true } };
  return { kind: "answer", message: { text: NOT_HERE_WORDS, cta: { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE }, walkthroughs: true, ticket: true } };
}

/** Did the old page finder really answer (a page card, not "closest page" or "couldn't find")? */
function realAnswer(r: BubbleRoute): boolean {
  return r.kind === "answer" && r.message.text !== NOT_HERE_WORDS && !r.message.text.startsWith(CLOSEST_WORDS);
}

/**
 * The bubble's routing: this page first, then what Ask IDA is, then IDA Basic (lib/idaBasic:
 * the How To sections, troubleshooting, the business's own records, the conversation's subject;
 * D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING, 16 Nov 2026), then the shared free step for
 * smalltalk, tours and page names, kept free by freeOnly. Never "I couldn't find a page" when a
 * How To covers it: IDA Basic answers first, and asks one question back when nothing fits.
 */
/**
 * Is this a pick from IDA Basic's last "Do you mean"? (N-IDA-BASIC-HOWTO-PICK-GIVES-LEVEL-LINE, 19 Nov 2026: picking
 * "Write and schedule a social post" read as a request for work and got the IDA level line, not the How To's steps.)
 */
export function pickedOffered(text: string, turns: ReadonlyArray<Turn>): boolean {
  const last = [...turns].reverse().find((x) => x.from === "ida");
  const t = text.trim().toLowerCase();
  return !!t && !!last?.basic?.offered?.some((o) => o.trim().toLowerCase() === t);
}

/** Does the question name this page ("new service requests" names Service Requests)? Two words or more, whole words. PURE. */
export function namesPage(text: string, name: string | null | undefined): boolean {
  const norm = (x: string) => ` ${String(x || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim()} `;
  const n = norm(name || "");
  if (n.trim().split(" ").length < 2) return false;
  return norm(text).includes(n) || norm(text).replace(/s /g, " ").includes(n.replace(/s /g, " "));
}

/** A question of eight or more words that the page finder reads as one generic word (D-PBP-S6-YOURBIZ-IDA). Pure. */
export function finderSeesOnlyGeneric(question: string): boolean {
  const words = String(question || "").trim().split(/\s+/).filter(Boolean).length;
  const toks = [...new Set(tokenize(question))];
  return words >= 8 && toks.length === 1 && /^(business|company|account)$/.test(toks[0]);
}

export function routeBubble(text: string, pathname: string, deps: BubbleDeps): BubbleRoute {
  const t = text.trim();
  if (!t) return { kind: "answer", message: { text: BUBBLE_INTRO } };
  // Home's "Ask IDA why" (UAT click 13 Dec 2026): the recommendation's own reason, never the Home How To.
  const rec = recommendationAsked(t);
  if (rec) return { kind: "answer", message: { text: recommendationWhyWords(rec, RECOMMENDATION_PARTIAL), cta: { label: "Review recommendation", to: rec.route } } };
  if (asksAboutThisPage(t)) return { kind: "answer", message: thisPageMessage(pageEntryFor(pathname, deps.help.index), deps.help.index, deps.help.features) };
  // A How To section picked from a "Do you mean" is that section's steps, even when its name starts with "Write".
  if (AI_WORK.test(t) && !pickedOffered(t, deps.turns || [])) return { kind: "answer", message: aiWorkMessage(t, deps.help.index, deps.help.features, deps.idaBasicOnly ?? null) };
  if (ABOUT.test(t)) return { kind: "answer", message: { text: ABOUT_WORDS, cta: { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE } } };
  const turns = deps.turns || [];
  // Hello, thanks, and "take a tour" are the old step's (it starts the tour).
  const m = deps.matchIntent(t);
  const inTrouble = !![...turns].reverse().find((x) => x.from === "ida")?.basic?.trouble;
  if (!inTrouble && ((m.smalltalk && t.split(/\s+/).length <= 4) || (/\btour\b/i.test(t) && m.intent?.tour && m.score >= 10))) return freeOnly(routeLocally(t, false, deps), t, deps);
  // "Where is X": the page finder names the page and opens it; IDA Basic when it can't.
  // A long question the finder reads as one generic word ("where do I tell you what my business does and who I work for"
  // is just "business" to it) is IDA Basic's: the finder's pick is a guess (D-PBP-S6-YOURBIZ-IDA, 29 Nov 2026: it opened
  // All businesses, earlier the OLIVER Dashboard).
  if (!turns.length && intentOf(t, turns).intent === "whereis" && !finderSeesOnlyGeneric(t)) {
    // Asked on the page it names ("where do i see new service requests" on Service Requests): you're on it, never another
    // page's card (D-PBP-S1-SERVREQ-IDA, 29 Nov 2026: it answered with the Dashboard's Do today list).
    const old = freeOnly(routeLocally(t, false, deps), t, deps);
    const hereEntry = pageEntryFor(pathname, deps.help.index);
    if (old.kind === "answer" && hereEntry && namesPage(t, hereEntry.name)) {
      const m = thisPageMessage(hereEntry, deps.help.index, deps.help.features);
      return { kind: "answer", message: { ...m, text: m.text.replace(/^You're on /, "You're on it: ") } };
    }
    if (old.kind !== "answer" || realAnswer(old)) return old;
  }
  const b = basicRoute(t, turns, { index: deps.help.index, features: deps.help.features ?? null, flowNames: deps.help.flowNames || [], business: deps.business ?? null, meaning: deps.meaning ?? null, owns: deps.help.owns ?? null, here: pathname || null });
  if (b.kind === "ticket") return { kind: "ticket" };
  if (b.kind === "data") return { kind: "data", intent: b.intent, asked: b.asked, ...(b.flowName ? { flowName: b.flowName } : {}), ...(b.limit ? { limit: b.limit } : {}) };
  if (b.kind === "answer") {
    // Nothing fit: smalltalk and tours are the old step's; a page it finds by name is better than a question back.
    // A thing named with no job ("how do I use Social Hub") is the page's own answer: what it is and where.
    // review/1117 (16 Nov 2026): also when IDA Basic would ask "Do you mean ... or ...?" between two jobs the question
    // never named (the socials How To gave Social Hub a second job, and "how do I use Social Hub" became a choice).
    const noJob = (b.result.kind === "answer" || b.result.kind === "choose") && !b.result.meta.action && !turns.length && /\b(use|using|what is|what's|what are|tell me about|explain)\b/i.test(t);
    if (b.result.kind === "clarify" || noJob) {
      const old = freeOnly(routeLocally(t, false, deps), t, deps);
      if (old.kind !== "answer" || realAnswer(old)) return old;
    }
    return { kind: "answer", message: b.message, log: b.log };
  }
  return freeOnly(routeLocally(t, false, deps), t, deps);
}

/** The panel acts only on a free route; anything else is a bug, and it says so instead of calling anything. */
export function assertFree(route: { kind: string }): asserts route is BubbleRoute {
  if (!BUBBLE_KINDS.includes(route.kind as BubbleRoute["kind"])) throw new Error(`Ask IDA's free help only answers for free; "${route.kind}" is not one of its answers.`);
}
