// components/home/FilesTab.tsx - Home > Files (build step 4 of the approved Home redesign, behind HOME_TEAM). Lists the
// files the owner added to their Ask IDA projects (GET .../projects/:id/documents via useArgusDocumentsApi) with the
// storage line, by project. The one shared library every manager uses (each file saying which managers use it) waits
// on a backend endpoint that does not exist yet (GET /businesses/:id/files); its card says so plainly, never sample rows.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { chatViewRoute } from "../../lib/agentNav";
import { homeTabHref } from "../../lib/homeTabs";
import {
  documentLine,
  normalizeDocuments,
  storageLine,
  usageOf,
  type ProjectDocument,
  type StorageUsage,
} from "../../lib/askArgus";
import { useArgusDocumentsApi } from "../../hooks/useTeam";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useEffectiveTenantId } from "../../lib/tenantContext";

type ProjectFiles = {
  documents: ProjectDocument[];
  error: string | null;
  loading: boolean;
};

function extensionLabel(filename: string): string {
  const extension = filename.split(".").pop()?.trim();
  return extension && extension !== filename ? extension.toUpperCase() : "FILE";
}

export function FilesTab() {
  const businessId = useEffectiveTenantId();
  const { snap } = useAskArgusChats(businessId);
  const docsApi = useArgusDocumentsApi(businessId);
  const live = snap.state.projects.filter((project) => !project.archived_at);
  // Refetch only when the set of projects changes, not on every chat update.
  const projectKey = live.map((project) => `${project.id}:${project.name}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const projects = useMemo(() => live.slice(0, 8), [projectKey]);
  const [projectFiles, setProjectFiles] = useState<Record<string, ProjectFiles>>({});
  const [storage, setStorage] = useState<StorageUsage | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    if (!docsApi.ready || !snap.loaded) return;

    let cancelled = false;
    setProjectFiles(
      Object.fromEntries(projects.map((project) => [project.id, { documents: [], error: null, loading: true }])),
    );

    void Promise.all(
      projects.map(async (project) => {
        try {
          const body = await docsApi.list(project.id);
          if (cancelled) return;
          const result = normalizeDocuments(body);
          setProjectFiles((current) => ({
            ...current,
            [project.id]: { documents: result.documents, error: null, loading: false },
          }));
        } catch (error) {
          if (cancelled) return;
          setProjectFiles((current) => ({
            ...current,
            [project.id]: { documents: [], error: apiErrorMessage(error), loading: false },
          }));
        }
      }),
    );

    return () => {
      cancelled = true;
    };
  }, [docsApi, snap.loaded, projects]);

  useEffect(() => {
    if (!docsApi.ready || !snap.loaded) return;

    let cancelled = false;
    setStorageError(null);
    void docsApi
      .storage()
      .then((body) => {
        if (cancelled) return;
        setStorage(usageOf(body));
      })
      .catch((error) => {
        if (cancelled) return;
        setStorageError(apiErrorMessage(error));
      });

    return () => {
      cancelled = true;
    };
  }, [docsApi, snap.loaded]);

  const hiddenProjectCount = Math.max(0, live.length - 8);

  return (
    <div className="min-w-0 space-y-6" data-home-files>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-muted-foreground">Home · Files</div>
          <h2 className="mt-1 text-2xl font-semibold">Files for IDA and your team</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Files you give IDA in a project. One shared library for every manager comes next.
          </p>
        </div>
        <Link
          to={chatViewRoute("projects")}
          className="inline-flex shrink-0 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          style={{ backgroundColor: "#8B3DFF" }}
        >
          Add a file in a project
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="iadm-card" data-home-files-projects>
          <div className="iadm-card-body">
            <h3 className="text-lg font-semibold">Your project files</h3>
            {!snap.loaded ? (
              <p className="mt-4 text-sm text-muted-foreground">Loading projects…</p>
            ) : live.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No projects yet. Make one in Ask IDA &gt; Projects and add your price list, brand guide or how you like
                things written.
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                {projects.map((project) => {
                  const files = projectFiles[project.id];
                  return (
                    <div key={project.id} data-home-files-project={project.id}>
                      <h4 className="mb-2 text-sm font-medium">{project.name}</h4>
                      {!files || files.loading ? (
                        <p className="text-sm text-muted-foreground">Loading files…</p>
                      ) : files.error ? (
                        <p className="text-sm text-muted-foreground">{files.error}</p>
                      ) : !files.documents.length ? (
                        <p className="text-sm text-muted-foreground">No files in this project yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {files.documents.map((file) => (
                            <div
                              key={file.document_id}
                              className="flex min-w-0 items-center gap-3 rounded-md border p-3"
                              data-home-files-row
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-violet-50 text-xs font-semibold text-violet-700">
                                {extensionLabel(file.filename)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-medium">{file.filename}</div>
                                <div className="text-xs text-muted-foreground">{documentLine(file)}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {hiddenProjectCount > 0 && (
                  <p className="text-sm text-muted-foreground">and {hiddenProjectCount} more {hiddenProjectCount === 1 ? "project" : "projects"} in Ask IDA</p>
                )}
              </div>
            )}
            {storage && <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">{storageLine(storage)}</p>}
            {storageError && <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">{storageError}</p>}
          </div>
        </section>

        <div className="space-y-6">
          <section className="iadm-card">
            <div className="iadm-card-body">
              <h3 className="text-lg font-semibold">Documents IDA wrote</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Drafts, posts and plans IDA wrote for you live in Work &gt; Done.
              </p>
              <Link
                to={homeTabHref("work", { chip: "done" })}
                data-home-files-open-done
                className="mt-3 inline-block text-sm font-medium hover:underline"
                style={{ color: "#8B3DFF" }}
              >
                Open Done
              </Link>
            </div>
          </section>

          <section className="iadm-card">
            <div className="iadm-card-body">
              <h3 className="text-lg font-semibold">Which managers use each file</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Each file will say which managers use it once the shared library is built. Today every manager in a
                project's chats can read that project's files.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
