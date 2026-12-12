// ClientRequestsBoard - the client's requests as a board in their own stage
// names (C2: Submitted, In progress, Your review, In revision, Approved, Done)
// or as the List (the old list's rows, scope C5). Requests > Board / List and
// the Project page's Requests tab both use it.
import { CLIENT_BOARD_COLUMNS, WAITING_BADGE_WORDS, boardColumnOf, isClientTurn, updatedWords, waitingOn } from "../../../lib/consultingClient";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { ClientApproval } from "./ClientApproval";
import { StagePill, STAGE_TINT } from "./ClientBits";
import type { ClientRequest } from "./ClientRequestPanel";

function datesLine(r: ClientRequest): string {
  const c = r.created_at ? `Created ${updatedWords(r.created_at)}` : "";
  const u = r.updated_at && r.updated_at !== r.created_at ? `Updated ${updatedWords(r.updated_at)}` : "";
  return [c, u].filter(Boolean).join(" · ");
}

/** "Waiting on you" (amber) or "Waiting on us" (quiet) on every request that is not finished. */
export function WaitingBadge({ stage }: { stage: string }) {
  const who = waitingOn(stage);
  if (!who) return null;
  return (
    <span data-waiting-on={who} className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold ${who === "you" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
      {WAITING_BADGE_WORDS[who]}
    </span>
  );
}

function whereLine(r: ClientRequest): string {
  return [r.project_name, r.milestone_name].filter(Boolean).join(" · ") || "Your request";
}

export function ClientRequestsBoard({ requests, view, selectedId, onOpen, onChanged }: {
  requests: ClientRequest[];
  view: "board" | "list";
  selectedId?: string | null;
  onOpen: (r: ClientRequest) => void;
  onChanged: () => void;
}) {
  const { download } = useOliverApi();

  if (view === "list") {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white" data-tour="consulting-requests-list" data-parity="C5.8 C5.9 C5.10 C5.11 C5.12 C5.13 C5.14 C5.26">
        <table className="w-full text-sm">
          <thead className="hidden bg-slate-50 text-left text-[10px] uppercase tracking-wider text-slate-500 md:table-header-group">
            <tr><th className="px-3 py-2">Request</th><th className="px-3 py-2">Stage</th><th className="px-3 py-2">Project · step</th><th className="px-3 py-2">Dates</th><th className="px-3 py-2">Files</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map((r) => (
              <tr key={r.id} className={`block cursor-pointer hover:bg-slate-50 md:table-row ${selectedId === r.id ? "bg-slate-50" : ""}`} onClick={() => onOpen(r)}>
                <td className="block px-3 pt-2 md:table-cell md:py-2">
                  <b className="text-slate-900">{r.title}</b> <WaitingBadge stage={r.stage} />
                  {r.description && <div className="line-clamp-2 whitespace-pre-wrap text-xs text-slate-500">{r.description}</div>}
                  {isClientTurn(r.stage) && (
                    <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                      <ClientApproval size="sm" target={{ kind: "request", id: r.id, title: r.title }} onDone={onChanged} />
                    </div>
                  )}
                </td>
                <td className="block px-3 md:table-cell md:py-2"><StagePill stage={r.stage} /></td>
                <td className="block px-3 text-xs text-slate-600 md:table-cell md:py-2">{whereLine(r)}</td>
                <td className="block px-3 text-xs text-slate-500 md:table-cell md:py-2">{datesLine(r)}</td>
                <td className="block px-3 pb-2 md:table-cell md:py-2">
                  {(r.deliverables || []).filter((d) => d.file_url).map((d) => (
                    <button key={d.deliverable_id} type="button"
                      onClick={(e) => { e.stopPropagation(); void download(`/consulting/deliverables/${d.deliverable_id}/download`, d.file_name || d.title || "document"); }}
                      className="mb-1 mr-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50" title={d.title || d.file_name || ""}>
                      Download
                    </button>
                  ))}
                  {!(r.deliverables || []).some((d) => d.file_url) && <span className="text-xs text-slate-400">None</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-1" data-tour="consulting-requests-board" data-parity="C5.28">
      <div className="grid min-w-0 grid-cols-1 gap-2.5 md:min-w-[960px] md:grid-cols-6">
        {CLIENT_BOARD_COLUMNS.map((col) => {
          const cards = requests.filter((r) => boardColumnOf(r.stage) === col.key);
          return (
            <div key={col.key} className="flex min-w-0 flex-col gap-2 rounded-lg bg-slate-100 p-2" style={{ borderTop: `3px solid ${STAGE_TINT[col.key]}` }}>
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                {col.label}<span className="font-semibold text-slate-500">{cards.length}</span>
              </div>
              {cards.length === 0 && <span className="text-center text-xs text-slate-400">None yet</span>}
              {cards.map((r) => {
                const turn = isClientTurn(r.stage);
                const files = (r.deliverables || []).length;
                return (
                  <div key={r.id} role="button" tabIndex={0} onClick={() => onOpen(r)} onKeyDown={(e) => { if (e.key === "Enter") onOpen(r); }}
                    className={`flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border bg-white p-2 hover:border-slate-400 ${turn ? "border-amber-400 ring-2 ring-amber-100" : "border-slate-200"} ${selectedId === r.id ? "ring-2 ring-slate-300" : ""}`}>
                    <span className="self-end"><WaitingBadge stage={r.stage} /></span>
                    <div className="text-sm font-semibold leading-snug text-slate-900">{r.title}</div>
                    <div className="truncate text-[11px] text-slate-500">{whereLine(r)}</div>
                    {r.description && <div className="truncate text-[11px] text-slate-500">{r.description}</div>}
                    <div className="text-[11px] text-slate-400">{datesLine(r)}{files ? ` · 📄${files}` : ""}</div>
                    {turn && (
                      <div onClick={(e) => e.stopPropagation()}>
                        <ClientApproval size="sm" target={{ kind: "request", id: r.id, title: r.title }} onDone={onChanged} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ClientRequestsBoard;
