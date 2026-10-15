// SparkLeadRulesPage — SPARK lead rules: scoring, routing and auto-tag.
//
// Until 2026-10-15 this was SparkWorkflowsAutomationsPage, one list of
// "trigger-based automations" (lumen.automation journeys, made in
// SparkAutomationModal behind the SparkUnifiedWorkflowModal chooser) and the
// three kinds of lead rule. Process-flow phase 3 deleted the legacy journey
// editors, so the automations half and both modals are DELETED: journeys are
// made in SPARK -> Journeys & Automations -> Journeys on the one flow engine.
// What stays is the rules library, a per-feature knob (listed on ARGUS ->
// Workflows -> Automations): rules that score, route and tag new leads.
import { useCallback, useEffect, useMemo, useState } from "react";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { useSparkApi } from "../../hooks/useSparkApi";
import { Plus, Zap, GitBranch, Tag as TagIcon, Power, Trash2, AlertTriangle, Search } from "lucide-react";
import { SparkRuleEditorModal, type RuleType } from "../../components/spark/SparkRuleEditorModal";
import { TONE } from "../../config/productTheme";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";

interface ScoringRow {
  __type: "scoring";
  id: number;
  name: string;
  event_trigger: string;
  points: number;
  is_active?: boolean;
  sort_order?: number;
}
interface RoutingRow {
  __type: "routing";
  id: number;
  name: string;
  routing_type: string;
  is_active?: boolean;
  sort_order?: number;
}
interface AutoTagRow {
  __type: "autotag";
  id: number;
  name: string;
  tags_json?: string | null;
  is_active?: boolean;
  sort_order?: number;
}
type RuleRow = ScoringRow | RoutingRow | AutoTagRow;

/** The three kinds, in the order the New buttons show them. */
export const RULE_KINDS: Array<{ key: RuleType; label: string; newLabel: string; icon: typeof Zap }> = [
  { key: "scoring", label: "Scoring", newLabel: "New scoring rule", icon: Zap },
  { key: "routing", label: "Routing", newLabel: "New routing rule", icon: GitBranch },
  { key: "autotag", label: "Auto-tag", newLabel: "New auto-tag rule", icon: TagIcon },
];

