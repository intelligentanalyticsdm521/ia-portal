// ProjectDocuments - the Documents part of an ARGUS AI project (27 Oct 2026),
// drawn in the project editor (pages/argus/AskArgusPage.tsx ProjectEditor).
//
// A project is a folder of work the business sets up its own way; it can hold
// documents, which ARGUS AI and its agents read with the project's
// instructions whenever work is done in it. platform-api keeps their text
// (hooks/useTeam.ts useArgusDocumentsApi); every sentence is in lib/askArgus.ts.
//
//   Add       one file at a time: PDF, Word (.docx), text, Markdown or CSV, up
//             to 10 MB, checked here first with the server's own sentence, then
//             sent as base64. The project is saved first (ensureSaved), since
//             the server only takes documents for a project it has.
//   Remove    asked inline ("Remove it?" Yes / Keep it), never a browser dialog.
//   Meter     "Documents: <used> of <limit> used" (sizes, e.g. 340 KB of 5 MB); near or at the cap, the
//             server's warning and "Request more storage" (the support ticket,
//             filled in).
//   New       a project not saved yet says "Save the project first, then add documents."
import { useEffect, useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { TONE } from "../../config/productTheme";
import {
  DOC_ACCEPT, DOC_HELP_WORDS, DOC_READS_WORDS, docsTooLongLine, DOC_SAVE_FIRST_WORDS, docContentType, docFileProblem, docRefusal, documentLine,
  normalizeAdded, normalizeDocuments, storageLine, usageOf,
  type ProjectDocument, type StorageUsage,
} from "../../lib/askArgus";
import type { ArgusDocumentsApi } from "../../hooks/useTeam";

/** A file's contents as base64, without the data: prefix. */
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || "").replace(/^data:[^,]*,/, ""));
    r.onerror = () => reject(r.error || new Error("The file could not be read."));
    r.readAsDataURL(file);
  });
}

/** The usage a refusal carries (a 409 for full storage sends it), else null. */
function usageInRefusal(err: unknown): StorageUsage | null {
  const body = err && typeof err === "object" ? (err as { body?: unknown }).body : null;
  return body ? usageOf((body as { data?: unknown }).data ?? null) : null;
}

export function ProjectDocuments({ projectId, api, ensureSaved, onRequestStorage }: {
  /** null: a new project, not saved yet. */
  projectId: string | null;
  api: ArgusDocumentsApi;
  /** Saves the chats and projects now, so the server has the project before a document is added. */
  ensureSaved: () => Promise<void>;
  onRequestStorage: () => void;
}) {
  const [docs, setDocs] = useState<ProjectDocument[] | null>(null);
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!projectId || !api.ready) return;
    let gone = false;
    setDocs(null);
    setError(null);
    api.list(projectId).then((b) => {
      if (gone) return;
      const out = normalizeDocuments(b);
      setDocs(out.documents);
      setUsage(out.usage);
    }).catch((err) => {
      if (gone) return;
      setDocs([]);
      setError(docRefusal(err));
    });
    return () => { gone = true; };
  }, [projectId, api]);

  const add = async (file: File) => {
    if (!projectId) return;
    setError(null);
    const problem = docFileProblem(file);
    if (problem) { setError(problem); return; }
    setAdding(file.name);
    try {
      const contentBase64 = await readBase64(file);
      await ensureSaved();
      const out = normalizeAdded(await api.add(projectId, { filename: file.name, contentBase64, contentType: docContentType(file.name)! }));
      if (out.document) setDocs((d) => [out.document!, ...(d || [])]);
      if (out.usage) setUsage(out.usage);
    } catch (err) {
      setError(docRefusal(err));
      const u = usageInRefusal(err);
      if (u) setUsage(u);
    } finally {
      setAdding(null);
    }
  };

  const remove = async (doc: ProjectDocument) => {
    if (!projectId) return;
    setError(null);
    setRemoving(doc.document_id);
    try {
      const u = usageOf(await api.remove(projectId, doc.document_id));
      setDocs((d) => (d || []).filter((x) => x.document_id !== doc.document_id));
      if (u) setUsage(u);
    } catch (err) {
      setError(docRefusal(err));
    } finally {
      setRemoving(null);
      setAsking(null);
    }
  };

  return (
    <div className="mt-3 text-xs" data-project-documents data-tour="argus-project-documents">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-slate-800">Documents</p>
        {projectId && api.ready && (
          <button type="button" onClick={() => picker.current?.click()} disabled={!!adding} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 underline disabled:opacity-40" data-add-document>
            <Upload className="h-3 w-3" />Add a document
          </button>
        )}
      </div>
      <p className="mt-0.5 text-[11px] text-slate-600">{DOC_HELP_WORDS}</p>
      <p className="mt-0.5 text-[11px] text-slate-600" data-documents-reads>{DOC_READS_WORDS}</p>
      {!projectId ? (
        <p className="mt-1 text-slate-500" data-documents-save-first>{DOC_SAVE_FIRST_WORDS}</p>
      ) : (
        <>
          <input
            ref={picker}
            type="file"
            accept={DOC_ACCEPT}
            className="hidden"
            aria-label="Choose a document"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void add(f);
            }}
          />
          {adding && <p className="mt-1 text-slate-600" role="status">Adding {adding}...</p>}
          {error && <p className={`mt-1 rounded px-2 py-1 ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert" data-documents-error>{error}</p>}
          {docs === null && !error && <p className="mt-1 text-slate-500">Reading the documents...</p>}
          {docs && docs.length === 0 && !adding && <p className="mt-1 text-slate-500">No documents yet.</p>}
          {docs && docs.length > 0 && (
            <ul className="mt-1 space-y-1" data-documents>
              {docs.map((d) => (
                <li key={d.document_id} className="rounded border border-slate-200 px-2 py-1" data-document={d.document_id}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1">
                      <FileText className="h-3 w-3 flex-shrink-0 text-slate-500" />
                      <span className="truncate text-slate-800" title={d.filename}>{d.filename}</span>
                    </span>
                    {asking !== d.document_id && (
                      <button type="button" onClick={() => setAsking(d.document_id)} className="flex-shrink-0 text-[11px] font-semibold text-slate-600 underline">Remove</button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">{documentLine(d)}</p>
                  {asking === d.document_id && (
                    <div className="mt-1 flex flex-wrap items-center gap-2" data-document-remove-ask>
                      <span className="text-slate-700">Remove it? IDA stops reading it.</span>
                      <button type="button" disabled={removing === d.document_id} onClick={() => void remove(d)} className="rounded bg-slate-900 px-2 py-0.5 font-semibold text-white disabled:opacity-40">
                        {removing === d.document_id ? "Removing..." : "Yes, remove it"}
                      </button>
                      <button type="button" onClick={() => setAsking(null)} className="font-semibold text-slate-700 underline">Keep it</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {docs && docsTooLongLine(docs) && <p className={`mt-1 rounded px-2 py-1 ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-documents-too-long>{docsTooLongLine(docs)}</p>}
        </>
      )}
      {usage && (
        <div className="mt-2" data-documents-storage={usage.state}>
          <p className="text-[11px] text-slate-600">{storageLine(usage)}</p>
          {usage.state !== "ok" && (
            <p className={`mt-1 rounded px-2 py-1 ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">
              {usage.warning && <span>{usage.warning} </span>}
              <button type="button" onClick={onRequestStorage} className="font-semibold underline" data-request-storage>Request more storage</button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default ProjectDocuments;
