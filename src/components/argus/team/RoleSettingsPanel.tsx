// RoleSettingsPanel — the Settings tab of a role's page (ARGUS → Agents →
// <role> → Settings, SCOPE_ARGUS_NAVIGATION_2026-10-31: "Settings holds what
// Settings > ARGUS holds today for that role (mode, posts a week, times,
// channels)"). It was the role card's drawer (contract ARGUS employees phase 1
// §F.2 "The job drawer"); the drawer is gone and its parts went to the tabs:
//
//   Settings   How much: the owner's limits (Save → PUT /me/team/jobs/:key
//              { vars }), a door role's knobs; What I read about your
//              business; the version line; Notes and activity (GET …/changes)
//   Playbook   the steps, what it may do and what it never does (RoleSteps)
//   History    its runs
//
// The day, the time and the rest of the schedule are the Schedule window's
// (components/argus/team/RoleSchedule.tsx): they are not offered here twice.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { useJobWriter } from "../../../hooks/useTeam";
import {
  NOT_BUILT_WORDS, briefFieldRoute, choiceLabel, jobProblem, varLimitWords, varText, varsPayload, versionLine, whenWords,
  type JobView, type TeamJobChange, type VarDef,
} from "../../../lib/team";
import { DoorKnobs, type DoorView } from "./JobRow";
import { SCHEDULE_VAR_KEYS } from "../../../lib/roleSchedule";

interface Props {
  job: JobView;
  onChanged: (job: JobView) => void;
  onNotice: (words: string) => void;
  /** A door role's doors: one, or one per part (each part's knobs under its name). */
  doors?: DoorView[] | null;
  loadChanges: (jobKey: string) => Promise<TeamJobChange[]>;
  /** The role's own extra settings (ARION's founder knobs), under How much. */
  extra?: React.ReactNode;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-slate-100 pt-3">
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3>
      <div className="mt-1.5 text-xs text-slate-700">{children}</div>
    </section>
  );
}

function VarBox({ name, def, value, onChange, disabled }: {
  name: string; def: VarDef; value: string; onChange: (v: string) => void; disabled: boolean;
}) {
  const limit = varLimitWords(def);
  let input: React.ReactNode;
  if (def.type === "list") {
    input = <textarea rows={4} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs" />;
  } else if (def.type === "choice") {
    input = (
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="mt-1 rounded border border-slate-300 px-2 py-1 text-xs">
        {(def.options || []).map((o) => <option key={o} value={o}>{choiceLabel(name, o)}</option>)}
      </select>
    );
  } else if (def.type === "stars") {
    input = (
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="mt-1 rounded border border-slate-300 px-2 py-1 text-xs">
        <option value="4">4 stars and up</option>
        <option value="5">5 stars only</option>
      </select>
    );
  } else if (def.type === "time") {
    input = <input type="time" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="mt-1 rounded border border-slate-300 px-2 py-1 text-xs" />;
  } else {
    input = <input type="number" min={def.min} max={def.max} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="mt-1 w-24 rounded border border-slate-300 px-2 py-1 text-xs" />;
  }
  return (
    <label className="block" data-var={name}>
      <span className="block text-xs font-medium text-slate-800">{def.label}</span>
      {input}
      {limit && <span className="mt-0.5 block text-[11px] text-slate-500">{limit}</span>}
    </label>
  );
}

