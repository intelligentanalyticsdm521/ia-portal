// PayrollImportModal - "Import a report" (ARGUS payroll connections, approved 16 Nov 2026, question 2:
// "Yes, and build it first"). The payroll service's own report (Gusto's payroll report, ADP RUN's
// Payroll Summary, or any other file with the columns picked once) becomes payroll runs in STELLA.
// Opened from ARGUS > Connections > Integrations > Payroll and from STELLA > Payroll > Payroll runs.
//
// oliver-api routes/stellaPayroll.js:
//   POST /ledger/payroll/import/preview   writes nothing: the runs, what happens to each, the columns dropped
//   POST /ledger/payroll/import           batch_id makes a retry safe; a file already imported adds nothing
// Social Security, bank and routing columns are dropped by the server before any value is read.
import { useState } from "react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useClientTenantIdOverride } from "../../lib/clientTenantContext";
import { stellaUpload } from "../../lib/stellaApi";
import { IadmModal } from "../../components/IadmModal";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { detailCard, MODAL_BODY_PAD } from "../oliver/PayEstimateParts";
import { IMPORT_WORDS, MAP_FIELDS, mappingComplete, money, dayMonthYear, periodWords } from "../../lib/payrollRuns";

interface PreviewRun {
  pay_date: string; period_start: string | null; period_end: string | null; people: number;
  gross_pay: number; employer_taxes: number; total_cost: number; will: "post" | "ready" | "skip";
}
interface Preview {
  status: "ok" | "needs_mapping" | "refused";
  layout: string | null;
  service_label: string | null;
  headers: string[];
  dropped: string[];
  dropped_words: string | null;
  missing: string[];
  message: string | null;
  suggested: Record<string, string> | null;
  runs?: PreviewRun[];
  rejected?: { row: number; reason: string }[];
  warnings?: string[];
}

const newBatchId = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto)
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16));

const cell: React.CSSProperties = { padding: "6px 8px", borderBottom: `1px solid ${STELLA_PETAL}`, fontSize: 12, textAlign: "left" };
const btn = (primary = false): React.CSSProperties => ({
  fontSize: 12, fontWeight: 600, padding: "8px 14px", borderRadius: 6, cursor: "pointer",
  border: `1px solid ${primary ? STELLA_RASPBERRY : "#D7E3E8"}`, background: primary ? STELLA_RASPBERRY : "#fff", color: primary ? "#fff" : "#0B1C24",
});

