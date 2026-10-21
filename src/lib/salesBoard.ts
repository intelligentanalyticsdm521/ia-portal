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
}
export interface ForecastLine { deals: number; value: number; weighted: number; owner?: string | null }
export interface Forecast { total: ForecastLine; by_rep: ForecastLine[] | null; by_rep_note?: string | null }

const truthy = (v: unknown) => v === true || v === 1;

/** The board's columns: the open stages in order (Won and Lost close a deal; they are buttons, not columns). */
export function openStages(stages: SalesStage[]): SalesStage[] {
  return [...(stages || [])].filter((s) => !truthy(s.is_won) && !truthy(s.is_lost)).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

/** The open deals in one stage, newest first. */
export function dealsIn(deals: SalesDeal[], stageId: number): SalesDeal[] {
  return (deals || []).filter((d) => d.stage_id === stageId && d.status === "open");
}

/** A deal's win chance: its own, else its stage's. */
export function winChanceOf(deal: SalesDeal, stages: SalesStage[]): number {
  if (typeof deal.win_chance === "number") return deal.win_chance;
  return Number(stages.find((s) => s.id === deal.stage_id)?.win_probability) || 0;
}

export function money(v: number | string | null | undefined): string {
  const n = Number(v) || 0;
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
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

/** The forecast line the strip shows: "$3,400 open, $1,400 expected". */
export function forecastWords(f: Forecast | null | undefined): string | null {
  if (!f || !f.total) return null;
  return `${money(f.total.value)} open, ${money(f.total.weighted)} expected`;
}

/** The deal card's proposal button label. */
export function proposalButtonLabel(deal: SalesDeal): string {
  return deal.proposal_id ? "Open the proposal" : "Make a proposal";
}

export const SALES_WORDS = Object.freeze({
  boardTitle: "Sales pipeline",
  boardSubtitle: "One deal per person, with money attached. Make a proposal from any card; signing it makes them a Customer and the deal Won.",
  newDeal: "New deal",
  pickPerson: "Who is this deal for?",
  pickPersonHelp: "Choose someone from your Lead Inbox or your contacts. Nothing is typed twice.",
  noPeople: "Nobody matches. People come into your Lead Inbox from your website, chats and lead searches.",
  forecastByRepLocked: "The forecast by rep comes with SPARK Sales Growth.",
  proposalMoved: "They were moved from your Lead Inbox to your contacts so the proposal can go to them.",
});

/** The refusal a page shows when LUMEN refuses a new pipeline (its own words). */
export function pipelineRefusalWords(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { error?: unknown; message?: unknown };
  if (b.error === "pipeline_limit" || b.error === "pipeline_limit_unread") return typeof b.message === "string" ? b.message : null;
  return null;
}
