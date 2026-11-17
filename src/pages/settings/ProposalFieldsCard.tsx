/**
 * pages/settings/ProposalFieldsCard.tsx — Settings > Your business > Proposal
 * fields (proposal flow, approved 17 Nov 2026, answer 2; mockup screen 9).
 *
 * Facts about how THIS business works that a template's words depend on:
 * trigger depth, severe-event threshold, response time, season dates, payment
 * terms, minimum charge, storms to plan for. Set once here; every proposal and
 * quote fills from here. A blank one is listed under What's wrong on a
 * proposal, with a box to fill it there.
 *
 * One row per field: its plain name (never the raw token), the value, what it
 * means, and which templates use it. "+ Add a field" for the business's own.
 * The rules (what is sent, what "Blank" means) are in
 * lib/proposalFlow/fieldsModel.ts.
 */
import { useCallback, useEffect, useState } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { changedFields, newFieldRefusal, usedByWords, type ProposalField } from "../../lib/proposalFlow/fieldsModel";

const data = (r: any) => r?.data ?? r;

export function ProposalFieldsCard() {
  const { get, put } = useOliverApi();
  const [fields, setFields] = useState<ProposalField[] | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loadErr, setLoadErr] = useState("");
  const [say, setSay] = useState("");
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [fresh, setFresh] = useState({ label: "", value: "", help: "" });

  const take = useCallback((r: any) => {
    const list: ProposalField[] = data(r)?.fields || [];
    setFields(list);
    setValues(Object.fromEntries(list.map((f) => [f.field_key, f.value || ""])));
  }, []);
  useEffect(() => {
    get<any>("/proposal-flow/fields").then(take).catch((e) => setLoadErr(`Your proposal fields did not load: ${apiErrorMessage(e)}`));
  }, [get, take]);

  const changed = fields ? changedFields(fields, values) : [];

  async function save() {
    if (!changed.length) return;
    setSaving(true); setSay("");
    try {
      take(await put<any>("/proposal-flow/fields", { fields: changed }));
      setSay(`Saved ${changed.length} field${changed.length === 1 ? "" : "s"}. Every proposal that uses ${changed.length === 1 ? "it" : "them"} fills from here.`);
    } catch (e) { setSay(`Not saved: ${apiErrorMessage(e)}`); } finally { setSaving(false); }
  }

  async function add() {
    const refusal = newFieldRefusal(fresh.label, fields || []);
    if (refusal) { setSay(refusal); return; }
    setSaving(true); setSay("");
    try {
      take(await put<any>("/proposal-flow/fields", { fields: [{ label: fresh.label.trim(), value: fresh.value.trim(), help: fresh.help.trim() }] }));
      setFresh({ label: "", value: "", help: "" }); setAdding(false);
      setSay(`Added ${fresh.label.trim()}.`);
    } catch (e) { setSay(`Not added: ${apiErrorMessage(e)}`); } finally { setSaving(false); }
  }

  return (
    <section className="rounded-lg border bg-white p-4 sm:p-5" id="proposal-fields" data-tour="proposal-fields" data-proposal-fields>
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-base font-semibold text-gray-900">Proposal fields</h2>
        <span className="text-sm text-gray-500">Set once. Every proposal and quote fills from here.</span>
      </div>
      {loadErr && <p role="alert" className="mt-3 text-sm text-red-700">{loadErr}</p>}
      {!fields && !loadErr && <p className="mt-3 text-sm text-gray-500">Loading…</p>}
      {fields && (
        <>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-gray-500">
                  <th className="border-b px-2 py-1.5">Field</th>
                  <th className="border-b px-2 py-1.5">Value</th>
                  <th className="border-b px-2 py-1.5">What it means</th>
                  <th className="border-b px-2 py-1.5">Used by</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f) => {
                  const blank = !(values[f.field_key] || "").trim();
                  return (
                    <tr key={f.field_key} data-field-row={f.field_key} data-blank={blank ? "1" : "0"}>
                      <td className="border-b px-2 py-1.5 align-top">
                        {f.label}{" "}
                        {blank && <span className="ml-1 inline-block rounded-full bg-red-100 px-2 text-[11px] font-bold text-red-800">Blank</span>}
                      </td>
                      <td className="border-b px-2 py-1.5 align-top">
                        <input
                          aria-label={f.label}
                          data-field-value={f.field_key}
                          className="w-full min-w-[9rem] rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                          value={values[f.field_key] ?? ""}
                          placeholder={(f.help || "").split(": ")[1] || ""}
                          onChange={(e) => setValues((v) => ({ ...v, [f.field_key]: e.target.value }))}
                        />
                      </td>
                      <td className="border-b px-2 py-1.5 align-top text-gray-500">{(f.help || "").split(": ")[0]}</td>
                      <td className="border-b px-2 py-1.5 align-top">{usedByWords(f.used_by)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {adding && (
            <div data-field-add-form className="mt-3 grid gap-2 rounded-md border p-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-gray-600">Field name
                <input data-field-new="label" className="mt-1 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm font-normal" value={fresh.label}
                  onChange={(e) => setFresh((x) => ({ ...x, label: e.target.value }))} placeholder="Fuel surcharge" />
              </label>
              <label className="text-xs font-semibold text-gray-600">Value
                <input data-field-new="value" className="mt-1 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm font-normal" value={fresh.value}
                  onChange={(e) => setFresh((x) => ({ ...x, value: e.target.value }))} />
              </label>
              <label className="text-xs font-semibold text-gray-600">What it means
                <input data-field-new="help" className="mt-1 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm font-normal" value={fresh.help}
                  onChange={(e) => setFresh((x) => ({ ...x, help: e.target.value }))} />
              </label>
              <div className="flex gap-2 sm:col-span-3">
                <button type="button" data-field-add-save disabled={saving} onClick={() => void add()} className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40">Add field</button>
                <button type="button" onClick={() => setAdding(false)} className="rounded-md border px-3 py-1.5 text-sm">Cancel</button>
              </div>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {!adding && <button type="button" data-field-add className="rounded-md border px-3 py-1.5 text-sm font-medium" onClick={() => setAdding(true)}>+ Add a field</button>}
            <button type="button" data-field-save-all disabled={saving || !changed.length} onClick={() => void save()}
              className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40">
              {saving ? "Saving…" : changed.length ? `Save ${changed.length} change${changed.length === 1 ? "" : "s"}` : "Saved"}
            </button>
            {say && <span role="status" data-field-say className="text-xs text-gray-600">{say}</span>}
          </div>
        </>
      )}
    </section>
  );
}

export default ProposalFieldsCard;
