// planInterview.ts - THE 2027 PLAN INTERVIEW IS A NORMAL ASK IDA CHAT (approved by Brandon 20 Nov 2026, mockup
// walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html, decisions 1 to 6: "This definitely looks better and more like
// what I approved previously." / "yes approved. then you always need to make sure that things are built easy to use
// designs.").
//
//   1  one chat per strategy and year ("2027 plan: Digital Brand"); the Strategic Business Plan page's button opens it
//   2  he answers by typing a reply; chips under IDA's question fill the box; Skip is a chip; IDA's question is plain
//      chat text with ONE "Right now: ..." line from the data. No cards with system talk.
//   3  the brief, the Where-you-are report and the plan are DOCUMENTS (a card in the chat, opened in the right pane)
//   4  plan cards show the text IDA wrote, with Use it / Change it / Skip
//   5  the answers and the goal already saved carry over (they live on the server, il.strategy_flow); the brief is
//      written when the OWNER presses Write my brief
//
// This file is the pure half: which thing the chat shows now (one thing at a time), the words, how a typed reply is
// read, and the documents. The screen is components/ida/PlanInterview.tsx; the engine is LUMEN strategyFlow/flow.js.
// PURE: no React, no fetch.
import type { ChatDoc } from "./chatDocuments";
import type { CompareRow, DiscoverCard, FlowDoc, FlowView, PlanCard } from "./strategyFlow";
import { FLOW_WORDS, PLATFORM_CONSULTANT_NAME } from "./strategyFlow";

/** The one thing the chat is on now. */
export type Stage = "loading" | "off" | "question" | "brief" | "read" | "goal" | "watch" | "card" | "track" | "check" | "blocked" | "write" | "done";

/** A flow that can be drawn (not locked, not "comes next", switched on). PURE. */
export const isLive = (v: FlowView | null | undefined): boolean => !!v && v.enabled !== false && !v.locked && !v.soon && !!v.discover;

/**
 * One thing at a time: the question waiting; then Write my brief (the owner's press; `briefSkipped` when they said to
 * go on without it); then where you are and the goal; then the plan, one card at a time; the check-in day; the plan.
 */
export function stageOf(v: FlowView | null | undefined, briefSkipped = false, briefRead = true): Stage {
  if (!v) return "loading";
  if (!isLive(v)) return "off";
  if (!v.discover!.done) return "question";
  const b = v.brief;
  // Whatever came after it on the old cards (a goal already accepted), an unwritten brief is offered first: the brief
  // is the owner's to ask for, and nothing else is shown as waiting until they press Write my brief or go on without it.
  if (b && !b.written && b.canWrite && !briefSkipped) return "brief";
  // The brief is read before anything else is shown: "Looks right" moves on (the approved mockup's next reply).
  if (b && b.written && !briefRead && v.goal?.status !== "accepted") return "read";
  if (!v.goal || v.goal.status !== "accepted") return "goal";
  if (v.plan?.watchOnly && !v.plan.watchKept) return "watch";
  if (v.plan && !v.plan.watchOnly && v.plan.current) return "card";
  if (!v.track?.set) return "track";
  // "You said" beside "Your data shows": a change that waits is asked, one at a time, before anything is written.
  if (checkOf(v)) return "check";
  // Books first (Financial): the plan is not written while invoices are missing from the books.
  if (!v.written) return v.writeBlock ? "blocked" : "write";
  return "done";
}

/** The ONE check-in change waiting for the owner's yes or no (rule 4.6.2), or null. PURE. */
export function checkOf(v: FlowView | null | undefined): CompareRow | null {
  return (v?.track?.compare || []).find((r) => !!r.change && r.change.status === "waiting") || null;
}
/** The owner's bubble for a decided change: the words of the button they pressed. PURE. */
export const checkReplyWords = (status: string): string => (status === "approved" ? "Yes, change it" : "Keep what I said");

/** "Digital Brand" from "Digital Brand Strategy". PURE. */
export const shortName = (name: string | undefined | null): string => String(name || "").replace(/ Strategy$/, "");

