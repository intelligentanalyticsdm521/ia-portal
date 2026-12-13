// components/home/FilesTab.tsx - Home > Files (Home redesign, behind HOME_TEAM; the mockup Brandon approved 12 Dec 2026).
// Rewritten by Claude 12 Dec 2026, wired to the shared library 13 Dec 2026 (Brandon: only Claude writes IDA code).
//
// One library for IDA and the team (platform-api GET /businesses/:id/files): every file once, newest first, with the
// project it lives in, and which managers use it. Files given to a manager say who; a project file says it is not
// recorded (the API's own note explains why). The storage line, "Add a file in a project" and the Documents IDA wrote
// link (Work > Done) stay from the first build. A source that could not be read is said in plain words, never as 0.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useHomeFiles } from "../../hooks/useHomeWeek";
import { chatViewRoute } from "../../lib/agentNav";
import { fileDetail, fileKindBadge, fileManagers, fileTag, type LibraryFile } from "../../lib/homeWeek";
import { homeTabHref } from "../../lib/homeTabs";

const ACCENT = "#8B3DFF";
const MUTED = "text-sm text-muted-foreground";
/** Files on one page: both cards list the same page, so the tab never becomes a long scroll (Codex grade r2: pages, not
 *  a list that keeps growing). */
const FILES_PER_PAGE = 8;

export function FilesTab() {
  const { data, error } = useHomeFiles();
  const [page, setPage] = useState(0);
  const files = data?.files ?? [];
  const pages = Math.max(1, Math.ceil(files.length / FILES_PER_PAGE));
  // A new business (or a new read) starts on the first page.
  useEffect(() => { setPage(0); }, [data?.business_id]);
  const at = Math.min(page, pages - 1);
  const shown = files.slice(at * FILES_PER_PAGE, (at + 1) * FILES_PER_PAGE);
  // A file source (project files or manager files) unread: the total is only what was read (Codex grade r4).
  const filesPartial = !!data?.unread.some((u) => u.source === "project" || u.source === "agent");
  const range = `Files ${at * FILES_PER_PAGE + 1}-${at * FILES_PER_PAGE + shown.length} of ${files.length}${filesPartial ? " read" : ""}`;
  // One page control, under each card (Codex grade r3): either card moves both to the same page. aria-disabled, not
  // disabled, at the ends: a press that reaches the last page keeps focus on its button (click check 13 Dec).
  const pagesNav = () => (
    <nav className="flex items-center justify-between gap-3 pt-1" aria-label="File pages" data-home-files-pages>
      <button type="button" className="min-h-[40px] text-sm font-medium hover:underline aria-disabled:text-gray-400 aria-disabled:no-underline" style={{ color: at > 0 ? ACCENT : undefined }} aria-disabled={at === 0} onClick={() => { if (at > 0) setPage(at - 1); }}>
        Previous
      </button>
      <span className="text-xs text-muted-foreground">{range}</span>
      <button type="button" className="min-h-[40px] text-sm font-medium hover:underline aria-disabled:text-gray-400 aria-disabled:no-underline" style={{ color: at < pages - 1 ? ACCENT : undefined }} aria-disabled={at >= pages - 1} onClick={() => { if (at < pages - 1) setPage(at + 1); }}>
        Next
      </button>
    </nav>
  );
  const storage = data?.storage ?? null;

  return (
    <div className="min-w-0 space-y-6" data-home-files>
      {/* The page range is announced once, here, not by each card's control. */}
      <span className="sr-only" aria-live="polite" data-home-files-range>{pages > 1 ? range : ""}</span>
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
            {/* The heading counts the rows read, the same number the pages count (Codex grade r6: never two totals). */}
            <h3 className="text-lg font-semibold">Your files{data && files.length ? ` (${files.length}${filesPartial ? " read" : ""})` : ""}</h3>
            {error ? (
              <p className="mt-4 text-sm text-amber-800">{error}</p>
            ) : !data ? (
              <p className={`mt-4 ${MUTED}`}>Loading files…</p>
            ) : files.length === 0 ? (
              <p className={`mt-4 ${MUTED}`}>
                {filesPartial
                  ? "No files in what could be read."
                  : "No files yet. Add your price list, brand guide or how you like things written in Ask IDA > Projects."}
              </p>
            ) : (
              <div className="mt-4 space-y-2 [container-type:inline-size]" data-home-files-rows>
                {shown.map((f) => <FileRow key={f.id} f={f} />)}
                {pages > 1 && pagesNav()}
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
                <p className={`mt-2 ${MUTED}`}>{filesPartial ? "No files in what could be read." : "Each file will say which managers use it."}</p>
              ) : (
                <div className="mt-3 space-y-3 [container-type:inline-size]">
                  {shown.map((f) => {
                    const m = fileManagers(f);
                    return (
                      <div key={f.id} className="flex min-w-0 flex-col items-start gap-1 [@container(min-width:320px)]:flex-row [@container(min-width:320px)]:justify-between [@container(min-width:320px)]:gap-3" data-home-files-used={f.id}>
                        <div className="w-full min-w-0 [@container(min-width:320px)]:w-auto [@container(min-width:320px)]:flex-1">
                          <div className="break-words text-sm font-medium">{f.name}</div>
                          <div className="break-words text-xs text-muted-foreground">{m.names}</div>
                        </div>
                        {m.count && <span className="shrink-0 whitespace-nowrap rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">{m.count}</span>}
                      </div>
                    );
                  })}
                  {pages > 1 && pagesNav()}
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
    // One row (tile, name and details, tag) when the list is wide enough, else one column (tile, then name and details,
    // then tag): Brandon's rule, by the list's own width (container query), never a half-wrapped row. The whole name and
    // the whole tag always show (click check + Codex grade r1, r2, 13 Dec).
    <div className="flex min-w-0 flex-col items-start gap-2 rounded-md border p-3 [@container(min-width:420px)]:flex-row [@container(min-width:420px)]:gap-3" data-home-files-row>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-violet-50 text-[10px] font-semibold text-violet-700">{fileKindBadge(f.kind)}</div>
      <div className="w-full min-w-0 [@container(min-width:420px)]:w-auto [@container(min-width:420px)]:flex-1">
        <div className="break-words text-sm font-medium">{f.name}</div>
        {detail && <div className="text-xs text-muted-foreground">{detail}</div>}
      </div>
      <span className="max-w-full break-words rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 [@container(min-width:420px)]:max-w-[40%]">{fileTag(f)}</span>
    </div>
  );
}
