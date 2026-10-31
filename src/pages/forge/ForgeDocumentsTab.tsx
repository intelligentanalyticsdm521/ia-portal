/**
 * ForgeDocumentsTab — the files on a record (HESTIA Phase 3, scope D10).
 *
 * The lease, the utility bill, the signed release, the award letter: on a
 * client, an assistance award, a funder, a funding application or a
 * volunteer. "Add a document" picks a file; the list says what each file is,
 * how big, and who added it when; Download fetches it through forge-api (the
 * same organization, role and caseload checks as the record — there is no
 * public link to a file); Archive hides it and keeps it.
 *
 * Board and read-only members see the list and can download; Add and Archive
 * are not offered to them (the API refuses them anyway). Every save says it
 * saved, and every refusal is the API's own sentence, beside the button.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  downloadDocument, listDocuments, setDocumentArchived, uploadDocument,
  type DocumentRow, type EntityKey,
} from '../../lib/forgeApi';
import { Button, EmptyState, Pill } from './ForgeLayout';
import {
  ACCEPT_ATTRIBUTE, KEPT_SENTENCE, NO_SCAN_NOTE, addedNotice, archivedNotice, checkBeforeUpload, documentDetail,
  emptyDocumentsText, restoredNotice,
} from './forgeDocuments';
import { describeError, useForgeApi } from './useForge';

export function ForgeDocumentsTab({
  entity, recordId, canWrite, onCountChange, onChanged,
}: {
  entity: EntityKey;
  recordId: string;
  canWrite: boolean;
  /** Told how many live documents there are, for the tab's label. */
  onCountChange?: (n: number) => void;
  /** Told after a file is added, archived or brought back, so the record's
      History shows it without reopening the record (clicked, 10 Oct). */
  onChanged?: () => void;
}) {
  const { ready, withParams } = useForgeApi();
  const [showArchived, setShowArchived] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ error?: string; saved?: string } | null>(null);
  const [rowMsg, setRowMsg] = useState<Record<number, { error?: string; saved?: string; busy?: boolean }>>({});
  const picker = useRef<HTMLInputElement | null>(null);

  /* Archived ones come too, and "Show archived" filters here: the tab can then
     say how many are archived when none is showing. */
  const [allDocs, setAllDocs] = useState<DocumentRow[] | null>(null);
  const load = useCallback(async () => {
    try {
      const rows = await withParams((p) => listDocuments(p, entity, recordId, true));
      setAllDocs(rows);
      setLoadErr(null);
      onCountChange?.(rows.filter((d) => !d.is_archived).length);
    } catch (e) {
      setLoadErr(describeError(e, "this record's documents"));
      console.error(e);
    }
  }, [withParams, entity, recordId, onCountChange]);
  /* Worked out on every render, not copied in an effect: the frame after
     ticking "Show archived" said "No documents, archived or not." */
  const docs = useMemo(
    () => (allDocs === null ? null : showArchived ? allDocs : allDocs.filter((d) => !d.is_archived)),
    [allDocs, showArchived],
  );
  const archivedCount = (allDocs ?? []).filter((d) => d.is_archived).length;

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const onPicked = useCallback(async (file: File | undefined) => {
    if (picker.current) picker.current.value = '';
    if (!file) return;
    const problem = checkBeforeUpload(file.name, file.size);
    if (problem) { setUploadMsg({ error: problem }); return; }
    setUploading(true); setUploadMsg(null);
    try {
      const doc = await withParams((p) => uploadDocument(p, entity, recordId, file));
      setUploadMsg({ saved: addedNotice(doc.file_name) });
      await load();
      onChanged?.();
    } catch (e) {
      setUploadMsg({ error: describeError(e, 'this document') });
      console.error(e);
    } finally { setUploading(false); }
  }, [withParams, entity, recordId, load, onChanged]);

  const download = useCallback(async (d: DocumentRow) => {
    setRowMsg((m) => ({ ...m, [d.document_id]: { busy: true } }));
    try {
      const blob = await withParams((p) => downloadDocument(p, d.document_id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = d.file_name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setRowMsg((m) => ({ ...m, [d.document_id]: {} }));
    } catch (e) {
      setRowMsg((m) => ({ ...m, [d.document_id]: { error: describeError(e, 'this document') } }));
      console.error(e);
    }
  }, [withParams]);

  const toggleArchived = useCallback(async (d: DocumentRow) => {
    setRowMsg((m) => ({ ...m, [d.document_id]: { busy: true } }));
    try {
      await withParams((p) => setDocumentArchived(p, d.document_id, !d.is_archived));
      setUploadMsg({ saved: d.is_archived ? restoredNotice(d.file_name) : archivedNotice(d.file_name, showArchived) });
      setRowMsg((m) => ({ ...m, [d.document_id]: {} }));
      await load();
      onChanged?.();
    } catch (e) {
      setRowMsg((m) => ({ ...m, [d.document_id]: { error: describeError(e, 'this document') } }));
      console.error(e);
    }
  }, [withParams, load, onChanged, showArchived]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Show archived
        </label>
        {canWrite && (
          <div className="flex max-w-xl flex-col items-end gap-1">
            <input
              ref={picker}
              type="file"
              accept={ACCEPT_ATTRIBUTE}
              className="hidden"
              aria-label="Choose a file to add"
              onChange={(e) => onPicked(e.target.files?.[0])}
            />
            <Button variant="primary" onClick={() => picker.current?.click()} disabled={uploading}>
              {uploading ? 'Adding…' : 'Add a document'}
            </Button>
            {uploadMsg && (
              <p className={`text-right text-sm ${uploadMsg.error ? 'text-red-600' : 'text-emerald-700'}`} role={uploadMsg.error ? 'alert' : 'status'}>
                {uploadMsg.error ?? uploadMsg.saved}
              </p>
            )}
          </div>
        )}
      </div>

      {loadErr ? (
        <p className="text-sm text-red-600">{loadErr}</p>
      ) : !docs ? (
        <EmptyState>Loading documents…</EmptyState>
      ) : docs.length === 0 ? (
        <EmptyState>
          {emptyDocumentsText(showArchived, archivedCount)}
          {canWrite ? ` ${KEPT_SENTENCE}` : ''}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4 font-semibold">Document</th>
                <th className="py-2 pr-4 font-semibold">Added</th>
                <th className="py-2 pr-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.map((d) => {
                const st = rowMsg[d.document_id] ?? {};
                return (
                  <tr key={d.document_id} className="align-top">
                    <td className="py-2 pr-4">
                      <span className="inline-flex flex-wrap items-center gap-2 font-medium text-slate-900">
                        <span className="break-all">{d.file_name}</span>
                        {d.is_archived && <Pill>Archived</Pill>}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-slate-600">{documentDetail(d)}</td>
                    <td className="py-2 pr-2 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <Button size="sm" onClick={() => download(d)} disabled={st.busy}>
                          <Download className="h-3.5 w-3.5" aria-hidden /> Download
                        </Button>
                        {canWrite && (
                          <Button size="sm" onClick={() => toggleArchived(d)} disabled={st.busy}>
                            {d.is_archived ? 'Restore' : 'Archive'}
                          </Button>
                        )}
                      </div>
                      {st.error && <p className="mt-1 text-xs text-red-600" role="alert">{st.error}</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">{NO_SCAN_NOTE}</p>
    </div>
  );
}

export default ForgeDocumentsTab;
