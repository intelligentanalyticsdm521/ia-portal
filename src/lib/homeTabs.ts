export const HOME_TABS = [
  { id: "overview", label: "Overview" },
  { id: "work", label: "Work" },
  { id: "plan", label: "Plan" },
  { id: "calendar", label: "Calendar" },
  { id: "files", label: "Files" },
] as const;

export type HomeTab = (typeof HOME_TABS)[number]["id"];

const HOME_TAB_IDS = new Set<string>(HOME_TABS.map(tab => tab.id));

export function homeTabFrom(searchParam: string | null | undefined): HomeTab {
  return searchParam && HOME_TAB_IDS.has(searchParam) ? searchParam as HomeTab : "overview";
}

export function homeTabHref(tab: HomeTab, extra?: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  params.set("tab", tab);
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (key !== "tab" && value !== undefined) params.set(key, value);
  }
  return `/app/overview?${params.toString()}`;
}
