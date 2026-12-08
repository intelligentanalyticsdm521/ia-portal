// FlowsActivity - ARGUS -> Workflows, the flows' share of "Needs you" and
// "History" across EVERY flow of the business (process-flow phase 2).
//
// Built only on the phase-1 routes (FLOW_ENGINE_API_2026-10-14): the flow list
// (GET /me/flows), each flow's approval cards (GET /me/flows/:id/approvals),
// its held runs (GET /me/flows/:id/runs?status=held) and its runs (History).
// One read per flow, together (Promise.allSettled), when the tab opens; a flow
// that could not be read is said in its own line, never dropped silently.
//
//   FlowsNeedsYou  send-day approval cards (Send them / Don't send) and runs
//                  held on an ARGUS step: an employee's draft waiting for the
//                  owner (approved in the team's Needs you list, below).
//   FlowsHistory   every run of every flow, failed first, then newest.
//
// Agents phase B: an agent's page (ARGUS -> Agents -> <agent>) shows the same
// two lists for its own flows only (`only`: lib/roleCard.ts isAgentFlow), so an
// agent's draft waits, and is approved, where the journeys' drafts are. A run
// held at an agent's decision step ("Ask me first, or go ahead") carries
// Approve and Skip on its card (POST /me/flows/:id/runs/:runId/decide,
// lib/flowsApi.ts decideRun); when the server says the run is no longer
// waiting, its sentence is shown on the card.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useFlowsApi } from "../../hooks/useFlows";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { runDecisionWords } from "../../lib/flowsApi";
import {
  catalogIndex, endReasonWords, flowNeedsYou, mergeFlowHistory, runStatusWords, runSubjectWords, stepStatusWords, valueWords,
  type CatalogStep, type FlowNeedsYouItem, type FlowRef, type FlowRun,
} from "../../lib/flowDefinition";
import { filterFlowHistory, NO_HISTORY_FILTER, type HistoryFilter } from "../../lib/flowHistoryFilter";
import { ApprovalPeople, FlowBuilderModal } from "./FlowBuilderModal";
import { tagName } from "./FlowsList";
import { TONE } from "../../config/productTheme";

