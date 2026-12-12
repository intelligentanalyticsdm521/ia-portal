// IdaSettingsPage - Settings > IDA (Brandon, 11 Nov 2026, approved mockup
// walks/MOCKUP_IDA_SETTINGS_2026-11-11.html; "IDA's helpers" is "Agents").
// 12 Nov 2026 (Brandon failed the 14-row menu and five tabs: "way to big ... think simple"; approved
// walks/MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11.html): five pages, each its own row in the Settings
// menu, no tab strip; the menu row is the page. The agents' jobs are cards on the Agents page.
// /app/services/argus_settings?view=ida&tab=do|agents|about|usage|log
//
//   What IDA may do       every agent's actions, grouped by product and area (lib/idaSettings.ts
//                         idaBlocks over GET /argus/do/permissions). Always / Ask first / Never on
//                         a live line; a limit box where Always needs one; Coming lines have no switch.
//                         PUT /argus/do/permissions/:kind when a choice is made. The server holds the
//                         same rules (LUMEN kinds.js): Coming answers 409, a guarded line is never Always.
//   Agents                the brief card, then a card per platform agent with its jobs inside
//                         (GET /me/team; each job opens its unchanged role page), each job's
//                         Needs you count (the same read as the menu's)
//   How IDA works for you the plan, how she talks, what she can see
//   Usage and limits      this month's meter (oliver-api /argus/credits/balance) and the rule at 100%
//   What IDA did          GET /argus/do/actions
//   Connect your AI       (16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html) the connector address,
//                         the three apps' steps, Connected apps with Disconnect, and the rules link
//                         (ConnectYourAiView); its menu row shows only where the switch is on.
//
// All the words live in lib/idaSettings.ts and lib/argusDo.ts (pure), so the tests read what the page says.
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { CheckCircle2, ChevronLeft, ChevronRight, Circle } from "lucide-react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { acquireApiToken } from "../../lib/msalToken";
import { getBusinessProfile, type BusinessProfileFields } from "../../lib/platformApi";
import { featuresOf } from "../../lib/entitlements";
import { briefEssentials } from "../../lib/businessProfileForm";
import { TONE, productColor } from "../../config/productTheme";
import { IDA_ACCENT } from "../../components/ida/IdaParts";
import { useNeedsYou } from "../../hooks/useNeedsYou";
import { useArgusDoApi, useArgusDoEnabled, useIdaBasicOnly } from "../../hooks/useArgusDo";
import { useTeamApi } from "../../hooks/useTeam";
import { useCredits } from "../../hooks/useCredits";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { DO_OFF_WORDS, doFailure, type ArgusDoApi } from "../../lib/argusDo";
import { IdaPermissionsView } from "./IdaPermissionsView";
import { IadmModal } from "../../components/IadmModal";
import { DataTable, type Column } from "../../components/oliver/ui/DataTable";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { ConnectYourAiView } from "./ConnectYourAiView";
import { useConnectAiSwitch, useConnectedAiApi } from "../../hooks/useConnectYourAi";
import { BRAND } from "../../config/brand";
import { usePreference } from "../../prefs/preferencesContext";
import { SMALL_CHAT_HELP, SMALL_CHAT_LABEL, SMALL_CHAT_TITLE } from "../../lib/askIda";
import { IdaLearningRow } from "../../components/ida/IdaLearningPanel";
import { VoiceCalibration, BRAND_VOICE_ROUTE } from "../../components/ida/VoiceCalibration";
import {
  AGENTS_PAGE_INTRO, BRIEF_LINE, BRIEF_OPEN_WORDS, BRIEF_TITLE, COMING_WORDS, HISTORY_EMPTY_WORDS, IDA_AGENTS, IDA_AGENT_LINE, IDA_AGENT_NAME,
  IDA_PLAN_WORDS, IDA_PRODUCT_NAME, IDA_SEES_WORDS, IDA_SETTINGS_CRUMB, IDA_TALKS_WORDS, IDA_VOICE_WORDS, IN_ASK_IDA_WORDS,
  NO_JOBS_WORDS, USAGE_FREE_WORDS, USAGE_FULL_RULE, idaPageLabel, idaTabFrom, jobsWords, readHistory, whenWords,
  historyWords, readHistoryPage, historyQueryFor, historyFiltering, NO_IDA_HISTORY_FILTER, HISTORY_NONE_WORDS, HISTORY_END_WORDS,
  type IdaAgent, type IdaHistoryFilter, type IdaHistoryRow, type IdaTab,
} from "../../lib/idaSettings";
import { AGENT_FEATURE_KEY, YOUR_BUSINESS_ROUTE, agentOfJobView, agentRow, roleCards, waitingByJob, type AgentKey, type JobView, type NeedsSource, type TeamEmployee } from "../../lib/team";
import { ROLE_NAV, roleNavOf, roleNavRoute } from "../../lib/agentNav";
import { CHAT_ROLE_KEY } from "../../lib/askArgus";
import { IDA_MANAGERS_ENABLED } from "../../config/featureFlags";
import { BUSINESS_PLAN_ROUTE, BP_WORDS } from "../../lib/businessPlan";
import { BUSINESS_PLAN_NAMES } from "../../lib/managerNames";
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
    <section className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3.5" data-brief-card>
      <h3 className="text-sm font-bold text-slate-900">{BRIEF_TITLE}</h3>
      <p className="text-xs text-slate-600">{BRIEF_LINE}</p>
      <Link to={YOUR_BUSINESS_ROUTE} className="self-start rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50" data-brief-open>{BRIEF_OPEN_WORDS}</Link>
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

