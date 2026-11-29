// FlowsList - the list of flows on the process-flow engine, each opening in
// FlowBuilderModal. One component for every place a flow list shows:
//   SPARK -> Journeys -> Journeys   tag "spark", New journey
//   ARGUS -> Workflows -> All                      no tag (every flow), or
//                                                  ?tag=<product> (one product's: the
//                                                  STELLA, ARION and OLIVER Dashboards
//                                                  link ?tag=stella / arion / oliver;
//                                                  23 Oct 2026, no product has a
//                                                  Workflows menu row of its own)
// New creates a flow with the given tags and opens the builder on it.
// "Start from a template" (phase 2) lists GET /me/flows/templates for this
// menu and makes a flow from one with POST /me/flows/from-template; the four
// SPARK recipes that used to be switches arrive here as templates and flows.
import { useCallback, useEffect, useState } from "react";
import { Plus, ChevronRight, LayoutTemplate, Lock, X } from "lucide-react";
import { useFlowsApi } from "../../hooks/useFlows";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { newFlowDefinition, templatesFor, valueWords, type FlowTemplate } from "../../lib/flowDefinition";
import type { FlowSummary } from "../../lib/flowsApi";
import { productColor, TONE } from "../../config/productTheme";
import type { IadmModalProduct } from "../IadmModal";
import { FlowBuilderModal } from "./FlowBuilderModal";

/** The product name a tag stands for (the catalog's connectors use these keys). */
const TAG_NAMES: Record<string, string> = { spark: "SPARK", oliver: "OLIVER", arion: "ARION", stella: "STELLA", argus: "ARGUS", global: "Global", custom: "Custom" };
export function tagName(tag: string): string { return TAG_NAMES[tag] || valueWords(tag); }

