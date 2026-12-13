// components/home/FilesTab.tsx - Home > Files (Home redesign, behind HOME_TEAM; the mockup Brandon approved 12 Dec 2026).
// Rewritten by Claude 12 Dec 2026, wired to the shared library 13 Dec 2026 (Brandon: only Claude writes IDA code).
//
// One library for IDA and the team (platform-api GET /businesses/:id/files): every file once, newest first, with the
// project it lives in, and which managers use it. Files given to a manager say who; a project file says it is not
// recorded (the API's own note explains why). The storage line, "Add a file in a project" and the Documents IDA wrote
// link (Work > Done) stay from the first build. A source that could not be read is said in plain words, never as 0.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useHomeFiles } from "../../hooks/useHomeWeek";
import { chatViewRoute } from "../../lib/agentNav";
import { fileDetail, fileKindBadge, fileManagers, fileTag, type LibraryFile } from "../../lib/homeWeek";
import { homeTabHref } from "../../lib/homeTabs";

const ACCENT = "#8B3DFF";
const MUTED = "text-sm text-muted-foreground";
/** Files listed at first, and how many more each Show more adds: the tab never becomes a long scroll at once. */
const FILES_SHOWN = 8;

export function FilesTab() {
  const { data, error } = useHomeFiles();
  const [limit, setLimit] = useState(FILES_SHOWN);
  const files = data?.files ?? [];
  const shown = files.slice(0, limit);
  const unreadFiles = (data?.unread.length ?? 0) > 0;
  const hidden = files.length - shown.length;
  const storage = data?.storage ?? null;

  return (
    <div className="min-w-0 space-y-6" data-home-files>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-muted-foreground">Home · Files</div>
          <h2 className="mt-1 text-2xl font-semibold">Files for IDA and the team</h2>
          <p className={`mt-1 ${MUTED}`}>Give IDA a file once. See which managers can use it.</p>
        </div>
        <Link
          to={chatViewRoute("projects")}
          className="inline-flex shrink-0 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          style={{ backgroundColor: ACCENT }}
        >
          Add a file in a project
        </Link>
      </div>

      {data?.unread.map((u) => (
        <p key={u.source} className="rounded px-3 py-1.5 text-sm text-amber-800 ring-1 ring-amber-200" role="status">{u.words}</p>
      ))}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="iadm-card min-w-0" data-home-files-library>
          <div className="iadm-card-body">
            <h3 className="text-lg font-semibold">Your files{data?.counts.total != null ? ` (${data.counts.total})` : ""}</h3>
            {error ? (
              <p className="mt-4 text-sm text-amber-800">{error}</p>
            ) : !data ? (
              <p className={`mt-4 ${MUTED}`}>Loading files…</p>
            ) : files.length === 0 ? (
              <p className={`mt-4 ${MUTED}`}>
                {unreadFiles
                  ? "No files in what could be read."
                  : "No files yet. Add your price list, brand guide or how you like things written in Ask IDA > Projects."}
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {shown.map((f) => <FileRow key={f.id} f={f} />)}
                {hidden > 0 && (
                  <button type="button" className="min-h-[40px] text-sm font-medium hover:underline" style={{ color: ACCENT }} onClick={() => setLimit((n) => n + FILES_SHOWN)} data-home-files-more>
                    Show more ({hidden} left)
                  </button>
                )}
              </div>
            )}
            {storage && (
              <p className={`mt-4 border-t pt-3 text-xs ${storage.state === "ok" ? "text-muted-foreground" : "text-amber-800"}`} data-home-files-storage>
                {storage.warning || `${storage.used_words} of ${storage.limit_words} used (${storage.percent}%).`}
              </p>
            )}
          </div>
        </section>

        <div className="min-w-0 space-y-6">
          <section className="iadm-card" data-home-files-managers>
            <div className="iadm-card-body">
              <h3 className="text-lg font-semibold">Managers using each file</h3>
              {!data ? (
                <p className={`mt-2 ${MUTED}`}>{error ? "Could not be read." : "Loading…"}</p>
              ) : files.length === 0 ? (
                <p className={`mt-2 ${MUTED}`}>{unreadFiles ? "No files in what could be read." : "Each file will say which managers use it."}</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {shown.map((f) => {
                    const m = fileManagers(f);
                    return (
                      <div key={f.id} className="flex min-w-0 items-start justify-between gap-3" data-home-files-used={f.id}>
                        <div className="min-w-0">
                          <div className="break-words text-sm font-medium">{f.name}</div>
                          <div className="text-xs text-muted-foreground">{m.names}</div>
                        </div>
                        {m.count && <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">{m.count}</span>}
                      </div>
                    );
                  })}
                  {data.used_by_note && <p className="border-t pt-3 text-xs text-muted-foreground">{data.used_by_note}</p>}
                </div>
              )}
            </div>
          </section>
          <section className="iadm-card">
            <div className="iadm-card-body">
              <h3 className="text-lg font-semibold">Documents IDA wrote</h3>
              <p className={`mt-2 ${MUTED}`}>Drafts, posts and plans IDA wrote for you live in Work &gt; Done.</p>
              <Link to={homeTabHref("work", { chip: "done" })} className="mt-3 inline-block text-sm font-medium hover:underline" style={{ color: ACCENT }} data-home-files-open-done>
                Open Done
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function FileRow({ f }: { f: LibraryFile }) {
  const detail = fileDetail(f);
  return (
    // One row (tile, name and details, tag) when it fits; the tag wraps under when it does not. The whole name and the
    // whole tag always show (click check + Codex grade r1, 13 Dec).
    <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1 rounded-md border p-3" data-home-files-row>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-violet-50 text-[10px] font-semibold text-violet-700">{fileKindBadge(f.kind)}</div>
      <div className="min-w-[9rem] flex-1 basis-0">
        <div className="break-words text-sm font-medium">{f.name}</div>
        {detail && <div className="text-xs text-muted-foreground">{detail}</div>}
      </div>
      <span className="max-w-full break-words rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">{fileTag(f)}</span>
    </div>
  );
}
