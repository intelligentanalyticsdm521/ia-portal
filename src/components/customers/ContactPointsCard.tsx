// ContactPointsCard: "Emails and phones" on a record, the labeled rows the shared Add
// contact drawer saves (scope SCOPE_ADD_CONTACT_SHARED_2026-11-17; mockup section 3:
// "Extra emails and phones ... Where you see it afterwards: the record's contact box").
//
// The SAME card on OLIVER's customer record and SPARK's company and contact records, read
// from LUMEN (GET/PUT /api/v1/customers/:kind/:id/contact-points). The first row of each
// kind is Main: it is what every send, invoice, Stripe and QuickBooks reader uses, and
// LUMEN copies it to that column on save. Rules: lib/customers/contactPointsCard.ts.
import { useCallback, useEffect, useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { brandColor } from "../../config/brand";
import { ContactPointRows } from "./ContactPointRows";
import { displayPhone } from "../../lib/formatPhone";
import {
  printedRows, editFrom, putBody, editProblem, CARD_LABELS,
  type CardEdit, type CardKind, type SavedPoint,
} from "../../lib/customers/contactPointsCard";

const btnCls = "inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const labelCls = "text-[10px] font-semibold uppercase tracking-wide text-slate-500";

export function ContactPointsCard({ customerKind, customerId, accent = brandColor("#EF6C33"), onChanged }: {
  customerKind: CardKind;
  /** LUMEN's id: lumen.account.id for a company, lumen.contact.id for a person. */
  customerId: string;
  accent?: string;
  onChanged?: () => void;
}) {
  const { get, put, ready } = useSparkApi();
  const [points, setPoints] = useState<SavedPoint[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState<CardEdit | null>(null);
  const [saving, setSaving] = useState(false);
  const base = `/api/v1/customers/${customerKind}/${customerId}/contact-points`;

  const load = useCallback(async () => {
    if (!ready || !customerId) return;
    setErr(null);
    try {
      const r = await get<{ data: SavedPoint[] }>(base);
      setPoints(r?.data || []);
    } catch (e) { setErr(apiErrorMessage(e)); setPoints([]); }
  }, [get, ready, base, customerId]);
  useEffect(() => { void load(); }, [load]);

  async function save() {
    if (!edit) return;
    const problem = editProblem(edit, customerKind);
    if (problem) { setErr(problem); return; }
    setSaving(true); setErr(null);
    try {
      const r = await put<{ data: SavedPoint[] }>(base, putBody(edit, customerKind));
      setPoints(r?.data || []);
      setEdit(null);
      onChanged?.();
    } catch (e) { setErr(apiErrorMessage(e)); }
    finally { setSaving(false); }
  }

  const rows = printedRows(points || []);
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4" data-testid="contact-points-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-slate-900">Emails and phones</div>
          <div className="text-[11px] text-slate-500">
            {customerKind === "company"
              ? "The business's own lines. A Billing email is where invoices go."
              : "The first email and the first phone are the main ones: sends and invoices use them."}
          </div>
        </div>
        {!edit && (
          <button type="button" className={btnCls} data-testid="contact-points-edit" disabled={points == null}
            onClick={() => setEdit(editFrom(points || [], customerKind))}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        )}
      </div>

      {err && <div role="alert" className="mt-2 rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] text-rose-700">{err}</div>}

      {points == null ? (
        <div className="py-4 text-xs text-slate-500">Loading…</div>
      ) : edit ? (
        <div className="mt-3 flex flex-col gap-2">
          {customerKind === "company" ? (
            <ContactPointRows kind="mixed" noun="row" rows={edit.mixed} labels={CARD_LABELS.business} accent={accent}
              testid="contact-points-edit-mixed" onChange={(mixed) => setEdit({ ...edit, mixed })} />
          ) : (
            <>
              <div className={labelCls}>Email</div>
              <ContactPointRows kind="email" noun="email" rows={edit.emails} labels={CARD_LABELS.email} accent={accent}
                testid="contact-points-edit-emails" onChange={(emails) => setEdit({ ...edit, emails })} />
              <div className={labelCls}>Phone</div>
              <ContactPointRows kind="phone" noun="phone" rows={edit.phones} labels={CARD_LABELS.phone} accent={accent}
                testid="contact-points-edit-phones" onChange={(phones) => setEdit({ ...edit, phones })} />
            </>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className={btnCls} onClick={() => { setEdit(null); setErr(null); }} disabled={saving}><X className="h-3.5 w-3.5" /> Cancel</button>
            <button type="button" data-testid="contact-points-save" onClick={save} disabled={saving} style={{ background: accent }}
              className="inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
              <Save className="h-3.5 w-3.5" /> {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-3 text-[12px] text-slate-400">None yet.</div>
      ) : (
        <div className="mt-3 flex flex-col gap-1.5" data-testid="contact-points-rows">
          {rows.map((r, i) => (
            <div key={`${r.kind}-${i}`} className="grid items-center gap-2 text-[12.5px]" style={{ gridTemplateColumns: "118px minmax(0,1fr) auto" }}>
              <span className="text-slate-500">{r.label}</span>
              <span className="truncate text-slate-800">{r.kind === "phone" ? displayPhone(r.value) : r.value}</span>
              {r.main ? <span className="whitespace-nowrap text-[11px] font-bold text-emerald-700">Main</span> : <span />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ContactPointsCard;
