// ImportStatementModal — a statement file straight into the Inbox (19 Oct 2026).
//
// Brandon: "I just want to import my transactions and then STELLA should be
// doing most of the work for me." One question — which account is the file
// from — then choose the file, read the preview, press Import. The lines land
// in Ledger → Inbox like the ones the bank feed brings; a personal card's
// charges arrive flagged "needs reimbursement".
//
// oliver-api routes/stellaTxnImport.js:
//   POST /ledger/transactions/import/preview   (writes nothing)
//   POST /ledger/transactions/import           (batch_id makes a retry safe)
import { useEffect, useMemo, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useClientTenantIdOverride } from "../../lib/clientTenantContext";
import { stellaUpload } from "../../lib/stellaApi";
import { useStellaApi } from "../../hooks/useStellaApi";
import { IadmModal } from "../../components/IadmModal";
import { STELLA_INDIGO, STELLA_LAVENDER, fmtMoney } from "./StellaShell";
import { acceptFromPresets, type BankImportPreset } from "./accounting/bankImportAccept";
import { kindCards, previewWords, type ImportKind } from "./importStatementWords";

interface Account { coa_account_id: string; code: string | null; name: string; type?: string | null }
interface Preview {
  kind: ImportKind;
  account: { coa_account_id: string; code: string; name: string } | null;
  format: { preset_key: string; preset_label: string; candidates: { preset_key: string; label: string }[] };
  summary: { total: number; created: number; skipped: number; closed: number; errored: number; money_in: number; money_out: number; first_date: string | null; last_date: string | null };
  sample: { posted_date: string; description: string | null; amount_signed: number; action: string; needs_reimbursement: boolean }[];
}

