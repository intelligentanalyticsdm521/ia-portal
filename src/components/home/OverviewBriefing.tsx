// OverviewBriefing - the new Home's Overview briefing cards (build step 2; Codex wrote it from its approved mockup
// reviews/ida-team-1213/v4/mockup-codex-v4-final2.html overview()). Needs your OK, IDA recommends, Team briefing, Today,
// IDA is doing for you; sources and empty states are in lib/homeBriefing.ts. Answers happen in Home > Work (step 3).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useHomeNeeds } from "../../hooks/useHomeNeeds";
import { useHomeTeamJobs } from "../../hooks/useHomeTeamJobs";
import { homeTabHref } from "../../lib/homeTabs";
import {
  CALENDAR_EMPTY,
  NEEDS_OK_EMPTY,
  RECOMMENDATIONS_EMPTY,
  STANDING_WORK_EMPTY,
  TEAM_BRIEFING_EMPTY,
  TEAM_BRIEFING_LOADING,
  clockOf,
  managerLines,
  standingWork,
  todayEvents,
} from "../../lib/homeBriefing";
import { AGENTS_OVERVIEW_ROUTE, agentRoute } from "../../lib/team";
import { PRODUCT_NAMES, type RoutedProduct } from "../../lib/idaRouting";
import type { UnifiedEvent } from "../UnifiedCalendarGrid";

const cardClass = "iadm-card min-w-0";
const bodyClass = "iadm-card-body";
const linkClass = "text-sm font-medium text-[#8B3DFF] hover:underline";

function ProductPill({ agent, children }: { agent: RoutedProduct | null; children?: React.ReactNode }) {
  if (!agent) return null;
  return (
    <span
      className="mr-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold text-gray-900"
      style={{ backgroundColor: `${PRODUCT_COLORS[agent]}35` }}
    >
      {children ?? PRODUCT_NAMES[agent]}
    </span>
  );
}

function CardHeading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold">{children}</h2>
      {aside}
    </div>
  );
}

