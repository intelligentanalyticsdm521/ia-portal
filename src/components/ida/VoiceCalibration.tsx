// VoiceCalibration.tsx - IDA voice phase 2: the simple style calibration (10 Dec 2026).
//
// Approved design: reviews/IDA_VOICE_SIMPLE_CALIBRATION_2026-12-10.md and the mockup
// reviews/mockup-ida-voice-step-2026-12-10.html (Brandon, 10 Dec 2026: "this is the right idea"; five cards
// "more like 3 and 2 so it's easier to read"). The ranking is the page he used (reviews/ia-voice-ranking.html):
// rank 1-5 (ties fine), "Redo this one" with a reason, "Not a topic I'd post", Save this topic, Results.
//
// One component, two homes: the Finish setup wizard's "IDA voice" step, and Settings > IDA > Voice (Re-run).
// Every answer, topic and round saves to LUMEN /api/v1/ida/voice-style as it is made ("Saved, you can stop here").
// Samples are written by LUMEN on demand: one paid call per topic (all five styles at once), cached; nothing is
// written before its tab is opened.
//
// Desktop: five cards in a row of 3 then a row of 2, centred. Phone (< 700px): one swipe row with < > buttons.
//
// After IA's own visual round (Brandon 10 Dec 2026: "I don't really want to get pigeon holed into a style"): a look
// step asks two questions (the picture type, then the design); every set stops when two rounds in a row give the same
// order (3 at most, text topics too), so the tabs grow one at a time; Done has "Mix it up more / less".
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMsal } from "@azure/msal-react";
import { useLumenApi } from "../../hooks/useLumenApi";
import { useActiveAccount } from "../../auth/useAccessToken";
import { acquireApiToken } from "../../lib/msalToken";
import { updateBusinessProfile, type BusinessProfileFields } from "../../lib/platformApi";
import { getVoiceLookPictures, makeVoiceLookPictures } from "../../lib/arionApi";
import { useAppState } from "../../app/AppState";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { IdaOrb } from "./IdaParts";
import {
  STEPS, STEP_SUB, QUESTIONS, ASK_WORDS, STYLE_KEYS, SAMPLE_KIND, VOICE_STYLE_PATH, STEP_PARTS, PART_WORDS, MIX_WORDS, MIX_SHARES,
  cardOrder, interviewFrom, roundAt, stepDone, saveProblem, rankLabel, readLength, orderOf, topPick, setOf, tabsOf, firstOpenTab,
  settledWords, isTextChannel, isDesignChannel, isBlogChannel, topPictureKey, mixLine, brandColour, lookCard, pngOfRender, picturesNeeded, picturesFailed,
  type View, type StepKey, type Channel, type StyleKey, type Interview, type Round, type Ask, type Person, type LookPictures, type LookCard,
  type LookWords, type TabSel, type RankStepKey, type Mix,
} from "../../lib/voiceStyle";

const UV = "#8B3DFF";
const MID = "#0F1630";

const emptyRound = (): Round => ({ ranks: {}, redo: {}, skip: null });

export interface VoiceCalibrationProps {
  /** Where it is shown: the setup wizard's step, or Settings > IDA > Voice. */
  home: "wizard" | "settings";
  /** Called with the step whenever it changes (the wizard's subtitle). */
  onStep?: (step: StepKey) => void;
}

