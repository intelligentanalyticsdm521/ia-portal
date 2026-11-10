// ForecastChart — won and expected value by close month (the Deals forecast and
// its full report, SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02 pieces 2 and 3).
//
// Two series in the platform's SPARK chart order (reference_platform_palette,
// 1 Nov 2026): 1 SPARK Coral for Won, 2 IA Core Blue at 80% for Expected. One
// axis, bars from a shared baseline, a 2px gap between a month's two bars, a
// legend, a value above each bar while there are few months, and each bar's
// own tooltip. The table beside it on the report is the same numbers in rows.
import { PLATFORM_BLUE_80, PRODUCT_COLORS } from "../../../config/productTheme";
import { FORECAST_WORDS as W, monthLabel, shortMoney, type ForecastMonth } from "../../../lib/salesForecast";
import { money } from "../../../lib/salesBoard";

export const WON_COLOR = PRODUCT_COLORS.spark;
export const EXPECTED_COLOR = PLATFORM_BLUE_80;

export function ForecastChart({ months }: { months: ForecastMonth[] }) {
  if (!months.length) return <p className="text-xs text-slate-500" data-forecast-chart="empty">{W.noMonths}</p>;
  const H = 150, BASE = 128, TOP = 18, BAR = 18, GAP = 2, SLOT = 64;
  const width = Math.max(260, months.length * SLOT + 16);
  const max = Math.max(1, ...months.map((m) => Math.max(m.won, m.expected)));
  const h = (v: number) => (v > 0 ? Math.max(4, ((BASE - TOP) * v) / max) : 0);
  const labels = months.length <= 6;
  return (
    <div data-forecast-chart>
      <svg viewBox={`0 0 ${width} ${H}`} role="img" aria-label={W.chartLabel} className="h-auto w-full" style={{ maxWidth: width }}>
        <line x1={4} x2={width - 4} y1={BASE + 0.5} y2={BASE + 0.5} stroke="#E2E8F0" />
        {months.map((m, i) => {
          const x = 12 + i * SLOT;
          const bars = [
            { key: "won", v: m.won, color: WON_COLOR, name: W.won, x },
            { key: "expected", v: m.expected, color: EXPECTED_COLOR, name: W.expected, x: x + BAR + GAP },
          ];
          return (
            <g key={m.month} data-chart-month={m.month}>
              {bars.map((b) => (
                <g key={b.key}>
                  {b.v > 0 && (
                    <path
                      d={`M${b.x},${BASE} v${-(h(b.v) - 4)} q0,-4 4,-4 h${BAR - 8} q4,0 4,4 v${h(b.v) - 4} z`}
                      fill={b.color}
                      data-chart-bar={b.key}
                    >
                      <title>{`${monthLabel(m.month, new Date(), true)}: ${b.name} ${money(b.v)}`}</title>
                    </path>
                  )}
                  {labels && b.v > 0 && (
                    <text x={b.x + BAR / 2} y={BASE - h(b.v) - 4} textAnchor="middle" fontSize={9} fill="#475569">{shortMoney(b.v)}</text>
                  )}
                </g>
              ))}
              <text x={x + BAR + GAP / 2} y={BASE + 15} textAnchor="middle" fontSize={11} fill="#334155">{monthLabel(m.month)}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex gap-4 text-xs text-slate-600" data-forecast-legend>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: WON_COLOR }} />{W.won}</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: EXPECTED_COLOR }} />{W.expected}</span>
      </div>
    </div>
  );
}

export default ForecastChart;
