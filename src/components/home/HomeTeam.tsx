// HomeTeam - the new Home (Overview · Work · Plan · Calendar · Files), behind HOME_TEAM (config/featureFlags.ts).
// Mockup reviews/ida-team-1213/v4/mockup-codex-v4-final2.html, designed by Codex, approved by Brandon 12 Dec 2026:
// "otherwise the mockup is approved and ready to code"; "make sure we don't lose the calendar view that's already there".
// Build step 1: Overview (today's Home cards + Dashboard, alerts one click away) and Calendar (today's unified calendar)
// are real; Work, Plan and Files are filled in steps 3-4. Gate D: the old Home (OverviewPage LegacyHome) stays until he
// walks both. Phone behaviour is today's (phone rework is post-launch).
import { Link, useSearchParams } from "react-router-dom";
import { useAppState } from "../../app/AppState";
import { greetingFor } from "../../lib/greeting";
import { homeTabFrom, homeTabHref, HOME_TABS } from "../../lib/homeTabs";
import { IDA_ACCENT } from "../ida/IdaParts";
import { CalendarTab } from "./CalendarTab";
import { HomePlaceholder } from "./HomePlaceholder";
import { OverviewTab } from "./OverviewTab";

export function HomeTeam() {
  const { active } = useAppState();
  const [searchParams] = useSearchParams();
  const tab = homeTabFrom(searchParams.get("tab"));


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
              className="px-4 py-2 text-sm font-medium border-b-2 -mb-px"
              style={{
                borderColor: selected ? IDA_ACCENT : "transparent",
                color: selected ? IDA_ACCENT : undefined,
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="contents md:flex md:flex-col md:gap-4">
        {tab === "overview" && <OverviewTab />}
        {tab === "work" && <HomePlaceholder title="Work" description="Your team's work: posts to approve, scheduled work and history." />}
        {tab === "plan" && <HomePlaceholder title="Plan" description="Your strategic business plan and its goals, initiatives and reviews." planLink />}
        {tab === "calendar" && <CalendarTab />}
        {tab === "files" && <HomePlaceholder title="Files" description="Your team's shared files and documents." />}
      </div>
    </div>
  );
}
