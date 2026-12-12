// DealOutreachDrawer — SPARK Sales Growth on a deal card or a contact: Call
// (a tel: link and the call log) and Follow up (a Sales template from Journeys,
// started for this one person). 23 Oct 2026; Follow up 2 Nov 2026.
//
// Follow up replaced the Sequence tab and its separate sequence engine (Sales &
// Leads menu, SCOPE_SALES_LEADS_MENU_BUILD piece 7): the person picks one of
// the Sales templates (LUMEN GET /api/v1/deals/follow-up-templates) and starts
// it (POST .../follow-up { template_key }, lib/salesApi.ts). The run is an
// ordinary journey run: it shows in Journeys, where it can be paused, emails
// as the deal's owner and leaves when they reply, book, sign or the deal closes.
//
// LUMEN routes/salesGrowth.js answers the calls; each tab is its own catalog key
// (spark_sales_click_to_call, spark_sales_sequences for Follow up). Below Growth
// the tab shows what to buy instead of a form, the same answer the API gives;
// a template the plan does not include says what it needs.
// Words: src/lib/salesGrowth.ts.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Phone, Mail, Lock } from "lucide-react";
import { SparkDrawer } from "../SparkDrawer";
import { useSalesFeature } from "../../propertyMeasure/useSalesFeature";
import {
  CALL_OUTCOMES, CALLS_KEY, FOLLOW_UP_KEY, GROWTH_WORDS as W, callLine, lastCallWords, prettyPhone,
  type CallOutcome,
} from "../../../lib/salesGrowth";
import { followUpRunRoute, getFollowUpTemplates, startFollowUp, type FollowUpTemplate } from "../../../lib/salesApi";

type Api = {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, b: unknown) => Promise<T>;
};

export interface OutreachTarget { kind: "deal" | "contact" | "lead"; id: number; name?: string | null; title?: string | null }

