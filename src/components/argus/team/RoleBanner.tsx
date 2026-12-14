// RoleBanner — the top banner card of a role's page (ARGUS → Agents → <role>;
// SCOPE_ARGUS_NAVIGATION_2026-10-31 v2, approved 31 Oct 2026: "yes, build it").
// The words and the rules are lib/roleBanner.ts and lib/roleSchedule.ts.
//
//   How it works                 Off | Ask me first | Automatic (the role's own
//                                switch and mode, one write: useJobWriter), or
//                                the switch where the role lives (OLIVER's doors)
//   How it learns your business  Add your process document | Answer a few
//                                questions (the setup, components/argus/
//                                knowledge/ArionSetupPanel.tsx), on every role
//                                that reads its Playbook (Research too, under
//                                its chat line), and where its Playbook came from
//   When it writes               its schedule in words, the next run and what it
//                                writes, Schedule (RoleSchedule.tsx) and Write now;
//                                a role on an event says what starts it
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, FileText, Lock, MessageSquare, Play } from "lucide-react";
import { useJobWriter } from "../../../hooks/useTeam";
import { useProductAccess } from "../../../hooks/useProductAccess";
import { TONE } from "../../../config/productTheme";
import { planAutomaticFor, type JobView } from "../../../lib/team";
import { BANNER_WORDS, howItWorks, howPatch, type HowItWorks } from "../../../lib/roleBanner";
import type { WhenItWrites } from "../../../lib/roleSchedule";
import { ProblemLine } from "./JobRow";

function Part({ title, children, data }: { title: string; children: ReactNode; data: string }) {
  return (
    <div className="min-w-0 flex-1 space-y-1.5 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200" data-banner-part={data}>
      <h2 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{title}</h2>
      {children}
    </div>
  );
}

function GateLink({ line }: { line: { words: string; link?: { label: string; to: string } } }) {
  return (
    <span>
      {line.words}
      {line.link && <> <Link to={line.link.to} className="font-semibold underline">{line.link.label}</Link></>}
    </span>
  );
}

export interface RoleBannerProps {
  roleName: string;
  /** The role's view; null when the role has no job yet (coming soon). */
  job: JobView | null;
  onChanged: (job: JobView) => void;
  onNotice: (words: string) => void;
  /** The switch where the role lives (OLIVER's doors), in place of the three choices. */
  doors?: ReactNode;
  /** The one unlabelled door already prints the job's lock words (DoorControls), so the banner does not repeat them. */
  doorSaysMode?: boolean;
  /** Lines about the run under How it works (stopped itself, held, today's share, waiting for the Brief). */
  status?: ReactNode;
  /** How it learns: the two ways in, when the role reads its Playbook (lib/agentKnowledge.ts PLAYBOOK_READERS). */
  onSetup?: ((way: "document" | "interview") => void) | null;
  /** Where its Playbook came from ("Playbook version 4, from your document, Oct 28, 2026"). */
  setupLine?: string | null;
  /**
   * A third way in: talk it through in Ask IDA (IDA runs your social media, approved 16 Nov 2026,
   * question 1: ARION - Social's banner opens the same plan chat). null: not offered for this role.
   */
  onTalkWithIda?: (() => void) | null;
  /** Research is the chat: its banner points there. */
  isChat?: boolean;
  chatRoute?: string;
  when: WhenItWrites;
  onSchedule?: (() => void) | null;
  /** Write now / Run it now, when the role can run now. */
  onRunNow?: (() => void) | null;
  runLabel?: string;
  running?: boolean;
}

