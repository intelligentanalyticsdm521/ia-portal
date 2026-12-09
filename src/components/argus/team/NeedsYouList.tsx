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
import { TONE } from "../../../config/productTheme";
import {
  AGENT_KEYS, AGENT_NAME, AGENT_SOURCES, agentOfHold, agentOfRow, holdLine, roleKeyOf,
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
}

/** Held for its words, ready to approve, or approved and waiting to go out: the list's status chips. PURE. */
export function rowStatusOf(r: NeedsYouRow): "held" | "ready" | "publish" {
  if (r.decide?.approve?.edits_required) return "held";
  if (r.decide?.publish && !r.decide?.approve) return "publish";
  return "ready";
}
const STATUS_CHIPS: ReadonlyArray<{ key: "all" | "held" | "ready" | "publish"; label: string }> = [
  { key: "all", label: "All" }, { key: "held", label: "Held" }, { key: "ready", label: "Ready to approve" }, { key: "publish", label: "Approved, not out yet" },
];

export function NeedsYouList({ rows, failures, loading, jobNames, onDecide, onRetry, chips, emptyWords, holds, onlyId, onShowAll }: Props) {
  const [status, setStatus] = useState<"all" | "held" | "ready" | "publish">("all");
  const byAgent = chips?.picked ? rows.filter((r) => agentOfRow(r) === chips.picked) : rows;
  const one = onlyId ? byAgent.find((r) => String(r.id) === onlyId) || null : null;
  const counts = { all: byAgent.length, held: 0, ready: 0, publish: 0 };
  for (const r of byAgent) counts[rowStatusOf(r)] += 1;
  // One item asked for (Review and approve): just that draft. If it has since left the list, the whole list shows, said.
  const shown = onlyId && one ? [one] : status === "all" ? byAgent : byAgent.filter((r) => rowStatusOf(r) === status);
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

      {onlyId && (
        <p className="text-xs text-slate-600" data-needs-only>
          {one ? "Showing the one draft you asked to review." : "That draft isn't waiting any more, so everything waiting is shown."}{" "}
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

      {shown.map((r) => (
        <NeedsYouCard
          key={`${r.source}:${r.agent}:${r.id}`}
          row={r}
          jobName={r.job_key ? jobNames?.[r.job_key] ?? jobNames?.[roleKeyOf(r.job_key)] ?? null : null}
          onDecide={onDecide}
          onChanged={onRetry}
        />
      ))}
    </div>
  );
}

export default NeedsYouList;
