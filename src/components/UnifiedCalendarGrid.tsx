// UnifiedCalendarGrid — F-130
//
// Month-grid calendar that reads from /calendar/unified (oliver-api) and
// renders every event color-coded by kind. Click a day cell → day-detail
// modal listing every event with deep-links into the source product.
//
// Used by:
//   - Command Center (Overview page — kinds=all)
//   - OLIVER Schedule page (kinds=job,booking — OLIVER-only)
//
// Pass `kinds` to filter (default = all). Pass `className` for sizing.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useOliverApi } from "../hooks/useOliverApi";
import { IadmModal } from "./IadmModal";
import { dayAtPoint } from "../lib/calendarDay";
import { countWord, type DayCount } from "./oliver/scheduling/calendarLib";
import { overlapsByJob, overlapNote, overlapCountOfDay, dayCountText } from "../lib/oliver/jobOverlaps";
import { OUTLOOK_COLOR, OUTLOOK_FREE_BACKGROUND, visibleEvents, type CalendarFilterKey, type ExternalCalendarRead } from "../lib/homeCalendar";

export interface UnifiedEvent {
  id: string;
  /** "outlook" / "google": the owner's own calendars, only with the `external` prop (Home > Calendar, 12 Dec 2026). */
  source: "oliver" | "spark" | "arion" | "consulting" | "outlook" | "google";
  kind: "job" | "booking" | "campaign" | "email" | "sms" | "social_post" | string;
  title: string;
  start: string;     // ISO
  end?: string | null;
  status?: string | null;
  sub_status?: string | null;
  contact_id?: number | null;
  contact_uuid?: string | null;
  ref_url?: string | null;
  color: string;
  // OLIVER job facts (oliver-api calendarUnified.js, 2026-09-25) — the Schedule
  // page colours a job by these. Absent on other kinds and on an older API.
  job_id?: string | null;
  job_number?: string | null;
  job_title?: string | null;
  customer_name?: string | null;
  worker_count?: number | null;
  reschedule_requested?: boolean | null;
  /** True only on a job booked over another with "Book it anyway" (migration 380). */
  overlap_chosen?: boolean | null;
  // The owner's own calendars (oliver-api lib/calendarEvents.js, read live, never stored). Absent on other kinds.
  location?: string | null;
  all_day?: boolean | null;
  /** False on a meeting marked Free in Outlook: shown, but the booking page treats the time as open. */
  busy?: boolean | null;
  show_as?: string | null;
}

/** How a consumer wants one chip drawn. */
export interface EventPresentation {
  background: string;
  color: string;
  label?: string;
  tip?: string;
}

