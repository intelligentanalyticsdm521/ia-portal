// LeadFitQuestions - Find leads > "Who is a good customer?" > "Strong fit
// questions (up to five)", under the ideal customer questions (which stay as
// they are). Approved 18 Nov 2026, mockup screen 3 ("updated 18 Nov for the
// global version"): every business writes its own plain yes/no questions, up
// to five per saved search, each Must have / Nice to have / Deal-breaker.
// IDA suggests them from the business's OWN data (never another business's);
// the business accepts, edits or removes each one. IA's lawn care search is
// one preset. Only the questions in use are saved, with the search.
//
//   GET /api/v1/leads/fit-questions/suggest?profile_id=<id>
//     -> { data: { suggestions, enough_data, note, based_on, presets } }
//
// The list edits are pure (lib/leadFit.ts); this file draws them.
import { useState } from "react";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  type FitQuestionRow, type FitSuggestResponse, type FitWeight,
  FIT_ASK_MAX_CHARS, FIT_MAX_QUESTIONS, FIT_QUESTIONS_HELP, FIT_QUESTION_MAX_CHARS, FIT_WEIGHTS,
  acceptRow, acceptedCount, addQuestion, addSuggestions, applyPreset, basedOnLine, canAddQuestion,
  finishEdit, parseSuggest, removeRow, roomLine, setWeight, startEdit, undoRemove,
} from "../../lib/leadFit";

export interface LeadFitQuestionsValue {
  fitRows: FitQuestionRow[];
  fitAsk: string;
  fitPreset: string | null;
}

interface Props extends LeadFitQuestionsValue {
  onChange: (next: Partial<LeadFitQuestionsValue>) => void;
  /** The saved search being edited, when there is one (IDA reads its own data either way). */
  profileId: string | null;
  get: <T>(path: string) => Promise<T>;
}

const WEIGHT_ON: Record<FitWeight, string> = {
  must: "bg-emerald-100 text-emerald-800",
  nice: "bg-sky-100 text-sky-800",
  dealbreaker: "bg-rose-50 text-rose-700",
};

