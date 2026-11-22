// lib/reportLayout.ts - TOP FIVE, THEN THE FULL REPORT (A-OPS-STRATEGY-LAYOUT; scope
// scopes-and-research/SCOPE_STRATEGY_REPORT_LAYOUT_2026-11-19, mockup walks/MOCKUP_STRATEGY_REPORT_LAYOUT_2026-11-19,
// built with every Recommended answer, 22 Nov 2026).
//
// Brandon, 19 Nov 2026: "same UI design as the STELLA Financial Strategy where we try and avoid scrolling by only
// doing the top five doing well/needs you and opens to a full report." And 22 Nov, on the Strategic Business Plan:
// "there is too much on the business plan page, it needs broken down so that I can see the plan and it opens the
// document then I can see where we stand with our plan and what's going well and what needs improving."
//
// The pure half of both screens: the Strategic Business Plan page and the four strategy pages' Report tab.
//   decision 1 A  top five by money at stake: the order is LUMEN's (finding.rank, one per run), never worked out here
//   decision 2 A  five per column
//   decision 3 A  the summary switches to the full report; the address remembers it
//   decision 4 A  a fixed set of headline numbers per strategy
//   decision 5 A  a short row: the number, the name, the verdict, one line of change, IDA's note in one line
//   decision 6 A  everything else moves into the full report, and the summary names what is inside
//   decision 8    "Nothing is on track in this run." / "Nothing needs attention in this run."
import { findingValue, type Finding, type Piece } from "./businessPlan";

export const TOP_N = 5;
/** A finding as LUMEN sends it since 22 Nov 2026 (businessPlan/rank.js). Older answers lack the three fields. */
export type RankedFinding = Finding & { previous?: number | null; atStake?: number | null; rank?: number | null; goodWhen?: "up" | "down" | null };

export const REPORT_WORDS = Object.freeze({
  well: "On track",
  focus: "Needs attention, or keep an eye on",
  // The Strategic Business Plan's own two headings (Brandon, 22 Nov 2026: "what's going well and what needs improving").
  planWell: "Going well",
  planFocus: "Needs improving",
  wellEmpty: "Nothing is on track in this run.",
  focusEmpty: "Nothing needs attention in this run.",
  byMoney: "top five by money at stake",
  openFull: "Open the full report",
  back: "Back to the summary",
  rowTitle: "Opens the full report at this finding",
  notReadTitle: "Not read this run",
  allRead: "Everything for this strategy was read.",
  jump: "Jump to:",
});

export type ReportView = "summary" | "full";
/** The Report's view from the address (?view=full on a strategy page; ?show=full on the plan). PURE. */
export function reportViewFrom(v: string | null | undefined): ReportView {
  return v === "full" ? "full" : "summary";
}

const byRank = (a: RankedFinding, b: RankedFinding) => (a.rank ?? 1e9) - (b.rank ?? 1e9);
/** Both columns in LUMEN's order; with no rank (an older server) Needs attention stays ahead of Keep an eye on. PURE. */
export function rankedColumns(fs: ReadonlyArray<RankedFinding> | null | undefined): { well: RankedFinding[]; focus: RankedFinding[] } {
  const list = [...(fs || [])];
  const ranked = list.every((f) => typeof f.rank === "number");
  const well = list.filter((f) => f.verdict === "doing_well");
  const rest = list.filter((f) => f.verdict !== "doing_well");
  if (ranked) return { well: well.sort(byRank), focus: rest.sort(byRank) };
  return { well, focus: [...rest.filter((f) => f.verdict === "focus"), ...rest.filter((f) => f.verdict !== "focus")] };
}
/** The summary's two columns: at most five each, with how many there are in all. PURE. */
export function topFive(fs: ReadonlyArray<RankedFinding> | null | undefined, n: number = TOP_N): { well: { rows: RankedFinding[]; total: number }; focus: { rows: RankedFinding[]; total: number } } {
  const c = rankedColumns(fs);
  return { well: { rows: c.well.slice(0, n), total: c.well.length }, focus: { rows: c.focus.slice(0, n), total: c.focus.length } };
}
/** "5 of 18 · top five by money at stake" / "3 of 3" / "" for an empty column. PURE. */
export function columnCount(total: number, n: number = TOP_N): string {
  if (!total) return "";
  return `${Math.min(n, total)} of ${total}${total > n ? ` · ${REPORT_WORDS.byMoney}` : ""}`;
}

const valueOf = (v: number | null | undefined, unit: Finding["unit"]) => findingValue({ value: v ?? null, unit });
const money = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
/**
 * The one line of change under a row (decision 5 A): "down $9,616 from $21,217" · "down from 65.5%: about $2,216 less"
 * · "up from 0" · "level with 3" · the period when there is no number before. Only numbers the finding carries. PURE.
 */