/** The small words beside the chat's name: "question 2 of 12", "all 12 answered", "where you are", "plan card 1 of 13". PURE. */
export function progressNote(v: FlowView | null | undefined, stage: Stage): string {
  if (!v || !isLive(v)) return "";
  const d = v.discover!;
  if (stage === "question") { const c = d.cards.find((x) => x.key === d.currentKey); return `question ${c ? c.seq : d.answered + 1} of ${d.total}`; }
  if (stage === "brief" || stage === "read") return `all ${d.total} answered`;
  if (stage === "goal") return "where you are";
  if (stage === "watch") return "who does what";
  if (stage === "card") return `plan card ${(v.plan?.decided ?? 0) + 1} of ${v.plan?.total ?? 0}`;
  if (stage === "track" || stage === "check") return "your check-in";
  if (stage === "blocked") return "your books first";
  if (stage === "write") return "ready to write";
  return "your plan is written";
}

/** What the chat's box says for the thing on screen. PURE. */
export function hintOf(stage: Stage): string {
  if (stage === "question") return "Reply to IDA…";
  if (stage === "goal") return "Type a different goal, or ask why…";
  if (stage === "card") return "Or tell IDA what to change…";
  return "Reply to IDA…";
}

/**
 * The ONE line of data under a question: "Right now: 1 website form lead in 90 days, ...". Only measured lines, at
 * most two; with none, null (the question then shows why IDA asks). PURE.
 */
export function rightNow(card: Pick<DiscoverCard, "data">): string | null {
  const lines = (card.data || []).filter((d) => d.measured).slice(0, 2).map((d) => d.text.replace(/\.$/, ""));
  if (!lines.length) return null;
  // A name keeps its capital ("Google profile", never "google profile").
  const low = (s: string) => (/^[A-Z][a-z]/.test(s) && !/^(Google|Facebook|Instagram|LinkedIn|TikTok|YouTube|Bing|Apple|Yelp|Nextdoor|IDA|ARION|SPARK|OLIVER|STELLA|I)\b/.test(s) ? `${s.charAt(0).toLowerCase()}${s.slice(1)}` : s);
  return `Right now: ${lines.map(low).join("; ")}.`;
}

/** The small line under a question: the data when there is some, else why IDA asks. PURE. */
export const smallLine = (card: Pick<DiscoverCard, "data" | "why">): string => rightNow(card) || card.why;

export const SKIP_CHIP = "Skip";
/** The chips under a question: the generic examples (a tap fills the box), then Skip. PURE. */
export const chipsOf = (card: Pick<DiscoverCard, "examples">): string[] => [...(card.examples || []), SKIP_CHIP];

/**
 * A typed message while a question, the goal or a plan card is on screen: is it the owner's ANSWER, or a question for
 * IDA ("why do you ask?", "what does that mean")? A question for IDA goes to IDA like any chat message; nothing is saved.
 *
 * `answersAreQuestions`: the question on screen is answered WITH a question (production click, 20 Nov 2026, question 8
 * "What would a customer ask ChatGPT right before hiring someone like you?": the answer "What is the best software to
 * run a small business" was sent to IDA as a question and never saved). There, only words plainly said TO IDA count
 * as asking her. PURE.
 */
const TO_IDA = /^(why\b|what do you mean|what does (that|this|it) mean|what is this\b|what should i (put|say|answer)|how (do|should) i answer|can you\b|could you\b|explain\b|i don'?t understand|i'?m not sure what|help\b|tell me (why|what|how)\b|show me\b)/i;
export function replyKind(text: string, answersAreQuestions = false): "answer" | "ask" {
  const t = String(text || "").trim();
  if (!t) return "ask";
  if (TO_IDA.test(t)) return "ask";
  // The plan's Change something starts the owner's words with "Change something in my <year> Strategic Business Plan:"
  // (22 Nov 2026). That is said to IDA about the plan, never the answer to the question on screen.
  if (/^change something in my\b/i.test(t)) return "ask";
  if (answersAreQuestions) return "answer";
  if (/\?\s*$/.test(t) && /^(who|what|when|where|which|how|is|are|do|does|did|can|could|should|would|will)\b/i.test(t)) return "ask";
  return "answer";
}
/** Is this question answered WITH a question? Its own examples say so (they end with a question mark). PURE. */
export const answeredWithAQuestion = (card: Pick<DiscoverCard, "examples">): boolean => (card.examples || []).some((e) => /\?\s*$/.test(e));