export function OverviewBriefing() {
  const needs = useHomeNeeds();
  const { jobs, error: teamError } = useHomeTeamJobs();
  const calendar = useOliverApi();
  const [events, setEvents] = useState<UnifiedEvent[] | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  useEffect(() => {
    if (!calendar.ready) return;
    let current = true;
    const day = new Date();
    const ymd = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    setEvents(null);
    setCalendarError(null);
    // external=1 (step 6): today's Outlook meetings too, read live and never stored.
    calendar.get<{ events: UnifiedEvent[] }>(`/calendar/unified?start=${ymd}&end=${ymd}&external=1`)
      .then(result => {
        if (current) setEvents(result?.events ?? []);
      })
      .catch(reason => {
        if (current) setCalendarError(reason instanceof Error ? reason.message : "Calendar could not be loaded.");
      });
    return () => {
      current = false;
    };
  }, [calendar.ready, calendar.get]);

  const rows = jobs ? managerLines(jobs) : [];
  const activeWork = jobs ? standingWork(jobs) : [];
  const today = events ? todayEvents(events, now, 4) : null;
  const needsItems = needs.state.items.slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2" data-home-briefing-grid>
      <div className="flex items-center justify-between gap-3 md:col-span-2">
        <p className="text-sm text-gray-600">What your team did, what is coming up, and what needs your OK.</p>
        <Link className={`${linkClass} shrink-0`} to={homeTabHref("plan")} data-home-review-month>Review this month →</Link>
      </div>
      <section className={cardClass} data-home-briefing="needs-ok">
        <div className={bodyClass}>
          <CardHeading aside={<span className="rounded-full bg-violet-50 px-2 py-1 text-xs font-medium text-[#8B3DFF]">{needs.state.counts.all}</span>}>
            Needs your OK
          </CardHeading>
          {needs.state.failures.map((failure, index) => <p key={`${index}-${failure}`} className="mb-2 text-sm text-amber-800">{failure}</p>)}
          {needs.state.loading && !needs.state.loaded ? (
            <p className="text-sm text-gray-600">Loading items that need your OK…</p>
          ) : needsItems.length ? (
            <div className="space-y-3" data-home-needs-rows>
              {needsItems.map(item => (
                <div key={item.key} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                  <div><ProductPill agent={item.product} /><strong className="text-sm">{item.title}</strong></div>
                  {item.sub && <p className="mt-1 text-xs text-gray-600">{item.sub}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-600">{NEEDS_OK_EMPTY}</p>
          )}
          <div className="mt-4">
            <Link className={linkClass} to={homeTabHref("work", { chip: "needs" })}>Review in Work</Link>
          </div>
        </div>
      </section>

      <section className={cardClass} data-home-briefing="ida-recommends">
        <div className={bodyClass}>
          <CardHeading>IDA recommends</CardHeading>
          <p className="text-sm text-gray-600">{RECOMMENDATIONS_EMPTY}</p>
          <div className="mt-4">
            <Link className={linkClass} to={homeTabHref("plan")}>Open your plan</Link>
          </div>
        </div>
      </section>

      <section className={cardClass} data-home-briefing="team">
        <div className={bodyClass}>
          <CardHeading>Team briefing</CardHeading>
          {jobs === null ? (
            <p className="text-sm text-gray-600">{teamError ? teamError : TEAM_BRIEFING_LOADING}</p>
          ) : rows.length ? (
            <div className="space-y-3">
              {rows.map(row => (
                <Link key={row.agent} to={agentRoute(row.agent)} className="flex items-start justify-between gap-3 rounded-md hover:bg-gray-50">
                  <span className="min-w-0">
                    <span className="block"><ProductPill agent={row.agent} /></span>
                    <span className="text-sm text-gray-700">{row.line}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${row.status === "Check" ? "bg-amber-50 text-amber-800" : row.status === "Off" ? "bg-gray-100 text-gray-600" : "bg-green-50 text-green-800"}`}>
                    {row.status}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-600">{TEAM_BRIEFING_EMPTY}</p>
          )}
          <p className="mt-4 text-xs text-gray-500">What each manager did this week shows here once the weekly briefing is connected.</p>
        </div>
      </section>

      <section className={cardClass} data-home-briefing="today">
        <div className={bodyClass}>
          <CardHeading>Today</CardHeading>
          {calendarError ? (
            <p className="text-sm text-amber-800">{calendarError}</p>
          ) : today === null ? (
            <p className="text-sm text-gray-600">Loading your calendar…</p>
          ) : today.shown.length ? (
            <div className="space-y-3">
              {today.shown.map(event => (
                <div key={event.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{event.all_day ? "All day" : clockOf(event.start)} · {event.title}</p>
                    <p className="mt-1 text-xs text-gray-600">
                      <span className="mr-2 rounded-full bg-gray-100 px-2 py-0.5">{event.source === "outlook" ? "Your Outlook" : event.source === "google" ? "Your Google Calendar" : event.source.toUpperCase()}</span>
                      {event.status || "Scheduled"}
                    </p>
                  </div>
                </div>
              ))}
              {today.more > 0 && <p className="text-xs text-gray-500">+{today.more} more</p>}
            </div>
          ) : (
            <p className="text-sm text-gray-600">{CALENDAR_EMPTY}</p>
          )}
          <div className="mt-4">
            <Link className={linkClass} to={homeTabHref("calendar")}>Open Calendar</Link>
          </div>
        </div>
      </section>

      <section className={`${cardClass} md:col-span-2`} data-home-briefing="standing-work">
        <div className={bodyClass}>
          <CardHeading>IDA is doing for you</CardHeading>
          {jobs === null ? (
            <p className="text-sm text-gray-600">{teamError ? teamError : TEAM_BRIEFING_LOADING}</p>
          ) : activeWork.length ? (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {activeWork.slice(0, 3).map(({ job, agent, schedule, next }) => (
                  <div key={job.job_key} className="rounded-lg border border-gray-100 p-3">
                    <p className="text-sm font-semibold">{job.display_name}</p>
                    <p className="mt-1 text-xs text-gray-600"><ProductPill agent={agent} />{schedule}{next ? ` · Next ${next}` : ""}</p>
                    <Link className={`${linkClass} mt-3 inline-block`} to={homeTabHref("work", { chip: "scheduled" })}>Open in Work</Link>
                  </div>
                ))}
              </div>
              {activeWork.length > 3 && (
                <div className="mt-4">
                  <Link className={linkClass} to={homeTabHref("work", { chip: "scheduled" })}>See all {activeWork.length} in Work</Link>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-600">{STANDING_WORK_EMPTY} <Link className={linkClass} to={AGENTS_OVERVIEW_ROUTE}>Switch roles on in Settings › Agents</Link></p>
          )}
        </div>
      </section>

    </div>
  );
}
