// LeadSearchEnginesCard — how the run shared its searches among the engines,
// and how each engine stands (Brandon, 22 Oct 2026; LUMEN engineAllocation.js,
// summary_json.funnel.allocation). Founder only: LUMEN sends `search_funnel`
// only to the founder (routes/leadgenJobs.js); a customer's page never has it.
//
// Per engine: its share this run (planned and sent), searches, warm-or-hot
// leads, "x leads per search", its results and "x leads per result" (22 Oct
// 2026: a calibration run compares per result and per lead), its cost per lead, its color and the score that
// set it, what the share ladder did, its query style and its notes; the run's
// own numbers against the bands; where the emails came from and how many
// bounced. Two founder switches per engine: on / off for normal runs, and the
// query style (the quarterly review's tweak, measured against the old numbers).
import { useState } from "react";
import { Gauge, ChevronDown, ChevronRight } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import {
  type EngineAllocation, type EngineRow, COLOR_WORDS, COLOR_CLASS, ACTION_WORDS, STYLE_WORDS, MODE_WORDS,
  lpsLine, lprLine, cplPairLine, scoreLine, runLine, shareLine, guardLine, emailSourceLines, qualifiedLine,
  metricsCells, ownRequestsLine,
} from "../../lib/leadgenEngines";

// 23 Oct 2026: the "how local businesses describe themselves" style is gone (LUMEN queryStyles.js); the web engines use the standard search.
const STYLES_BY_ENGINE: Record<string, string[]> = {
  brave_search: ["default"], you_search: ["default"], mojeek_search: ["default"],
  exa_search: ["default", "find_similar"], hunter_discover: ["default", "structured"],
};