/** The steps, what it may do and what it never does: the Playbook tab's standard part, for every role. */
export function RoleSteps({ job }: { job: JobView }) {
  const pb = job.playbook;
  return (
    <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-slate-200" data-role-steps>
      <Section title="When I do it">
        {whenWords(job)}
      </Section>
      <Section title="The steps">
        {pb && pb.steps.length > 0 ? (
          <ol className="list-decimal space-y-0.5 pl-4">
            {pb.steps.map((s, i) => <li key={i}>{s.words}</li>)}
          </ol>
        ) : <p className="text-slate-500">{job.state === "live" ? "No steps to show for this one." : (job.lock_words || NOT_BUILT_WORDS)}</p>}
      </Section>
      {pb && (
        <>
          <Section title="What I'm allowed to do">
            {pb.allowed.length ? <ul className="space-y-0.5">{pb.allowed.map((w, i) => <li key={i}>· {w}</li>)}</ul> : <p className="text-slate-500">Nothing listed.</p>}
          </Section>
          <Section title="What I never do">
            {pb.never.length ? <ul className="space-y-0.5">{pb.never.map((w, i) => <li key={i}>· {w}</li>)}</ul> : <p className="text-slate-500">Nothing listed.</p>}
          </Section>
        </>
      )}
      {versionLine(pb) && <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">{versionLine(pb)}</p>}
    </div>
  );
}

export function RoleSettingsPanel({ job, onChanged, onNotice, doors, loadChanges, extra }: Props) {
  const writer = useJobWriter();
  // The schedule's settings are the Schedule window's.
  const defs = Object.fromEntries(Object.entries(job.var_defs || {}).filter(([k]) => !SCHEDULE_VAR_KEYS.has(k)));
  const initial = () => Object.fromEntries(Object.keys(defs).map((k) => [k, varText(job.vars?.[k])]));
  const [draft, setDraft] = useState<Record<string, string>>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [changes, setChanges] = useState<TeamJobChange[] | null>(null);
  const [changesError, setChangesError] = useState<string | null>(null);
  // Read when the tab opens, and again after the role's switch, mode or settings
  // were written (the banner above, or Save here), so Notes and activity never
  // shows the old row (D-ARGUS-CHANGES-STALE). No polling (convention_data_fetching).
  const stamp = `${job.job_key}|${job.enabled}|${job.mode}|${JSON.stringify(job.vars || {})}`;
  const asked = useRef<string | null>(null);

  useEffect(() => {
    if (asked.current === stamp) return;
    asked.current = stamp;
    setChangesError(null);
    loadChanges(job.job_key)
      .then((c) => setChanges(c))
      .catch(() => setChangesError("We couldn't load what changed. Open Settings again to retry."));
  }, [stamp, job.job_key, loadChanges]);

  const pb = job.playbook;
  const problem = jobProblem(job);
  const dirty = Object.keys(draft).filter((k) => draft[k] !== varText(job.vars?.[k]));

  const save = async () => {
    const only = Object.fromEntries(dirty.map((k) => [k, draft[k]]));
    const checked = varsPayload(defs, only);
    if (!checked.ok) { setErrors(checked.errors); return; }
    setErrors([]);
    const out = await writer.write(job, { vars: checked.vars });
    if (out.ok) { onChanged(out.job); onNotice(out.words); }
    else setErrors([out.words]);
  };

  return (
    <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-slate-200" aria-label={`${job.display_name}: settings`} data-role-settings={job.job_key}>
      {problem && (
        <div className="flex items-start gap-1.5 rounded bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800 ring-1 ring-rose-200" role="alert" data-job-problem>
          <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
          <span>{problem}</span>
        </div>
      )}

      <Section title="How much">
        {doors && doors.length ? (
          <div className="space-y-3">
            {doors.map((door) => (
              <div key={door.label || "door"}>
                {door.label && <p className="mb-1 text-xs font-semibold text-slate-800">{door.label}</p>}
                {door.state.knobs.length ? (
                  <DoorKnobs knobs={door.state.knobs} values={door.state.values} busy={door.busy} onKnob={door.onKnob} />
                ) : (
                  <p className="text-slate-500">Only its switch: on or off.</p>
                )}
              </div>
            ))}
          </div>
        ) : Object.keys(defs).length === 0 ? (
          <p className="text-slate-500">There is nothing to set for this one.</p>
        ) : (
          <div className="space-y-3">
            {Object.entries(defs).map(([k, def]) => (
              <VarBox key={k} name={k} def={def} value={draft[k] ?? ""} disabled={writer.busy === job.job_key}
                onChange={(v) => setDraft((d) => ({ ...d, [k]: v }))} />
            ))}
            {errors.length > 0 && (
              <p className="rounded bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800 ring-1 ring-rose-200" role="alert">{errors.join(" ")}</p>
            )}
            <button
              type="button"
              onClick={() => void save()}
              disabled={dirty.length === 0 || writer.busy === job.job_key}
              className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              {writer.busy === job.job_key ? "Saving…" : "Save"}
            </button>
          </div>
        )}
      </Section>

      {extra}

      {pb && pb.reads.length > 0 && (
        <Section title="What I read about your business">
          <ul className="space-y-1">
            {pb.reads.map((r) => (
              <li key={r.field} className="flex items-center justify-between gap-2">
                <span>{r.label}</span>
                <span className="flex items-center gap-2">
                  <span className={r.set ? "text-emerald-700" : "text-amber-800"}>{r.set ? "Set" : "Not set"}</span>
                  <Link to={briefFieldRoute(r.field)} className="font-semibold underline">Change it</Link>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[11px] text-slate-500">Your hard rules on Your business never change by themselves.</p>
        </Section>
      )}

      <Section title="Notes and activity">
        {changesError && <p className="text-rose-700" role="alert">{changesError}</p>}
        {!changesError && changes === null && <p className="text-slate-500">Loading…</p>}
        {changes && changes.length === 0 && <p className="text-slate-500">Nothing has changed on this job yet.</p>}
        {changes && changes.length > 0 && (
          <ul className="space-y-1">
            {changes.map((c, i) => (
              <li key={`${c.at}-${i}`} className="flex justify-between gap-2">
                <span>{c.words}</span>
                <span className="text-[11px] text-slate-500">{c.at ? new Date(c.at).toLocaleString() : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

export default RoleSettingsPanel;
