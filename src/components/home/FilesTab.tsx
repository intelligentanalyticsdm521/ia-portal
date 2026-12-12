// components/home/FilesTab.tsx - Home > Files (Home redesign, behind HOME_TEAM). Rewritten by Claude 12 Dec 2026
// (Brandon: only Claude writes IDA code).
//
// The files the owner gave IDA in their Ask IDA projects, project by project (platform-api GET
// .../projects/:id/documents), with the storage line (GET .../storage). Drafts IDA wrote live in Work > Done. The one
// shared library every manager uses, each file saying which managers use it, waits on GET /businesses/:id/files, which
// does not exist yet: its card says so in plain words, never sample rows.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useArgusDocumentsApi } from "../../hooks/useTeam";
import { chatViewRoute } from "../../lib/agentNav";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { documentLine, normalizeDocuments, storageLine, usageOf, type ProjectDocument } from "../../lib/askArgus";
import { homeTabHref } from "../../lib/homeTabs";
import { useEffectiveTenantId } from "../../lib/tenantContext";

const ACCENT = "#8B3DFF";
const MUTED = "text-sm text-muted-foreground";
/** Projects listed here; the rest are named as a count, so the tab never becomes a long scroll. */
const PROJECTS_SHOWN = 8;

/** One project's files: undefined while reading, else the files or why they could not be read. */
type FilesRead = { files: ProjectDocument[]; error: null } | { files: null; error: string };

/** "PDF", "DOCX"; "FILE" for a name with no extension. */
function fileKind(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toUpperCase() : "FILE";
}

export function FilesTab() {
  const businessId = useEffectiveTenantId();
  const { snap } = useAskArgusChats(businessId);
  const docs = useArgusDocumentsApi(businessId);
  const liveProjects = snap.state.projects.filter((p) => !p.archived_at);

  // Read files again only when the set of projects changes, not on every chat update.
  const projectSet = liveProjects.map((p) => `${p.id}:${p.name}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const shown = useMemo(() => liveProjects.slice(0, PROJECTS_SHOWN), [projectSet]);
  const moreProjects = Math.max(0, liveProjects.length - PROJECTS_SHOWN);

  const [reads, setReads] = useState<Record<string, FilesRead>>({});
  const [storage, setStorage] = useState<string | null>(null);

  useEffect(() => {
    if (!docs.ready || !snap.loaded) return;
    let live = true;
    setReads({});
    for (const project of shown) {
      docs.list(project.id).then(
        (body) => { if (live) setReads((r) => ({ ...r, [project.id]: { files: normalizeDocuments(body).documents, error: null } })); },
        (err) => { if (live) setReads((r) => ({ ...r, [project.id]: { files: null, error: apiErrorMessage(err) } })); },
      );
    }
    return () => { live = false; };
  }, [docs, snap.loaded, shown]);

  useEffect(() => {
    if (!docs.ready || !snap.loaded) return;
    let live = true;
    setStorage(null);
    docs.storage().then(
      (body) => { const u = usageOf(body); if (live) setStorage(u ? storageLine(u) : null); },
      (err) => { if (live) setStorage(apiErrorMessage(err)); },
    );
    return () => { live = false; };
  }, [docs, snap.loaded]);

  return (
    <div className="min-w-0 space-y-6" data-home-files>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-muted-foreground">Home · Files</div>
          <h2 className="mt-1 text-2xl font-semibold">Files for IDA and your team</h2>
          <p className={`mt-1 ${MUTED}`}>Files you give IDA in a project. One shared library for every manager comes next.</p>
        </div>
        <Link
          to={chatViewRoute("projects")}
          className="inline-flex shrink-0 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          style={{ backgroundColor: ACCENT }}
        >
          Add a file in a project
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="iadm-card" data-home-files-projects>
          <div className="iadm-card-body">
            <h3 className="text-lg font-semibold">Your project files</h3>
            {!snap.loaded ? (
              <p className={`mt-4 ${MUTED}`}>Loading projects…</p>
            ) : liveProjects.length === 0 ? (
              <p className={`mt-4 ${MUTED}`}>
                No projects yet. Make one in Ask IDA &gt; Projects and add your price list, brand guide or how you like things written.
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                {shown.map((p) => <ProjectFiles key={p.id} id={p.id} name={p.name} read={reads[p.id]} />)}
                {moreProjects > 0 && (
                  <p className={MUTED}>and {moreProjects} more {moreProjects === 1 ? "project" : "projects"} in Ask IDA</p>
                )}
              </div>
            )}
            {storage && <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">{storage}</p>}
          </div>
        </section>

        <div className="space-y-6">
          <section className="iadm-card">
            <div className="iadm-card-body">
              <h3 className="text-lg font-semibold">Documents IDA wrote</h3>
              <p className={`mt-2 ${MUTED}`}>Drafts, posts and plans IDA wrote for you live in Work &gt; Done.</p>
              <Link to={homeTabHref("work", { chip: "done" })} className="mt-3 inline-block text-sm font-medium hover:underline" style={{ color: ACCENT }} data-home-files-open-done>
                Open Done
              </Link>
            </div>
          </section>
          <section className="iadm-card">
            <div className="iadm-card-body">
              <h3 className="text-lg font-semibold">Which managers use each file</h3>
              <p className={`mt-2 ${MUTED}`}>
                Each file will say which managers use it once the shared library is built. Today every manager in a project's chats can read that project's files.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function ProjectFiles({ id, name, read }: { id: string; name: string; read: FilesRead | undefined }) {
  let body;
  if (!read) body = <p className={MUTED}>Loading files…</p>;
  else if (read.error !== null) body = <p className={MUTED}>{read.error}</p>;
  else if (read.files.length === 0) body = <p className={MUTED}>No files in this project yet.</p>;
  else {
    body = (
      <div className="space-y-2">
        {read.files.map((f) => (
          <div key={f.document_id} className="flex min-w-0 items-center gap-3 rounded-md border p-3" data-home-files-row>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-violet-50 text-xs font-semibold text-violet-700">{fileKind(f.filename)}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{f.filename}</div>
              <div className="text-xs text-muted-foreground">{documentLine(f)}</div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div data-home-files-project={id}>
      <h4 className="mb-2 text-sm font-medium">{name}</h4>
      {body}
    </div>
  );
}
