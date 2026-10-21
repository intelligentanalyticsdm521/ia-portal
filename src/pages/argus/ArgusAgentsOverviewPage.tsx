// ArgusAgentsOverviewPage — ARGUS → Agents → Overview (/app/services/argus_agents).
//
// Scope SCOPE_PLATFORM_AGENTS_2026-10-15 §2.5: every agent, bought or not, its
// roles on or off, this week's results and the credits it used; with the
// Brief rework's card (SCOPE_BUSINESS_BRIEF_REWORK §1.5) "Tell your agents
// about the business": the four answers they can't work without, done or not.
// No dashboard: one card per agent, each opening the agent's page.
//
// Data: one load on arrival — GET /me/team (which agents exist and whether the
// product is owned), each agent's roles (GET /me/team/:key, read by the key
// the server knows it by), the three products' runs, the waiting items, this
// month's credits by agent (lib/usagePlan.ts) and the saved Brief. Each part
// that fails says so on its own line; nothing else is held back by it. No
// polling (convention_data_fetching).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { useMsal } from "@azure/msal-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useArionTeam, useTeamApi } from "../../hooks/useTeam";
import { useNeedsYou } from "../../hooks/useNeedsYou";
import { useCredits } from "../../hooks/useCredits";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { acquireApiToken } from "../../lib/msalToken";
import { getBusinessProfile, type BusinessProfileFields } from "../../lib/platformApi";
import { featuresOf } from "../../lib/entitlements";
import { productColor } from "../../config/productTheme";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { briefEssentials } from "../../lib/businessProfileForm";
import { USAGE_PLAN_ROUTE, agentSwitchOn, daysThisMonth, shareWords, usageByAgent, type CreditBalance, type UsageByAction } from "../../lib/usagePlan";
import { CHAT_ROLE_KEY } from "../../lib/askArgus";
import type { AgentRunRow, AgentRunsPayload } from "../../components/agents/types";
import {
  AGENT_FEATURE_KEY, AGENT_KEYS, AGENT_NAME, AGENT_SOURCES, RUNS_PATHS, YOUR_BUSINESS_ROUTE, agentLine,
  agentOfJobView, agentOfRow, agentRoute, agentRow, roleCards, statusOfError, teamLoadWords,
  type JobView, type NeedsSource, type TeamEmployee,
} from "../../lib/team";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function ArgusAgentsOverviewPage() {
  const team = useTeamApi();
  const arion = useArionTeam();
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const credits = useCredits();
  const needs = useNeedsYou(["arion", "spark", "oliver"]);
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const features = featuresOf(payload);
  const { instance } = useMsal();
  const account = useActiveAccount();
  const { active } = useAppState();
  const tenantId = active?.tenant?.tenantId ?? null;

  const [listed, setListed] = useState<TeamEmployee[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [runs, setRuns] = useState<Array<AgentRunRow & { source: NeedsSource }>>([]);
  const [runsFailed, setRunsFailed] = useState(false);
  const [usage, setUsage] = useState<UsageByAction[] | null>(null);
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [usageFailed, setUsageFailed] = useState(false);
  const [brief, setBrief] = useState<BusinessProfileFields | null>(null);
  const [briefFailed, setBriefFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const ready = team.ready && arion.ready && spark.ready && oliver.ready;

  const load = useCallback(async () => {
    setLoading(true);
    const runsFrom = async (s: NeedsSource): Promise<AgentRunRow[]> => {
      let p: AgentRunsPayload | null;
      if (s === "arion") p = await arion.runs();
      else if (s === "spark") p = (await spark.get<{ data: AgentRunsPayload }>(RUNS_PATHS.spark)).data;
      else p = await oliver.get<AgentRunsPayload>(RUNS_PATHS.oliver);
      return p?.rows || [];
    };
    await Promise.all([
      (async () => {
        try {
          const list = (await team.list()).employees || [];
          setListed(list);
          setListError(null);
          // Every agent's roles, read by the key the server knows it by (doors included).
          const settled = await Promise.allSettled(list.map((e) => team.employee(e.employee_key)));
          const all: JobView[] = [];
          settled.forEach((r) => { if (r.status === "fulfilled") all.push(...(r.value.jobs || [])); });
          setJobs(all.filter((j, i) => all.findIndex((x) => x.job_key === j.job_key) === i));
        } catch (err) {
          setListed(null);
          setListError(`We couldn't load your agents. ${teamLoadWords(err)}`);
        }
      })(),
      (async () => {
        const sources: NeedsSource[] = ["arion", "spark", "oliver"];
        const settled = await Promise.allSettled(sources.map((s) => runsFrom(s)));
        const rows: Array<AgentRunRow & { source: NeedsSource }> = [];
        let failed = false;
        settled.forEach((r, i) => {
          if (r.status === "fulfilled") rows.push(...r.value.map((x) => ({ ...x, source: sources[i] })));
          else if (statusOfError(r.reason) !== 403) failed = true;
        });
        setRuns(rows);
        setRunsFailed(failed);
      })(),
      credits.usage(daysThisMonth()).then((u) => { setUsage(u); setUsageFailed(false); }).catch(() => { setUsage(null); setUsageFailed(true); }),
      // The month's pool, so each agent's use is said as its share (customers never see credits).
      credits.balance().then(setBalance).catch(() => setBalance(null)),
      (async () => {
        if (!account || !tenantId) return;
        try {
          const res = await getBusinessProfile({
            baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL,
            bearerToken: await acquireApiToken(instance, account),
            tenantId,
          });
          setBrief(res.profile);
          setBriefFailed(false);
        } catch {
          setBrief(null);
          setBriefFailed(true);
        }
      })(),
    ]);
    setLoading(false);
  }, [team, arion, spark, oliver, credits, account, tenantId, instance]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  const usageSummary = useMemo(() => usageByAgent(usage), [usage]);
  const pool = balance && Number.isFinite(balance.remaining) ? (balance.used_month ?? usageSummary.total) + balance.remaining : null;
  const weekAgo = Date.now() - WEEK_MS;
  const essentials = briefEssentials(brief);

  return (
    <OliverPageWrapper title="Agents" loading={false} error={null}>
      <header className="mb-4">
        <h1 className="text-xl font-bold text-slate-900">Agents</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Each product has an agent, and each agent has roles: one job each. Open an agent to switch its roles on, and to choose
          Ask me first or Automatic.
        </p>
      </header>

      {/* Tell your agents about the business: the four answers they can't work without. */}
      <section className="mb-4 rounded-xl bg-white p-4 ring-1 ring-slate-200" data-brief-card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Tell your agents about the business</h2>
          <Link to={YOUR_BUSINESS_ROUTE} className="text-xs font-semibold text-slate-700 underline">Open Your business</Link>
        </div>
        {briefFailed && <p className="mt-1 text-xs text-rose-700" role="alert">We couldn&rsquo;t read Your business just now.</p>}
        {!briefFailed && (
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {essentials.map((e) => (
              <li key={e.key} className="flex items-center gap-1.5 text-xs">
                {e.done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Circle className="h-3.5 w-3.5 text-amber-600" />}
                <Link to={`${YOUR_BUSINESS_ROUTE}#${e.anchor}`} className="text-slate-800 hover:underline">{e.label}</Link>
                <span className={e.done ? "text-emerald-700" : "text-amber-800"}>{e.done ? "Done" : "Not yet"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {listError && <p className="mb-3 rounded-lg bg-rose-50 px-4 py-2.5 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{listError}</p>}
      {runsFailed && <p className="mb-3 text-xs text-rose-700" role="alert">We couldn&rsquo;t load everything your agents did this week. Try again in a minute.</p>}
      {usageFailed && <p className="mb-3 text-xs text-rose-700" role="alert">We couldn&rsquo;t read this month&rsquo;s usage just now.</p>}
      {loading && <div className="p-6 text-sm text-slate-500">Loading…</div>}

      {!loading && (
        <div className="grid gap-3 md:grid-cols-2" data-agents-overview>
          {AGENT_KEYS.map((a) => {
            const row = agentRow(a, listed);
            const sw = agentSwitchOn(a, payload?.agents?.[a] || features?.[AGENT_FEATURE_KEY[a]] || null, payload?.products || null, row?.on_team?.yes ?? null);
            const cards = roleCards(a, jobs.filter((j) => agentOfJobView(j) === a));
            // Roles that can be switched on today (a planned or locked role is listed, not counted).
            const live = cards.filter((c) => c.jobs.some((j) => j.state === "live"));
            const on = live.filter((c) => c.jobs.some((j) => j.enabled === true)).length;
            const weekRuns = runs.filter((r) => AGENT_SOURCES[a].includes(r.source) && agentOfRow(r) === a && r.started_at && Date.parse(r.started_at) >= weekAgo);
            const drafted = weekRuns.reduce((s, r) => s + (Number(r.drafted) || 0), 0);
            const waiting = needs.rows.filter((r) => agentOfRow(r) === a).length;
            const used = usageSummary.agents.find((u) => u.agent === a)?.credits || 0;
            return (
              <Link
                key={a}
                to={agentRoute(a)}
                className="block rounded-xl border-l-4 bg-white p-4 ring-1 ring-slate-200 hover:ring-slate-300"
                style={{ borderLeftColor: productColor(a) }}
                data-agent-card={a}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-slate-900">{AGENT_NAME[a]}</span>
                  <span className="text-[11px] font-semibold text-slate-600" data-agent-state={sw.state}>
                    {sw.state === "on" ? "Switched on" : sw.state === "included" ? "Included" : sw.state === "trial" ? "On trial" : sw.state === "coming_soon" ? (
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />Coming soon</span>
                    ) : sw.state === "unknown" ? "" : "Not switched on"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{agentLine(a, row)}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {cards.map((c) => {
                    const isOn = c.jobs.some((j) => j.enabled === true);
                    return (
                      <li
                        key={c.key}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${c.soon ? "bg-slate-50 text-slate-500 ring-slate-200" : isOn ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-white text-slate-600 ring-slate-300"}`}
                      >
                        {c.name}: {c.key === CHAT_ROLE_KEY ? "in Ask ARGUS" : c.soon ? "coming soon" : isOn ? "on" : "off"}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-[11px] text-slate-600">
                  {live.length > 0 ? `${on} of ${live.length} role${live.length === 1 ? "" : "s"} on` : "No roles to switch on yet"}
                  {" · "}
                  {weekRuns.length === 0 ? "nothing ran this week" : `ran ${weekRuns.length} time${weekRuns.length === 1 ? "" : "s"} this week${drafted ? `, wrote ${drafted}` : ""}`}
                  {waiting > 0 ? ` · ${waiting} need${waiting === 1 ? "s" : ""} you` : ""}
                  {usage && shareWords(used, pool) ? ` · used ${shareWords(used, pool)} of this month's usage` : ""}
                </p>
                {sw.state !== "on" && sw.state !== "included" && sw.state !== "unknown" && sw.state !== "coming_soon" && (
                  <p className="mt-1 text-[11px] text-slate-500">{sw.words}</p>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <p className="mt-4 text-xs text-slate-500">
        Every role uses your business&rsquo;s AI and agent usage. <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">AI and agent usage</Link>
      </p>
    </OliverPageWrapper>
  );
}


export default ArgusAgentsOverviewPage;
