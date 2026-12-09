// SlotPicker — the ONE scheduling picker for every place an owner picks a time
// for work (7 Dec 2026): Schedule job, Reschedule, New job's time, Add job from
// the calendar (it opens New job with the time picked), and an accepted quote's
// "Schedule it".
//
// Brandon, 7 Dec 2026: "the scheduler should show the calendar even if it's a
// weekly calendar and then you can switch it, then you pick a date and the
// available times show up, just like on book.getida.ai. One UI for all the
// shared pieces."
//
// Copied from the customers' booking page (oliver-ops src/booking/BookingPage.tsx
// and components/Calendar.tsx): the calendar card, a date, then "Available
// times, <day>" as a grid of buttons. The owner's version opens on the week
// (each day says how many times are open), with Week | Month to switch to the
// booking page's month grid. Times come from GET /schedule/slots, the same
// engine and rules as the booking page (business hours, one job per slot,
// existing jobs taken out).
//
// Gate D (WORK_PROCESS section 9): the screens this replaced and every feature
// they had are listed in test/shared-scheduling-picker-1207.test.mjs, which
// fails while one is missing.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, Info } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { useIsPhone } from "../../../hooks/useBreakpoint";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import {
  type PickerSlot, PICKER_DURATIONS, durationLabel, ymd, sameDay, stripTime,
  openTimes, nearestOpenTimes, pickedLabel, localInput, groupTimesByPartOfDay, daysToAsk, mergeDayAnswers,
} from "../../../lib/oliver/slotPicker";
import { SchedulingCalendar, TimesGrid, useSchedulingCalendar } from "./SchedulingCalendar";
import { longDay } from "./calendarLib";
import { fetchDayAvailability, openCountOfDay } from "../../../lib/oliver/dayAvailability";
import { checkTypedTime, typedStatus } from "../../../lib/oliver/typedTimeCheck";
import { bookedPromptLine, weekWord, relWeekPrefix } from "../../../lib/oliver/phoneRows";
import { overlapCountOfDay, overlapNote, overlapsByJob, dayCountText } from "../../../lib/oliver/jobOverlaps";
import { weekRangeLabel, weekRangeLabelFrom, firstOpenDayFrom } from "../../../lib/oliver/weekRange";
import { bestDays, bestDayLine, mostOpenLine, wantedStartOn, explainWantedTime, shortDay, clockOf } from "../../../lib/oliver/wantedTime";

interface SlotsResp {
  date: string;
  duration_minutes: number;
  using_default_hours: boolean;
  increment_minutes?: number;
  bookings?: Array<{ startUtc: string; endUtc: string; label: string; id?: string | null; overlapChosen?: boolean }>;
  slots: PickerSlot[];
}

/** `overridden`: the owner ticked "Book it anyway" over a warning (a booked job or outside hours). Stored on the job (migration 380). */
export interface PickedTime { startUtc: string; endUtc: string; overridden?: boolean }

export interface SlotPickerProps {
  /** Minutes the work takes; the open times are the starts that fit it. */
  duration: number;
  onDuration: (m: number) => void;
  /** Shown beside How long (e.g. "Suggested from what was quoted."). */
  durationNote?: string | null;
  value: PickedTime | null;
  onChange: (t: PickedTime | null) => void;
  /** The day the calendar opens on (default: the picked time's day, else today). */
  initialDay?: Date | null;
  /** Offer "Type a time instead" (New job: any time, even outside your hours). */
  allowTypedTime?: boolean;
  /** Offer "No time yet" (New job: a job can wait for a day). */
  allowNone?: boolean;
  disabled?: boolean;
  /** Ask for How long? (the recurring first visit has no length here). */
  showDuration?: boolean;
  /** New job (Codex r7): one row of How long + Start + End, the week behind "See the week". */
  compact?: boolean;
}

