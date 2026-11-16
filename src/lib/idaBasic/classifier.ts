// idaBasic/classifier.ts - what kind of question it is: a multinomial naive Bayes
// classifier, trained offline from the question bank (scripts/train-ida-basic.mjs
// writes idaBasic/intentModel.json from test/fixtures/ida-basic-questions.json, the
// training split only), plus the rules that are certain (idaBasic/engine.ts intentOf).
//
//   intents   howto        "how do I add a worker"
//             whereis      "where are my invoices"
//             troubleshoot "my LinkedIn posts aren't going out"
//             data         "what should I work on today", "who owes me money"
//             account      "close my account", "change my plan"
//             followup     "and how do I disconnect it?"
//
// Features: the question's tokens (concepts and word lemmas, idaBasic/text.ts) plus a
// few cue features (a question word at the start, a negation, "my", a pronoun).
// Laplace smoothing (alpha 1). PURE: no React, no fetch.

import { normalize, tokens } from "./text";

export const INTENTS = ["howto", "whereis", "troubleshoot", "data", "account", "followup"] as const;
export type Intent = typeof INTENTS[number];

export interface NBModel {
  version: 1;
  classes: string[];
  /** Documents per class. */
  docs: Record<string, number>;
  /** Feature counts per class. */
  counts: Record<string, Record<string, number>>;
  /** Total feature count per class. */
  totals: Record<string, number>;
  vocab: number;
}

/** The cue features: how a question starts and what it leans on. */
export function cues(text: string): string[] {
  const t = normalize(text);
  const out: string[] = [];
  if (/^(how (do|can|should|would) (i|we|you)|how to|how does|can (i|you) (help|show)|is there a way|what is the way|teach me|walk me through|show me how)\b/.test(t)) out.push("cue:howdo");
  if (/^(where|can not find|could not find|i can not find|which (page|menu)|take me to|go to|open)\b/.test(t) || /\bwhere (is|are|do|can)\b/.test(t)) out.push("cue:where");
  if (/\b(not|no|never|nothing)\b/.test(t)) out.push("cue:neg");
  if (/\b(error|fail|failed|failing|broken|problem|problems|issue|issues|trouble|stuck|wrong|keeps|bug|glitch|weird)\b/.test(t)) out.push("cue:trouble");
  if (/\b(my|our)\b/.test(t)) out.push("cue:my");
  if (/\b(it|that|this|them|those|one)\b/.test(t) && t.split(" ").length <= 7) out.push("cue:pronoun");
  if (/^(and|also|what about|how about|ok|okay|so|then)\b/.test(t)) out.push("cue:and");
  if (/\b(today|this week|right now|first|next|should i|owe|owes|owed|how many|how much|who)\b/.test(t)) out.push("cue:data");
  if (/\b(account|plan|subscription|billing|bill me|charged|price|pricing|cancel|close|upgrade|downgrade)\b/.test(t)) out.push("cue:account");
  return out;
}

export function features(text: string): string[] {
  return [...tokens(text), ...cues(text)];
}

/** Train from labeled questions. */
export function train(rows: ReadonlyArray<{ q: string; intent: string }>): NBModel {
  const classes = [...new Set(rows.map((r) => r.intent))].sort();
  const docs: Record<string, number> = {};
  const counts: Record<string, Record<string, number>> = {};
  const totals: Record<string, number> = {};
  const vocab = new Set<string>();
  for (const c of classes) { docs[c] = 0; counts[c] = {}; totals[c] = 0; }
  for (const r of rows) {
    docs[r.intent] += 1;
    for (const f of features(r.q)) {
      counts[r.intent][f] = (counts[r.intent][f] || 0) + 1;
      totals[r.intent] += 1;
      vocab.add(f);
    }
  }
  return { version: 1, classes, docs, counts, totals, vocab: vocab.size };
}

/** Each class's probability for a question, best first. */
export function predict(model: NBModel, text: string): Array<{ intent: string; p: number }> {
  const n = Object.values(model.docs).reduce((a, b) => a + b, 0) || 1;
  const fs = features(text);
  const logs = model.classes.map((c) => {
    let lp = Math.log((model.docs[c] || 0) + 1) - Math.log(n + model.classes.length);
    const denom = (model.totals[c] || 0) + model.vocab + 1;
    for (const f of fs) lp += Math.log(((model.counts[c] || {})[f] || 0) + 1) - Math.log(denom);
    return { intent: c, lp };
  });
  const max = Math.max(...logs.map((x) => x.lp));
  const sum = logs.reduce((s, x) => s + Math.exp(x.lp - max), 0);
  return logs.map((x) => ({ intent: x.intent, p: Math.exp(x.lp - max) / sum })).sort((a, b) => b.p - a.p);
}
