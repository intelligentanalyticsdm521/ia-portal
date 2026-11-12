// IdaSettingsPage - Settings > IDA (Brandon, 11 Nov 2026, approved mockup
// walks/MOCKUP_IDA_SETTINGS_2026-11-11.html; "IDA's helpers" is "Agents").
// /app/services/argus_settings?view=ida&tab=do|agents|about|usage|log
//
//   What IDA may do       every agent's actions, grouped by product and area (lib/idaSettings.ts
//                         idaBlocks over GET /argus/do/permissions). Always / Ask first / Never on
//                         a live line; a limit box where Always needs one; Coming lines have no switch.
//                         PUT /argus/do/permissions/:kind when a choice is made. The server holds the
//                         same rules (LUMEN kinds.js): Coming answers 409, a guarded line is never Always.
//   Agents                each platform agent with its jobs (GET /me/team, the role pages are unchanged)
//   How IDA works for you the plan, how she talks, what she can see
//   Usage and limits      this month's meter (oliver-api /argus/credits/balance) and the rule at 100%
//   What IDA did          GET /argus/do/actions
//
// All the words live in lib/idaSettings.ts and lib/argusDo.ts (pure), so the tests read what the page says.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, ChevronLeft, Circle } from "lucide-react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { acquireApiToken } from "../../lib/msalToken";
import { getBusinessProfile, type BusinessProfileFields } from "../../lib/platformApi";
import { featuresOf } from "../../lib/entitlements";
import { briefEssentials } from "../../lib/businessProfileForm";
import { TONE, productColor } from "../../config/productTheme";
import { IdaOrb, IDA_ACCENT, IDA_DARK } from "../../components/ida/IdaParts";
import { useArgusDoApi, useArgusDoEnabled } from "../../hooks/useArgusDo";
import { useTeamApi } from "../../hooks/useTeam";
import { useCredits } from "../../hooks/useCredits";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { DO_OFF_WORDS, doFailure, type ArgusDoApi } from "../../lib/argusDo";
import { IdaPermissionsView } from "./IdaPermissionsView";
import {
  AGENTS_TAB_INTRO, COMING_WORDS, HISTORY_EMPTY_WORDS, IDA_AGENTS, IDA_AGENT_LINE, IDA_AGENT_NAME, IDA_PLAN_WORDS,
  IDA_PRODUCT_NAME, IDA_SEES_WORDS, IDA_SETTINGS_CRUMB, IDA_SETTINGS_TITLE, IDA_TABS, IDA_TALKS_WORDS, IDA_VOICE_WORDS,
  NO_JOBS_WORDS, USAGE_FREE_WORDS, USAGE_FULL_RULE, idaTabFrom, idaTabRoute, readHistory, whenWords,
  type IdaAgent, type IdaHistoryRow, type IdaTab,
} from "../../lib/idaSettings";
import { AGENT_FEATURE_KEY, YOUR_BUSINESS_ROUTE, agentOfJobView, agentRow, roleCards, type AgentKey, type JobView, type TeamEmployee } from "../../lib/team";
import { roleNavRoute } from "../../lib/agentNav";
import { CHAT_ROLE_KEY } from "../../lib/askArgus";
import { USAGE_PLAN_ROUTE, agentSwitchOn, hasNoPool, usedPercent, usedWords, type CreditBalance, type UsagePlanAnswer } from "../../lib/usagePlan";

// -- Agents ------------------------------------------------------------------------------------------

/** Tell your agents about the business: the four answers they can't work without (moved from the old Agents Overview). */
function BriefCard() {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const { active } = useAppState();
  const tenantId = active?.tenant?.tenantId ?? null;
  const [brief, setBrief] = useState<BusinessProfileFields | null>(null);
  const [read, setRead] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!account || !tenantId) return;
    let gone = false;
    (async () => {
      try {
        const res = await getBusinessProfile({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: await acquireApiToken(instance, account), tenantId });
        if (!gone) { setBrief(res.profile); setFailed(false); setRead(true); }
      } catch {
        if (!gone) { setBrief(null); setFailed(true); setRead(true); }
      }
    })();
    return () => { gone = true; };
  }, [account, tenantId, instance]);
  const essentials = briefEssentials(brief);
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3.5" data-brief-card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">Tell your agents about the business</h3>
        <Link to={YOUR_BUSINESS_ROUTE} className="text-xs font-semibold text-slate-700 underline">Open Your business</Link>
      </div>
      {failed && <p className="mt-1 text-xs text-rose-700" role="alert">We couldn&rsquo;t read Your business just now.</p>}
      {!read && <p className="mt-1 text-xs text-slate-500" role="status">Loading...</p>}
      {read && !failed && (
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
  );
}

const SWITCH_WORDS: Record<string, string> = { on: "Switched on", included: "Included", trial: "On trial", coming_soon: "Coming soon", off: "Not switched on" };

