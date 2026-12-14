// IdaDocuments - Ask IDA's Documents entry (?view=documents): the documents across every chat, searchable, each with
// Preview. It reuses the Documents panel: the cards are the chat's own DraftDocs, and Preview opens in the right pane
// (Codex r12 preview-a-document and documents-panel-clear-approved: owners scanned a long chat list for a document).
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAgentKnowledge } from "../../hooks/useAgentKnowledge";
import { useAllDocuments } from "../../hooks/useAllDocuments";
import { usePreviewSources } from "../../hooks/usePreviewSources";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { PlanItem } from "../../lib/agentKnowledge";
import { DOCS_EMPTY, DOCS_HEAD, DOCS_INTRO, DOCS_NONE_FOUND, DOCS_SEARCH_LABEL, documentMonths, matchDocuments } from "../../lib/idaDocuments";
import { draftDoc, draftDocKey, hiddenNamed, isDoneDoc } from "../../lib/chatDocuments";
import { PANE_WORDS } from "../../lib/chatDocuments";
import { useChatPane } from "./ChatPane";
import { DraftDocs } from "../argus/knowledge/DraftDocs";
import { BACK_TO_CHAT } from "../../lib/askIda";

// Home > Work > Done (build step 3, HOME_TEAM) shows this list too, with its own back words; Ask IDA passes none.
export function IdaDocumentsView({ onBack, backLabel = BACK_TO_CHAT }: { onBack: () => void; backLabel?: string }) {
  const api = useAgentKnowledge();
  const all = useAllDocuments();
  const { rows, tz, read } = all;
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const error = actionError || (all.error ? apiErrorMessage(all.error) : null);
  const setError = setActionError;
  const months = useMemo(() => documentMonths(), []);
  // Hide approved and sent applies to this list too, not only to the panel beside it (Codex r13: "clear the approved ones").
  const pane = useChatPane();
  const found = useMemo(() => matchDocuments(rows || [], query, tz), [rows, query, tz]);
  const hiding = !!pane?.hideDone;
  const hidden = useMemo(() => (hiding ? found.filter((i) => isDoneDoc(draftDoc(i, 0, tz))) : []), [hiding, found, tz]);
  // A plan row's Preview (?doc=<id>) arrives with that piece's preview open in the Documents panel.
  const [params] = useSearchParams();
  const docParam = params.get("doc");
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!docParam || !pane || opened.current === docParam) return;
    const key = draftDocKey({ item_id: docParam });
    if (pane.docs.some((d) => d.key === key)) { opened.current = docParam; pane.open(key); }
  }, [docParam, pane, pane?.docs]);
  const missing = !!docParam && rows !== null && !rows.some((i) => i.item_id === docParam);
  const hiddenIds = useMemo(() => new Set(hidden.map((i) => i.item_id)), [hidden]);
  const shown = useMemo(() => found.filter((i) => !hiddenIds.has(i.item_id)), [found, hiddenIds]);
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
        <button type="button" onClick={onBack} className="text-[12px] font-semibold text-slate-700 underline" data-ida-documents-back>{backLabel}</button>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        <p className="text-[12.5px] text-slate-700">{DOCS_INTRO}</p>
        <label className="block">
          <span className="sr-only">{DOCS_SEARCH_LABEL}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={DOCS_SEARCH_LABEL} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[13px]" data-ida-documents-search />
        </label>
        {missing && <p className="text-[12px] text-amber-800" role="status" data-ida-documents-missing>That piece has no written draft to preview yet. The pieces that do are below.</p>}
        {error && <p className="text-[12px] text-red-700" role="alert">{error}</p>}
        {rows === null && !error && <p className="text-xs text-slate-500" role="status">Reading your documents...</p>}
        {rows !== null && rows.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-[12.5px] text-slate-600" data-ida-documents-empty>{DOCS_EMPTY}</p>}
        {hiding && pane && (
          <p className="flex flex-wrap items-center gap-2 text-[12px] text-slate-700" data-ida-documents-hidden>
            <span>{hiddenNamed(hidden.map((i) => draftDoc(i, 0, tz))) || "Nothing approved or sent to hide."}</span>
            <button type="button" onClick={() => pane.applyHide(false)} className="font-semibold text-slate-900 underline" data-ida-documents-show-all>{PANE_WORDS.showAll}</button>
          </p>
        )}
        {rows !== null && rows.length > 0 && shown.length === 0 && !hiding && <p className="text-[12.5px] text-slate-600" data-ida-documents-none>{DOCS_NONE_FOUND}</p>}
        <DraftDocs
          drafts={found.map((item) => ({ n: 0, item }))}
          hiddenIds={hiddenIds}
          tz={tz} waitingOf={sources.waitingOf} weekOf={sources.weekOf} brand={sources.brand} busy={busy}
          onApprove={(i) => void approve(i)} loadPreview={sources.loadPreview}
        />
      </div>
    </div>
  );
}

export default IdaDocumentsView;