/** Closing the builder takes ?flow= off the address, so a reload does not open it again. */
function dropFlowParam() {
  try {
    const u = new URL(window.location.href);
    if (!u.searchParams.has("flow")) return;
    u.searchParams.delete("flow");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch { /* the address stays as it is */ }
}

export function FlowsList({ tag, newTags, newLabel = "New workflow", noun = "workflow", eyebrow, emptyWords, title, product, templates = false, namePlaceholder }: {
  /** Only flows with this tag; omit for every flow. */
  tag?: string;
  /** Tags a new flow is created with; omit to hide the New button. */
  newTags?: string[];
  newLabel?: string;
  noun?: string;
  eyebrow?: string;
  emptyWords?: string;
  title?: string;
  /** The builder's accent; defaults to the tag's product (ARGUS when there is no tag). */
  product?: IadmModalProduct;
  /** Show "Start from a template". */
  templates?: boolean;
  /** An example name in the New box ("Website inquiry follow-up" on ARION). */
  namePlaceholder?: string;
}) {
  const flows = useFlowsApi();
  const [rows, setRows] = useState<FlowSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // ?flow=<id> opens that workflow in the builder (21 Oct 2026: Ask ARGUS's
  // "Open <workflow>" button after it explains a workflow).
  const [openId, setOpenId] = useState<string | null>(() => {
    try { return new URLSearchParams(window.location.search).get("flow"); } catch { return null; }
  });
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [templateRows, setTemplateRows] = useState<FlowTemplate[] | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateBusy, setTemplateBusy] = useState<string | null>(null);
  const accentProduct: IadmModalProduct = product || (tag === "oliver" ? "oliver" : tag === "spark" ? "spark" : tag === "arion" ? "arion" : tag === "stella" ? "stella" : "argus");
  const ACCENT = productColor(accentProduct);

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
      const f = await flows.create({ name, tags: newTags, definition: newFlowDefinition() });
      if (!f.flow_id) { setCreateError(`The ${noun} was not created: the server sent nothing back. Try again.`); return; }
      setNewName(""); setCreating(false);
      await load();
      setOpenId(f.flow_id);
    } catch (err) { setCreateError(apiErrorMessage(err)); }
  }

  async function openTemplates() {
    setPicking(true); setCreating(false); setTemplateError(null);
    if (templateRows) return;
    try { setTemplateRows(templatesFor(await flows.templates(tag || null), tag || null)); }
    catch (err) { setTemplateError(`The templates could not be loaded. ${apiErrorMessage(err)}`); }
  }

  async function startFromTemplate(t: FlowTemplate) {
    setTemplateBusy(t.template_key); setTemplateError(null);
    try {
      const f = await flows.fromTemplate({ template_key: t.template_key, name: t.name, ...(newTags ? { tags: newTags } : {}) });
      if (!f.flow_id) { setTemplateError(`The ${noun} was not made: the server sent nothing back. Try again.`); return; }
      setPicking(false);
      await load();
      setOpenId(f.flow_id);
    } catch (err) { setTemplateError(`"${t.name}" was not made. ${apiErrorMessage(err)}`); }
    finally { setTemplateBusy(null); }
  }

  return (
    <section className="mb-6" data-flows-list={tag || "all"}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        {title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {templates && (
            <button type="button" onClick={() => void openTemplates()} className="spark-btn spark-btn-secondary spark-btn-sm" data-flows-templates>
              <LayoutTemplate className="h-3.5 w-3.5" /> Start from a template
            </button>
          )}
          {newTags && (
            <button type="button" onClick={() => { setCreating(true); setPicking(false); setCreateError(null); }} className="spark-btn spark-btn-accent spark-btn-sm" data-flows-new>
              <Plus className="h-3.5 w-3.5" /> {newLabel}
            </button>
          )}
        </div>
      </div>
      {picking && (
        <div className="mb-3 rounded border p-3" style={{ borderColor: `${ACCENT}66`, background: `${ACCENT}0D` }} data-flows-template-list>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-slate-800">Start from a template</div>
              <p className="mt-0.5 text-xs text-slate-600">It is made paused, with its steps laid out. Open it, check the steps, then switch it on.</p>
            </div>
            <button type="button" onClick={() => setPicking(false)} aria-label="Close" title="Close" className="text-slate-500 hover:text-slate-800"><X className="h-4 w-4" /></button>
          </div>
          {templateError && <div role="alert" className={`mt-2 text-xs ${TONE.bad.text}`}>{templateError}</div>}
          {!templateRows && !templateError && <div className="mt-2 text-xs text-slate-500">Loading...</div>}
          {templateRows && templateRows.length === 0 && <div className="mt-2 text-xs text-slate-500">No templates here yet.</div>}
          {templateRows && templateRows.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {templateRows.map((t) => {
                const locked = t.allowed === false;
                return (
                  <li key={t.template_key} className="flex flex-wrap items-start gap-2 rounded border border-slate-200 bg-white p-2" data-flow-template={t.template_key}>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900">{t.name}</div>
                      {t.description && <div className="text-xs text-slate-600">{t.description}</div>}
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px]">
                        {t.tags.map((x) => <span key={x} className="rounded px-1 font-bold uppercase ring-1 ring-slate-300">{tagName(x)}</span>)}
                        {locked && <span className={`inline-flex items-center gap-1 font-semibold ${TONE.warn.text}`} data-template-needs><Lock className="h-3 w-3" />Needs {t.needs || "a higher plan"}</span>}
                      </div>
                    </div>
                    <button type="button" disabled={locked || templateBusy !== null} onClick={() => void startFromTemplate(t)} className="spark-btn spark-btn-secondary spark-btn-sm"
                      title={locked ? `Needs ${t.needs || "a higher plan"}` : `Make a ${noun} from this template`}>
                      {templateBusy === t.template_key ? "Making it..." : "Use this"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      {creating && (
        <div className="mb-3 rounded border p-3" style={{ borderColor: `${ACCENT}66`, background: `${ACCENT}0D` }}>
          <div className="text-sm font-medium text-slate-800">Name this {noun}</div>
          <p className="mt-0.5 text-xs text-slate-600">It starts paused, so you can lay out the steps before anybody enters it.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void create(); } }}
              placeholder={namePlaceholder || (product === "spark" ? "Weekly new-lead outreach" : "Booking confirmed follow-up")} className="min-w-[16rem] flex-1 rounded border border-slate-300 px-2 py-1 text-sm" />
            <button type="button" onClick={() => void create()} disabled={!newName.trim()} className="spark-btn spark-btn-accent spark-btn-sm">Create</button>
            <button type="button" onClick={() => { setCreating(false); setNewName(""); setCreateError(null); }} className="text-xs text-slate-500 hover:text-slate-700">Cancel</button>
          </div>
          {createError && <div role="alert" className={`mt-2 text-xs ${TONE.bad.text}`}>{createError}</div>}
        </div>
      )}
      {error && (
        <div role="alert" className={`mb-2 flex flex-wrap items-center gap-2 rounded px-3 py-2 text-xs ring-1 ${TONE.bad.box} ${TONE.bad.ring}`}>
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => void load()} className={`rounded border px-2 py-0.5 font-semibold ${TONE.bad.strongBorder}`}>Try again</button>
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
              // The Lead Journey Lead Gen setup makes (LUMEN routes/leadJourney.js names it so): the Tour lights its own row (D-TOUR768-CRM-STOP49/117).
              data-flow-lead={f.name === "Lead Journey" ? "" : undefined}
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
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${f.status === "active" ? TONE.ok.pill : TONE.warn.pill}`}>
                {f.status === "active" ? "Active" : "Paused"}
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>
      )}
      <FlowBuilderModal open={!!openId} flowId={openId} eyebrow={eyebrow} product={accentProduct} noun={noun} onClose={() => { setOpenId(null); dropFlowParam(); void load(); }}
        onChanged={(f) => setRows((list) => list.map((x) => (x.flow_id === f.flow_id ? { ...x, name: f.name, status: f.status, tags: f.tags, published_version: f.published_version } : x)))} />
    </section>
  );
}

export default FlowsList;
