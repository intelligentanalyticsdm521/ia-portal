// idaBasic/misses.ts - IDA Basic's learning log (Brandon, 16 Nov 2026: "It should learn").
//
// What it could not place (a question back), where it had to ask "Do you mean X or Y?",
// when it offered a support ticket, and how a troubleshooting step went (That fixed it /
// That didn't work), sent to LUMEN POST /api/v1/ida/basic/log (lumen.ida_basic_log,
// migration 343) so the vocabulary (vocab.ts) and the How Tos can be filled in later.
//
// NO PERSONAL DATA: the question is anonymized here, before it leaves the browser. Every
// word IDA Basic does not know (a name, a street, a company) becomes "_"; emails, links,
// phone numbers and any number of 3+ digits become "_" first. Nothing names the business
// or the person: the log row carries no business id and no user.
//
// PURE: no React, no fetch.

import { normalize, conceptWords, STOP, LEMMAS } from "./text";
import { buildCorpus } from "./corpus";
import type { LogEntry } from "./route";

export const LOG_PATH = "/api/v1/ida/basic/log";
export const LOG_EVENTS = ["miss", "clarify", "choose", "ticket_offered", "ticket_sent", "fixed", "not_fixed"] as const;
export type LogEvent = typeof LOG_EVENTS[number];

/** A few everyday words that are safe to keep (the question's shape). */
const EVERYDAY = new Set(("why what when where how who which can will would should could not no yes it is are was were do does did " +
  "have has had my our your their the a an to of for in on at with from and or but this that these those i we you they me us them " +
  "get got make made want need keep keeps still again now today help please problem problems issue error working work works").split(" "));

/** The question with everything that could name someone replaced by "_". */
export function anonymize(question: string): string {
  const known = buildCorpus().known;
  const concept = conceptWords();
  const stripped = String(question || "")
    .replace(/\S+@\S+/g, " _ ")
    .replace(/https?:\/\/\S+|www\.\S+/gi, " _ ")
    .replace(/\+?\d[\d\s().-]{6,}\d/g, " _ ")
    .replace(/\b\d{3,}\b/g, (m) => (m === "1099" ? m : "_"));
  return normalize(stripped).split(" ").map((w) => (!w || w === "_" ? "_" : (EVERYDAY.has(w) || STOP.has(w) || LEMMAS[w] || concept.has(w) || known.has(w) ? w : "_")))
    .join(" ").replace(/(_ )+_/g, "_").slice(0, 300);
}

/** The log row's body. */
export function logBody(entry: LogEntry | { event: LogEvent; question: string; intent?: string; sections?: string[]; confidence?: number }, area?: string | null): Record<string, unknown> {
  return {
    event: entry.event,
    question: anonymize(entry.question),
    intent: entry.intent || null,
    sections: (entry.sections || []).slice(0, 4),
    confidence: typeof entry.confidence === "number" ? Number(entry.confidence.toFixed(3)) : null,
    area: area || null,
  };
}
