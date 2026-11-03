// SalesBookingPageCard — Deals > Sales settings > Your sales booking page
// (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, piece 9; SPARK Sales Essentials).
//
// Every SPARK Sales plan includes one booking page of its own, separate from
// OLIVER's booking pages and their limits. Here the business sets its title,
// how long a visit is, its weekly hours and a short intro, turns it on or off,
// and copies its link. A deal card's Booking link sends this page first, and a
// booking through it moves the deal. LUMEN GET / PUT
// /api/v1/deals/sales-booking-page (lib/salesApi.ts). Nothing changes until Save.
import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import {
  getSalesBookingPage, saveSalesBookingPage, type AvailabilityWindow, type SalesBookingPage,
} from "../../../lib/salesApi";
import { BOOKING_PAGE_WORDS as W, DAY_NAMES, LENGTHS, defaultHours, hoursProblem } from "../../../lib/salesBookingPage";

interface Api { get: <T>(path: string) => Promise<T>; put: <T>(path: string, body: unknown) => Promise<T> }

export function SalesBookingPageCard({ api, errorWords }: { api: Api; errorWords: (err: unknown) => string }) {
  const [page, setPage] = useState<SalesBookingPage | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [hours, setHours] = useState<AvailabilityWindow[]>(defaultHours());
  const [intro, setIntro] = useState("");
  const [on, setOn] = useState(true);
  const [words, setWords] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const get = api.get;

  useEffect(() => {
    let live = true;
    getSalesBookingPage(get)
      .then((p) => {
        if (!live) return;
        setPage(p);
        if (p) {
          setTitle(p.title); setMinutes(p.duration_minutes); setIntro(p.intro || ""); setOn(p.is_active);
          if (p.availability.length) setHours(p.availability);
        }
      })
      .catch((err) => { if (live) setWords(errorWords(err)); })
      .finally(() => { if (live) setLoaded(true); });
    return () => { live = false; };
  }, [get, errorWords]);

  const dayOn = (d: number) => hours.some((h) => h.day_of_week === d);
  const dayOf = (d: number) => hours.find((h) => h.day_of_week === d) || { day_of_week: d, start_time: "09:00", end_time: "17:00" };
  const setDay = (d: number, patch: Partial<AvailabilityWindow> | null) => setHours((list) => {
    const rest = list.filter((h) => h.day_of_week !== d);
    if (patch === null) return rest;
    return [...rest, { ...dayOf(d), ...patch }].sort((a, b) => a.day_of_week - b.day_of_week);
  });

  async function save() {
    const problem = hoursProblem(title, hours);
    if (problem) { setWords(problem); return; }
    setBusy(true); setWords(null);
    try {
      const saved = await saveSalesBookingPage(api.put, { title: title.trim(), duration_minutes: minutes, availability: hours, is_active: on, intro: intro.trim() || null });
      if (saved) setPage(saved);
      setWords(W.saved);
    } catch (err) { setWords(errorWords(err)); } finally { setBusy(false); }
  }

  async function copy() {
    if (!page?.url) return;
    try { await navigator.clipboard.writeText(page.url); setWords(W.copied); } catch { setWords(page.url); }
  }

  return (
    <div className="spark-mini-card mb-3" data-sales-booking-page>
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">{W.title}</span>
        <label className="flex items-center gap-1.5 text-xs text-slate-700">
          <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} data-booking-page-on /> {W.on}
        </label>
      </div>
      <p className="mb-2 text-xs text-slate-600">{W.help}</p>
      {!loaded ? <p className="text-xs text-slate-500">{W.loading}</p> : (
        <>
          <div className="grid gap-2 md:grid-cols-2">
            <label className="text-xs text-slate-600">{W.titleLabel}
              <input className="spark-field-input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={W.titlePlaceholder} data-booking-page-title />
            </label>
            <label className="text-xs text-slate-600">{W.lengthLabel}
              <select className="spark-field-select mt-1" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} data-booking-page-length>
                {LENGTHS.map((m) => <option key={m} value={m}>{W.minutes(m)}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-2 text-xs text-slate-600" data-booking-page-hours>
            <div className="mb-1">{W.hoursLabel}</div>
            <div className="grid gap-1 sm:grid-cols-2">
              {DAY_NAMES.map((name, d) => (
                <div key={d} className="flex items-center gap-2" data-booking-page-day={d}>
                  <label className="flex w-28 items-center gap-1.5">
                    <input type="checkbox" checked={dayOn(d)} onChange={(e) => setDay(d, e.target.checked ? {} : null)} /> {name}
                  </label>
                  {dayOn(d) ? (
                    <>
                      <input type="time" aria-label={`${name} from`} className="rounded border border-slate-300 px-1 py-0.5" value={dayOf(d).start_time} onChange={(e) => setDay(d, { start_time: e.target.value })} />
                      <span>to</span>
                      <input type="time" aria-label={`${name} until`} className="rounded border border-slate-300 px-1 py-0.5" value={dayOf(d).end_time} onChange={(e) => setDay(d, { end_time: e.target.value })} />
                    </>
                  ) : <span className="text-slate-400">{W.closed}</span>}
                </div>
              ))}
            </div>
          </div>
          <label className="mt-2 block text-xs text-slate-600">{W.introLabel}
            <textarea className="spark-field-input mt-1" rows={2} value={intro} onChange={(e) => setIntro(e.target.value)} placeholder={W.introPlaceholder} data-booking-page-intro />
          </label>
          {page?.url && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs" data-booking-page-link>
              <span className="text-slate-600">{W.linkLabel}</span>
              <span className="break-all font-medium text-slate-900">{page.url}</span>
              <button type="button" onClick={() => void copy()} className="spark-btn spark-btn-secondary" data-booking-page-copy><Copy className="h-3.5 w-3.5" /> {W.copy}</button>
            </div>
          )}
          <div className="mt-2 flex items-center gap-2">
            <button onClick={() => void save()} disabled={busy} className="spark-btn spark-btn-primary" data-booking-page-save>{W.save}</button>
            {words && <span className="text-xs text-slate-600" role="status" data-booking-page-words>{words}</span>}
          </div>
        </>
      )}
    </div>
  );
}

export default SalesBookingPageCard;