interface Props {
  /** Filter — comma-separated kinds, e.g. "job,booking". Empty = all. */
  kinds?: string;
  /** A day (YYYY-MM-DD) to open on first draw: its month shows with that day's calendar open. */
  initialDay?: string | null;
  /** Optional className for outer wrapper. */
  className?: string;
  /** OLIVER multi-location: scope to one location_id. "all"/undefined = business-wide (unchanged). */
  locationId?: string | null;
  /**
   * 2026-09-02 — writability arrives as a PROP, not a fork.
   *
   * This grid is shared with the Command Center, where dropping a job onto a
   * day would be meaningless. Passing a handler is what turns the day cells
   * into drop targets; without one the grid behaves exactly as before.
   *
   * Return true if the drop was applied, so the grid knows whether to reload.
   */
  onDropJob?: (
    jobId: string,
    dateYmd: string,
    from?: { startIso: string; endIso?: string },
  ) => Promise<boolean>;
  /** Bump to force a reload — e.g. after scheduling from outside the grid. */
  reloadKey?: number;
  /**
   * Extra content for the day-detail modal, rendered above the event list.
   *
   * OLIVER passes a real day calendar here — an hour grid with jobs in place
   * and free time you can click — and it REPLACES the event list. The Command
   * Center passes nothing and keeps the plain list it has always had. Same
   * reason onDropJob is a prop: this grid serves two products and only one of
   * them schedules field work.
   */
  renderDayBody?: (dayKey: string, events: UnifiedEvent[], onDone: () => void) => React.ReactNode;
  /**
   * 2026-09-25 (Brandon W-OB-05) — how a chip looks, and what a click on it
   * does, both arrive as PROPS for the same reason as onDropJob: OLIVER colours
   * jobs by its status map and opens the job on a click; the Command Center
   * passes neither and keeps its kind colours and its click-opens-the-day.
   */
  present?: (e: UnifiedEvent) => EventPresentation;
  /** When supplied, a click on a chip opens that event instead of the day. */
  onEventClick?: (e: UnifiedEvent) => void;
  /**
   * Codex 7 Dec 2026 (find-open-days-and-schedule: seven Day Detail panels opened to compare days): a day's
   * open-time words under its date. The count is OLIVER's (its Schedule reads the booking engine, the same count
   * Schedule job shows); this shared grid never asks for it. undefined = no line on that day.
   */
  openCountOf?: (dayKey: string) => DayCount | undefined;
  /** The month the grid shows (its 1st), so a page can read that month's open times. */
  onMonthShown?: (monthStart: Date) => void;
  /**
   * 12 Dec 2026 (Home > Calendar, behind HOME_TEAM): also ask for the owner's own connected calendars
   * (?external=1: Outlook meetings, Google busy blocks). Every other caller leaves it off and gets what it always got.
   */
  external?: boolean;
  /** Hands up each connected calendar's live read (the response's external_calendars), for the connection line. */
  onExternalRead?: (reads: ExternalCalendarRead[] | null) => void;
  /** The filter chips' choice: events of these filter keys are not drawn (lib/homeCalendar.ts). */
  hidden?: ReadonlySet<CalendarFilterKey>;
}

const KIND_LABEL: Record<string, string> = {
  job:     "Job",
  booking: "Booking",
  email:   "Email",
  sms:     "SMS",
  campaign:"Campaign",
  social_post: "Social Post",
  outlook: "Outlook",
  google: "Google Calendar",
};

/** The source words under a day's event (the owner's own calendars by name, the rest as before). */
const SOURCE_LABEL: Record<string, string> = { outlook: "Your Outlook", google: "Your Google Calendar" };

