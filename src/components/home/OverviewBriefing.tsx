// components/home/OverviewBriefing.tsx - Home > Overview's briefing (Home redesign, behind HOME_TEAM; the mockup Brandon
// approved 12 Dec 2026). Rewritten by Claude 12 Dec 2026 (Brandon: only Claude writes IDA code).
//
// Five cards: Needs your OK (the first three, Review in Work), IDA recommends (the weekly briefing's ranked
// recommendations, 13 Dec 2026), Team briefing (one row per manager, with its week from the briefing), Today (today's calendar, Outlook meetings included, read live and never stored) and
// IDA is doing for you (switched-on roles). What each card says lives in lib/homeBriefing.ts; answers happen in Work.
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { useHomeNeeds } from "../../hooks/useHomeNeeds";
import { useHomeTeamJobs } from "../../hooks/useHomeTeamJobs";
import { useHomeBriefing } from "../../hooks/useHomeWeek";
import { openAskArgus } from "../../lib/askArgusOpen";
import { noteRecommendation, whyQuestion } from "../../lib/homeRecommendWhy";
import { BRIEFING_LOADING, RECOMMENDATION_PARTIAL, RECOMMENDATIONS_NONE, RECOMMENDATIONS_NONE_PARTIAL, briefingTeamStatus, managerWeekLine, recommendationHandoffNote } from "../../lib/homeWeek";
import { useOliverApi } from "../../hooks/useOliverApi";
import {
  CALENDAR_EMPTY, NEEDS_OK_EMPTY, STANDING_WORK_EMPTY, TEAM_BRIEFING_EMPTY, TEAM_BRIEFING_LOADING,
  clockOf, localYmd, managerLines, standingWork, todayEvents, type ManagerStatus,
} from "../../lib/homeBriefing";
import { homeTabHref } from "../../lib/homeTabs";
import { PRODUCT_NAMES, type RoutedProduct } from "../../lib/idaRouting";
import { AGENT_KEYS, AGENTS_OVERVIEW_ROUTE, agentRoute, type AgentKey } from "../../lib/team";
import { useAgentPlanHeld } from "../../hooks/useAgentPlanHeld";
import type { UnifiedEvent } from "../UnifiedCalendarGrid";
import { needsCountLabel, needsCountText } from "../ida/IdaNeedsYou";

const LINK = "text-sm font-medium text-[#8B3DFF] hover:underline";
const QUIET = "text-sm text-gray-600";
const TODAY_MAX = 4;
const NEEDS_MAX = 3;
const WORK_CARDS_MAX = 3;
const MORE_RECOMMENDATIONS_MAX = 4;

const STATUS_LOOK: Record<ManagerStatus, string> = {
  Working: "bg-green-50 text-green-800",
  Check: "bg-amber-50 text-amber-800",
  Off: "bg-gray-100 text-gray-600",
};

/** Which calendar an event on Today came from, in the owner's words. */
function sourceWords(source: UnifiedEvent["source"]): string {
  if (source === "outlook") return "Your Outlook";
  if (source === "google") return "Your Google Calendar";
  return source.toUpperCase();
}

function Pill({ product, children }: { product: RoutedProduct | null; children?: ReactNode }) {
  if (!product) return null;
  return (
    <span className="mr-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold text-gray-900" style={{ backgroundColor: `${PRODUCT_COLORS[product]}35` }}>
      {children ?? PRODUCT_NAMES[product]}
    </span>
  );
}

/** One briefing card: a heading (with an optional badge), its body, and the link at its foot. */
function Card({ id, title, badge, footer, wide, children }: { id: string; title: string; badge?: ReactNode; footer?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`iadm-card min-w-0${wide ? " md:col-span-2" : ""}`} data-home-briefing={id}>
      <div className="iadm-card-body">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{title}</h2>
          {badge}
        </div>
        {children}
        {footer && <div className="mt-4">{footer}</div>}
      </div>
    </section>
  );
}

/** Today's events from the unified calendar (with the owner's Outlook: ?external=1). null while loading. */
function useTodayEvents(): { events: UnifiedEvent[] | null; error: string | null } {
  const { get, ready } = useOliverApi();
  const [state, setState] = useState<{ events: UnifiedEvent[] | null; error: string | null }>({ events: null, error: null });
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const day = localYmd(new Date());
    setState({ events: null, error: null });
    // external=1 (step 6): today's Outlook meetings too, read live and never stored.
    get<{ events: UnifiedEvent[] }>(`/calendar/unified?start=${day}&end=${day}&external=1`).then(
      (body) => { if (live) setState({ events: body?.events ?? [], error: null }); },
      (err) => { if (live) setState({ events: null, error: err instanceof Error ? err.message : "Calendar could not be loaded." }); },
    );
    return () => { live = false; };
  }, [get, ready]);
  return state;
}

