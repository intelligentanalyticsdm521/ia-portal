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
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import {
  type PickerSlot, PICKER_DURATIONS, durationLabel, ymd, sameDay, stripTime,
  openTimes, pickedLabel, localInput, groupTimesByPartOfDay, daysToAsk, mergeDayAnswers,
} from "../../../lib/oliver/slotPicker";
import { SchedulingCalendar, TimesGrid, useSchedulingCalendar } from "./SchedulingCalendar";
import { longDay } from "./calendarLib";

interface SlotsResp {
  date: string;
  duration_minutes: number;
  using_default_hours: boolean;
  slots: PickerSlot[];
}

export interface PickedTime { startUtc: string; endUtc: string }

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
}

export function SlotPicker({
  duration, onDuration, durationNote, value, onChange, initialDay, allowTypedTime, allowNone,
  disabled, showDuration = true,
}: SlotPickerProps) {
  const { get } = useOliverApi();
  const today = useMemo(() => stripTime(new Date()), []);
  // The calendar opens on the picked time's day, else the day handed in, else today.
  const cal = useSchedulingCalendar({ initialDay: initialDay || (value ? new Date(value.startUtc) : new Date()) });
  const { view, day } = cal;
  const [cache, setCache] = useState<Record<string, SlotsResp | "error">>({});
  const [loadingDays, setLoadingDays] = useState<Set<string>>(new Set());
  const [typed, setTyped] = useState(false);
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
      // The browser's own offset for that day: the person scheduling sits in
      // the business (the booking engine's legacy path, lib/internalAvailability).
      const tz = new Date(`${ymd(d)}T12:00:00`).getTimezoneOffset();
      try {
        return [key(d), await get<SlotsResp>(`/schedule/slots?date=${ymd(d)}&duration_minutes=${duration}&tz_offset=${tz}`)] as const;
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
  const weekFailed = view === "week" && cal.visible.every((d) => cache[key(d)] === "error");

  function applyTyped(s: string, e: string) {
    setTypedStart(s); setTypedEnd(e);
    if (!s) { onChange(null); return; }
    const start = new Date(s);
    const end = e ? new Date(e) : new Date(start.getTime() + duration * 60000);
    onChange({ startUtc: start.toISOString(), endUtc: end.toISOString() });
  }

  return (
    <div className="grid gap-3" data-slot-picker>
      {showDuration && (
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

      {!typed && (
        <>
          {/* The calendar card: the booking page's, opening on the week (shared
              with book.getida.ai and the customer app). */}
          <SchedulingCalendar
            cal={cal}
            // Codex desktop r2 (9 Dec 2026): a time picked on another day does not stay in "Picked:" when the day
            // changes (it said Thu 7:30 AM with Friday selected). A typed time is the owner's own and stays.
            onPickDay={(d) => { if (!typed && value && !sameDay(d, new Date(value.startUtc))) onChange(null); }}
            countOf={(d) => {
              const r = cache[key(d)];
              return r === undefined ? undefined : r === "error" ? "error" : openTimes(r.slots).length;
            }}
            today={today}
            disabled={disabled}
          />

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
          {!dayLoading && dayResp !== "error" && times.length === 0 && view === "week" && (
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
          <TimesGrid
            heading={<>Available times, {longDay(day)}{sameDay(day, today) && <span className="ml-1.5 text-[11px] font-normal text-[#1A7DB5]">today</span>}</>}
            sub={dayResp && dayResp !== "error" ? "Struck-through times are booked. A time that is not listed is outside your working hours." : undefined}
            state={dayLoading ? "loading" : dayResp === "error" ? "error" : "ready"}
            errorText="Couldn't load this day."
            emptyText="Fully booked or outside your hours. Pick another day."
            groups={groupTimesByPartOfDay(allDaySlots).map((g) => ({
              key: g.key, label: g.label,
              times: g.times.map((s) => ({ key: s.startUtc, label: new Date(s.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }), on: value?.startUtc === s.startUtc, taken: !s.available })),
            }))}
            onPick={(k) => {
              const s = times.find((t) => t.startUtc === k);
              if (!s) return;
              const on = value?.startUtc === s.startUtc;
              onChange(on ? null : { startUtc: s.startUtc, endUtc: s.endUtc });
            }}
            disabled={disabled}
          />
        </>
      )}

      {typed && (
        <div className="grid gap-2 sm:grid-cols-2" data-slot-picker-typed>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Start
            <input type="datetime-local" value={typedStart} disabled={disabled}
              onChange={(e) => applyTyped(e.target.value, typedEnd)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-normal normal-case text-slate-900" />
          </label>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            End
            <input type="datetime-local" value={typedEnd} disabled={disabled}
              onChange={(e) => applyTyped(typedStart, e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-normal normal-case text-slate-900" />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" data-slot-picker-picked>
        {value ? (
          <span className="font-semibold text-slate-900">Picked: {pickedLabel(value.startUtc, value.endUtc)}</span>
        ) : (
          <span className="text-slate-500">{allowNone ? "No time yet: pick one, or leave it for later." : "Pick a day, then a time."}</span>
        )}
        {value && allowNone && (
          <button type="button" className="text-[#1A7DB5] underline" onClick={() => { onChange(null); setTypedStart(""); setTypedEnd(""); }} disabled={disabled}>
            No time yet
          </button>
        )}
        {allowTypedTime && (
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
        {allowTypedTime && typed && (
          <span className="basis-full text-[11px] text-slate-500" data-slot-picker-typed-note>A typed time is not checked against your open times.</span>
        )}
      </div>
    </div>
  );
}