export function changeLine(f: RankedFinding): string {
  const v = f.value;
  const p = f.previous;
  const has = (x: number | null | undefined): x is number => x !== null && x !== undefined && Number.isFinite(Number(x));
  if (!has(v) || !has(p)) {
    // A gap against the forecast or the budget IS the change: "$8,528 short of the forecast", "3 over the forecast".
    const against = /against the (forecast|budget)/i.exec(f.metric || "");
    if (has(v) && against && v !== 0 && (f.unit === "usd" || f.unit === "count")) {
      const n = f.unit === "usd" ? money(v) : Math.abs(Math.round(v)).toLocaleString("en-US");
      return `${n} ${v < 0 ? "short of" : "over"} the ${against[1].toLowerCase()}`;
    }
    if (has(f.atStake) && f.atStake > 0 && f.unit === "usd") return `${money(f.atStake)} ${Number(v) < 0 ? "short" : "over"}, ${f.period}`.trim();
    return f.period ? `${f.period}; no earlier number to compare` : "No earlier number to compare";
  }
  const was = valueOf(p, f.unit);
  if (v === p) return `level with ${was}`;
  const dir = v > p ? "up" : "down";
  if (f.unit === "usd") return `${dir} ${money(v - p)} from ${was}`;
  const stake = has(f.atStake) && f.atStake > 0 && (f.unit === "pct" || f.unit === "usd_per_hour") ? `: about ${money(f.atStake)} ${v > p ? "more" : "less"}` : "";
  return `${dir} from ${was}${stake}`;
}
/** A headline card's small line: "down from $21,217" / "level with 24" / the period. PURE. */
export function cardSub(f: RankedFinding): string {
  const v = f.value;
  const p = f.previous;
  if (p === null || p === undefined || v === null || v === undefined) return f.period || "";
  if (v === p) return `level with ${valueOf(p, f.unit)}`;
  return `${v > p ? "up" : "down"} from ${valueOf(p, f.unit)}`;
}
/** IDA's downstream note in one line: "IDA's note: Wages & Salaries ... part of this gap is that cost." PURE. */
export function noteLine(f: Pick<Finding, "downstreamNote">): string | null {
  const t = String(f.downstreamNote || "").trim().replace(/^After [A-Z ,and]+:\s*/, "");
  return t ? `IDA's note: ${t.charAt(0).toUpperCase()}${t.slice(1)}` : null;
}

/* ── the headline numbers (decision 4 A) ─────────────────────────────────── */

/** One headline: a finding by its key, or the first of a family ("spark.cost_per_customer."), or the words shown when
 *  the run has none (only where the mockup shows a card with no number). */
export interface Headline { label: string; key?: string; prefix?: string; missing?: { big: string; sub: string } }
export const HEADLINES: Readonly<Record<Piece, ReadonlyArray<Headline>>> = Object.freeze({
  oliver: [
    { label: "Finished jobs", key: "oliver.jobs_done" }, { label: "Billed for finished jobs", key: "oliver.revenue_billed" },
    { label: "Gross profit on finished jobs", key: "oliver.gross_profit" }, { label: "Gross margin on finished jobs", key: "oliver.gross_margin" },
    { label: "Money past due", key: "oliver.overdue_invoices" },
  ],
  spark: [
    { label: "New customers, all sources", key: "spark.new_customers_total" }, { label: "Paid by new customers", key: "spark.new_customer_revenue" },
    { label: "Deals won", key: "spark.close_rate" }, { label: "Cost per new customer", prefix: "spark.cost_per_customer.", missing: { big: "Not seen", sub: "no ad spend we can see" } },
  ],
  arion: [
    { label: "Form leads from your website", key: "arion.leads_from_website" }, { label: "Leads from your Google profile", key: "arion.leads_from_google_profile" },
    { label: "Leads from social", key: "arion.leads_from_social" }, { label: "Google reviews", key: "arion.google_reviews" }, { label: "Average stars", key: "arion.google_stars" },
  ],
  stella: [
    { label: "All revenue in the books", key: "stella.revenue_total" }, { label: "All expenses in the books", key: "stella.expense_total" },
    { label: "Net profit in the books", key: "stella.net_profit" }, { label: "All jobs: earnings per hour of all the work", key: "stella.earnings_per_hour.total" },
  ],
});
/** The Strategic Business Plan's own row: the business in five numbers, one or two from each strategy. */
export const PLAN_HEADLINES: ReadonlyArray<Headline> = Object.freeze([
  { label: "All revenue in the books", key: "stella.revenue_total" }, { label: "Net profit in the books", key: "stella.net_profit" },
  { label: "Money past due", key: "oliver.overdue_invoices" }, { label: "New customers, all sources", key: "spark.new_customers_total" },
  { label: "Form leads from your website", key: "arion.leads_from_website" },
]);
export interface HeadlineCard { key: string; label: string; big: string; sub: string; movement: Finding["movement"] }
/** The row's cards: a headline with no finding in this run is left out, unless it has its own words. PURE. */
export function headlineCards(set: ReadonlyArray<Headline>, fs: ReadonlyArray<RankedFinding> | null | undefined): HeadlineCard[] {
  const list = fs || [];
  const out: HeadlineCard[] = [];
  for (const h of set) {
    const f = h.key ? list.find((x) => x.key === h.key) : list.filter((x) => x.key.startsWith(h.prefix || "\u0000")).sort(byRank)[0];
    const big = f ? findingValue(f) : null;
    if (f && big !== null) out.push({ key: f.key, label: h.label, big, sub: cardSub(f), movement: f.movement });
    else if (h.missing) out.push({ key: h.key || h.prefix || h.label, label: h.label, big: h.missing.big, sub: h.missing.sub, movement: null });
  }
  return out;
}

