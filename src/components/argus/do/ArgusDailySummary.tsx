// ArgusDailySummary - Home's "ARGUS, this morning" card (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, approved mockup tab 7), drawn on Home only
// when ARGUS can do work for the business (GET /argus/do/enabled).
//
//   Done yesterday             what ARGUS did, from GET /argus/do/summary?date=<yesterday>
//   Waiting for your OK (n)    each request with Allow, which opens its permission card
//                              right here (Allow once | Always ... | Change something | No)
//                              and "Open Needs you" (Ask IDA v2, 16 Nov 2026: the full chat's list of
//                              everything waiting, MOCKUP_IDA_CHAT_2026-11-16 section 1A)
//   Worth a look               the server's line, written only from the business's data
//   This month: n% of your AI usage.
//
// An answer given here is sent like one in the chat (POST /argus/do/permissions/:id),
// and what ARGUS then did is drawn under it (steps, done with Undo).
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { TONE, textOnColor } from "../../../config/productTheme";
import { IDA_DARK, IdaOrb } from "../../ida/IdaParts";
import { doFailure, yesterdayIso, type ArgusDoApi, type DoSummary, type SummaryLine } from "../../../lib/argusDo";
import { createDoStore } from "../../../lib/argusDoStore";
import { ArgusDoParts, PermissionCard } from "./ArgusDoParts";
import { useBusinessTimeZone } from "../../../hooks/useBusinessTimeZone";
import { ASK_IDA_ROUTE, OPEN_NEEDS_LABEL } from "../../../lib/askIda";
// IDA as your manager (16 Nov 2026, question 13): one line per manager, from the same Needs you list.
import { ManagerMorningLines } from "./ManagerMorningLines";
// IDA Ultra's Profit Analyst (17 Nov 2026, question 6): approved Profit plan steps under Needs you, beside the managers' lines.
import { ProfitPlanNeedsYou } from "./ProfitPlanNeedsYou";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { useProductAccess } from "../../../hooks/useProductAccess";
import { approvable, type SocialWeek } from "../../../lib/socialHub";
import { SOCIAL_DRAFTS_ROUTE } from "../../../lib/idaNeedsYou";
import { IDA_AGENTS_ROUTE } from "../../../lib/idaSettings";
import { contentPlanLinks } from "../../../lib/contentPlanLinks";

/**
 * "5 posts for next week wait for your OK" (IDA runs your social media, approved 16 Nov 2026, question 8):
 * the same waiting drafts as Social Hub > Drafts and Ask IDA > Needs you. PURE.
 */
export function weekWaitingLine(w: SocialWeek | null): string | null {
  if (!w) return null;
  const n = approvable(w).length;
  if (!n) return null;
  return `${n} ${n === 1 ? "post" : "posts"} for next week${w.countsWords && w.countsWords !== "nothing yet" ? `: ${w.countsWords}` : ""}`;
}

export const SUMMARY_TITLE = "IDA, this morning";
export const SUMMARY_EMPTY = "Nothing yet. Ask IDA to do something with the Ask IDA button, and what it did shows here each morning.";

function Lines({ lines }: { lines: SummaryLine[] }) {
  return (
    <ul className="mt-1 space-y-0.5 text-sm text-slate-800">
      {lines.map((l, i) => (
        <li key={i}>{l.href ? <Link to={l.href} className="underline">{l.text}</Link> : l.text}</li>
      ))}
    </ul>
  );
}

