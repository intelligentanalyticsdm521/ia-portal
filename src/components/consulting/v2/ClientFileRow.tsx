// ClientFileRow - one file sent to the client (approved client mockup, 17 Nov
// 2026; scope C6 and C7): its title, where it belongs, the date it was sent,
// its state pill with the date, Download (or Open for a link), the approval
// panel while it is waiting on them, who asked for changes with their note, and
// History (N). Files and the Project page's Files tab both use it, from ONE data
// source (GET /consulting-deliverables, C6.17).
import { useState } from "react";
import { ChevronDown, ChevronRight, Download, ExternalLink } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { FILE_STATE_WORDS, fileApproveLabel, type FileState } from "../../../lib/consultingClient";
import { ClientApproval } from "./ClientApproval";

export interface ClientFileHistory { at: string; kind: string; label: string; note?: string | null }

export interface ClientFile {
  deliverable_id: string;
  title: string;
  file_name?: string | null;
  download_path?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  milestone_id?: string | null;
  milestone_name?: string | null;
  service_request_id?: string | null;
  request_title?: string | null;
  status: string;
  state: FileState;
  state_at?: string | null;
  sent_at?: string | null;
  approved_at?: string | null;
  revision_note?: string | null;
  revision_requested_at?: string | null;
  history: ClientFileHistory[];
  /** From the project read, when the row is shown on a Project page. */
  kind?: string | null;
  description?: string | null;
  external_link?: string | null;
  payment_step?: boolean;
  payment_cents?: number | null;
}

const PILL: Record<FileState, string> = {
  waiting: "bg-amber-100 text-amber-800",
  changes: "bg-rose-100 text-rose-800",
  approved: "bg-emerald-100 text-emerald-800",
  sent: "bg-slate-100 text-slate-700",
};

export function fileDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

export function ClientFileRow({ file, onChanged }: { file: ClientFile; onChanged: () => void }) {
  const { download } = useOliverApi();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const where = [file.project_name, file.milestone_name || (file.request_title ? `${file.request_title} (request)` : null)].filter(Boolean).join(" · ");
  const stateDate = file.state === "approved" || file.state === "changes" ? fileDate(file.state_at) : "";
  const lastChange = [...file.history].reverse().find((h) => h.kind === "changes");
  const lastApproval = [...file.history].reverse().find((h) => h.kind === "approved" || h.kind === "signed_off");

  async function get() {
    if (!file.download_path) return;
    setBusy(true); setErr(null);
    try { await download(file.download_path, file.file_name || file.title || "document"); }
    catch (e) { setErr(`Couldn't download ${file.title}: ${apiErrorMessage(e)}`); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3" data-tour="consulting-file-row" data-parity="C3.20 C3.21 C3.23 C6.5 C6.6 C6.7 C6.8 C6.9 C6.10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {file.kind && <div className="text-[10px] font-bold uppercase text-slate-500">{file.kind}</div>}
          <b className="break-words text-sm text-slate-900">📄 {file.title}</b>
          <div className="text-[11px] text-slate-500">{[where, file.sent_at ? `Sent ${fileDate(file.sent_at)}` : ""].filter(Boolean).join(" · ")}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${PILL[file.state] || PILL.sent}`} data-parity="C7.1 C7.2 C7.12">
            {FILE_STATE_WORDS[file.state] || "Sent"}{stateDate ? ` ${stateDate}` : ""}
          </span>
          {file.download_path ? (
            <button type="button" onClick={get} disabled={busy}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <Download className="h-3.5 w-3.5" /> {busy ? "Downloading…" : "Download"}
            </button>
          ) : file.external_link ? (
            <a href={file.external_link} target="_blank" rel="noreferrer" data-parity="C3.22"
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Open <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>
      </div>
      {file.description && <p className="whitespace-pre-wrap text-xs text-slate-600">{file.description}</p>}

      {file.state === "waiting" && (
        <div data-parity="C3.24 C3.25 C3.26 C6.11">
          <ClientApproval
            target={{ kind: "file", id: file.deliverable_id, title: file.title, requestId: file.service_request_id, paymentStep: !!file.payment_step, paymentCents: file.payment_cents }}
            approveLabel={fileApproveLabel({ onRequest: !!file.service_request_id, paymentStep: !!file.payment_step, paymentCents: file.payment_cents })}
            onDone={onChanged}
          />
        </div>
      )}
      {file.state === "changes" && (
        <div className="rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900" data-parity="C7.13">
          {(lastChange?.label || "Changes requested").replace(/^Changes requested by /, "Requested by ")}
          {fileDate(lastChange?.at || file.revision_requested_at) ? ` · ${fileDate(lastChange?.at || file.revision_requested_at)}` : ""}
          {(lastChange?.note || file.revision_note) ? ` · "${lastChange?.note || file.revision_note}"` : ""}
        </div>
      )}
      {file.state === "approved" && lastApproval && (
        <div className="text-[11px] text-emerald-700" data-parity="C7.11">{lastApproval.label} · {fileDate(lastApproval.at)}</div>
      )}

      {file.status === "pending" && <div className="text-[11px] text-slate-500" data-parity="C7.14">Not yet sent for review.</div>}

      {file.history.length > 0 && (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-parity="C6.12"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900">
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />} History ({file.history.length})
        </button>
      )}
      {open && (
        <ol className="space-y-1 border-l border-slate-200 pl-3" data-parity="C6.13">
          {file.history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="text-[11px] text-slate-600">
              <span className="font-medium text-slate-800">{h.label}</span> · {fileDate(h.at)}
              {h.note && <div className="mt-0.5 whitespace-pre-wrap rounded bg-amber-50 px-2 py-1 text-amber-900">{h.note}</div>}
            </li>
          ))}
        </ol>
      )}
      {err && <div className="text-[11px] text-rose-700" data-parity="C6.4">{err}</div>}
    </div>
  );
}

export default ClientFileRow;
