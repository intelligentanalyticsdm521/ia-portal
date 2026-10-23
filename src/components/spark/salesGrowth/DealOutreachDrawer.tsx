// DealOutreachDrawer — SPARK Sales Growth on a deal card or a contact: Call
// (a tel: link and the call log) and Sequence (one-to-one emails sent as the
// rep, stopped on a reply, a booking or an accepted proposal). 23 Oct 2026.
//
// LUMEN routes/salesGrowth.js answers; each tab is its own catalog key
// (spark_sales_click_to_call, spark_sales_sequences). Below Growth the tab
// shows what to buy instead of a form, the same answer the API gives.
// Words: src/lib/salesGrowth.ts.
import { useCallback, useEffect, useState } from "react";
import { Phone, Mail, Lock, Plus, Trash2 } from "lucide-react";
import { SparkDrawer } from "../SparkDrawer";
import { useSalesFeature } from "../../propertyMeasure/useSalesFeature";
import {
  CALL_OUTCOMES, CALLS_KEY, GROWTH_WORDS as W, SEQUENCES_KEY, STOP_WORDS, callLine, defaultSteps, prettyPhone, stepStatusWords,
  type CallOutcome, type SequenceStepDraft,
} from "../../../lib/salesGrowth";

type Api = {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, b: unknown) => Promise<T>;
};

export interface OutreachTarget { kind: "deal" | "contact"; id: number; name?: string | null; title?: string | null }

interface CallRow { id: number; outcome: string; next_step: string | null; notes: string | null; created_at: string; rep: string | null }
interface CallsAnswer { phone: string | null; tel: string | null; name: string | null; calls: CallRow[] }
interface StepRow { id: number; step_no: number; wait_days: number; subject: string; status: string; sent_at: string | null }
interface SequenceRow { id: number; name: string; status: string; stop_reason: string | null; stop_words: string | null; to_email: string; rep_email: string; started_at: string; ended_at: string | null; next_send_at: string | null; steps: StepRow[] }
interface Setup { phone_line: { e164: string } | null; replies_detected: boolean; own_mailbox: boolean; rep: { email: string | null; name: string | null } }

function errorWords(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const m = /^[A-Z ]*API (\d{3}): ([\s\S]*)$/.exec(raw);
  if (m) {
    try { const b = JSON.parse(m[2]) as { message?: string; error?: string }; return b.message || b.error || raw; } catch { /* not JSON */ }
  }
  return raw || "That did not work. Try again in a minute.";
}

function Locked({ needs }: { needs: string }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-center" data-growth-locked>
      <Lock className="mx-auto mb-1 h-4 w-4 text-slate-400" />
      <p className="text-sm text-slate-700">{W.lockedNeeds(needs)}</p>
      <a href="/app/settings/plan-pricing" className="mt-1 inline-block text-xs font-semibold text-[#EF6C33] hover:underline">{W.seePlans}</a>
    </div>
  );
}

