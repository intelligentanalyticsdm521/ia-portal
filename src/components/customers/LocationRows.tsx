// LocationRows — "How many locations? One location | Several locations" and a card per
// location (scope 3.1): Location name, Street, City, State, ZIP; in every card
// "Contact at this location: Same as the main contact | Someone else" (someone else is
// saved as a person with the role Site at that location); in OLIVER, "Gate code and
// access notes". "+ Add another location" and "Paste a list of addresses" for several.
import { useState } from "react";
import { PhoneInput } from "../PhoneInput";
import { addInputCls, addLabelCls, addGroupHeadCls } from "./ContactPointRows";
import {
  emptyLocation, parseAddressList, addPastedLocations,
  type AddCustomerState, type AddressBoxes, type LocationBoxes, type LocationMode,
} from "../../lib/customers/addCustomerModel";

/** Street, City, State, ZIP on one row (two rows on a phone): the mockup's address row. */
export function AddressRow({ value, onChange, testid, readOnly = false }: {
  value: AddressBoxes; onChange: (next: AddressBoxes) => void; testid: string;
  /** Shown, not typed: "Same as the billing address" prints the billing address here (the mockup). */
  readOnly?: boolean;
}) {
  const box = (key: keyof AddressBoxes, placeholder: string) => (
    <input className={`${addInputCls}${readOnly ? " bg-slate-100 text-slate-600" : ""}`} placeholder={placeholder} aria-label={placeholder} value={value[key]}
      readOnly={readOnly} tabIndex={readOnly ? -1 : undefined}
      onChange={(e) => onChange({ ...value, [key]: e.target.value })} />
  );
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-[2fr_1.2fr_.6fr_.8fr]" data-testid={testid}>
      {box("street", "Street")}{box("city", "City")}{box("state", "State")}{box("zip", "ZIP")}
    </div>
  );
}

/** Two cards side by side, one chosen: "Who is this?" and "How many locations?". */
export function ChoiceCards<T extends string>({ value, options, onChange, accent, accentBg, testid }: {
  value: T; options: { value: T; title: string; line: string; tour?: string }[];
  onChange: (v: T) => void; accent: string; accentBg: string; testid: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2" data-testid={testid}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" aria-pressed={on} data-tour={o.tour} data-testid={`${testid}-${o.value}`}
            className="rounded-[10px] border-[1.5px] px-3 py-2 text-left" onClick={() => onChange(o.value)}
            style={{ borderColor: on ? accent : "#CBD5E1", background: on ? accentBg : "#fff" }}>
            <b className="block text-[13.5px] text-slate-900">{o.title}</b>
            <span className="text-[12px] text-slate-500">{o.line}</span>
          </button>
        );
      })}
    </div>
  );
}

function LocationCard({ loc, index, count, oliver, sameAsBilling, billing, onChange, onRemove }: {
  loc: LocationBoxes; index: number; count: number; oliver: boolean; sameAsBilling: boolean;
  /** The billing address, printed (not typed) when "Same as the billing address" is ticked. */
  billing?: AddressBoxes;
  onChange: (next: LocationBoxes) => void; onRemove: () => void;
}) {
  const c = loc.contact;
  const setC = (patch: Partial<LocationBoxes["contact"]>) => onChange({ ...loc, contact: { ...c, ...patch } });
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-slate-300 bg-slate-50 p-2.5" data-testid={`add-location-${index}`}>
      <div className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-slate-900">
        <span>Location {index + 1}</span>
        {count > 1 && <button type="button" className="text-[12.5px] font-semibold text-slate-600 underline" onClick={onRemove}>Remove</button>}
      </div>
      <label className={addLabelCls}>Location name
        <input className={addInputCls} placeholder="North lot" value={loc.name} onChange={(e) => onChange({ ...loc, name: e.target.value })} />
      </label>
      {sameAsBilling
        ? <AddressRow testid={`add-location-${index}-address`} readOnly value={billing ?? loc} onChange={() => undefined} />
        : <AddressRow testid={`add-location-${index}-address`} value={loc} onChange={(a) => onChange({ ...loc, ...a })} />}
      <div className="flex flex-col gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white p-2">
        <div className={addGroupHeadCls}><span>Contact at this location</span></div>
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-slate-800">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="radio" name={`add-loc-contact-${index}`} checked={!loc.own} onChange={() => onChange({ ...loc, own: false })} /> Same as the main contact
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="radio" name={`add-loc-contact-${index}`} checked={loc.own} onChange={() => onChange({ ...loc, own: true })} /> Someone else
          </label>
        </div>
        {loc.own && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className={addLabelCls}>First name<input className={addInputCls} value={c.first} onChange={(e) => setC({ first: e.target.value })} /></label>
              <label className={addLabelCls}>Last name<input className={addInputCls} value={c.last} onChange={(e) => setC({ last: e.target.value })} /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className={addLabelCls}>Email<input type="email" className={addInputCls} value={c.email} onChange={(e) => setC({ email: e.target.value })} /></label>
              <label className={addLabelCls}>Phone<PhoneInput className={addInputCls} value={c.phone} onChange={(v) => setC({ phone: v })} /></label>
            </div>
            <label className={addLabelCls}>Title<input className={addInputCls} placeholder="Site manager" value={c.title} onChange={(e) => setC({ title: e.target.value })} /></label>
            <div className="text-[12px] text-slate-500">Saved as a person with the role Site at this location. Hears about work here. Never sees the balance.</div>
          </>
        )}
      </div>
      {oliver && (
        <details className="rounded-[10px] border border-slate-200 bg-white px-2.5 py-2">
          <summary className="cursor-pointer text-[12.5px] font-bold text-slate-900">Gate code and access notes</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className={addLabelCls}>Gate code<input className={addInputCls} value={loc.gateCode} onChange={(e) => onChange({ ...loc, gateCode: e.target.value })} /></label>
            <label className={addLabelCls}>Access notes<input className={addInputCls} placeholder="Use the east drive" value={loc.accessNotes} onChange={(e) => onChange({ ...loc, accessNotes: e.target.value })} /></label>
          </div>
        </details>
      )}
    </div>
  );
}