/** The products whose waiting items are each job's Needs you count (the menu reads the same: SubNav NEED_SOURCES). */
const NEED_SOURCES: NeedsSource[] = ["arion", "spark", "oliver"];

/**
 * Agents (12 Nov 2026, the approved simple mockup): the brief card, then one card per platform
 * agent: what it does, switched on or not, "N jobs, M on", and its jobs, each with its Needs you
 * count and On / Off / Coming / In Ask IDA; what a job does is its tooltip here and the line under
 * its page's title (the old table's Does column). A job opens its page (the role page, unchanged), and
 * the menu's Agents row stays lit there. A job with no page of its own yet (STELLA's) is listed
 * without a link.
 */
function IdaAgentsPage() {
  const team = useTeamApi();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const features = featuresOf(payload);
  const needs = useNeedsYou(NEED_SOURCES);
  const counts: Record<string, number> = needs.loading ? {} : waitingByJob(needs.rows, ROLE_NAV.map((r) => r.role));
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
      <p className="text-sm text-slate-600">{AGENTS_PAGE_INTRO}</p>
      <BriefCard />
      {/* The IDA Business Manager's own card (the Strategic Business Plan, approved 17 Nov 2026, scope row 14): IDA's
          manager over the four, so it sits above the platform agents; behind VITE_IDA_MANAGERS like the managers. */}
      {IDA_MANAGERS_ENABLED && (
        <section className="flex min-w-0 flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3" data-ida-agent="ida" data-manager-card="ida" data-tour="ida-business-manager-card">
          <span className="flex items-center">
            <span className="mr-2 inline-block h-3 w-3 flex-none rounded-sm" style={{ background: IDA_ACCENT }} aria-hidden />
            <b className="text-slate-900">{BUSINESS_PLAN_NAMES.name}</b>
          </span>
          <p className="text-xs text-slate-600">{BP_WORDS.agentsLine}</p>
          <p className="text-[13px] text-slate-700">{BP_WORDS.agentsCard}</p>
          <div><Link to={BUSINESS_PLAN_ROUTE} className="inline-block rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-[12.5px] font-semibold text-white" data-manager-plan-link>{BP_WORDS.agentsOpen}</Link></div>
        </section>
      )}
      {failed && <p className="text-xs text-rose-700" role="alert">We couldn&rsquo;t read which jobs are on just now. The list below is every job.</p>}
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {IDA_AGENTS.map((a: IdaAgent) => {
          const cards = a === "forge" ? [] : roleCards(a as AgentKey, (jobs || []).filter((j) => agentOfJobView(j) === a));
          // Whether the agent is switched on (the same answer the old Agents Overview read). FORGE has no switch yet.
          const sw = a === "forge" ? null : agentSwitchOn(a as AgentKey, payload?.agents?.[a] || features?.[AGENT_FEATURE_KEY[a as AgentKey]] || null, payload?.products || null, agentRow(a as AgentKey, listed)?.on_team?.yes ?? null);
          const rows = cards.map((c) => {
            const isOn = c.jobs.some((j) => j.enabled === true);
            // A role with no live job (not built yet) is Coming; Research works inside Ask IDA.
            const built = c.jobs.some((j) => j.state === "live");
            // Nothing is said until the jobs are read (an unread list is not "Coming").
            const status = jobs === null ? "" : c.key === CHAT_ROLE_KEY ? IN_ASK_IDA_WORDS : c.soon || !built ? COMING_WORDS : isOn ? "On" : "Off";
            return { c, status, need: counts[c.key] || 0, page: roleNavOf(c.key) };
          });
          return (
            <section key={a} className="flex min-w-0 flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3" data-ida-agent={a}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center">
                  <span className="mr-2 inline-block h-3 w-3 flex-none rounded-sm" style={{ background: productColor(a) }} aria-hidden />
                  <b className="text-slate-900">{IDA_AGENT_NAME[a]}</b>
                </span>
                {sw && SWITCH_WORDS[sw.state] && <span className="text-[11px] font-semibold text-slate-600" data-agent-state={sw.state}>{SWITCH_WORDS[sw.state]}</span>}
              </div>
              <p className="text-xs text-slate-600">{IDA_AGENT_LINE[a]}</p>
              {cards.length === 0 ? (
                <p className="text-xs text-slate-500" data-ida-no-jobs>{NO_JOBS_WORDS}</p>
              ) : (
                <>
                  {jobs !== null && <p className="text-xs text-slate-500" data-ida-agent-jobs>{jobsWords(cards.length, rows.filter((r) => r.status === "On").length)}</p>}
                  <ul className="flex flex-col border-t border-slate-200">
                    {rows.map(({ c, status, need, page }) => {
                      const inner = (
                        <>
                          <span className="min-w-0">{c.name}</span>
                          <span className="flex flex-none items-center gap-1.5">
                            {need > 0 && <span className="min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-bold leading-5 text-white" style={{ background: IDA_ACCENT }} data-ida-job-need={c.key} aria-label={`${need} need you`}>{need}</span>}
                            {status && <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${status === "On" ? "border-emerald-600 text-emerald-700" : "border-slate-400 text-slate-600"}`} data-ida-job-status={status}>{status}</span>}
                            {page && <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden />}
                          </span>
                        </>
                      );
                      return (
                        <li key={c.key} className="border-b border-slate-200 last:border-b-0" data-ida-job={c.key}>
                          {page ? (
                            <Link to={roleNavRoute(page)} title={c.line} className="flex items-center justify-between gap-2 px-0.5 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50" aria-label={`${IDA_AGENT_NAME[a]} ${c.name}${status ? `, ${status}` : ""}${need > 0 ? `, ${need} need you` : ""}`}>{inner}</Link>
                          ) : (
                            <div title={c.line} className="flex items-center justify-between gap-2 px-0.5 py-2 text-sm font-semibold text-slate-500">{inner}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

// -- How IDA works for you, Usage and limits, What IDA did -------------------------------------------

function IdaAboutPage() {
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
      {/* IDA Learning, the one switch (16 Nov 2026): the same switch as Business settings > IDA Learning. */}
      <IdaLearningRow />
      <SmallChatRow />
    </div>
  );
}

/**
 * How Ask IDA opens (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 question 1, 16 Nov 2026): the bubble opens the
 * bigger panel. The small chat as the first step is the parity table's one drop (row 6), which needs
 * Brandon's yes, so a person can keep it here (askIda.smallChatFirst, per person, off by default).
 */
function SmallChatRow() {
  const { value, set, available, error } = usePreference("askIda.smallChatFirst");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const toggle = async () => {
    setBusy(true);
    setSaveError(null);
    try { await set(!value); } catch (e) { setSaveError((e as Error).message || "That did not save."); } finally { setBusy(false); }
  };
  return (
    <section className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4" data-ida-small-chat-setting data-tour="ida-small-chat-setting">
      <div>
        <h3 className="font-semibold text-slate-900">{SMALL_CHAT_TITLE}</h3>
        <p className="mt-1 text-sm text-slate-700">{SMALL_CHAT_HELP}</p>
        {(saveError || error) && <p className={`mt-1 text-xs ${TONE.bad.text}`}>{saveError || error}</p>}
        {!available && !saveError && <p className={`mt-1 text-xs ${TONE.warn.text}`}>This cannot be saved yet on this environment.</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={SMALL_CHAT_LABEL}
        data-pref="askIda.smallChatFirst"
        disabled={busy}
        onClick={() => void toggle()}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 after:absolute after:-top-2 after:-bottom-2 after:left-0 after:right-0 after:content-[''] ${value ? "bg-black" : "bg-gray-300"}`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${value ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
    </section>
  );
}

function IdaUsagePage() {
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

/** What IDA did: one row's words (the same on the table and the phone card). */
const historyWhat = (r: IdaHistoryRow) => historyWords(r);
/** PBP-27 (28 Nov 2026): on a phone the history is DataTable's cards (What IDA did as the title, then When and Allowed by). */
const HISTORY_COLUMNS: Column<IdaHistoryRow>[] = [
  { key: "what", header: "What IDA did", phone: "title", render: (r) => historyWhat(r) },
  { key: "when", header: "When", phone: "line", render: (r) => whenWords(r.at) },
  { key: "allowedBy", header: "Allowed by", phone: "line", render: (r) => r.allowedBy },
];

function IdaHistoryPage({ api, enabled, offWords = null }: { api: Pick<ArgusDoApi, "history"> & { ready?: boolean }; enabled: boolean | null; offWords?: string | null }) {
  const [rows, setRows] = useState<IdaHistoryRow[] | null>(null);
  const [more, setMore] = useState<{ has: boolean; next: string | null }>({ has: false, next: null });
  const [moreBusy, setMoreBusy] = useState(false);
  const [failedCount, setFailedCount] = useState<number | null>(null);
  const [open, setOpen] = useState<IdaHistoryRow | null>(null);
  const { isPhone } = useBreakpoint();
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<IdaHistoryFilter>(NO_IDA_HISTORY_FILTER);
  // The words are asked for once typing pauses; the other filters at once.
  const [asked, setAsked] = useState<IdaHistoryFilter>(NO_IDA_HISTORY_FILTER);
  useEffect(() => {
    const id = window.setTimeout(() => setAsked(filter), filter.text === asked.text ? 0 : 350);
    return () => window.clearTimeout(id);
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (enabled !== true || api.ready === false) return;
    let gone = false;
    api.history(historyQueryFor(asked)).then((b) => {
      if (gone) return;
      const p = readHistoryPage(b);
      setRows(p.rows); setMore({ has: p.hasMore, next: p.next }); setError(null);
      if (p.failed !== null) setFailedCount(p.failed);
    }, (err) => { if (!gone) setError(doFailure(err).words); });
    return () => { gone = true; };
  }, [api, enabled, asked]);
  const loadOlder = () => {
    if (!more.next || moreBusy) return;
    setMoreBusy(true);
    api.history(historyQueryFor(asked, more.next)).then((b) => {
      const p = readHistoryPage(b);
      setRows((cur) => { const have = new Set((cur || []).map((r) => r.id)); return [...(cur || []), ...p.rows.filter((r) => !have.has(r.id))]; });
      setMore({ has: p.hasMore, next: p.next });
    }, (err) => setError(doFailure(err).words)).finally(() => setMoreBusy(false));
  };
  if (enabled === false) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{offWords || DO_OFF_WORDS}</p>;
  if (error) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert">{error}</p>;
  if (!rows) return <p className="text-sm text-slate-500" role="status">Loading...</p>;
  const filtering = historyFiltering(filter);
  if (rows.length === 0 && !filtering && !historyFiltering(asked)) return <p className="text-sm text-slate-600" data-ida-history-empty>{HISTORY_EMPTY_WORDS}</p>;
  const field = "rounded border border-slate-300 px-2 py-1 text-xs text-slate-900";
  return (
    <div className="flex flex-col gap-3" data-ida-history-page>
      <div className="flex flex-wrap items-end gap-2 text-xs" data-ida-history-filter>
        <label className="flex min-w-[10rem] flex-1 flex-col gap-0.5 text-slate-600">Search
          <input type="search" value={filter.text} onChange={(e) => setFilter((f) => ({ ...f, text: e.target.value }))} placeholder="Words or a date, like Nov 6" className={field} data-ida-history-search />
        </label>
        <label className="flex flex-col gap-0.5 text-slate-600">What happened
          <select value={filter.failedOnly ? "failed" : ""} onChange={(e) => setFilter((f) => ({ ...f, failedOnly: e.target.value === "failed" }))} className={field} data-ida-history-status>
            <option value="">All</option>
            <option value="failed">Failed only</option>
          </select>
        </label>
        <label className="flex flex-col gap-0.5 text-slate-600">From day
          <input type="date" value={filter.from} onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value }))} className={field} data-ida-history-from />
        </label>
        <label className="flex flex-col gap-0.5 text-slate-600">To day
          <input type="date" value={filter.to} onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value }))} className={field} data-ida-history-to />
        </label>
        {(failedCount || filter.failedOnly) ? (
          <button type="button" aria-pressed={filter.failedOnly} onClick={() => setFilter((f) => ({ ...f, failedOnly: !f.failedOnly }))} data-ida-history-failed-chip
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter.failedOnly ? "border-rose-700 bg-rose-700 text-white" : "border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100"}`}>
            Failed{failedCount !== null ? ` (${failedCount})` : ""}
          </button>
        ) : null}
        {filtering && <button type="button" onClick={() => setFilter(NO_IDA_HISTORY_FILTER)} className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700" data-ida-history-clear>Clear</button>}
      </div>
      {rows.length === 0 && <p className="text-sm text-slate-600" data-ida-history-none>{HISTORY_NONE_WORDS}</p>}
      {rows.length > 0 && isPhone && <div data-ida-history data-ida-history-cards><DataTable columns={HISTORY_COLUMNS} rows={rows} rowKey={(r) => r.id} onRowClick={(r) => setOpen(r)} /></div>}
      {rows.length > 0 && !isPhone && (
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
                <tr key={r.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" data-ida-history-row role="button" tabIndex={0} aria-label={`Details: ${historyWhat(r)}`}
                  onClick={() => setOpen(r)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(r); } }}>
                  <td className="py-2 pl-3.5 pr-3 whitespace-nowrap text-slate-700">{whenWords(r.at)}</td>
                  <td className="py-2 pr-3 text-slate-900">{historyWhat(r)}</td>
                  <td className="py-2 pr-3 text-[13px] text-slate-600">{r.allowedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 0 && (
        <div className="flex justify-center">
          {more.has ? (
            <button type="button" disabled={moreBusy} onClick={loadOlder} className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50" data-ida-history-older>{moreBusy ? "Loading..." : "Load older"}</button>
          ) : (
            <p className="text-[11px] text-slate-500" data-ida-history-end>{HISTORY_END_WORDS}</p>
          )}
        </div>
      )}
      {open && <HistoryDetail row={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

const STATUS_WORDS: Record<IdaHistoryRow["status"], string> = { done: "Done", undone: "Done, then undone", failed: "Did not work, so nothing was done", not_done: "Not done" };

/** One row's detail pane: what IDA tried, when, the result in plain words, who allowed it, and what to do next on a failure (Codex rest r3). */
function HistoryDetail({ row, onClose }: { row: IdaHistoryRow; onClose: () => void }) {
  const d = row.detail;
  const when = row.at && !Number.isNaN(new Date(row.at).getTime()) ? new Date(row.at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  const product = row.product && row.product !== "ida" ? IDA_PRODUCT_NAME[row.product] : "";
  const lines: Array<[string, string]> = [
    ["What IDA tried", d ? `${d.action}: ${d.target}` : row.what],
    ["When", when],
    ...(product ? [["Product", product] as [string, string]] : []),
    ["What happened", STATUS_WORDS[row.status]],
    ["In plain words", d?.result || historyWords(row)],
    ["Allowed by", row.allowedBy],
  ];
  return (
    <IadmModal open product="argus" size="nav" title="What IDA did" subtitle={when} onClose={onClose}>
      <div className="flex flex-col gap-3 p-1" data-ida-history-detail data-ida-history-detail-status={row.status}>
        <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
          {lines.filter(([, v]) => v).map(([k, v]) => (<div key={k} className="contents"><dt className="text-xs font-semibold text-slate-500">{k}</dt><dd className="text-slate-900" data-ida-detail-line={k}>{v}</dd></div>))}
        </dl>
        {row.status === "failed" && d?.next && (
          <div className={`rounded px-3 py-2 text-sm ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} data-ida-detail-next>
            <b className="block text-xs">What to do next</b>
            {d.next}
            <Link to="/app/services/argus_settings?view=ida&tab=do" className="mt-1 block text-xs font-semibold underline" data-ida-detail-setting>Open What IDA may do</Link>
          </div>
        )}
      </div>
    </IadmModal>
  );
}

// -- Connect your AI ---------------------------------------------------------------------------------

function ConnectYourAiPage({ businessId }: { businessId: string | null }) {
  const sw = useConnectAiSwitch(businessId);
  const api = useConnectedAiApi(businessId);
  return <ConnectYourAiView sw={sw} api={api} platformName={BRAND.platformName} />;
}

// Settings > IDA > Voice (IDA voice phase 2, 10 Dec 2026): the owner's ranked styles and looks, and Re-run. The Brand
// kit's Voice page (voice examples, keywords, avoid list, drift) is unchanged and linked from here.
function IdaVoicePage() {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4" data-ida-voice data-tour="ida-voice">
      <p className="text-sm text-slate-600">
        How IDA writes your posts and blogs, and what your posts look like: you rank short samples and IDA follows your order.
        Your voice examples, keywords and avoid list stay on <Link to={BRAND_VOICE_ROUTE} className="font-semibold underline">Brand kit, Voice</Link>.
      </p>
      <VoiceCalibration home="settings" />
    </section>
  );
}

// -- the page ----------------------------------------------------------------------------------------

export function IdaSettingsPage() {
  const [params] = useSearchParams();
  const tab: IdaTab = idaTabFrom(params.get("tab"));
  const api = useArgusDoApi();
  const businessId = useEffectiveTenantId();
  const enabled = useArgusDoEnabled(businessId);
  // IDA Basic (19 Nov 2026, IDA does work by level): the upgrade sentence in place of "IDA can't do work ... yet".
  const basicOnly = useIdaBasicOnly(businessId);
  // No tab strip (12 Nov 2026): the Settings menu's row is the page, and the page says its name.
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3 p-6" data-ida-settings data-ida-page={tab}>
      <div>
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="text-xs text-slate-500" data-ida-crumb>{IDA_SETTINGS_CRUMB}</p>
        <h1 className="text-xl font-bold text-slate-900">{idaPageLabel(tab)}</h1>
      </div>
      {tab === "do" && <IdaPermissionsView api={api} enabled={enabled} offWords={basicOnly} />}
      {tab === "connect" && <ConnectYourAiPage businessId={businessId} />}
      {tab === "agents" && <IdaAgentsPage />}
      {tab === "about" && <IdaAboutPage />}
      {tab === "voice" && <IdaVoicePage />}
      {tab === "usage" && <IdaUsagePage />}
      {tab === "log" && <IdaHistoryPage api={api} enabled={enabled} offWords={basicOnly} />}
    </div>
  );
}

export default IdaSettingsPage;
