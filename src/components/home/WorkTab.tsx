// components/home/WorkTab.tsx - Home > Work (Home redesign, behind HOME_TEAM; the mockup Brandon approved 12 Dec 2026).
// Rewritten by Claude 12 Dec 2026 (Brandon: only Claude writes IDA code).
//
// Three views, picked by ?chip= (lib/homeTabs.ts): Needs your OK = Ask IDA's own Needs you list (each answer goes through
// its item's own route), Scheduled = the team's live roles (GET /me/team/jobs, lib/homeWork.ts), Done = Ask IDA's
// Documents list with its Preview pane. Nothing here redraws those screens; it hosts them.
import { useAgentPlanHeld } from "../../hooks/useAgentPlanHeld";
import { useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { useHomeNeeds } from "../../hooks/useHomeNeeds";
import { useHomeTeamJobs } from "../../hooks/useHomeTeamJobs";
import { useOpenChat } from "../../hooks/useOpenChat";
import { DOCS_LIST_KEY } from "../../lib/chatDocuments";
import { WORK_CHIPS, homeTabHref, workChipFrom, type WorkChip } from "../../lib/homeTabs";
import { scheduledRows, type ScheduledRow } from "../../lib/homeWork";
import { AGENTS_OVERVIEW_ROUTE, agentRoute } from "../../lib/team";
import { ChatPaneColumn, ChatPaneProvider, PaneShowButton, usePaneColumns } from "../ida/ChatPane";
import { IdaDocumentsView } from "../ida/IdaDocuments";
import { NEEDS_AMBER, NeedsPageView, needsCountLabel, needsCountText } from "../ida/IdaNeedsYou";
import { IDA_ACCENT } from "../ida/IdaParts";
import { IDA_AGENTS_ROUTE } from "../../lib/idaSettings";

/** The Needs you list's own filters write beside Home's address words (?home=work&chip=needs&from=...). */
const NEEDS_ADDRESS = Object.freeze({ home: "work", chip: "needs" });
const BACK_TO_OVERVIEW = "Back to Overview";

const HEADINGS: Record<WorkChip, { title: string; line: string }> = {
  needs: { title: "Needs your OK", line: "Review the work waiting for your decision." },
  scheduled: { title: "Scheduled", line: "Standing work from your team's roles." },
  done: { title: "Done", line: "Documents from all your chats." },
};

export function WorkTab() {
  const needs = useHomeNeeds();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const chip = workChipFrom(params.get("chip"));
  const toOverview = () => navigate(homeTabHref("overview"));

  // Opening Needs your OK reads the list again, as Ask IDA's own Needs you does (clicked 12 Dec: a card asked a moment
  // ago in a chat was missing until the page was reloaded).
  // Only a change of view asks again: refresh's identity follows the list's readers, so it is read through a ref.
  const refresh = useRef(needs.refresh);
  refresh.current = needs.refresh;
  useEffect(() => { if (chip === "needs") refresh.current(0); }, [chip]);

  return (
    <section className="flex flex-col gap-4">
      <header>
        <p className="text-xs font-medium text-gray-500">Home · Work</p>
        <h2 className="mt-1 text-2xl font-semibold">{HEADINGS[chip].title}</h2>
        <p className="mt-1 text-sm text-gray-600">{HEADINGS[chip].line}</p>
      </header>
      <WorkChips chip={chip} waiting={needs.state.counts.all} incomplete={needs.state.failures.length > 0} />
      {chip === "needs" && <NeedsView needs={needs} onBack={toOverview} />}
      {chip === "scheduled" && <ScheduledView />}
      {chip === "done" && (
        <ChatPaneProvider chatKey={DOCS_LIST_KEY}>
          <DoneView onBack={toOverview} />
        </ChatPaneProvider>
      )}
    </section>
  );
}

/** The three views as chips; Needs your OK carries its count in amber. */
function WorkChips({ chip, waiting, incomplete = false }: { chip: WorkChip; waiting: number; incomplete?: boolean }) {
  return (
    <nav aria-label="Work views" className="flex flex-wrap gap-2" data-home-work-chips>
      {WORK_CHIPS.map(({ id, label }) => {
        const on = id === chip;
        return (
          <Link
            key={id}
            to={homeTabHref("work", { chip: id })}
            aria-current={on ? "page" : undefined}
            aria-label={id === "needs" && (waiting > 0 || incomplete) ? `${label}, ${needsCountLabel(waiting, incomplete)}` : undefined}
            data-home-work-chip={id}
            className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium"
            style={on ? { borderColor: IDA_ACCENT, color: IDA_ACCENT } : { borderColor: "#D1D5DB" }}
          >
            {label}
            {id === "needs" && (waiting > 0 || incomplete) && (
              <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: NEEDS_AMBER, backgroundColor: "#FEF3C7" }} aria-hidden title={incomplete ? needsCountLabel(waiting, true) : undefined}>{needsCountText(waiting, incomplete)}</span>
            )}
          </Link>
        );
      })}
      {/* The list's own Agents button moved here as a link, so it does not read as a filter (filter design approved 13 Dec 2026). */}
      <Link to={IDA_AGENTS_ROUTE} className="ml-auto inline-flex min-h-[40px] items-center px-1 text-sm font-semibold underline" style={{ color: IDA_ACCENT }} data-home-manage-agents>Manage agents ›</Link>
    </nav>
  );
}