function when(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function failedWords(n: number): string | null {
  return n ? `${n} ${n === 1 ? "workflow" : "workflows"} could not be read, so ${n === 1 ? "it is" : "they are"} not in this list. Try again in a moment.` : null;
}

function useStepNames() {
  const flows = useFlowsApi();
  const [index, setIndex] = useState<Map<string, CatalogStep>>(new Map());
  useEffect(() => {
    if (!flows.ready) return;
    flows.catalog().then((c) => setIndex(catalogIndex(c))).catch(() => undefined);
  }, [flows]);
  return useCallback((key: string | null) => (key ? index.get(key)?.display_name || valueWords(key.split(".").pop() || key) : "A step"), [index]);
}

/** Which flows a list reads: every flow, or only those that pass (an agent's tags; a role page also by its flow's id). */
export type FlowTagFilter = (tags: string[], flowId?: string) => boolean;

interface ListWords { title?: string; empty?: string }

export function FlowsNeedsYou({ onCount, only, words }: { onCount?: (n: number) => void; only?: FlowTagFilter; words?: ListWords }) {
  const flows = useFlowsApi();
  const stepName = useStepNames();
  const [raw, setRaw] = useState<Parameters<typeof flowNeedsYou>[0] | null>(null);
  const [failed, setFailed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!flows.ready) return;
    setError(null);
    try {
      const list = (await flows.list(null)).filter((f) => !only || only(f.tags, f.flow_id));
      const reads = await Promise.allSettled(list.map(async (f) => {
        const ref: FlowRef = { flow_id: f.flow_id, name: f.name, tags: f.tags };
        const [approvals, heldRuns] = await Promise.all([flows.approvals(f.flow_id), flows.runs(f.flow_id, { status: "held", limit: 50 })]);
        return { flow: ref, approvals, heldRuns };
      }));
      const ok = reads.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      setFailed(reads.length - ok.length);
      setRaw(ok);
    } catch (err) {
      setError(`Your workflows could not be read. ${apiErrorMessage(err)}`);
      setRaw([]);
    }
  }, [flows, only]);
  useEffect(() => { void load(); }, [load]);
  // Step names come with the catalog; naming them never reads the flows again.
  const items = useMemo<FlowNeedsYouItem[] | null>(() => (raw ? flowNeedsYou(raw, stepName) : null), [raw, stepName]);
  useEffect(() => { if (items) onCount?.(items.length); }, [items, onCount]);

  // An agent's decision: the owner's Approve or Skip. A refusal keeps the card and says the server's sentence.
  async function decideRun(it: Extract<FlowNeedsYouItem, { kind: "draft" }>, d: "approve" | "skip") {
    setBusy(it.run_id); setNotice(null); setError(null);
    try {
      const a = await flows.decideRun(it.flow.flow_id, it.run_id, d);
      if (a.ok) setNotice(runDecisionWords(a, it.flow.name)); else setError(runDecisionWords(a, it.flow.name));
      await load();
    } catch (err) { setError(`That did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }

  // "Not this one" (20 Oct 2026): that person comes off the card before Send them; their run ends "skipped by you".
  async function skipPerson(it: Extract<FlowNeedsYouItem, { kind: "approval" }>, runId: string, who: string) {
    setBusy(runId); setNotice(null); setError(null);
    try {
      await flows.skipPerson(it.flow.flow_id, it.approval_id, runId);
      setNotice(`${who} is off ${it.flow.name}'s card for ${it.send_day}; nothing goes to them.`);
      await load();
    } catch (err) { setError(`That did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }

  async function decide(it: Extract<FlowNeedsYouItem, { kind: "approval" }>, d: "approve" | "decline") {
    setBusy(it.approval_id); setNotice(null); setError(null);
    try {
      await flows.decide(it.flow.flow_id, it.approval_id, d);
      setNotice(d === "approve" ? `Approved. ${it.flow.name}'s emails for ${it.send_day} go out now.` : `Declined. Nothing goes out from ${it.flow.name} for ${it.send_day}.`);
      await load();
    } catch (err) { setError(`That did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }

  return (
    <section className="mb-4" data-flows-needs-you>
      <h2 className="mb-2 text-sm font-semibold text-slate-900">{words?.title || "From your workflows"}</h2>
      {notice && <div role="status" className={`mb-2 rounded px-3 py-2 text-xs ring-1 ${TONE.ok.box} ${TONE.ok.ring}`}>{notice}</div>}
      {error && <div role="alert" className={`mb-2 rounded px-3 py-2 text-xs ring-1 ${TONE.bad.box} ${TONE.bad.ring}`}>{error}</div>}
      {failedWords(failed) && <div role="alert" className={`mb-2 rounded px-3 py-2 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`}>{failedWords(failed)}</div>}
      {items === null && <p className="text-xs text-slate-500">Loading...</p>}
      {items && items.length === 0 && !error && <p className="text-xs text-slate-500">{words?.empty || "Nothing from your workflows needs you right now."}</p>}
      <div className="space-y-2">
        {items?.map((it) => it.kind === "approval" ? (
          <div key={`a${it.approval_id}`} className={`rounded-xl bg-white p-3 ring-1 ${TONE.warn.ring}`} data-flow-needs="approval">
            <div className="text-sm font-semibold text-slate-900">Emails for {it.send_day} are waiting for you ({it.held_runs} {it.held_runs === 1 ? "person" : "people"})</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{it.flow.name} · {it.flow.tags.map(tagName).join(", ")}</div>
            <ApprovalPeople people={it.people} busy={busy} onSkip={(runId, who) => void skipPerson(it, runId, who)} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={busy === it.approval_id} onClick={() => void decide(it, "approve")} className="spark-btn spark-btn-accent spark-btn-sm">Send them</button>
              <button type="button" disabled={busy === it.approval_id} onClick={() => void decide(it, "decline")} className="spark-btn spark-btn-secondary spark-btn-sm">Don't send</button>
              <button type="button" onClick={() => setOpenId(it.flow.flow_id)} className="text-xs font-semibold text-slate-700 underline">Open it</button>
            </div>
          </div>
        ) : (
          <div key={`d${it.run_id}`} className="rounded-xl bg-white p-3 ring-1 ring-slate-200" data-flow-needs="draft">
            <div className="text-sm font-semibold text-slate-900">{it.person || it.flow.name} is waiting on {it.step}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{it.flow.name}{it.since ? ` · since ${when(it.since)}` : ""}</div>
            <p className="mt-1 text-xs text-slate-700">{it.sentence || (it.decision ? "The agent's work is waiting for your answer." : "The draft is waiting for your answer. Approve or change it in your agents' list below; the workflow moves on when you do.")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {it.decision && (
                <>
                  <button type="button" disabled={busy === it.run_id} onClick={() => void decideRun(it, "approve")} className="spark-btn spark-btn-accent spark-btn-sm" data-flow-decide="approve">Approve</button>
                  <button type="button" disabled={busy === it.run_id} onClick={() => void decideRun(it, "skip")} className="spark-btn spark-btn-secondary spark-btn-sm" data-flow-decide="skip">Skip</button>
                </>
              )}
              <button type="button" onClick={() => setOpenId(it.flow.flow_id)} className="text-xs font-semibold text-slate-700 underline">Open it</button>
            </div>
          </div>
        ))}
      </div>
      <FlowBuilderModal open={!!openId} flowId={openId} eyebrow="ARGUS · Workflow" product="argus" noun="workflow" onClose={() => { setOpenId(null); void load(); }} />
    </section>
  );
}

export function FlowsHistory({ only, words }: { only?: FlowTagFilter; words?: ListWords } = {}) {
  const flows = useFlowsApi();
  const stepName = useStepNames();
  const [perFlow, setPerFlow] = useState<Array<{ flow: FlowRef; runs: FlowRun[] }> | null>(null);
  const [failed, setFailed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!flows.ready) return;
    setError(null);
    try {
      const list = (await flows.list(null)).filter((f) => !only || only(f.tags, f.flow_id));
      const reads = await Promise.allSettled(list.map(async (f) => ({ flow: { flow_id: f.flow_id, name: f.name, tags: f.tags }, runs: await flows.runs(f.flow_id, { limit: 20 }) })));
      const ok = reads.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      setFailed(reads.length - ok.length);
      setPerFlow(ok);
    } catch (err) {
      setError(`Your workflows could not be read. ${apiErrorMessage(err)}`);
      setPerFlow([]);
    }
  }, [flows, only]);
  useEffect(() => { void load(); }, [load]);
  const [filter, setFilter] = useState<HistoryFilter>(NO_HISTORY_FILTER);
  const all = useMemo(() => (perFlow ? mergeFlowHistory(perFlow, 500) : []), [perFlow]);
  const matching = useMemo(() => filterFlowHistory(all, filter), [all, filter]);
  const rows = useMemo(() => matching.slice(0, 100), [matching]);
  const filtering = filter.text.trim() !== "" || filter.status !== "" || filter.from !== "" || filter.to !== "";

  return (
    <section className="mb-4 rounded-xl bg-white p-4 ring-1 ring-slate-200" data-flows-history>
      <h2 className="mb-2 text-sm font-semibold text-slate-900">{words?.title || "Workflows"}</h2>
      {error && <div role="alert" className={`mb-2 flex flex-wrap items-center gap-2 text-xs ${TONE.bad.text}`}><span>{error}</span><button type="button" onClick={() => void load()} className={`rounded border px-2 py-0.5 font-semibold ${TONE.bad.strongBorder}`}>Try again</button></div>}
      {failedWords(failed) && <div role="alert" className={`mb-2 rounded px-3 py-2 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`}>{failedWords(failed)}</div>}
      {perFlow === null && <p className="text-xs text-slate-500">Loading...</p>}
      {perFlow && (
        <p className="mb-2 text-xs text-slate-600" data-flows-history-ida-link>
          This list is your workflows' runs, the latest 20 of each. For what IDA did for you, when, and who allowed it, open <Link to="/app/services/argus_settings?view=ida&tab=log" className="inline-flex items-center rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-800">Settings → IDA → What IDA did</Link>.
        </p>
      )}
      {perFlow && all.length > 0 && (
        <div className="mb-3 flex flex-wrap items-end gap-2 text-xs" data-flows-history-filter>
          <label className="flex min-w-[10rem] flex-1 flex-col gap-0.5 text-slate-600">Search
            <input type="search" value={filter.text} onChange={(e) => setFilter((f) => ({ ...f, text: e.target.value }))} placeholder="Workflow or person" className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-900" data-flows-history-search />
          </label>
          <label className="flex flex-col gap-0.5 text-slate-600">What happened
            <select value={filter.status} onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))} className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-900" data-flows-history-status>
              <option value="">All</option>
              <option value="failed">Stopped on a problem</option>
              <option value="done">Finished</option>
              <option value="exited">Left early</option>
              <option value="waiting">Waiting</option>
              <option value="active">Moving through</option>
            </select>
          </label>
          <label className="flex flex-col gap-0.5 text-slate-600">From day
            <input type="date" value={filter.from} onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value }))} className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-900" data-flows-history-from />
          </label>
          <label className="flex flex-col gap-0.5 text-slate-600">To day
            <input type="date" value={filter.to} onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value }))} className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-900" data-flows-history-to />
          </label>
          {filtering && <button type="button" onClick={() => setFilter(NO_HISTORY_FILTER)} className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700">Clear</button>}
          <span className="text-[11px] text-slate-500" data-flows-history-count>{filtering ? `${matching.length} of ${all.length} runs` : `${all.length} run${all.length === 1 ? "" : "s"}, stopped ones first`}{matching.length > rows.length ? `. Showing the first ${rows.length}` : ""}</span>
        </div>
      )}
      {perFlow && rows.length === 0 && !error && <p className="text-sm text-slate-600">{filtering && all.length > 0 ? "No runs match. Only each workflow's latest 20 runs are listed, so older ones are not here. Change or clear the search." : words?.empty || "Nobody has gone through a workflow yet."}</p>}
      {rows.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => {
            const last = r.steps.length ? r.steps[r.steps.length - 1] : null;
            // A business-level run names the business when the list gives it, else only the workflow.
            const person = runSubjectWords(r);
            const reason = endReasonWords(r.end_reason);
            return (
              <li key={r.flow_run_id} className="py-2 text-xs" data-flow-history-run={r.flow_run_id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <button type="button" onClick={() => setOpenId(r.flow.flow_id)} className="min-w-0 text-left">
                    {person
                      ? <><span className="font-semibold text-slate-900">{person}</span><span className="text-slate-500"> in {r.flow.name}</span></>
                      : <span className="font-semibold text-slate-900">{r.flow.name}</span>}
                  </button>
                  <span className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${r.status === "failed" ? TONE.bad.pill : r.status === "done" ? TONE.ok.pill : "bg-slate-100 text-slate-700"}`}>{runStatusWords(r.status)}</span>
                    {when(r.ended_at || r.entered_at)}
                  </span>
                </div>
                {last && <div className="text-[11px] text-slate-600">{stepName(last.step_key)}: {stepStatusWords(last.status)}{last.outcome ? ` (${valueWords(last.outcome)})` : ""}{last.sentence ? `. ${last.sentence}` : ""}</div>}
                {reason && <div className="text-[11px] text-slate-500">{reason}</div>}
              </li>
            );
          })}
        </ul>
      )}
      <FlowBuilderModal open={!!openId} flowId={openId} eyebrow="ARGUS · Workflow" product="argus" noun="workflow" onClose={() => { setOpenId(null); void load(); }} />
    </section>
  );
}
