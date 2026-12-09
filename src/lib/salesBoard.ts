// salesBoard.ts — the SPARK Sales board's words and arithmetic (pure).
//
// SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 6. The board is a
// board of records: every card is a deal about a real person (a Lead Inbox
// person or a contact), carrying value, close date, win chance and owner.
// LUMEN answers the records (routes/deals.js, routes/pipelines.js); this file
// only shapes them for the page and test/sales-board.test.mjs reads exactly
// what the page says. No React, no MSAL, no import.meta.

export interface SalesStage { id: number; name: string; sort_order: number; win_probability: number; is_won: boolean | number; is_lost: boolean | number }
export interface SalesDeal {
  id: number; pipeline_id: number; stage_id: number; contact_id: number | null; lead_id?: number | null;
  title: string; value: number | string; status: string; expected_close_date: string | null;
  win_chance?: number | null; owner_user_id?: string | null; proposal_id?: string | null;
  person_name?: string | null; person_kind?: "contact" | "lead_inbox" | null;
  last_call_outcome?: string | null; last_call_at?: string | null;
}
// The forecast's shapes and words are lib/salesForecast.ts since 2 Nov 2026 (the
// forecast on top of Deals and its full report).

const truthy = (v: unknown) => v === true || v === 1;

/** The board's columns: the open stages in order (Won and Lost close a deal; they are buttons, not columns). */
export function openStages(stages: SalesStage[]): SalesStage[] {
  return [...(stages || [])].filter((s) => !truthy(s.is_won) && !truthy(s.is_lost)).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

/** The open deals in one stage, newest first. */
/** Codex SPARK r4 (9 Dec 2026): a Board column shows about 6 compact cards, then "Show N more" (OLIVER's Kanban pattern). */
export const BOARD_COLUMN_CAP = 6;
export function visibleDeals<T>(cards: T[], expanded: boolean, cap: number = BOARD_COLUMN_CAP): T[] {
  return expanded ? cards : cards.slice(0, cap);
}
export function hiddenDealCount(total: number, expanded: boolean, cap: number = BOARD_COLUMN_CAP): number {
  return expanded ? 0 : Math.max(0, total - cap);
}

/** The list's rows: all, open, or Lost deals (optionally just the one deal that was marked lost). PURE. */
export function listRowsFor<T extends { id: number; status: string }>(deals: T[], show: "all" | "open" | "lost", focusId: number | null = null): T[] {
  if (show === "open") return deals.filter((d) => d.status === "open");
  if (show === "lost") return deals.filter((d) => d.status === "lost" && (focusId == null || d.id === focusId));
  return deals;
}

/** After Mark lost: the line that links to the Lost deals list. */
export const LOST_DONE_WORDS = { line: "Lost.", link: "See it in Lost deals ->" } as const;

export function dealsIn(deals: SalesDeal[], stageId: number): SalesDeal[] {
  return (deals || []).filter((d) => d.stage_id === stageId && d.status === "open");
}

/** A deal's win chance: its own, else its stage's. */
export function winChanceOf(deal: SalesDeal, stages: SalesStage[]): number {
  if (typeof deal.win_chance === "number") return deal.win_chance;
  return Number(stages.find((s) => s.id === deal.stage_id)?.win_probability) || 0;
}

/**
 * "$9,000", or "$489.45" when there are cents. D-CODEX-DEALS-SUM-ROUNDING (7 Dec 2026): each deal was
 * rounded to whole dollars, so the 16 open deals on the list added to $15,448 while Open said $15,450
 * (the cents of the suggested upsells). Cents show where they exist, so the rows add up to the total.
 */
export function money(v: number | string | null | undefined): string {
  const n = Number(v) || 0;
  const cents = Math.round(n * 100) % 100 !== 0;
  return `$${n.toLocaleString("en-US", cents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`;
}

/** The open deals in a few words: how many, the total, and the biggest one. PURE. */
export function openDealsLine(deals: SalesDeal[]): string {
  const open = deals.filter((d) => d.status === "open");
  if (!open.length) return "No open deals.";
  const total = open.reduce((n, d) => n + (Number(d.value) || 0), 0);
  const big = open.reduce((b, d) => ((Number(d.value) || 0) > (Number(b.value) || 0) ? d : b), open[0]);
  return `${open.length} open deal${open.length === 1 ? "" : "s"} worth ${money(total)}. Largest: ${big.title}, ${money(big.value)}.`;
}

/** An open deal for the same person with the same name and value, if there is one (warn before a second is made). PURE. */
export function sameOpenDeal(deals: SalesDeal[], person: { kind: string; id: number | string } | null, title: string, value: number | string): SalesDeal | null {
  const t = (title || "").trim().toLowerCase();
  if (!person || !t) return null;
  return deals.find((d) => d.status === "open" && d.title.trim().toLowerCase() === t && (Number(d.value) || 0) === (Number(value) || 0)
    && (person.kind === "contact" ? String(d.contact_id ?? "") === String(person.id) : String(d.lead_id ?? "") === String(person.id))) || null;
}

/** "Closes 14 Nov" / "No close date". */
export function closeWords(date: string | null | undefined): string {
  if (!date) return "No close date";
  const d = new Date(`${String(date).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "No close date";
  return `Closes ${d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })}`;
}

/** Who the deal is about, in words: "Ada Lane (Lead Inbox)". */
export function personWords(deal: SalesDeal): string {
  const name = String(deal.person_name || "").trim();
  if (!name) return "No person yet";
  return deal.person_kind === "lead_inbox" ? `${name} (Lead Inbox)` : name;
}


/** The deal card's proposal button label. */
export function proposalButtonLabel(deal: SalesDeal): string {
  return deal.proposal_id ? "Open the proposal" : "Make a proposal";
}

export const SALES_WORDS = Object.freeze({
  boardTitle: "Deals",
  boardSubtitle: "Your Sales pipeline, with what it should bring in on top. One deal per person; make a proposal from any card, and signing it makes them a Customer and the deal Won.",
  newDeal: "New deal",
  pickPerson: "Who is this deal for?",
  pickPersonHelp: "Choose the person this deal is for, from your Lead Inbox or your contacts. Search by their name or email (not the deal or service name). Nothing is typed twice.",
  noPeople: "Nobody has that name or email. A service name like Spring Cleanup goes in the deal name, after you pick the person. People come into your Lead Inbox from your website, chats and lead searches.",
  proposalMoved: "They were moved from your Lead Inbox to your contacts so the proposal can go to them.",
});

/** The picker opens on the people added most recently, not the whole list (Codex SPARK r2, 9 Dec 2026). */
export const RECENT_PEOPLE_COUNT = 5; // Codex rel-spark r2: search first, the 5 most recent customers under it

/** With nothing typed: the newest few (leads and contacts together, newest first). With a search: everyone found. PURE. */
export function pickerPeople<T extends { at?: string | null }>(people: T[], query: string): { shown: T[]; recent: boolean; more: number } {
  if (query.trim()) return { shown: people, recent: false, more: 0 };
  const t = (p: T) => (p.at ? Date.parse(p.at) || 0 : 0);
  const sorted = [...people].sort((a, b) => t(b) - t(a));
  const shown = sorted.slice(0, RECENT_PEOPLE_COUNT);
  return { shown, recent: true, more: Math.max(0, sorted.length - shown.length) };
}

/** The line over the recent list. */
export function recentPeopleWords(more: number): string {
  return more > 0 ? `Your ${RECENT_PEOPLE_COUNT} most recent customers. Type a name or email to find any of the other ${more}.` : "Your most recent customers. Type a name or email to search.";
}

/** What shows after a deal is made: where it is, so it is not hunted for on the board. */
export function dealMadeWords(title: string, stageName: string): string {
  return `Made the deal "${title || "New deal"}"${stageName ? ` in ${stageName}` : ""}. It is highlighted on the board.`;
}

/** The open deals a person already has, in words for the picker row: "1 open deal: Spring cleanup $1,200" (Codex r5). "" when none. PURE. */
export function openDealsWords(deals: SalesDeal[], person: { kind: "lead" | "contact"; id: number }): string {
  const mine = deals.filter((d) => d.status === "open"
    && (person.kind === "contact" ? String(d.contact_id ?? "") === String(person.id) : String(d.lead_id ?? "") === String(person.id)));
  if (!mine.length) return "";
  const one = (d: SalesDeal) => `${d.title} ${money(d.value)}`;
  return mine.length === 1 ? `1 open deal: ${one(mine[0])}` : `${mine.length} open deals: ${one(mine[0])} and ${mine.length - 1} more`;
}

/** The latest call on a deal card, in one line: "Called Dec 9: left voicemail" (Codex r7, 9 Dec 2026). "" when none. PURE. */
export function lastCallInline(d: Pick<SalesDeal, "last_call_outcome" | "last_call_at">): string {
  if (!d.last_call_outcome || !d.last_call_at) return "";
  const t = Date.parse(d.last_call_at);
  const day = Number.isFinite(t) ? new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
  const what: Record<string, string> = { connected: "spoke with them", voicemail: "left voicemail", no_answer: "no answer", call_back: "to call back" };
  return `Called${day ? ` ${day}` : ""}: ${what[d.last_call_outcome] || d.last_call_outcome}`;
}

/** The picker's two groups (Codex r6, 9 Dec 2026): people with NO open deal first under "No deal yet", then people who already have one. Order inside a group is kept. PURE. */
export function groupByOpenDeal<T extends { kind: "lead" | "contact"; id: number }>(people: T[], deals: SalesDeal[]): { noDeal: T[]; hasDeal: T[] } {
  const noDeal: T[] = []; const hasDeal: T[] = [];
  for (const p of people) (openDealsWords(deals, p) ? hasDeal : noDeal).push(p);
  return { noDeal, hasDeal };
}
export const NO_DEAL_YET = "No deal yet";
export const HAS_DEAL_ALREADY = "Already has an open deal";

/** A deal for someone still in the Lead Inbox: the board's "New leads" view (Codex r4, 9 Dec 2026). */
export const isNewLeadDeal = (d: Pick<SalesDeal, "person_kind">): boolean => d.person_kind === "lead_inbox";

/** The board's two views: every deal, or only the deals for new leads (open ones count). */
export function dealViewPills(deals: SalesDeal[]): Array<{ key: "all" | "new_leads"; label: string; count: number }> {
  const open = deals.filter((d) => d.status === "open");
  return [
    { key: "all", label: "All deals", count: open.length },
    { key: "new_leads", label: "New leads", count: open.filter(isNewLeadDeal).length },
  ];
}

/**
 * Codex rel-spark r2 (9 Dec 2026): the Renewals quick filter. Open renewal deals as a compact list, soonest renewal date
 * first (no date last), with the FULL date, year included. PURE.
 */
export function renewalDateWords(date: string | null | undefined): string {
  if (!date) return "No renewal date";
  const d = new Date(`${String(date).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "No renewal date";
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
export function renewalRows(deals: Array<SalesDeal & { growth_kind?: string | null }>, today: Date = new Date()): Array<{ id: number; title: string; value: number; date: string | null; dateWords: string; passed: boolean }> {
  const todayIso = today.toISOString().slice(0, 10);
  return deals
    .filter((d) => d.status === "open" && d.growth_kind === "renewal")
    .map((d) => ({ id: d.id, title: d.title, value: Number(d.value) || 0, date: d.expected_close_date ? String(d.expected_close_date).slice(0, 10) : null, dateWords: renewalDateWords(d.expected_close_date), passed: !!d.expected_close_date && String(d.expected_close_date).slice(0, 10) < todayIso }))
    .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : !a.date ? 1 : !b.date ? -1 : a.date < b.date ? -1 : 1));
}
export function renewalPill(deals: Array<SalesDeal & { growth_kind?: string | null }>): { key: "renewals"; label: string; count: number } {
  return { key: "renewals", label: "Renewals", count: renewalRows(deals).length };
}

