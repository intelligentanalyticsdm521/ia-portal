// Job Board Kanban: a column shows at most KANBAN_COLUMN_CAP cards, then
// "Show N more" (Codex money-loop r12, layout 3: the board needed a long
// vertical scroll). Pure, so the rule is tested without a browser.
export const KANBAN_COLUMN_CAP = 6;

export function visibleCards<T>(cards: T[], expanded: boolean, cap: number = KANBAN_COLUMN_CAP): T[] {
  return expanded ? cards : cards.slice(0, cap);
}

export function hiddenCards(total: number, expanded: boolean, cap: number = KANBAN_COLUMN_CAP): number {
  return expanded ? 0 : Math.max(0, total - cap);
}

/** The one-line card text: customer, time, then the status shown beside it. */
export function cardLine(customer: string | null | undefined, title: string | null | undefined, when: string | null | undefined): string {
  return [(customer || "").trim() || (title || "").trim() || "(untitled)", when].filter(Boolean).join(" · ");
}
