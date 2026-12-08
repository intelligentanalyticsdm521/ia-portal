// TimeOffSchedule - time off on Invoicing & Administration > Jobs > Schedule (STELLA Payroll paid time off, mockup
// walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html part 3 screen 3, approved by Brandon 7 Dec 2026, D17).
//   WhoIsOffWeek   the week by person: approved days show as Off for that person, paid holidays for everyone, the rest
//                  the person's job count (computer: one row per person; phone: one day at a time, Back / Next)
//   useAskFirst    the question before booking someone who is off: "Luis is off Mon 12 Jul. Book him anyway?"
//   offOnNewDay    for a job dragged to another day: is anyone on it off that day?
// Data: oliver-api routes/teamTimeOff.js (GET /team/time-off/week, /off-check). Nothing here moves a job by itself.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { IadmModal } from "../IadmModal";
import { TIME_OFF_API as API, TIME_OFF_ROUTES, TIME_OFF_WORDS as W, mondayOf, type WeekData, type OffCheck } from "../../lib/stellaPayrollTimeOff";

const todayYmd = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const cellTone = (state: string) => (state === "off" ? "bg-amber-50 text-amber-800 font-semibold" : state === "holiday" ? "bg-sky-50 text-sky-800 font-semibold" : "text-slate-700");

