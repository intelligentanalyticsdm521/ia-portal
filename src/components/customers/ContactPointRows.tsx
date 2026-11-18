// ContactPointRows — labeled emails or phones, more than one (scope 3.1, approved Question 2).
// Each row: a label and the value. The first row is the main one and is marked "Main";
// it is what every send and invoice uses (LUMEN copies it to the old columns).
import { PhoneInput } from "../PhoneInput";
import { MAX_POINT_ROWS, type PointRow } from "../../lib/customers/addCustomerModel";

export const addInputCls = "w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[13px] font-normal text-slate-900";
export const addLabelCls = "flex min-w-0 flex-col gap-1 text-[11.5px] font-semibold text-slate-500";
export const addGroupHeadCls = "flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-500";

export function ContactPointRows({
  kind, noun, rows, labels, onChange, accent, firstInputTour, testid,
}: {
  /** "mixed" = a row on the business itself: a phone or an email, by its label. */
  kind: "email" | "phone" | "mixed";
  /** The word in "+ Add another …". */
  noun: string;
  rows: PointRow[];
  labels: readonly string[];
  onChange: (rows: PointRow[]) => void;
  accent: string;
  firstInputTour?: string;
  testid: string;
}) {
  const set = (i: number, patch: Partial<PointRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const nextLabel = () => labels.find((l) => !rows.some((r) => r.label === l)) ?? labels[labels.length - 1];
  return (
    <div className="flex flex-col gap-1.5" data-testid={testid}>
      {rows.map((r, i) => {
        const asPhone = kind === "phone" || (kind === "mixed" && /phone/i.test(r.label));
        return (
          <div key={i} className="grid items-center gap-1.5" style={{ gridTemplateColumns: "118px minmax(0,1fr) auto" }}>
            <select aria-label={`${noun} label`} className={addInputCls} value={r.label} onChange={(e) => set(i, { label: e.target.value })}>
              {labels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            {asPhone ? (
              <PhoneInput aria-label={r.label} className={addInputCls} value={r.value} onChange={(v) => set(i, { value: v })}
                data-tour={i === 0 ? firstInputTour : undefined} />
            ) : (
              <input aria-label={r.label} type={kind === "email" ? "email" : "text"} className={addInputCls} value={r.value}
                onChange={(e) => set(i, { value: e.target.value })} data-tour={i === 0 ? firstInputTour : undefined}
                name={kind === "email" && i === 0 ? "email" : undefined}
                placeholder={kind === "email" ? "name@company.com" : undefined} />
            )}
            {i === 0 ? (
              <span className="whitespace-nowrap text-[11px] font-bold text-emerald-700">Main</span>
            ) : (
              <button type="button" title="Remove" aria-label={`Remove this ${noun}`} className="px-1 text-[15px] text-slate-500 hover:text-slate-800"
                onClick={() => onChange(rows.filter((_, j) => j !== i))}>&times;</button>
            )}
          </div>
        );
      })}
      {rows.length < MAX_POINT_ROWS && (
        <div>
          <button type="button" className="text-[12.5px] font-semibold underline" style={{ color: accent }}
            data-testid={`${testid}-add`} onClick={() => onChange([...rows, { label: nextLabel(), value: "" }])}>
            + Add another {noun}
          </button>
        </div>
      )}
    </div>
  );
}
