// lib/leadSearchOptions.ts — the lead-search options on the saved search and
// the New B2B Lead Search form (Brandon, 21 Oct 2026, after score v2):
//
//   Local only        on by default: national chains and directories are left
//                     out (LUMEN caps them at cold; scoring.capOf).
//   Ideal customer    up to two yes/no questions the website check must answer
//                     yes to ("Does this property have a parking lot or large
//                     paved area?").
//   Who you sell to   roles picked from a list, plus any typed; the role picks
//                     the primary contact among Hunter's people.
//   Primary topics    what the client typed is searched first; the topics the
//                     system adds are searched once those are spent.
//
// Pure, so test/leadgen-search-options.test.mjs can pin it. The server reads
// the same names (LUMEN routes/leadgenJobs.js searchOptionsFromBody): local_only,
// ideal_questions (two at most, 160 characters each), target_roles (six at
// most, 60 characters each).

export const ROLE_CHOICES: ReadonlyArray<{ value: string; label: string }> = [
  { value: "facilities manager", label: "Facilities manager" },
  { value: "property manager", label: "Property manager" },
  { value: "office manager", label: "Office manager" },
  { value: "owner", label: "Owner" },
  { value: "operations manager", label: "Operations manager" },
];

export const MAX_IDEAL_QUESTIONS = 2;
export const MAX_ROLES = 6;
export const IDEAL_QUESTION_EXAMPLE = "Does this property have a parking lot or large paved area?";
export const LOCAL_ONLY_HELP = "National chains and directories are left out. Turn off to include them (they still score cold).";

const clean = (s: unknown, cap: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, cap);
const key = (s: string) => s.trim().toLowerCase();

/** The questions to send: trimmed, blanks dropped, two at most. */
export function idealQuestionsPayload(qs: ReadonlyArray<string>): string[] {
  return (qs || []).map((q) => clean(q, 160)).filter(Boolean).slice(0, MAX_IDEAL_QUESTIONS);
}

/** The roles to send: the ones picked (in list order), then the typed ones (comma separated), no repeats, six at most. */
export function rolesPayload(picked: ReadonlyArray<string>, other: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (r: string) => {
    const v = clean(r, 60);
    if (!v || seen.has(key(v))) return;
    seen.add(key(v));
    out.push(v);
  };
  const pickedSet = new Set((picked || []).map(key));
  for (const c of ROLE_CHOICES) if (pickedSet.has(c.value)) add(c.value);
  for (const r of String(other || "").split(/[,;\n]/)) add(r);
  return out.slice(0, MAX_ROLES);
}

/** A saved list back into the form: the listed roles ticked, the rest as typed text. */
export function rolesFromSaved(saved: ReadonlyArray<string> | null | undefined): { picked: string[]; other: string } {
  const known = new Set(ROLE_CHOICES.map((c) => c.value));
  const picked: string[] = [];
  const other: string[] = [];
  for (const r of saved || []) {
    const v = clean(r, 60);
    if (!v) continue;
    if (known.has(key(v))) { if (!picked.includes(key(v))) picked.push(key(v)); } else other.push(v);
  }
  return { picked, other: other.join(", ") };
}

/** Two question boxes from a saved list. */
export function questionsFromSaved(saved: ReadonlyArray<string> | null | undefined): [string, string] {
  const q = (saved || []).map((s) => clean(s, 160)).filter(Boolean);
  return [q[0] || "", q[1] || ""];
}

/**
 * The preview's topics, split: the ones the client typed (searched first) and
 * the ones the system added (searched after). With nothing typed every topic is
 * searched as an equal, so all of them are "yours" and nothing is "added".
 */
export function splitTopics<T extends { term: string }>(topics: ReadonlyArray<T>, typed: ReadonlyArray<string>): { primary: T[]; added: T[] } {
  const typedSet = new Set((typed || []).map((t) => key(String(t || ""))).filter(Boolean));
  if (!typedSet.size) return { primary: [...(topics || [])], added: [] };
  const primary: T[] = [];
  const added: T[] = [];
  for (const t of topics || []) (typedSet.has(key(t.term)) ? primary : added).push(t);
  return { primary, added };
}

/** "Local only · 1 ideal-customer question · sells to facilities manager, owner" for a saved search's row. */
export function optionsLine(p: { local_only?: boolean | null; ideal_questions?: string[] | null; target_roles?: string[] | null }): string {
  const parts: string[] = [];
  parts.push(p.local_only === false ? "Chains and directories included" : "Local only");
  const q = (p.ideal_questions || []).filter((s) => String(s || "").trim()).length;
  if (q) parts.push(`${q} ideal-customer question${q === 1 ? "" : "s"}`);
  const roles = (p.target_roles || []).map((r) => String(r || "").trim()).filter(Boolean);
  if (roles.length) parts.push(`sells to ${roles.join(", ")}`);
  return parts.join(" · ");
}

/** "Your topics: hoa management, property management · 12 added" — null when nothing was typed. */
export function primaryTopicsLine(p: { primary_terms?: string[] | null; expanded_terms?: string[] | null }): string | null {
  const typed = (p.primary_terms || []).map((t) => String(t || "").trim()).filter(Boolean);
  if (!typed.length) return null;
  const typedSet = new Set(typed.map(key));
  const added = (p.expanded_terms || []).filter((t) => !typedSet.has(key(String(t || "")))).length;
  return `Your topics: ${typed.join(", ")}${added ? ` · ${added} added` : ""}`;
}
