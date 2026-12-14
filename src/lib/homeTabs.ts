// homeTabs - the new Home's tabs (HOME_TEAM) and Work's chips, and their addresses (/app/overview?home=<tab>).
// PURE: no React, no import.meta (test/home-tabs.test.mjs, test/home-work.test.mjs).
export const HOME_TABS = [
  { id: "overview", label: "Overview" },
  { id: "work", label: "Work" },
  { id: "plan", label: "Plan" },
  { id: "calendar", label: "Calendar" },
  { id: "files", label: "Files" },
] as const;

export type HomeTab = (typeof HOME_TABS)[number]["id"];

export const WORK_CHIPS = [
  { id: "needs", label: "Needs your OK" },
  { id: "scheduled", label: "Scheduled" },
  { id: "done", label: "Done" },
] as const;

export type WorkChip = (typeof WORK_CHIPS)[number]["id"];

const HOME_TAB_IDS = new Set<string>(HOME_TABS.map(tab => tab.id));
const WORK_CHIP_IDS = new Set<string>(WORK_CHIPS.map(chip => chip.id));

export function homeTabFrom(searchParam: string | null | undefined): HomeTab {
  return searchParam && HOME_TAB_IDS.has(searchParam) ? searchParam as HomeTab : "overview";
}

/**
 * The Home tab in an address. Home's own word is ?home= (build step 4: the Plan tab hosts the plan screen, whose
 * seven tabs are its own ?tab=, so Home cannot use that word too). An older link's ?tab=<Home tab> still opens it
 * when there is no ?home=. PURE.
 */
export function homeTabOf(q: { get: (k: string) => string | null }): HomeTab {
  const home = q.get("home");
  if (home) return homeTabFrom(home);
  const legacy = q.get("tab");
  return legacy && HOME_TAB_IDS.has(legacy) ? legacy as HomeTab : "overview";
}

export function workChipFrom(param: string | null | undefined): WorkChip {
  return param && WORK_CHIP_IDS.has(param) ? param as WorkChip : "needs";
}

export function homeTabHref(tab: HomeTab, extra?: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  params.set("home", tab);
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (key !== "home" && value !== undefined) params.set(key, value);
  }
  return `/app/overview?${params.toString()}`;
}
