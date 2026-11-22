// ClientRequestPanel - one request, opened in a panel ABOVE the board or list
// (approved client mockup, 17 Nov 2026), never a pop-up stacked on a pop-up
// (C3.27). Everything the old request pop-up had is kept (scope C4, 24 rows):
// the stage pill, the description, the files with the "your markup" tag and
// Download, Approve / Request changes with the required note and the optional
// markup upload, "No action needed from you right now", and the Messages thread
// with Reply and Send message.
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { useAgencyName, agencyOrNeutral } from "../../../lib/agencyName";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { isClientTurn } from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { ClientApproval } from "./ClientApproval";
import { StagePill } from "./ClientBits";

export interface ClientRequestDoc {
  deliverable_id: string;
  title?: string | null;
  file_name?: string | null;
  file_url?: string | null;
  status: string;
  is_client_supplied?: boolean | number | null;
}

export interface ClientRequest {
  id: string;
  title: string;
  description?: string | null;
  stage: string;
  status?: string;
  origin?: string;
  project_id?: string | null;
  project_name?: string | null;
  milestone_name?: string | null;
  created_at?: string;
  updated_at?: string;
  deliverables?: ClientRequestDoc[];
}

interface ClientMessage {
  comment_id: number;
  body: string;
  created_at: string;
  author_name?: string | null;
  author_kind?: string | null;
}

export function ClientRequestPanel({ request, onClose, onChanged }: {
  request: ClientRequest;
  onClose: () => void;
  onChanged: () => void;
}) {
  const agencyName = agencyOrNeutral(useAgencyName());
  const { get, post, download } = useOliverApi();
  const [msgs, setMsgs] = useState<ClientMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadMsgs = useCallback(async () => {
    try {
      const d = await get<ClientMessage[]>(`/consulting/requests/${request.id}/comments`);
      setMsgs(Array.isArray(d) ? [...d].reverse() : []); // the API is newest first; read oldest first
    } catch { /* an empty thread never breaks the panel */ }
  }, [get, request.id]);
  useEffect(() => { void loadMsgs(); }, [loadMsgs]);

  async function send() {
    const b = draft.trim();
    if (!b || sending) return;
    setSending(true); setErr(null);
    try {
      await post(`/consulting/requests/${request.id}/comments`, { body: b });
      setDraft("");
      await loadMsgs();
    } catch (e) {
      setErr(apiErrorMessage(e));
    } finally { setSending(false); }
  }

  const turn = isClientTurn(request.stage);
  const where = [request.project_name, request.milestone_name].filter(Boolean).join(" · ") || "Your request";
  const docs = request.deliverables || [];

  const messages = (
    <div className="rounded-lg border border-slate-200 bg-white p-3" data-tour="consulting-request-messages" data-parity="C4.19 C4.20 C4.21 C4.22 C4.23 C4.24">
      <h4 className="mb-2 text-sm font-semibold text-slate-900">Messages</h4>
      {msgs.length === 0 ? (
        <p className="text-[11px] text-slate-400">No messages yet.</p>
      ) : (
        <ul className="mb-2 max-h-56 space-y-1.5 overflow-y-auto">
          {msgs.map((m) => {
            const mine = m.author_kind === "client";
            return (
              <li key={m.comment_id} className={`rounded-md px-2.5 py-1.5 text-xs ${mine ? "border border-slate-200 bg-white" : "bg-sky-50"}`}>
                <div className="text-[10px] text-slate-500">
                  {mine ? "You" : `${m.author_name || agencyName}${m.author_name && !m.author_name.includes(agencyName) ? ` · ${agencyName}` : ""}`} · {new Date(m.created_at).toLocaleString("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </div>
                <div className="whitespace-pre-wrap text-slate-800">{m.body}</div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2}
          placeholder="Reply to us: tell us if this still isn't resolved."
          className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="button" disabled={!draft.trim() || sending} onClick={send}
          className="self-start rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" style={{ background: PLATFORM_ACCENT }}>
          {sending ? "Sending…" : "Send message"}
        </button>
      </div>
      {err && <div className="mt-1 text-[11px] text-rose-700">{err}</div>}
    </div>
  );

  return (
    <section className="space-y-3 rounded-xl border-2 bg-white p-4" style={{ borderColor: PLATFORM_ACCENT }} data-tour="consulting-request-panel" data-parity="C3.27 C4.1 C5.8 C5.18">
      <div className="flex items-center justify-between gap-2">
        <StagePill stage={request.stage} />
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100">
          <X className="h-3.5 w-3.5" /> Close
        </button>
      </div>
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500" data-parity="C3.28 C4.1">Request · {where}</div>
        <h3 className="text-base font-bold text-slate-900">{request.title}</h3>
      </div>
      {request.description?.trim()
        ? <p className="whitespace-pre-wrap text-sm text-slate-700" data-parity="C4.5">{request.description}</p>
        : <p className="text-xs italic text-slate-400">No description provided.</p>}

      <div className="rounded-lg border border-slate-200 bg-white p-3" data-parity="C3.29 C4.6 C4.7 C4.8 C4.9">
        <h4 className="mb-1.5 text-sm font-semibold text-slate-900">Files</h4>
        {docs.length === 0 ? (
          <div className="text-xs italic text-slate-400">No documents attached.</div>
        ) : (
          <ul className="space-y-1">
            {docs.map((d) => (
              <li key={d.deliverable_id} className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 flex-1 truncate text-slate-700">
                  📄 {d.title || d.file_name}
                  {d.is_client_supplied ? <span className="ml-1 rounded bg-violet-100 px-1 py-0.5 text-[9px] font-bold uppercase text-violet-700">your markup</span> : null}
                </span>
                {d.file_url && (
                  <button type="button" onClick={() => download(`/consulting/deliverables/${d.deliverable_id}/download`, d.file_name || d.title || "document").catch((e) => setErr(apiErrorMessage(e)))}
                    className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                    Download
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {!turn && messages}

      {turn ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50/40 p-3" data-tour="consulting-your-turn">
          <b className="mb-2 block text-sm text-slate-900">It&apos;s your turn</b>
          <ClientApproval target={{ kind: "request", id: request.id, title: request.title }} allowMarkup onDone={onChanged} />
        </div>
      ) : (
        <div className="rounded-md bg-sky-50 px-3 py-2 text-xs text-sky-800" data-parity="C4.18">
          No action needed from you right now: we&apos;ll let you know when something is ready for review.
        </div>
      )}

      {turn && messages}
    </section>
  );
}

export default ClientRequestPanel;
