// CommandCalendar — F-130 rewrite.
//
// Was a flat date-sorted list driven by separate /jobs + /calendar/feed
// calls. Now uses the unified calendar grid (UnifiedCalendarGrid) that
// pulls from a single /calendar/unified endpoint and shows month-grid +
// day-detail modal. Same component is reused on the OLIVER Schedule page.
//
// 12 Dec 2026 (Home redesign step 6, behind HOME_TEAM): `withOutlook` (Home > Calendar only) adds the owner's own
// calendars: their Outlook meetings live (oliver-api ?external=1, never stored), Google busy blocks, a line saying
// whether Outlook is connected with the link to connect or reconnect it, and chips that are both the legend and the
// filter. The old Home's Calendar tab passes nothing and is unchanged.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UnifiedCalendarGrid } from "../../components/UnifiedCalendarGrid";
import { BrandActivityCallout } from "../../components/myBrand/BrandActivityCallout";
import { useOliverApi } from "../../hooks/useOliverApi";
import type { CalendarStatus } from "../../lib/calendarConnections";
import {
  CALENDAR_SYNC_ROUTE, GOOGLE_BUSY_COLOR, OUTLOOK_COLOR, PRODUCTS_FILTER, googleConnected, outlookLine,
  type CalendarFilterKey, type ExternalCalendarRead,
} from "../../lib/homeCalendar";

export function CommandCalendar({ withOutlook = false }: { withOutlook?: boolean } = {}) {
  return (
    <div className="space-y-4">
      {/* My Brand call-out — the deleted My Brand Overview's "today" strip
          relocated here (scope 2026-07-21, locked 2026-07-22). Self-hiding. */}
      <BrandActivityCallout variant="today" />
      <div className="iadm-card">
        <div className="iadm-card-body">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-semibold">Unified calendar</h3>
              <p className="text-[11px] text-slate-500">
                {withOutlook
                  ? "Jobs, bookings, scheduled email/SMS campaigns, social posts and your own Outlook meetings, in one month. Click a day for the detail view."
                  : "Jobs, bookings, scheduled email/SMS campaigns, and social posts: across OLIVER + SPARK + ARION. Click a day for the detail view."}
              </p>
            </div>
          </div>
          {withOutlook ? <CalendarWithOutlook /> : (
            // No `kinds` filter → show everything
            <UnifiedCalendarGrid />
          )}
        </div>
      </div>
    </div>
  );
}

const CHIP_BASE = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium";

/** Home > Calendar: the connection line, the legend and filter chips, and the grid with the owner's own calendars. */
function CalendarWithOutlook() {
  const { get, ready } = useOliverApi();
  // undefined = still checking, null = the check failed (outlookLine says so).
  const [status, setStatus] = useState<CalendarStatus | null | undefined>(undefined);
  const [reads, setReads] = useState<ExternalCalendarRead[] | null>(null);
  const [hidden, setHidden] = useState<ReadonlySet<CalendarFilterKey>>(() => new Set());

  useEffect(() => {
    if (!ready) return;
    let current = true;
    get<CalendarStatus>("/booking/calendar/status")
      .then((s) => { if (current) setStatus(s ?? null); })
      .catch(() => { if (current) setStatus(null); });
    return () => { current = false; };
  }, [get, ready]);

  const onExternalRead = useCallback((r: ExternalCalendarRead[] | null) => setReads(r), []);
  const line = useMemo(() => outlookLine(status, reads), [status, reads]);
  const chips = useMemo(() => {
    const out: Array<{ key: CalendarFilterKey; label: string; color: string }> = [
      { key: PRODUCTS_FILTER, label: "Your products", color: "#94A3B8" },
      { key: "outlook", label: "Outlook", color: OUTLOOK_COLOR },
    ];
    if (googleConnected(status)) out.push({ key: "google", label: "Google Calendar (busy)", color: GOOGLE_BUSY_COLOR });
    return out;
  }, [status]);
  const toggle = (key: CalendarFilterKey) => setHidden((h) => {
    const next = new Set(h);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2" data-home-outlook={line.state}>
        <p className="m-0 text-xs text-slate-700">{line.text}</p>
        {line.linkLabel && (
          <Link to={CALENDAR_SYNC_ROUTE} className="shrink-0 text-xs font-semibold text-[#0F6CBD] hover:underline" data-home-outlook-link>
            {line.linkLabel}
          </Link>
        )}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Show on the calendar" data-home-calendar-filter>
        <span className="text-[11px] text-slate-500">Show:</span>
        {chips.map((c) => {
          const on = !hidden.has(c.key);
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(c.key)}
              className={`${CHIP_BASE} ${on ? "border-slate-300 bg-white text-slate-800" : "border-slate-200 bg-slate-100 text-slate-400 line-through"}`}
              data-home-calendar-chip={c.key}
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: on ? c.color : "#CBD5E1" }} aria-hidden="true" />
              {c.label}
            </button>
          );
        })}
      </div>
      <UnifiedCalendarGrid external hidden={hidden} onExternalRead={onExternalRead} />
    </>
  );
}