export function DealOutreachDrawer({ api, target, initialTab = "call", onClose, onChanged }: {
  api: Api; target: OutreachTarget; initialTab?: "call" | "sequence"; onClose: () => void; onChanged?: (msg: string) => void;
}) {
  const [tab, setTab] = useState<"call" | "sequence">(initialTab);
  const { get } = api;
  const calls = useSalesFeature(CALLS_KEY);
  const seqs = useSalesFeature(SEQUENCES_KEY);
  const base = target.kind === "deal" ? `/api/v1/deals/${target.id}` : `/api/v1/deals/people/${target.id}`;
  const [setup, setSetup] = useState<Setup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Call
  const [callInfo, setCallInfo] = useState<CallsAnswer | null>(null);
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [notes, setNotes] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [callBackAt, setCallBackAt] = useState("");
  const [saving, setSaving] = useState(false);

  // Sequence
  const [sequences, setSequences] = useState<SequenceRow[]>([]);
  const [steps, setSteps] = useState<SequenceStepDraft[]>(defaultSteps());
  const [seqName, setSeqName] = useState("");
  const [repName, setRepName] = useState("");

  const loadSetup = useCallback(async () => {
    try {
      const r = await get<{ data: Setup }>("/api/v1/deals/outreach-setup");
      setSetup(r.data);
      setRepName((n) => n || r.data.rep?.name || "");
    } catch { setSetup(null); }
  }, [get]);
  const loadCalls = useCallback(async () => {
    if (calls.locked) return;
    try { const r = await get<{ data: CallsAnswer }>(`${base}/calls`); setCallInfo(r.data); }
    catch (err) { setError(errorWords(err)); }
  }, [get, base, calls.locked]);
  const loadSequences = useCallback(async () => {
    if (seqs.locked) return;
    try { const r = await get<{ data: SequenceRow[] }>(`${base}/sequences`); setSequences(r.data || []); }
    catch (err) { setError(errorWords(err)); }
  }, [get, base, seqs.locked]);

  useEffect(() => { void loadSetup(); }, [loadSetup]);
  useEffect(() => { if (tab === "call") void loadCalls(); else void loadSequences(); }, [tab, loadCalls, loadSequences]);

  async function saveCall() {
    if (!outcome) return;
    setSaving(true); setError(null);
    try {
      const r = await api.post<{ data: { deal_id: number | null } }>(`${base}/calls`, { outcome, notes, next_step: nextStep, call_back_at: outcome === "call_back" && callBackAt ? new Date(callBackAt).toISOString() : null, phone: callInfo?.phone || null });
      setOutcome(null); setNotes(""); setNextStep(""); setCallBackAt("");
      const words = r?.data?.deal_id ? W.logSaved : W.logSavedPerson;
      setNotice(words);
      onChanged?.(words);
      await loadCalls();
    } catch (err) { setError(errorWords(err)); } finally { setSaving(false); }
  }

  async function startSequence() {
    setSaving(true); setError(null);
    try {
      await api.post(`${base}/sequences`, { name: seqName.trim() || null, rep_name: repName.trim() || null, steps });
      setNotice("The sequence is running. The first email goes out on its own.");
      onChanged?.("A sequence started on the deal.");
      await loadSequences();
    } catch (err) { setError(errorWords(err)); } finally { setSaving(false); }
  }

  async function stop(seq: SequenceRow, replied: boolean) {
    setSaving(true); setError(null);
    try {
      await api.post(`/api/v1/deals/sequences/${seq.id}/stop`, replied ? { replied: true } : {});
      setNotice(replied ? "Stopped: they replied." : "Stopped.");
      onChanged?.(replied ? "The sequence stopped: they replied." : "The sequence stopped.");
      await loadSequences();
    } catch (err) { setError(errorWords(err)); } finally { setSaving(false); }
  }

  const running = sequences.find((s) => s.status === "active") || null;
  const setStep = (i: number, patch: Partial<SequenceStepDraft>) => setSteps((list) => list.map((s, n) => (n === i ? { ...s, ...patch } : s)));

  return (
    <SparkDrawer open onClose={onClose} title={W.drawerTitle(target.name)} subtitle={target.title || undefined}
      footer={<button onClick={onClose} className="spark-btn spark-btn-secondary">Close</button>}>
      <div className="mb-3 flex gap-1.5" role="tablist">
        <button role="tab" aria-selected={tab === "call"} onClick={() => { setTab("call"); setNotice(null); setError(null); }} className={`spark-pill ${tab === "call" ? "spark-pill-active" : ""}`} data-outreach-tab="call">
          <Phone className="mr-1 inline h-3 w-3" />{W.callTab}{calls.locked ? " (Growth)" : ""}
        </button>
        <button role="tab" aria-selected={tab === "sequence"} onClick={() => { setTab("sequence"); setNotice(null); setError(null); }} className={`spark-pill ${tab === "sequence" ? "spark-pill-active" : ""}`} data-outreach-tab="sequence">
          <Mail className="mr-1 inline h-3 w-3" />{W.sequenceTab}{seqs.locked ? " (Growth)" : ""}
        </button>
      </div>

      {tab === "call" && (calls.locked ? <Locked needs={calls.needs} /> : (
        <div className="space-y-3" data-call-tab>
          <div className="rounded-md border border-slate-200 p-3">
            {callInfo?.tel ? (
              <a href={callInfo.tel} className="spark-btn spark-btn-accent inline-flex" data-call-dial>
                <Phone className="h-3.5 w-3.5" /> {W.callButton} {callInfo.phone}
              </a>
            ) : (
              <p className="text-sm text-slate-600" data-call-no-phone>{callInfo ? W.noPhone : "Loading..."}</p>
            )}
            <p className="mt-2 text-xs text-slate-500">{W.callFrom}{setup?.phone_line ? ` ${W.businessLine(prettyPhone(setup.phone_line.e164))}` : ""}</p>
          </div>

          <div className="rounded-md border border-slate-200 p-3" data-call-log>
            <div className="mb-2 text-sm font-medium text-slate-800">{W.logTitle}</div>
            <div className="flex flex-wrap gap-1.5">
              {CALL_OUTCOMES.map((o) => (
                <button key={o.key} onClick={() => setOutcome(o.key)} className={`spark-pill ${outcome === o.key ? "spark-pill-active" : ""}`} data-call-outcome={o.key}>{o.label}</button>
              ))}
            </div>
            {outcome === "call_back" && (
              <div className="spark-field mt-2">
                <label className="spark-field-label">{W.callBackAt}</label>
                <input type="datetime-local" className="spark-field-input" value={callBackAt} onChange={(e) => setCallBackAt(e.target.value)} data-call-back-at />
              </div>
            )}
            <div className="spark-field mt-2">
              <label className="spark-field-label">{W.nextStep}</label>
              <input className="spark-field-input" value={nextStep} onChange={(e) => setNextStep(e.target.value)} placeholder={W.nextStepHint} data-call-next-step />
            </div>
            <div className="spark-field">
              <label className="spark-field-label">{W.notes}</label>
              <textarea className="spark-field-input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} data-call-notes />
            </div>
            <button onClick={() => void saveCall()} disabled={!outcome || saving} className="spark-btn spark-btn-primary" data-call-save>{W.saveCall}</button>
            {notice && <p className="mt-2 text-xs text-emerald-800" role="status" data-outreach-notice>{notice}</p>}
            {error && <p className="mt-2 text-xs text-rose-700" role="alert" data-outreach-error>{error}</p>}
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{W.pastCalls}</div>
            {!callInfo?.calls?.length ? <p className="text-xs text-slate-500">{W.noCalls}</p> : (
              <ul className="space-y-1" data-call-history>
                {callInfo.calls.map((c) => (
                  <li key={c.id} className="rounded border border-slate-100 px-2 py-1 text-xs text-slate-700" data-call-row={c.id}>
                    <span className="font-medium">{callLine(c.outcome, c.next_step)}</span>
                    <span className="text-slate-400"> · {new Date(c.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}{c.rep ? ` · ${c.rep}` : ""}</span>
                    {c.notes && <div className="text-slate-500">{c.notes}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ))}

      {tab === "sequence" && (seqs.locked ? <Locked needs={seqs.needs} /> : (
        <div className="space-y-3" data-sequence-tab>
          <p className="text-xs text-slate-600">{W.sequenceIntro(setup?.rep?.email || null)}</p>
          {setup && !setup.replies_detected && <p className="text-xs text-amber-800" data-replies-manual>{W.repliesManual}</p>}
          {setup && !setup.own_mailbox && <p className="text-[11px] text-slate-500" data-own-mailbox>{W.ownMailbox}</p>}

          {notice && <p className="text-xs text-emerald-800" role="status" data-outreach-notice>{notice}</p>}
          {error && running && <p className="text-xs text-rose-700" role="alert" data-outreach-error>{error}</p>}
          {running ? (
            <div className="rounded-md border border-emerald-200 bg-emerald-50/40 p-3" data-sequence-running={running.id}>
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-slate-900">{running.name}</div>
                <span className="text-[11px] font-semibold text-emerald-700">{W.running}</span>
              </div>
              <div className="text-xs text-slate-500">To {running.to_email} · replies to {running.rep_email}</div>
              <ol className="mt-2 space-y-1">
                {running.steps.map((s) => (
                  <li key={s.id} className="flex justify-between text-xs" data-sequence-step={s.step_no}>
                    <span>{s.step_no}. {s.subject}</span>
                    <span className="text-slate-500" data-step-status>{stepStatusWords(s.status, s.sent_at)}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex gap-1.5">
                <button onClick={() => void stop(running, true)} disabled={saving} className="spark-btn spark-btn-primary" data-sequence-replied>{W.theyReplied}</button>
                <button onClick={() => void stop(running, false)} disabled={saving} className="spark-btn spark-btn-secondary" data-sequence-stop>{W.stopSequence}</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2" data-sequence-new>
              <div className="spark-field">
                <label className="spark-field-label">Name (optional)</label>
                <input className="spark-field-input" value={seqName} onChange={(e) => setSeqName(e.target.value)} placeholder={`Follow-up for ${target.name || "them"}`} data-sequence-name />
              </div>
              <div className="spark-field">
                <label className="spark-field-label">Signed by</label>
                <input className="spark-field-input" value={repName} onChange={(e) => setRepName(e.target.value)} placeholder="Your name" data-sequence-rep-name />
              </div>
              <p className="text-[11px] text-slate-500">{W.mergeHelp}</p>
              {steps.map((s, i) => (
                <div key={i} className="rounded-md border border-slate-200 p-2" data-sequence-draft={i + 1}>
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                    <span className="font-semibold">Email {i + 1}</span>
                    <span className="flex items-center gap-1">
                      <input type="number" min={0} max={60} className="w-14 rounded border border-slate-200 px-1 py-0.5 text-xs" value={s.wait_days}
                        onChange={(e) => setStep(i, { wait_days: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })} data-sequence-wait={i + 1} />
                      <span>{W.waitDays(s.wait_days, i === 0)}</span>
                      {steps.length > 1 && (
                        <button onClick={() => setSteps((l) => l.filter((_x, n) => n !== i))} className="ml-1 text-slate-400 hover:text-rose-600" title={W.removeEmail} data-sequence-remove={i + 1}>
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  </div>
                  <input className="spark-field-input mb-1" value={s.subject} onChange={(e) => setStep(i, { subject: e.target.value })} data-sequence-subject={i + 1} />
                  <textarea className="spark-field-input" rows={3} value={s.body} onChange={(e) => setStep(i, { body: e.target.value })} data-sequence-body={i + 1} />
                </div>
              ))}
              {steps.length < 6 && (
                <button onClick={() => setSteps((l) => [...l, { wait_days: 3, subject: "", body: "" }])} className="text-xs text-emerald-700 hover:underline" data-sequence-add>
                  <Plus className="mr-0.5 inline h-3 w-3" />{W.addEmail}
                </button>
              )}
              <div>
                <button onClick={() => void startSequence()} disabled={saving} className="spark-btn spark-btn-primary" data-sequence-start>{W.startSequence}</button>
                {error && <p className="mt-2 text-xs text-rose-700" role="alert" data-outreach-error>{error}</p>}
              </div>
            </div>
          )}

          {sequences.filter((s) => s.status !== "active").length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Earlier sequences</div>
              <ul className="space-y-1">
                {sequences.filter((s) => s.status !== "active").map((s) => (
                  <li key={s.id} className="rounded border border-slate-100 px-2 py-1 text-xs text-slate-700" data-sequence-ended={s.id}>
                    <span className="font-medium">{s.name}</span>
                    <span className="text-slate-500"> · {s.stop_words || STOP_WORDS[s.stop_reason || ""] || s.status} · {s.steps.filter((x) => x.status === "sent").length} of {s.steps.length} sent</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </SparkDrawer>
  );
}
