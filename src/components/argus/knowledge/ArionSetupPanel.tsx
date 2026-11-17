// ArionSetupPanel — "Set up ARION" at the top of ARION's agent page (scope
// SCOPE_AGENT_KNOWLEDGE_AND_LEARNING_2026-10-26 §3.3).
//
//   1. Two ways in: "Give ARION your process document" (a .md or .txt file,
//      read in this browser as text, or pasted) or "Answer a few questions"
//      (GET /me/agents/arion/setup/questions on platform-api).
//   2. Read it: arion-api POST /arion/agent-setup/read. The model reads for
//      30 to 90 seconds; the panel says so and counts the seconds. Nothing is
//      written by reading.
//   3. Here's what I understood: the business details it would fill (each
//      editable; only details still blank on Your business are filled), each
//      role's playbook (read, or Edit to change the words), each role's
//      schedule (posts a week, days, time) and Ask me first / Automatic, what
//      it understood, and what it still needs.
//   4. Save and switch on: platform-api POST /me/agents/arion/setup/confirm with
//      the proposal as edited; the answer's two lists (what was written, what
//      was left) are shown as they came back, then the page reads its roles again.
//
// Every other role that reads its Playbook (lib/agentKnowledge.ts
// PLAYBOOK_READERS; Brandon, 31 Oct 2026: "allow them to add the process
// document, or answer a few questions"), opened from its banner with `role`:
// the owner's own words ARE its Playbook (setupReader "as_given"): the
// document as given, or the answers under their questions (GET
// /me/agents/:agent/setup/questions?role=). No model reads it and nothing is
// spent; the owner reads it (Edit to change the words), then Save writes it
// through the same confirm (POST /me/agents/:agent/setup/confirm, that one
// role's playbook_md, no settings and no switch) as a new active version.
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, FileText, Loader2, MessageSquare, Pencil } from "lucide-react";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { FIELD_LABELS } from "../../../lib/businessProfileForm";
import {
  DAY_KEYS, DAY_NAMES, SETTING_LABELS, acceptsSourceFile, asGivenProposal, confirmBody, daysOf, interviewAnswers, interviewPlaybook, interviewText,
  knowledgeAgentName, knowledgeRoleName, proposalRoleKeys, settingValueWords, settingLabel, setupReader,
  type ConfirmAnswer, type SetupProposal, type SetupQuestion,
} from "../../../lib/agentKnowledge";
import { MarkdownView } from "./MarkdownView";
import { agentOfJob } from "../../../lib/team";
import { useConfirmAutomatic } from "../../ida/AutomaticWarning";
import { modeGoesAutomatic } from "../../../lib/automaticWarning";

type Step = "choose" | "document" | "interview" | "reading" | "review" | "saving" | "saved";

const AGENT_KEY = "arion";
const fieldLabel = (k: string) => FIELD_LABELS[k] || settingLabel(k);

/** The settings the panel edits directly; any other setting the reader proposed is shown as it is. */
const EDITED_SETTINGS = ["mode", "posts_per_week", "run_day", "run_days", "days", "run_time"];