/** The Who's off week. Hidden for a business with no team. */
export function WhoIsOffWeek({ reloadKey = 0 }: { reloadKey?: number }) {
  const { get, ready } = useOliverApi();
  const { isPhone } = useBreakpoint();
  const [start, setStart] = useState(() => mondayOf(todayYmd()));
  const [data, setData] = useState<WeekData | null>(null);
  const [dayIdx, setDayIdx] = useState(() => { const d = new Date().getDay(); return d === 0 ? 6 : d - 1; });
  const [failed, setFailed] = useState(false);
  // Panes, not a long scroll (Codex 8 Dec 2026): the week sits shut under one line until the owner opens it, so the
  // calendar is not pushed down the page. The line already names who is off.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    get<WeekData>(API.week(start)).then((d) => { if (live) { setData(d); setFailed(false); } }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [ready, get, start, reloadKey]);
  if (failed || !data || data.people.length === 0) return null;
  const nav = (
    <span className="flex items-center gap-1">
      <button type="button" className="rounded-md border border-gray-300 px-2 py-1 text-xs" onClick={() => setStart(data.prev)} aria-label="Week before" data-tour="schedule-off-prev">‹</button>
      <button type="button" className="rounded-md border border-gray-300 px-2 py-1 text-xs" onClick={() => setStart(data.next)} aria-label="Week after" data-tour="schedule-off-next">›</button>
    </span>
  );
  const offNames = data.people.filter((p) => p.cells.some((c) => c.state === "off")).map((p) => p.name);
  const offLine = offNames.length === 0 ? "Nobody is off this week." : `Off this week: ${offNames.join(", ")}.`;
  return (
    <section className="iadm-card mb-4" aria-label={W.whoOff} data-tour="schedule-who-off" data-schedule-week={data.start}>
      <div className="iadm-card-body space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="min-h-[44px] min-w-0 flex-1 text-left" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-who-off-toggle data-tour="schedule-off-open">
            <span className="block text-sm font-bold text-slate-900">{data.title} <span className="text-xs font-semibold text-oliver-teal">{open ? "Hide the week" : "Show the week"}</span></span>
            <span className="block text-xs text-slate-500" data-who-off-line>{open ? data.week_words : offLine}</span>
          </button>
          {open && nav}
        </div>
        {!open ? null : isPhone ? (
          <div className="space-y-1.5" data-schedule-week-phone>
            <div className="flex items-center justify-between gap-2">
              <button type="button" className="rounded-md border border-gray-300 px-3 py-1.5 text-xs" disabled={dayIdx === 0} onClick={() => setDayIdx((i) => Math.max(0, i - 1))}>Back</button>
              <span className="text-sm font-semibold text-slate-800">{data.days[dayIdx]?.label}{data.days[dayIdx]?.holiday ? ` · ${data.days[dayIdx].holiday}` : ""}</span>
              <button type="button" className="rounded-md border border-gray-300 px-3 py-1.5 text-xs" disabled={dayIdx === 6} onClick={() => setDayIdx((i) => Math.min(6, i + 1))}>Next</button>
            </div>
            <ul className="divide-y divide-gray-100 rounded-md border border-gray-200">
              {data.people.map((p) => { const c = p.cells[dayIdx]; return (
                <li key={p.worker_id} className={`flex min-h-[44px] items-center justify-between gap-2 px-3 py-2 text-sm ${cellTone(c.state)}`} data-off-cell={c.state}>
                  <span className="truncate">{p.name}</span><span className="shrink-0 text-xs">{c.words || "Free"}</span>
                </li>
              ); })}
            </ul>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs" data-schedule-week-table>
              <thead><tr><th className="py-1.5 pr-2 text-left font-semibold text-slate-500">Person</th>{data.days.map((d) => <th key={d.date} className="px-1 py-1.5 text-left font-semibold text-slate-500">{d.label}</th>)}</tr></thead>
              <tbody>
                {data.people.map((p) => (
                  <tr key={p.worker_id} className="border-t border-gray-100">
                    <td className="py-1.5 pr-2 font-medium text-slate-800 whitespace-nowrap">{p.name}</td>
                    {p.cells.map((c) => <td key={c.date} className={`px-1 py-1.5 ${cellTone(c.state)}`} data-off-cell={c.state}>{c.words}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {open && <p className="text-xs text-slate-500">{data.note ? `${data.note} ` : ""}Approved time off shows as Off. <Link to={TIME_OFF_ROUTES.requests} className="font-semibold text-oliver-teal">Time off requests</Link></p>}
      </div>
    </section>
  );
}

/** The question before booking someone who is off. -> [the window to render, ask(words) resolving true for Book anyway]. */
export function useAskFirst(): [ReactNode, (words: string) => Promise<boolean>] {
  const [words, setWords] = useState<string | null>(null);
  const resolver = useRef<((yes: boolean) => void) | null>(null);
  const ask = useCallback((w: string) => new Promise<boolean>((resolve) => { resolver.current = resolve; setWords(w); }), []);
  const answer = (yes: boolean) => { resolver.current?.(yes); resolver.current = null; setWords(null); };
  const el = words ? (
    <IadmModal open onClose={() => answer(false)} product="oliver" size="confirm" eyebrow="TIME OFF" title="Book anyway?"
      footer={(
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700" onClick={() => answer(false)} data-tour="schedule-off-cancel">Cancel</button>
          <button type="button" className="rounded-md bg-oliver-teal px-3 py-2 text-xs font-semibold text-white" onClick={() => answer(true)} data-tour="schedule-off-book">{W.bookAnyway}</button>
        </div>
      )}>
      <p className="px-5 py-4 text-sm text-slate-800" data-off-ask>{words}</p>
    </IadmModal>
  ) : null;
  return [el, ask];
}

/** For a job moving to `dateYmd`: the first person on it who is off that day, as the question's words (or null). */
export async function offOnNewDay(get: <T>(path: string) => Promise<T>, jobId: string, dateYmd: string): Promise<string | null> {
  try {
    const job = await get<{ assignedWorkers?: Array<{ id?: string; worker_id?: string }> }>(`/jobs/${jobId}`);
    for (const w of job?.assignedWorkers || []) {
      const id = w.id || w.worker_id;
      if (!id) continue;
      const c = await get<OffCheck>(API.offCheck(id, { date: dateYmd }));
      if (c?.off && c.words) return c.words;
    }
  } catch { /* the check is advice: a failed read never blocks the move */ }
  return null;
}