function IdaAgentsTab() {
  const team = useTeamApi();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const features = featuresOf(payload);
  const [jobs, setJobs] = useState<JobView[] | null>(null);
  const [listed, setListed] = useState<TeamEmployee[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!team.ready) return;
    let gone = false;
    (async () => {
      try {
        const list = (await team.list()).employees || [];
        if (!gone) setListed(list);
        const settled = await Promise.allSettled(list.map((e) => team.employee(e.employee_key)));
        const all: JobView[] = [];
        settled.forEach((r) => { if (r.status === "fulfilled") all.push(...(r.value.jobs || [])); });
        if (!gone) { setJobs(all.filter((j, i) => all.findIndex((x) => x.job_key === j.job_key) === i)); setFailed(false); }
      } catch {
        if (!gone) { setJobs([]); setFailed(true); }
      }
    })();
    return () => { gone = true; };
  }, [team]);

  return (
    <div className="flex flex-col gap-3" data-ida-agents data-tour="ida-agents">
      <p className="text-sm text-slate-600">{AGENTS_TAB_INTRO}</p>
      <BriefCard />
      {failed && <p className="text-xs text-rose-700" role="alert">We couldn&rsquo;t read which jobs are on just now. The list below is every job.</p>}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-[11px] font-semibold text-slate-500">
              <th scope="col" className="py-1.5 pl-3.5 pr-3">Job</th>
              <th scope="col" className="py-1.5 pr-3">Does</th>
              <th scope="col" className="py-1.5 pr-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {IDA_AGENTS.map((a: IdaAgent) => {
              const cards = a === "forge" ? [] : roleCards(a as AgentKey, (jobs || []).filter((j) => agentOfJobView(j) === a));
              // Whether the agent is switched on (the same answer the old Agents Overview read). FORGE has no switch yet.
              const sw = a === "forge" ? null : agentSwitchOn(a as AgentKey, payload?.agents?.[a] || features?.[AGENT_FEATURE_KEY[a as AgentKey]] || null, payload?.products || null, agentRow(a as AgentKey, listed)?.on_team?.yes ?? null);
              return [
                <tr key={a} className="border-t border-slate-200 bg-slate-50" data-ida-agent={a}>
                  <td colSpan={3} className="py-2 pl-3.5 pr-3">
                    <span className="mr-2 inline-block h-3 w-3 rounded-sm align-[-1px]" style={{ background: productColor(a) }} aria-hidden />
                    <b className="text-slate-900">{IDA_AGENT_NAME[a]}</b>
                    <span className="ml-2 text-xs text-slate-600">{IDA_AGENT_LINE[a]}</span>
                    {sw && SWITCH_WORDS[sw.state] && <span className="ml-2 text-[11px] font-semibold text-slate-600" data-agent-state={sw.state}>{SWITCH_WORDS[sw.state]}</span>}
                  </td>
                </tr>,
                ...(cards.length === 0
                  ? [<tr key={`${a}-none`} className="border-t border-slate-100"><td colSpan={3} className="py-2 pl-6 pr-3 text-xs text-slate-500">{NO_JOBS_WORDS}</td></tr>]
                  : cards.map((c) => {
                    const isOn = c.jobs.some((j) => j.enabled === true);
                    // A role with no live job (not built yet) is Coming; Research works inside Ask IDA.
                    const built = c.jobs.some((j) => j.state === "live");
                    // Nothing is said until the jobs are read (an unread list is not "Coming").
                    const status = jobs === null ? "" : c.key === CHAT_ROLE_KEY ? "In Ask IDA" : c.soon || !built ? COMING_WORDS : isOn ? "On" : "Off";
                    return (
                      <tr key={c.key} className="border-t border-slate-100" data-ida-job={c.key}>
                        <td className="py-2 pl-6 pr-3"><Link to={roleNavRoute({ role: c.key })} className="font-semibold text-slate-900 underline-offset-2 hover:underline">{IDA_AGENT_NAME[a]} {c.name}</Link></td>
                        <td className="py-2 pr-3 text-slate-700">{c.line}</td>
                        <td className="py-2 pr-3">
                          {status && <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${status === "On" ? "border-emerald-600 text-emerald-700" : "border-slate-400 text-slate-600"}`} data-ida-job-status={status}>{status}</span>}
                        </td>
                      </tr>
                    );
                  })),
              ];
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// -- How IDA works for you, Usage and limits, What IDA did -------------------------------------------

function IdaAboutTab() {
  return (
    <div className="flex flex-col gap-3" data-ida-about>
      <div className="grid gap-3 md:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">Your IDA plan</h3>
          <p className="text-sm text-slate-700">{IDA_PLAN_WORDS.basic}</p>
          <p className="text-sm text-slate-700">{IDA_PLAN_WORDS.advanced}</p>
          <Link to={USAGE_PLAN_ROUTE} className="text-xs font-semibold text-slate-700 underline">Open AI and agent usage</Link>
        </section>
        <section className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">How IDA talks</h3>
          <p className="text-sm text-slate-700">{IDA_TALKS_WORDS}</p>
          <Link to="/app/services/my_brand_voice" className="text-xs font-semibold text-slate-700 underline">Open Brand kit</Link>
          <p className="text-sm text-slate-500">{IDA_VOICE_WORDS}</p>
        </section>
      </div>
      <section className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">What IDA can see</h3>
        <p className="text-sm text-slate-700">{IDA_SEES_WORDS}</p>
      </section>
    </div>
  );
}

function IdaUsageTab() {
  const credits = useCredits();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const plan = (payload?.usage_plan || null) as UsagePlanAnswer | null;
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!credits.ready) return;
    credits.balance().then((b) => { setBalance(b); setFailed(false); }).catch(() => setFailed(true));
  }, [credits]);
  const pct = usedPercent(balance, plan);
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4" data-ida-usage>
      <h3 className="font-semibold text-slate-900">AI usage this month</h3>
      {!hasNoPool(balance, plan) && pct !== null && (
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="AI usage this month">
          <span className="block h-full" style={{ width: `${pct}%`, background: IDA_ACCENT }} />
        </div>
      )}
      <p className="text-sm text-slate-700" data-ida-usage-words>{failed && !plan ? "We couldn’t read your usage just now." : `${usedWords(balance, plan)}. ${USAGE_FREE_WORDS}`}</p>
      <p className="text-sm text-slate-700">{USAGE_FULL_RULE}</p>
      <Link to={USAGE_PLAN_ROUTE} className="text-xs font-semibold text-slate-700 underline">Open AI and agent usage</Link>
    </section>
  );
}

function IdaHistoryTab({ api, enabled }: { api: Pick<ArgusDoApi, "history"> & { ready?: boolean }; enabled: boolean | null }) {
  const [rows, setRows] = useState<IdaHistoryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (enabled !== true || api.ready === false) return;
    let gone = false;
    api.history().then((b) => { if (!gone) setRows(readHistory(b)); }, (err) => { if (!gone) setError(doFailure(err).words); });
    return () => { gone = true; };
  }, [api, enabled]);
  if (enabled === false) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{DO_OFF_WORDS}</p>;
  if (error) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert">{error}</p>;
  if (!rows) return <p className="text-sm text-slate-500" role="status">Loading...</p>;
  if (rows.length === 0) return <p className="text-sm text-slate-600" data-ida-history-empty>{HISTORY_EMPTY_WORDS}</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white" data-ida-history>
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead>
          <tr className="text-left text-[11px] font-semibold text-slate-500">
            <th scope="col" className="py-1.5 pl-3.5 pr-3">When</th>
            <th scope="col" className="py-1.5 pr-3">What IDA did</th>
            <th scope="col" className="py-1.5 pr-3">Allowed by</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-slate-100" data-ida-history-row>
              <td className="py-2 pl-3.5 pr-3 whitespace-nowrap text-slate-700">{whenWords(r.at)}</td>
              <td className="py-2 pr-3 text-slate-900">{r.what}{r.product && r.product !== "ida" ? ` (${IDA_PRODUCT_NAME[r.product]})` : ""}{r.status === "undone" ? " Undone." : r.status === "failed" ? " Not done." : ""}</td>
              <td className="py-2 pr-3 text-[13px] text-slate-600">{r.allowedBy}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// -- the page ----------------------------------------------------------------------------------------

export function IdaSettingsPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tab: IdaTab = idaTabFrom(params.get("tab"));
  const api = useArgusDoApi();
  const enabled = useArgusDoEnabled(useEffectiveTenantId());
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-6" data-ida-settings>
      <div>
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 text-white" style={{ background: IDA_DARK }}>
          <IdaOrb size={26} glow />
          <h1 className="text-base font-bold">{IDA_SETTINGS_TITLE}</h1>
          <span className="text-sm opacity-75">{IDA_SETTINGS_CRUMB}</span>
        </div>
        <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-white px-3.5 py-2.5" role="tablist" aria-label="IDA settings" data-tour="ida-tabs">
          {IDA_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === tab}
              aria-pressed={t.key === tab}
              onClick={() => navigate(idaTabRoute(t.key), { replace: true })}
              className={`rounded-full border px-3 py-1 text-sm font-semibold ${t.key === tab ? "border-transparent text-white" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`}
              style={t.key === tab ? { background: IDA_DARK } : undefined}
              data-ida-tab={t.key}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 p-4" role="tabpanel">
          {tab === "do" && <IdaPermissionsView api={api} enabled={enabled} />}
          {tab === "agents" && <IdaAgentsTab />}
          {tab === "about" && <IdaAboutTab />}
          {tab === "usage" && <IdaUsageTab />}
          {tab === "log" && <IdaHistoryTab api={api} enabled={enabled} />}
        </div>
      </div>
    </div>
  );
}

export default IdaSettingsPage;
