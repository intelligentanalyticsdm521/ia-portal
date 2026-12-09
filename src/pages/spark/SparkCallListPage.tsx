// SparkCallListPage - CRM & Marketing -> Outreach -> Call list.
//
// Process-flow phase 1 (2026-10-14); the call day build (21 Oct 2026).
// A workflow's "Create a call task" step, or "Add to call list" (the Lead Inbox
// and the contact window), puts a call on this list (lumen.contact_task,
// task_type 'call'). One row per open call: a contact's, or a person still in
// the Lead Inbox. Hottest first (lib/callList.ts): highest score, then the
// latest open or click, then priority, then the earliest due; Sort by changes
// that to Due date or Last engagement. The filters (workflow, source or saved
// search, score, lifecycle status, due, priority, tag, fit) combine, show a count
// each, and stay in the address so a refresh keeps them.
//
// 18 Nov 2026 (lead fit check, approved mockup screen 4): the Fit pill beside
// Score, the Fit filter, and "Open the call with" + the opener under the phone
// number when the row has one (Pro and up; the server sends fit null otherwise).
//
// Clicking a row opens the person's own window (SparkContactModal for a
// contact, SparkLeadModal for a Lead Inbox lead): notes, tags, lifecycle status
// and the outcome buttons are there; closing it reads the list again. The five
// outcome buttons stay on the row too: each writes the tag of the same name,
// moves the call along, and Booked moves the lifecycle status forward.
//
//   GET  /api/v1/call-tasks?status=open
//   POST /api/v1/call-tasks/:id/outcome { outcome }
import { UsageChip } from "../../components/spark/UsageChip";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkContactModal } from "../../components/spark/SparkContactModal";
import { SparkLeadModal } from "../../components/spark/SparkLeadModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { stageLabel } from "../../lib/lifecycleStages";
import {
  CALL_OUTCOMES, CALL_SORTS, callCountWords, callTodayWords, CALL_TODAY_ORDER_WORDS, NO_FILTERS, activeFilterCount, applyOutcome, bandOfRow, dueWords, facetCounts,
  callDetailRows, callRowsToShow, callSummaryLine, calledFollowUpNote, canFollowUp, filterCallTasks, followUpDaysOf, followUpSetWords, normalizeCallTask, outcomeWords, priorityWords, readFilters, sortBy, sortCallTasks, telHref, whyNowWords,
  writeFilters, type CallFilters, type CallOutcome, type CallSort, type CallTask, type FacetOption,
} from "../../lib/callList";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { type FitVerdict, fitPill } from "../../lib/leadFit";
import { Phone } from "lucide-react";
import { filtersButtonWords } from "../../lib/leadInboxView";

const HEAT_CLASS: Record<string, string> = {
  hot: "bg-rose-100 text-rose-800",
  warm: "bg-amber-100 text-amber-800",
  cold: "bg-sky-100 text-sky-800",
  none: "bg-slate-100 text-slate-600",
};

function FilterSelect({ label, value, all, options, onChange, testId }: {
  label: string; value: string | null; all: number; options: FacetOption[];
  onChange: (v: string | null) => void; testId: string;
}) {
  // A chosen value no row carries any more still shows, with 0.
  const opts = value && !options.some((o) => o.value === value) ? [...options, { value, label: value, count: 0 }] : options;
  return (
    <label className="flex flex-col text-[11px] font-semibold uppercase tracking-wide text-slate-500">
      {label}
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="mt-0.5 max-w-[14rem] rounded border border-slate-300 bg-white px-2 py-1 text-xs font-normal normal-case tracking-normal text-slate-800"
        data-call-filter={testId}
      >
        <option value="">All ({all})</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label} ({o.count})</option>)}
      </select>
    </label>
  );
}

