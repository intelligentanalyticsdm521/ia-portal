// idaBasic/serverCorpus.ts - the How To sections as LUMEN's meaning model reads them (16 Nov 2026; built 20 Nov 2026).
//
// Brandon approved a true embedding model for IDA Basic's meaning layer, on OUR server (LUMEN), never in the browser
// and never an outside AI (16 Nov: "server-side open embedding model, Apache/MIT only, in LUMEN"; 17 Nov:
// all-MiniLM-L6-v2 and bge-small-en-v1.5 approved for meaning search). LUMEN runs all-MiniLM-L6-v2 (Apache 2.0, the
// maker's own 8-bit file) in its own process. The sections are turned into numbers ONCE, offline: this list goes to
// LUMEN's scripts/ida-basic-meaning-build.js, which writes data/ida-basic/meaning/vectors.bin; each question is turned
// into numbers when it is asked (POST /api/v1/ida/basic/semantic). The Portal adds those cosines to the word search
// (engine.ts retrieve, TUNE_DEFAULT.meaning) and answers from the words alone whenever LUMEN's model is off, not loaded
// or slow (semanticClient.ts SEMANTIC_WAIT_MS).
//
// Write the file: node --import ./scripts/test-ts-loader.mjs scripts/build-ida-basic-corpus.mjs <outDir>
//
// PURE: no React, no fetch.

import { buildCorpus, type Corpus, type SectionDoc } from "./corpus";

export interface ServerSection {
  /** The section's id ("creative-studio-posts#steps-disconnect-a-social-channel"). */
  id: string;
  /** What the model embeds as the section: the job, the How To's title and place, then its steps. */
  text: string;
  /** Embedded one by one: the section's label and the ways an owner asks for it. A question near any one is near the section. */
  asks: string[];
}

export interface ServerCorpus {
  schema: "ida-basic-corpus";
  version: string;
  sections: ServerSection[];
}

/** FNV-1a over the text, as 8 hex characters: the corpus version LUMEN keys its vectors by. PURE. */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** One section's words for the model: job, title, place, steps (the model reads the first 256 word pieces). PURE. */
export function sectionText(d: SectionDoc): string {
  const body = [...d.steps, ...d.text].join(" ");
  return `${d.label}. ${d.topicTitle}. ${d.path}. ${body}`.replace(/\s+/g, " ").trim();
}

/**
 * The sections LUMEN embeds, each with its label and its own asks. Measured on the tuned split (20 Nov 2026): the
 * topic's asks added on top (each section of a topic) took right answers 80.8% -> 80.9% and the first bank 91.0% ->
 * 89.4%, so they are left out. PURE.
 */
export function serverCorpus(corpus: Corpus = buildCorpus()): ServerCorpus {
  const sections: ServerSection[] = corpus.docs.map((d) => ({ id: d.id, text: sectionText(d), asks: [d.label, ...d.asks].filter((a) => a && a.trim()) }));
  const version = fnv1a(JSON.stringify(sections));
  return { schema: "ida-basic-corpus", version, sections };
}

/** LUMEN's answer for one question: the nearest sections and the cosine spread. */
export interface ServerSemantic {
  version: string;
  model: string;
  /** The nearest sections by cosine (top K). */
  scores: Array<{ id: string; cos: number }>;
  /** The mean and the largest cosine over every section (to put this question's cosines on one scale). */
  mean: number;
  max: number;
}

/**
 * How sharply the model's nearness falls off (measured on the tuned split with bge-small, 20 Nov 2026: right answers
 * 80.5% at 1, 81.2% at 2, 81.4% at 3 but with 0.3 points more wrong answers; all-MiniLM-L6-v2 80.8% at 2, so 2).
 */
export const MEANING_POWER = 2;

/**
 * The cosines on the engine's scale: the best section 1, a section no nearer than the average 0 (an embedding model's
 * cosines all sit high; what matters is how far above the rest one is), then to MEANING_POWER. PURE.
 */
export function semanticMap(s: ServerSemantic | null | undefined, corpus: Corpus = buildCorpus()): Map<string, number> | null {
  if (!s || !Array.isArray(s.scores) || !s.scores.length) return null;
  const span = s.max - s.mean;
  if (!(span > 0)) return null;
  const out = new Map<string, number>();
  for (const r of s.scores) {
    if (!corpus.byId.has(r.id)) continue;
    const v = (r.cos - s.mean) / span;
    if (v > 0) out.set(r.id, Math.pow(Math.min(1, v), MEANING_POWER));
  }
  return out.size ? out : null;
}

/** A bank question's key in the meaning fixture: its words and the conversation before it. PURE. */
export function meaningKey(q: string, turns: ReadonlyArray<{ from: string; text: string }> = []): string {
  return fnv1a(`${q}\u0001${turns.map((t) => `${t.from}:${t.text}`).join("\u0002")}`);
}

/** The meaning fixture (LUMEN scripts/ida-basic-meaning-near.js): per key, [mean, max, section, cos, ...] x 10,000. */
export interface MeaningNear {
  schema: "ida-basic-meaning-near";
  model: string;
  version: string;
  k: number;
  sections: string[];
  near: Record<string, number[]>;
}

/** One fixture row as LUMEN's answer (ServerSemantic), or null. PURE. */
export function nearOf(f: MeaningNear, key: string): ServerSemantic | null {
  const row = f.near[key];
  if (!row || row.length < 4) return null;
  const scores: Array<{ id: string; cos: number }> = [];
  for (let i = 2; i + 1 < row.length; i += 2) scores.push({ id: f.sections[row[i]], cos: row[i + 1] / 1e4 });
  return { version: f.version, model: f.model, scores, mean: row[0] / 1e4, max: row[1] / 1e4 };
}
