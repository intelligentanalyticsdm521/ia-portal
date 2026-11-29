// design/partWorking.ts - a header's or footer's Studio: did the working copy change it (PBP-30, design
// decisions 28 Nov 2026). Kept out of design/siteParts.ts so the compiler arion-api runs
// (scripts/build-server-publish.mjs) is unchanged by it.
import { ensureParts, type PartSettings, type SitePart } from "./siteParts";
import type { DesignSite } from "./schema";

/**
 * PBP-30 (28 Nov 2026): has the working copy changed the header or footer it was opened on (its sections,
 * its settings or its name)? Tick a setting, then Undo: no. The page-by-page walk found Last changed moved
 * to that day although nothing had changed: each autosave stamped it. PURE.
 */
export function workingChanged(part: SitePart, working: DesignSite): boolean {
  const doc = working.pages[0];
  if (!doc) return false;
  const settings = ((doc.ext as { part?: { settings?: PartSettings } } | undefined)?.part?.settings) ?? {};
  const name = doc.title?.trim() || part.name;
  return JSON.stringify(doc.sections) !== JSON.stringify(part.sections)
    || JSON.stringify(settings) !== JSON.stringify(part.settings ?? {})
    || name !== part.name;
}

/** The header or footer exactly as it was (its own Last changed too): an edit that was undone saves nothing new. PURE. */
export function putPartBack(real: DesignSite, part: SitePart): DesignSite {
  const s = ensureParts(real);
  if (!(s.parts ?? []).some((p) => p.id === part.id)) return real;
  return { ...s, parts: (s.parts ?? []).map((p) => (p.id === part.id ? { ...part } : p)) };
}