export function SparkLeadRulesPage() {
  const { get, del, ready } = useSparkApi();
  const [scoring, setScoring] = useState<ScoringRow[]>([]);
  const [routing, setRouting] = useState<RoutingRow[]>([]);
  const [autotag, setAutotag] = useState<AutoTagRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [search, setSearch] = useState("");
  const [ruleEditor, setRuleEditor] = useState<{ type: RuleType; id: number | null } | null>(null);
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const [sRes, rRes, tRes] = await Promise.all([
        get<{ data: Omit<ScoringRow, "__type">[] }>("/api/v1/scoring-rules").catch(() => ({ data: [] })),
        get<{ data: Omit<RoutingRow, "__type">[] }>("/api/v1/routing-rules").catch(() => ({ data: [] })),
        get<{ data: Omit<AutoTagRow, "__type">[] }>("/api/v1/lead-autotag-rules").catch(() => ({ data: [] })),
      ]);
      setScoring((sRes.data || []).map((row) => ({ ...row, __type: "scoring" as const })));
      setRouting((rRes.data || []).map((row) => ({ ...row, __type: "routing" as const })));
      setAutotag((tRes.data || []).map((row) => ({ ...row, __type: "autotag" as const })));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [get, ready]);

  useEffect(() => { load(); }, [load]);

  const rows: RuleRow[] = useMemo(() => {
    const list: RuleRow[] = [...scoring, ...routing, ...autotag];
    const q = search.trim().toLowerCase();
    return q ? list.filter((r) => r.name?.toLowerCase().includes(q)) : list;
  }, [scoring, routing, autotag, search]);

  async function deleteRow(r: RuleRow) {
    setDeleteError(null);
    try {
      if (r.__type === "scoring") await del(`/api/v1/scoring-rules/${r.id}`);
      else if (r.__type === "routing") await del(`/api/v1/routing-rules/${r.id}`);
      else await del(`/api/v1/lead-autotag-rules/${r.id}`);
      await load();
    } catch (err) { setDeleteError(`"${r.name}" was not deleted. ${err instanceof Error ? err.message : "Try again."}`); }
  }

  function askDelete(r: RuleRow) {
    setAsk({
      title: `Delete "${r.name}"?`,
      body: "New leads stop getting this rule. It cannot be brought back.",
      confirmLabel: "Yes, delete it",
      cancelLabel: "Keep it",
      onConfirm: () => void deleteRow(r),
    });
  }

  const total = scoring.length + routing.length + autotag.length;
  return (
    <SparkPageShell
      title="Lead rules"
      subtitle={`${total} rule${total === 1 ? "" : "s"}`}
      help="Rules that run on every new lead: scoring rules add points when something happens, routing rules pick who owns the lead, and auto-tag rules tag it. Journeys (steps that run for each person over days) are in Journeys & Automations, Journeys."
      loading={loading}
      error={error}
      actions={
        <div className="flex flex-wrap gap-1.5">
          {RULE_KINDS.map((k) => (
            <button key={k.key} type="button" onClick={() => setRuleEditor({ type: k.key, id: null })} className="spark-btn spark-btn-secondary spark-btn-sm">
              <Plus className="h-3.5 w-3.5" /> {k.newLabel}
            </button>
          ))}
        </div>
      }
    >
      {deleteError && <div role="alert" className={`mb-3 rounded px-3 py-2 text-xs ring-1 ${TONE.bad.box} ${TONE.bad.ring}`}>{deleteError}</div>}
      <div className="mb-4 flex justify-end">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input type="search" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-56 rounded-md border border-slate-300 py-1 pl-7 pr-2 text-xs" />
        </div>
      </div>

      {rows.length === 0 && !loading ? (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            <AlertTriangle className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No rules yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Add a rule that scores, routes or tags new leads with one of the buttons above.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-28 px-3 py-2">Kind</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">What it does</th>
                <th className="w-24 px-3 py-2 text-right">Status</th>
                <th className="w-12 px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const kind = RULE_KINDS.find((k) => k.key === row.__type)!;
                const Icon = kind.icon;
                const on = row.is_active !== false;
                return (
                  <tr key={`${row.__type}-${row.id}`} className="hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                        <Icon className="h-3 w-3" /> {kind.label}
                      </span>
                    </td>
                    <td onClick={() => setRuleEditor({ type: row.__type, id: row.id })} className="cursor-pointer px-3 py-2 font-medium text-slate-900">{row.name}</td>
                    <td onClick={() => setRuleEditor({ type: row.__type, id: row.id })} className="max-w-md cursor-pointer truncate px-3 py-2 text-xs text-slate-600">
                      <RowSummary row={row} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold uppercase ${on ? TONE.ok.text : TONE.warn.text}`}>
                        <Power className="h-2.5 w-2.5" /> {on ? "On" : "Off"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={() => askDelete(row)} title="Delete" aria-label={`Delete ${row.name}`} className={`rounded p-1 ${TONE.bad.text} ${TONE.bad.hover}`}>
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog ask={ask} product="spark" onClose={() => setAsk(null)} />
      {ruleEditor && (
        <SparkRuleEditorModal
          open={true}
          ruleType={ruleEditor.type}
          ruleId={ruleEditor.id}
          onClose={() => setRuleEditor(null)}
          onChanged={() => { setRuleEditor(null); load(); }}
        />
      )}
    </SparkPageShell>
  );
}

function RowSummary({ row }: { row: RuleRow }) {
  if (row.__type === "scoring") return <span>When {row.event_trigger.replace(/[._]+/g, " ")}: {row.points > 0 ? "+" : ""}{row.points} points</span>;
  if (row.__type === "routing") return <span>Picks the owner by {row.routing_type.replace(/[._]+/g, " ")}</span>;
  return <span>Adds the tags: {summarizeTags(row.tags_json)}</span>;
}

function summarizeTags(j: string | null | undefined): string {
  if (!j) return "none";
  try {
    const arr = JSON.parse(j);
    if (Array.isArray(arr)) {
      if (arr.length === 0) return "none";
      if (arr.length <= 2) return arr.join(", ");
      return `${arr[0]}, ${arr[1]} and ${arr.length - 2} more`;
    }
  } catch { /* not a list */ }
  return "none";
}

export default SparkLeadRulesPage;