export function OverviewBriefing() {
  const needs = useHomeNeeds();
  const team = useHomeTeamJobs();
  const calendar = useTodayEvents();
  const briefing = useHomeBriefing();
  const week = briefing.data;
  const [first, ...moreRecs] = week?.recommendations ?? [];
  const [now] = useState(() => new Date());

  const { items, counts, failures, loaded } = needs.state;
  const jobLines = team.jobs ? managerLines(team.jobs) : [];
  // A manager switched on whose plan does not let it run says so here, as on its own page (UAT click 13 Dec 2026: Fox &
  // Finch's SPARK read "Working" on Home while its page said "it needs SPARK Pro to run. Its roles wait until then.").
  const planHeld = useAgentPlanHeld();
  // Team briefing rows (Codex grade r2): the briefing's managers when it was read, each with its week; the roles list
  // adds the row's status line. With only one of the two read, the rows still show from that one.
  const managers: { agent: AgentKey; status: ManagerStatus; line: string; week: string | null }[] = (week
    ? week.managers
      .filter((bm): bm is typeof bm & { agent: AgentKey } => (AGENT_KEYS as readonly string[]).includes(bm.agent))
      .map((bm) => {
        const fromJobs = jobLines.find((j) => j.agent === bm.agent);
        const own = briefingTeamStatus(bm);
        return { agent: bm.agent, status: fromJobs?.status ?? own.status, line: fromJobs?.line ?? own.line, week: managerWeekLine(bm, week) };
      })
    : jobLines.map((j) => ({ agent: j.agent, status: j.status, line: j.line, week: null }))
  ).map((m) => {
    const held = m.status === "Off" ? null : planHeld(m.agent);
    return held ? { ...m, status: "Check" as ManagerStatus, line: held } : m;
  });
  const teamRead = week !== null || team.jobs !== null;
  const handoffNote = first && loaded ? recommendationHandoffNote(first.route, items.filter((i) => i.action.kind === "batch").length) : null;
  const doing = team.jobs ? standingWork(team.jobs) : [];
  const today = calendar.events ? todayEvents(calendar.events, now, TODAY_MAX) : null;
  const teamWaiting = <p className={QUIET}>{team.error || TEAM_BRIEFING_LOADING}</p>;
  const scheduledHref = homeTabHref("work", { chip: "scheduled" });

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2" data-home-briefing-grid>
      <div className="flex items-center justify-between gap-3 md:col-span-2">
        <p className={QUIET}>What your team did, what is coming up, and what needs your OK.</p>
        <Link className={`${LINK} shrink-0`} to={homeTabHref("plan")} data-home-review-month>Review this month →</Link>
      </div>

      <Card
        id="needs-ok"
        title="Needs your OK"
        badge={loaded ? <span className="rounded-full bg-violet-50 px-2 py-1 text-xs font-medium text-[#8B3DFF]" aria-label={needsCountLabel(counts.all, failures.length > 0)}>{needsCountText(counts.all, failures.length > 0)}</span> : undefined}
        footer={<Link className={LINK} to={homeTabHref("work", { chip: "needs" })}>Review in Work</Link>}
      >
        {failures.map((words, i) => <p key={`${i}:${words}`} className="mb-2 text-sm text-amber-800">{words}</p>)}
        {/* Until the first read finishes it says Loading, never "Nothing needs your OK" and never a 0 (UAT click 13 Dec 2026:
            Cedar Lane read "0 · Nothing needs your OK right now" for seconds, then 12). */}
        {!loaded && failures.length === 0 ? (
          <p className={QUIET}>Loading items that need your OK…</p>
        ) : items.length === 0 ? (
          // With a source unread, "nothing needs your OK" would be a guess: its failure words above say what is known.
          failures.length ? null : <p className={QUIET}>{NEEDS_OK_EMPTY}</p>
        ) : (
          <ul className="space-y-3" data-home-needs-rows>
            {items.slice(0, NEEDS_MAX).map((item) => (
              <li key={item.key} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <div><Pill product={item.product} /><strong className="text-sm">{item.title}</strong></div>
                {item.sub && <p className="mt-1 text-xs text-gray-600">{item.sub}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card id="ida-recommends" title="IDA recommends" footer={<Link className={LINK} to={homeTabHref("plan")}>Open your plan</Link>}>
        {briefing.error ? (
          <p className="text-sm text-amber-800">{briefing.error}</p>
        ) : !week ? (
          <p className={QUIET}>{BRIEFING_LOADING}</p>
        ) : (
          <>
            {week.unread.map((u) => <p key={u.source} className="mb-2 text-sm text-amber-800">{u.words}</p>)}
            {!first ? (
              <p className={QUIET} data-home-recommend-none>{week.unread.length ? RECOMMENDATIONS_NONE_PARTIAL : RECOMMENDATIONS_NONE}</p>
            ) : (
              <div data-home-recommend={first.id}>
                <p className="text-sm font-semibold"><Pill product={first.product === "ida" ? null : first.product} />{first.title}</p>
                <p className="mt-1 text-sm text-gray-600">{first.why}</p>
                {first.partial && <p className="mt-1 text-xs text-amber-800" data-home-recommend-partial>{RECOMMENDATION_PARTIAL}</p>}
                {handoffNote && <p className="mt-1 text-xs text-gray-600" data-home-recommend-handoffs>{handoffNote}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Link to={first.route} className="inline-flex min-h-[40px] items-center rounded-md bg-[#8B3DFF] px-3 text-sm font-medium text-white hover:opacity-90" data-home-recommend-review>Review recommendation</Link>
                  <button type="button" className={`${LINK} min-h-[40px]`} onClick={() => { noteRecommendation(first); openAskArgus({ newChat: true, message: whyQuestion(first.title) }); }} data-home-recommend-why>Ask IDA why</button>
                </div>
                {moreRecs.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-gray-100 pt-3" data-home-recommend-more>
                    {moreRecs.slice(0, MORE_RECOMMENDATIONS_MAX).map((rec) => (
                      <li key={rec.id}>
                        <Link className={LINK} to={rec.route}>{rec.title}</Link>
                        {rec.partial && <span className="ml-2 text-xs text-amber-800">(there may be more: a source could not be read)</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </Card>

      <Card id="team" title="Team briefing" footer={<p className="text-xs text-gray-500">{week ? `Week of ${week.week.label}` : briefing.error ? "This week's numbers could not be read." : BRIEFING_LOADING}</p>}>
        {!teamRead ? (briefing.error && team.error ? <p className="text-sm text-amber-800">{team.error}</p> : teamWaiting) : managers.length === 0 ? (
          <p className={QUIET}>{TEAM_BRIEFING_EMPTY}</p>
        ) : (
          <div className="space-y-3 [container-type:inline-size]">
            {managers.map((m) => (
              // One row when the card is wide enough, else one column (Codex grade r7); long words wrap.
              <Link key={m.agent} to={agentRoute(m.agent)} className="flex flex-col items-start gap-1 rounded-md hover:bg-gray-50 [@container(min-width:320px)]:flex-row [@container(min-width:320px)]:justify-between [@container(min-width:320px)]:gap-3">
                <span className="w-full min-w-0 break-words [@container(min-width:320px)]:w-auto [@container(min-width:320px)]:flex-1">
                  <span className="block"><Pill product={m.agent} /></span>
                  <span className="text-sm text-gray-700">{m.line}</span>
                  {m.week && <span className="mt-0.5 block text-xs text-gray-600" data-home-team-week={m.agent}>{m.week}</span>}
                </span>
                <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${STATUS_LOOK[m.status]}`}>{m.status}</span>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Card id="today" title="Today" footer={<Link className={LINK} to={homeTabHref("calendar")}>Open Calendar</Link>}>
        {calendar.error ? (
          <p className="text-sm text-amber-800">{calendar.error}</p>
        ) : today === null ? (
          <p className={QUIET}>Loading your calendar…</p>
        ) : today.shown.length === 0 ? (
          <p className={QUIET}>{CALENDAR_EMPTY}</p>
        ) : (
          <div className="space-y-3">
            {today.shown.map((e) => (
              <div key={e.id} className="min-w-0">
                <p className="text-sm font-medium">{e.all_day ? "All day" : clockOf(e.start)} · {e.title}</p>
                <p className="mt-1 text-xs text-gray-600">
                  <span className="mr-2 rounded-full bg-gray-100 px-2 py-0.5">{sourceWords(e.source)}</span>
                  {e.status || "Scheduled"}
                </p>
              </div>
            ))}
            {today.more > 0 && <p className="text-xs text-gray-500">+{today.more} more</p>}
          </div>
        )}
      </Card>

      <Card
        id="standing-work"
        title="IDA is doing for you"
        wide
        footer={doing.length > WORK_CARDS_MAX ? <Link className={LINK} to={scheduledHref}>See all {doing.length} in Work</Link> : undefined}
      >
        {team.jobs === null ? teamWaiting : doing.length === 0 ? (
          <p className={QUIET}>{STANDING_WORK_EMPTY} <Link className={LINK} to={AGENTS_OVERVIEW_ROUTE}>Switch roles on in Settings › Agents</Link></p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {doing.slice(0, WORK_CARDS_MAX).map(({ job, agent, schedule, next }) => (
              <div key={job.job_key} className="rounded-lg border border-gray-100 p-3">
                <p className="text-sm font-semibold">{job.display_name}</p>
                <p className="mt-1 text-xs text-gray-600"><Pill product={agent} />{schedule}{next ? ` · Next ${next}` : ""}</p>
                {planHeld(agent) && <p className="mt-1 text-xs text-amber-800" data-home-doing-held={agent}>{planHeld(agent)}</p>}
                <Link className={`${LINK} mt-3 inline-block`} to={scheduledHref}>Open in Work</Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