export function LeadSearchEnginesCard({ allocation, extraLines = [] }: { allocation: EngineAllocation; extraLines?: string[] }) {
  const { post } = useSparkApi();
  const [open, setOpen] = useState(true);
  const [rows, setRows] = useState<EngineRow[]>(allocation.engines || []);
  const [saying, setSaying] = useState<string | null>(null);
  const labelOf = (k: string) => (rows.find((r) => r.key === k) || { label: k }).label;
  const run = runLine(allocation);
  const guard = guardLine(allocation, labelOf);
  const sources = emailSourceLines(allocation.email_sources);

  const switchEngine = async (e: EngineRow) => {
    const off = !e.switched_off;
    setSaying(null);
    try {
      await post(`/api/v1/leadgen/engines/${encodeURIComponent(e.key)}/switch`, { off });
      setRows((list) => list.map((r) => (r.key === e.key ? { ...r, switched_off: off } : r)));
      setSaying(off ? `${e.label} is switched off for normal runs. The quarterly calibration run still tries it.` : `${e.label} is back on for normal runs.`);
    } catch (err) {
      setSaying(`${e.label} could not be changed: ${(err as Error).message}`);
    }
  };
  const setStyle = async (e: EngineRow, style: string) => {
    setSaying(null);
    try {
      await post(`/api/v1/leadgen/engines/${encodeURIComponent(e.key)}/style`, { style });
      setRows((list) => list.map((r) => (r.key === e.key ? { ...r, query_style: style } : r)));
      setSaying(`${e.label} will search with "${STYLE_WORDS[style] || style}" from the next run; its numbers until now are kept to compare against.`);
    } catch (err) {
      setSaying(`${e.label}'s search style could not be changed: ${(err as Error).message}`);
    }
  };

  return (
    <div className="rounded-xl bg-white border border-slate-200" data-testid="lead-search-engines">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between px-4 py-3 text-left">
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Gauge className="h-4 w-4 text-slate-500" /> How each search engine did
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">Founder only</span>
        </span>
        {open ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          <p className="text-[12px] text-slate-600">{MODE_WORDS[allocation.mode] || MODE_WORDS.normal}</p>
          {run && <p className="text-[12px] text-slate-800 font-medium" data-testid="engines-run-line">{run}</p>}
          {guard && <p className="text-[12px] text-amber-800" data-testid="engines-guard">{guard}</p>}
          {extraLines.filter(Boolean).map((l) => <p key={l} className="text-[12px] text-slate-700">{l}</p>)}
          <div className="overflow-x-auto -mx-4 px-4">
            <table className="min-w-full text-[12px]" data-testid="engines-table">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-1 pr-3 font-medium">Engine</th>
                  <th className="py-1 pr-3 font-medium">Share this run</th>
                  <th className="py-1 pr-3 font-medium">Searches</th>
                  <th className="py-1 pr-3 font-medium">Leads</th>
                  <th className="py-1 pr-3 font-medium">Leads per search</th>
                  <th className="py-1 pr-3 font-medium">Results</th>
                  <th className={`py-1 pr-3 font-medium ${allocation.compare === "per_record" ? "text-slate-900" : ""}`}>Leads per result</th>
                  <th className="py-1 pr-3 font-medium">Qualified</th>
                  <th className="py-1 pr-3 font-medium" title="Searching and finding prospects: the engine's searches, page reads, the AI website check and our own requests, per lead. In all: everything, email lookups and checks included, per lead.">Cost per lead</th>
                  <th className="py-1 pr-3 font-medium">Standing</th>
                  <th className="py-1 pr-3 font-medium">Search style</th>
                  <th className="py-1 pr-3 font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.key} className="border-t border-slate-100 align-top" data-testid={`engine-row-${e.key}`}>
                    <td className="py-1.5 pr-3 text-slate-900 whitespace-nowrap">
                      {e.label}
                      {e.starter && <div className="text-[11px] text-slate-500">Still in its first 60 searches</div>}
                    </td>
                    <td className="py-1.5 pr-3 tabular-nums text-slate-800 whitespace-nowrap">{shareLine(e)}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{e.searches}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{e.leads}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{lpsLine(e.lps)}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{e.records ?? "—"}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap" data-testid={`engine-lpr-${e.key}`}>{lprLine(e.lpr)}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap" data-testid={`engine-qualified-${e.key}`}>{qualifiedLine(e)}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap" data-testid={`engine-cpl-${e.key}`}>{cplPairLine(e.mcpl, e.cpl)}</td>
                    <td className="py-1.5 pr-3 min-w-[16rem]">
                      <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-semibold ${COLOR_CLASS[e.state] || COLOR_CLASS.not_enough_data}`} data-testid={`engine-state-${e.key}`}>
                        {COLOR_WORDS[e.state] || COLOR_WORDS.not_enough_data}
                      </span>
                      {e.switched_off && <span className="ml-1 text-[11px] font-semibold text-rose-700">Switched off</span>}
                      {e.review && <span className="ml-1 text-[11px] text-slate-600">For the quarterly review</span>}
                      {scoreLine(e) && <div className="text-[11px] text-slate-600 mt-0.5">{scoreLine(e)}</div>}
                      {e.window && e.window.runs > 0 && (
                        <div className="text-[11px] text-slate-500">Over its last {e.window.runs} {e.window.runs === 1 ? "run" : "runs"}: {lpsLine(e.window.lps)}, {cplPairLine(e.window.mcpl, e.window.cpl)}</div>
                      )}
                      {e.action && <div className="text-[11px] text-slate-600">{ACTION_WORDS[e.action] || ""}</div>}
                      {(e.notes || []).map((n) => <div key={n} className="text-[11px] text-slate-700 mt-0.5">{n}</div>)}
                    </td>
                    <td className="py-1.5 pr-3">
                      <select
                        className="text-[11px] border border-slate-300 rounded px-1 py-0.5 bg-white"
                        value={e.query_style || "default"}
                        onChange={(ev) => setStyle(e, ev.target.value)}
                        aria-label={`${e.label} search style`}
                        data-testid={`engine-style-${e.key}`}
                        disabled={!(STYLES_BY_ENGINE[e.key] || []).length}
                      >
                        {(STYLES_BY_ENGINE[e.key] || ["default"]).map((s) => <option key={s} value={s}>{STYLE_WORDS[s] || s}</option>)}
                      </select>
                    </td>
                    <td className="py-1.5 pr-3">
                      <button type="button" onClick={() => switchEngine(e)} className="text-[11px] font-semibold text-slate-700 underline whitespace-nowrap" data-testid={`engine-switch-${e.key}`}>
                        {e.switched_off ? "Switch on" : "Switch off"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* The lead metrics (Brandon, 23 Oct 2026): searches → records → new records → prospects → leads. */}
          {rows.some((e) => e.metrics) && (
            <div className="overflow-x-auto" data-testid="engine-metrics">
              <div className="text-[12px] font-semibold text-slate-800">Lead metrics</div>
              <p className="text-[11px] text-slate-600" data-testid="engine-metrics-leads">Leads here are every delivered lead, hot, warm or cold. The standing above counts warm or hot leads only.</p>
              {ownRequestsLine(rows) && <p className="text-[11px] text-slate-600" data-testid="engine-own-requests">{ownRequestsLine(rows)}</p>}
              <table className="min-w-full text-[12px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    {["Engine", "Searches → records → new → prospects → leads", "Cost per search", "Cost per prospect", "Cost per lead, searching and finding prospects", "Cost per lead, in all", "Prospects per search", "Leads per search", "Shares", "Lead quality", "Leads per prospect", "New search records", "Found on list pages (new)", "Exclusive", "Known", "Out of area", "Own requests", "At equal chances"].map((h) => (
                      <th key={h} className="py-1 pr-3 font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.filter((e) => e.metrics).map((e) => {
                    const c = metricsCells(e.metrics)!;
                    return (
                      <tr key={e.key} className="border-t border-slate-100 align-top" data-testid={`engine-metrics-${e.key}`}>
                        <td className="py-1.5 pr-3 whitespace-nowrap text-slate-900">
                          {e.label}
                          {e.too_few_to_judge && <div className="text-[11px] text-slate-500">{e.held ? "Too few to judge: kept at its last color and share" : "Too few to judge"}</div>}
                        </td>
                        {[c.stages, c.cps, c.cpp, c.mcpl, c.tcpl, c.pps, c.lps, c.shares, c.quality, c.plr, c.new_rate, c.list, c.exclusive, c.known, c.out_of_area, c.own, c.equal].map((v, i) => (
                          <td key={i} className="py-1.5 pr-3 whitespace-nowrap tabular-nums">{v}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.some((e) => (e.review_flags || []).length) && (
                <ul className="text-[12px] text-slate-800 list-disc pl-5 mt-1" data-testid="engine-review-flags">
                  {rows.flatMap((e) => (e.review_flags || []).map((f) => <li key={`${e.key}-${f.code}`}>For the quarterly review, {e.label}: {f.words}.</li>))}
                </ul>
              )}
            </div>
          )}
          {saying && <p className="text-[12px] text-slate-800" role="status" data-testid="engines-saying">{saying}</p>}
          {sources.length > 0 && (
            <div data-testid="email-sources">
              <div className="text-[12px] font-semibold text-slate-800">Where the emails came from</div>
              <ul className="text-[12px] text-slate-700 list-disc pl-5">
                {sources.map((l) => <li key={l}>{l}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
