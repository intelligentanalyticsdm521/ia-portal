// HomeTeam - the new Home (Overview · Work · Plan · Calendar · Files), behind HOME_TEAM (config/featureFlags.ts).
// Mockup reviews/ida-team-1213/v4/mockup-codex-v4-final2.html, designed by Codex, approved by Brandon 12 Dec 2026:
// "otherwise the mockup is approved and ready to code"; "make sure we don't lose the calendar view that's already there".
// Build step 1: Overview (today's Home cards + Dashboard, alerts one click away) and Calendar (today's unified calendar)
// are real; step 2 the Overview briefing; step 3 Work (Needs your OK, Scheduled, Done); Plan and Files are step 4. Gate D: the old Home (OverviewPage LegacyHome) stays until he
// walks both. Phone behaviour is today's (phone rework is post-launch).
import { Link, useSearchParams } from "react-router-dom";
import { useAppState } from "../../app/AppState";
import { greetingFor } from "../../lib/greeting";
import { homeTabHref, homeTabOf, HOME_TABS } from "../../lib/homeTabs";
import { useHomeNeeds } from "../../hooks/useHomeNeeds";
import { NEEDS_AMBER } from "../ida/IdaNeedsYou";
import { WorkTab } from "./WorkTab";
import { IDA_ACCENT } from "../ida/IdaParts";
import { CalendarTab } from "./CalendarTab";
import { FilesTab } from "./FilesTab";
import { PlanTab } from "./PlanTab";
import { OverviewTab } from "./OverviewTab";

export function HomeTeam() {
  const { active } = useAppState();
  const [searchParams] = useSearchParams();
  const tab = homeTabOf(searchParams);
  // Work's count on its tab (step 3): the same Needs you list Ask IDA's bubble reads (one store per business).
  const needs = useHomeNeeds();
  const waiting = needs.state.counts.all;
  // A source that could not be read: the count is a floor ("10+", "10 or more waiting"), Codex built-screen grade r11.
  const floor = needs.state.failures.length > 0;

  return (
    <div className="insights-shell flex flex-col gap-4 px-2 lg:px-0">
      <section className="iadm-card order-[-2] md:order-none">
        <div className="iadm-card-body flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Home</h1>
            <p className="mt-1 text-sm text-gray-600">
              {greetingFor(new Date().getHours())}. Here's what's happening at{" "}
              <span className="font-medium">{active?.tenant?.tenantFullName || active?.tenant?.tenantName || "your business"}</span>.
            </p>
          </div>
          <div className="text-xs text-gray-500">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
        </div>
      </section>

      <nav aria-label="Home sections" className="flex border-b border-gray-200">
        {HOME_TABS.map(item => {
          const selected = tab === item.id;
          return (
            <Link
              key={item.id}
              to={homeTabHref(item.id)}
              aria-current={selected ? "page" : undefined}
              // Narrower padding on a phone, so all five fit in one row (UAT 390px click 13 Dec 2026: Files ran 7px off the edge).
              className="inline-flex min-h-[44px] items-center gap-1.5 px-2.5 py-2 text-sm font-medium border-b-2 -mb-px sm:px-4"
              data-home-tab={item.id}
              style={{
                borderColor: selected ? IDA_ACCENT : "transparent",
                color: selected ? IDA_ACCENT : undefined,
              }}
            >
              {item.label}
              {item.id === "work" && (waiting > 0 || floor) && (
                <span className="rounded-full px-1.5 text-[11px] font-bold leading-[18px] text-white" style={{ background: NEEDS_AMBER }} aria-label={floor ? `${waiting} or more waiting for your OK` : `${waiting} waiting for your OK`} data-home-work-count>
                  {waiting}{floor ? "+" : ""}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="contents md:flex md:flex-col md:gap-4">
        {tab === "overview" && <OverviewTab />}
        {tab === "work" && <WorkTab />}
        {tab === "plan" && <PlanTab />}
        {tab === "calendar" && <CalendarTab />}
        {tab === "files" && <FilesTab />}
      </div>
    </div>
  );
}
