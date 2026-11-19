// LeadJourneyWalkthrough - the Lead Gen setup walkthrough on Settings -> SPARK
// -> Senders, right under the sending domain card.
//
// Scope SCOPE_DEFAULT_COLD_LEAD_JOURNEY_2026-10-28, Brandon's decision D9:
// ONE card walks the business through (1) its three journey emails, two a lead (Publish | Edit | Save & decide
// later), (2) its Lead Journey in plain words, read from the flow's own saved
// definition (Publish turns it on | Edit opens the flow builder | Save &
// decide later leaves it off), (3) the Call list, and (4) the first leads run
// ("Run it now?"). A business without SPARK Leads sees nothing (every
// /lead-journey route answers 409 for it).
//
// 2 Nov 2026 (Brandon's Lead Gen walk, steps 8-9; his 1 Nov design: "walking
// through the email campaigns we automatically set up for them"): the emails
// and the journey are MADE FOR THEM. When the box loads and nothing is set up,
// it calls POST /lead-journey/setup once by itself (one attempt per opening of
// the page, never again after a failure; the button stays for that case). The
// four steps show before the sending domain is ready: emails can be approved
// (a journey only sends Ready emails, and nothing sends without the domain);
// the journey's Publish and Run it now wait for the domain. A tour or Self
// Guided stop that points inside a step opens that step's row ("ia:tour-target",
// lib/coldLeadJourney.ts tourStepFor).
//
// Which step is done comes from the data (each email's lifecycle, the flow's
// status) and, where the data cannot say ("decide later", "read", "Not now"),
// from this viewer's memory in this browser, keyed by the flow id
// (lib/coldLeadJourney.ts walkSteps). No new backend.
//
//   LUMEN    GET  /api/v1/lead-journey
//            POST /api/v1/lead-journey/setup
//            POST /api/v1/lead-journey/campaigns/:key/publish | /draft
//            POST /api/v1/sending-domain/reply-watch { confirm: true }
//   platform GET  /me/flows/:id, POST /me/flows/:id/activate, POST /me/flows/:id/run-now
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Check, CheckCircle2, Circle, Loader2, Play, Route as RouteIcon, ChevronDown, ChevronUp } from "lucide-react";
// 1 Nov 2026: Walk me through Lead Gen setup starts the CRM & Marketing walkthrough on
// Create your cold email sender (the first of its five Lead Gen sections; Jump to a section lists them all).
import { launchJourneyStep } from "../walkthroughs/walkthroughLaunchBus";
import { LEADGEN_STEPS } from "../../journeys/leadgenSetupJourney";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useFlowsApi } from "../../hooks/useFlows";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PlatformApiError } from "../../lib/platformApi";
import { errorsFromBody, type FlowDefinition } from "../../lib/flowDefinition";
import { CALL_OUTCOMES } from "../../lib/callList";
import { refusalMessage, SENDING_DOMAIN_CHANGED_EVENT } from "../../lib/sendingDomain";
import { TOUR_TARGET_EVENT, currentTourTarget, findTourTarget, type TourTargetDetail } from "../../lib/tourTarget";
import {
  CALL_LIST_WHEN, EMAIL_LABEL, EMAIL_ORDER, EMAIL_STATE_WORDS, canRunNow, dayTitle, emailState, emailWhen, firstOpenStep,
  isNoLeadsPackage, journeyState, journeyWords, memoryKey, normalizeLeadJourney, readMemory, refusalSentences, rememberEmail,
  runAnswerWords, tourStepFor, walkSteps, withCampaign,
  type JourneyEmailKey, type LeadJourneyState, type WalkMemory, type WalkStepKey,
} from "../../lib/coldLeadJourney";

// Both editors are big and this page is opened by every SPARK business: loaded when opened.
const FlowBuilderModal = lazy(() => import("../flows/FlowBuilderModal").then((m) => ({ default: m.FlowBuilderModal })));
const SparkCampaignComposerModal = lazy(() => import("./SparkCampaignComposerModal").then((m) => ({ default: m.SparkCampaignComposerModal })));