export function PayrollImportModal({ onClose, onImported }: { onClose: () => void; onImported: (message: string) => void }) {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantOverride = useClientTenantIdOverride();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [serviceName, setServiceName] = useState("");
  const [batchId, setBatchId] = useState(newBatchId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const usingMapping = preview?.status === "needs_mapping" || (preview?.layout === "mapped" && Object.keys(mapping).length > 0);
  const form = (f: File) => {
    const fd = new FormData();
    fd.append("file", f);
    fd.append("file_name", f.name);
    if (usingMapping && mappingComplete(mapping)) fd.append("mapping", JSON.stringify(mapping));
    if (serviceName.trim()) fd.append("service_name", serviceName.trim());
    return fd;
  };

  async function runPreview(f: File, withMapping = false) {
    if (!account) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const fd = new FormData();
      fd.append("file", f);
      if (withMapping) fd.append("mapping", JSON.stringify(mapping));
      if (serviceName.trim()) fd.append("service_name", serviceName.trim());
      const r = await stellaUpload<{ data: Preview }>(instance, account, "/ledger/payroll/import/preview", fd, tenantOverride);
      setPreview(r.data);
      if (r.data.status === "needs_mapping" && !withMapping) setMapping({ ...(r.data.suggested || {}) });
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
      const r = await stellaUpload<{ data: { message: string } }>(instance, account, "/ledger/payroll/import", fd, tenantOverride);
      setDone(r.data.message);
      onImported(r.data.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The import did not go through. Try again.");
    } finally { setBusy(false); }
  }

  const canImport = preview?.status === "ok" && (preview.runs || []).some((r) => r.will !== "skip");

  return (
    <IadmModal open onClose={onClose} product="stella" title={IMPORT_WORDS.title} subtitle={IMPORT_WORDS.intro} size="md">
      <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: MODAL_BODY_PAD }} data-tour="payroll-import-modal">
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: "#5A7A8A", lineHeight: 1.6 }}>
          {IMPORT_WORDS.where.map((w) => <li key={w}>{w}</li>)}
        </ul>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }} data-tour="payroll-import-file">
          <span style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>{IMPORT_WORDS.choose}</span>
          <input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => { const f = e.target.files?.[0] || null; setFile(f); setPreview(null); setMapping({}); if (f) void runPreview(f); }} />
        </label>

        {preview && (
        <div style={{ ...detailCard, display: "flex", flexDirection: "column", gap: 12 }} data-testid="payroll-import-details" data-tour="payroll-import-details">
        {preview?.dropped_words && (
          <div style={{ fontSize: 12, color: "#0B1C24", background: "#F1F5F9", borderRadius: 6, padding: "8px 10px" }} data-testid="payroll-dropped">{preview.dropped_words}</div>
        )}

        {preview && preview.status === "needs_mapping" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }} data-tour="payroll-import-map">
            <div style={{ fontSize: 12, color: "#5A7A8A" }}>{preview.message}</div>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{IMPORT_WORDS.serviceName}</span>
              <input value={serviceName} onChange={(e) => setServiceName(e.target.value)} placeholder="Paychex Flex"
                style={{ padding: "7px 10px", fontSize: 12, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6 }} />
            </label>
            <div style={{ fontSize: 12, fontWeight: 700 }}>{IMPORT_WORDS.mapTitle}</div>
            <div style={{ fontSize: 11, color: "#5A7A8A" }}>{IMPORT_WORDS.mapSub}</div>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(140px, 1fr) minmax(140px, 1fr)", gap: 6 }}>
              {MAP_FIELDS.map((f) => (
                <label key={f.field} style={{ display: "contents" }}>
                  <span style={{ fontSize: 12, alignSelf: "center" }}>{f.label}{f.required ? " *" : ""}</span>
                  <select value={mapping[f.field] || ""} onChange={(e) => setMapping({ ...mapping, [f.field]: e.target.value })}
                    style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6 }}>
                    <option value="">{IMPORT_WORDS.pickColumn}</option>
                    {preview.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <div><button type="button" style={btn(true)} disabled={busy || !file || !mappingComplete(mapping)} onClick={() => file && runPreview(file, true)}>{IMPORT_WORDS.preview}</button></div>
          </div>
        )}

        {preview && preview.status === "refused" && (
          <div style={{ fontSize: 12, color: "#92400E", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 6, padding: "8px 10px" }} data-testid="payroll-refusal">{preview.message}</div>
        )}

        {preview && preview.status === "ok" && (
          <>
            <div style={{ fontSize: 12, color: "#0B1C24" }}>From <b>{preview.service_label}</b>:</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 560 }}>
                <thead><tr>{IMPORT_WORDS.columns.map((c) => <th key={c} style={{ ...cell, fontWeight: 600, color: "#5A7A8A" }}>{c}</th>)}</tr></thead>
                <tbody>
                  {(preview.runs || []).map((r) => (
                    <tr key={`${r.pay_date}${r.period_start}`}>
                      <td style={cell}>{dayMonthYear(r.pay_date)}</td>
                      <td style={cell}>{periodWords(r.period_start, r.period_end)}</td>
                      <td style={cell}>{r.people}</td>
                      <td style={cell}>{money(r.gross_pay)}</td>
                      <td style={cell}>{money(r.employer_taxes)}</td>
                      <td style={cell}>{money(r.total_cost)}</td>
                      <td style={cell}>{IMPORT_WORDS.will[r.will]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(preview.warnings || []).map((w) => <div key={w} style={{ fontSize: 12, color: "#92400E" }}>{w}</div>)}
            {(preview.rejected || []).slice(0, 10).map((r) => <div key={r.row} style={{ fontSize: 12, color: "#B91C1C" }}>Row {r.row}: {r.reason}</div>)}
          </>
        )}
        </div>
        )}

        {error && <div style={{ fontSize: 12, color: "#B91C1C" }}>{error}</div>}
        {done && <div style={{ fontSize: 12, color: "#047857" }}>{"✓"} {done}</div>}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button type="button" style={btn()} onClick={onClose}>{done ? "Close" : IMPORT_WORDS.cancel}</button>
          {!done && <button type="button" style={btn(true)} disabled={busy || !canImport} onClick={commit} data-tour="payroll-import-go">{busy ? "Working…" : IMPORT_WORDS.import}</button>}
        </div>
      </div>
    </IadmModal>
  );
}

export default PayrollImportModal;
