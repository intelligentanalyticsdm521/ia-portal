// IdaDocuments - Ask IDA's Documents entry (?view=documents): the documents across every chat, searchable, each with
// Preview. It reuses the Documents panel: the cards are the chat's own DraftDocs, and Preview opens in the right pane
// (Codex r12 preview-a-document and documents-panel-clear-approved: owners scanned a long chat list for a document).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAgentKnowledge } from "../../hooks/useAgentKnowledge";
import { usePreviewSources } from "../../hooks/usePreviewSources";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { PlanItem } from "../../lib/agentKnowledge";
import { DOCS_EMPTY, DOCS_HEAD, DOCS_INTRO, DOCS_NONE_FOUND, DOCS_ROLES, DOCS_SEARCH_LABEL, documentMonths, documentRows, matchDocuments } from "../../lib/idaDocuments";
import { DraftDocs } from "../argus/knowledge/DraftDocs";
import { BACK_TO_CHAT } from "../../lib/askIda";

export function IdaDocumentsView({ onBack }: { onBack: () => void }) {
  const api = useAgentKnowledge();
  const [rows, setRows] = useState<PlanItem[] | null>(null);
  const [tz, setTz] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const months = useMemo(() => documentMonths(), []);
  const read = useCallback(async () => {
    const reads = months.flatMap((m) => DOCS_ROLES.map((r) => api.plan(r, m, { withDrafts: true }).catch(() => null)));
    const out = await Promise.all(reads);
    setRows(documentRows(out.flatMap((o) => (o ? o.items : []))));
    const zone = out.find((o) => o && o.timeZone)?.timeZone || null;
    if (zone) setTz(zone);
  }, [api, months]);
  useEffect(() => { if (api.ready) void read().catch((e) => setError(apiErrorMessage(e))); }, [api.ready, read]);
  const shown = useMemo(() => matchDocuments(rows || [], query, tz), [rows, query, tz]);
  const sources = usePreviewSources(months[2], useMemo(() => shown.filter((i) => i.status === "drafted"), [shown]));
  const approve = async (i: PlanItem) => {
    if (!i.output_id) return;
    setBusy(true);
    try { await api.approveDraft(i.output_id); await read(); } catch (e) { setError(`It wasn't approved. ${apiErrorMessage(e)}`); } finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-ida-documents>
      <div className="flex flex-none flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <h2 className="text-[14px] font-bold text-slate-900">{DOCS_HEAD}</h2>
        {rows && <span className="text-[12px] text-slate-600" data-ida-documents-count>{rows.length} {rows.length === 1 ? "document" : "documents"}</span>}
        <span className="flex-1" />
        <button type="button" onClick={onBack} className="text-[12px] font-semibold text-slate-700 underline" data-ida-documents-back>{BACK_TO_CHAT}</button>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        <p className="text-[12.5px] text-slate-700">{DOCS_INTRO}</p>
        <label className="block">
          <span className="sr-only">{DOCS_SEARCH_LABEL}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={DOCS_SEARCH_LABEL} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[13px]" data-ida-documents-search />
        </label>
        {error && <p className="text-[12px] text-red-700" role="alert">{error}</p>}
        {rows === null && !error && <p className="text-xs text-slate-500" role="status">Reading your documents...</p>}
        {rows !== null && rows.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-[12.5px] text-slate-600" data-ida-documents-empty>{DOCS_EMPTY}</p>}
        {rows !== null && rows.length > 0 && shown.length === 0 && <p className="text-[12.5px] text-slate-600" data-ida-documents-none>{DOCS_NONE_FOUND}</p>}
        <DraftDocs
          drafts={shown.map((item) => ({ n: 0, item }))}
          tz={tz} waitingOf={sources.waitingOf} weekOf={sources.weekOf} brand={sources.brand} busy={busy}
          onApprove={(i) => void approve(i)} loadPreview={sources.loadPreview}
        />
      </div>
    </div>
  );
}

export default IdaDocumentsView;