function RoleSettings({ settings, onChange }: { settings: Record<string, unknown>; onChange: (next: Record<string, unknown>) => void }) {
  const confirmAutomatic = useConfirmAutomatic();
  const days = daysOf(settings);
  // Several days are kept as a list; one day is the role's one Post day (run_day).
  const setDays = (next: string[]) => {
    const out = { ...settings };
    delete out.days; delete out.run_days;
    const ordered = DAY_KEYS.filter((d) => next.includes(d));
    if (Array.isArray(settings.days) || Array.isArray(settings.run_days) || ordered.length > 1) {
      out[Array.isArray(settings.run_days) ? "run_days" : "days"] = ordered;
      if (ordered.length) out.run_day = ordered[0];
    } else {
      out.run_day = ordered[0] || null;
    }
    onChange(out);
  };
  const mode = settings.mode === "automatic" ? "automatic" : "review";
  const others = Object.entries(settings).filter(([k, v]) => !EDITED_SETTINGS.includes(k) && v !== null && v !== undefined && v !== "");
  return (
    <div className="space-y-2" data-setup-settings>
      <div className="flex flex-wrap items-end gap-4">
        <label className="block text-xs">
          <span className="font-medium text-slate-800">Posts a week</span>
          <input
            type="number" min={0} max={14}
            value={settings.posts_per_week == null ? "" : String(settings.posts_per_week)}
            onChange={(e) => onChange({ ...settings, posts_per_week: e.target.value === "" ? null : Number(e.target.value) })}
            className="mt-1 block w-20 rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </label>
        <label className="block text-xs">
          <span className="font-medium text-slate-800">Time</span>
          <input
            type="time"
            value={typeof settings.run_time === "string" ? settings.run_time.slice(0, 5) : ""}
            onChange={(e) => onChange({ ...settings, run_time: e.target.value || null })}
            className="mt-1 block rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </label>
        <div className="text-xs">
          <span className="font-medium text-slate-800">How it runs</span>
          <div className="mt-1 inline-flex overflow-hidden rounded border border-slate-300" role="radiogroup" aria-label="How it runs">
            {([["review", "Ask me first"], ["automatic", "Automatic"]] as const).map(([v, label]) => (
              <button
                key={v} type="button" role="radio" aria-checked={mode === v}
                onClick={() => void (async () => {
                  // Ask me first -> Automatic: IDA's warning first (Brandon, 16 Nov 2026; lib/automaticWarning.ts).
                  if (modeGoesAutomatic(mode, v) && !(await confirmAutomatic({ what: "This role's posts", kind: "setup", product: "arion" }))) return;
                  onChange({ ...settings, mode: v });
                })()}
                className={`px-2.5 py-1 font-semibold ${mode === v ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                data-setup-mode={v}
              >{label}</button>
            ))}
          </div>
        </div>
      </div>
      <fieldset className="text-xs">
        <legend className="font-medium text-slate-800">Days</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {DAY_KEYS.map((d) => (
            <label key={d} className="inline-flex items-center gap-1">
              <input
                type="checkbox" checked={days.includes(d)}
                onChange={(e) => setDays(e.target.checked ? [...days, d] : days.filter((x) => x !== d))}
                className="h-3.5 w-3.5 rounded border-slate-300"
              />
              {DAY_NAMES[d].slice(0, 3)}
            </label>
          ))}
        </div>
      </fieldset>
      {others.length > 0 && (
        <ul className="text-[11px] text-slate-600">
          {others.map(([k, v]) => <li key={k}>{fieldLabel(k)}: {settingValueWords(k, v)}</li>)}
        </ul>
      )}
    </div>
  );
}

export function ArionSetupPanel({ onSaved, onNotice, start, onClose, role = null, roleName }: {
  onSaved: () => void;
  onNotice?: (words: string) => void;
  /**
   * Opened from a role page's banner (How it learns your business): straight
   * into that way in, and Back closes it. None: the two ways to choose from.
   */
  start?: "document" | "interview";
  onClose?: () => void;
  /** The role whose banner opened it. ARION's Blog and Social (or none): ARION's reader; any other role: its own words as its Playbook. */
  role?: string | null;
  roleName?: string;
}) {
  const api = useAgentKnowledge();
  const asGiven = !!role && setupReader(role) === "as_given";
  const agentKey = asGiven ? agentOfJob(role) || AGENT_KEY : AGENT_KEY;
  const agentName = asGiven ? knowledgeAgentName(role) : "ARION";
  const name = roleName || (role ? knowledgeRoleName(role) : "");
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState<Step>(start || "choose");
  const [text, setText] = useState("");
  const [filename, setFilename] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<SetupQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [proposal, setProposal] = useState<SetupProposal | null>(null);
  const [source, setSource] = useState<"document" | "interview">("document");
  const [sentText, setSentText] = useState("");
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConfirmAnswer | null>(null);
  const [seconds, setSeconds] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  // The interview's questions, read the first time that way in is picked.
  useEffect(() => {
    if (step !== "interview" || questions !== null || !api.ready) return;
    api.questions(agentKey, asGiven ? role : null)
      .then(setQuestions)
      .catch((err) => { setQuestions([]); setError(`We couldn't load the questions just now. ${apiErrorMessage(err)}`); });
  }, [step, questions, api, agentKey, asGiven, role]);

  const pickFile = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return;
    if (!acceptsSourceFile(file.name)) { setFileError(`${agentName} reads .md and .txt files. Save the document as one of those, or paste its words below.`); return; }
    try {
      setText(await file.text());
      setFilename(file.name);
    } catch {
      setFileError("We couldn't read that file in this browser. Paste its words below instead.");
    }
  };

  const read = async (way: "document" | "interview") => {
    const qs = questions || [];
    const body = way === "document"
      ? { text: text.trim(), filename }
      : { text: interviewText(qs, answers), filename: null, answers: interviewAnswers(qs, answers) };
    if (!body.text) return;
    setError(null);
    setSource(way);
    setSentText(body.text);
    // Any other role: the owner's own words are its Playbook, shown at once to read and edit.
    if (asGiven && role) {
      setProposal(asGivenProposal(role, way === "document" ? body.text : interviewPlaybook(qs, answers)));
      setEditing({});
      setStep("review");
      return;
    }
    setStep("reading");
    setSeconds(0);
    timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    try {
      const p = await api.readSetup(body);
      setProposal(p);
      setEditing({});
      setStep("review");
    } catch (err) {
      setError(`ARION couldn't read it. ${apiErrorMessage(err)}`);
      setStep(way);
    } finally {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    }
  };

  const save = async () => {
    if (!proposal) return;
    setError(null);
    setStep("saving");
    try {
      const answer = await api.confirm(agentKey, confirmBody({ sourceText: sentText, filename: source === "document" ? filename : null, source, proposal }), fieldLabel);
      setResult(answer);
      setStep("saved");
      onNotice?.(asGiven ? `Saved as a new version. ${agentName} uses it from its next piece of work.` : "ARION is set up. Its roles below show what was saved.");
      onSaved();
    } catch (err) {
      setError(`Nothing was saved. ${apiErrorMessage(err)}`);
      setStep("review");
    }
  };

  const startAgain = () => {
    setProposal(null); setResult(null); setError(null); setEditing({});
    // From the banner there is nothing to choose: Back closes the panel.
    if (start && onClose) { onClose(); return; }
    setStep("choose");
  };

  const setRole = (key: string, patch: Partial<SetupProposal["roles"][string]>) =>
    setProposal((p) => (p ? { ...p, roles: { ...p.roles, [key]: { ...p.roles[key], ...patch } } } : p));

  const fields = proposal ? Object.keys(proposal.profile) : [];

  return (
    <section className="mb-5 rounded-xl bg-white p-4 ring-1 ring-sky-200" aria-label={asGiven ? `Set up ${name}` : "Set up ARION"} data-arion-setup data-setup-reader={asGiven ? "as_given" : "arion"} data-tour="arion-setup">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-1.5 text-left">
        {open ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
        <h2 className="text-sm font-bold text-slate-900">{asGiven ? `Set up ${name}` : "Set up ARION"}</h2>
      </button>
      {open && (
        <div className="mt-2 space-y-3">
          {asGiven ? (
            <p className="text-xs text-slate-600" data-setup-as-given>
              {agentName} follows your document, or your answers, as {name}&rsquo;s Playbook from its next piece of work.
              You read it before anything is saved.
            </p>
          ) : (
            <p className="text-xs text-slate-600">
              Tell ARION how you work and it writes down how each role should work, and its schedule. It takes 5 to 10 minutes.
              You read everything before anything is saved.
            </p>
          )}

          {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{error}</p>}

          {step === "choose" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setStep("document")} className="rounded-lg border border-slate-300 p-3 text-left hover:bg-slate-50" data-setup-way="document">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900"><FileText className="h-4 w-4" />Give {agentName} your process document</span>
                <span className="mt-1 block text-[11px] text-slate-600">A .md or .txt file, or paste the words. {agentName} keeps your own rules and numbers.</span>
              </button>
              <button type="button" onClick={() => setStep("interview")} className="rounded-lg border border-slate-300 p-3 text-left hover:bg-slate-50" data-setup-way="interview">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900"><MessageSquare className="h-4 w-4" />Answer a few questions</span>
                <span className="mt-1 block text-[11px] text-slate-600">A short answer to each. Leave out any you don&rsquo;t know yet.</span>
              </button>
            </div>
          )}

          {step === "document" && (
            <div className="space-y-2">
              <label className="block text-xs">
                <span className="font-medium text-slate-800">Your document (.md or .txt)</span>
                <input
                  type="file" accept=".md,.markdown,.txt,text/markdown,text/plain"
                  onChange={(e) => void pickFile(e.target.files?.[0])}
                  className="mt-1 block text-xs"
                  data-setup-file
                />
              </label>
              {filename && <p className="text-[11px] text-slate-600">Read from {filename}.</p>}
              {fileError && <p className="text-[11px] text-rose-700" role="alert">{fileError}</p>}
              <label className="block text-xs">
                <span className="font-medium text-slate-800">Or paste it here</span>
                <textarea
                  value={text}
                  onChange={(e) => { setText(e.target.value); if (!e.target.value) setFilename(null); }}
                  rows={10}
                  placeholder="How you write, for whom, how often, which days and times, what to avoid…"
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1 font-mono text-[11px]"
                  data-setup-paste
                />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => void read("document")} disabled={!text.trim()} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Read it</button>
                <button type="button" onClick={startAgain} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Back</button>
              </div>
            </div>
          )}

          {step === "interview" && (
            <div className="space-y-3">
              {questions === null && <p className="text-xs text-slate-500">Loading the questions…</p>}
              {(questions || []).map((q) => (
                <label key={q.key} className="block text-xs">
                  <span className="font-medium text-slate-800">{q.text}</span>
                  {q.hint && <span className="mt-0.5 block text-[11px] text-slate-500">{q.hint}</span>}
                  <textarea
                    value={answers[q.key] || ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))}
                    rows={2}
                    className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs"
                  />
                </label>
              ))}
              <div className="flex gap-2">
                <button
                  type="button" onClick={() => void read("interview")}
                  disabled={!interviewText(questions || [], answers)}
                  className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >Read it</button>
                <button type="button" onClick={startAgain} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Back</button>
              </div>
            </div>
          )}

          {step === "reading" && (
            <div className="flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-3 text-xs text-slate-800 ring-1 ring-sky-200" role="status" data-setup-reading>
              <Loader2 className="mt-0.5 h-4 w-4 flex-shrink-0 animate-spin text-sky-700" />
              <span>
                ARION is reading it. This usually takes 30 to 90 seconds; keep this page open. ({seconds} s)
                Nothing is saved until you press Save and switch on.
              </span>
            </div>
          )}

          {(step === "review" || step === "saving") && proposal && (
            <div className="space-y-4" data-setup-review>
              {!asGiven && <h3 className="text-[13px] font-bold text-slate-900">Here&rsquo;s what I understood</h3>}
              {proposal.understood.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-xs text-slate-800" data-setup-understood>
                  {proposal.understood.map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              )}

              {!asGiven && (
              <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200" data-setup-profile>
                <h4 className="text-xs font-bold text-slate-900">Your business details</h4>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Only details that are blank on Your business are filled in. Anything you already saved there stays as it is.
                  Clear a box to leave that detail out.
                </p>
                {fields.length === 0 && <p className="mt-2 text-xs text-slate-600">Nothing to fill in: your saved details already cover what the document says.</p>}
                <div className="mt-2 space-y-2">
                  {fields.map((f) => (
                    <label key={f} className="block text-xs">
                      <span className="font-medium text-slate-800">{fieldLabel(f)}</span>
                      <textarea
                        value={proposal.profile[f]}
                        onChange={(e) => setProposal((p) => (p ? { ...p, profile: { ...p.profile, [f]: e.target.value } } : p))}
                        rows={2}
                        className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </label>
                  ))}
                </div>
              </div>
              )}

              {proposalRoleKeys(proposal).map((key) => {
                const role = proposal.roles[key];
                const name = knowledgeRoleName(key);
                return (
                  <div key={key} className="rounded-lg p-3 ring-1 ring-slate-200" data-setup-role={key}>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{name}: Playbook</h4>
                      <button
                        type="button"
                        onClick={() => setEditing((e) => ({ ...e, [key]: !e[key] }))}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        data-setup-edit={key}
                      ><Pencil className="h-3 w-3" />{editing[key] ? "Done editing" : "Edit"}</button>
                    </div>
                    <div className="mt-2">
                      {editing[key] ? (
                        <textarea
                          value={role.playbook_md}
                          onChange={(e) => setRole(key, { playbook_md: e.target.value })}
                          rows={14}
                          className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-[11px]"
                          aria-label={`${name}: Playbook`}
                        />
                      ) : (
                        <div className="max-h-80 overflow-y-auto rounded bg-slate-50 p-3 ring-1 ring-slate-100">
                          <MarkdownView markdown={role.playbook_md} empty="ARION found nothing for this role in what you gave it." />
                        </div>
                      )}
                    </div>
                    {!asGiven && (
                      <>
                        <h5 className="mt-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">{name}: schedule</h5>
                        <div className="mt-1">
                          <RoleSettings settings={role.settings} onChange={(settings) => setRole(key, { settings })} />
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {proposal.missing.length > 0 && (
                <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200" data-setup-missing>
                  <h4 className="font-bold">What I still need from you</h4>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">{proposal.missing.map((l, i) => <li key={i}>{l}</li>)}</ul>
                  <p className="mt-1 text-[11px]">You can save now and add these later in each role&rsquo;s Playbook.</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void save()} disabled={step === "saving"} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" data-setup-save>
                  {step === "saving" ? "Saving…" : asGiven ? "Save" : "Save and switch on"}
                </button>
                <button type="button" onClick={startAgain} disabled={step === "saving"} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Start again</button>
              </div>
            </div>
          )}

          {step === "saved" && result && (
            <div className="space-y-2" data-setup-saved>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800"><CheckCircle2 className="h-4 w-4" />Saved.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-emerald-50 p-3 text-xs ring-1 ring-emerald-200">
                  <h4 className="font-bold text-emerald-900">What I wrote</h4>
                  {result.written.length === 0 ? <p className="mt-1 text-slate-700">Nothing.</p> : (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-800">{result.written.map((l, i) => <li key={i}>{l}</li>)}</ul>
                  )}
                </div>
                <div className="rounded-lg bg-slate-50 p-3 text-xs ring-1 ring-slate-200">
                  <h4 className="font-bold text-slate-900">What I left as it was</h4>
                  {result.left.length === 0 ? <p className="mt-1 text-slate-700">Nothing.</p> : (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-800">{result.left.map((l, i) => <li key={i}>{l}</li>)}</ul>
                  )}
                </div>
              </div>
              <button type="button" onClick={startAgain} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Set up again from another document</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default ArionSetupPanel;