/** The goal number in a typed reply ("5 a quarter", "$250k", "250,000"), or null. PURE. */
export function targetFromReply(text: string): number | null {
  const m = /(\d[\d,]*(?:\.\d+)?)\s*(k|m|thousand|million)?\b/i.exec(String(text || "").replace(/\$/g, ""));
  if (!m) return null;
  let n = Number(m[1].replace(/,/g, ""));
  const unit = (m[2] || "").toLowerCase();
  if (unit === "k" || unit === "thousand") n *= 1_000;
  if (unit === "m" || unit === "million") n *= 1_000_000;
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

type GoalLike = NonNullable<FlowView["goal"]> & {
  ask?: string; entry?: { value: number | null; prefix: string | null; suffix?: string | null; min?: number } | null;
  suggested: (NonNullable<FlowView["goal"]>["suggested"] & { value?: number; words?: string }) | null;
};

/** The goal IDA proposes, as a number and as the button's words ("Use 3 a quarter"). null: the owner types one. PURE. */
export function goalOffer(v: FlowView): { value: number; label: string; words: string; why: string | null; set: boolean } | null {
  const g = v.goal as GoalLike | null | undefined;
  if (!g) return null;
  const quarter = v.piece === "arion";
  // Growth's own words already carry the dollar sign ("$120,000"); a bare number gets the goal's prefix.
  const say = (n: number, words?: string | null) => (quarter ? `${n} a quarter` : words || `${g.entry?.prefix || ""}${n.toLocaleString("en-US")}${g.entry?.suffix || ""}`);
  if (g.target && Number.isFinite(g.target.perQuarter)) {
    const n = g.target.perQuarter;
    return { value: n, label: `Use ${say(n)}`, words: g.headline, why: null, set: true };
  }
  if (g.entry?.value && !g.needsTarget) return { value: g.entry.value, label: `Use ${say(g.entry.value)}`, words: g.headline, why: null, set: true };
  const s = g.suggested;
  const n = s ? (s.value ?? s.perQuarter) : null;
  if (!s || !n) return null;
  return { value: n, label: `Use ${say(n, s.words)}`, words: quarter ? `${n} quote ${n === 1 ? "request" : "requests"} a quarter` : say(n, s.words), why: s.why || null, set: false };
}

/**
 * What the owner's bubble says for a decided plan card: the words of the button they pressed (production click, Growth,
 * 20 Nov 2026: a step answered with I'll do it showed "Use it"). PURE.
 */
export function cardReplyWords(c: Pick<PlanCard, "status" | "change" | "reason"> & Partial<Pick<PlanCard, "column" | "kind" | "text">>, consultantName: string = PLATFORM_CONSULTANT_NAME): string {
  if (c.status === "skipped") return c.reason ? `Skip: ${c.reason}` : "Skip";
  if (c.status === "asked") return FLOW_WORDS.askConsultant(consultantName);
  if (c.status === "changed") return c.change ? `Change it: ${c.change}` : "Change it";
  if (c.kind === "draft" || c.text || !c.column) return "Use it";
  return c.column === "ida" ? "Yes, go ahead" : "I'll do it";
}

/** The buttons under a plan card: the text IDA wrote, an action, or a consultant's offer. PURE. */
export function cardButtons(c: Pick<PlanCard, "column"> & { kind?: string; draft?: string | null }, ownConsultant: boolean, consultantName: string = PLATFORM_CONSULTANT_NAME): Array<{ action: "approve" | "ask" | "write" | "change" | "skip"; label: string; primary?: boolean }> {
  if (c.column === "consultant" && !ownConsultant) return [{ action: "ask", label: FLOW_WORDS.askConsultant(consultantName), primary: true }, { action: "skip", label: "Skip" }];
  if (c.kind === "draft" && !c.draft) return [{ action: "write", label: "Write it", primary: true }, { action: "skip", label: "Skip" }];
  if (c.kind === "draft") return [{ action: "approve", label: "Use it", primary: true }, { action: "change", label: "Change it" }, { action: "skip", label: "Skip" }];
  return [{ action: "approve", label: c.column === "ida" ? "Yes, go ahead" : "I'll do it", primary: true }, { action: "change", label: "Change it" }, { action: "skip", label: "Skip" }];
}

/** The words Change it puts in the box for a plan card. PURE. */
export const CARD_CHANGE_STARTER = "Change it: ";

/* ── documents ───────────────────────────────────────────────────────────── */

/** A flow document as the chat's document card. PURE. */
export function flowChatDoc(piece: string, year: number, d: FlowDoc): ChatDoc {
  return {
    key: `flow:${piece}:${year}:${d.key}`, title: d.title, type: d.type || "Document",
    sub: d.key === "where" ? (d.kicker || "") : d.key === "brief" ? "from your answers" : "from your interview",
    status: d.key === "plan" ? "Waits for your approval" : "Click to open", tone: d.key === "plan" ? "wait" : "plain",
  };
}

/** What the pane says is still to come, in the owner's words. PURE. */
export function docsToCome(v: FlowView | null | undefined): string[] {
  if (!v || !isLive(v)) return [];
  const have = new Set((v.documents || []).map((d) => d.key));
  const short = shortName(v.name);
  const out: string[] = [];
  if (!have.has("brief")) out.push(v.discover!.done ? "Your brief shows here once it is written." : `Your brief shows here after question ${v.discover!.total}.`);
  if (!have.has("plan")) out.push(`Your ${v.year} ${short} plan shows here once the plan cards are decided.`);
  return out;
}

/** A section's tab label (a part with no heading is the brief itself). PURE. */
export const sectionLabel = (s: { heading: string | null }, i: number): string => s.heading || (i === 0 ? "Brief" : `Part ${i + 1}`);

const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** The document as one HTML file to keep (Download). PURE. */
export function docHtml(d: FlowDoc, business: string | null = null): string {
  const body = d.sections.map((s, i) => [
    `<h2>${esc(sectionLabel(s, i))}</h2>`,
    ...s.paragraphs.map((p) => `<p>${esc(p)}</p>`),
    s.bullets.length ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "",
  ].join("\n")).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.title)}</title>`
    + "<style>body{font:16px/1.6 Georgia,serif;color:#1f2430;max-width:720px;margin:40px auto;padding:0 20px}h1,h2{font-family:system-ui,Arial,sans-serif;line-height:1.25}h1{font-size:1.7em;margin-bottom:.1em}h2{font-size:1.15em;margin:1.6em 0 .3em}.k{color:#6b7280;font:14px system-ui,Arial,sans-serif;margin:0 0 1.5em}</style></head><body>"
    + `<h1>${esc(d.title)}</h1><p class="k">${esc([business, d.kicker].filter(Boolean).join(" · "))}</p>\n${body}\n</body></html>`;
}
/** The file's name: "digital-brand-brief-2027.html". PURE. */
export const docFileName = (d: Pick<FlowDoc, "title">): string => `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "document"}.html`;

/**
 * The words in front of a goal that is set. Growth's goal names itself ("Your revenue goal for 2026: $150,000"), so
 * nothing is put in front of it (production click, 20 Nov 2026: "Your 2026 goal: Your revenue goal for 2026: ..."). PURE.
 */
export function goalLine(year: number, words: string): { lead: string } {
  return { lead: /^your /i.test(String(words || "").trim()) ? "" : `Your ${year} goal: ` };
}