const newBatchId = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`.replace(/\./g, ""));

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 110 }}>
      <span style={{ fontSize: 10, fontWeight: 700, color: "#5A7A8A", textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: "#0B1C24", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}

export function ImportStatementModal({ onClose, onImported }: { onClose: () => void; onImported: (message: string) => void }) {
  const api = useStellaApi();
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantOverride = useClientTenantIdOverride();

  const [kind, setKind] = useState<ImportKind | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [coaAccountId, setCoaAccountId] = useState("");
  const [presets, setPresets] = useState<BankImportPreset[]>([]);
  const [presetKey, setPresetKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [batchId, setBatchId] = useState(newBatchId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!api.ready) return;
    api.get<Account[]>("/ledger/coa").then((rows) => {
      const banks = (rows || []).filter((a) => ["asset", "liability"].includes(String(a.type || "").toLowerCase()));
      setAccounts(banks);
      const cash = banks.find((a) => a.code === "1000");
      if (cash) setCoaAccountId(cash.coa_account_id);
    }).catch(() => setAccounts([]));
    api.get<BankImportPreset[]>("/ledger/bank-import/presets").then((p) => setPresets(p || [])).catch(() => setPresets([]));
  }, [api]);

  const ready = !!kind && (kind === "personal_card" || !!coaAccountId) && !!account;
  const form = (f: File) => {
    const fd = new FormData();
    fd.append("file", f);
    fd.append("kind", kind || "");
    if (kind === "bank") fd.append("coa_account_id", coaAccountId);
    if (presetKey) fd.append("preset_key", presetKey);
    fd.append("file_name", f.name);
    return fd;
  };

  async function runPreview(f: File) {
    if (!account) return;
    setBusy(true); setError(null); setPreview(null); setDone(null);
    try {
      const r = await stellaUpload<{ data: Preview }>(instance, account, "/ledger/transactions/import/preview", form(f), tenantOverride);
      setPreview(r.data);
      setBatchId(newBatchId());
    } catch (e) {
      setError(e instanceof Error ? e.message : "The file could not be read.");
    } finally { setBusy(false); }
  }

  async function commit() {
    if (!file || !account) return;
    setBusy(true); setError(null);
    try {
      const fd = form(file);
      fd.append("batch_id", batchId);
      const r = await stellaUpload<{ data: { message: string } }>(instance, account, "/ledger/transactions/import", fd, tenantOverride);
      setDone(r.data.message);
      onImported(r.data.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The import did not go through. Try again.");
    } finally { setBusy(false); }
  }

  const cards = useMemo(() => kindCards(), []);
  const words = preview ? previewWords(preview.summary) : null;

  return (
    <IadmModal open onClose={onClose} product="stella" title="Import a statement" subtitle="A file from your bank goes straight into the Inbox: the PDF statement itself, or a CSV or OFX/QFX export. Nothing to type." size="md">
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24", marginBottom: 6 }}>Which account is this file from?</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {cards.map((c) => (
              <button
                key={c.kind}
                type="button"
                data-tour={`stella-import-kind-${c.kind}`}
                onClick={() => { setKind(c.kind); setPreview(null); setDone(null); }}
                style={{
                  textAlign: "left", padding: "10px 12px", borderRadius: 8, cursor: "pointer",
                  border: `2px solid ${kind === c.kind ? STELLA_INDIGO : STELLA_LAVENDER}`, background: kind === c.kind ? "#EEF0FB" : "#fff",
                }}
              >
                <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>{c.title}</span>
                <span style={{ display: "block", fontSize: 11, color: "#5A7A8A", marginTop: 3, lineHeight: 1.45 }}>{c.help}</span>
              </button>
            ))}
          </div>
        </div>

        {kind === "bank" && (
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: "#5A7A8A" }}>Which ledger account stands for it (your main checking is Cash — Operating)</span>
            <select value={coaAccountId} onChange={(e) => setCoaAccountId(e.target.value)} style={{ padding: "7px 10px", fontSize: 12, border: `1px solid ${STELLA_LAVENDER}`, borderRadius: 6 }}>
              {accounts.map((a) => <option key={a.coa_account_id} value={a.coa_account_id}>{a.code ? `${a.code} — ` : ""}{a.name}</option>)}
            </select>
          </label>
        )}

        {kind && (
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 220 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#5A7A8A" }}>Layout (leave on auto unless the preview reads it wrong)</span>
              <select value={presetKey} onChange={(e) => setPresetKey(e.target.value)} style={{ padding: "7px 10px", fontSize: 12, border: `1px solid ${STELLA_LAVENDER}`, borderRadius: 6 }}>
                <option value="">Auto</option>
                {presets.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 6, background: STELLA_INDIGO, color: "#fff", fontSize: 12, fontWeight: 600, cursor: ready && !busy ? "pointer" : "not-allowed", opacity: ready && !busy ? 1 : 0.6 }}>
              <input type="file" accept={acceptFromPresets(presets)} disabled={!ready || busy} style={{ display: "none" }} data-tour="stella-import-file"
                onChange={(e) => { const f = e.target.files?.[0] || null; setFile(f); if (f) void runPreview(f); e.target.value = ""; }} />
              {busy && !preview ? "Reading…" : "Choose the file"}
            </label>
          </div>
        )}

        {preview && !done && (
          <div data-tour="stella-import-preview" style={{ border: `1px solid ${STELLA_LAVENDER}`, borderRadius: 8, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
              <Fact label="Layout" value={preview.format.preset_label} />
              <Fact label="Lines" value={String(preview.summary.total)} />
              <Fact label="Money in" value={fmtMoney(preview.summary.money_in)} />
              <Fact label="Money out" value={fmtMoney(preview.summary.money_out)} />
              <Fact label="Would import" value={String(preview.summary.created)} />
              {preview.summary.skipped > 0 && <Fact label="Already there" value={String(preview.summary.skipped)} />}
              {preview.summary.closed > 0 && <Fact label="In a closed month" value={String(preview.summary.closed)} />}
              {preview.summary.errored > 0 && <Fact label="Could not read" value={String(preview.summary.errored)} />}
            </div>
            <div style={{ fontSize: 12, color: words?.ok ? "#0B1C24" : "#92400E" }}>{words?.text}</div>
            {preview.sample.length > 0 && (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 180, overflowY: "auto", fontSize: 11 }}>
                {preview.sample.map((s, i) => (
                  <li key={i} style={{ display: "flex", gap: 10, padding: "3px 0", color: s.action === "create" ? "#0B1C24" : "#94A3B8" }}>
                    <span style={{ width: 78, flexShrink: 0 }}>{s.posted_date}</span>
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.description || "—"}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>{fmtMoney(s.amount_signed)}</span>
                    <span style={{ width: 92, textAlign: "right" }}>{s.action === "create" ? (s.needs_reimbursement ? "pay back" : "") : s.action === "skip" ? "already there" : "closed month"}</span>
                  </li>
                ))}
              </ul>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" onClick={() => { setPreview(null); setFile(null); }} disabled={busy} style={{ fontSize: 12, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_LAVENDER}`, background: "#fff", cursor: "pointer" }}>Pick another file</button>
              <button type="button" data-tour="stella-import-go" onClick={commit} disabled={busy || preview.summary.created === 0}
                style={{ fontSize: 12, fontWeight: 600, padding: "7px 14px", borderRadius: 6, border: `1px solid ${STELLA_INDIGO}`, background: STELLA_INDIGO, color: "#fff", cursor: busy || preview.summary.created === 0 ? "not-allowed" : "pointer", opacity: busy || preview.summary.created === 0 ? 0.6 : 1 }}>
                {busy ? "Importing…" : `Import ${preview.summary.created} line${preview.summary.created === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        )}

        {done && (
          <div style={{ padding: 10, fontSize: 12, background: "#ECFDF5", color: "#047857", border: "1px solid #A7F3D0", borderRadius: 6, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <span>✓ {done}</span>
            <button type="button" onClick={() => { setDone(null); setPreview(null); setFile(null); }} style={{ fontSize: 12, fontWeight: 600, color: STELLA_INDIGO, background: "transparent", border: 0, cursor: "pointer" }}>Import another month</button>
          </div>
        )}
        {error && <div style={{ fontSize: 12, color: "#B91C1C" }}>{error}</div>}
      </div>
    </IadmModal>
  );
}