export function ArgusDailySummary({ api, now }: { api: ArgusDoApi & { ready?: boolean }; now?: Date }) {
  const [summary, setSummary] = useState<DoSummary | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  // Answers given on this card: their own little conversation (lib/argusDoStore.ts), never the chat's.
  const store = useMemo(() => createDoStore(null), []);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  // The business's yesterday and today, on its own clock (13 Nov 2026), else the browser's.
  const zone = useBusinessTimeZone();
  const date = useMemo(() => yesterdayIso(now || new Date(), zone), [now, zone]);
  // Next week's social drafts waiting for the owner's OK (a business with ARION).
  const knowledgeApi = useAgentKnowledge();
  const { isLockedOnRail } = useProductAccess();
  const arionOpen = isLockedOnRail("arion") !== true;
  const [week, setWeek] = useState<SocialWeek | null>(null);
  useEffect(() => {
    if (!arionOpen || !knowledgeApi.ready) return;
    let gone = false;
    knowledgeApi.socialWeek().then((w) => { if (!gone) setWeek(w); }, () => { /* the drafts still show in Needs you */ });
    return () => { gone = true; };
  }, [arionOpen, knowledgeApi]);
  const weekLine = weekWaitingLine(week);

  useEffect(() => {
    if (api.ready === false) return;
    let gone = false;
    api.summary(date).then(
      (s) => { if (!gone) { setSummary(s); setFailed(null); } },
      (err) => { if (!gone) setFailed(doFailure(err).words); },
    );
    return () => { gone = true; };
  }, [api, date]);

  // "IDA, this morning" is IDA speaking, so it wears IDA's own brand (Brandon, walk 11 Nov 2026).
  const accent = IDA_DARK;
  const day = (now || new Date()).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: zone });
  const empty = summary && !summary.done.length && !summary.waiting.length && !summary.worthALook.length && !weekLine;

  return (
    <section className="iadm-card overflow-hidden" aria-labelledby="argus-summary-title" data-argus-summary data-tour="argus-daily-summary">
      <div className="flex items-center justify-between gap-2 px-4 py-2" style={{ background: accent, color: textOnColor(accent) }}>
        <h2 id="argus-summary-title" className="flex items-center gap-1.5 text-sm font-bold"><IdaOrb size={18} glow />{SUMMARY_TITLE}</h2>
        <span className="text-xs opacity-80">{day}</span>
      </div>
      <div className="space-y-3 px-4 py-3">
        {!summary && !failed && <p className="text-sm text-slate-500" role="status">Loading...</p>}
        {failed && <p className={`text-sm ${TONE.warn.text}`} role="status" data-summary-failed>{failed}</p>}
        {empty && <p className="text-sm text-slate-600" data-summary-empty>{SUMMARY_EMPTY}</p>}
        <ManagerMorningLines />
        {arionOpen && (
          <div data-summary-content-plan>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">This month&apos;s content plan</h3>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-slate-800">
              {contentPlanLinks(now || new Date()).map((l) => <Link key={l.role} to={l.to} className="underline" data-summary-content-plan-link={l.role}>{l.label}</Link>)}
            </p>
          </div>
        )}
        <ProfitPlanNeedsYou />
        {summary && summary.done.length > 0 && (
          <div data-summary-done>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Done yesterday</h3>
              <Link to={IDA_AGENTS_ROUTE} className="text-xs font-semibold text-slate-700 underline" data-summary-agents-link>All agents</Link>
            </div>
            <Lines lines={summary.done} />
          </div>
        )}
        {((summary && summary.waiting.length > 0) || weekLine) && (
          <div data-summary-waiting>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* The week of social drafts counts as one waiting item (mockup section 4: "Waiting for your OK (2)"). */}
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{`Waiting for your OK (${(summary?.waiting.length || 0) + (weekLine ? 1 : 0)})`}</h3>
              <Link to={`${ASK_IDA_ROUTE}?view=needs`} className="text-xs font-semibold text-slate-700 underline" data-summary-open-needs>{OPEN_NEEDS_LABEL}</Link>
            </div>
            {weekLine && (
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-800" data-summary-social-week>
                <span>{weekLine}</span>
                <Link to={SOCIAL_DRAFTS_ROUTE} className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800" data-summary-social-see>See them</Link>
              </div>
            )}
            <ul className="mt-1 space-y-2">
              {(summary?.waiting || []).map((req) => {
                const open = openId === req.id;
                const answered = state.answered[req.id];
                return (
                  <li key={req.id} data-summary-request={req.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-800">
                      <span>{req.title}</span>
                      {!answered && (
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : req.id)}
                          aria-expanded={open}
                          className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                          data-summary-allow
                        >
                          Allow
                        </button>
                      )}
                    </div>
                    {(open || answered) && (
                      <div className="mt-2">
                        <PermissionCard request={req} answered={answered || null} busy={state.busy} onChoose={(id, choice, change, pick) => void store.answer(api, id, choice, change, pick)} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {state.entries.filter((e) => e.from !== "you").map((e) => e.from === "argus" ? (
              <div key={e.id} className="mt-2">
                <ArgusDoParts parts={e.parts} answered={state.answered} undone={state.undone} busy={state.busy} onAsk={(t) => void store.ask(api, t)} onChoose={(id, choice, change, pick) => void store.answer(api, id, choice, change, pick)} onUndo={(id) => void store.undo(api, id)} />
              </div>
            ) : e.from === "note" ? (
              <p key={e.id} className={`mt-2 text-sm ${e.tone === "bad" ? TONE.bad.text : TONE.warn.text}`} role={e.tone === "bad" ? "alert" : "status"}>{e.words}</p>
            ) : null)}
          </div>
        )}
        {summary && summary.worthALook.length > 0 && (
          <div data-summary-worth>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Worth a look</h3>
            <Lines lines={summary.worthALook} />
          </div>
        )}
        {summary && summary.usagePercent !== null && (
          <p className="text-xs text-slate-600" data-summary-usage>{`This month: ${Math.round(summary.usagePercent)}% of your AI usage.`}</p>
        )}
      </div>
    </section>
  );
}

export default ArgusDailySummary;