export function VoiceCalibration({ home, onStep }: VoiceCalibrationProps) {
  const api = useLumenApi();
  const { instance } = useMsal();
  const account = useActiveAccount();
  const { active } = useAppState();
  const business = active?.tenant?.tenantFullName || active?.tenant?.tenantName || "Your business";
  const tenantId = active?.tenant?.tenantId ?? null;
  const [pictures, setPictures] = useState<LookPictures | null>(null);
  const [kit, setKit] = useState<unknown>(null);
  const brand = brandColour(business, (kit as { colours?: { primary?: string } } | null)?.colours?.primary || null);

  const [view, setView] = useState<View | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [step, setStepState] = useState<StepKey>("iv");
  const [q, setQ] = useState(0);
  const [iv, setIv] = useState<Interview | null>(null);
  const [avoidIn, setAvoidIn] = useState("");
  const [tabs, setTabs] = useState<Partial<Record<StepKey, TabSel>>>({});
  const [drafts, setDrafts] = useState<Record<string, Round>>({});
  const [flash, setFlash] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);
  const asked = useRef<Set<string>>(new Set());
  // The step's top (its tabs and the "Saved" line): a save at the foot of a long topic scrolls back up to it, so the
  // owner sees the topic saved and the next one open (click test 10 Dec 2026: nothing changed where they were looking).
  const top = useRef<HTMLDivElement | null>(null);
  // The Back / Save & Continue row keeps clear of the floating Ask IDA bubble (click test 10 Dec 2026, 1366 wide: the
  // bubble covered Save & Continue).

  // A new step opens at its top (click test 10 Dec 2026: Continue at the foot of Results left the next step mid-page).
  const setStep = useCallback((s: StepKey) => { setStepState(s); setFlash(null); setMsg(null); setErr(null); onStep?.(s); top.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }); }, [onStep]);

  // -- load -----------------------------------------------------------------------------------------------------------
  const take = useCallback((v: View) => { setView(v); return v; }, []);
  useEffect(() => {
    if (!api.ready) return;
    let live = true;
    (async () => {
      try {
        const v = await api.get<View>(VOICE_STYLE_PATH);
        if (!live) return;
        take(v);
        setIv(interviewFrom(v));
        const s = v.state.step && STEPS.some((x) => x.key === v.state.step) ? v.state.step : "iv";
        setStepState(s);
        onStep?.(s);
      } catch (e) {
        if (live) setErr(apiErrorMessage(e));
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; };
  }, [api, take, onStep]);

  const put = useCallback(async (body: Record<string, unknown>) => take(await api.put<View>(VOICE_STYLE_PATH, body)), [api, take]);

  // The look rounds' pictures and the brand kit, from ARION (its real picture maker; cached per business).
  const arionParams = useCallback(async () => {
    if (!account || !tenantId) throw new Error("Not signed in to a business yet.");
    return { baseUrl: import.meta.env.VITE_ARION_API_BASE_URL as string, bearerToken: await acquireApiToken(instance, account), tenantId };
  }, [account, instance, tenantId]);
  useEffect(() => {
    // Another business: its own pictures and kit only, and its rounds are asked for again (Gate E 12 Dec 2026).
    setPictures(null);
    setKit(null);
    asked.current.clear();
    if (!account || !tenantId) return;
    let live = true;
    arionParams().then(getVoiceLookPictures).then((a) => { if (live) { setPictures(a.data.pictures); setKit(a.data.kit); } }).catch(() => { /* made when a look step opens */ });
    return () => { live = false; };
  }, [account, tenantId, arionParams]);
  // One round's pictures, made from that round's own words when it opens (click test 10 Dec 2026: pictures shared
  // across rounds put a winter photo under a spring headline). Asked once; Try again asks once more.
  const makePictures = useCallback(async (need: { set: "social" | "blog"; round: number; looks: StyleKey[] }) => {
    const key = `pictures:${need.set}:${need.round}:${need.looks.join("")}`;
    if (asked.current.has(key)) return;
    asked.current.add(key);
    setBusy(`IDA is making this round's pictures from its words (about a minute)...`);
    try {
      const a = await makeVoiceLookPictures({ ...(await arionParams()), ...need });
      setPictures(a.data.pictures);
      setKit(a.data.kit);
      if (picturesFailed(a.data.pictures, need.set, need.round).length) {
        asked.current.delete(key);
        setErr("Some pictures for this round could not be made just now.");
      }
    } catch (e) {
      asked.current.delete(key);
      setErr(`The look pictures could not be made: ${apiErrorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  }, [arionParams]);

  /** Ask LUMEN for a piece of samples (it answers from its cache when it has them). */
  const want = useCallback(async (kind: "plan" | "social" | "blog" | "visual", index: number | null = null) => {
    const key = `${kind}:${index}`;
    if (asked.current.has(key)) return null;
    asked.current.add(key);
    setBusy(kind === "visual" ? "IDA is writing the words for the looks..." : kind === "plan" ? "IDA is planning your samples from your answers..." : kind === "social" ? "IDA is writing 5 posts for this topic..." : "IDA is writing 5 short reads for this topic...");
    try {
      return take(await api.post<View>(`${VOICE_STYLE_PATH}/samples`, { kind, index }));
    } catch (e) {
      asked.current.delete(key);
      setErr(apiErrorMessage(e));
      return null;
    } finally {
      setBusy(null);
    }
  }, [api, take]);

  // -- the samples a step needs, written when its tab is opened ------------------------------------------------------
  const rankStep: RankStepKey | null = step === "st" || step === "bt" || step === "sv" || step === "bv" ? step : null;
  const tab: TabSel = rankStep ? (tabs[rankStep] ?? firstOpenTab(view, rankStep)) : "res";
  const channel: Channel | null = rankStep ? (tab !== "res" ? tab.ch : STEP_PARTS[rankStep][0]) : null;
  const off = !!view?.state.blogOff && (step === "bt" || step === "bv");
  useEffect(() => {
    if (!view || !channel || off || err) return;
    if (!view.plan) { void want("plan"); return; }
    if (isTextChannel(channel)) {
      if (tab !== "res") {
        const have = channel === "social" ? view.social[tab.i] : view.blog[tab.i];
        if (!have) void want(channel as "social" | "blog", tab.i);
      }
      return;
    }
    if (!view.visual) { void want("visual"); return; }
    if (!busy && tab !== "res") {
      const need = picturesNeeded({ view, channel, round: tab.i, pictures, businessType: view.businessType });
      if (need) void makePictures(need);
    }
  }, [view, channel, tab, off, err, want, pictures, makePictures, busy]);

  // -- interview --------------------------------------------------------------------------------------------------------
  const ivSet = (patch: Partial<Interview>) => setIv((x) => (x ? { ...x, ...patch } : x));
  const toggleUnsure = (id: string) => setIv((x) => (x ? { ...x, unsure: { ...x.unsure, [id]: !x.unsure[id] } } : x));

  async function saveInterview(): Promise<boolean> {
    if (!iv) return false;
    setErr(null);
    try {
      await put({ interview: iv, step: "st" });
      // How you ask for work is a Brief answer (Your business): saved there too, so every agent reads one answer.
      if (iv.ask && !iv.unsure.ask && account && tenantId) {
        try {
          await updateBusinessProfile({
            baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: await acquireApiToken(instance, account), tenantId,
            payload: { askForWork: iv.ask } as unknown as Partial<BusinessProfileFields>,
          });
        } catch (e) {
          setErr(`Your answers are saved here, but "How you ask for work" did not reach Your business: ${apiErrorMessage(e)}`);
        }
      }
      return true;
    } catch (e) {
      setErr(apiErrorMessage(e));
      return false;
    }
  }

  // -- ranking --------------------------------------------------------------------------------------------------------
  const dkey = (ch: Channel, i: number) => `${ch}:${i}`;
  const draftOf = (ch: Channel, i: number): Round => drafts[dkey(ch, i)] || roundAt(view, ch, i) || emptyRound();
  const setDraft = (ch: Channel, i: number, f: (r: Round) => Round) => {
    setDrafts((d) => ({ ...d, [dkey(ch, i)]: f(draftOf(ch, i)) }));
    setMsg(null);
  };

  async function saveRound(ch: Channel, i: number) {
    const d = draftOf(ch, i);
    const problem = saveProblem(d);
    if (problem) { setMsg({ text: problem, err: true }); return; }
    try {
      const v = await put({ round: { channel: ch, index: i, ranks: d.ranks, redo: d.redo, skip: d.skip } });
      setDrafts((x) => { const y = { ...x }; delete y[dkey(ch, i)]; return y; });
      if (rankStep) {
        const next = firstOpenTab(v, rankStep);
        setTabs((t) => ({ ...t, [rankStep]: next }));
        const settled = settledWords(setOf(v, ch), PART_WORDS[ch].noun);
        const then = next === "res" ? " Here are your results." : isDesignChannel(next.ch) && !isDesignChannel(ch) ? " Next: the design, around your top picture." : "";
        setFlash(`${d.skip ? "Skipped" : "Saved"}, you can stop here.${settled ? ` ${settled}` : ""}${then}`);
        top.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }
      setMsg(null);
    } catch (e) {
      setMsg({ text: apiErrorMessage(e), err: true });
    }
  }

  async function setBlogOff(v: boolean) {
    try { await put({ blogOff: v }); } catch (e) { setErr(apiErrorMessage(e)); }
  }

  async function setMix(m: Mix) {
    try { await put({ mix: m }); setFlash(`Saved: ${MIX_WORDS[m].toLowerCase()}.`); } catch (e) { setErr(apiErrorMessage(e)); }
  }

  async function rerun() {
    setErr(null);
    try {
      const v = take(await api.post<View>(`${VOICE_STYLE_PATH}/rerun`, {}));
      asked.current.clear();
      // The re-run writes new words: the old rounds' pictures are not shown under them (ARION keeps only pictures whose
      // words still match, so the fresh read has none of the old ones).
      setPictures(null);
      arionParams().then(getVoiceLookPictures).then((a) => { setPictures(a.data.pictures); setKit(a.data.kit); }).catch(() => { /* made when a look step opens */ });
      setDrafts({});
      setTabs({});
      setIv(interviewFrom(v));
      setQ(0);
      setStep("iv");
    } catch (e) {
      setErr(apiErrorMessage(e));
    }
  }

  async function go(to: StepKey) {
    if (step === "iv" && to !== "iv") { if (!(await saveInterview())) return; }
    else { try { await put({ step: to }); } catch { /* the step is only where to reopen; the answers are saved */ } }
    setStep(to);
    window.scrollTo?.(0, 0);
  }

  const idx = STEPS.findIndex((s) => s.key === step);
  const canContinue = step === "iv" ? !!iv : stepDone(view, step);

  if (loading) return <p className="text-sm text-slate-500" data-voice-cal>Loading your voice...</p>;
  if (!view || !iv) return <p className="text-sm text-rose-700" data-voice-cal role="alert">{err || "Your voice could not be loaded."}</p>;

  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-3 text-slate-900" data-voice-cal data-tour="voice-cal">
      {/* the six steps */}
      <div className="hidden flex-wrap gap-1.5 min-[700px]:flex" role="list" data-tour="voice-steps">
        {STEPS.map((s, i) => (
          <button key={s.key} type="button" role="listitem" onClick={() => go(s.key)} aria-current={step === s.key ? "step" : undefined}
            className={`min-h-[40px] rounded-[10px] border px-3 text-sm ${step === s.key ? "font-bold" : "text-slate-500"}`}
            style={step === s.key ? { borderColor: UV, color: "#6a1fe0", background: "#f2eaff" } : { borderColor: "#d8dce7" }}>
            {i + 1} {s.label}{stepDone(view, s.key) && step !== s.key ? <span className="font-bold text-teal-700"> &#10003;</span> : null}
          </button>
        ))}
      </div>
      <div>
        <h2 className="text-lg font-bold" data-voice-step={step}>{STEPS[idx].title}</h2>
        <p className="text-[13px] text-slate-500">Step {idx + 1} of 6{STEP_SUB[step] ? ` · ${off ? "skipped" : STEP_SUB[step]}` : ""}</p>
      </div>
      {/* A failed sample or picture request stops the asking (no retry loop); Try again clears it and asks once more
          (click test 10 Dec 2026: a held call left the round saying "being written" with no way on). */}
      {err && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
          <span className="flex-1">{err}</span>
          {rankStep && <button type="button" className="min-h-[44px] rounded-[10px] border border-rose-300 bg-white px-3.5 font-semibold text-rose-800" onClick={() => setErr(null)} data-voice-retry>Try again</button>}
        </div>
      )}
      {busy && <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600" role="status" data-voice-busy>{busy}</p>}

      {step === "iv" && <InterviewStep iv={iv} q={q} setQ={setQ} ivSet={ivSet} toggleUnsure={toggleUnsure} avoidIn={avoidIn} setAvoidIn={setAvoidIn} across={view.choices.across} />}
      {rankStep && channel && (
        <RankStep view={view} step={rankStep} channel={channel} tab={tab} setTab={(t) => { setTabs((x) => ({ ...x, [rankStep]: t })); setFlash(null); setMsg(null); }}
          draftOf={draftOf} setDraft={setDraft} saveRound={saveRound} flash={flash} msg={msg} business={business} brand={brand} pictures={pictures} kit={kit}
          setBlogOff={setBlogOff} held={!!err && !busy} />
      )}
      {step === "done" && <DoneStep view={view} home={home} goStep={go} rerun={rerun} setMix={setMix} flash={flash} />}

      {/* inside-the-step navigation (the wizard's own footer moves between setup steps) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3" data-tour="voice-nav">
        <button type="button" className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 text-sm font-semibold disabled:opacity-45"
          disabled={idx === 0} onClick={() => go(STEPS[Math.max(0, idx - 1)].key)}>&larr; Back</button>
        {step === "iv" && (
          <span className="flex gap-2">
            <button type="button" className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 text-sm font-semibold disabled:opacity-45" disabled={q === 0} onClick={() => setQ(q - 1)}>Previous question</button>
            {q < QUESTIONS.length - 1 && <button type="button" className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 text-sm font-semibold" onClick={() => setQ(q + 1)}>Next question</button>}
          </span>
        )}
        {step !== "done" && (
          <button type="button" className="min-h-[44px] rounded-[10px] px-4 text-sm font-semibold text-white disabled:opacity-45" style={{ background: UV }}
            disabled={!canContinue || !!busy} onClick={() => go(STEPS[idx + 1].key)} data-voice-continue
            title={canContinue ? undefined : "Rank until this step is done (or skip it)"}>
            <span className="hidden min-[700px]:inline">Save &amp; </span>Continue &rarr;
          </button>
        )}
      </div>
    </div>
  );
}

// -- 1. interview -----------------------------------------------------------------------------------------------------

function InterviewStep({ iv, q, setQ, ivSet, toggleUnsure, avoidIn, setAvoidIn, across }: {
  iv: Interview; q: number; setQ: (n: number) => void; ivSet: (p: Partial<Interview>) => void; toggleUnsure: (id: string) => void;
  avoidIn: string; setAvoidIn: (s: string) => void; across: string[];
}) {
  const [id, heading, help] = QUESTIONS[q];
  const unsure = !!iv.unsure[id as string];
  const [note, setNote] = useState<string | null>(null);
  const dim = unsure ? "pointer-events-none opacity-40" : "";
  const chip = (on: boolean, warn = false) =>
    `min-h-[44px] rounded-full border px-3.5 text-[15px] ${on ? (warn ? "border-orange-700 bg-orange-50 text-orange-800 font-semibold" : "font-semibold") : "border-slate-300 bg-white"}`;
  const addAvoid = () => { const w = avoidIn.trim(); if (w && !iv.avoid.includes(w)) ivSet({ avoid: [...iv.avoid, w] }); setAvoidIn(""); };
  let body: JSX.Element;
  if (id === "across") {
    // Words carried in from the Brief that are not one of the chips are drawn as chips too, so they can be seen and
    // dropped (click test 10 Dec 2026: two hidden Brief words blocked every pick with "Pick up to 3").
    const words = [...across, ...iv.across.filter((w) => !across.includes(w))];
    body = <div className={`flex flex-wrap gap-2 ${dim}`}>{words.map((w) => {
      const on = iv.across.includes(w);
      return <button key={w} type="button" aria-pressed={on} className={chip(on)} style={on ? { borderColor: UV, color: "#6a1fe0", background: "#f2eaff" } : undefined}
        onClick={() => { if (on) { ivSet({ across: iv.across.filter((x) => x !== w) }); setNote(null); } else if (iv.across.length < 3) { ivSet({ across: [...iv.across, w] }); setNote(null); } else setNote("Pick up to 3. Tap one to drop it first."); }}>{w}</button>;
    })}</div>;
  } else if (id === "avoid") {
    body = <div className={dim}>
      <div className="flex flex-wrap gap-2">{iv.avoid.map((w, i) => (
        <button key={w + i} type="button" aria-pressed="true" aria-label={`Remove ${w}`} className={chip(true, true)} onClick={() => ivSet({ avoid: iv.avoid.filter((_, j) => j !== i) })}>{w} &times;</button>
      ))}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        <input className="min-h-[44px] flex-[1_1_200px] rounded-[10px] border border-slate-300 px-3" placeholder="Add a word or phrase" aria-label="Add a word or phrase"
          value={avoidIn} onChange={(e) => setAvoidIn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addAvoid(); } }} />
        <button type="button" className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 font-semibold" onClick={addAvoid}>Add</button>
      </div>
    </div>;
  } else if (id === "person") {
    body = <div className={`inline-flex overflow-hidden rounded-xl border border-slate-300 ${dim}`}>{([["i", "\"I\""], ["we", "\"We\""], ["both", "Both"]] as Array<[Person, string]>).map(([k, n]) => (
      <button key={k} type="button" aria-pressed={iv.person === k} className="min-h-[44px] border-r border-slate-300 px-4 last:border-r-0"
        style={iv.person === k ? { background: MID, color: "#fff", fontWeight: 600 } : undefined} onClick={() => ivSet({ person: k })}>{n}</button>
    ))}</div>;
  } else if (id === "bring") {
    body = <div className={dim}>
      {iv.bring.map((b, i) => (
        <div key={i} className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <input className="min-h-[44px] rounded-[10px] border border-slate-300 px-3" value={b.text} aria-label={`What you bring ${i + 1}`} placeholder="A fact about how you work, like how long you've done it"
            onChange={(e) => ivSet({ bring: iv.bring.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
          <label className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap text-sm">
            <input type="checkbox" className="h-5 w-5" checked={b.social} onChange={(e) => ivSet({ bring: iv.bring.map((x, j) => (j === i ? { ...x, social: e.target.checked } : x)) })} />OK for social
          </label>
        </div>
      ))}
      {iv.bring.length < 6 && <button type="button" className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 text-sm font-semibold" onClick={() => ivSet({ bring: [...iv.bring, { label: "", text: "", social: true }] })}>Add another</button>}
    </div>;
  } else if (id === "who") {
    body = <textarea className={`min-h-[90px] w-full rounded-[10px] border border-slate-300 p-3 ${dim}`} aria-label="Who you talk to" value={iv.who} onChange={(e) => ivSet({ who: e.target.value })} />;
  } else if (id === "ask") {
    body = <div className={`grid gap-2 min-[700px]:grid-cols-3 ${dim}`}>{(Object.keys(ASK_WORDS) as Ask[]).map((k) => (
      <button key={k} type="button" aria-pressed={iv.ask === k} className="min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left"
        style={iv.ask === k ? { border: `2px solid ${UV}`, background: "#f2eaff" } : { borderColor: "#d8dce7" }} onClick={() => ivSet({ ask: k })}>
        <b className="block">{ASK_WORDS[k][0]}</b><span className="text-sm text-slate-500">{ASK_WORDS[k][1]}</span>
      </button>
    ))}</div>;
  } else {
    body = <textarea rows={5} className="min-h-[90px] w-full rounded-[10px] border border-slate-300 p-3" aria-label="Something you wrote" placeholder="Paste a post, an email or a page you wrote" value={iv.sample} onChange={(e) => ivSet({ sample: e.target.value })} />;
  }
  return (
    <div data-voice-interview>
      <div className="mb-3 flex items-start gap-2.5 rounded-xl bg-slate-100 px-3.5 py-3">
        <IdaOrb size={26} />
        <p className="max-w-[72ch]">A few short questions so I write like you. Every one has "I'm not sure", and you can change any answer later in Settings.</p>
      </div>
      {/* One row of seven: it swipes on a narrow phone instead of wrapping (click test 10 Dec 2026, 390 wide). */}
      <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Questions" data-tour="voice-questions">
        {QUESTIONS.map((x, i) => (
          <button key={x[0]} type="button" aria-current={i === q} aria-label={`Question ${i + 1}: ${x[1]}`} onClick={() => setQ(i)}
            className={`h-11 min-w-[44px] shrink-0 rounded-full border font-semibold ${i < q ? "border-teal-700 text-teal-700" : "border-slate-300"}`}
            style={i === q ? { background: MID, color: "#fff", borderColor: MID } : undefined}>{i + 1}</button>
        ))}
      </div>
      <h3 className="mb-1 text-xl font-bold">{heading}</h3>
      <p className="mb-3 text-slate-500">{help}</p>
      {body}
      {note && <p className="mt-2 text-sm text-orange-800" role="status">{note}</p>}
      {id !== "sample" && (
        <div className="mt-3.5">
          <button type="button" aria-pressed={unsure} className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 text-sm font-semibold" onClick={() => toggleUnsure(id as string)}>
            {unsure ? "Answer it after all" : "I'm not sure"}
          </button>
          {unsure && <p className="mt-2 text-sm text-slate-500">Fine to leave. IDA suggests one from your other answers, and you can change it later.</p>}
        </div>
      )}
    </div>
  );
}

// -- 2-5. ranking -----------------------------------------------------------------------------------------------------

function RankStep({ view, step, channel, tab, setTab, draftOf, setDraft, saveRound, flash, msg, business, brand, setBlogOff, pictures, kit, held }: {
  view: View; step: RankStepKey; channel: Channel; tab: TabSel; setTab: (t: TabSel) => void;
  draftOf: (ch: Channel, i: number) => Round; setDraft: (ch: Channel, i: number, f: (r: Round) => Round) => void;
  saveRound: (ch: Channel, i: number) => void; flash: string | null; msg: { text: string; err: boolean } | null;
  business: string; brand: string; setBlogOff: (v: boolean) => void; pictures: LookPictures | null; kit: unknown; held: boolean;
}) {
  const text = isTextChannel(channel);
  const design = isDesignChannel(channel);
  const topics = view.plan?.topics || [];
  const grid = useRef<HTMLDivElement | null>(null);
  const blogStep = step === "bt" || step === "bv";
  const off = view.state.blogOff;

  const offRow = blogStep ? (
    <div className="flex flex-wrap items-center gap-2.5">
      {step === "bv" && off ? (
        <>
          <p className="flex-1 rounded-[10px] bg-slate-100 px-3.5 py-3 text-sm">Skipped, because you said you don't blog.</p>
          <button type="button" className="min-h-[44px] rounded-[10px] border border-slate-300 px-4 text-sm font-semibold" onClick={() => setBlogOff(false)}>I do blog after all</button>
        </>
      ) : (
        <button type="button" aria-pressed={off} data-tour="voice-blog-off" className={`min-h-[44px] rounded-[10px] border px-4 text-sm font-semibold ${off ? "border-orange-700 bg-orange-50 text-orange-800" : "border-slate-300"}`} onClick={() => setBlogOff(!off)}>
          {off ? "Undo: we do blog" : "We don't blog: skip this"}
        </button>
      )}
    </div>
  ) : null;
  if (blogStep && off) {
    return <div className="flex flex-col gap-3">{offRow}{step === "bt" && <p className="rounded-[10px] bg-slate-100 px-3.5 py-3 text-sm">Skipped. IDA won't plan blog posts. You can turn it on later in Settings.</p>}</div>;
  }

  const tabStrip = (
    // One row: on a phone it swipes sideways instead of wrapping to a second row (click test 10 Dec 2026, 390 wide).
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 min-[700px]:flex-wrap min-[700px]:overflow-visible" role="tablist" aria-label={text ? "Topics" : "Rounds"} data-tour="voice-tabs">
      {tabsOf(view, step).map((t) => {
        const sel = tab !== "res" && tab.ch === t.ch && tab.i === t.i;
        return (
          <button key={`${t.ch}${t.i}`} type="button" role="tab" aria-selected={sel} onClick={() => setTab({ ch: t.ch, i: t.i })} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[15px]"
            style={sel ? { background: UV, borderColor: UV, color: "#fff", fontWeight: 600 } : { borderColor: "#d8dce7" }} data-voice-tab={`${t.ch}${t.i}`}>
            {isTextChannel(t.ch) ? <>{t.i + 1}<span className="hidden min-[700px]:inline">. {topics[t.i]?.short || "Topic"}</span></> : t.label}
            {t.saved && <span className={sel ? "font-bold" : "font-bold text-teal-700"}> &#10003;</span>}
          </button>
        );
      })}
      <button type="button" role="tab" aria-selected={tab === "res"} onClick={() => setTab("res")} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[15px]"
        style={tab === "res" ? { background: UV, borderColor: UV, color: "#fff", fontWeight: 600 } : { borderColor: "#d8dce7" }} data-tour="voice-results-tab">Results</button>
    </div>
  );

  if (tab === "res") return <div className="flex flex-col gap-3">{offRow}{tabStrip}{flash && <Flash text={flash} />}<Results view={view} step={step} /></div>;

  const i = tab.i;
  const d = draftOf(channel, i);
  const why = text ? view.choices.textWhy : view.choices.visualWhy;
  const prevRewritten = text ? (view as View & { rewritten?: Record<string, Array<string[] | null>> }).rewritten?.[channel]?.[i] || [] : [];
  const styles = text ? (view.plan?.styles || []) : design ? (view.designs || []) : view.directions;
  const nameOf = (k: StyleKey) => styles.find((s) => s.key === k);
  const samples = channel === "social" ? view.social[i] : channel === "blog" ? view.blog[i] : null;
  const words = !text && view.visual ? (isBlogChannel(channel) ? view.visual.blog[i] : view.visual.social[i]) : null;
  const topPicture = design ? topPictureKey(view, channel) : null;
  const topPictureName = topPicture ? view.directions.find((d0) => d0.key === topPicture)?.name : null;
  const said = words ? (isBlogChannel(channel) ? words.headline || "" : `${words.l1 || ""} ${words.l2 || ""}`.trim()) : "";
  const ready = text ? !!samples : !!words;
  const label = text ? (channel === "social" ? "Post" : "Read") : design ? "Design" : "Picture";

  const head = text ? (
    <div>
      <h3 className="text-lg font-bold">{i + 1}. {topics[i]?.title || "Topic"}</h3>
      <p className="text-sm text-slate-500">{topics[i]?.source ? `From your answers: ${topics[i].source}. ` : ""}Rank 1 (most like you) to 5. Ties are fine: give two the same number. One sent back for a redo needs no rank.</p>
    </div>
  ) : (
    <div>
      <h3 className="text-lg font-bold">{design ? "Design" : "Picture"} {i + 1} of up to 3{said ? `: "${said}"` : ""}</h3>
      <p className="text-sm text-slate-500">{design
        ? `Same words${topPictureName ? ` and your top picture (${topPictureName})` : ""} on all five; each is a whole different design. Rank 1 (most like you) to 5. Ties are fine.`
        : "Same words and the same plain frame on all five; only the picture changes. Rank 1 (most like you) to 5. Ties are fine."}</p>
      <p className="mt-1 text-[13px] text-slate-500">{channel === "socialPicture" || channel === "socialDesign" ? "The words are in your top text style. " : ""}Made the way your real posts are made: your own photos where they fit, else IDA's pictures, in IDA's own templates. If your order is the same twice in a row, this part is done.</p>
    </div>
  );

  const skipBox = text ? (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" data-tour="voice-skip-topic">
      <button type="button" aria-pressed={!!d.skip} className={`min-h-[44px] rounded-[10px] border px-4 text-sm font-semibold ${d.skip ? "border-orange-700 bg-orange-50 text-orange-800" : "border-slate-300 bg-white"}`}
        onClick={() => setDraft(channel, i, (r) => ({ ...r, skip: r.skip ? null : { note: "" } }))}>{d.skip ? "Topic skipped (undo)" : "Not a topic I'd post"}</button>
      {d.skip && (
        <div className="mt-2.5 flex flex-wrap gap-2.5">
          <input className="min-h-[44px] flex-[1_1_240px] rounded-[10px] border border-slate-300 px-3" placeholder="What would you post about instead? (optional)" aria-label="What would you post about instead"
            value={d.skip.note} onChange={(e) => setDraft(channel, i, (r) => ({ ...r, skip: { note: e.target.value } }))} />
          <button type="button" className="min-h-[44px] rounded-[10px] px-4 text-sm font-semibold text-white" style={{ background: UV }} onClick={() => saveRound(channel, i)}>Save and skip</button>
        </div>
      )}
    </div>
  ) : null;

  const card = (k: StyleKey, pos: number) => {
    const r = d.redo[k];
    let content: JSX.Element | null = null;
    if (channel === "social" && samples) {
      const p = (samples as Record<string, { l1: string; l2: string; cap: string }>)[k];
      content = p ? (
        <>
          <div className="relative flex aspect-[4/5] flex-col justify-center overflow-hidden rounded-xl px-3.5 py-4 text-[#fbf5ec]" style={{ background: brand }} role="img" aria-label={`${p.l1} ${p.l2}`}>
            <div className="text-lg font-extrabold leading-tight min-[700px]:text-[22px]">{p.l1}</div>
            <div className="mt-2 text-lg font-extrabold leading-tight text-[#f3c89b] min-[700px]:text-[22px]">{p.l2}</div>
            <div className="absolute inset-x-3.5 bottom-2.5 overflow-hidden whitespace-nowrap border-t border-white/30 pt-1.5 text-[10px] font-bold">{business}</div>
          </div>
          <p className="text-sm min-[700px]:text-[15px]"><span className="text-slate-500">Caption:</span> {p.cap}</p>
        </>
      ) : null;
    } else if (channel === "blog" && samples) {
      const b = (samples as Record<string, { title: string; body: string }>)[k];
      content = b ? (
        <>
          <div><h4 className="mb-1 text-[15px] font-bold min-[700px]:text-[17px]">{b.title}</h4><p className="text-sm leading-normal min-[700px]:text-[15px]">{b.body}</p></div>
          <p className="text-[13px] text-slate-500">{readLength(b.body)}</p>
        </>
      ) : null;
    } else if (words) {
      const lc = lookCard({ type: view.businessType, key: k, channel, round: i, w: words as LookWords, pictures, business, kit, topPicture });
      content = (
        <>
          <LookImage card={lc} cacheKey={`${channel}:${i}:${k}:${lc.kind === "render" ? `${String((lc.job.fields as { visual?: string }).visual)}${String((lc.job.fields as { photo?: string }).photo || "").length}` : ""}`} alt={`${nameOf(k)?.name || "Look"}: ${said}`} blog={isBlogChannel(channel)} />
          <p className="text-[13px]"><b>{nameOf(k)?.name}</b> <span className="text-slate-500">{nameOf(k)?.what}</span></p>
        </>
      );
    }
    return (
      <article key={k} aria-label={`${label} ${pos}`} data-voice-card={k}
        className={`flex snap-start flex-col gap-2 rounded-xl border p-2.5 min-[700px]:col-span-2 min-[700px]:p-3.5 ${isBlogChannel(channel) ? "flex-[0_0_86%]" : "flex-[0_0_calc(50%-5px)]"} ${pos === 4 ? "min-[700px]:col-start-2" : ""} ${pos === 5 ? "min-[700px]:col-start-4" : ""} ${r ? "border-orange-700 bg-orange-50" : "border-slate-200 bg-white"}`}>
        <div className="text-xs font-bold uppercase tracking-[.08em] text-slate-500">{label} {pos}</div>
        {content}
        {prevRewritten.includes(k) && <div className="rounded-lg bg-teal-50 px-2 py-1 text-[13px] text-teal-700">Rewritten from your redo</div>}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <select aria-label={`Rank for ${label.toLowerCase()} ${pos}`} disabled={!!r} value={d.ranks[k] ?? ""} className="min-h-[44px] flex-[1_1_128px] rounded-[10px] border border-slate-300 bg-white px-2 text-[15px] disabled:opacity-45"
            onChange={(e) => setDraft(channel, i, (x) => { const ranks = { ...x.ranks }; if (e.target.value) ranks[k] = Number(e.target.value); else delete ranks[k]; return { ...x, ranks }; })}>
            <option value="">Rank...</option>
            {[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{rankLabel(v)}</option>)}
          </select>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-1.5 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={!!r} onChange={(e) => setDraft(channel, i, (x) => {
              const redo = { ...x.redo }; const ranks = { ...x.ranks };
              if (e.target.checked) { redo[k] = { reasons: [], note: "" }; delete ranks[k]; } else delete redo[k];
              return { ...x, redo, ranks };
            })} />Redo this one
          </label>
        </div>
        {r && (
          <div className="flex flex-wrap gap-1.5">
            {why.map((w) => {
              const on = r.reasons.includes(w);
              return <button key={w} type="button" aria-pressed={on} className={`min-h-[40px] rounded-full border px-2.5 text-[13px] ${on ? "border-orange-700 bg-orange-100 font-semibold text-orange-800" : "border-slate-300 bg-white"}`}
                onClick={() => setDraft(channel, i, (x) => ({ ...x, redo: { ...x.redo, [k]: { ...r, reasons: on ? r.reasons.filter((y) => y !== w) : [...r.reasons, w] } } }))}>{w}</button>;
            })}
            <textarea rows={2} className="w-full rounded-[10px] border border-slate-300 p-2 text-[15px]" placeholder="Anything else? (optional)" aria-label="Anything else" value={r.note}
              onChange={(e) => setDraft(channel, i, (x) => ({ ...x, redo: { ...x.redo, [k]: { ...r, note: e.target.value } } }))} />
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {offRow}
      {tabStrip}
      {flash && <Flash text={flash} />}
      {head}
      {skipBox}
      {!d.skip && (ready ? (
        <>
          <div className="flex items-center gap-1.5 min-[700px]:hidden" data-voice-swipe>
            <span className="flex-1 text-[13px] text-slate-500">Swipe for all five</span>
            <button type="button" aria-label="Previous cards" className="min-h-[44px] min-w-[44px] rounded-[10px] border border-slate-300 text-xl" onClick={() => grid.current?.scrollBy({ left: -((grid.current.firstElementChild as HTMLElement)?.offsetWidth + 10 || 200), behavior: "smooth" })}>&lsaquo;</button>
            <button type="button" aria-label="Next cards" className="min-h-[44px] min-w-[44px] rounded-[10px] border border-slate-300 text-xl" onClick={() => grid.current?.scrollBy({ left: (grid.current.firstElementChild as HTMLElement)?.offsetWidth + 10 || 200, behavior: "smooth" })}>&rsaquo;</button>
          </div>
          <div ref={grid} data-tour="voice-cards" data-voice-grid={`${channel}${i}`}
            className="flex snap-x snap-mandatory items-start gap-2.5 overflow-x-auto pb-1.5 min-[700px]:grid min-[700px]:grid-cols-6 min-[700px]:gap-4 min-[700px]:overflow-visible">
            {cardOrder(channel, i).map((k, j) => card(k, j + 1))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" className="min-h-[44px] rounded-[10px] px-4 text-sm font-semibold text-white" style={{ background: UV }} onClick={() => saveRound(channel, i)} data-tour="voice-save-round">
              Save this {text ? "topic" : "round"}
            </button>
            {msg && <span className={`text-sm ${msg.err ? "text-orange-800" : "text-teal-700"}`} role="status">{msg.text}</span>}
          </div>
        </>
      ) : <p className="text-sm text-slate-500">{held ? `The samples for this ${text ? "topic" : "round"} are not written yet: press Try again above.` : `The samples for this ${text ? "topic" : "round"} are being written...`}</p>)}
      {d.skip && msg && <p className={`text-sm ${msg.err ? "text-orange-800" : "text-teal-700"}`} role="status">{msg.text}</p>}
    </div>
  );
}

function Flash({ text }: { text: string }) {
  return <p className="rounded-lg bg-teal-50 px-2.5 py-1.5 text-sm text-teal-700" role="status" data-voice-flash>{text}</p>;
}

function Results({ view, step }: { view: View; step: RankStepKey }) {
  return <div className="flex flex-col gap-4">{STEP_PARTS[step].map((ch) => <ResultTable key={ch} view={view} channel={ch} two={STEP_PARTS[step].length > 1} />)}</div>;
}

function ResultTable({ view, channel, two }: { view: View; channel: Channel; two: boolean }) {
  const text = isTextChannel(channel);
  const words = PART_WORDS[channel];
  const o = orderOf(view, channel);
  const heading = two ? <h3 className="text-base font-bold">{words.heading}</h3> : null;
  if (!o) return <div className="flex flex-col gap-2">{heading}<p className="rounded-[10px] bg-slate-100 px-3.5 py-3 text-sm">Nothing ranked yet. Save at least one {words.noun} and your order shows here.</p></div>;
  const top = topPick(view, channel)!;
  const st = setOf(view, channel);
  const check = channel === "social" ? view.state.result?.sampleCheck : null;
  return (
    <div className="flex flex-col gap-3" data-voice-results={channel}>
      {heading}
      <div className="rounded-xl border px-3.5 py-2.5" style={{ borderColor: UV, background: "#f2eaff" }}>
        <span className="text-[13px] text-slate-500">Your top pick{st.done ? "" : ` so far (${st.ranked} ranked; it settles when your order holds twice)`}</span><br />
        <b>{top.row.name}</b> <span className="text-sm text-slate-500">{top.row.what}</span>
        {top.close && top.second && <p className="mt-1 text-sm">Close call with {top.second.name}. That's low confidence for now; IDA settles it from the drafts you approve and edit.</p>}
      </div>
      {check && (check.match
        ? <p className="text-sm text-slate-500">The sample you pasted reads like your top pick. Good match.</p>
        : <p className="rounded-[10px] bg-slate-100 px-3.5 py-3 text-sm">The sample you pasted reads more like "{check.nearest?.name || check.sampleKind}" than your top pick. IDA uses both and learns which is right from what you approve.</p>)}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[15px]">
          <thead><tr className="text-left text-[13px] text-slate-500"><th className="border-b p-2 font-semibold">Place</th><th className="border-b p-2 font-semibold">{words.heading}</th><th className="border-b p-2 font-semibold">Avg rank</th><th className="border-b p-2 font-semibold">Redos</th></tr></thead>
          <tbody>
            {o.order.map((r) => (
              <tr key={r.key} className="align-top">
                <td className="whitespace-nowrap border-b p-2">{r.avg == null ? "–" : `${r.place}${r.tie ? "=" : ""}`}</td>
                <td className="border-b p-2"><b>{r.name}</b>{r.close && <span className="ml-1 inline-block rounded-full bg-slate-100 px-2 text-xs font-semibold text-slate-500">close call</span>}<br /><span className="text-[13px] text-slate-500">{r.what}</span></td>
                <td className="whitespace-nowrap border-b p-2">{r.avg == null ? "–" : r.avg.toFixed(1)}</td>
                <td className="whitespace-nowrap border-b p-2">{r.redos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-500">Lower average = more like you. Your order sets how often each one is used, never just one.{text ? " Skipped topics never count as a preference." : " Your real photos are used where you have them."}</p>
    </div>
  );
}

// -- 6. done ----------------------------------------------------------------------------------------------------------

export const SPARK_SENDERS_ROUTE = "/app/services/spark_senders";
export const BRAND_VOICE_ROUTE = "/app/services/my_brand_voice?tab=voice";

function DoneStep({ view, home, goStep, rerun, setMix, flash }: { view: View; home: "wizard" | "settings"; goStep: (s: StepKey) => void; rerun: () => void; setMix: (m: Mix) => void; flash: string | null }) {
  const pick = (chs: Channel[], lab: string, st: StepKey) => {
    const key = chs.join("-");
    if (isBlogChannel(chs[0]) && view.state.blogOff) return <div key={key} className="rounded-xl border border-slate-200 px-3.5 py-3"><span className="text-[13px] font-semibold text-slate-500">{lab}</span><b className="block text-[17px]">Skipped</b><span className="text-sm text-slate-500">You don't blog.</span></div>;
    const tops = chs.map((ch) => ({ ch, t: topPick(view, ch) }));
    if (!tops.some((x) => x.t)) return <div key={key} className="rounded-xl border border-slate-200 px-3.5 py-3"><span className="text-[13px] font-semibold text-slate-500">{lab}</span><b className="block text-[17px]">Not ranked yet</b><button type="button" className="min-h-[44px] text-sm font-semibold" style={{ color: "#6a1fe0" }} onClick={() => goStep(st)}>Rank it now</button></div>;
    return (
      <div key={key} className="rounded-xl border border-slate-200 px-3.5 py-3" data-voice-pick={key}>
        <span className="text-[13px] font-semibold text-slate-500">{lab}</span>
        {tops.map(({ ch, t }) => (
          <div key={ch} className="mt-0.5">
            {chs.length > 1 && <span className="text-[12px] uppercase tracking-[.06em] text-slate-500">{PART_WORDS[ch].heading}: </span>}
            <b className="text-[17px]">{t ? t.row.name : "Not ranked yet"}</b>
            {t && <span className="block text-sm text-slate-500">{t.row.what}</span>}
            {t?.close && <span className="mt-1 block w-fit rounded-full bg-slate-100 px-2 text-xs font-semibold text-slate-500">close call: settles from your approvals</span>}
          </div>
        ))}
      </div>
    );
  };
  const mix: Mix = (view.state.mix as Mix) || "normal";
  return (
    <div className="flex flex-col gap-3" data-voice-done>
      <div className="flex items-start gap-2.5 rounded-xl bg-slate-100 px-3.5 py-3">
        <IdaOrb size={26} />
        <p className="max-w-[72ch]">Done. This is how I'll write and what your posts will look like. It keeps learning from the drafts you approve and edit.</p>
      </div>
      <div className="grid gap-2.5 min-[760px]:grid-cols-2" data-tour="voice-picks">
        {pick(["social"], "Social text", "st")}{pick(["blog"], "Blog text", "bt")}{pick(["socialPicture", "socialDesign"], "Social look", "sv")}{pick(["blogPicture", "blogDesign"], "Blog featured image", "bv")}
      </div>
      {/* No pigeonholing (Brandon 10 Dec 2026): the order sets weights; a share of posts tries something new. */}
      <div className="rounded-xl border border-slate-200 px-3.5 py-3" data-tour="voice-mix">
        <span className="text-[13px] font-semibold text-slate-500">Mix it up</span>
        <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Mix it up">
          {(["less", "normal", "more"] as Mix[]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mix === m} onClick={() => setMix(m)} className="min-h-[44px] rounded-full border px-3.5 text-sm"
              style={mix === m ? { background: UV, borderColor: UV, color: "#fff", fontWeight: 600 } : { borderColor: "#d8dce7" }} data-voice-mix={m}>{MIX_WORDS[m]}</button>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-slate-500">{mixLine(mix, view.mixShares || MIX_SHARES)}</p>
        {flash && <Flash text={flash} />}
      </div>
      <div className="grid gap-2.5 min-[760px]:grid-cols-2">
        <p className="rounded-[10px] bg-slate-100 px-3.5 py-3 text-sm">{home === "settings" ? "Re-run any time here: your answers are kept and the last result is used until the new one is ranked." : "Re-run any time in Settings › IDA › Voice."}</p>
        <p className="rounded-[10px] bg-slate-100 px-3.5 py-3 text-sm" data-tour="voice-email-spark">Email voice is set in SPARK. <Link className="font-semibold underline" to={SPARK_SENDERS_ROUTE} style={{ color: "#6a1fe0" }}>Open SPARK senders</Link></p>
      </div>
      {home === "settings" && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" className="min-h-[44px] rounded-[10px] px-4 text-sm font-semibold text-white" style={{ background: UV }} onClick={rerun} data-tour="voice-rerun">Re-run</button>
          <Link className="flex min-h-[44px] items-center rounded-[10px] border border-slate-300 px-4 text-sm font-semibold" to={BRAND_VOICE_ROUTE} data-tour="voice-brand-kit">Voice examples, keywords and avoid list (Brand kit)</Link>
        </div>
      )}
    </div>
  );
}

// -- one look card's picture: ARION's real template drawn by the render page's own code (lazy loaded) ------------------

const RENDERED = new Map<string, Promise<string | null>>();

/** A short hash of a string (the render cache key). PURE. */
function hashOf(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/**
 * The render cache key: the card's place plus everything drawn (business, kit, words, design, the picture's tail), so
 * new words, a re-run or another business never show an old drawing (Gate E 12 Dec 2026). PURE.
 */
export function lookRenderKey(place: string, card: LookCard): string {
  if (card.kind !== "render") return place;
  const f = card.job.fields as { photo?: string };
  const photo = typeof f.photo === "string" ? `${f.photo.length}:${f.photo.slice(-64)}` : "";
  return `${place}|${hashOf(JSON.stringify({ ...card.job, fields: { ...card.job.fields, photo } }))}`;
}

function renderLook(key: string, card: Extract<LookCard, { kind: "render" }>): Promise<string | null> {
  if (!RENDERED.has(key)) {
    const made = import("../../render/socialRender")
      .then((m) => m.idaSocialRender(card.job as unknown as Parameters<typeof m.idaSocialRender>[0]))
      .then((out) => pngOfRender(out as { ok: boolean; base64?: string; mime?: string }))
      .catch(() => null)
      // A failed drawing is not kept: opening the round again draws it again.
      .then((s) => { if (!s) RENDERED.delete(key); return s; });
    RENDERED.set(key, made);
  }
  return RENDERED.get(key)!;
}

function LookImage({ card, cacheKey, alt, blog }: { card: LookCard; cacheKey: string; alt: string; blog: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const key = lookRenderKey(cacheKey, card);
  const cardNow = useRef(card);
  cardNow.current = card;
  // Keyed on what is drawn, not the card object (a new object each render drew it again and flickered).
  useEffect(() => {
    const c = cardNow.current;
    setFailed(false);
    if (c.kind !== "render") { setSrc(null); return; }
    let live = true;
    setSrc(null);
    renderLook(key, c).then((s) => { if (!live) return; if (s) setSrc(s); else setFailed(true); });
    return () => { live = false; };
  }, [key]);
  // 4:5 for both sets: the design card is drawn 1080x1350 whatever the set (Gate E 12 Dec 2026: a square frame cut the
  // blog cards' headline and brand line off).
  const frame = `m-0 overflow-hidden rounded-[10px] bg-slate-100 aspect-[4/5]${blog ? " max-w-[420px]" : ""}`;
  if (card.kind === "missing") return <figure className={`${frame} flex items-center justify-center p-4 text-center text-sm text-slate-600`} data-voice-look="missing">{card.why}</figure>;
  if (failed) return <figure className={`${frame} flex items-center justify-center p-4 text-center text-sm text-slate-600`} data-voice-look="failed">This look could not be drawn just now. Open the round again.</figure>;
  return (
    <figure className="m-0 flex flex-col gap-1.5" data-voice-look={card.kind}>
      {src ? <img src={src} alt={alt} className={`${frame} w-full object-cover`} /> : <div className={`${frame} animate-pulse`} aria-label="Drawing this look" />}
    </figure>
  );
}

export default VoiceCalibration;
// Re-exported for the help pages and tests that name the step's words.
export const VOICE_STEP_KEYS = STYLE_KEYS;
export { SAMPLE_KIND };
