// CoaImport — STELLA > Ledger > Chart of Accounts > Import, and Recent imports.
//
// 23 Oct 2026 (Brandon): "the only way to import a chart of accounts was the
// generic importer we deleted. Add back a purpose-built import on the Chart of
// Accounts page." oliver-api routes/stellaCoaImport.js over
// lib/stellaCoaImport.js:
//
//   choose the file (CSV or Excel; a QuickBooks or Xero export is recognised)
//     -> PREVIEW (writes nothing): where it came from, each of their types and
//        ours beside it (pick ours for any we couldn't tell; the preview runs
//        again), every row "Add" or "Skip" with the reason (same number or same
//        name as an account already here, or as an earlier row)
//     -> Import (one batch id per file, so a double-click imports once)
//   Recent imports: each batch, what it added and skipped, and Undo, which
//   takes out what the batch added that nothing uses yet and names what it
//   kept and why.
import { useCallback, useEffect, useState } from "react";
import { Upload, Undo2 } from "lucide-react";
import { Link } from "react-router-dom";
import { MOVE_ROUTES } from "../stella/accounting/moveQboWords";
import { useMsal } from "@azure/msal-react";
import { useStellaApi } from "../../hooks/useStellaApi";
import { stellaUpload } from "../../lib/stellaApi";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useClientTenantIdOverride } from "../../lib/clientTenantContext";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { DbButton, DbError, DbModal, DbSelect, Pill } from "./dbmanager/DbManagerKit";

/** The routes (oliver-api routes/stellaCoaImport.js). */
export const COA_IMPORT_ROUTES = {
  preview: "/ledger/coa/import/preview",
  commit: "/ledger/coa/import",
  list: "/ledger/coa/imports",
  undo: (batchId: string) => `/ledger/coa/imports/${batchId}/undo`,
} as const;

const SOURCE_WORDS: Record<string, string> = { quickbooks: "a QuickBooks export", xero: "a Xero export", other: "a spreadsheet" };

type TypeMap = { source_type: string; mapped: string | null; automatic: string | null; picked: boolean; count: number };
type PreviewRow = {
  row: number; name: string; code: string | null; source_type: string; type: string | null; type_label: string | null;
  parent: string | null; parent_found: boolean; parent_note: string | null; description: string | null;
  status: "add" | "skip"; reason: string | null;
};
type Preview = {
  file_name: string | null; source: string; columns: Record<string, string | null>;
  type_mapping: TypeMap[]; our_types: { key: string; label: string }[];
  summary: { rows: number; would_add: number; would_skip: number }; rows: PreviewRow[];
};
export type CoaImportBatch = {
  batch_id: string; file_name: string | null; source: string; created_count: number; skipped_count: number;
  skipped: { row: number; name: string; code: string | null; reason: string }[];
  created_at: string; undone_at: string | null;
  undo: { removed: { name: string; code: string | null }[]; kept: { name: string; code: string | null; reason: string }[] } | null;
};

/** A stable idempotency key per chosen file. */
const newBatchId = () =>
  (globalThis.crypto?.randomUUID?.() as string) ||
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

/** "Added 6 accounts. Skipped 2 (already in your chart or repeated in the file)." */
export function importedWords(b: Pick<CoaImportBatch, "created_count" | "skipped_count">): string {
  const added = `Added ${b.created_count} account${b.created_count === 1 ? "" : "s"}.`;
  return b.skipped_count ? `${added} Skipped ${b.skipped_count}; each one's reason is in Recent imports.` : added;
}

/** What Undo did, in a sentence. */
export function undoneWords(b: Pick<CoaImportBatch, "undo">): string {
  const removed = b.undo?.removed.length ?? 0;
  const kept = b.undo?.kept ?? [];
  const first = `Took out ${removed} account${removed === 1 ? "" : "s"} this import added.`;
  if (!kept.length) return first;
  return `${first} Kept ${kept.length} because something already uses ${kept.length === 1 ? "it" : "them"}: ${kept.map((k) => `${k.name} (${k.reason.replace(/^Kept: /, "").replace(/\.$/, "")})`).join("; ")}.`;
}