/** "Findings cover ..." (the gray line under the headline row): each strategy's own window. */
export const PERIOD_WORDS: Readonly<Record<Piece, string>> = Object.freeze({
  oliver: "this quarter to date, against the same days of the quarter before",
  stella: "this quarter to date, against the same days of the quarter before; per hour: 12 months",
  spark: "the last 90 days, against the 90 before",
  arion: "the last 90 days, against the 90 before; Google reviews are all time",
});
export const PLAN_PERIOD_WORDS = "Money numbers cover this quarter to date; leads and customers the last 90 days.";

/** "In the full report: all 23 findings, 10 small accounts, What your jobs earn, and what IDA could not read." PURE. */
export function insideWords(parts: ReadonlyArray<string | null | false | undefined>): string {
  const p = parts.filter((x): x is string => !!x);
  if (!p.length) return "";
  const list = p.length === 1 ? p[0] : `${p.slice(0, -1).join(", ")}, and ${p[p.length - 1]}`;
  return `In the full report: ${list}.`;
}
/** What a strategy's full report holds besides the findings (decision 6 A), in the summary's words. PURE. */
export function strategyInside(piece: Piece, o: { findings: number; smallAccounts?: number; weeksLabel?: string | null; hasResults?: boolean }): string {
  return insideWords([
    `all ${o.findings} ${o.findings === 1 ? "finding" : "findings"}`,
    piece === "stella" && o.smallAccounts ? `${o.smallAccounts} small ${o.smallAccounts === 1 ? "account" : "accounts"}` : null,
    piece === "stella" ? "What your jobs earn" : null,
    piece === "spark" ? "the Growth scorecard, Each line against its target, Monthly reviews" : null,
    (piece === "oliver" || piece === "arion") && o.hasResults !== false ? (o.weeksLabel || "the weeks of the quarter") : null,
    "what IDA could not read",
  ]);
}
/** The anchor of a finding in the full report (a row on the summary opens the full report here). PURE. */
export const findingAnchor = (key: string): string => `f-${String(key).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;

/* ── the Strategic Business Plan page ────────────────────────────────────── */

export type PlanShow = "summary" | "full" | "doc" | "work";
/** What the plan page shows, from the address (?show=). PURE. */
export function planShowFrom(v: string | null | undefined): PlanShow {
  return v === "full" || v === "doc" || v === "work" ? v : "summary";
}
/** Where we stand, in at most two sentences of the plan's own summary. Never cuts a number ("$2,555.") in half. PURE. */
export function standSentences(summary: string | null | undefined, n = 2): string[] {
  const parts = String(summary || "").replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [];
  return parts.map((s) => s.trim()).filter(Boolean).slice(0, n);
}
/**
 * "Where we stand" AS THE PLAN'S WRITER WROTE IT (LUMEN businessPlan/summary.js, D-SBP-STANDS-SAYS-ON-TRACK, 22 Nov
 * 2026): one headline sentence (the verdict and the one focus), then at most 3 short lines, each on its own line.
 * The page shows the headline as the sentence and the lines right under it, and never re-words either. A summary
 * written before that (one paragraph) gives its first sentence as the headline and its second as one line. PURE.
 */
export function standLines(summary: string | null | undefined): { headline: string | null; lines: string[] } {
  const rows = String(summary || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rows.length > 1) return { headline: rows[0], lines: rows.slice(1, 4) };
  const s = standSentences(summary, 2);
  return { headline: s[0] || null, lines: s.slice(1) };
}
export const PLAN_PAGE_WORDS = Object.freeze({
  openPlan: "Open the plan",
  work: "Work on it with IDA",
  standTitle: "Where we stand",
  standEmpty: "Your plan has no summary yet. Work on it with IDA and it is written from your answers and your own numbers.",
  noRun: "Your plan is not written yet. Work on it with IDA: she asks, you answer, and she writes it from your answers and your own numbers.",
  status: (p: { version: number; status: string } | null) => (!p ? "Not written yet" : p.status === "approved" ? `Approved, version ${p.version}` : `Draft, version ${p.version} · waits for your approval`),
  fullTitle: "Full report",
  backToPage: "Back to the plan",
  docTitle: "Your plan",
});
/** What the plan's full report holds, said beside its button. PURE. */
export function planInside(o: { findings: number; steps: number; updates: number }): string {
  return insideWords([
    o.findings ? `all ${o.findings} ${o.findings === 1 ? "finding" : "findings"}` : null,
    o.steps ? `your ${o.steps} plan ${o.steps === 1 ? "step" : "steps"}` : "your plan steps",
    o.updates ? `${o.updates} ${o.updates === 1 ? "update" : "updates"} waiting for your yes` : null,
    "the four strategies and your focus", "what your jobs earn", "how it's counted", "the history",
  ]);
}
