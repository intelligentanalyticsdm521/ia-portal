// ClientFilesPage (v2) - Consulting > Files for a client (approved client
// mockup, 17 Nov 2026; question C7: heading "Files we sent you", search, Project
// and State filters, and the "waiting on you" pill filters). Replaces
// ClientConsultingDeliverablesPage behind VITE_CONSULTING_CLIENT_V2; every old
// row is kept (scope C6, 19 rows; the approval panel C7, 15 rows).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Inbox } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { FILE_STATE_FILTERS, NO_PROJECT, fileShown } from "../../../lib/consultingClient";
import { ClientFileRow, type ClientFile } from "../../../components/consulting/v2/ClientFileRow";
import { Empty, ErrorCard, Loading, PageHeading } from "../../../components/consulting/v2/ClientBits";

/** GET /consulting-deliverables, every file sent to this business (history always an array). */
export async function loadClientFiles(get: <T>(path: string) => Promise<T>): Promise<ClientFile[]> {
  const r = await get<{ deliverables: ClientFile[] }>("/consulting-deliverables"); // parity: C6.17
  return Array.isArray(r?.deliverables)
    ? r.deliverables.map((d) => ({ ...d, history: Array.isArray(d.history) ? d.history : [] }))
    : [];
}

export function ClientFilesPage() {
  const { get, ready } = useOliverApi();
  const [files, setFiles] = useState<ClientFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [project, setProject] = useState("");
  const [params] = useSearchParams();
  // Home's "Review ›" on a waiting file opens Files filtered to what waits on them.
  const [state, setState] = useState(() => (["waiting", "changes", "approved", "sent"].includes(params.get("state") || "") ? String(params.get("state")) : ""));

  const load = useCallback(async () => {
    if (!ready) return;
    setError(null);
    try { setFiles(await loadClientFiles(get)); }
    catch (e) { setError(apiErrorMessage(e)); setFiles([]); }
    finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { void load(); }, [load]);

  const projects = useMemo(() => [...new Set(files.map((f) => f.project_name).filter(Boolean) as string[])].sort(), [files]);
  const waiting = files.filter((f) => f.state === "waiting").length;
  const shown = files.filter((f) => fileShown(f, { q, project, state }));

  if (loading) return <Loading what="your documents" parity="C6.14" />;
  if (error) return <ErrorCard what="your documents" message={error} onRetry={() => { setLoading(true); void load(); }} parity="C6.15" />;

  return (
    <div className="space-y-3">
      <PageHeading title="Files we sent you" sub="Designs, plans and reports, with the date each was sent and whether it's approved.">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700" data-parity="C6.2 C6.18"><strong>{files.length}</strong> document{files.length === 1 ? "" : "s"}</span>
        {waiting > 0 && (
          <button type="button" data-tour="consulting-files-waiting" onClick={() => setState("waiting")} data-parity="C6.3"
            className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200">
            {waiting} waiting on you
          </button>
        )}
      </PageHeading>

      {files.length === 0 ? (
        <Empty icon={<Inbox className="h-8 w-8" />} title="Nothing sent to you yet." parity="C6.16">
          Every document we send you, designs, plans, reports, lands here with the date it was sent and whether it&apos;s been approved.
        </Empty>
      ) : (
        <>
          <div className="flex flex-col gap-2 md:flex-row" data-tour="consulting-files-filters" data-parity="C6.1">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your files"
              className="min-w-0 flex-[2] rounded-md border border-slate-300 px-2 py-1.5 text-xs" />
            <select value={project} onChange={(e) => setProject(e.target.value)} aria-label="Project" className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs">
              <option value="">All projects</option>
              {projects.map((p) => <option key={p} value={p}>{p}</option>)}
              <option value={NO_PROJECT}>Not in a project</option>
            </select>
            <select value={state} onChange={(e) => setState(e.target.value)} aria-label="State" className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs">
              {FILE_STATE_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          {shown.length === 0
            ? <Empty title="No files match these filters." />
            : <div className="space-y-2">{shown.map((f) => <ClientFileRow key={f.deliverable_id} file={f} onChanged={() => void load()} />)}</div>}
        </>
      )}
    </div>
  );
}

export default ClientFilesPage;
