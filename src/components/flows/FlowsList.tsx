// FlowsList - the list of flows on the process-flow engine, each opening in
// FlowBuilderModal. One component for every place a flow list shows:
//   SPARK -> Journeys & Automations -> Journeys   tag "spark", New journey
//   ARGUS -> Workflows -> All                      no tag (every flow)
// New creates a flow with the given tags and opens the builder on it.
import { useCallback, useEffect, useState } from "react";
import { Plus, ChevronRight } from "lucide-react";
import { useFlowsApi } from "../../hooks/useFlows";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { emptyDefinition, valueWords } from "../../lib/flowDefinition";
import type { FlowSummary } from "../../lib/flowsApi";
import { productColor } from "../../config/productTheme";
import { FlowBuilderModal } from "./FlowBuilderModal";

/** The product name a tag stands for (the catalog's connectors use these keys). */
const TAG_NAMES: Record<string, string> = { spark: "SPARK", oliver: "OLIVER", arion: "ARION", stella: "STELLA", argus: "ARGUS", global: "Global", custom: "Custom" };
export function tagName(tag: string): string { return TAG_NAMES[tag] || valueWords(tag); }

export function FlowsList({ tag, newTags, newLabel = "New journey", noun = "journey", eyebrow, emptyWords, title }: {
  /** Only flows with this tag; omit for every flow. */
  tag?: string;
  /** Tags a new flow is created with; omit to hide the New button. */
  newTags?: string[];
  newLabel?: string;
  noun?: string;
  eyebrow?: string;
  emptyWords?: string;
  title?: string;
}) {
  const flows = useFlowsApi();
  const [rows, setRows] = useState<FlowSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const SPARK = productColor("spark");

  const load = useCallback(async () => {
    if (!flows.ready) return;
    setLoading(true); setError(null);
    try { setRows(await flows.list(tag || null)); }
    catch (err) { setError(`Your ${noun}s could not be loaded. ${apiErrorMessage(err)}`); }
    finally { setLoading(false); }
  }, [flows, tag, noun]);
  useEffect(() => { void load(); }, [load]);

  async function create() {
    const name = newName.trim();
    if (!name || !newTags) return;
    setCreateError(null);
    try {
      const f = await flows.create({ name, tags: newTags, definition: emptyDefinition() });
      if (!f.flow_id) { setCreateError(`The ${noun} was not created: the server sent nothing back. Try again.`); return; }
      setNewName(""); setCreating(false);
      await load();
      setOpenId(f.flow_id);
    } catch (err) { setCreateError(apiErrorMessage(err)); }
  }

  return (
    <section className="mb-6" data-flows-list={tag || "all"}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        {title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}
        {newTags && (
          <button type="button" onClick={() => { setCreating(true); setCreateError(null); }} className="spark-btn spark-btn-accent spark-btn-sm" data-flows-new>
            <Plus className="h-3.5 w-3.5" /> {newLabel}
          </button>
        )}
      </div>
      {creating && (
        <div className="mb-3 rounded border p-3" style={{ borderColor: `${SPARK}66`, background: `${SPARK}0D` }}>
          <div className="text-sm font-medium text-slate-800">Name this {noun}</div>
          <p className="mt-0.5 text-xs text-slate-600">It starts paused, so you can lay out the steps before anybody enters it.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void create(); } }}
              placeholder="Weekly new-lead outreach" className="min-w-[16rem] flex-1 rounded border border-slate-300 px-2 py-1 text-sm" />
            <button type="button" onClick={() => void create()} disabled={!newName.trim()} className="spark-btn spark-btn-accent spark-btn-sm">Create</button>
            <button type="button" onClick={() => { setCreating(false); setNewName(""); setCreateError(null); }} className="text-xs text-slate-500 hover:text-slate-700">Cancel</button>
          </div>
          {createError && <div role="alert" className="mt-2 text-xs text-rose-700">{createError}</div>}
        </div>
      )}
      {error && (
        <div role="alert" className="mb-2 flex flex-wrap items-center gap-2 rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200">
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => void load()} className="rounded border border-rose-300 px-2 py-0.5 font-semibold">Try again</button>
        </div>
      )}
      {loading ? (
        <div className="rounded border border-slate-200 p-6 text-center text-sm text-slate-500">Loading...</div>
      ) : rows.length === 0 && !error ? (
        <div className="rounded border border-slate-200 p-6 text-center text-sm text-slate-500">{emptyWords || `No ${noun}s yet.`}</div>
      ) : rows.length > 0 && (
        <div className="overflow-hidden rounded border border-slate-200 bg-white">
          {rows.map((f) => (
            <button key={f.flow_id} type="button" onClick={() => setOpenId(f.flow_id)} data-flow-row={f.flow_id}
              className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-b-0 hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900">{f.name}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  {f.tags.map((t) => (
                    <span key={t} className="rounded px-1 text-[10px] font-bold uppercase ring-1 ring-slate-300">{tagName(t)}</span>
                  ))}
                  <span>{f.runs_active} in it now</span>
                  <span>· {f.runs_done} finished</span>
                  {f.published_version != null && <span>· version {f.published_version}</span>}
                </div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${f.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {f.status === "active" ? "Active" : "Paused"}
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>
      )}
      <FlowBuilderModal open={!!openId} flowId={openId} eyebrow={eyebrow} onClose={() => { setOpenId(null); void load(); }}
        onChanged={(f) => setRows((list) => list.map((x) => (x.flow_id === f.flow_id ? { ...x, name: f.name, status: f.status, tags: f.tags, published_version: f.published_version } : x)))} />
    </section>
  );
}

export default FlowsList;
