// lib/contactImportAnswer.ts - the words of SPARK Contacts > Import's answer (PURE; 3.9, 16 Nov 2026).
//
// walks/MOCKUP_PLAN_LIMITS_2026-11-16.html section 5b: the answer shows in the Import drawer, not a
// browser pop-up: "Imported 400 of 500. Kept 400, held 100." then the plan's sentence and the way up
// (PlanLimitBox) when rows were held past the plan's contacts. Rows that failed for another reason
// are listed in words (the first five), as the old pop-up listed them.
import type { PlanLimit } from "./planLimit";

export interface ImportAnswer {
  headline: string;
  failureLine: string;
  failures: string[];
  limit: PlanLimit | null;
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export function importAnswer({ count, total, held, failures, limit }: {
  count: number; total: number; held: number; failures: string[]; limit: PlanLimit | null;
}): ImportAnswer {
  const headline = held > 0
    ? `Imported ${count.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}. Kept ${count.toLocaleString("en-US")}, held ${held.toLocaleString("en-US")}.`
    : count === total
      ? `Imported ${plural(count, "contact", "contacts")}.`
      : `Imported ${count.toLocaleString("en-US")} of ${plural(total, "contact", "contacts")}.`;
  // The held rows in one sentence: "100 contacts were not added: <the plan's sentence>".
  const heldLimit = held > 0 && limit
    ? { ...limit, sentence: `${plural(held, "contact was", "contacts were")} not added: ${limit.sentence}` }
    : null;
  return {
    headline,
    failureLine: failures.length ? `${plural(failures.length, "row", "rows")} did not import:` : "",
    failures,
    limit: heldLimit,
  };
}