const CALL_LIST_ROUTE = "/app/services/spark_call_list";
const FALLBACK = "That didn't work just now. Try again in a minute.";
/** Said once the box made the emails and the journey by itself. */
export const MADE_FOR_YOU = "We made your three journey emails as drafts and your Lead Journey, switched off. Review them below.";
/** Why the journey's Publish and Run it now are not pressable yet. */
export const DOMAIN_FIRST = "Turns on once your sending domain is ready.";

function loadMemory(flowId: string | null | undefined): WalkMemory {
  try { return readMemory(window.localStorage.getItem(memoryKey(flowId))); } catch { return readMemory(null); }
}
function saveMemory(flowId: string | null | undefined, mem: WalkMemory) {
  try { window.localStorage.setItem(memoryKey(flowId), JSON.stringify(mem)); } catch { /* private window: the step reads from the data alone */ }
}

const BTN_PRIMARY = "text-sm px-3 py-1.5 rounded bg-[#EF6C33] text-white flex items-center gap-1 disabled:opacity-60";
const BTN = "text-sm px-3 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1 disabled:opacity-60";

export function LeadJourneyWalkthrough() {
  const { get, post, ready } = useSparkApi();
  const flows = useFlowsApi();
  const [state, setState] = useState<LeadJourneyState | null>(null);
  const [hidden, setHidden] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [def, setDef] = useState<FlowDefinition | null>(null);
  const [defError, setDefError] = useState<string | null>(null);
  const [mem, setMem] = useState<WalkMemory>(() => readMemory(null));
  const [openStep, setOpenStep] = useState<WalkStepKey | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "warn"; text: string; lines?: string[] } | null>(null);
  const [editCampaignId, setEditCampaignId] = useState<number | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [runWords, setRunWords] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const [madeForYou, setMadeForYou] = useState(false);
  /** The one automatic setup attempt for this opening of the page (never a second, even after a failure). */
  const autoSetupTried = useRef(false);

  const flowId = state?.flow?.flow_id ?? null;

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setState(normalizeLeadJourney(await get<unknown>("/api/v1/lead-journey")));
    } catch (e) {
      if (isNoLeadsPackage(e)) setHidden(true);
      else setLoadError(refusalMessage(e, "We couldn't load your Lead Journey just now. Try again in a minute."));
    }
  }, [get]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);
  // The cold sender card above says its domain changed (Check again now moved it on): read again, so
  // "not ready yet", Publish and Run it now follow it without a reload (19 Nov 2026).
  useEffect(() => {
    if (!ready) return undefined;
    const again = () => { void load(); };
    window.addEventListener(SENDING_DOMAIN_CHANGED_EVENT, again);
    return () => window.removeEventListener(SENDING_DOMAIN_CHANGED_EVENT, again);
  }, [ready, load]);

  // The viewer's memory for this journey.
  useEffect(() => { if (flowId) setMem(loadMemory(flowId)); }, [flowId]);

  // The journey's saved definition, for its words (what runs when it is on, the draft when it is off).
  const flowStatus = state?.flow?.status ?? null;
  useEffect(() => {
    if (!flowId || !flows.ready) return;
    let cancelled = false;
    setDefError(null);
    flows.get(flowId)
      .then((f) => { if (!cancelled) setDef(f.status === "active" && f.published_definition ? f.published_definition : f.definition); })
      .catch((err) => { if (!cancelled) setDefError(`We couldn't read your journey's steps just now. ${apiErrorMessage(err)}`); });
    return () => { cancelled = true; };
  }, [flowId, flowStatus, flows]);

  const remember = useCallback((next: WalkMemory) => { setMem(next); saveMemory(flowId, next); }, [flowId]);

  const steps = useMemo(() => (state ? walkSteps(state, mem) : []), [state, mem]);
  const shownStep = openStep === undefined ? firstOpenStep(steps) : openStep;
  const allDone = steps.length > 0 && steps.every((s) => s.done);
  const words = useMemo(() => (def && state ? journeyWords(def, state.campaigns) : null), [def, state]);
  const sendTime = def?.start?.config?.time;
  const domainReady = !!state?.cold_sender.ready;

  async function setUp(auto = false) {
    setBusy("setup");
    setNotice(null);
    try {
      const r = await post<unknown>("/api/v1/lead-journey/setup", {});
      const next = normalizeLeadJourney(r);
      setState(next);
      setOpenStep(undefined);
      if (auto && next.set_up) setMadeForYou(true);
      else if (next.message) setNotice({ tone: next.set_up ? "ok" : "warn", text: next.message });
    } catch (e) {
      setNotice({ tone: "warn", text: refusalMessage(e, FALLBACK) });
    } finally {
      setBusy(null);
    }
  }

  // "We automatically set up for them": the first time the box loads with nothing set up, make it, once.
  const needsSetup = !!state && !state.set_up;
  useEffect(() => {
    if (!needsSetup || autoSetupTried.current) return;
    autoSetupTried.current = true;
    void setUp(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsSetup]);

  // A stop that opened this page was said before the box loaded: once the steps
  // are here, open the row the running tour is on.
  const stepsReady = !!state && state.set_up;
  useEffect(() => {
    if (!stepsReady) return;
    const sel = currentTourTarget();
    const key = tourStepFor(sel ?? "");
    if (!key || !sel) return;
    setOpenStep(key);
    // The tour measured before this box loaded: once the row has drawn, bring
    // the stop's target into view and have the tour measure again (window resize).
    const t = window.setTimeout(() => {
      findTourTarget(sel)?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => window.dispatchEvent(new Event("resize")), 450);
    }, 80);
    return () => window.clearTimeout(t);
  }, [stepsReady]);

  // A tour or Self Guided stop inside a step opens that step's row, so the stop lights the real content.
  const shownRef = useRef<WalkStepKey | null>(null);
  shownRef.current = shownStep;
  useEffect(() => {
    function onTarget(e: Event) {
      const key = tourStepFor((e as CustomEvent<TourTargetDetail>).detail?.selector ?? "");
      if (!key || shownRef.current === key) return;
      setOpenStep(key);
      e.preventDefault(); // tells the tour a row opened: measure after it draws
    }
    window.addEventListener(TOUR_TARGET_EVENT, onTarget);
    return () => window.removeEventListener(TOUR_TARGET_EVENT, onTarget);
  }, []);

  async function decideEmail(key: JourneyEmailKey, how: "publish" | "draft") {
    setBusy(`${how}:${key}`);
    setNotice(null);
    try {
      const r = await post<{ message?: string }>(`/api/v1/lead-journey/campaigns/${key}/${how}`, {});
      setState((s) => (s ? { ...s, campaigns: withCampaign(s.campaigns, r) } : s));
      remember(rememberEmail(mem, key, how === "draft"));
      setNotice({ tone: "ok", text: r?.message || (how === "publish" ? `${EMAIL_LABEL[key]} is Ready.` : `${EMAIL_LABEL[key]} stays a draft. Decide later.`) });
    } catch (e) {
      setNotice({ tone: "warn", text: refusalMessage(e, FALLBACK) });
    } finally {
      setBusy(null);
    }
  }

  async function publishJourney() {
    if (!flowId) return;
    setBusy("activate");
    setNotice(null);
    try {
      await flows.activate(flowId);
      remember({ ...mem, journey_later: false });
      setNotice({ tone: "ok", text: "Your Lead Journey is on. It sends on its next send day." });
      await load();
    } catch (err) {
      const refused = err instanceof PlatformApiError ? errorsFromBody(err.body) : null;
      const lines = refusalSentences(refused?.errors);
      setNotice(lines.length
        ? { tone: "warn", text: "It was not switched on. Fix these first (Edit opens the journey):", lines }
        : { tone: "warn", text: `It was not switched on. ${apiErrorMessage(err)}` });
    } finally {
      setBusy(null);
    }
  }

  function journeyLater() {
    remember({ ...mem, journey_later: true });
    setNotice({ tone: "ok", text: "Your Lead Journey stays off. Publish it here whenever you are ready." });
    setOpenStep(undefined);
  }

  async function turnOnReplyWatch() {
    setBusy("reply");
    setNotice(null);
    try {
      const r = await post<{ reply_watch?: unknown; message?: string }>("/api/v1/sending-domain/reply-watch", { confirm: true });
      const rw = normalizeLeadJourney({ reply_watch: r?.reply_watch }).reply_watch;
      setState((s) => (s ? { ...s, reply_watch: r?.reply_watch ? rw : s.reply_watch } : s));
      if (r?.message) setNotice({ tone: "ok", text: r.message });
    } catch (e) {
      setNotice({ tone: "warn", text: refusalMessage(e, FALLBACK) });
    } finally {
      setBusy(null);
    }
  }

  async function runNow() {
    if (!flowId) return;
    setBusy("run");
    setRunWords(null);
    try {
      const a = await flows.runNow(flowId);
      setRunWords({ tone: a.ok ? "ok" : "warn", text: runAnswerWords(a) });
      if (a.ok) remember({ ...mem, first_run: "ran" });
    } catch (err) {
      setRunWords({ tone: "warn", text: apiErrorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  if (hidden) return null;
  if (!state && !loadError) return null;

  return (
    <section className="mb-3 rounded border border-slate-200" data-tour="lead-journey-walkthrough" aria-label="Lead Gen setup">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RouteIcon className="h-4 w-4 text-[#EF6C33]" />
          <h2 className="text-sm font-semibold text-slate-900">Set up your Lead Journey</h2>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {state?.set_up && steps.length > 0 && (
            <span className="text-xs text-slate-500">{allDone ? "All set" : `${steps.filter((s) => s.done).length} of ${steps.length} done`}</span>
          )}
          {/* Always here, before and after setup: the Tour of the whole Lead Gen setup. */}
          <button
            type="button"
            onClick={() => launchJourneyStep(LEADGEN_STEPS[0].id, "explain")}
            className="text-xs px-2 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1 max-md:min-h-[40px]"
            data-tour="leadgen-walkthrough-launch"
            title="A tour of the whole Lead Gen setup: your cold email sender, your emails, your Lead Journey, your Call list and your first lead run"
          >
            <Play className="h-3 w-3" /> Walk me through Lead Gen setup
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3 text-sm text-slate-700">
        {loadError && <Notice tone="warn">{loadError}</Notice>}

        {state && !state.cold_sender.ready && (
          <p className="text-slate-600" data-walk="waiting">
            Your sending domain is not ready yet. You can review your emails and your Lead Journey now; nothing is
            sent, and your Lead Journey turns on once your sending domain is ready.
          </p>
        )}

        {madeForYou && <Notice tone="ok"><span data-walk="made-for-you">{MADE_FOR_YOU}</span></Notice>}

        {state && !state.set_up && busy === "setup" && (
          <div className="flex items-center gap-2 text-slate-500" data-walk="setting-up">
            <Loader2 className="h-4 w-4 animate-spin" /> Making your three journey emails and your Lead Journey...
          </div>
        )}

        {state && !state.set_up && busy !== "setup" && (
          <div className="space-y-2">
            <p className="text-slate-600">
              Your Lead Journey is the emails that go to your new leads and the steps that follow up: two emails over
              four weeks, then checks for your Call list. We make the emails (Email 1, then 2A or 2B) and the journey
              for you, switched off, so you can read them first.
            </p>
            <button type="button" onClick={() => void setUp()} className={BTN_PRIMARY} data-walk="setup" data-tour="leadjourney-setup">
              <Check className="h-4 w-4" />
              Set up my Lead Journey
            </button>
          </div>
        )}

        {notice && (
          <Notice tone={notice.tone}>
            {notice.text}
            {notice.lines && <ul className="mt-1 list-disc pl-4">{notice.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
          </Notice>
        )}

        {state && state.set_up && (
          <ol className="rounded border border-slate-200 divide-y divide-slate-100">
            {steps.map((s) => {
              const open = shownStep === s.key;
              return (
                <li key={s.key} data-walk-step={s.key} data-done={s.done ? "1" : undefined}>
                  <button
                    type="button"
                    onClick={() => setOpenStep(open ? null : s.key)}
                    className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-slate-50"
                    aria-expanded={open}
                    data-tour={`leadjourney-step-${s.key}`}
                  >
                    <span className="flex items-center gap-2">
                      {s.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-[#EF6C33]" />}
                      <span className="font-medium text-slate-900">{s.n}. {s.title}</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-slate-600">
                      {s.status}
                      {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                    </span>
                  </button>
                  {open && (
                    <div className="px-3 pb-3 pt-1 space-y-2">
                      {s.key === "emails" && (
                        <>
                          <p className="text-xs text-slate-600">
                            These are the emails your Lead Journey sends. Each lead gets two: Email 1, then Email 2A or
                            Email 2B a week later. Read each one: Publish makes it Ready to send,
                            Edit opens it in the email editor, and Save &amp; decide later keeps it a draft. A draft is never sent.
                          </p>
                          <ul className="rounded border border-slate-100" data-tour="leadjourney-emails">
                            {EMAIL_ORDER.map((k) => state.campaigns.find((c) => c.key === k)).filter((c) => !!c).map((c) => {
                              const es = emailState(c!, mem);
                              return (
                                <li key={c!.key} className="px-3 py-2 border-b border-slate-100 last:border-0 space-y-1" data-walk-email={c!.key}>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-900">{EMAIL_LABEL[c!.key]}: {c!.name}</span>
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${es === "ready" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                                      {EMAIL_STATE_WORDS[es]}
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600">Subject: {c!.subject || "No subject yet"}</div>
                                  <div className="text-xs text-slate-500">{emailWhen(c!.key, sendTime)}</div>
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    <button type="button" className={BTN_PRIMARY} disabled={!!busy || es === "ready"} onClick={() => decideEmail(c!.key, "publish")}
                                      title={es === "ready" ? "This email is Ready" : "Makes this email Ready to send"}>
                                      {busy === `publish:${c!.key}` ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Publish
                                    </button>
                                    <button type="button" className={BTN} disabled={!!busy} onClick={() => setEditCampaignId(c!.campaign_id)}>Edit</button>
                                    <button type="button" className={BTN} disabled={!!busy} onClick={() => decideEmail(c!.key, "draft")} title="Keeps it a draft; it is not sent">
                                      {busy === `draft:${c!.key}` ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save &amp; decide later
                                    </button>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                          {state.campaigns.length === 0 && <p className="text-xs text-slate-600">Your emails are not made yet.</p>}
                        </>
                      )}

                      {s.key === "journey" && (
                        <>
                          {defError && <Notice tone="warn">{defError}</Notice>}
                          {!words && !defError && <div className="flex items-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Reading your journey…</div>}
                          {words && (
                            <div className="space-y-2" data-walk="journey-words">
                              <p className="text-xs font-medium text-slate-900" data-walk="journey-summary">{words.summary}</p>
                              <ul className="list-disc pl-5 text-xs text-slate-700 space-y-0.5">
                                {words.schedule.map((l) => <li key={l}>{l}</li>)}
                              </ul>
                              <ol className="rounded border border-slate-100">
                                {words.days.map((d) => (
                                  <li key={d.day} className="px-3 py-1.5 border-b border-slate-100 last:border-0 text-xs" data-walk-day={d.day}>
                                    <span className="font-semibold text-slate-900">{dayTitle(d, sendTime)}:</span>{" "}
                                    <span className="text-slate-700">{d.lines.join(" ")}</span>
                                  </li>
                                ))}
                              </ol>
                              <p className="text-xs text-slate-700">{words.leaves}</p>
                            </div>
                          )}
                          {state.reply_watch.state === "off" && (
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700" data-walk="reply-watch">
                              <span>A reply stops the emails only once reply watch is on for your cold mailboxes.</span>
                              <button type="button" className={BTN} disabled={busy === "reply"} onClick={turnOnReplyWatch}>
                                {busy === "reply" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Turn on
                              </button>
                            </div>
                          )}
                          {(state.reply_watch.state === "not_configured" || state.reply_watch.state === "unknown" || state.reply_watch.state === "waiting_confirmation") && state.reply_watch.message && (
                            <p className="text-xs text-slate-600" data-walk="reply-watch">{state.reply_watch.message}</p>
                          )}
                          {journeyState(state.flow, mem) === "on" ? (
                            <div className="flex flex-wrap items-center gap-2" data-tour="leadjourney-journey-actions">
                              <span className="text-xs text-emerald-800">Your Lead Journey is on. To switch it off or change it, use Edit.</span>
                              <button type="button" className={BTN} disabled={!!busy || !flowId} onClick={() => setBuilderOpen(true)}>Edit</button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2 pt-1" data-tour="leadjourney-journey-actions">
                              <button type="button" className={BTN_PRIMARY} disabled={!!busy || !flowId || !domainReady} onClick={publishJourney}
                                title={domainReady ? "Turns your Lead Journey on" : DOMAIN_FIRST}>
                                {busy === "activate" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Publish
                              </button>
                              <button type="button" className={BTN} disabled={!!busy || !flowId} onClick={() => setBuilderOpen(true)}>Edit</button>
                              <button type="button" className={BTN} disabled={!!busy} onClick={journeyLater} title="Leaves it switched off">Save &amp; decide later</button>
                              {!domainReady && <p className="w-full text-xs text-slate-600" data-walk="domain-first">{DOMAIN_FIRST}</p>}
                            </div>
                          )}
                        </>
                      )}

                      {s.key === "call_list" && (
                        <>
                          <p className="text-xs text-slate-700">
                            Your Lead Journey puts the people worth a phone call on your Call list, hottest first:
                          </p>
                          <ul className="list-disc pl-5 text-xs text-slate-700 space-y-0.5">
                            {CALL_LIST_WHEN.map((w) => <li key={w.day}>Day {w.day}, {w.priority} priority: {w.words}.</li>)}
                          </ul>
                          <p className="text-xs text-slate-700">After each call, press the button for how it went:</p>
                          <ul className="list-disc pl-5 text-xs text-slate-700 space-y-0.5">
                            {CALL_OUTCOMES.map((o) => <li key={o.key}><span className="font-medium">{o.label}</span>: {o.title}</li>)}
                          </ul>
                          <p className="text-xs text-slate-700">Booked and Not interested also take them out of the journey.</p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Link to={CALL_LIST_ROUTE} onClick={() => remember({ ...mem, call_list_seen: true })} className={BTN_PRIMARY}>Open your Call list</Link>
                            {!mem.call_list_seen && (
                              <button type="button" className={BTN} onClick={() => { remember({ ...mem, call_list_seen: true }); setOpenStep(undefined); }}>Got it</button>
                            )}
                          </div>
                        </>
                      )}

                      {s.key === "first_run" && (
                        <>
                          <p className="text-xs text-slate-700">
                            A run takes your new leads that were never emailed, as many as your cold mailboxes can send
                            today, and starts each one on the journey. Email 1 goes to them in this run; the next send
                            day picks up the next leads by itself.
                          </p>
                          <p className="font-medium text-slate-900">Run it now?</p>
                          <div className="flex flex-wrap gap-2" data-tour="leadjourney-run">
                            <button type="button" className={BTN_PRIMARY} disabled={!!busy || !domainReady || !canRunNow(state.flow)} onClick={runNow}
                              title={domainReady ? undefined : DOMAIN_FIRST}>
                              {busy === "run" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Run it now
                            </button>
                            <button type="button" className={BTN} disabled={!!busy} onClick={() => { remember({ ...mem, first_run: "not_now" }); setOpenStep(undefined); }}>Not now</button>
                          </div>
                          {!domainReady
                            ? <p className="text-xs text-slate-600" data-walk="domain-first">Run it now: {DOMAIN_FIRST}</p>
                            : !canRunNow(state.flow) && <p className="text-xs text-slate-600" data-walk="publish-first">Publish your Lead Journey first (step 2).</p>}
                          {runWords && <Notice tone={runWords.tone}>{runWords.text}</Notice>}
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {editCampaignId != null && (
        <Suspense fallback={null}>
          <SparkCampaignComposerModal
            open
            editCampaignId={editCampaignId}
            onClose={() => { setEditCampaignId(null); void load(); }}
            onCreated={() => { setEditCampaignId(null); void load(); }}
          />
        </Suspense>
      )}
      {builderOpen && flowId && (
        <Suspense fallback={null}>
          <FlowBuilderModal open flowId={flowId} eyebrow="SPARK · Lead Journey" product="spark" noun="journey"
            onClose={() => { setBuilderOpen(false); void load(); }} />
        </Suspense>
      )}
    </section>
  );
}

function Notice({ tone, children }: { tone: "ok" | "warn"; children: ReactNode }) {
  const cls = tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800";
  return (
    <div className={`rounded border p-2 text-sm flex items-start gap-2 ${cls}`}>
      {tone === "warn" ? <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" /> : <Check className="h-4 w-4 mt-0.5 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}

export default LeadJourneyWalkthrough;
