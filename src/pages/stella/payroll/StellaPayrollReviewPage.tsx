// StellaPayrollReviewPage - Ledger & Reporting > Payroll > Payroll review (/app/services/stella_payroll_runs?view=review,
// Forecasts with &tab=forecasts). Authority plan only (decision 7): the menu row shows only then, and anyone else who
// opens the address sees the locked card with "See Authority".
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 5 (approved by Brandon 7 Dec 2026), row for row:
//   screen 1  Quarterly payroll review, in the manager pages' Report layout: title, by-line, Talk it through in Ask
//             IDA, four tiles, the sections, Recommendations each with Talk it through
//   screen 2  Forecasts: three tiles (30, 60, 90 days), the bank line, overtime hours each payroll as bars
//             (striped = forecast), like Insights > Trends. Payroll cash is priced from OLIVER's schedule (hours x
//             rates) on the server; a payday with nothing scheduled uses the average, and basis_words says so.
//   screen 3  Talk it through opens Ask IDA with the server's message
// The numbers are worked out by code on the server; IDA writes the words when asked (POST /review/write).
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { openAskArgus } from "../../../lib/askArgusOpen";
import { StellaShell } from "../StellaShell";
import { StellaPayrollPlans } from "../../../components/stella/StellaPayrollPlans";
import { PAYROLL_WORDS as W } from "../../../lib/stellaPayroll";
import { PLAN_WORDS as PW, lockedCard, barHeights, type ForecastData, type LockedCard, type ReviewReport, type Tile2 } from "../../../lib/stellaPayrollPlans";
import { P, card, h3, faint, btn, Notice, PayrollFooter, GetPayrollHelp, PlanPill } from "./PayrollParts";

const STRIPES = `repeating-linear-gradient(135deg, ${P.stella} 0 4px, ${P.petal} 4px 8px)`;

function Tiles({ tiles, hook }: { tiles: Tile2[]; hook: string }) {
  const { isPhone } = useBreakpoint();
  return (
    <div style={{ display: "grid", gridTemplateColumns: isPhone ? "repeat(2, minmax(0,1fr))" : `repeat(${tiles.length}, minmax(0,1fr))`, gap: 10 }} data-tour={hook}>
      {tiles.map((t, i) => (
        <div key={i} style={{ ...card, display: "flex", flexDirection: "column", gap: 2 }}>
          <b style={{ fontSize: 18, color: P.ink, fontVariantNumeric: "tabular-nums" }}>{t.big}</b>
          <small style={{ fontSize: 11, color: P.muted }}>{t.small}</small>
        </div>
      ))}
    </div>
  );
}

function Locked({ lock, onSee }: { lock: LockedCard; onSee: () => void }) {
  return (
    <div style={{ ...card, background: P.tint, display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }} data-tour="payroll-review-locked">
      <div style={h3}>{lock.title}</div>
      <div style={{ fontSize: 12, color: P.stellaInk }}>{lock.words}</div>
      <button type="button" style={btn("primary")} onClick={onSee} data-tour="payroll-review-see-authority">{lock.button}</button>
    </div>
  );
}

