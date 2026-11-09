/**
 * design/sectionLibrary.ts — Save as template for every mode (parity spec
 * item 26, S1, E12): where a builder has no account store for templates
 * (Website, Documents), a section or Container saved with Save as template is
 * kept in this browser, next to the design itself (which is saved here too),
 * and the Add template gallery lists it with a picture. Each saved one keeps
 * its look; it gets fresh ids when it is put in (insertSections).
 *
 * Also: which kind of section each one is (Top of the page, Services,
 * Reviews, Gallery, Prices, Contact, Questions, Other), for the gallery's
 * filter.
 */
import type { Section, WidgetNode } from "./schema";

export interface SavedSections {
  id: string;
  name: string;
  sections: Section[];
}

const MAX = 40;

export function readSavedSections(key: string): SavedSections[] {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && typeof x.name === "string" && Array.isArray(x.sections)) : [];
  } catch { return []; }
}

function write(key: string, list: SavedSections[]): boolean {
  try { localStorage.setItem(key, JSON.stringify(list.slice(0, MAX))); return true; } catch { return false; }
}

/** Keep these sections under a name (newest first). False when the browser would not keep it (full, or private). */
export function saveSections(key: string, name: string, sections: Section[], now: number): { ok: boolean; list: SavedSections[] } {
  const list = [{ id: `saved-${now.toString(36)}`, name: name.trim() || "My section", sections: JSON.parse(JSON.stringify(sections)) as Section[] }, ...readSavedSections(key)];
  return { ok: write(key, list), list: list.slice(0, MAX) };
}

export function removeSavedSections(key: string, id: string): SavedSections[] {
  const list = readSavedSections(key).filter((x) => x.id !== id);
  write(key, list);
  return list;
}

export type SectionKind = "top" | "services" | "reviews" | "gallery" | "prices" | "contact" | "questions" | "other";

export const SECTION_KINDS: [SectionKind, string][] = [
  ["top", "Top of the page"], ["services", "Services"], ["reviews", "Reviews"], ["gallery", "Pictures"],
  ["prices", "Prices"], ["contact", "Contact"], ["questions", "Questions"], ["other", "Other"],
];

/** What kind of section it is, from what it holds (and its name). */
export function sectionKind(s: Section): SectionKind {
  const types = new Set<string>();
  const visit = (ws: WidgetNode[]) => { for (const w of ws) { types.add(w.type); if (w.children) visit(w.children); } };
  for (const c of s.columns) visit(c.widgets);
  const name = String(s.label ?? "").toLowerCase();
  const h1 = s.columns.some((c) => c.widgets.some((w) => w.type === "heading" && (w.options?.level === "h1")));
  if (/hero|banner|welcome|top/.test(name) || h1) return "top";
  if (types.has("form") || types.has("map") || /contact/.test(name)) return "contact";
  if (types.has("testimonial") || types.has("rating") || /review|testimonial/.test(name)) return "reviews";
  if (types.has("price-table") || /price|plan/.test(name)) return "prices";
  if (types.has("accordion") || types.has("tabs") || /faq|question/.test(name)) return "questions";
  if (types.has("gallery") || types.has("carousel") || /gallery|photo|picture/.test(name)) return "gallery";
  if (types.has("icon-box") || types.has("image-box") || types.has("icon-list") || /service|feature/.test(name)) return "services";
  return "other";
}
