// searchRowWhere.ts - the second line of a top bar Search row (D-SEARCH-ROWS-SHOW-INTERNAL-NAMES, 29 Nov 2026).
// It used to read "LUMEN · /app/services/spark_calendar": an internal product code and a raw address. It now
// reads the menu path the way Help and Ask IDA say where a page is ("Digital Presence > Creative Studio >
// Social Hub"), from the generated help index (help/helpIndex.json). A page with no menu row of its own
// (reached from a button on another page) reads the name of the menu group its product lives in.
// PURE: no React, no import.meta.

/** The left rail group each catalog section lives in, by the name the rail shows. */
export const RAIL_GROUP_BY_SECTION: Record<string, string> = {
  ARION: "Digital Presence",
  MY_BRAND: "Digital Presence",
  LUMEN: "CRM & Marketing",
  OLIVER: "Invoicing & Administration",
  STELLA: "Ledger & Reporting",
  FORGE: "Custom Software",
  ARGUS: "Automations & Integrations",
  CONSULTING: "Consulting",
  Shared: "Home",
};

export interface HelpPathEntry { id: string; path?: string[] | null }

/** page key -> its menu path, from the help index's entries. */
export function pathsByKey(entries: ReadonlyArray<HelpPathEntry>): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const e of entries) if (e.path && e.path.length > 0 && !m.has(e.id)) m.set(e.id, e.path);
  return m;
}

/** "CRM & Marketing > Outreach > Campaigns": never a product code, never an address. */
export function searchRowWhere(key: string, section: string, paths: ReadonlyMap<string, string[]>): string {
  const p = paths.get(key);
  if (p && p.length > 0) return p.join(" > ");
  return RAIL_GROUP_BY_SECTION[section] ?? "IDA";
}