/** How an Outlook meeting marked Free is drawn: pale, so it reads as "open for bookings". */
function externalLook(e: UnifiedEvent): EventPresentation | undefined {
  if (e.kind === "outlook" && e.busy === false) {
    return { background: OUTLOOK_FREE_BACKGROUND, color: OUTLOOK_COLOR, tip: `${e.title} (marked Free: open for bookings)` };
  }
  return undefined;
}

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d: Date)   { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
function startOfGrid(d: Date) {
  // First day of grid = the Sunday on or before the 1st.
  const first = startOfMonth(d);
  const day = first.getDay(); // 0=Sun
  const start = new Date(first);
  start.setDate(first.getDate() - day);
  return start;
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(d.getDate() + n);
  return r;
}

/** A month chip leads with what the job is: "CED-S-1000 — Roof Repair" -> "Roof Repair · CED-S-1000". The chip is a few
 *  characters wide, so a number first hid every job's name (UAT click 13 Dec 2026, Home > Calendar). The tooltip and the
 *  day view keep the title as it is. */
export function chipTitle(title: string): string {
  const m = /^([A-Z0-9]+(?:-[A-Z0-9]+)+) — (.+)$/.exec(title);
  return m ? `${m[2]} · ${m[1]}` : title;
}

export function UnifiedCalendarGrid({ kinds, className, locationId, onDropJob, reloadKey, renderDayBody, present, onEventClick, openCountOf, onMonthShown, initialDay, external, onExternalRead, hidden }: Props) {
  const { get, ready } = useOliverApi();
  // A day asked for in the address (?day=YYYY-MM-DD, IDA's "Open Tuesday Dec 15 on the Schedule"): its month, with
  // that day's own calendar open, so every job of the day shows (Ask IDA pass 5, Codex 8 Dec 2026: Tuesday's 8 jobs
  // showed as 3 and "+5 more" in the month).
  const startDay = initialDay && /^\d{4}-\d{2}-\d{2}$/.test(initialDay) ? initialDay : null;
  const [cursor, setCursor] = useState(() => startOfMonth(startDay ? new Date(`${startDay}T12:00:00`) : new Date()));
  const [events, setEvents] = useState<UnifiedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(startDay);
  const nextDay = useRef<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);

  // Grid is always 6 rows × 7 cols = 42 cells.
  const gridStart = useMemo(() => startOfGrid(cursor), [cursor]);
  const gridEnd = useMemo(() => addDays(gridStart, 41), [gridStart]);

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const qs = new URLSearchParams({
        start: ymd(gridStart),
        end: ymd(gridEnd),
      });
      if (kinds) qs.set("kinds", kinds);
      if (locationId && locationId !== "all") qs.set("location_id", locationId);
      if (external) qs.set("external", "1");
      // 2026-06-20 envelope fix: useOliverApi.get already strips the
      // {data:…} envelope (lib/oliverApi.ts:74 — see memory feedback
      // oliver_api_envelope_unwrap). Reading r.data?.events was always
      // undefined; the calendar silently rendered zero events even when
      // bookings/jobs were in range. Brandon's test booking appeared on
      // OLIVER Jobs board (separate endpoint) but never on the calendar —
      // this is why.
      // 2026-06-22 audit fix: also read errors_by_kind so a partial backend
      // failure (e.g. one of the per-kind SQL branches throws) surfaces as a
      // visible warning instead of a silently-empty grid. The previous
      // sub_status bug was invisible from the client side for two days
      // because the endpoint returned 200 with an empty events array.
      const r = await get<{ events: UnifiedEvent[]; errors_by_kind?: Array<{ kind: string; message: string }>; external_calendars?: ExternalCalendarRead[] }>(
        `/calendar/unified?${qs}`,
      );
      setEvents(r?.events || []);
      if (external) onExternalRead?.(r?.external_calendars ?? null);
      const errs = r?.errors_by_kind || [];
      if (errs.length) {
        setError(`Partial calendar load: ${errs.map((e) => `${e.kind}: ${e.message}`).join("; ")}`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [get, ready, gridStart, gridEnd, kinds, locationId, reloadKey, external, onExternalRead]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => { onMonthShown?.(cursor); }, [cursor, onMonthShown]);

  // Bucket events by YYYY-MM-DD (local date of start).
  // The filter chips (Home > Calendar) hide whole groups; without `hidden` every event is drawn, as before.
  const shownEvents = useMemo(() => (hidden ? visibleEvents(events, hidden) : events), [events, hidden]);
  const eventsByDay = useMemo(() => {
    const m: Record<string, UnifiedEvent[]> = {};
    for (const e of shownEvents) {
      const d = new Date(e.start);
      const key = ymd(d);
      if (!m[key]) m[key] = [];
      m[key].push(e);
    }
    return m;
  }, [shownEvents]);
  // Codex money-loop r6 (9 Dec 2026): jobs the owner chose to book on top of each other say so, on the chip, in the day's count and in the day's list.
  const overlaps = useMemo(() => overlapsByJob(events), [events]);

  const monthLabel = cursor.toLocaleString(undefined, { month: "long", year: "numeric" });
  const today = ymd(new Date());

  return (
    <div className={className}>
      {/* Header */}
      {/* PHONE PASS 2026-09-06: the month arrows were 28x28 and Today 26px
          tall; below 768px they become 40px so a thumb can change the month.
          `flex-wrap` because the header row is 375px wide on a phone and the
          month label alone is 180px. Desktop is untouched (`max-md:`). */}
      <div className="flex items-center justify-between mb-3 max-md:flex-wrap max-md:gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(addDays(startOfMonth(cursor), -1))}
            className="p-1.5 max-md:h-10 max-md:w-10 max-md:flex max-md:items-center max-md:justify-center rounded hover:bg-slate-100"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h3 className="text-lg font-bold text-slate-900 min-w-[180px] text-center">{monthLabel}</h3>
          <button
            onClick={() => setCursor(addDays(endOfMonth(cursor), 1))}
            className="p-1.5 max-md:h-10 max-md:w-10 max-md:flex max-md:items-center max-md:justify-center rounded hover:bg-slate-100"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCursor(startOfMonth(new Date()))}
            className="ml-2 text-xs px-2 py-1 max-md:min-h-[40px] max-md:px-3 rounded border border-slate-300 hover:bg-slate-50"
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          {loading && <span className="text-slate-500">Loading…</span>}
          {dropping && <span className="text-slate-500">Scheduling…</span>}
          {/* 2026-06-22 audit fix: distinguish "loaded zero" from "still
              loading" / "errored" so Brandon's complaint pattern
              ("calendar is broken") is faster to triage. */}
          {!loading && !error && shownEvents.length === 0 && (
            <span className="text-slate-500">
              {external ? "Nothing scheduled and no meetings in this view" : "No scheduled jobs, bookings, campaigns, or social posts in this view"}
            </span>
          )}
          {!loading && shownEvents.length > 0 && (
            <span className="text-slate-500">{shownEvents.length} events this view</span>
          )}
        </div>
      </div>

      {/* Weekday header */}
      <div className="grid grid-cols-7 gap-px bg-slate-200 border border-slate-200 rounded-t-lg overflow-hidden">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-600 py-1.5 text-center">
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-px bg-slate-200 border-x border-b border-slate-200 rounded-b-lg overflow-hidden">
        {Array.from({ length: 42 }, (_, i) => {
          const day = addDays(gridStart, i);
          const dayKey = ymd(day);
          const inCurrentMonth = day.getMonth() === cursor.getMonth();
          const isToday = dayKey === today;
          const dayEvents = eventsByDay[dayKey] || [];

          return (
            // A div, not a <button>: the chips inside are buttons of their own (a click on a job opens
            // the job), and a button may not contain another. A click on the cell's empty area opens the
            // day; the date is the day's own button (Codex r13 schedule-next-week: with eight jobs in a
            // cell, the middle of the cell is a job, so a day named "Open Tuesday" opened a job).
            <div
              key={dayKey}
              data-day-key={dayKey}
              onClick={() => setOpenDay(dayKey)}
              // Drop handlers only bind when a handler was passed. On the
              // Command Center there is none, so this stays an ordinary button.
              onDragOver={onDropJob ? (e) => { e.preventDefault(); setDragOverDay(dayKey); } : undefined}
              onDragLeave={onDropJob ? () => setDragOverDay((d) => (d === dayKey ? null : d)) : undefined}
              onDrop={onDropJob ? async (e) => {
                e.preventDefault();
                setDragOverDay(null);
                const jobId = e.dataTransfer.getData("application/x-oliver-job-id");
                if (!jobId) return;   // something else was dragged; ignore it
                const fromStart = e.dataTransfer.getData("application/x-oliver-job-start") || undefined;
                const fromEnd = e.dataTransfer.getData("application/x-oliver-job-end") || undefined;
                // Dropped back on the day it already sits on — no write, no
                // toast, no reload. Saying "rescheduled" here would be a lie.
                if (fromStart && ymd(new Date(fromStart)) === dayKey) return;
                setDropping(true);
                try {
                  // Reload only if the caller says the write landed. Redrawing
                  // on a failed save would show the job on a day it is not on.
                  const from = fromStart ? { startIso: fromStart, endIso: fromEnd } : undefined;
                  if (await onDropJob(jobId, dayKey, from)) await load();
                } finally {
                  setDropping(false);
                }
              } : undefined}
              className={`bg-white min-h-[88px] p-1.5 text-left flex flex-col gap-0.5 transition-colors ${
                inCurrentMonth ? "" : "bg-slate-50"
              } hover:bg-slate-50 cursor-pointer ${
                isToday ? "ring-2 ring-inset ring-[#FEC82C]" : ""
              } ${dragOverDay === dayKey ? "ring-2 ring-inset ring-[#1A7DB5] bg-sky-50" : ""}`}
            >
              <button
                type="button"
                aria-label={`Open ${day.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}`}
                onClick={(ev) => { ev.stopPropagation(); setOpenDay(dayKey); }}
                className={`self-start rounded px-0.5 text-left text-[11px] font-medium hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A7DB5] ${
                  inCurrentMonth ? "text-slate-700" : "text-slate-400"
                } ${isToday ? "text-[#1A3A4A] font-bold" : ""}`}
                data-day-open={dayKey}
              >
                {day.getDate()}
              </button>
              {openCountOf && inCurrentMonth && dayKey >= today && openCountOf(dayKey) !== null && (
                <div className="text-[10px] text-slate-500" data-day-open-count={dayKey}
                  title="One-hour times still open on this day: the same count Schedule job shows. Click the day to see them.">
                  {dayCountText(openCountOf(dayKey), overlapCountOfDay(eventsByDay[dayKey] || []), countWord(openCountOf(dayKey)))}
                </div>
              )}
              <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                {dayEvents.slice(0, 3).map((e) => {
                  // Only JOBS can be dragged, and only in writable mode. A
                  // campaign, email or social post on this grid is a scheduled
                  // SEND — dragging one to another day would quietly move when
                  // it goes out, which is not something to discover by accident.
                  const jobId = e.kind === "job" && e.id.startsWith("job:")
                    ? e.id.slice("job:".length)
                    : null;
                  const canDrag = !!onDropJob && !!jobId;
                  const look = present?.(e) ?? externalLook(e);
                  const note = overlapNote(overlaps.get(e.id), e.overlap_chosen);
                  const label = `${look?.label ?? chipTitle(e.title)}${note ? " (overlap)" : ""}`;
                  const tip = `${look?.tip ?? e.title}${note ? `. ${note}` : ""}`;
                  const Chip = onEventClick ? "button" : "div";
                  return (
                    <Chip
                      key={e.id}
                      type={onEventClick ? "button" : undefined}
                      onClick={onEventClick ? (ev: React.MouseEvent) => { ev.stopPropagation(); onEventClick(e); } : undefined}
                      title={canDrag ? `${tip}: click to open, drag to another day to reschedule` : tip}
                      draggable={canDrag}
                      onDragStart={canDrag ? (ev) => {
                        ev.stopPropagation();
                        ev.dataTransfer.setData("application/x-oliver-job-id", jobId!);
                        // Carry the original start so the drop can keep the
                        // time of day. Moving a 2pm job to Friday should leave
                        // it at 2pm, not reset it to the default hour.
                        ev.dataTransfer.setData("application/x-oliver-job-start", e.start);
                        // ...and the end, so a job that runs 2pm–5pm still runs
                        // three hours after the move instead of collapsing or
                        // stretching back to the old day.
                        if (e.end) ev.dataTransfer.setData("application/x-oliver-job-end", e.end);
                        ev.dataTransfer.effectAllowed = "move";
                      } : undefined}
                      className={`block w-full text-left text-[9px] truncate rounded px-1 py-px font-medium ${
                        canDrag ? "cursor-grab active:cursor-grabbing" : onEventClick ? "cursor-pointer" : ""
                      } ${onEventClick ? "hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-[#1A7DB5]" : ""}`}
                      style={{ background: look?.background ?? e.color, color: look?.color ?? "#fff", ...(note ? { outline: "2px solid #92400E", outlineOffset: -1 } : null) }}
                      data-job-overlap-chip={note ? "true" : undefined}
                      data-calendar-kind={e.kind}
                    >
                      {label}
                    </Chip>
                  );
                })}
                {dayEvents.length > 3 && (
                  <div className="text-[9px] text-slate-500 px-1">+{dayEvents.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mt-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded">
          Calendar failed to load: {error}
        </div>
      )}

      {/* Day detail modal */}
      {openDay && (
        <DayDetailModal
          dayKey={openDay}
          events={eventsByDay[openDay] || []}
          overlaps={overlaps}
          onClose={() => { setOpenDay(nextDay.current); nextDay.current = null; }}
          // A click outside the dialog closes it and opens the day that click landed on (Codex r13: the open day blocked the
          // next one, so another day could not be opened without closing first).
          onOutsideClick={(x, y) => { nextDay.current = dayAtPoint(x, y); }}
          body={renderDayBody?.(openDay, eventsByDay[openDay] || [], () => { setOpenDay(null); void load(); })}
        />
      )}
    </div>
  );
}

function DayDetailModal({ dayKey, events, overlaps, onClose, onOutsideClick, body }: {
  dayKey: string; events: UnifiedEvent[]; overlaps: ReturnType<typeof overlapsByJob>; onClose: () => void; onOutsideClick: (x: number, y: number) => void; body?: React.ReactNode;
}) {
  const d = new Date(`${dayKey}T12:00:00`);
  const heading = d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <IadmModal
      open
      onClose={onClose}
      product="oliver"
      onOutsideClick={onOutsideClick}
      eyebrow="DAY DETAIL"
      title={heading}
      subtitle={`${events.length} event${events.length === 1 ? "" : "s"}`}
      size="info"
    >
      {/* A supplied body OWNS the day — OLIVER renders a real hour grid with the
          jobs in place, so the flat list below would be the same information
          twice. Without one, the list is the day view, unchanged. */}
      {body ? <div className="p-4">{body}</div> : (
      <div className="p-4 space-y-2">
        {events.map((e) => {
          const start = new Date(e.start);
          const end = e.end ? new Date(e.end) : null;
          const time = e.all_day ? "All day" : start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
          const endTime = end && !e.all_day ? end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;
          const refUrl = e.ref_url;
          return (
            <div key={e.id} className="border-l-4 rounded-md bg-white border border-slate-200 p-3" style={{ borderLeftColor: e.color }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-bold uppercase px-1.5 py-px rounded text-white" style={{ background: e.color }}>
                      {KIND_LABEL[e.kind] || e.kind}
                    </span>
                    <span className="text-[9px] font-bold uppercase text-slate-500">{SOURCE_LABEL[e.source] || e.source}</span>
                    {e.status && (
                      <span className="text-[10px] text-slate-600 capitalize">{e.status.replace(/_/g, " ")}</span>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{e.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {time}{endTime ? ` – ${endTime}` : ""}{e.location ? ` · ${e.location}` : ""}
                  </div>
                  {e.kind === "outlook" && e.busy === false && (
                    <div className="mt-0.5 text-[11px] text-slate-600" data-calendar-free>Marked Free in Outlook: this time stays open for bookings.</div>
                  )}
                  {overlapNote(overlaps.get(e.id), e.overlap_chosen) && (
                    <div className="mt-0.5 text-[11px] font-semibold text-amber-800" data-job-overlap>{overlapNote(overlaps.get(e.id), e.overlap_chosen)}</div>
                  )}
                </div>
                {refUrl && (
                  <Link
                    to={refUrl}
                    onClick={onClose}
                    className="text-[11px] font-semibold text-blue-600 hover:underline whitespace-nowrap"
                  >
                    Open →
                  </Link>
                )}
              </div>
            </div>
          );
        })}
        {events.length === 0 && (
          <div className="text-center text-sm text-slate-500 py-8">Nothing scheduled this day.</div>
        )}
      </div>
      )}
    </IadmModal>
  );
}

export default UnifiedCalendarGrid;