/**
 * Codex rel-spark r3 (9 Dec 2026): the summary strip's "Renewals due: N" with each renewal's name and full date,
 * soonest first. Empty when none are due. PURE.
 */
/** A date in words that never reads as overdue by accident: a past one says "renewal date passed Nov 4, 2026". */
export function renewalWhen(r: { dateWords: string; passed: boolean }): string {
  return r.passed ? `renewal date passed ${r.dateWords}` : r.dateWords;
}
export function renewalsDue(deals: Array<SalesDeal & { growth_kind?: string | null }>, today: Date = new Date()): { label: string; items: Array<{ id: number; text: string }> } | null {
  const rows = renewalRows(deals, today);
  if (!rows.length) return null;
  return { label: `Renewals due: ${rows.length}`, items: rows.map((r) => ({ id: r.id, text: `${r.title} (${renewalWhen(r)})` })) };
}

/**
 * The line on a deal card that makes opening it unnecessary: the next step, the date it closes, and who owns it.
 * "Next: Make a proposal · Closes Thu Dec 10 · No owner yet". PURE.
 */
export function dealNextLine(nextLabel: string, closeDate: string | null | undefined, owner: string | null | undefined): string {
  let when = "No close date";
  if (closeDate) {
    const d = new Date(`${String(closeDate).slice(0, 10)}T12:00:00Z`);
    if (!Number.isNaN(d.getTime())) when = `Closes ${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).replace(",", "")}`;
  }
  return `Next: ${nextLabel} · ${when} · ${String(owner || "").trim() || "No owner yet"}`;
}