export function LeadFitQuestions({ fitRows, fitAsk, fitPreset, onChange, profileId, get }: Props) {
  const [suggest, setSuggest] = useState<FitSuggestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  const rows = fitRows;
  const setRows = (next: FitQuestionRow[]) => onChange({ fitRows: next });
  const full = acceptedCount(rows) >= FIT_MAX_QUESTIONS;

  async function load(): Promise<FitSuggestResponse | null> {
    if (suggest) return suggest;
    setLoading(true);
    setError(null);
    try {
      const q = profileId ? `?profile_id=${encodeURIComponent(profileId)}` : "";
      const r = await get<{ data?: unknown }>(`/api/v1/leads/fit-questions/suggest${q}`);
      const parsed = parseSuggest(r?.data);
      setSuggest(parsed);
      return parsed;
    } catch (err) {
      setError(apiErrorMessage(err));
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function askIda() {
    setInfo(null);
    const s = await load();
    if (!s) return;
    const { rows: next, added } = addSuggestions(rows, s.suggestions);
    if (added) setRows(next);
    else if (s.enough_data) setInfo("IDA has no new questions to suggest right now.");
  }

  async function openPresets() {
    setInfo(null);
    const s = await load();
    if (s) setPresetsOpen((v) => !v);
  }

  function pickPreset(key: string) {
    const p = suggest?.presets.find((x) => x.key === key);
    if (!p) return;
    onChange({ fitRows: applyPreset(rows, p), fitAsk: p.ask ?? fitAsk, fitPreset: p.key });
    setDrafts({});
    setPresetsOpen(false);
  }

  const presetLabel = fitPreset ? suggest?.presets.find((p) => p.key === fitPreset)?.label ?? null : null;
  const fromLine = suggest ? basedOnLine(suggest.based_on) : null;

  return (
    <div className="mt-3 space-y-2.5" data-testid="leadgen-fit-questions">
      <div>
        <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide">Strong fit questions (up to five)</div>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Plain yes/no questions about the business you want to sell to. Each lead&apos;s own website is read for the answer, and every answer quotes the sentence or link it came from. Nothing is left out of your inbox because of these; they label and sort.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500" data-testid="leadgen-fit-from">
          {fromLine || (presetLabel ? `Started from the preset "${presetLabel}".` : "")}
        </span>
        <span className="relative inline-flex flex-wrap gap-1.5">
          <button type="button" disabled={loading} onClick={() => void askIda()} data-fit-ask-ida
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            {loading ? "Reading your data..." : "Ask IDA to suggest"}
          </button>
          <button type="button" disabled={loading} onClick={() => void openPresets()} data-fit-preset aria-expanded={presetsOpen}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Start from a preset
          </button>
          {presetsOpen && suggest && (
            <div className="absolute right-0 top-full z-20 mt-1 w-64 rounded-lg bg-white py-1 shadow-lg ring-1 ring-slate-200" role="menu">
              {suggest.presets.length === 0 && <div className="px-3 py-1.5 text-xs text-slate-500">No presets yet.</div>}
              {suggest.presets.map((p) => (
                <button key={p.key} type="button" role="menuitem" onClick={() => pickPreset(p.key)} data-fit-preset-option={p.key}
                  className="block w-full px-3 py-1.5 text-left text-xs hover:bg-slate-50">
                  {p.label}
                  <span className="block text-[10px] text-slate-500">{p.questions.length} question{p.questions.length === 1 ? "" : "s"}</span>
                </button>
              ))}
            </div>
          )}
        </span>
      </div>

      {/* Too little of the business's own data: the server's sentence, as given. */}
      {suggest && !suggest.enough_data && suggest.note && (
        <p className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900" data-testid="leadgen-fit-note">{suggest.note}</p>
      )}
      {info && <p className="text-[11px] text-slate-500">{info}</p>}
      {error && <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">{error}</p>}

      <div className="space-y-2">
        {rows.map((q, i) => {
          const suggested = q.status === "suggested";
          const removed = q.status === "removed";
          return (
            <div key={i}
              className={`rounded-lg border p-2.5 space-y-1.5 ${suggested ? "border-dashed border-violet-300 bg-violet-50/40" : "border-slate-200 bg-white"} ${removed ? "opacity-50" : ""}`}
              data-fit-question={q.status}>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full bg-slate-100 text-[10.5px] font-bold">{i + 1}</span>
                {q.editing ? (
                  <input
                    type="text"
                    autoFocus
                    maxLength={FIT_QUESTION_MAX_CHARS}
                    value={drafts[i] ?? q.text}
                    onChange={(e) => setDrafts((d) => ({ ...d, [i]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); setRows(finishEdit(rows, i, drafts[i] ?? q.text)); setDrafts((d) => { const n = { ...d }; delete n[i]; return n; }); }
                    }}
                    placeholder="e.g. Takes payments or books online?"
                    aria-label={`Strong fit question ${i + 1}`}
                    className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#EF6C33]/30"
                  />
                ) : (
                  <span className="text-sm font-semibold text-slate-900">{q.text || <span className="font-normal text-slate-400">No words yet</span>}</span>
                )}
              </div>
              <div className="inline-flex max-w-full flex-wrap overflow-hidden rounded-md border border-slate-300" role="group" aria-label="How much it counts">
                {FIT_WEIGHTS.map((w) => (
                  <button key={w.key} type="button" disabled={removed} onClick={() => setRows(setWeight(rows, i, w.key))}
                    aria-pressed={q.weight === w.key} data-fit-weight={w.key}
                    className={`border-r border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold last:border-r-0 ${q.weight === w.key ? WEIGHT_ON[w.key] : "bg-white text-slate-500 hover:bg-slate-50"}`}>
                    {w.label}
                  </button>
                ))}
              </div>
              {q.why && <div className="text-[11px] text-slate-500">{q.why}</div>}
              <div className="flex flex-wrap items-center gap-1.5">
                {suggested && (
                  <>
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">Suggested by IDA</span>
                    <button type="button" disabled={full} onClick={() => setRows(acceptRow(rows, i))} data-fit-accept
                      title={full ? "Five questions are in use. Remove one to accept this one." : "Use this question"}
                      className="rounded-md bg-[#EF6C33] px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-[#D85F2A] disabled:opacity-50">
                      Accept
                    </button>
                  </>
                )}
                {q.status === "accepted" && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">In use</span>}
                {removed ? (
                  <>
                    <span className="text-[11px] text-slate-400">Removed</span>
                    <button type="button" onClick={() => setRows(undoRemove(rows, i))} data-fit-undo
                      className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">Undo</button>
                  </>
                ) : (
                  <>
                    <button type="button" data-fit-edit
                      onClick={() => {
                        if (q.editing) { setRows(finishEdit(rows, i, drafts[i] ?? q.text)); setDrafts((d) => { const n = { ...d }; delete n[i]; return n; }); }
                        else setRows(startEdit(rows, i));
                      }}
                      className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                      {q.editing ? "Done" : "Edit"}
                    </button>
                    <button type="button" onClick={() => setRows(removeRow(rows, i))} data-fit-remove
                      className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">Remove</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {canAddQuestion(rows) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            {roomLine(rows)}
            <button type="button" disabled={full} onClick={() => setRows(addQuestion(rows))} data-fit-add
              className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Add a question
            </button>
          </div>
        )}
      </div>

      <label className="block">
        <span className="text-[11px] font-semibold text-slate-500">The question you close the call opener with</span>
        <input
          type="text"
          maxLength={FIT_ASK_MAX_CHARS}
          value={fitAsk}
          onChange={(e) => onChange({ fitAsk: e.target.value })}
          placeholder="e.g. Would a 10-minute cost check against one system be useful?"
          className="mt-0.5 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#EF6C33]/30"
          data-fit-ask
        />
      </label>
      <p className="text-[11px] text-slate-500" data-testid="leadgen-fit-help">{FIT_QUESTIONS_HELP}</p>
    </div>
  );
}

export default LeadFitQuestions;
