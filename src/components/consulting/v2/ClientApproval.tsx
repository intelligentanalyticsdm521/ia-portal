// ClientApproval - the client's ONE way to approve or ask for changes (approved
// client mockup, 17 Nov 2026, question C4: "Approve asks 'Approve this? Yes /
// Not yet' in place. Request changes always needs a note, with the optional
// markup upload."). Home's Needs you, a Your review card, the request panel and
// a waiting file all use it, so the four places can never disagree again (X17).
//
// Endpoints (the same ones the old screens call):
//   a request, or a file that belongs to one:  PATCH /consulting/requests/:id { action: "approve" | "request_revision", note }
//   a step or standalone file:                 PATCH /consulting/deliverables/:id/approve
//                                              PATCH /consulting/deliverables/:id/request-revisions { note }
//   markup on a request:                       POST  /consulting/requests/:id/client-deliverables (file)
// "Pay now" is not offered (C8): the pay route is not live. After approving a
// payment step the client is told the invoice went to their email.
import { useRef, useState } from "react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { INVOICE_SENT_WORDS } from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";

export type ApprovalTarget =
  | { kind: "request"; id: string; title: string }
  | { kind: "file"; id: string; title: string; requestId?: string | null; paymentStep?: boolean; paymentCents?: number | null };

export function ClientApproval({
  target,
  approveLabel = "Approve",
  size = "md",
  allowMarkup = false,
  onDone,
}: {
  target: ApprovalTarget;
  approveLabel?: string;
  size?: "sm" | "md";
  /** Show the optional "marked up the file yourself?" upload (requests). */
  allowMarkup?: boolean;
  onDone?: (what: "approved" | "changes") => void;
}) {
  const { patch, uploadClient } = useOliverApi();
  const [mode, setMode] = useState<"idle" | "confirm" | "changes">("idle");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [attached, setAttached] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const requestId = target.kind === "request" ? target.id : target.requestId || null;
  const btn = size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs";

  async function approve() {
    setBusy(true); setError(null);
    try {
      if (requestId) await patch(`/consulting/requests/${requestId}`, { action: "approve" });
      else await patch(`/consulting/deliverables/${target.id}/approve`, {});
      if (target.kind === "file" && target.paymentStep && (target.paymentCents || 0) > 0) setInfo(INVOICE_SENT_WORDS);
      setMode("idle");
      onDone?.("approved");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally { setBusy(false); }
  }

  async function sendChanges() {
    const n = note.trim();
    if (!n) { setError("Please tell us what to change."); return; }
    setBusy(true); setError(null);
    try {
      if (requestId) await patch(`/consulting/requests/${requestId}`, { action: "request_revision", note: n });
      else await patch(`/consulting/deliverables/${target.id}/request-revisions`, { note: n });
      setMode("idle"); setNote("");
      onDone?.("changes");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally { setBusy(false); }
  }

  async function attach() {
    if (!file || !requestId) return;
    setBusy(true); setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", file.name);
      await uploadClient(`/consulting/requests/${requestId}/client-deliverables`, form);
      setAttached(file.name);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally { setBusy(false); }
  }

  const confirmWords = target.kind === "request"
    ? <><b>Approve &ldquo;{target.title}&rdquo;?</b> We start the next step when you approve.</>
    : requestId
      ? <><b>Approve?</b> This approves the whole request it belongs to.</>
      : <><b>Approve?</b> We move on when you approve.</>;

  return (
    <div className="space-y-2" data-parity="C4.10 C4.11 C5.15 C5.16 C7.3 C7.9 C7.10">
      {mode === "idle" && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-tour="consulting-approve"
            disabled={busy}
            onClick={() => { setMode("confirm"); setError(null); }}
            className={`rounded-md font-semibold text-white disabled:opacity-50 ${btn}`}
            style={{ background: PLATFORM_ACCENT }}
            data-parity="C7.4"
          >
            {approveLabel}
          </button>
          <button
            type="button"
            data-tour="consulting-request-changes"
            disabled={busy}
            onClick={() => { setMode("changes"); setError(null); }}
            className={`rounded-md border border-slate-300 bg-white font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 ${btn}`}
          >
            Request changes
          </button>
        </div>
      )}

      {mode === "confirm" && (
        <div className="space-y-2" data-tour="consulting-approve-confirm">
          <div className="text-xs text-slate-700">{confirmWords}</div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={busy} onClick={approve}
              className={`rounded-md font-semibold text-white disabled:opacity-50 ${btn}`} style={{ background: PLATFORM_ACCENT }}>
              {busy ? "Saving…" : "Yes, approve"}
            </button>
            <button type="button" disabled={busy} onClick={() => setMode("idle")}
              className={`rounded-md border border-slate-300 bg-white font-semibold text-slate-700 ${btn}`}>
              Not yet
            </button>
          </div>
        </div>
      )}

      {mode === "changes" && (
        <div className="space-y-2" data-parity="C4.12 C4.13 C4.16 C4.17 C5.17 C7.7 C7.8">
          <label className="block text-[11px] font-semibold text-slate-600">
            What needs to change? (required)
            <textarea
              data-tour="consulting-changes-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              autoFocus
              placeholder="Tell us exactly what to revise…"
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm font-normal text-slate-800"
            />
          </label>
          {allowMarkup && requestId && (
            <div className="space-y-1.5" data-parity="C3.30 C4.14 C4.15 C5.25">
              <div className="text-[11px] text-slate-500">
                Marked up the document yourself? (optional) Attach your version and we&apos;ll work from it; your original copy is never replaced.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input ref={fileRef} type="file" onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="min-w-0 flex-1 text-[11px] text-slate-600" />
                <button type="button" onClick={attach} disabled={!file || busy}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-40">
                  Attach
                </button>
              </div>
              {attached && <div className="text-[11px] text-emerald-700">Attached {attached}.</div>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={busy || !note.trim()} onClick={sendChanges}
              className={`rounded-md font-semibold text-white disabled:opacity-40 ${btn}`} style={{ background: PLATFORM_ACCENT }}>
              {busy ? "Sending…" : "Send change request"}
            </button>
            <button type="button" disabled={busy} onClick={() => { setMode("idle"); setNote(""); }}
              className={`rounded-md border border-slate-300 bg-white font-semibold text-slate-700 ${btn}`}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && <div className="text-[11px] text-rose-700" data-parity="C7.15">{error}</div>}
      {info && <div className="text-[11px] text-emerald-700" data-parity="C7.6">{info}</div>}
    </div>
  );
}

export default ClientApproval;