interface CallRow { id: number; outcome: string; next_step: string | null; notes: string | null; created_at: string; rep: string | null }
interface CallsAnswer { phone: string | null; tel: string | null; name: string | null; calls: CallRow[] }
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
  api: Api; target: OutreachTarget; initialTab?: "call" | "followup"; onClose: () => void; onChanged?: (msg: string) => void;
}) {
  const [tab, setTab] = useState<"call" | "followup">(initialTab);
  const { get } = api;
  const calls = useSalesFeature(CALLS_KEY);
  const follow = useSalesFeature(FOLLOW_UP_KEY);
  const base = target.kind === "deal" ? `/api/v1/deals/${target.id}` : target.kind === "lead" ? `/api/v1/deals/leads/${target.id}` : `/api/v1/deals/people/${target.id}`;
  const [setup, setSetup] = useState<Setup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Call
  const [callInfo, setCallInfo] = useState<CallsAnswer | null>(null);
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [notes, setNotes] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [callBackAt, setCallBackAt] = useState("");
  // The call just logged: its row is ringed in the history so the owner sees it was written (Codex r5).
  const [justLogged, setJustLogged] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  // Follow up
  const [templates, setTemplates] = useState<FollowUpTemplate[] | null>(null);
  const [templateKey, setTemplateKey] = useState("");
  const [started, setStarted] = useState<string | null>(null);

  const loadSetup = useCallback(async () => {
    try {
      const r = await get<{ data: Setup }>("/api/v1/deals/outreach-setup");
      setSetup(r.data);
    } catch { setSetup(null); }
  }, [get]);
  const loadCalls = useCallback(async () => {
    if (calls.locked) return;
    try { const r = await get<{ data: CallsAnswer }>(`${base}/calls`); setCallInfo(r.data); }
    catch (err) { setError(errorWords(err)); }
  }, [get, base, calls.locked]);
  const loadTemplates = useCallback(async () => {
    if (follow.locked) return;
    try {
      const list = await getFollowUpTemplates(get);
      setTemplates(list);
      setTemplateKey((k) => k || list.find((t) => !t.locked)?.key || "");
    } catch (err) { setTemplates([]); setError(errorWords(err)); }
  }, [get, follow.locked]);

  useEffect(() => { void loadSetup(); }, [loadSetup]);
  useEffect(() => { if (tab === "call") void loadCalls(); else void loadTemplates(); }, [tab, loadCalls, loadTemplates]);

  async function saveCall() {
    if (!outcome) return;
    setSaving(true); setError(null);
    try {
      const r = await api.post<{ data: { deal_id: number | null } }>(`${base}/calls`, { outcome, notes, next_step: nextStep, call_back_at: outcome === "call_back" && callBackAt ? new Date(callBackAt).toISOString() : null, phone: callInfo?.phone || null });
      setOutcome(null); setNotes(""); setNextStep(""); setCallBackAt("");
      const words = r?.data?.deal_id ? W.logSaved : W.logSavedPerson;
      setNotice(words);
      onChanged?.(words);
      const again = await get<{ data: CallsAnswer }>(`${base}/calls`).catch(() => null);
      if (again?.data) { setCallInfo(again.data); setJustLogged(again.data.calls?.[0]?.id ?? null); }
    } catch (err) { setError(errorWords(err)); } finally { setSaving(false); }
  }

  async function startTemplate() {
    const t = templates?.find((x) => x.key === templateKey);
    if (!t || t.locked || target.kind === "lead") return;
    setSaving(true); setError(null);
    try {
      const run = await startFollowUp(api.post, { kind: target.kind, id: target.id }, t.key);
      setStarted(followUpRunRoute(run));
      setNotice(W.followUpStarted);
      onChanged?.(W.followUpStarted);
    } catch (err) { setError(errorWords(err)); } finally { setSaving(false); }
  }

  const picked = templates?.find((x) => x.key === templateKey) || null;

  return (
    <SparkDrawer open onClose={onClose} title={W.drawerTitle(target.name)} subtitle={target.title || undefined}
      footer={<button onClick={onClose} className="spark-btn spark-btn-secondary">Close</button>}>
      <div className="mb-3 flex gap-1.5" role="tablist">
        <button role="tab" aria-selected={tab === "call"} onClick={() => { setTab("call"); setNotice(null); setError(null); }} className={`spark-pill ${tab === "call" ? "spark-pill-active" : ""}`} data-outreach-tab="call">
          <Phone className="mr-1 inline h-3 w-3" />{W.callTab}{calls.locked ? " (Pro)" : ""}
        </button>
        {target.kind !== "lead" && <button role="tab" aria-selected={tab === "followup"} onClick={() => { setTab("followup"); setNotice(null); setError(null); }} className={`spark-pill ${tab === "followup" ? "spark-pill-active" : ""}`} data-outreach-tab="followup">
          <Mail className="mr-1 inline h-3 w-3" />{W.followUpTab}{follow.locked ? " (Pro)" : ""}
        </button>}
      </div>

      {tab === "call" && (calls.locked ? <Locked needs={calls.needs} /> : (
        <div className="space-y-3" data-call-tab>
          {lastCallWords(callInfo?.calls) && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 ring-1 ring-amber-200" data-call-last>{lastCallWords(callInfo?.calls)}</p>
          )}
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
            {notice && <p className="mt-2 rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-900" role="status" data-outreach-notice>{notice}</p>}
            {error && <p className="mt-2 text-xs text-rose-700" role="alert" data-outreach-error>{error}</p>}
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{W.pastCalls}</div>
            {!callInfo?.calls?.length ? <p className="text-xs text-slate-500">{W.noCalls}</p> : (
              <ul className="space-y-1" data-call-history>
                {callInfo.calls.map((c) => (
                  <li key={c.id} className={`rounded border px-2 py-1 text-xs text-slate-700 ${justLogged === c.id ? "border-emerald-300 bg-emerald-50 ring-1 ring-emerald-200" : "border-slate-100"}`} data-call-row={c.id} data-call-just-logged={justLogged === c.id ? "1" : undefined} ref={justLogged === c.id ? (el) => { el?.scrollIntoView({ block: "nearest" }); } : undefined}>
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

      {tab === "followup" && (follow.locked ? <Locked needs={follow.needs} /> : (
        <div className="space-y-3" data-follow-up-tab>
          <p className="text-xs text-slate-600">{W.followUpIntro}</p>
          {templates === null ? (
            <p className="text-xs text-slate-500">Loading the Sales templates...</p>
          ) : templates.length === 0 ? (
            <p className="text-sm text-slate-600" data-follow-up-none>{error || W.noTemplates}</p>
          ) : (
            <div className="space-y-1.5" role="radiogroup" aria-label={W.pickTemplate} data-follow-up-templates>
              {templates.map((t) => (
                <label key={t.key} className={`flex cursor-pointer items-start gap-2 rounded-md border p-2 ${templateKey === t.key ? "border-slate-900" : "border-slate-200"} ${t.locked ? "cursor-not-allowed opacity-60" : ""}`} data-follow-up-template={t.key}>
                  <input type="radio" name="follow-up-template" className="mt-0.5" checked={templateKey === t.key} disabled={t.locked} onChange={() => setTemplateKey(t.key)} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900">{t.name}</span>
                    {t.description && <span className="block text-xs text-slate-600">{t.description}</span>}
                    {t.locked && <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500" data-follow-up-template-locked><Lock className="h-3 w-3" />{W.templateLocked(t.needs)}</span>}
                  </span>
                </label>
              ))}
            </div>
          )}
          {setup && !setup.replies_detected && <p className="text-xs text-amber-800" data-replies-manual>Replies are not read automatically on this account yet: when they reply, pause the follow-up in Journeys. Bookings, a signed proposal and a won or lost deal still stop it on their own.</p>}
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => void startTemplate()} disabled={!picked || picked.locked || saving || !!started} className="spark-btn spark-btn-primary" data-follow-up-start>{W.startFollowUp}</button>
            {started && <Link to={started} className="text-xs font-semibold text-[#EF6C33] hover:underline" data-follow-up-open>{W.openInJourneys}</Link>}
          </div>
          {notice && <p className="text-xs text-emerald-800" role="status" data-outreach-notice>{notice}</p>}
          {error && templates && templates.length > 0 && <p className="text-xs text-rose-700" role="alert" data-outreach-error>{error}</p>}
        </div>
      ))}
    </SparkDrawer>
  );
}