export function SlotPicker({
  duration, onDuration, durationNote, value, onChange, initialDay, allowTypedTime, allowNone,
  disabled, showDuration = true, compact = false,
}: SlotPickerProps) {
  const { get } = useOliverApi();
  // Codex phone r8 (9 Dec 2026): at 390 the Schedule dialog shows the same one-row week strip and one sideways row of times as New job.
  const phone = useIsPhone();
  const strip = compact || phone;
  const today = useMemo(() => stripTime(new Date()), []);
  // The calendar opens on the picked time's day, else the day handed in, else today.
  const cal = useSchedulingCalendar({ initialDay: initialDay || (value ? new Date(value.startUtc) : new Date()) });
  const { view, day } = cal;
  const [cache, setCache] = useState<Record<string, SlotsResp | "error">>({});
  const [loadingDays, setLoadingDays] = useState<Set<string>>(new Set());
  const [typed, setTyped] = useState(compact);
  // Compact (New job): the typed Start and End are always there; the week and its times sit behind "See the week".
  const [showWeek, setShowWeek] = useState(false);
  // Codex r9: a tap on a Full day asks ONE inline question on that strip day ("Book anyway on a full day?" Yes).
  const [confirmFull, setConfirmFull] = useState<string | null>(null);
  // D-OLIVER-NEWJOB-SCHEDULE-DROPPED (9 Dec 2026): once the owner has touched the When box, an empty or partial Start says "Not scheduled" and why.
  const [touchedWhen, setTouchedWhen] = useState(false);
  // Codex r9: the strip opens on the first week with an open day when the preferred day is full (once, until the owner acts).
  const autoWeek = useRef({ done: false, steps: 0 });
  // A booked time the owner pressed (Codex r3: the 10:00 AM slot was taken): the nearest open times are offered in one click.
  const [askedTaken, setAskedTaken] = useState<string | null>(null);
  useEffect(() => { setAskedTaken(null); }, [day, duration]);
  const [typedStart, setTypedStart] = useState(() => (value ? localInput(value.startUtc) : ""));
  const [typedEnd, setTypedEnd] = useState(() => (value ? localInput(value.endUtc) : ""));

  const key = (d: Date) => `${ymd(d)}|${duration}`;

  // Codex money loop r2 + desktop r2 (9 Dec 2026): picking days quickly asked for the same day twice (the effect saw a stale
  // cache), and a late or failed second answer replaced the first good one, so the times vanished while the week still showed
  // counts. Now: a day already asked for is not asked again, an answer never replaces a good one with an error, and a day that
  // failed is asked again when it is picked.
  const cacheRef = useRef(cache);
  const inflight = useRef<Set<string>>(new Set());
  const loadDays = useCallback(async (days: Date[], retryErrors = false) => {
    const askKeys = new Set(daysToAsk(days.map(key), cacheRef.current, inflight.current, retryErrors));
    const want = days.filter((d) => askKeys.has(key(d)));
    if (!want.length) return;
    want.forEach((d) => inflight.current.add(key(d)));
    setLoadingDays((s) => { const n = new Set(s); want.forEach((d) => n.add(key(d))); return n; });
    const got = await Promise.all(want.map(async (d) => {
      // One shared read (lib/oliver/dayAvailability): the Schedule page's month counts use the same function.
      try {
        return [key(d), await fetchDayAvailability(get, d, duration) as SlotsResp] as const;
      } catch (e) {
        void apiErrorMessage(e);
        return [key(d), "error" as const] as const;
      }
    }));
    const n = mergeDayAnswers(cacheRef.current, got);
    cacheRef.current = n;
    got.forEach(([k]) => inflight.current.delete(k));
    setCache(n);
    setLoadingDays((s) => { const x = new Set(s); want.forEach((d) => x.delete(key(d))); return x; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get, duration]);

  // The week shows each day's count, so the whole week loads; the month grid
  // (like the booking page) loads only the day that is picked.
  const visibleKey = cal.visible.map(ymd).join(",");
  useEffect(() => {
    if (view === "week") void loadDays(cal.visible);
    else void loadDays([day]);
    void loadDays([day], true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, visibleKey, day, duration]);

  const dayResp = cache[key(day)];
  const times = dayResp && dayResp !== "error" ? openTimes(dayResp.slots) : [];
  // Every slot of the day, open or booked, earliest first: booked ones show struck through (the booking page's
  // "taken"), so a time that is missing from the list is either booked or outside working hours, and the line says so.
  const allDaySlots = dayResp && dayResp !== "error" ? [...dayResp.slots].sort((a, b) => a.startUtc.localeCompare(b.startUtc)) : [];
  const dayLoading = loadingDays.has(key(day)) || dayResp === undefined;
  const usingDefaults = Object.values(cache).some((r) => r !== "error" && r.using_default_hours);
  // Codex money loop r2 (9 Dec 2026): a full day offers the next days with open times (this week's, already read).
  const nextOpenDays = view === "week" && !dayLoading && times.length === 0
    ? cal.visible.filter((d) => ymd(d) > ymd(day) && d >= today).filter((d) => { const r = cache[key(d)]; return r && r !== "error" && openTimes(r.slots).length > 0; }).slice(0, 3)
    : [];
  // Codex r4: a day with times but none open is FULL; a booked time before you press it says Booked, and the nearest open
  // times show without a click (the first booked time is the one they sit beside until another is pressed).
  const dayFull = !dayLoading && dayResp !== undefined && dayResp !== "error" && times.length === 0;
  const firstBooked = allDaySlots.find((s) => !s.available)?.startUtc ?? null;
  const askedShown = askedTaken ?? (times.length > 0 ? firstBooked : null);
  const nextOpen = (() => {
    if (!dayFull || view !== "week") return null;
    for (const d of cal.visible) {
      if (ymd(d) <= ymd(day) || d < today) continue;
      const r = cache[key(d)];
      const first = r && r !== "error" ? openTimes(r.slots)[0] : undefined;
      if (first) return { day: d, slot: first };
    }
    return null;
  })();
  // Codex r7: on a full day the nearest open times (the next open time on each later day of the week) are buttons right there.
  const fullNearest = dayFull
    ? cal.visible.filter((d) => ymd(d) > ymd(day) && d >= today).flatMap((d) => {
        const r0 = cache[key(d)];
        const first = r0 && r0 !== "error" ? openTimes(r0.slots)[0] : undefined;
        return first ? [{ day: d, slot: first }] : [];
      }).slice(0, 3)
    : [];
  const pendingAnyway = useRef(false);
  // Codex r9: in New job the typed time's own warning already names the Full day and its nearest times: no second card.
  const typedCoversFull = compact && dayFull;
  const fullJobsHere = dayResp && dayResp !== "error" ? (dayResp.bookings?.length ?? 0) : 0;
  const weekFailed = view === "week" && cal.visible.every((d) => cache[key(d)] === "error");

  // Codex r5 (9 Dec 2026, find-open-days-and-schedule): the week names the days with the most open times, and a wanted time
  // is checked on each of them with its real reason (booked, whose job; outside the hours; not a start time) and the nearest
  // bookable times one click away.
  const [wanted, setWanted] = useState("");
  const weekStartOf = (d: Date, weeks: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * weeks);
  const weekLoaded = view === "week" && cal.visible.every((d) => cache[key(d)] !== undefined);
  const best = weekLoaded
    ? bestDays(cal.visible.filter((d) => d >= today).map((d) => { const r = cache[key(d)]; return { day: d, open: r && r !== "error" ? openCountOfDay(r) : 0 }; }))
    : null;
  // Codex money-loop r6: a day with jobs booked over each other reads "Full, 1 overlap" here too, with whose time it overlaps.
  const overlapDayLine = (d: Date): string | null => {
    const r = cache[key(d)];
    if (!r || r === "error" || !r.bookings?.length) return null;
    const jobs = r.bookings.map((x, i) => ({ id: String(i), kind: "job", start: x.startUtc, end: x.endUtc, title: x.label }));
    const n = overlapCountOfDay(jobs);
    if (!n) return null;
    const [firstId, first] = [...overlapsByJob(jobs).entries()][0];
    return `${dayCountText(openCountOfDay(r), n, "")}. ${overlapNote(first, r.bookings[Number(firstId)]?.overlapChosen)}`;
  };
  const pickWanted = (d: Date, s: { startUtc: string; endUtc: string }) => { cal.setDay(d); onChange({ startUtc: s.startUtc, endUtc: s.endUtc }); };

  // Codex money-loop r3 (9 Dec 2026, schedule-a-job): a typed time is checked against that day's bookings and working
  // hours. A clear time passes up at once; a time with a problem is held back until "Book it anyway" is ticked, with the
  // problem on screen, and the nearest open times are one click away.
  const [anyway, setAnyway] = useState(false);
  const typedRange = useMemo(() => {
    if (!typed || !typedStart) return null;
    const start = new Date(typedStart);
    if (Number.isNaN(start.getTime())) return null;
    const end = typedEnd ? new Date(typedEnd) : new Date(start.getTime() + duration * 60000);
    if (Number.isNaN(end.getTime()) || end <= start) return null;
    return { start, end };
  }, [typed, typedStart, typedEnd, duration]);
  const typedDayKey = typedRange ? key(typedRange.start) : null;
  useEffect(() => {
    if (!typedRange) return;
    void loadDays([typedRange.start], true);
    // Codex r7: the nearest open times on the days after a full or booked typed day need those days read.
    const after = [1, 2, 3, 4, 5, 6].map((n) => { const d = new Date(typedRange.start); d.setDate(d.getDate() + n); return d; });
    void loadDays(after);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [typedDayKey]);
  const typedDay = typedDayKey ? cache[typedDayKey] : undefined;
  const typedCheck = typedRange && typedDay && typedDay !== "error"
    ? checkTypedTime(typedRange.start.toISOString(), typedRange.end.toISOString(), typedDay) : null;
  const typedChecking = !!typedRange && typedDay === undefined;
  const typedSameDay = typedCheck && typedCheck.problems.length && typedDay && typedDay !== "error"
    ? nearestOpenTimes(typedDay.slots, typedRange!.start.toISOString(), 3) : [];
  // Codex money-loop r6: a FULL day has no open time of its own, so the nearest are the next open times on the days after it
  // (this week's, already read), each with its day.
  const typedNearest = typedSameDay.length || !typedCheck?.problems.length || !typedRange ? typedSameDay
    : Object.entries(cache).filter(([k]) => k.slice(0, 10) > ymd(typedRange.start)).sort(([a], [c]) => a.localeCompare(c))
      .flatMap(([, r]) => (r && r !== "error" ? openTimes(r.slots).slice(0, 1) : [])).slice(0, 3);
  useEffect(() => { if (pendingAnyway.current) { pendingAnyway.current = false; setAnyway(true); } else setAnyway(false); }, [typedStart, typedEnd]);
  useEffect(() => {
    if (!typed) return;
    if (!typedRange) { onChange(null); return; }
    if (typedChecking) return;
    if (typedCheck && typedCheck.problems.length && !anyway) { onChange(null); return; }
    onChange({ startUtc: typedRange.start.toISOString(), endUtc: typedRange.end.toISOString(), ...(typedCheck && typedCheck.problems.length && anyway ? { overridden: true } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, typedRange, typedChecking, typedCheck?.problems.join("|"), anyway]);
  function applyTyped(s: string, e: string) { setTypedStart(s); setTypedEnd(e); }
  // A time picked on the week (compact: the week sits behind See the week) fills Start and End so there is one source.
  useEffect(() => {
    if (!compact || !value) return;
    // The value came from the typed boxes themselves (an empty End follows How long): nothing to copy back.
    if (typedRange && typedRange.start.toISOString() === value.startUtc && typedRange.end.toISOString() === value.endUtc) return;
    const s = localInput(value.startUtc), e = localInput(value.endUtc);
    if (s !== typedStart) setTypedStart(s);
    if (e !== typedEnd) setTypedEnd(e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.startUtc, value?.endUtc]);
  const typedFullJobs = typedDay && typedDay !== "error" && typedDay.slots.length > 0 && openTimes(typedDay.slots).length === 0
    ? (typedDay.bookings?.length ?? 0) : null;
  const status = compact && touchedWhen && !typedStart
    ? { tone: "hold" as const, text: "Not scheduled: no date and time yet. Tap a day and a time, or type the date and time in Start." }
    : typedStatus({
      typedStart, typedEnd, range: typedRange, checking: typedChecking,
      problems: typedCheck?.problems ?? [], anyway, fullJobs: typedFullJobs,
    });

  // Codex r8: changing the date is ONE tap on the week strip. The typed time moves to that day (same clock time and length);
  // with nothing typed yet the day's open times open.
  function bookFullDay(d: Date) {
    const r = cache[key(d)];
    const slots = r && r !== "error" ? [...r.slots].sort((a, b) => a.startUtc.localeCompare(b.startUtc)) : [];
    const base = typedStart && !Number.isNaN(new Date(typedStart).getTime()) ? new Date(typedStart) : slots[0] ? new Date(slots[0].startUtc) : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0);
    const ns = new Date(d.getFullYear(), d.getMonth(), d.getDate(), base.getHours(), base.getMinutes());
    const e = typedEnd ? new Date(typedEnd) : null;
    const ne = e && typedStart && !Number.isNaN(e.getTime()) ? new Date(+ns + (+e - +new Date(typedStart))) : new Date(+ns + duration * 60000);
    const s1 = localInput(ns.toISOString()), e1 = localInput(ne.toISOString());
    autoWeek.current.done = true;
    setConfirmFull(null);
    cal.setDay(d);
    if (s1 === typedStart && e1 === typedEnd) setAnyway(true);
    else { pendingAnyway.current = true; applyTyped(s1, e1); }
  }
  function pickStripDay(d: Date) {
    autoWeek.current.done = true;
    if (!compact) { cal.setDay(d); if (!typed && value && !sameDay(d, new Date(value.startUtc))) onChange(null); return; }
    const r0 = cache[key(d)];
    if (r0 && r0 !== "error" && openCountOfDay(r0) === 0) { cal.setDay(d); setConfirmFull(ymd(d)); return; }
    setConfirmFull(null);
    cal.setDay(d);
    if (typedStart) {
      const s = new Date(typedStart);
      if (!Number.isNaN(s.getTime())) {
        const ns = new Date(d.getFullYear(), d.getMonth(), d.getDate(), s.getHours(), s.getMinutes());
        const e = typedEnd ? new Date(typedEnd) : null;
        const ne = e && !Number.isNaN(e.getTime()) ? new Date(+ns + (+e - +s)) : null;
        applyTyped(localInput(ns.toISOString()), ne ? localInput(ne.toISOString()) : "");
        return;
      }
    }
    // D-OLIVER-NEWJOB-SCHEDULE-DROPPED: a day tapped with nothing typed FILLS Start and End (the day's first open time, else 9:00 AM),
    // so typing a time next edits a complete date and time. Before, only the day highlighted, a bare "09:00" typed into the empty
    // Start was not a date, and Create job saved the job with no schedule and no warning (Codex money-loop r11).
    const r1 = cache[key(d)];
    const first = r1 && r1 !== "error" ? openTimes(r1.slots)[0] : undefined;
    const ns = first ? new Date(first.startUtc) : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0);
    const ne = first ? new Date(first.endUtc) : new Date(+ns + duration * 60000);
    setTouchedWhen(true);
    applyTyped(localInput(ns.toISOString()), localInput(ne.toISOString()));
    setShowWeek(true);
  }
  // The strip follows a day typed into Start.
  useEffect(() => { if (compact && typedRange && !sameDay(typedRange.start, cal.day)) cal.setDay(typedRange.start); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [typedDayKey]);

  useEffect(() => {
    const a = autoWeek.current;
    if (!compact || a.done || typedStart) return;
    const d0 = cache[key(day)];
    if (d0 === undefined) return;
    if (d0 === "error" || openCountOfDay(d0) > 0) { a.done = true; return; }
    if (view !== "week" || !cal.visible.every((d) => cache[key(d)] !== undefined)) return;
    const next = firstOpenDayFrom(cal.visible.map((d) => { const r = cache[key(d)]; return { day: d, open: r && r !== "error" ? openCountOfDay(r) : undefined }; }), new Date(Math.max(+today, +day)));
    if (next) { a.done = true; cal.setDay(next); return; }
    if (a.steps >= 8) { a.done = true; return; }
    a.steps += 1;
    cal.step(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, day, visibleKey, view]);

  return (
    <div className="grid gap-3" data-slot-picker>
      {showDuration && !compact && (
        <div className="flex flex-wrap items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-slate-500" />
          <label htmlFor="slot-picker-duration" className="text-xs font-semibold text-slate-900">How long will it take?</label>
          <select
            id="slot-picker-duration"
            value={duration}
            disabled={disabled}
            onChange={(e) => { onDuration(Number(e.target.value)); if (!typed) onChange(null); }}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            data-slot-picker-duration
          >
            {PICKER_DURATIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
          </select>
          {durationNote ? <span className="text-[11px] text-slate-500">{durationNote}</span> : null}
        </div>
      )}

      {(!typed || (compact && showWeek)) && (
        <div className="grid gap-3" style={compact ? { order: 4 } : phone ? { order: 2 } : undefined}>
          {/* The calendar card: the booking page's, opening on the week (shared
              with book.getida.ai and the customer app). */}
          {!strip && <SchedulingCalendar
            cal={cal}
            // Codex desktop r2 (9 Dec 2026): a time picked on another day does not stay in "Picked:" when the day
            // changes (it said Thu 7:30 AM with Friday selected). A typed time is the owner's own and stays.
            onPickDay={(d) => { if (!typed && !compact && value && !sameDay(d, new Date(value.startUtc))) onChange(null); }}
            countOf={(d) => {
              const r = cache[key(d)];
              return r === undefined ? undefined : r === "error" ? "error" : openCountOfDay(r);
            }}
            today={today}
            disabled={disabled}
          />}

          {!strip && view === "week" && cal.visible.some((d) => overlapDayLine(d)) && (
            <div className="grid gap-0.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900" data-slot-picker-overlaps>
              {cal.visible.map((d) => { const line = overlapDayLine(d); return line ? (
                <div key={ymd(d)}><b>{shortDay(d)}, {d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}:</b> {line}</div>
              ) : null; })}
            </div>
          )}
          {best && !strip && (
            <div className="grid gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800" data-slot-picker-best>
              <div className="flex flex-wrap items-center gap-2">
                <b data-slot-picker-best-line>{mostOpenLine(best.best.map((x) => x.day), best.count)}</b>
                {best.best.map((x) => (
                  <button key={ymd(x.day)} type="button" disabled={disabled} onClick={() => cal.setDay(x.day)}
                    className="min-h-[36px] rounded-md border border-slate-300 bg-white px-2.5 font-medium hover:bg-slate-50">{shortDay(x.day)}, {x.day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</button>
                ))}
                <label className="ml-auto flex items-center gap-1.5 text-slate-600">
                  Want a time?
                  <input type="time" step={900} value={wanted} disabled={disabled} onChange={(e) => setWanted(e.target.value)} data-slot-picker-wanted-input
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-900" />
                </label>
              </div>
              {wanted && best.best.map((x) => {
                const r = cache[key(x.day)];
                const start = wantedStartOn(x.day, wanted);
                if (!start || !r || r === "error") return null;
                const a = explainWantedTime(start.toISOString(), duration, r);
                return (
                  <div key={ymd(x.day)} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-1.5" data-slot-picker-wanted-day>
                    <span className="font-semibold">{shortDay(x.day)}, {x.day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}:</span>
                    <span data-wanted-why={a.why.kind}>{a.text}</span>
                    {a.why.kind === "open" ? (
                      <button type="button" disabled={disabled} onClick={() => pickWanted(x.day, a.why.kind === "open" ? a.why.slot : { startUtc: "", endUtc: "" })}
                        className="min-h-[36px] rounded-md border border-emerald-300 bg-emerald-50 px-2.5 font-semibold text-emerald-900">Pick {clockOf(start.getTime())}</button>
                    ) : a.nearest.length > 0 ? (
                      <>
                        <span className="text-slate-500">Nearest bookable:</span>
                        {a.nearest.map((s) => (
                          <button key={s.startUtc} type="button" disabled={disabled} data-slot-picker-wanted-nearest onClick={() => pickWanted(x.day, s)}
                            className="min-h-[36px] rounded-md border border-amber-300 bg-white px-2.5 font-semibold text-slate-900 hover:bg-amber-100">{clockOf(s.startUtc)}</button>
                        ))}
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {usingDefaults && (
            <div className="flex items-start gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-2 text-[11px] text-blue-900">
              <Info className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>
                Showing <b>Monday–Friday, 8am–5pm</b> because your business hours aren't set yet.
                Set them in Business Setup and this will follow your real week.
              </span>
            </div>
          )}
          {weekFailed && (
            <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-800">
              Couldn't load your availability. Try again in a moment.
            </div>
          )}

          {/* Available times: the booking page's grid of buttons. */}
          {!strip && !dayLoading && dayResp !== "error" && times.length === 0 && view === "week" && (
            <div className="flex flex-wrap items-center gap-2 text-xs" data-slot-picker-next-open>
              {nextOpenDays.length > 0 ? (
                <>
                  <span className="text-slate-600">Next open days:</span>
                  {nextOpenDays.map((d) => (
                    <button key={ymd(d)} type="button" disabled={disabled} onClick={() => cal.setDay(d)}
                      className="min-h-[36px] rounded-md border border-slate-300 bg-white px-2.5 font-medium text-slate-800 hover:bg-slate-50">
                      {d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </button>
                  ))}
                </>
              ) : (
                <span className="text-slate-600">No open day left this week. Use the next-week arrow.</span>
              )}
            </div>
          )}
          {/* Codex r4 (9 Dec 2026, schedule-a-job): a full day says Full and offers the next open time in one click. */}
          {dayFull && !(typedCoversFull && typedCheck?.problems.length) && (
            <div className="grid gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-900" data-slot-picker-full>
              <span data-slot-picker-full-line><b>{longDay(day)} is full{fullJobsHere ? `: ${fullJobsHere} ${fullJobsHere === 1 ? "job" : "jobs"}` : ""}.</b>{allowTypedTime && !compact ? " Pick a nearby open time or tick Book it anyway." : " Pick a nearby open time."}</span>
              {fullNearest.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2" data-slot-picker-full-nearest>
                  <span className="font-semibold">Nearest open times:</span>
                  {fullNearest.map((x) => (
                    <button key={x.slot.startUtc} type="button" disabled={disabled} data-slot-picker-next-open-time
                      onClick={() => { cal.setDay(x.day); onChange({ startUtc: x.slot.startUtc, endUtc: x.slot.endUtc }); }}
                      className="min-h-[36px] rounded-md border border-amber-300 bg-white px-2.5 font-semibold text-slate-900 hover:bg-amber-100">
                      {x.day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} {new Date(x.slot.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </button>
                  ))}
                </div>
              ) : <span>No open time left this week. Use the next-week arrow.</span>}
              {allowTypedTime && !compact && allDaySlots[0] && (
                <label className="flex items-center gap-2 border-t border-amber-200 pt-1.5 text-[11px] text-amber-900/80">
                  <input type="checkbox" data-slot-picker-book-anyway-full disabled={disabled}
                    onChange={(e) => {
                      if (!e.target.checked) return;
                      const s = allDaySlots[0];
                      pendingAnyway.current = true;
                      setTyped(true);
                      applyTyped(localInput(s.startUtc), localInput(new Date(Date.parse(s.startUtc) + duration * 60000).toISOString()));
                    }} />
                  Book it anyway (starts at {new Date(allDaySlots[0].startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}; change the time in Start)
                </label>
              )}
            </div>
          )}
          {!compact && askedShown && dayResp && dayResp !== "error" && (() => {
            const askedTaken = askedShown;
            const near = nearestOpenTimes(dayResp.slots, askedTaken, 3);
            const label = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
            return (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-900" data-slot-picker-nearest style={strip ? { order: 3 } : undefined}>
                <span data-slot-picker-booked-line className="font-semibold">{bookedPromptLine(label(askedTaken), dayResp.bookings?.find((b) => Date.parse(b.startUtc) <= Date.parse(askedTaken) && Date.parse(askedTaken) < Date.parse(b.endUtc))?.label)}</span>
                <button type="button" disabled={disabled} data-slot-picker-book-anyway-yes
                  onClick={() => {
                    if (allowTypedTime) {
                      pendingAnyway.current = true;
                      setTyped(true);
                      applyTyped(localInput(askedTaken), localInput(new Date(Date.parse(askedTaken) + duration * 60000).toISOString()));
                    } else {
                      const slot = allDaySlots.find((x) => x.startUtc === askedTaken);
                      onChange({ startUtc: askedTaken, endUtc: slot?.endUtc ?? new Date(Date.parse(askedTaken) + duration * 60000).toISOString(), overridden: true });
                    }
                    setAskedTaken(null);
                  }}
                  className="min-h-[36px] rounded-md border border-slate-500 bg-white px-3 font-semibold text-slate-900 hover:bg-slate-100">Yes</button>
                {near.length > 0 && <span>Closest open:</span>}
                {near.map((s) => (
                  <button key={s.startUtc} type="button" disabled={disabled} onClick={() => { onChange({ startUtc: s.startUtc, endUtc: s.endUtc }); setAskedTaken(null); }}
                    className="min-h-[36px] rounded-md border border-amber-300 bg-white px-2.5 font-semibold text-slate-900 hover:bg-amber-100" data-slot-picker-closest-open>{label(s.startUtc)} {shortDay(day)}</button>
                ))}
              </div>
            );
          })()}
          {strip && dayResp && dayResp !== "error" && (
            // Codex phone r9 (clarity 3): "13 open" did not match the booked 10:00 slots. The number counts open START times, the same ones as the chips.
            <div className="text-[11px] text-slate-600" data-slot-picker-count-line>
              {openCountOfDay(dayResp)} open start {openCountOfDay(dayResp) === 1 ? "time" : "times"} on {longDay(day)}, every {dayResp.increment_minutes || 30} minutes; booked ones are struck through.
            </div>
          )}
          {strip ? (typedCoversFull && typedCheck?.problems.length ? null :
            <div className={compact ? "flex items-center gap-1.5 overflow-x-auto pb-1" : "grid grid-cols-4 gap-1.5 pb-1"} data-slot-picker-times-row aria-label={`Open times, ${longDay(day)}`}>
              {dayLoading ? <span className="text-xs text-slate-500">Loading times…</span>
                : dayResp === "error" ? <span className="text-xs text-red-700">Couldn't load this day.</span>
                : (compact ? times.length === 0 : allDaySlots.length === 0) ? <span className="text-xs text-slate-500">No open time {longDay(day)}.</span>
                : (compact ? times : allDaySlots).map((t) => t.available ? (
                  <button key={t.startUtc} type="button" disabled={disabled} data-slot-picker-time-chip aria-pressed={value?.startUtc === t.startUtc}
                    onClick={() => { const on = value?.startUtc === t.startUtc; onChange(on ? null : { startUtc: t.startUtc, endUtc: t.endUtc }); }}
                    className={`min-h-[36px] ${compact ? "shrink-0 px-2.5" : "px-1"} rounded-md border text-xs font-semibold ${value?.startUtc === t.startUtc ? "border-[#1A7DB5] bg-[#1A7DB5] text-white" : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50"}`}>
                    {new Date(t.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </button>
                ) : (
                  // A booked time stays pressable on the phone: it offers the nearest open times and "Book anyway at ...".
                  <button key={t.startUtc} type="button" disabled={disabled || dayFull} data-slot-picker-time-chip-booked onClick={() => setAskedTaken(t.startUtc)}
                    className="flex min-h-[36px] flex-col items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-1 text-xs leading-tight text-slate-400">
                    <span className="line-through">{new Date(t.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span> <span className="text-[10px] font-semibold uppercase">Booked</span>
                  </button>
                ))}
            </div>
          ) : <TimesGrid
            heading={<>Available times, {longDay(day)}{sameDay(day, today) && <span className="ml-1.5 text-[11px] font-normal text-[#1A7DB5]">today</span>}</>}
            sub={dayResp && dayResp !== "error" ? `Booked times are struck through and say Booked; the nearest open times show under the week. A time that is not listed is outside your working hours, or not a start time here (times start on the half hour).${duration !== 60 ? ` Counts under each day are times that fit ${durationLabel(duration)}; the Schedule month counts one-hour times.` : ""}` : undefined}
            state={dayLoading ? "loading" : dayResp === "error" ? "error" : "ready"}
            errorText="Couldn't load this day."
            emptyText="Fully booked or outside your hours. Pick another day."
            groups={groupTimesByPartOfDay(allDaySlots).map((g) => ({
              key: g.key, label: g.label,
              times: g.times.map((s) => ({ key: s.startUtc, label: (s.available ? new Date(s.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
                // A booked time stays pressable (the shared grid disables "taken" ones): struck through, and pressing it offers the nearest open times.
                : <span className="text-slate-400" data-time-taken="true"><span className="line-through">{new Date(s.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span> <span className="text-[10px] font-semibold uppercase tracking-wide no-underline">{dayFull ? "Full" : "Booked"}</span></span>) as unknown as string,
                // A full day: every time is disabled (the shared grid's "taken"), so nothing can be pressed into an error.
                taken: dayFull,
                on: value?.startUtc === s.startUtc })),
            }))}
            onPick={(k) => {
              const booked = allDaySlots.find((t) => t.startUtc === k && !t.available);
              if (booked) { setAskedTaken(k); return; }
              const s = times.find((t) => t.startUtc === k);
              if (!s) return;
              const on = value?.startUtc === s.startUtc;
              onChange(on ? null : { startUtc: s.startUtc, endUtc: s.endUtc });
            }}
            disabled={disabled}
          />}
        </div>
      )}

      {strip && (
        <div className="grid gap-1" style={{ order: compact ? 2 : 1 }} data-slot-picker-week-strip>
          {best && <div className="text-[11px] font-semibold text-slate-800" data-slot-picker-best-day-line>{bestDayLine(best.best.map((x) => x.day), best.count, weekWord(cal.visible[0], today, weekRangeLabel(cal.visible[0])))}</div>}
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700">
            <button type="button" disabled={disabled} data-slot-picker-prev-week onClick={() => { autoWeek.current.done = true; cal.step(-1); }}
              aria-label={`${relWeekPrefix(weekStartOf(cal.visible[0], -1), today)}${weekRangeLabelFrom(cal.visible[0], -1)}`}
              className="min-h-[28px] rounded-md border border-slate-300 bg-white px-2 hover:bg-slate-50">‹ {weekRangeLabelFrom(cal.visible[0], -1)}</button>
            <span data-slot-picker-week-range>{weekRangeLabel(cal.visible[0])}</span>
            <button type="button" disabled={disabled} data-slot-picker-next-week onClick={() => { autoWeek.current.done = true; cal.step(1); }}
              aria-label={`${relWeekPrefix(weekStartOf(cal.visible[0], 1), today)}${weekRangeLabelFrom(cal.visible[0], 1)}`}
              className="min-h-[28px] rounded-md border border-slate-300 bg-white px-2 hover:bg-slate-50">{relWeekPrefix(weekStartOf(cal.visible[0], 1), today)}{weekRangeLabelFrom(cal.visible[0], 1)} ›</button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cal.visible.map((d) => {
              const r0 = cache[key(d)];
              const open = r0 && r0 !== "error" ? openCountOfDay(r0) : null;
              const jobs = r0 && r0 !== "error" && r0.bookings ? r0.bookings.map((x, i) => ({ id: String(i), kind: "job", start: x.startUtc, end: x.endUtc, title: x.label })) : [];
              const ov = overlapCountOfDay(jobs);
              const sel = sameDay(d, cal.day);
              const word = open === null ? (r0 === "error" ? "?" : "…") : dayCountText(open, ov, open === 0 ? "full" : `${open} open`);
              if (confirmFull === ymd(d)) {
                return (
                  <div key={ymd(d)} data-slot-picker-strip-confirm={ymd(d)}
                    className="min-h-[44px] rounded-md border border-amber-400 bg-amber-50 px-1 py-1 text-center text-[10px] leading-tight text-amber-900">
                    <div className="text-[11px] font-bold">{shortDay(d)} {d.getDate()}</div>
                    <div>Full</div>
                  </div>
                );
              }
              return (
                <button key={ymd(d)} type="button" disabled={disabled || d < today} data-slot-picker-strip-day={ymd(d)} aria-pressed={sel}
                  onClick={() => pickStripDay(d)}
                  className={`min-h-[44px] rounded-md border px-1 py-1 text-center text-[10px] leading-tight ${sel ? "border-[#1A7DB5] bg-[#1A7DB5] text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"} ${d < today ? "opacity-40" : ""}`}>
                  <div className="text-[11px] font-bold">{shortDay(d)} {d.getDate()}</div>
                  <div>{word}</div>
                </button>
              );
            })}
          </div>
          {confirmFull && (() => {
            const cd = cal.visible.find((d) => ymd(d) === confirmFull);
            if (!cd) return null;
            // Codex r10: the nearest open time after this day, one tap, beside "Book anyway?".
            const nextOpen = Object.entries(cache).filter(([k]) => k.slice(0, 10) > confirmFull && k.endsWith(`|${duration}`)).sort(([x], [y]) => x.localeCompare(y))
              .flatMap(([, r]) => (r && r !== "error" ? openTimes(r.slots).slice(0, 1) : []))[0];
            return (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900"
                role="group" aria-label="Book anyway on a full day?" data-slot-picker-full-confirm>
                <span><b>{shortDay(cd)} {cd.getDate()} is full.</b> Book anyway?</span>
                <button type="button" data-slot-picker-strip-yes disabled={disabled} onClick={() => bookFullDay(cd)}
                  className="min-h-[32px] rounded-md bg-[#1A7DB5] px-3 text-xs font-bold text-white">Yes</button>
                {nextOpen ? (
                  <button type="button" data-slot-picker-next-open-fill disabled={disabled}
                    onClick={() => { autoWeek.current.done = true; setConfirmFull(null); const ns = new Date(nextOpen.startUtc); cal.setDay(new Date(ns.getFullYear(), ns.getMonth(), ns.getDate())); applyTyped(localInput(nextOpen.startUtc), localInput(nextOpen.endUtc)); }}
                    className="min-h-[32px] rounded-md border border-amber-300 bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-amber-100">
                    Next open: {new Date(nextOpen.startUtc).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} {new Date(nextOpen.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </button>
                ) : <span className="text-slate-600">No open time later {weekWord(cal.visible[0], today, weekRangeLabel(cal.visible[0])) === "this week" ? "this week" : `in ${weekRangeLabel(cal.visible[0])}`}. Use the next-week arrow.</span>}
              </div>
            );
          })()}
        </div>
      )}

      {typed && (
        <div className={compact ? "flex flex-wrap items-end gap-2" : "grid gap-2 sm:grid-cols-2"} style={compact ? { order: 1 } : undefined} data-slot-picker-typed>
          {compact && showDuration && (
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              How long
              <select value={duration} disabled={disabled} onChange={(e) => onDuration(Number(e.target.value))} data-slot-picker-duration
                className="mt-1 block rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-normal normal-case text-slate-900">
                {PICKER_DURATIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
              </select>
            </label>
          )}
          <label className={`text-[11px] font-semibold uppercase tracking-wide text-slate-500${compact ? " min-w-[170px] flex-1" : ""}`}>
            Start
            <input type="datetime-local" value={typedStart} disabled={disabled}
              onChange={(e) => { setTouchedWhen(true); applyTyped(e.target.value, typedEnd); }}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-normal normal-case text-slate-900" />
          </label>
          <label className={`text-[11px] font-semibold uppercase tracking-wide text-slate-500${compact ? " min-w-[170px] flex-1" : ""}`}>
            End
            <input type="datetime-local" value={typedEnd} disabled={disabled}
              onChange={(e) => { setTouchedWhen(true); applyTyped(typedStart, e.target.value); }}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-normal normal-case text-slate-900" />
          </label>
          {compact && (
            <button type="button" data-slot-picker-see-week disabled={disabled} onClick={() => { setTouchedWhen(true); setShowWeek((v) => !v); }}
              className="min-h-[34px] rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-[#1A7DB5] hover:bg-slate-50">
              {showWeek ? "Hide times" : "See open times"}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={compact ? { order: 3 } : phone ? { order: 3 } : undefined} data-slot-picker-picked>
        {typed && allowTypedTime ? (
          <span className={`font-semibold ${status.tone === "error" ? "text-red-700" : status.tone === "hold" ? "text-amber-800" : status.tone === "ok" ? "text-slate-900" : "text-slate-500"}`}
            data-slot-picker-typed-status data-typed-tone={status.tone}>
            {status.tone === "ok" ? "Picked: " : ""}{status.text}
          </span>
        ) : value ? (
          <span className="font-semibold text-slate-900">Picked: {pickedLabel(value.startUtc, value.endUtc)}</span>
        ) : (
          <span className="text-slate-500">{allowNone ? "No time yet: pick one, or leave it for later." : "Pick a day, then a time."}</span>
        )}
        {value && allowNone && (
          <button type="button" className="text-[#1A7DB5] underline" onClick={() => { onChange(null); setTypedStart(""); setTypedEnd(""); }} disabled={disabled}>
            No time yet
          </button>
        )}
        {allowTypedTime && !compact && (
          <button type="button" className="ml-auto text-[#1A7DB5] underline" data-slot-picker-typed-toggle
            onClick={() => {
              const next = !typed;
              setTyped(next);
              if (next && value) { setTypedStart(localInput(value.startUtc)); setTypedEnd(localInput(value.endUtc)); }
            }}
            disabled={disabled}>
            {typed ? "Pick from open times" : "Type a time instead"}
          </button>
        )}
        {allowTypedTime && typed && !compact && (
          <span className="basis-full text-[11px] text-slate-500" data-slot-picker-typed-note>
            {typedStart && !typedRange ? "The end has to be after the start."
              : typedChecking ? "Checking that time against your bookings and working hours…"
              : typedDay === "error" ? "Could not check that time against your bookings just now."
              : typedCheck && !typedCheck.problems.length ? "That time is free and inside your working hours."
              : typedCheck ? "" : "A typed time is checked against your bookings and working hours."}
          </span>
        )}
        {allowTypedTime && typed && typedCheck && typedCheck.problems.length > 0 && (
          <div className="basis-full rounded-lg bg-amber-50 ring-1 ring-amber-200 px-3 py-2 text-[12px] text-amber-900" data-slot-picker-typed-warning>
            <div className="font-semibold" data-slot-picker-typed-problem>{typedCheck.problems.join(". ")}.</div>
            {typedNearest.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-2" data-slot-picker-typed-nearest>
                <span className="font-semibold">Nearest open times:</span>
                {typedNearest.map((s) => (
                  <button key={s.startUtc} type="button" data-slot-picker-typed-nearest-button
                    className="min-h-[40px] rounded-md bg-[#1A7DB5] px-3 py-1.5 text-[13px] font-bold text-white hover:bg-[#166a98]"
                    onClick={() => applyTyped(localInput(s.startUtc), localInput(s.endUtc))}>
                    {new Date(s.startUtc).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })} {new Date(s.startUtc).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                  </button>
                ))}
              </div>
            ) : <div className="mt-1" data-slot-picker-typed-none>No open time in the next week. Use See open times for later days, or tick Book it anyway.</div>}
            <label className="mt-2 flex items-center gap-2 border-t border-amber-200 pt-1.5 text-[11px] font-normal text-amber-900/80">
              <input type="checkbox" checked={anyway} onChange={(e) => setAnyway(e.target.checked)} data-slot-picker-book-anyway />
              Book it anyway, with this warning
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