export function RoleBanner(p: RoleBannerProps) {
  const writer = useJobWriter();
  const { payload } = useProductAccess();
  const [refusal, setRefusal] = useState<string | null>(null);
  const job = p.job;
  const st = job ? howItWorks(job, planAutomaticFor(payload?.agents, job.job_key)) : null;
  const busy = !!job && writer.busy === job.job_key;

  const choose = async (choice: HowItWorks) => {
    if (!job) return;
    const patch = howPatch(job, choice);
    if (!patch) return;
    setRefusal(null);
    // The role's own switch and mode: the one write every place uses (PUT /me/team/jobs/:role).
    const out = await writer.write(job, patch);
    if (out.ok) { p.onChanged(out.job); p.onNotice(out.words); }
    else setRefusal(out.words);
  };

  return (
    <section className="mb-4 rounded-xl bg-white p-3 ring-1 ring-slate-200" aria-label={`${p.roleName}: how it works`} data-role-banner>
      <div className="flex flex-col gap-3 lg:flex-row">
        <Part title={BANNER_WORDS.how} data="how">
          {p.isChat && <p className="text-xs text-slate-700">{BANNER_WORDS.researchIsChat}</p>}
          {!p.isChat && !job && <p className="text-xs text-slate-600">Coming soon.</p>}
          {st && st.control === "switch" && (
            <div className="inline-flex flex-wrap overflow-hidden rounded border border-slate-300 text-xs" role="radiogroup" aria-label={`How ${p.roleName} works`} data-how-it-works>
              {st.choices.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={st.current === c.value}
                  disabled={busy || c.disabled}
                  title={c.why || undefined}
                  onClick={() => { if (st.current !== c.value) void choose(c.value); }}
                  className={`px-3 py-1.5 font-semibold disabled:cursor-not-allowed ${st.current === c.value ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50"} ${c.disabled ? "text-slate-400" : ""}`}
                  data-how={c.value}
                >
                  {c.label}
                  {c.disabled && c.why && <span className="block text-[10px] font-normal" data-how-blocked>{c.why}</span>}
                </button>
              ))}
            </div>
          )}
          {st && st.control === "door" && p.doors}
          {st && st.control === "none" && st.lockLine && (
            <p className="flex items-start gap-1.5 text-xs text-slate-600"><Lock className="mt-0.5 h-3 w-3 flex-shrink-0 text-slate-400" /><span>{st.lockLine}</span></p>
          )}
          {/* A door already says its job's lock words; the same line twice read as two rules (UAT click 13 Dec 2026, OLIVER - Scheduling). */}
          {st?.modeLine && st.control !== "none" && !(st.control === "door" && p.doorSaysMode) && <p className="text-[11px] text-slate-600" data-banner-mode>{st.modeLine}</p>}
          {st?.automaticLine && st.control === "switch" && <p className="text-[11px] text-slate-600"><GateLink line={st.automaticLine} /></p>}
          {st?.gateLine && st.current === "off" && <p className="text-[11px] text-slate-600"><GateLink line={st.gateLine} /></p>}
          {st?.paused && st.gateLine && <p className="text-[11px] font-semibold text-amber-800"><GateLink line={st.gateLine} /></p>}
          {st?.problemLine && <ProblemLine words={st.problemLine} />}
          {refusal && (
            <div className="flex items-start gap-1.5 rounded bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800 ring-1 ring-rose-200" role="alert">
              <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" /><span>{refusal}</span>
            </div>
          )}
          {p.status}
        </Part>

        <Part title={BANNER_WORDS.learns} data="learns">
          {p.isChat && (
            <p className="text-xs text-slate-700">It reads your own data and the web, and a project&rsquo;s instructions and documents.</p>
          )}
          {p.onSetup ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => p.onSetup!("document")} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100" data-setup-way="document">
                <FileText className="h-3.5 w-3.5" />{BANNER_WORDS.addDocument}
              </button>
              <button type="button" onClick={() => p.onSetup!("interview")} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100" data-setup-way="interview">
                <MessageSquare className="h-3.5 w-3.5" />{BANNER_WORDS.answerQuestions}
              </button>
              {p.onTalkWithIda && (
                <button type="button" onClick={p.onTalkWithIda} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100" data-setup-way="ida" data-tour="arion-social-talk-ida">
                  <MessageSquare className="h-3.5 w-3.5" />{BANNER_WORDS.talkWithIda}
                </button>
              )}
            </div>
          ) : !p.isChat && (
            <p className="text-xs text-slate-600" data-setup-later>{BANNER_WORDS.noSetupYet}</p>
          )}
          {p.setupLine && <p className="text-[11px] text-slate-600" data-setup-line>{p.setupLine}</p>}
        </Part>

        <Part title={BANNER_WORDS.when} data="when">
          {p.isChat ? (
            <Link to={p.chatRoute || "/app/services/argus_chat?view=chats"} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100" data-open-chat>
              <MessageSquare className="h-3.5 w-3.5" />{BANNER_WORDS.openChat}
            </Link>
          ) : (
            <>
              <p className="text-xs font-semibold text-slate-900" data-schedule-words>{p.when.schedule}</p>
              {p.when.next && <p className="text-[11px] text-slate-600" data-next-run>{BANNER_WORDS.nextRun}: {p.when.next}</p>}
              {p.when.writes && <p className="text-[11px] text-slate-600" data-writes>{BANNER_WORDS.writes}: {p.when.writes}</p>}
            </>
          )}
          {(p.onSchedule || p.onRunNow) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {p.onSchedule && (
                <button type="button" onClick={p.onSchedule} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100" data-open-schedule>
                  <CalendarClock className="h-3.5 w-3.5" />{BANNER_WORDS.schedule}
                </button>
              )}
              {p.onRunNow && (
                <button type="button" onClick={p.onRunNow} disabled={p.running} className="inline-flex items-center gap-1 rounded border border-violet-300 bg-white px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-50 disabled:opacity-40" data-run-now>
                  <Play className="h-3.5 w-3.5" />{p.running ? "Running…" : p.runLabel || BANNER_WORDS.runNow}
                </button>
              )}
            </div>
          )}
        </Part>
      </div>
    </section>
  );
}

export function StatusLine({ tone, children, data }: { tone: "warn" | "amber"; children: ReactNode; data?: string }) {
  return (
    <div className={`flex items-start gap-2 rounded border p-2 text-[11px] ${tone === "warn" ? `${TONE.warn.border} ${TONE.warn.box}` : "border-amber-200 bg-amber-50 text-amber-900"}`} role="status" data-role-status={data}>
      <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
      <span className="flex-1">{children}</span>
    </div>
  );
}

export default RoleBanner;
