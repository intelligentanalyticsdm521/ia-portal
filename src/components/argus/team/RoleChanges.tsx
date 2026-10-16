// RoleChanges - "What I changed" on a role's card (ARGUS -> Agents -> <agent>;
// scope SCOPE_PLATFORM_AGENTS_2026-10-15 section 2.3, agents phase B).
//
// Each change to the role's own settings, newest first, with why (GET
// /me/team/:role/changes). A change the server says can be undone has Undo,
// which writes the old value back. Every setting the role may learn has a
// lock: a locked setting is never changed by the role (the server keeps the
// list on the role's setting; the card sends the whole list, so unlocking one
// never unlocks another: lib/roleCard.ts lockPatch). The Brief's hard rules
// are not here: they never change by themselves.
//
// A role switched where it lives (OLIVER's Customer Outreach) has this panel
// too (lib/roleCard.ts showsRoleChanges): its lock goes through the same
// PUT /me/team/jobs/:role, which takes locked_vars for it, and a setting its
// product keeps (the days before a quote follow-up) is still set on OLIVER's
// own switch; Undo puts the old value back there.
//
// Read when the panel first opens, and again after Undo or a lock (no polling,
// convention_data_fetching). The screen shows what the server answered: a
// refusal is said in rose in the panel, the green notice only for what worked.
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight, Lock, Undo2, Unlock } from "lucide-react";
import { useTeamApi } from "../../../hooks/useTeam";
import { TONE } from "../../../config/productTheme";
import { relativeTime, teamRefusal, type JobView } from "../../../lib/team";
import {
  canUndo, changeByline, lockPatch, lockWords, lockableVars, lockedVarsOf, undoPathFor,
  type RoleChangesAnswer,
} from "../../../lib/roleCard";

interface Props {
  job: JobView;
  /** The role's new view after an Undo or a lock that worked. */
  onChanged: (job: JobView) => void;
  onNotice: (words: string) => void;
}

const isJobView = (v: unknown): v is JobView => !!v && typeof v === "object" && typeof (v as JobView).job_key === "string";

export function RoleChanges({ job, onChanged, onNotice }: Props) {
  const team = useTeamApi();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<RoleChangesAnswer | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const asked = useRef(false);

  const load = useCallback(async () => {
    setReadError(null);
    try {
      setAnswer(await team.roleChanges(job.job_key));
    } catch {
      setReadError("We couldn't read what changed just now. Try again in a minute.");
    }
  }, [team, job.job_key]);

  useEffect(() => {
    if (!open || asked.current || !team.ready) return;
    asked.current = true;
    void load();
  }, [open, team.ready, load]);

  const undo = async (id: string, path: string | null) => {
    if (!path) return;
    setBusy(`undo:${id}`);
    setRefusal(null);
    try {
      const next = await team.undo(path);
      if (isJobView(next)) onChanged(next);
      onNotice(`Undone: ${job.display_name} is back to how it was.`);
      await load();
    } catch (err) {
      setRefusal(teamRefusal(err));
    } finally {
      setBusy(null);
    }
  };

  const locked = lockedVarsOf(job as JobView & { locked_vars?: unknown }, answer);
  const vars = lockableVars(job, answer);

  const setLock = async (varKey: string, label: string, lock: boolean) => {
    setBusy(`lock:${varKey}`);
    setRefusal(null);
    try {
      const next = await team.putJob(job.job_key, lockPatch(locked, varKey, lock));
      onChanged(next);
      onNotice(lock ? `Locked: ${label}. ${job.display_name} will not change it.` : `Unlocked: ${label}.`);
      await load();
    } catch (err) {
      setRefusal(teamRefusal(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-3 border-t border-slate-100 pt-2" data-role-changes={job.job_key}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900"
      >
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}What I changed
      </button>
      {open && (
        <div className="mt-2 space-y-3 text-[11px]">
          {readError && (
            <div className={`flex flex-wrap items-center gap-2 ${TONE.bad.text}`} role="alert">
              <span>{readError}</span>
              <button type="button" onClick={() => void load()} className={`rounded border px-2 py-0.5 font-semibold ${TONE.bad.strongBorder}`}>Try again</button>
            </div>
          )}
          {!readError && answer === null && <p className="text-slate-500">Loading...</p>}
          {answer && answer.changes.length === 0 && <p className="text-slate-500">Nothing has changed yet.</p>}
          {answer && answer.changes.length > 0 && (
            <ul className="space-y-1.5">
              {answer.changes.map((c, i) => {
                const by = changeByline(c);
                return (
                  <li key={c.id || `${c.at}-${i}`} className="flex items-start justify-between gap-2" data-role-change={c.id || ""}>
                    <span className="min-w-0">
                      <span className={c.undone ? "text-slate-500 line-through" : "text-slate-800"}>{c.words}</span>
                      {by && <span className="block text-slate-500">{by}</span>}
                    </span>
                    <span className="flex flex-shrink-0 items-center gap-2">
                      <span className="text-slate-500">{relativeTime(c.at)}</span>
                      {canUndo(c) && (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => void undo(c.id as string, undoPathFor(job.job_key, c))}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <Undo2 className="h-3 w-3" />{busy === `undo:${c.id}` ? "Undoing..." : "Undo"}
                        </button>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {vars.length > 0 && (
            <div data-role-locks>
              <p className="font-semibold text-slate-800">What I may change myself</p>
              <p className="text-slate-500">Lock a setting and I never change it, whatever the results say. Your rules on Your business never change by themselves.</p>
              <ul className="mt-1 space-y-1">
                {vars.map((v) => {
                  const isLocked = locked.includes(v.key);
                  return (
                    <li key={v.key} className="flex items-center justify-between gap-2" data-role-lock={v.key}>
                      <span className="text-slate-700">{lockWords(v.label, isLocked)}</span>
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() => void setLock(v.key, v.label, !isLocked)}
                        aria-pressed={isLocked}
                        aria-label={`${isLocked ? "Unlock" : "Lock"} ${v.label}`}
                        className="inline-flex flex-shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        {isLocked ? <><Unlock className="h-3 w-3" />Unlock</> : <><Lock className="h-3 w-3" />Lock</>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {refusal && (
            <div className={`flex items-start gap-1.5 rounded px-2.5 py-1.5 ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert">
              <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
              <span>{refusal}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default RoleChanges;