export function CoaImportModal({ onClose, onImported }: { onClose: () => void; onImported: (b: CoaImportBatch) => void }) {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantOverride = useClientTenantIdOverride();
  const [file, setFile] = useState<File | null>(null);
  const [batchId, setBatchId] = useState<string>(newBatchId());
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [showSkipsOnly, setShowSkipsOnly] = useState(false);

  async function runPreview(f: File, o: Record<string, string>) {
    if (!account) return;
    setBusy(true); setError(null);
    try {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("type_overrides", JSON.stringify(o));
      const r = await stellaUpload<{ data: Preview }>(instance, account, COA_IMPORT_ROUTES.preview, fd, tenantOverride);
      setPreview(r.data);
    } catch (e) { setError(e); setPreview(null); } finally { setBusy(false); }
  }

  function choose(f: File | null) {
    setFile(f); setPreview(null); setOverrides({});
    // A new file is a new import: a fresh batch id, shared by its preview and import.
    setBatchId(newBatchId());
    if (f) runPreview(f, {});
  }

  function pick(sourceType: string, ours: string) {
    const o = { ...overrides };
    if (ours) o[sourceType] = ours; else delete o[sourceType];
    setOverrides(o);
    if (file) runPreview(file, o);
  }

  async function commit() {
    if (!file || !account || !preview) return;
    setBusy(true); setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("batch_id", batchId);
      fd.append("type_overrides", JSON.stringify(overrides));
      const r = await stellaUpload<{ data: { batch: CoaImportBatch } }>(instance, account, COA_IMPORT_ROUTES.commit, fd, tenantOverride);
      onImported(r.data.batch);
    } catch (e) { setError(e); } finally { setBusy(false); }
  }

  const rows = preview ? (showSkipsOnly ? preview.rows.filter((r) => r.status === "skip") : preview.rows) : [];
  return (
    <DbModal title="Import a chart of accounts" onClose={onClose} width={860}>
      <div style={{ display: "grid", gap: 14 }} data-coa-import>
        <div style={{ fontSize: 12, color: "#5A7A8A", lineHeight: 1.5 }}>
          A QuickBooks or Xero chart of accounts export, or any CSV or Excel (.xlsx) sheet with the account name and its type
          (number, parent and description are read when they are there). In QuickBooks: Chart of accounts › Run report › Export.
          In Xero: Accounting › Chart of accounts › Export. Nothing is added until you press Import.
        </div>
        {/* Codex 8 Dec: this file is only the chart of accounts; say where the rest of a QuickBooks move goes. */}
        <div data-coa-import-move style={{ fontSize: 12, color: "#0B1C24", background: "#FDF1F7", border: "1px solid #FCE8F2", borderRadius: 8, padding: "7px 10px", lineHeight: 1.5 }}>
          This brings in the chart of accounts only. To move your customers, vendors, products, open invoices and balances from QuickBooks too, use{" "}
          <Link to={MOVE_ROUTES.stella} style={{ fontWeight: 700, textDecoration: "underline" }} onClick={onClose}>Move from QuickBooks</Link>.
        </div>
        <label style={{
          display: "inline-flex", alignItems: "center", gap: 8, alignSelf: "start", padding: "8px 14px", borderRadius: 8,
          border: `1px dashed ${STELLA_RASPBERRY}`, color: STELLA_RASPBERRY, fontSize: 12, fontWeight: 600, cursor: "pointer", width: "fit-content",
        }}>
          <Upload size={14} /> {file ? `Choose another file (now: ${file.name})` : "Choose the file"}
          <input type="file" accept=".csv,.xlsx,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            data-coa-import-file style={{ display: "none" }} onChange={(e) => choose(e.target.files?.[0] || null)} />
        </label>

        <DbError error={error} />
        {busy && !preview && <div style={{ fontSize: 12, color: "#5A7A8A" }}>Reading the file…</div>}

        {preview && (
          <>
            <div data-coa-import-summary style={{ fontSize: 13, color: "#0B1C24" }}>
              <strong>{preview.file_name || "The file"}</strong> reads as {SOURCE_WORDS[preview.source] || SOURCE_WORDS.other}:{" "}
              {preview.summary.rows} row{preview.summary.rows === 1 ? "" : "s"},{" "}
              <strong>{preview.summary.would_add} to add</strong>, {preview.summary.would_skip} skipped.
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24", marginBottom: 6 }}>Their account types, and ours</div>
              <table style={tbl} data-coa-import-types>
                <thead><tr><th style={th}>In the file</th><th style={th}>Accounts</th><th style={th}>Ours</th></tr></thead>
                <tbody>
                  {preview.type_mapping.map((m) => (
                    <tr key={m.source_type} data-coa-type-row={m.source_type}>
                      <td style={td}>{m.source_type}</td>
                      <td style={td}>{m.count}</td>
                      <td style={{ ...td, width: 220 }}>
                        <DbSelect aria-label={`Our type for ${m.source_type}`} value={m.mapped || ""} disabled={busy}
                          onChange={(e) => pick(m.source_type, e.target.value)}
                          style={!m.mapped ? { borderColor: "#B54708", background: "#FFFAEB" } : undefined}>
                          {!m.mapped && <option value="">Pick our type…</option>}
                          {preview.our_types.map((t) => <option key={t.key} value={t.key}>{t.label}{m.automatic === t.key ? " (matched)" : ""}</option>)}
                        </DbSelect>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>Every row</span>
                {preview.summary.would_skip > 0 && (
                  <label style={{ fontSize: 11, color: "#5A7A8A", display: "inline-flex", gap: 6, alignItems: "center" }}>
                    <input type="checkbox" checked={showSkipsOnly} onChange={(e) => setShowSkipsOnly(e.target.checked)} /> Only the skipped rows
                  </label>
                )}
              </div>
              <div style={{ maxHeight: 340, overflowY: "auto", border: `1px solid ${STELLA_PETAL}`, borderRadius: 8 }}>
                <table style={{ ...tbl, border: 0 }} data-coa-import-rows>
                  <thead><tr><th style={th}>Row</th><th style={th}>Number</th><th style={th}>Account</th><th style={th}>Type</th><th style={th}>Parent</th><th style={th}></th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.row} data-coa-import-row={r.row} data-status={r.status}>
                        <td style={td}>{r.row}</td>
                        <td style={td}>{r.code || "—"}</td>
                        <td style={td}>
                          <div style={{ fontWeight: 600 }}>{r.name || "(no name)"}</div>
                          {r.description && <div style={{ fontSize: 10, color: "#94A3B8" }}>{r.description}</div>}
                        </td>
                        <td style={td}>{r.type_label || "—"}<div style={{ fontSize: 10, color: "#94A3B8" }}>{r.source_type}</div></td>
                        <td style={td}>
                          {r.parent || "—"}
                          {r.parent_note && <div style={{ fontSize: 10, color: "#B54708" }}>{r.parent_note}</div>}
                        </td>
                        <td style={{ ...td, minWidth: 200 }}>
                          {r.status === "add" ? <Pill tone="good">Add</Pill> : (
                            <span><Pill tone="warn">Skip</Pill> <span style={{ fontSize: 11, color: "#7A2E0E" }}>{r.reason}</span></span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <DbButton variant="ghost" onClick={onClose} disabled={busy}>Cancel</DbButton>
              <DbButton onClick={commit} disabled={busy || preview.summary.would_add === 0}>
                {busy ? "Working…" : preview.summary.would_add === 0 ? "Nothing to add" : `Import ${preview.summary.would_add} account${preview.summary.would_add === 1 ? "" : "s"}`}
              </DbButton>
            </div>
          </>
        )}
      </div>
    </DbModal>
  );
}

/** Recent imports under the chart: what each added and skipped, and Undo. */
export function RecentCoaImports({ reloadKey, onChanged, flash }: { reloadKey: number; onChanged: () => void; flash: (msg: string, kind?: "ok" | "err") => void }) {
  const api = useStellaApi();
  const [batches, setBatches] = useState<CoaImportBatch[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Undo asks on the page itself (not window.confirm, which a browser pane can't answer).
  const [asking, setAsking] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!api.ready) return;
    api.get<CoaImportBatch[]>(COA_IMPORT_ROUTES.list).then(setBatches).catch(() => setBatches(null));
  }, [api]);
  useEffect(() => { load(); }, [load, reloadKey]);

  if (!batches || !batches.length) return null;

  async function undo(b: CoaImportBatch) {
    setAsking(null);
    setBusy(b.batch_id);
    try {
      const r = await api.post<{ batch: CoaImportBatch }>(COA_IMPORT_ROUTES.undo(b.batch_id), {});
      flash(undoneWords(r.batch));
      setOpen(b.batch_id);
      load(); onChanged();
    } catch (e) {
      flash(e instanceof Error ? e.message : "The undo didn't go through. Try again.", "err");
    } finally { setBusy(null); }
  }

  return (
    // marginBottom: the page's last row, so it scrolls clear of the Ask ARGUS
    // button that floats bottom-right (it covered Undo, dev click 23 Oct 2026).
    <div data-coa-recent-imports style={{ marginTop: 18, marginBottom: 80, border: `1px solid ${STELLA_PETAL}`, borderRadius: 8, padding: "12px 14px", background: "#fff" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24", marginBottom: 8 }}>Recent imports</div>
      <div style={{ display: "grid", gap: 8 }}>
        {batches.map((b) => (
          <div key={b.batch_id} data-coa-batch={b.batch_id} style={{ borderTop: `1px solid ${STELLA_PETAL}`, paddingTop: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24" }}>{b.file_name || "A file"}</span>
              <span style={{ fontSize: 11, color: "#5A7A8A" }}>{new Date(b.created_at).toLocaleString()} · {SOURCE_WORDS[b.source] || SOURCE_WORDS.other}</span>
              <Pill tone="good">{b.created_count} added</Pill>
              {b.skipped_count > 0 && <Pill tone="warn">{b.skipped_count} skipped</Pill>}
              {b.undone_at && <Pill tone="neutral">Undone {new Date(b.undone_at).toLocaleDateString()}</Pill>}
              <span style={{ flex: 1 }} />
              {(b.skipped_count > 0 || b.undo) && (
                <button type="button" onClick={() => setOpen(open === b.batch_id ? null : b.batch_id)} style={linkBtn}>
                  {open === b.batch_id ? "Hide details" : "Details"}
                </button>
              )}
              {!b.undone_at && b.created_count > 0 && (
                <DbButton variant="ghost" onClick={() => setAsking(b.batch_id)} disabled={busy === b.batch_id || asking === b.batch_id}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Undo2 size={12} /> {busy === b.batch_id ? "Undoing…" : "Undo"}</span>
                </DbButton>
              )}
            </div>
            {asking === b.batch_id && (
              <div data-coa-undo-ask style={{ marginTop: 8, padding: "8px 10px", borderRadius: 8, background: "#FFFAEB", border: "1px solid #FEDF89", fontSize: 12, color: "#7A2E0E", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ flex: 1, minWidth: 260 }}>
                  Undo the import of {b.file_name || "this file"}? The accounts it added that nothing uses yet are taken out. An account
                  something already uses is kept, and you'll be told which and why.
                </span>
                <DbButton variant="danger" onClick={() => undo(b)}>Yes, undo it</DbButton>
                <DbButton variant="ghost" onClick={() => setAsking(null)}>Keep it</DbButton>
              </div>
            )}
            {open === b.batch_id && (
              <div style={{ marginTop: 6, fontSize: 11, color: "#334155", display: "grid", gap: 3 }} data-coa-batch-details>
                {b.skipped.map((s) => <div key={`s${s.row}`}>Row {s.row} {s.name ? `“${s.name}”` : ""} skipped: {s.reason}</div>)}
                {b.undo && <div style={{ marginTop: 4 }}>{undoneWords(b)}</div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const tbl: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 12, border: `1px solid ${STELLA_PETAL}`, borderRadius: 8 };
const th: React.CSSProperties = { textAlign: "left", padding: "6px 8px", fontSize: 10, fontWeight: 700, color: "#5A7A8A", textTransform: "uppercase", letterSpacing: 0.4, borderBottom: `1px solid ${STELLA_PETAL}`, background: "#F8F9FE", position: "sticky", top: 0 };
const td: React.CSSProperties = { padding: "6px 8px", borderBottom: `1px solid ${STELLA_PETAL}`, verticalAlign: "top", color: "#0B1C24" };
const linkBtn: React.CSSProperties = { border: 0, background: "transparent", color: STELLA_RASPBERRY, fontSize: 11, fontWeight: 600, cursor: "pointer", padding: 0 };
