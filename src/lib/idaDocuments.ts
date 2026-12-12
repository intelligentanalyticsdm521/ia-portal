// idaDocuments - Ask IDA's own Documents entry (Codex r12: "no direct Documents view; owners scan a long chat list"). PURE.
// One list of the documents across every chat and the plan (the written drafts and the first drafts waiting for notes),
// searchable, each with Preview in the Documents panel. The words are here so the screen and the How To say the same.
import type { PlanItem } from "./agentKnowledge";
import { docRows, draftDocStatus } from "./chatDocuments";

export const DOCS_ROLES: ReadonlyArray<string> = Object.freeze(["arion.blog", "arion.social"]);
export const DOCS_LABEL = "Documents";
export const DOCS_HEAD = "Your documents";
export const DOCS_SEARCH_LABEL = "Search documents";
export const DOCS_INTRO = "Every blog and social piece IDA and ARION have written for you, from every chat and your plan. Press Preview to read one in the Documents panel on the right.";
export const DOCS_EMPTY = "No documents yet. Ask IDA to write this month's blog posts and they show here.";
export const DOCS_NONE_FOUND = "No document matches that. Clear the search to see them all.";

/** The months read: this one, the two before and the two after (as YYYY-MM). PURE. */
export function documentMonths(now: Date = new Date(), back = 2, ahead = 2): string[] {
  const out: string[] = [];
  for (let k = -back; k <= ahead; k += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

/** The rows that are documents, each once, newest plan day first. PURE. */
export function documentRows(rows: ReadonlyArray<PlanItem>): PlanItem[] {
  const seen = new Set<string>();
  const list = docRows(rows).filter((i) => (seen.has(i.item_id) ? false : (seen.add(i.item_id), true)));
  return list.sort((a, b) => String(b.planned_at || "").localeCompare(String(a.planned_at || "")));
}

/** The documents whose title, kind or status has every word typed (case ignored). PURE. */
export function matchDocuments(rows: ReadonlyArray<PlanItem>, query: string, tz: string | null = null): PlanItem[] {
  const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...rows];
  return rows.filter((i) => {
    const hay = `${i.draft_title || ""} ${i.topic || ""} ${i.label || ""} ${i.role_key || ""} ${draftDocStatus(i, tz).words}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
