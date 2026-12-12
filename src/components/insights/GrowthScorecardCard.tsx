// GrowthScorecardCard - SPARK > Insights > Overview > Growth scorecard (PLAN_IDA_WORK 6.2,
// 16 Nov 2026; walks/MOCKUP_GROWTH_SCORECARD_2026-11-10.html, built as drawn: four numbers,
// the table by channel, then IDA's one recommendation).
//
// Last month's new customers by the channel their first inquiry came from, the money they
// paid, the ad spend we can see and the cost per new customer, against the plan where there
// is one. Drawn after the score band on SPARK's Insights Overview, the page whose catalog key
// (spark_ia_insights_health, SPARK Standard) gates it; the SPARK Standard plan card lists
// "Reviews hub and growth scorecard".
//
// Behind LUMEN's GROWTH_SCORECARD_ENABLED (off by default): off, the API answers
// { enabled: false } and nothing is drawn. A failed read draws nothing either: the
// Overview never breaks over this card.
import { useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { BRAND, brandColor } from "../../config/brand";
import { DELTA_COLORS } from "../../config/chartPalette";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { DataTable, type Column } from "../oliver/ui/DataTable";
import { emptyLine, rowCells, scorecardKpis, scorecardShown, dollars, type CellTone, type ScorecardPayload } from "../../lib/growthScorecard";

const ACCENT = brandColor("#EF6C33");
const ACCENT_TINT = brandColor("#EF6C331A");
const LINE = "#E2E6EF";
const MUTED = "#7A8397";
const INK = "#0B1020";
const WHO = BRAND.platformShortName;

const toneStyle = (t: CellTone): React.CSSProperties =>
  t === "good" ? { color: DELTA_COLORS.up, fontWeight: 700 }
    : t === "bad" ? { color: DELTA_COLORS.down, fontWeight: 700 }
      : t === "none" ? { color: MUTED }
        : { color: INK };

type ScRow = NonNullable<ScorecardPayload["rows"]>[number];

export function GrowthScorecardCard({ compact = false }: { compact?: boolean }) {
  const { get, ready } = useSparkApi();
  const { isPhone } = useBreakpoint();
  const [card, setCard] = useState<ScorecardPayload | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    get<ScorecardPayload>("/api/v1/ia-insights/growth-scorecard?month=last")
      .then((r) => { if (!cancelled) setCard(r); })
      .catch(() => { if (!cancelled) setCard(null); });
    return () => { cancelled = true; };
  }, [get, ready]);

  if (!scorecardShown(card)) return null;
  const kpis = scorecardKpis(card);
  return (
    <section aria-label="Growth scorecard" data-tour="insights-growth-scorecard" data-growth-scorecard
      className="flex flex-shrink-0 flex-col gap-2 rounded-[10px] border bg-white p-2.5" style={{ borderColor: LINE }}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="m-0 text-[13px] font-bold" style={{ color: INK }}>Growth scorecard</h2>
        <span className="text-[11.5px]" style={{ color: MUTED }}>{card.label}: new customers by where their first inquiry came from</span>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4" data-tour="insights-growth-numbers">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: LINE }} data-growth-kpi={k.label}>
            <div className="text-[11.5px]" style={{ color: MUTED }}>{k.label}</div>
            <div className="text-[18px] font-semibold tabular-nums leading-6" style={{ color: INK }}>{k.value}</div>
            {k.note && <div className="text-[11px]" style={{ color: MUTED }}>{k.note}</div>}
          </div>
        ))}
      </div>
      {card.rows.length && isPhone ? (
        // D-PHONE390-GROWTHSCORECARD (29 Nov 2026): the table was 640px in a 342px area. A phone gets one card per
        // channel with all seven columns (Channel, New customers, Plan, Revenue, Spend, Cost per customer, Plan cost).
        <div data-tour="insights-growth-table" data-growth-phone-cards>
          <DataTable rows={card.rows} rowKey={(r) => r.channel} rowAttrs={(r) => ({ "data-growth-row": r.channel })}
            columns={[
              { key: "channel", header: "Channel", phone: "title", render: (r) => r.channel },
              { key: "customers", header: "New customers", phone: "amount", render: (r) => <span className="tabular-nums">{r.customers}</span> },
              { key: "plan", header: "Plan", phone: "line", render: (r) => { const c = rowCells(r).plan; return <span style={toneStyle(c.tone)}>{c.text}</span>; } },
              { key: "revenue", header: "Revenue", phone: "line", render: (r) => dollars(r.revenue) },
              { key: "spend", header: "Spend", phone: "line", render: (r) => { const c = rowCells(r).spend; return <span style={toneStyle(c.tone)}>{c.text}</span>; } },
              { key: "cost", header: "Cost per customer", phone: "line", render: (r) => { const c = rowCells(r).cost; return <span style={toneStyle(c.tone)}>{c.text}</span>; } },
              { key: "planCost", header: "Plan cost", phone: "line", render: (r) => { const c = rowCells(r).planCost; return <span style={toneStyle(c.tone)}>{c.text}</span>; } },
            ] satisfies Column<ScRow>[]} />
        </div>
      ) : card.rows.length ? (
        <div className={`overflow-auto rounded-lg border ${compact ? "max-h-[132px]" : ""}`} style={{ borderColor: LINE }} data-tour="insights-growth-table">
          <table className="w-full min-w-[640px] border-collapse text-[12.5px]">
            <thead>
              <tr>
                {["Channel", "New customers", "Plan", "Revenue", "Spend", "Cost per customer", "Plan cost"].map((h) => (
                  <th key={h} className="sticky top-0 border-b bg-white px-2.5 py-1.5 text-left text-[10.5px] font-semibold uppercase tracking-wide" style={{ borderColor: LINE, color: MUTED }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {card.rows.map((r) => {
                const c = rowCells(r);
                return (
                  <tr key={r.channel} data-growth-row={r.channel}>
                    <td className="border-b px-2.5 py-1.5 font-medium" style={{ borderColor: LINE, color: INK }}>{r.channel}</td>
                    <td className="border-b px-2.5 py-1.5 tabular-nums" style={{ borderColor: LINE, color: INK }}>{r.customers}</td>
                    <td className="border-b px-2.5 py-1.5" style={{ borderColor: LINE, ...toneStyle(c.plan.tone) }}>{c.plan.text}</td>
                    <td className="border-b px-2.5 py-1.5 tabular-nums" style={{ borderColor: LINE, color: INK }}>{dollars(r.revenue)}</td>
                    <td className="border-b px-2.5 py-1.5 tabular-nums" style={{ borderColor: LINE, ...toneStyle(c.spend.tone) }}>{c.spend.text}</td>
                    <td className="border-b px-2.5 py-1.5 tabular-nums" style={{ borderColor: LINE, ...toneStyle(c.cost.tone) }}>{c.cost.text}</td>
                    <td className="border-b px-2.5 py-1.5" style={{ borderColor: LINE, ...toneStyle(c.planCost.tone) }}>{c.planCost.text}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-growth-empty>{emptyLine(card.label)}</p>
      )}
      {card.recommendation && (
        <div className="rounded-lg px-2.5 py-1.5" style={{ background: ACCENT_TINT }} data-tour="insights-growth-recommends" data-growth-recommends>
          <b className="text-[12.5px]" style={{ color: ACCENT }}>{WHO} recommends</b>
          <p className="m-0 text-[12.5px]" style={{ color: INK }}>{card.recommendation}</p>
        </div>
      )}
    </section>
  );
}

export default GrowthScorecardCard;