function NeedsView({ needs, onBack }: { needs: ReturnType<typeof useHomeNeeds>; onBack: () => void }) {
  const openChat = useOpenChat();
  return (
    // A flex column, so the list (flex-1, overflow-y-auto) keeps inside the pane: without it the cards ran past the 70vh
    // box and the page footer was drawn over them (UAT click 13 Dec 2026, Cedar Lane > Home > Work).
    <div className="md:flex md:h-[70vh] md:min-h-0 md:flex-col" data-home-work-needs>
      <NeedsPageView needs={needs} onOpenChat={openChat} onBack={onBack} baseParams={NEEDS_ADDRESS} backLabel={BACK_TO_OVERVIEW} head={false} />
    </div>
  );
}

function ScheduledView() {
  const { jobs, error } = useHomeTeamJobs();
  const planHeld = useAgentPlanHeld();
  const rows = jobs ? scheduledRows(jobs) : [];
  let body;
  if (error) body = <p className="text-sm text-amber-800">{error}</p>;
  else if (jobs === null) body = <p className="text-sm text-gray-600">Loading your team's roles…</p>;
  else if (rows.length === 0) {
    body = (
      <p className="text-sm text-gray-600">
        No roles on your team yet.{" "}
        <Link className="font-medium" style={{ color: IDA_ACCENT }} to={AGENTS_OVERVIEW_ROUTE}>Set up your team</Link>
      </p>
    );
  } else {
    body = <ul className="divide-y divide-gray-200">{rows.map((row) => <RoleRow key={row.job.job_key} row={row} held={row.enabled ? planHeld(row.agent) : null} />)}</ul>;
  }
  return (
    <section className="iadm-card">
      <div className="iadm-card-body">{body}</div>
      <p className="px-5 pb-5 text-sm text-gray-500">Work you ask for in Ask IDA shows under Needs your OK when it is ready for you.</p>
    </section>
  );
}

/** One role: its manager, name, on/off, what it does, when it runs, how it acts, any problem, and Open role. */
function RoleRow({ row: { job, agent, schedule, next, modeWords, enabled }, held }: { row: ScheduledRow; held: string | null }) {
  const colour = PRODUCT_COLORS[agent];
  const problem = job.problem?.trim();
  return (
    <li className="py-4 first:pt-0 last:pb-0" data-home-work-row={job.job_key}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full px-2 py-1 text-xs font-semibold" style={{ color: colour, backgroundColor: `${colour}18` }}>{agent.toUpperCase()}</span>
            <h3 className="font-semibold">{job.display_name}</h3>
            {/* On, but its plan holds it: "Waiting", with the agent page's words below (UAT click 13 Dec 2026). */}
            <span className={`rounded-full px-2 py-1 text-xs font-medium ${enabled ? (held ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800") : "bg-gray-100 text-gray-700"}`}>{enabled ? (held ? "Waiting" : "On") : "Off"}</span>
          </div>
          <p className="mt-1 truncate text-sm text-gray-700" title={job.description_plain}>{job.description_plain}</p>
          <p className="mt-2 text-sm text-gray-600">{schedule}{next ? ` · Next ${next}` : ""}</p>
          <p className="mt-1 text-sm text-gray-600">{modeWords}</p>
          {held && <p className="mt-2 text-sm text-amber-800" data-home-work-held={agent}>{held}</p>}
          {problem && <p className="mt-2 text-sm text-amber-800">{problem}</p>}
        </div>
        <Link to={agentRoute(agent, null, job.job_key)} className="shrink-0 text-sm font-medium" style={{ color: IDA_ACCENT }} data-home-work-open-role>Open role</Link>
      </div>
    </li>
  );
}

/** Done: the Documents list and, beside it on md+, the pane its Preview opens in. While the pane is hidden the list
 *  takes the width and Show the panel brings it back (clicked 12 Dec: after Hide there was no way back). */
function DoneView({ onBack }: { onBack: () => void }) {
  const paneOpen = usePaneColumns() !== "hidden";
  return (
    <div className="iadm-card md:h-[70vh] md:min-h-0" data-home-work-done>
      <div className="iadm-card-body flex h-full min-h-0 flex-col gap-2">
        <div className="flex justify-end"><PaneShowButton /></div>
        <div className={`grid min-h-0 flex-1 gap-4 md:h-full${paneOpen ? " md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
          <IdaDocumentsView onBack={onBack} backLabel={BACK_TO_OVERVIEW} />
          <ChatPaneColumn
            how={<p className="px-3 py-2 text-[12.5px] text-slate-600" data-home-work-how>How IDA made a piece shows beside its chat in Ask IDA: open the chat from Needs your OK, or ask IDA about it.</p>}
          />
        </div>
      </div>
    </div>
  );
}
