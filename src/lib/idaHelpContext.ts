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
// PURE: no React, no fetch. test/ask-ida-connect-channel.test.mjs.

import { searchHelp, tokenize, goodHit, type HelpEntry, type HelpIndex } from "./helpAnswer";
import { topicById, pathWords } from "../help/topics";

export interface HelpExcerpt {
  /** "Blog and social posts: Steps: connect LinkedIn, Facebook or Instagram". */
  title: string;
  /** "Digital Presence → Creative Studio → Social Hub". */
  path: string;
  text: string;
}

/** How much help travels with one question (LUMEN clips to the same). */
export const HELP_EXCERPTS_MAX = 3;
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
  return scored.slice(0, max).map(({ s, body }) => ({ title: `${t.title}: ${s.heading}`, path: pathWords(t.path), text: clip(body, HELP_EXCERPT_CHARS) }));
}

function entryExcerpt(e: HelpEntry): HelpExcerpt {
  const steps = (e.steps || []).map((x, i) => `${i + 1}. ${x}`).join("\n");
  return { title: e.name, path: (e.path || []).join(" → "), text: clip([e.answer || "", steps].filter(Boolean).join("\n"), HELP_EXCERPT_CHARS) };
}

/** The help that fits a question, at most HELP_EXCERPTS_MAX pieces; [] when nothing fits. */
export function helpExcerptsFor(question: string, index: HelpIndex): HelpExcerpt[] {
  const q = String(question || "").trim();
  if (!q) return [];
  const { hits } = searchHelp(q, index, 4);
  const qTokens = new Set(tokenize(q));
  const out: HelpExcerpt[] = [];
  const seen = new Set<string>();
  for (const h of hits) {
    if (!goodHit(h) || out.length >= HELP_EXCERPTS_MAX) continue;
    const pieces = h.entry.kind === "topic" && h.entry.topic ? bestSections(h.entry.topic, qTokens, 2) : [entryExcerpt(h.entry)];
    for (const p of pieces) {
      if (out.length >= HELP_EXCERPTS_MAX || seen.has(p.title) || !p.text) continue;
      seen.add(p.title);
      out.push(p);
    }
  }
  return out;
}
