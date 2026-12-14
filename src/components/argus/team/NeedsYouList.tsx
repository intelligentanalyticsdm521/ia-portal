// NeedsYouList — the waiting items, from one agent (its page) or from every
// agent (ARGUS → Workflows → Needs you), contract ARGUS employees phase 1 §F.3–F.4.
//
// A source that could not be read says so, one line each with Try again; it is
// never shown as an empty list. A role that is held (OLIVER not switched on for
// the business, or the plan could not be read: oliver-api meta.holds) is said
// in one sentence above the list, in the warn tone. The filter chips (Workflows only) narrow by
// agent and are kept in the URL by the page that owns them.
import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { NeedsYouCard } from "./NeedsYouCard";
import { draftKindOf, type DraftKind } from "../../../lib/draftPreview";
import { TONE } from "../../../config/productTheme";
import {
  AGENT_KEYS, AGENT_NAME, AGENT_SOURCES, agentOfHold, agentOfRow, heldWordsOf, holdLine, isHeldRow, roleKeyOf,
  type AgentKey, type NeedsSource, type NeedsYouRow, type RoleHold,
} from "../../../lib/team";

/** The agents that can leave something waiting (the ones with a product to read from). */
export const CHIP_AGENTS: readonly AgentKey[] = AGENT_KEYS.filter((k) => AGENT_SOURCES[k].length > 0);
import type { DecideInput } from "../../../hooks/useNeedsYou";

interface Props {
  rows: NeedsYouRow[];
  failures: Array<{ source: NeedsSource; words: string }>;
  loading: boolean;
  /** job_key → its name on screen. */
  jobNames?: Record<string, string>;
  onDecide: (row: NeedsYouRow, which: "approve" | "skip" | "publish", input?: DecideInput) => Promise<{ ok: boolean; words: string }>;
  onRetry: () => void;
  /** Show the agent chips, with the one picked (null = every agent). */
  chips?: { picked: AgentKey | null; onPick: (k: AgentKey | null) => void } | null;
  emptyWords?: string;
  /** The roles held just now (useNeedsYou holds): one sentence above the list. */
  holds?: RoleHold[] | null;
  /** Open on this one item only ("Review and approve" from Ask IDA's Needs you), with Show everything waiting. */
  onlyId?: string | null;
  onShowAll?: () => void;
  /** With onlyId: Previous and Next draft open the next item of this list, so a review walks the queue without going back (agent output r5). */
  onPickItem?: (id: string) => void;
  /** With onlyId: that draft opens in its editor at once (Edit the words on Ask IDA's Needs you row). */
  openEditor?: boolean;
}

/** Held for its words, ready to approve, or approved and waiting to go out: the list's status chips. PURE. */
export function rowStatusOf(r: NeedsYouRow): "held" | "ready" | "publish" {
  if (isHeldRow(r)) return "held";
  if (r.decide?.publish && !r.decide?.approve) return "publish";
  return "ready";
}
const STATUS_CHIPS: ReadonlyArray<{ key: "all" | "held" | "ready" | "publish"; label: string }> = [
  { key: "all", label: "All" }, { key: "held", label: "Held" }, { key: "ready", label: "Ready to approve" }, { key: "publish", label: "Approved, not out yet" },
];

/** A list longer than this is rows (title, kind, state, one line); the full preview is one click away (agent output r3, 9 Dec 2026). */
export const COMPACT_OVER = 3;
const KIND_WORDS: Readonly<Record<DraftKind, string>> = Object.freeze({ blog: "Blog post", social: "Social post", email: "Email", reply: "Reply" });
const STATE_WORDS = Object.freeze({ held: "Held", ready: "Ready to approve", publish: "Approved, not out yet" });
const STATE_TONE = Object.freeze({ held: "bg-amber-50 text-amber-900 ring-amber-200", ready: "bg-emerald-50 text-emerald-800 ring-emerald-200", publish: "bg-sky-50 text-sky-800 ring-sky-200" });