export function StellaPayrollReviewPage() {
  const { get, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const [params, setParams] = useSearchParams();
  const tab: "review" | "forecasts" = params.get("tab") === "forecasts" ? "forecasts" : "review";
  const quarter = params.get("quarter") || "";
  const [review, setReview] = useState<ReviewReport | null>(null);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [note, setNote] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const [plans, setPlans] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      if (tab === "review") setReview(await get<ReviewReport>(`/ledger/payroll/stella/review${quarter ? `?quarter=${encodeURIComponent(quarter)}` : ""}`));
      else setForecast(await get<ForecastData>("/ledger/payroll/stella/forecasts"));
    } catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get, tab, quarter]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const write = async () => {
    if (!review?.quarter) return;
    setBusy(true); setNote(null);
    try {
      const r = await send<ReviewReport>("POST", "/ledger/payroll/stella/review/write", { quarter: review.quarter.start });
      if (r.data) setReview(r.data);
      if (r.message) setNote({ tone: "ok", text: r.message });
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const go = (next: Record<string, string>) => setParams({ view: "review", ...next });
  const talk = (message?: string) => openAskArgus({ newChat: true, message });

  const data = tab === "review" ? review : forecast;
  const lock = lockedCard(data);
  const talkTop = data?.talk || null;
  const title = tab === "review" ? review?.title || PW.payrollReview : PW.payrollReview;
  const subtitle = tab === "review" ? review?.by_words : forecast?.updated_words;
  const bars = forecast?.overtime?.bars || [];
  const heights = barHeights(bars);

  return (
    <StellaShell title={lock ? PW.payrollReview : title} subtitle={lock ? undefined : subtitle} error={error} loading={!data && !error}
      actions={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {!lock && <PlanPill name="Authority" />}
          {!lock && talkTop && <button type="button" style={btn("primary")} onClick={() => talk(talkTop.message)} data-tour="payroll-review-talk">{talkTop.label}</button>}
          <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>
        </div>
      )}>
      {data && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-review-page" data-review-tab={tab}>
          {lock ? <Locked lock={lock} onSee={() => setPlans(true)} /> : (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }} data-tour="payroll-review-tabs">
                  {PW.reviewTabs.map((t) => {
                    const on = (t === "Forecasts") === (tab === "forecasts");
                    return (
                      <button key={t} type="button" role="tab" aria-selected={on} onClick={() => go(t === "Forecasts" ? { tab: "forecasts" } : quarter ? { quarter } : {})} data-review-tab-button={t.toLowerCase()}
                        style={{ fontSize: 12, padding: "5px 12px", borderRadius: 999, cursor: "pointer", border: `1px solid ${on ? P.stella : P.petal}`, background: on ? P.stella : "#fff", color: on ? "#fff" : P.ink }}>{t}</button>
                    );
                  })}
                </div>
                {tab === "review" && (review?.quarters?.length || 0) > 1 && (
                  <select aria-label="Quarter" value={review?.quarter?.start || ""} onChange={(e) => go({ quarter: e.target.value })} data-tour="payroll-review-quarter"
                    style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "6px 9px", fontSize: 12, maxWidth: "100%" }}>
                    {review!.quarters!.map((q) => <option key={q.start} value={q.start}>{q.label}</option>)}
                  </select>
                )}
              </div>
              {note && <Notice tone={note.tone}>{note.text}</Notice>}
              {data.empty_words && <Notice tone="stella">{data.empty_words}</Notice>}

              {tab === "review" && review && (
                <>
                  {!!review.tiles?.length && <Tiles tiles={review.tiles} hook="payroll-review-tiles" />}
                  {(review.sections || []).map((s) => (
                    <div key={s.title} style={card} data-review-section={s.title}>
                      <div style={h3}>{s.title}</div>
                      <div style={{ fontSize: 12, color: P.ink }}>{s.words}</div>
                    </div>
                  ))}
                  {!!review.recommendations?.length && (
                    <div style={card} data-tour="payroll-review-recommendations">
                      <div style={h3}>{PW.recommendations}</div>
                      {review.recommendations.map((x) => (
                        <div key={x.n} style={{ padding: "9px 0", borderTop: `1px solid ${P.line}` }} data-recommendation={x.n}>
                          <div style={{ display: "flex", gap: 8, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}>
                            <b style={{ fontSize: 13, color: P.ink, flex: "1 1 220px" }}>{x.n}. {x.title}</b>
                            {x.talk && <button type="button" style={btn()} onClick={() => talk(x.talk!.message)} data-tour="payroll-review-talk-one">{x.talk.label}</button>}
                          </div>
                          <div style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>{x.words}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {(review.can_write || review.usage_words) && (
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      {review.can_write && <button type="button" style={btn("plain", busy)} disabled={busy} onClick={write} data-tour="payroll-review-write">{busy ? "Writing…" : review.write_label || "Write this quarter's review"}</button>}
                      {review.usage_words && <span style={faint}>{review.usage_words}</span>}
                    </div>
                  )}
                </>
              )}

              {tab === "forecasts" && forecast && (
                <>
                  {!!forecast.tiles?.length && <Tiles tiles={forecast.tiles} hook="payroll-forecast-tiles" />}
                  {forecast.basis_words && <div style={{ ...faint }} data-tour="payroll-forecast-basis">{forecast.basis_words}</div>}
                  {forecast.bank_words && <div style={{ ...card, background: P.tint, fontSize: 12, color: P.stellaInk }} data-tour="payroll-forecast-bank">{forecast.bank_words}</div>}
                  {forecast.overtime && bars.length > 0 && (
                    <div style={card} data-tour="payroll-forecast-overtime">
                      <div style={h3}>{forecast.overtime.title}</div>
                      <div role="img" aria-label={`${forecast.overtime.title}: ${bars.map((b) => `${b.label} ${b.hours}${b.forecast ? " forecast" : ""}`).join(", ")}`}
                        style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 150, minWidth: 0 }}>
                        {bars.map((b, i) => (
                          <div key={`${b.label}-${i}`} style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }} data-forecast-bar={b.forecast ? "forecast" : "actual"}>
                            <span style={{ fontSize: 10, color: P.ink, fontVariantNumeric: "tabular-nums" }}>{b.hours}</span>
                            <span aria-hidden style={{ width: "100%", maxWidth: 34, height: heights[i], borderRadius: "4px 4px 0 0", background: b.forecast ? STRIPES : P.stella }} />
                          </div>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 4, minWidth: 0, borderTop: `1px solid ${P.line}`, paddingTop: 4 }}>
                        {bars.map((b, i) => <span key={`${b.label}-${i}`} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", fontSize: 9, color: P.muted, overflow: "hidden" }}>{b.label}</span>)}
                      </div>
                      <div style={{ ...faint, marginTop: 8, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }} data-forecast-legend>
                        {bars.some((b) => b.forecast) && <span aria-hidden style={{ width: 14, height: 10, borderRadius: 2, background: STRIPES, display: "inline-block" }} />}
                        <span>{forecast.overtime.note && /^Striped/.test(forecast.overtime.note) ? forecast.overtime.note : [bars.some((b) => b.forecast) ? PW.forecastLegend : null, forecast.overtime.note].filter(Boolean).join(" ")}</span>
                      </div>
                    </div>
                  )}
                  {forecast.labor_per_job && (
                    <div style={{ ...card, display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }} data-forecast-labor>
                      <b style={{ fontSize: 16, color: P.ink }}>{forecast.labor_per_job.big}</b><span style={{ fontSize: 12, color: P.muted }}>{forecast.labor_per_job.small}</span>
                    </div>
                  )}
                </>
              )}
            </>
          )}
          <PayrollFooter />
        </div>
      )}
      <StellaPayrollPlans open={plans} onClose={() => setPlans(false)} show="authority" />
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

export default StellaPayrollReviewPage;