/** The List view's first line: how many open deals and what they add up to. PURE. */
export function openTotalLine(deals: SalesDeal[]): string {
  const open = deals.filter((d) => d.status === "open");
  const total = open.reduce((n, d) => n + (Number(d.value) || 0), 0);
  return `${open.length} open ${open.length === 1 ? "deal" : "deals"} · open total ${money(total)}`;
}

/** A card in two lines: the deal and its amount, then who it is for and when it closes. PURE. */
export function dealCardLines(d: SalesDeal): { top: string; bottom: string } {
  return { top: `${d.title}  ${money(d.value)}`, bottom: [personWords(d), closeWords(d.expected_close_date)].join(" · ") };
}

/** The focused confirmation after Make the deal: the lead, the amount and the stage. PURE. */
export function dealMadeCard(input: { title: string; person: string; amount: number | string | null | undefined; stage: string }): { heading: string; rows: Array<{ label: string; value: string }> } {
  return {
    heading: `Deal made: ${input.title || "New deal"}`,
    rows: [
      { label: "For", value: input.person || "No person yet" },
      { label: "Amount", value: money(input.amount) },
      { label: "Stage", value: input.stage || "First stage" },
    ],
  };
}

/** The refusal a page shows when LUMEN refuses a new pipeline (its own words). */
export function pipelineRefusalWords(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { error?: unknown; message?: unknown };
  if (b.error === "pipeline_limit" || b.error === "pipeline_limit_unread") return typeof b.message === "string" ? b.message : null;
  return null;
}