/** The Fit pill beside Score; hover = the reasons. Nothing when the row has no fit. */
function FitPill({ fit }: { fit: CallTask["fit"] }) {
  const p = fit ? fitPill(fit.verdict) : null;
  if (!p || !fit) return null;
  return (
    <span title={fit.reasons.join(" ") || undefined} data-call-fit={p.verdict}
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.className}`}>
      {p.label}
    </span>
  );
}

/** "Open the call with" + the line, under the phone number, when the row has one. */
function Opener({ fit }: { fit: CallTask["fit"] }) {
  if (!fit?.opener) return null;
  return (
    <div className="mt-1.5 max-w-[22rem] rounded border border-slate-200 border-l-4 border-l-orange-500 bg-slate-50 px-2 py-1.5 text-[12px] text-slate-800 whitespace-normal" data-call-opener>
      <div className="text-[10px] font-bold uppercase tracking-wider text-orange-800">Open the call with</div>
      {fit.opener}
    </div>
  );
}

export function SparkCallListPage() {
  const { get, post, ready } = useSparkApi();
  const { isPhone } = useBreakpoint();
  const location = useLocation();
  const navigate = useNavigate();
  const [rows, setRows] = useState<CallTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<number, string>>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  // On a short window the plan-usage meters leave the header and sit behind a button in the filter row (Codex r8).
  const [usageOpen, setUsageOpen] = useState(false);
  // Details: the fields a one-line row does not carry, one tap away (Codex r7, Gate D: a tooltip is not a place on touch).
  const [detailsOpen, setDetailsOpen] = useState<number[]>([]);
  const toggleDetails = (id: number) => setDetailsOpen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const detailsToggle = (t: CallTask, cls = "") => (
    <button type="button" className={`spark-btn spark-btn-sm spark-btn-secondary shrink-0 !px-1.5 !py-0 !text-[11px] ${cls}`} aria-expanded={detailsOpen.includes(t.task_id)}
      onClick={(e) => { e.stopPropagation(); toggleDetails(t.task_id); }} data-call-details-toggle={t.task_id}>
      {detailsOpen.includes(t.task_id) ? "▾" : "▸"} Details
    </button>
  );
  const detailsPanel = (t: CallTask) => (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-slate-700" data-call-details={t.task_id}>
      {callDetailRows(t).map((d) => (<Fragment key={d.label}><dt className="font-semibold text-slate-500">{d.label}</dt><dd className="[overflow-wrap:anywhere]">{d.value}</dd></Fragment>))}
    </dl>
  );
  const [open, setOpen] = useState<{ kind: "contact" | "lead"; id: number; taskId: number } | null>(null);

  const { filters, sort } = useMemo(() => readFilters(location.search), [location.search]);
  const setFilters = useCallback((next: Partial<CallFilters>, nextSort: CallSort = sort) => {
    navigate({ search: writeFilters({ ...filters, ...next }, nextSort, location.search) }, { replace: true });
  }, [filters, sort, navigate, location.search]);

  const load = useCallback(async (quiet = false) => {
    if (!ready) return;
    if (!quiet) { setLoading(true); setError(null); }
    try {
      const r = await get<{ data: Array<Record<string, unknown>> }>("/api/v1/call-tasks?status=open");
      setRows((r?.data || []).map(normalizeCallTask));
    } catch (err) { if (!quiet) setError(err); }
    finally { if (!quiet) setLoading(false); }
  }, [get, ready]);
  useEffect(() => { void load(); }, [load]);

  const now = Date.now();
  const facets = useMemo(() => facetCounts(rows, filters, now), [rows, filters]); // eslint-disable-line react-hooks/exhaustive-deps
  // Score is the hot-first order; Due date and Last engagement keep it as the tiebreaker.
  const shown = useMemo(() => {
    const kept = filterCallTasks(rows, filters, now);
    return sort === "score" ? sortCallTasks(kept) : sortBy(kept, sort, now);
  }, [rows, filters, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  // Q11: "follow up in N days" typed beside a row's buttons; Called turns it into the lead's follow-up.
  const [followDays, setFollowDays] = useState<Record<number, string>>({});
  const followUpBox = (t: CallTask) => canFollowUp(t) ? (
    <label key="follow-up" className="flex flex-nowrap items-center gap-x-1.5 whitespace-nowrap text-[11px] text-slate-600" data-call-follow-up>
      Follow up in
      <input type="number" min={1} max={365} inputMode="numeric" value={followDays[t.task_id] ?? ""} placeholder="days"
        onChange={(e) => setFollowDays((m) => ({ ...m, [t.task_id]: e.target.value }))}
        className="w-16 rounded border border-slate-300 px-1.5 py-0 text-xs" data-call-follow-up-days aria-label="Follow up in how many days" />
      days <span className="whitespace-nowrap text-slate-400">(set when you click Called)</span>
    </label>
  ) : null;

  async function record(t: CallTask, outcome: CallOutcome) {
    setBusy(t.task_id); setNotice(null);
    setRowError((e) => { const n = { ...e }; delete n[t.task_id]; return n; });
    try {
      const r = await post<{ data?: Record<string, unknown> } & Record<string, unknown>>(`/api/v1/call-tasks/${t.task_id}/outcome`, { outcome });
      const body = (r && typeof r === "object" && r.data && typeof r.data === "object") ? r.data : r;
      const updated = body && typeof body === "object" && (body as Record<string, unknown>).task_id != null ? normalizeCallTask(body as Record<string, unknown>) : null;
      setRows((list) => applyOutcome(list, updated, t.task_id));
      let words = outcomeWords(outcome, t.name);
      const days = outcome === "called" && canFollowUp(t) ? followUpDaysOf(followDays[t.task_id]) : null;
      if (days) {
        try {
          await post(`/api/v1/leads/${t.lead_id}/notes`, { content: calledFollowUpNote(t.name || t.business, days), follow_up_days: days });
          words = `${words} ${followUpSetWords(days)}`;
          setFollowDays((m) => { const n = { ...m }; delete n[t.task_id]; return n; });
        } catch (err) {
          words = `${words} The follow-up was not saved. ${apiErrorMessage(err)}`;
        }
      }
      setNotice(words);
    } catch (err) {
      setRowError((e) => ({ ...e, [t.task_id]: `That was not saved. ${apiErrorMessage(err)}` }));
    } finally { setBusy(null); }
  }

  function openRow(t: CallTask) {
    if (t.kind === "lead" && t.lead_id) setOpen({ kind: "lead", id: t.lead_id, taskId: t.task_id });
    else if (t.contact_id) setOpen({ kind: "contact", id: t.contact_id, taskId: t.task_id });
  }
  function closeWindow() {
    setOpen(null);
    void load(true);
  }

  const filtersSet = activeFilterCount(filters);
  const [showAll, setShowAll] = useState(false);
  const visible = callRowsToShow(shown, showAll);
  const firstCall = shown.length ? callSummaryLine(shown, now).replace(/^\d+ calls?\. /, "") : "";
  const subtitle = `${callTodayWords(rows.map((r) => r.due_at), now)}${filtersSet ? `, ${shown.length} shown` : ""}${firstCall ? `. ${firstCall}` : ""}`;

  return (
    <SparkPageShell
      title="Call list"
      subtitle={subtitle}
      wrapSubtitle
      meters={<div className="hidden [@media(min-height:700px)]:block" data-call-usage><UsageChip /></div>}
      help="Your workflows add a call here when someone is worth a phone call, and you can add anyone yourself with Add to call list (Lead Inbox, or a contact's window). The highest scores are at the top. Click a row to open the person: add a note, change their tags or lifecycle status. After each call, press the button for how it went: it tags the person, and Booked also moves their lifecycle status forward."
      loading={loading}
      error={error}
      filters={(
        <>
        {/* D-PHONE390-CALLLIST (29 Nov 2026): ten drop-downs filled the first screen before the first person. On a
            phone they fold behind one Filters button (with the count of filters set); a computer shows them as before. */}
        {/* Folded behind one Filters button on every screen (Codex r5, 9 Dec 2026): ten drop-downs pushed the first calls
            below the fold at 800 px. The order line stays in view; the count of filters set is on the button. */}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen} aria-controls="call-filters-panel"
            className={`spark-btn spark-btn-sm spark-btn-secondary ${isPhone ? "min-h-[44px]" : ""}`} data-call-filters-button>
            {filtersButtonWords(filtersSet)} {filtersOpen ? "▴" : "▾"}
          </button>
          <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary [@media(min-height:700px)]:hidden" aria-expanded={usageOpen}
            onClick={() => setUsageOpen((v) => !v)} data-call-usage-toggle>{usageOpen ? "▾" : "▸"} Plan usage</button>
          {shown.length > 0 && (
            <p className="min-w-0 flex-1 basis-60 text-sm font-medium text-slate-800 [@media(max-height:699px)]:hidden" data-call-summary>{callSummaryLine(shown, now)}</p>
          )}
          <p className="text-xs text-slate-600 [@media(max-height:699px)]:hidden" data-call-order>
            {sort === "today" ? CALL_TODAY_ORDER_WORDS : `Sorted by: ${CALL_SORTS.find((x) => x.key === sort)?.label.toLowerCase() || sort}.`}
          </p>
        </div>
        {usageOpen && <div className="mt-2 [@media(min-height:700px)]:hidden" data-call-usage-open><UsageChip /></div>}
        <div id="call-filters-panel" className={`flex flex-wrap items-end gap-3 mt-2 ${!filtersOpen ? "hidden" : ""}`} data-call-filters>
          {/* On a short window the order line moves in here, so the summary and the calls get the room (Codex r8). */}
          <p className="hidden basis-full text-xs text-slate-600 [@media(max-height:699px)]:block" data-call-order-short>
            {sort === "today" ? CALL_TODAY_ORDER_WORDS : `Sorted by: ${CALL_SORTS.find((x) => x.key === sort)?.label.toLowerCase() || sort}.`}
          </p>
          <FilterSelect label="Workflow" testId="workflow" value={filters.workflow} all={facets.totals.workflow} options={facets.workflow} onChange={(v) => setFilters({ workflow: v })} />
          <FilterSelect label="Source or saved search" testId="source" value={filters.source} all={facets.totals.source} options={facets.source} onChange={(v) => setFilters({ source: v })} />
          <FilterSelect label="Score" testId="band" value={filters.band} all={facets.totals.band} options={facets.band} onChange={(v) => setFilters({ band: v as CallFilters["band"] })} />
          <label className="flex flex-col text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Score at least
            <input
              type="number" min={0} max={100} inputMode="numeric"
              value={filters.minScore ?? ""}
              onChange={(e) => { const n = e.target.value === "" ? null : Number(e.target.value); setFilters({ minScore: n != null && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null }); }}
              className="mt-0.5 w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-normal text-slate-800"
              data-call-filter="min"
              aria-describedby="call-min-count"
            />
            <span id="call-min-count" className="mt-0.5 text-[10px] font-normal normal-case tracking-normal text-slate-500">{facets.minScore} match</span>
          </label>
          <FilterSelect label="Lifecycle status" testId="stage" value={filters.stage} all={facets.totals.stage} options={facets.stage} onChange={(v) => setFilters({ stage: v })} />
          <FilterSelect label="Due" testId="due" value={filters.due} all={facets.totals.due} options={facets.due} onChange={(v) => setFilters({ due: v as CallFilters["due"] })} />
          <FilterSelect label="Priority" testId="priority" value={filters.priority} all={facets.totals.priority} options={facets.priority} onChange={(v) => setFilters({ priority: v })} />
          <FilterSelect label="Tag" testId="tag" value={filters.tag} all={facets.totals.tag} options={facets.tag} onChange={(v) => setFilters({ tag: v })} />
          {/* 18 Nov 2026: Fit, shown once a row carries one (Pro and up). */}
          {(facets.fit.length > 0 || filters.fit) && (
            <FilterSelect label="Fit" testId="fit" value={filters.fit} all={facets.totals.fit} options={facets.fit} onChange={(v) => setFilters({ fit: (v as FitVerdict | null) })} />
          )}
          <label className="flex flex-col text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Sort by
            <select value={sort} onChange={(e) => setFilters({}, e.target.value as CallSort)} data-call-sort
              className="mt-0.5 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-normal normal-case tracking-normal text-slate-800">
              {CALL_SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </label>
          {filtersSet > 0 && (
            <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" onClick={() => setFilters({ ...NO_FILTERS })} data-call-clear>
              Clear filters
            </button>
          )}
        </div>
        </>
      )}
    >
      {notice && <div role="status" className="mb-3 rounded bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200">{notice}</div>}
      {rows.length === 0 && !loading ? (
        <div className="rounded border border-slate-200 p-12 text-center text-sm text-slate-500" data-tour="call-list-empty">
          No calls to make. A workflow with a "Create a call task" step adds them here, or press Add to call list in your Lead Inbox.
        </div>
      ) : shown.length === 0 && !loading ? (
        <div className="rounded border border-slate-200 p-12 text-center text-sm text-slate-500">
          No calls match these filters.{" "}
          <button type="button" className="text-sky-700 underline" onClick={() => setFilters({ ...NO_FILTERS })}>Clear filters</button>
        </div>
      ) : (
        <>
        {isPhone ? (
          // PHONE (mobile app scope, Phase 2: "the call list, tap to call, log
          // an outcome"). One card per call: who and why now, a big Call
          // button (tel:), and the five outcomes as 44px buttons. Tapping the
          // name opens the person, as a row click does.
          <ul className="space-y-2" data-call-list data-phone-cards>
            {visible.rows.map((t) => {
              const heat = bandOfRow(t);
              const tel = telHref(t.phone);
              return (
                <li key={t.task_id} data-call-task={t.task_id} data-call-kind={t.kind || "contact"} className="rounded-xl border border-slate-200 bg-white shadow-sm">
                  <button type="button" onClick={() => openRow(t)} className="block w-full px-3 pt-3 text-left">
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0 text-[15px] font-semibold text-slate-900 [overflow-wrap:anywhere]">
                        {t.name || (t.kind === "lead" ? `Lead ${t.lead_id}` : `Contact ${t.contact_id}`)}
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${HEAT_CLASS[heat.key]}`}>{heat.label}</span>
                        <FitPill fit={t.fit} />
                      </span>
                    </div>
                    {t.business && <div className="text-xs text-slate-500">{t.business}</div>}
                    <div className="mt-1 text-xs text-slate-600" data-call-why>{whyNowWords(t.why_now, now)} · {dueWords(t.due_at, now)}</div>
                    <Opener fit={t.fit} />
                    {t.last_note && <div className="mt-1 text-[12px] italic text-slate-600" data-call-note>Note: {t.last_note.text}</div>}
                  </button>
                  <div className="px-3 pb-3 pt-2">
                    {tel ? (
                      <a href={tel} data-call-phone className="spark-btn spark-btn-accent flex min-h-[48px] w-full items-center justify-center gap-2 text-[15px]">
                        <Phone className="h-4 w-4" aria-hidden /> Call {t.phone}
                      </a>
                    ) : (
                      <div className="text-xs text-slate-400">{t.locked ? "Phone hidden until the run is paid" : "No phone on file"}</div>
                    )}
                    <div className="mt-2">{detailsToggle(t, "min-h-[44px]")}</div>
                    {detailsOpen.includes(t.task_id) && <div className="mt-2 rounded-lg bg-slate-50 p-2">{detailsPanel(t)}</div>}
                    <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">How did it go?</div>
                    {followUpBox(t)}
                    <div className="mt-1 flex flex-wrap gap-2" data-call-outcomes>
                      {CALL_OUTCOMES.map((o) => (
                        <button key={o.key} type="button" title={o.title} disabled={busy === t.task_id} onClick={() => void record(t, o.key)}
                          data-call-outcome={o.key}
                          className={`spark-btn min-h-[44px] ${o.key === "booked" ? "spark-btn-accent" : "spark-btn-secondary"}`}>
                          {o.label}
                        </button>
                      ))}
                    </div>
                    {rowError[t.task_id] && <div role="alert" className="mt-1 text-[11px] text-rose-700">{rowError[t.task_id]}</div>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
        <div className="max-h-[calc(100vh-17rem)] overflow-auto rounded border border-slate-200 bg-white" data-call-scroll>
          <table className="w-full text-left text-sm" data-call-list data-call-compact>
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-1">Who and why now</th>
                <th className="px-3 py-1">Phone</th>
                <th className="px-3 py-1">Score</th>
                <th className="hidden px-3 py-2 2xl:table-cell">Lifecycle status</th>
                <th className="px-2 py-2">Due</th>
                <th className="hidden px-3 py-2 2xl:table-cell">From</th>
                <th className="px-3 py-1">How did it go?</th>
              </tr>
            </thead>
            <tbody>
              {visible.rows.map((t) => {
                const heat = bandOfRow(t);
                const tel = telHref(t.phone);
                return (
                  <Fragment key={t.task_id}>
                  <tr
                    className="cursor-pointer border-b border-slate-100 align-middle last:border-b-0 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                    data-call-task={t.task_id} data-call-kind={t.kind || "contact"}
                    tabIndex={0} role="button" aria-label={`Open ${t.name || "this person"}`}
                    onClick={() => openRow(t)}
                    onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); openRow(t); } }}
                  >
                    <td className="max-w-[17rem] px-2 py-0.5" data-call-oneline>
                      {/* ONE line: who, why now, business, tags, note (Codex r7, 9 Dec 2026). Nothing was dropped; it all sits on the line. */}
                      <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap">
                        <span className="shrink-0 font-semibold text-slate-900">{t.name || (t.kind === "lead" ? `Lead ${t.lead_id}` : `Contact ${t.contact_id}`)}</span>
                        {t.kind === "lead" && <span className="shrink-0 whitespace-nowrap rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800">Lead Inbox</span>}
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700" data-call-why title={whyNowWords(t.why_now, now)}>{whyNowWords(t.why_now, now)}</span>
                        {t.business && <span className="hidden max-w-[9rem] shrink-0 truncate text-xs text-slate-500 2xl:inline" title={t.business}>{t.business}</span>}
                        {(t.tags || []).length > 0 && (
                          <span className="hidden max-w-[8rem] shrink-0 flex-nowrap gap-1 overflow-hidden 2xl:flex" data-call-tags>
                            {(t.tags || []).map((g) => <span key={g} className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700">{g}</span>)}
                          </span>
                        )}
                        {detailsToggle(t, "2xl:hidden")}
                        {t.last_note && (
                          <span className="hidden max-w-[10rem] shrink-0 truncate text-[11px] italic text-slate-600 2xl:inline" title={t.last_note.text} data-call-note>Note: {t.last_note.text}</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-1 text-xs">
                      {tel ? (
                        <a href={tel} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap font-medium text-sky-700 hover:underline" data-call-phone>{t.phone}</a>
                      ) : <span className="text-slate-400">{t.locked ? "Hidden until the run is paid" : "No phone"}</span>}
                      {t.email && <span className="ml-2 hidden max-w-[12rem] truncate align-bottom text-slate-600 2xl:inline-block" title={t.email}>{t.email}</span>}
                      <Opener fit={t.fit} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-0.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${HEAT_CLASS[heat.key]}`}>{heat.label}</span>
                      {t.score != null && <span className="ml-1 text-xs text-slate-600">{t.score}</span>}
                      {t.fit && <span className="ml-1 hidden 2xl:inline"><FitPill fit={t.fit} /></span>}
                    </td>
                    <td className="hidden px-3 py-1.5 text-[11px] text-slate-500 2xl:table-cell" data-call-secondary>{t.lifecycle_stage ? stageLabel(t.lifecycle_stage) : ""}</td>
                    <td className="whitespace-nowrap px-3 py-0.5 text-[11px] text-slate-600" data-call-secondary>
                      <span title={t.title || undefined}>{dueWords(t.due_at, now)}</span>
                      {(t.priority || t.status === "in_progress") && (
                        <span className="ml-1 hidden text-[11px] text-slate-500 2xl:inline">{[t.priority ? priorityWords(t.priority) : "", t.status === "in_progress" ? "Message left" : ""].filter(Boolean).join(" · ")}</span>
                      )}
                    </td>
                    <td className="hidden px-3 py-1.5 text-[11px] text-slate-500 2xl:table-cell" data-call-secondary>
                      <span className="inline-block max-w-[10rem] truncate align-bottom" title={`${t.workflow?.label || t.flow_name || ""}${t.source ? ` · ${t.source.label}` : ""}`}>{t.workflow?.label || t.flow_name || ""}{t.source ? ` · ${t.source.label}` : ""}</span>
                    </td>
                    <td className="px-3 py-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      {followUpBox(t)}
                      {/* Narrower than a wide desktop the five outcomes are one "How did it go?" list so the row stays one line (Codex r7). */}
                      <select className="spark-field-input !h-7 !w-32 !py-0 text-xs 2xl:hidden" aria-label={`How did the call with ${t.name || "them"} go?`} value="" disabled={busy === t.task_id}
                        onChange={(e) => { const k = e.target.value; if (k) void record(t, k as (typeof CALL_OUTCOMES)[number]["key"]); }} data-call-outcome-select>
                        <option value="">How did it go?</option>
                        {CALL_OUTCOMES.map((o) => <option key={o.key} value={o.key} title={o.title}>{o.label}</option>)}
                      </select>
                      <div className="hidden flex-nowrap gap-1 whitespace-nowrap 2xl:flex" data-call-outcomes>
                        {CALL_OUTCOMES.map((o) => (
                          <button key={o.key} type="button" title={o.title} disabled={busy === t.task_id} onClick={() => void record(t, o.key)}
                            data-call-outcome={o.key}
                            className={`spark-btn spark-btn-sm ${o.key === "booked" ? "spark-btn-accent" : "spark-btn-secondary"}`}>
                            {o.label}
                          </button>
                        ))}
                      </div>
                      {rowError[t.task_id] && <div role="alert" className="mt-1 text-[11px] text-rose-700">{rowError[t.task_id]}</div>}
                    </td>
                  </tr>
                  {detailsOpen.includes(t.task_id) && (
                    <tr className="border-b border-slate-100 bg-slate-50 2xl:hidden" data-call-details-row={t.task_id}>
                      <td colSpan={7} className="px-3 py-2">{detailsPanel(t)}</td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
        {visible.hidden > 0 && (
          <div className="mt-2 text-center">
            <button type="button" className="spark-btn spark-btn-secondary" onClick={() => setShowAll(true)} data-call-show-more>Show {visible.hidden} more</button>
          </div>
        )}
        </>
      )}

      <SparkContactModal
        contactId={open?.kind === "contact" ? open.id : null}
        open={open?.kind === "contact"}
        onClose={closeWindow}
        onChanged={() => void load(true)}
      />
      <SparkLeadModal
        leadId={open?.kind === "lead" ? open.id : null}
        open={open?.kind === "lead"}
        onClose={closeWindow}
        onChanged={() => void load(true)}
        onRemoved={() => closeWindow()}
      />
    </SparkPageShell>
  );
}

export default SparkCallListPage;