export function LocationRows({ state, onChange, oliver, accent, accentBg }: {
  state: AddCustomerState; onChange: (patch: Partial<AddCustomerState>) => void; oliver: boolean; accent: string; accentBg: string;
}) {
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const locs = state.locations.length ? state.locations : [emptyLocation("Main")];
  const setLoc = (i: number, next: LocationBoxes) => onChange({ locations: locs.map((l, j) => (j === i ? next : l)) });
  const pasted = parseAddressList(pasteText);
  return (
    <div className="flex flex-col gap-2" data-testid="add-locations">
      <div className={addGroupHeadCls}><span>How many locations?</span></div>
      <ChoiceCards<LocationMode> testid="add-location-mode" value={state.mode} accent={accent} accentBg={accentBg}
        onChange={(mode) => onChange({ mode })}
        options={[
          { value: "single", title: "One location", line: "Work happens at one address.", tour: "add-locations-one" },
          { value: "multi", title: "Several locations", line: "Enter each one and give it a name.", tour: "add-locations-several" },
        ]} />
      {state.mode === "single" ? (
        <>
          <label className="flex items-center gap-2 text-[12.5px] text-slate-800">
            <input type="checkbox" data-testid="add-same-as-billing" checked={state.sameAsBilling} onChange={(e) => onChange({ sameAsBilling: e.target.checked })} /> Same as the billing address
          </label>
          <LocationCard loc={locs[0]} index={0} count={1} oliver={oliver} sameAsBilling={state.sameAsBilling} billing={state.billing}
            onChange={(next) => setLoc(0, next)} onRemove={() => undefined} />
        </>
      ) : (
        <>
          {locs.map((l, i) => (
            <LocationCard key={i} loc={l} index={i} count={locs.length} oliver={oliver} sameAsBilling={false}
              onChange={(next) => setLoc(i, next)} onRemove={() => onChange({ locations: locs.filter((_, j) => j !== i) })} />
          ))}
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" data-testid="add-another-location" className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-800"
              onClick={() => onChange({ locations: [...locs, emptyLocation()] })}>+ Add another location</button>
            <button type="button" data-testid="add-paste-locations" className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-800"
              onClick={() => setPasteOpen((v) => !v)}>Paste a list of addresses</button>
          </div>
          {pasteOpen && (
            <div className="flex flex-col gap-1.5 rounded-[10px] border border-slate-300 bg-white p-2.5" data-testid="add-paste-box">
              <div className="text-[12px] text-slate-500">One address per line: street, city, state ZIP. Put a name and a colon first to name it (North lot: 1200 NW 86th St, Clive, IA 50325); without one the name is the street.</div>
              <textarea className={addInputCls} rows={4} value={pasteText} onChange={(e) => setPasteText(e.target.value)} aria-label="Addresses, one per line" />
              <div className="flex flex-wrap items-center gap-2.5">
                <button type="button" data-testid="add-paste-apply" disabled={!pasted.length}
                  className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-50" style={{ background: accent }}
                  onClick={() => { onChange({ locations: addPastedLocations(locs, pasted) }); setPasteText(""); setPasteOpen(false); }}>
                  {pasted.length === 1 ? "Add 1 location" : `Add ${pasted.length} locations`}
                </button>
                <button type="button" className="text-[12px] font-semibold text-slate-600 underline" onClick={() => { setPasteOpen(false); setPasteText(""); }}>Cancel</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
