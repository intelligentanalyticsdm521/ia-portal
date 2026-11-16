// lib/growthScorecard.ts - the Growth scorecard's words (PLAN_IDA_WORK 6.2, 16 Nov 2026;
// walks/MOCKUP_GROWTH_SCORECARD_2026-11-10.html, built as drawn).
//
// The numbers come from LUMEN GET /api/v1/ia-insights/growth-scorecard?month=last
// (services/iaInsights/growthScorecard.js). The API is behind its switch
// (GROWTH_SCORECARD_ENABLED, off by default): off, it answers { enabled: false }
// and the card is not drawn. Nothing here invents a number: no spend is "Not
// tracked", no spend means no cost per customer ("Not worked out"), no plan is
// "No plan yet" (mockup, section 1).

export interface ScorecardRow {
  channel: string;
  customers: number;
  revenue: number;
  spend: number | null;
  cost_per_customer: number | null;
  plan_customers: number | null;
  plan_cost_per_customer: number | null;
  customers_vs_plan: "ahead" | "behind" | "on_plan" | null;
  cost_vs_plan: "under" | "over" | "on_plan" | null;
}

export interface ScorecardPayload {
  enabled: boolean;
  from?: string;
  to?: string;
  label?: string;
  rows?: ScorecardRow[];
  totals?: { customers: number; revenue: number; spend: number | null; cost_per_customer: number | null };
  recommendation?: string | null;
}

/** "good" | "bad" | "none": how a plan cell reads (ahead / under is good). */
export type CellTone = "good" | "bad" | "none" | "plain";

export interface CellWords { text: string; tone: CellTone }

/** $6,420, $105, $60.50: whole dollars unless there are cents. */
export function dollars(n: number): string {
  const v = Number(n) || 0;
  const cents = Math.round(v * 100) % 100 !== 0;
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })}`;
}

/** Is the card drawn at all? Only when the switch is on and the answer is a scorecard. */
export function scorecardShown(p: ScorecardPayload | null | undefined): p is ScorecardPayload & { rows: ScorecardRow[]; totals: NonNullable<ScorecardPayload["totals"]> } {
  return !!p && p.enabled === true && Array.isArray(p.rows) && !!p.totals;
}

/** The table's cells for one channel, in the mockup's words. */
export function rowCells(r: ScorecardRow): { plan: CellWords; spend: CellWords; cost: CellWords; planCost: CellWords } {
  const plan: CellWords = r.plan_customers == null
    ? { text: "No plan yet", tone: "none" }
    : r.customers_vs_plan === "on_plan"
      ? { text: `${r.plan_customers} (on plan)`, tone: "good" }
      : { text: `${r.plan_customers} (${r.customers_vs_plan === "ahead" ? "ahead" : "behind"})`, tone: r.customers_vs_plan === "ahead" ? "good" : "bad" };
  const spend: CellWords = r.spend == null ? { text: "Not tracked", tone: "none" } : { text: dollars(r.spend), tone: "plain" };
  const cost: CellWords = r.cost_per_customer == null ? { text: "Not worked out", tone: "none" } : { text: dollars(r.cost_per_customer), tone: "plain" };
  const planCost: CellWords = r.plan_cost_per_customer == null
    ? { text: "No plan yet", tone: "none" }
    : r.cost_vs_plan == null
      ? { text: dollars(r.plan_cost_per_customer), tone: "plain" }
      : { text: `${dollars(r.plan_cost_per_customer)} (${r.cost_vs_plan === "under" ? "under" : r.cost_vs_plan === "over" ? "over" : "on plan"})`, tone: r.cost_vs_plan === "over" ? "bad" : "good" };
  return { plan, spend, cost, planCost };
}

/** The four numbers at the top: New customers, Their revenue, Ad spend we can see, Cost per new customer. */
export function scorecardKpis(p: ScorecardPayload & { rows: ScorecardRow[]; totals: NonNullable<ScorecardPayload["totals"]> }): Array<{ label: string; value: string; note?: string }> {
  const t = p.totals;
  const priced = p.rows.filter((r) => r.spend != null).map((r) => r.channel);
  return [
    { label: "New customers", value: String(t.customers) },
    { label: "Their revenue", value: dollars(t.revenue) },
    { label: "Ad spend we can see", value: t.spend == null ? "Not connected yet" : dollars(t.spend) },
    t.cost_per_customer == null
      ? { label: "Cost per new customer", value: "Not worked out", note: "(no ad spend connected yet)" }
      : { label: "Cost per new customer", value: dollars(t.cost_per_customer), note: `(${listWords(priced)} only)` },
  ];
}

/** "Google Ads", "Google Ads and Facebook", "A, B and C". */
export function listWords(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The line under an empty table: nothing is guessed. */
export function emptyLine(label: string | undefined): string {
  return `No new paying customer was recorded in ${label || "this month"}. A new customer is counted when their first OLIVER invoice is paid.`;
}
