// WorkTab - Home > Work (build step 3, HOME_TEAM; Codex wrote it from its approved mockup work(), Brandon 12 Dec 2026:
// "otherwise the mockup is approved and ready to code"). Needs your OK = the existing Needs you list (answers go
// through each item's own route); Scheduled = the team's roles (GET /me/team/jobs); Done = the existing Documents
// list with its Preview pane. Nothing is redrawn; ?chip= picks the pane.
import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useHomeNeeds } from "../../hooks/useHomeNeeds";
import { useHomeTeamJobs } from "../../hooks/useHomeTeamJobs";
import { useOpenChat } from "../../hooks/useOpenChat";
import { homeTabHref, workChipFrom, WORK_CHIPS } from "../../lib/homeTabs";
import { scheduledRows } from "../../lib/homeWork";
import { agentRoute, AGENTS_OVERVIEW_ROUTE } from "../../lib/team";
import { IDA_ACCENT } from "../ida/IdaParts";
import { NEEDS_AMBER, NeedsPageView } from "../ida/IdaNeedsYou";
import { ChatPaneColumn, ChatPaneProvider, PaneShowButton, usePaneColumns } from "../ida/ChatPane";
import { DOCS_LIST_KEY } from "../../lib/chatDocuments";
import { IdaDocumentsView } from "../ida/IdaDocuments";
import { PRODUCT_COLORS } from "../../config/productTheme";

// The Needs you list's filters keep Home's own address (?home=work&chip=needs&from=...).
const WORK_NEEDS_PARAMS = Object.freeze({ home: "work", chip: "needs" });

export function WorkTab() {
  const needs = useHomeNeeds();
  const { jobs, error } = useHomeTeamJobs();
  const openChat = useOpenChat();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const chip = workChipFrom(searchParams.get("chip"));
  const count = needs.state.counts.all;
  // Opening Needs your OK reads the list again, as Ask IDA's own Needs you does (clicked 12 Dec: a card asked a moment
  // ago in a chat was not in the list until the page was reloaded).
  useEffect(() => { if (chip === "needs") needs.refresh(0); }, [chip]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = scheduledRows(jobs ?? []);

  const header = chip === "needs"
    ? "Needs your OK"
    : chip === "scheduled"
      ? "Scheduled"
      : "Done";
  const description = chip === "needs"
    ? "Review the work waiting for your decision."
    : chip === "scheduled"
      ? "Standing work from your team's roles."
      : "Documents from all your chats.";

  return (
    <section className="flex flex-col gap-4">
      <header>
        <p className="text-xs font-medium text-gray-500">Home · Work</p>
        <h2 className="mt-1 text-2xl font-semibold">{header}</h2>
        <p className="mt-1 text-sm text-gray-600">{description}</p>
      </header>

      <nav aria-label="Work views" className="flex flex-wrap gap-2" data-home-work-chips>
        {WORK_CHIPS.map(item => {
          const selected = chip === item.id;
          return (
            <Link
              key={item.id}
              to={homeTabHref("work", { chip: item.id })}
              aria-current={selected ? "page" : undefined}
              data-home-work-chip={item.id}
              className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium"
              style={{
                borderColor: selected ? IDA_ACCENT : "#D1D5DB",
                color: selected ? IDA_ACCENT : undefined,
              }}
            >
              {item.label}
              {item.id === "needs" && count > 0 && (
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-semibold"
                  style={{ color: NEEDS_AMBER, backgroundColor: "#FEF3C7" }}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {chip === "needs" && (
        <div className="md:h-[70vh] md:min-h-0">
          <NeedsPageView
            needs={needs}
            onOpenChat={openChat}
            onBack={() => navigate(homeTabHref("overview"))}
            baseParams={WORK_NEEDS_PARAMS}
            backLabel="Back to Overview"
          />
        </div>
      )}

      {chip === "scheduled" && (
        <section className="iadm-card">
          <div className="iadm-card-body">
            {error ? (
              <p className="text-sm text-amber-800">{error}</p>
            ) : jobs === null ? (
              <p className="text-sm text-gray-600">Loading your team's roles…</p>
            ) : rows.length === 0 ? (
              <p className="text-sm text-gray-600">
                No roles on your team yet.{" "}
                <Link className="font-medium" style={{ color: IDA_ACCENT }} to={AGENTS_OVERVIEW_ROUTE}>
                  Set up your team
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-gray-200">
                {rows.map(({ job, agent, schedule, next, modeWords, enabled }) => (
                  <li
                    key={job.job_key}
                    data-home-work-row={job.job_key}
                    className="py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="rounded-full px-2 py-1 text-xs font-semibold"
                            style={{ color: PRODUCT_COLORS[agent], backgroundColor: `${PRODUCT_COLORS[agent]}18` }}
                          >
                            {agent.toUpperCase()}
                          </span>
                          <h3 className="font-semibold">{job.display_name}</h3>
                          <span className={`rounded-full px-2 py-1 text-xs font-medium ${enabled ? "bg-emerald-50 text-emerald-800" : "bg-gray-100 text-gray-700"}`}>
                            {enabled ? "On" : "Off"}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm text-gray-700" title={job.description_plain}>
                          {job.description_plain}
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                          {schedule}{next ? ` · Next ${next}` : ""}
                        </p>
                        <p className="mt-1 text-sm text-gray-600">{modeWords}</p>
                        {job.problem?.trim() && (
                          <p className="mt-2 text-sm text-amber-800">{job.problem}</p>
                        )}
                      </div>
                      <Link
                        to={agentRoute(agent, null, job.job_key)}
                        data-home-work-open-role
                        className="shrink-0 text-sm font-medium"
                        style={{ color: IDA_ACCENT }}
                      >
                        Open role
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="px-5 pb-5 text-sm text-gray-500">
            Work you ask for in Ask IDA shows under Needs your OK when it is ready for you.
          </p>
        </section>
      )}

      {chip === "done" && (
        <ChatPaneProvider chatKey={DOCS_LIST_KEY}>
          <DoneBody onBack={() => navigate(homeTabHref("overview"))} />
        </ChatPaneProvider>
      )}
    </section>
  );
}

/** Done: the Documents list and, beside it on md+, the pane its Preview opens in (one column while the pane is hidden,
 *  with Show the panel to bring it back; clicked 12 Dec: after Hide there was no way back). */
function DoneBody({ onBack }: { onBack: () => void }) {
  const paneShown = usePaneColumns() !== "hidden";
  return (
    <div className="iadm-card md:h-[70vh] md:min-h-0" data-home-work-done>
      <div className="iadm-card-body flex h-full min-h-0 flex-col gap-2">
        <div className="flex justify-end"><PaneShowButton /></div>
        <div className={`grid min-h-0 flex-1 gap-4 md:h-full ${paneShown ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
          <IdaDocumentsView onBack={onBack} backLabel="Back to Overview" />
          <ChatPaneColumn how={<p className="px-3 py-2 text-[12.5px] text-slate-600" data-home-work-how>How IDA made a piece shows beside its chat in Ask IDA: open the chat from Needs your OK, or ask IDA about it.</p>} />
        </div>
      </div>
    </div>
  );
}
