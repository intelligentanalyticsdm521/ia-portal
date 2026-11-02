// ProposalApprovalChip — SPARK Sales Authority in the proposal builder's bar:
// where this proposal stands with a manager's approval ("Waiting for
// approval", "Sent back: <note>", "Approved"), and, for an approver while it
// waits, Approve and Send back with a note. OLIVER GET /proposals/:id/approval,
// POST /proposals/:id/approval/approve | send-back. The hold itself is in
// OLIVER's send: this chip only says what it will do.
import { useCallback, useEffect, useState } from "react";
import { AUTHORITY_WORDS, apiWords, approvalChip, canDecide, type ApprovalState } from "../../../lib/salesAuthority";

interface Api {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, body?: unknown) => Promise<T>;
}

const TONE: Record<string, { bg: string; fg: string }> = {
  wait: { bg: "rgba(251,191,36,0.18)", fg: "#fde68a" },
  ok: { bg: "rgba(16,185,129,0.2)", fg: "#a7f3d0" },
  back: { bg: "rgba(244,63,94,0.2)", fg: "#fecdd3" },
};

export function ProposalApprovalChip({ api, proposalId, revisionId = null, refreshKey = 0, onDecided }: {
  api: Api;
  proposalId: string | null;
  revisionId?: string | null;
  refreshKey?: number;
  onDecided?: (message: string) => void;
}) {
  const [state, setState] = useState<ApprovalState | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const get = api.get;

  const load = useCallback(async () => {
    if (!proposalId) { setState(null); return; }
    try {
      const r = await get<any>(`/proposals/${proposalId}/approval${revisionId ? `?revision_id=${revisionId}` : ""}`);
      setState((r?.data ?? r) as ApprovalState);
    } catch { setState(null); }
  }, [get, proposalId, revisionId]);

  useEffect(() => { void load(); }, [load, refreshKey]);

  async function decide(approve: boolean) {
    if (!proposalId) return;
    if (!approve && !note.trim()) { setErr(AUTHORITY_WORDS.sendBackNote); return; }
    setBusy(true); setErr(null);
    try {
      await api.post(`/proposals/${proposalId}/approval/${approve ? "approve" : "send-back"}${revisionId ? `?revision_id=${revisionId}` : ""}`, approve ? {} : { note: note.trim() });
      setNoteOpen(false); setNote("");
      await load();
      onDecided?.(approve ? AUTHORITY_WORDS.approved : AUTHORITY_WORDS.sentBack);
    } catch (e) {
      setErr(apiWords(e));
    } finally { setBusy(false); }
  }

  const chip = approvalChip(state);
  if (!chip) return null;
  const tone = TONE[chip.tone];
  return (
    <div style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 6 }} data-approval-chip={chip.label}>
      <span title={chip.detail} style={{ fontSize: 11, padding: "3px 8px", borderRadius: 999, background: tone.bg, color: tone.fg, whiteSpace: "nowrap" }}>{chip.label}</span>
      {/* The approver's note is the rep's next job, so it is on the bar, not only in a tooltip. */}
      {chip.tone === "back" && (
        <span data-approval-note title={chip.detail} style={{ fontSize: 11, color: tone.fg, maxWidth: 320, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chip.detail}</span>
      )}
      {canDecide(state) && (
        <>
          <button type="button" disabled={busy} onClick={() => void decide(true)} data-approval-approve
            style={{ fontSize: 11, padding: "4px 8px", borderRadius: 4, border: "1px solid rgba(167,243,208,0.6)", background: "transparent", color: "#a7f3d0", cursor: "pointer" }}>
            {AUTHORITY_WORDS.approve}
          </button>
          <button type="button" disabled={busy} onClick={() => setNoteOpen((v) => !v)} data-approval-send-back
            style={{ fontSize: 11, padding: "4px 8px", borderRadius: 4, border: "1px solid rgba(254,205,211,0.6)", background: "transparent", color: "#fecdd3", cursor: "pointer" }}>
            {AUTHORITY_WORDS.sendBack}
          </button>
        </>
      )}
      {noteOpen && (
        <div style={{ position: "absolute", top: 34, right: 0, zIndex: 9500, width: 280, background: "#fff", color: "#0f172a", borderRadius: 6, boxShadow: "0 8px 24px rgba(0,0,0,0.25)", padding: 10 }} data-send-back-box>
          <div style={{ fontSize: 12, marginBottom: 6 }}>{AUTHORITY_WORDS.sendBackNote}</div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={900} autoFocus data-send-back-note
            style={{ width: "100%", fontSize: 12, border: "1px solid #cbd5e1", borderRadius: 4, padding: 6 }} />
          {err && <div style={{ fontSize: 11, color: "#be123c", marginTop: 4 }} role="alert">{err}</div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 6 }}>
            <button type="button" onClick={() => setNoteOpen(false)} style={{ fontSize: 12, padding: "4px 8px" }}>Cancel</button>
            <button type="button" disabled={busy} onClick={() => void decide(false)} data-send-back-confirm
              style={{ fontSize: 12, padding: "4px 10px", background: "#be123c", color: "#fff", borderRadius: 4 }}>{AUTHORITY_WORDS.sendBack}</button>
          </div>
        </div>
      )}
      {err && !noteOpen && <span style={{ fontSize: 11, color: "#fecdd3" }} role="alert">{err}</span>}
    </div>
  );
}

export default ProposalApprovalChip;