/** The first sentence of a longer line, cut to fit one line. PURE. */
export function oneLineOf(text: string, max = 140): string {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  const first = t.match(/^.*?[.!?](?=\s|$)/)?.[0] || t;
  return first.length > max ? `${first.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : first;
}

/** One waiting item as a row: its title, what kind it is, where it stands, and one line. Open shows the whole card. */
function NeedsYouRowLine({ row, jobName, onOpen }: { row: NeedsYouRow; jobName: string | null; onOpen: () => void }) {
  const state = rowStatusOf(row);
  const line = state === "held" ? heldWordsOf(row) : (row.hold_note || "").trim() || (jobName ? `From ${jobName}` : "");
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open: ${row.summary}`}
      className="flex w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      data-needs-row-line={state}
    >
      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-900">{row.summary}</span>
      <span className="text-[11px] text-slate-600" data-needs-row-kind>{KIND_WORDS[draftKindOf(row)]}</span>
      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${STATE_TONE[state]}`} data-needs-row-state>{STATE_WORDS[state]}</span>
      {line && <span className="basis-full truncate text-[11px] text-slate-600" data-needs-row-note>{oneLineOf(line)}</span>}
    </button>
  );
}

export function NeedsYouList({ rows, failures, loading, jobNames, onDecide, onRetry, chips, emptyWords, holds, onlyId, onShowAll, onPickItem, openEditor }: Props) {
  const [status, setStatus] = useState<"all" | "held" | "ready" | "publish">("all");
  const [openKey, setOpenKey] = useState<string | null>(null);
  // What the last decision did, kept on the list: an approved card leaves the list, and its words went with it (UAT click
  // 13 Dec 2026, Cedar Lane > Send Sage Novak to Roof Inspection > Approve & assign: the list emptied with no word that
  // Sage was assigned).
  const [lastSaid, setLastSaid] = useState<{ id: string; title: string; ok: boolean; words: string } | null>(null);
  const decideAndSay: Props["onDecide"] = async (row, which, input) => {
    const out = await onDecide(row, which, input);
    setLastSaid({ id: String(row.id).toLowerCase(), title: row.summary || "", ok: out.ok, words: out.words });
    return out;
  };
  const saidHere = lastSaid && lastSaid.ok && !rows.some((r) => String(r.id).toLowerCase() === lastSaid.id) ? lastSaid : null;
  const byAgent = chips?.picked ? rows.filter((r) => agentOfRow(r) === chips.picked) : rows;
  // Ids compare without case: SQL Server's GUIDs come back upper-case and a link carries them lower-case (agent output r3).
  const one = onlyId ? byAgent.find((r) => String(r.id).toLowerCase() === onlyId.toLowerCase()) || null : null;
  const counts = { all: byAgent.length, held: 0, ready: 0, publish: 0 };
  for (const r of byAgent) counts[rowStatusOf(r)] += 1;
  // One item asked for (Review and approve): just that draft. If it has since left the list, the whole list shows, said.
  const shown = onlyId && one ? [one] : status === "all" ? byAgent : byAgent.filter((r) => rowStatusOf(r) === status);
  const keyOf = (r: NeedsYouRow) => `${r.source}:${r.agent}:${r.id}`;
  // A long list is rows, and the draft you open is its own view with Previous and Next through the list as filtered (agent output r4,
  // 9 Dec 2026: 15 drafts to review, one trip back to the list for each).
  const compact = !(onlyId && one) && shown.length > COMPACT_OVER;
  const openAt = compact && openKey ? shown.findIndex((r) => keyOf(r) === openKey) : -1;
  const held = holdLine(chips?.picked ? (holds || []).filter((h) => agentOfHold(h) === chips.picked) : holds);
  return (
    <div className="space-y-3">
      {chips && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Who it came from">
          <button
            type="button"
            onClick={() => chips.onPick(null)}
            aria-pressed={chips.picked === null}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${chips.picked === null ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300"}`}
          >
            Every agent
          </button>
          {CHIP_AGENTS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => chips.onPick(k)}
              aria-pressed={chips.picked === k}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${chips.picked === k ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300"}`}
            >
              {AGENT_NAME[k]}
            </button>
          ))}
        </div>
      )}

      {onlyId && one && onPickItem && byAgent.length > 1 && (() => {
        const at = byAgent.findIndex((r) => r === one);
        return (
          <div className="flex flex-wrap items-center gap-2 text-[11px]" data-needs-open-nav data-needs-single-nav>
            <span className="text-slate-600" data-needs-open-count>Draft {at + 1} of {byAgent.length}</span>
            <button type="button" disabled={at <= 0} onClick={() => onPickItem(String(byAgent[at - 1].id))} className="rounded border border-slate-300 px-2 py-0.5 font-semibold text-slate-800 disabled:opacity-40" data-needs-prev>Previous draft</button>
            <button type="button" disabled={at >= byAgent.length - 1} onClick={() => onPickItem(String(byAgent[at + 1].id))} className="rounded border border-slate-300 px-2 py-0.5 font-semibold text-slate-800 disabled:opacity-40" data-needs-next>Next draft</button>
          </div>
        );
      })()}

      {saidHere && (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status" data-needs-last-said>
          {saidHere.title ? <><strong>{saidHere.title}</strong>: </> : null}{saidHere.words}
        </p>
      )}

      {onlyId && (
        <p className="text-xs text-slate-600" data-needs-only>
          {one ? "Showing the one draft you asked to review." : saidHere && saidHere.id === onlyId.toLowerCase() ? "Everything else waiting is shown." : "That draft isn't waiting any more, so everything waiting is shown."}{" "}
          {onShowAll && <button type="button" onClick={onShowAll} className="font-semibold underline" data-needs-show-all>Show everything waiting ({byAgent.length})</button>}
        </p>
      )}

      {!(onlyId && one) && counts.held + counts.publish > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="What state it is in" data-needs-status>
          {STATUS_CHIPS.filter((c) => c.key === "all" || counts[c.key] > 0 || status === c.key).map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setStatus(c.key)}
              aria-pressed={status === c.key}
              data-needs-status-chip={c.key}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${status === c.key ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300"}`}
            >
              {c.label} {counts[c.key]}
            </button>
          ))}
        </div>
      )}

      {held && (
        <div className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-needs-hold>
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          <span className="flex-1">{held}</span>
        </div>
      )}

      {failures.map((f) => (
        <div key={f.source} className="flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="flex-1">{f.words}</span>
          <button type="button" onClick={onRetry} className="rounded border border-rose-300 px-2 py-0.5 font-semibold text-rose-800">
            Try again
          </button>
        </div>
      ))}

      {loading && rows.length === 0 && <p className="text-sm text-slate-500">Loading…</p>}
      {!loading && shown.length === 0 && failures.length === 0 && (
        <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200">
          {emptyWords || "Nothing needs you right now."}
        </div>
      )}

      {(openAt >= 0 ? [shown[openAt]] : shown).map((r) => {
        const key = keyOf(r);
        const jobName = r.job_key ? jobNames?.[r.job_key] ?? jobNames?.[roleKeyOf(r.job_key)] ?? null : null;
        const rows = compact;
        if (rows && openAt < 0) return <NeedsYouRowLine key={key} row={r} jobName={jobName} onOpen={() => setOpenKey(key)} />;
        return (
          <div key={key}>
            {rows && (
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]" data-needs-open-nav>
                <button type="button" onClick={() => setOpenKey(null)} className="font-semibold text-slate-700 underline" data-needs-row-close>Back to the list</button>
                <span className="text-slate-600" data-needs-open-count>Draft {openAt + 1} of {shown.length}</span>
                <button type="button" disabled={openAt <= 0} onClick={() => setOpenKey(keyOf(shown[openAt - 1]))} className="rounded border border-slate-300 px-2 py-0.5 font-semibold text-slate-800 disabled:opacity-40" data-needs-prev>Previous draft</button>
                <button type="button" disabled={openAt >= shown.length - 1} onClick={() => setOpenKey(keyOf(shown[openAt + 1]))} className="rounded border border-slate-300 px-2 py-0.5 font-semibold text-slate-800 disabled:opacity-40" data-needs-next>Next draft</button>
              </div>
            )}
            <NeedsYouCard key={key} row={r} jobName={jobName} onDecide={decideAndSay} onChanged={onRetry} openEditor={!!openEditor && !!onlyId && !!one} />
          </div>
        );
      })}
    </div>
  );
}

export default NeedsYouList;
