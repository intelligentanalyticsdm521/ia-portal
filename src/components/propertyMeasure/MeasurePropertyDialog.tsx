/**
 * components/propertyMeasure/MeasurePropertyDialog.tsx: Property Maps in a box
 * (first "Measure the property", SPARK Sales Authority, 22 Oct 2026; named
 * Property Maps by Brandon, 3 Nov 2026).
 *
 * Opened from the proposal builder's Property Maps widget. It is the same tool
 * as CRM & Marketing > Sales > Property Maps > Map a property: the body is
 * MeasureWorkspace's (useMeasureWork and its three steps), only the frame
 * differs. "Save measurements" keeps the map on the deal, the person, the
 * proposal and the address (oliver-api oliver.property_measure), so next
 * season's quote uses it in one click ("Use these"). "Add to the proposal" puts
 * one priced line per kept shape where the author is, and the labeled picture.
 *
 * Without the plan (SPARK Pro since 6 Nov 2026; any Pro plan from 3 Nov) the box shows the plan card, not an error.
 */
import { IadmModal } from "../IadmModal";
import FeatureLocked from "../FeatureLocked";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useAppState } from "../../app/AppState";
import { pricingModeOf, PROPERTY_MAPS_WORDS as PW } from "../../lib/propertyMeasure/propertyMaps";
import { PROPERTY_MEASURE_KEY, useSalesFeature } from "./useSalesFeature";
import type { CatalogOffering } from "../oliver/ProposalCatalogPicker";
import { AddressStep, MapStep, PriceStep, lookupsLine, useMeasureWork, type MeasureResult } from "./MeasureWorkspace";
import { brandColor } from "../../config/brand";

export type { MeasureResult } from "./MeasureWorkspace";
export { KIND_LABELS } from "./MeasureWorkspace";

export function MeasurePropertyDialog(props: {
  onClose: () => void;
  /** The deal the measurement belongs to (deal card, or a proposal made from one). */
  deal?: { dealId: number; contactId?: string | null; title?: string | null } | null;
  proposalId?: string | null;
  /** The address to start from (the proposal's location, the deal's person). */
  startAddress?: string | null;
  /** A saved map to open at once (a map added from Property Maps). */
  startMeasureId?: string | null;
  offerings?: CatalogOffering[];
  /** From a proposal: put the lines (and the picture) on it. */
  onAdd?: (r: MeasureResult) => void;
  onSaved?: (message: string) => void;
}) {
  const gate = useSalesFeature(PROPERTY_MEASURE_KEY);
  if (gate.locked) {
    return (
      <IadmModal open onClose={props.onClose} product="spark" eyebrow="Property Maps" title={PW.mapTitle} size="info" z={70}>
        <FeatureLocked name="Property Maps" requiredPlan={gate.needs} accent={brandColor("#EF6C33")}
          description="Type the address, see it from above with the parking lot, sidewalks, lawn and roof already outlined, adjust them, and every shape becomes a priced line on your quote: square feet, acres or linear feet.">
          <div style={{ height: 420, background: "#1f2937", borderRadius: 8 }} />
        </FeatureLocked>
      </IadmModal>
    );
  }
  return <MeasureBody {...props} />;
}

function MeasureBody({ onClose, deal, proposalId, startAddress, startMeasureId, offerings, onAdd, onSaved }: Parameters<typeof MeasurePropertyDialog>[0]) {
  const api = useOliverApi();
  const { ownedProducts } = useAppState();
  const w = useMeasureWork({ api, deal, proposalId, startAddress, startMeasureId, offerings, mode: pricingModeOf(ownedProducts) });

  async function onSave() {
    const id = await w.save();
    if (id) onSaved?.(`Saved ${w.kept.length} measurement${w.kept.length === 1 ? "" : "s"} for ${w.place?.label || "this property"}${deal ? " on this deal" : ""}.`);
  }
  async function onAddToProposal() {
    if (!onAdd) return;
    const r = await w.result();
    if (r) onAdd(r);
  }

  const footer = (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="text-[11px] text-slate-500" data-lookups-line>{lookupsLine(w.lookups)}</div>
      <div className="flex items-center gap-2">
        {onAdd && (
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <input type="checkbox" checked={w.withExhibit} onChange={(e) => w.setWithExhibit(e.target.checked)} data-with-exhibit />
            {PW.pictureBox}
          </label>
        )}
        <button type="button" className="spark-btn spark-btn-secondary" onClick={onClose} data-measure-close>Close</button>
        <button type="button" className="spark-btn spark-btn-secondary" disabled={!w.place || !w.kept.length || !!w.busy} onClick={() => void onSave()} data-save-measurements>
          {w.busy === "save" ? "Saving…" : "Save measurements"}
        </button>
        {onAdd && (
          <button type="button" className="spark-btn spark-btn-primary" disabled={!w.lines.length || !!w.busy} onClick={() => void onAddToProposal()} data-add-measurements>
            {w.busy === "add" ? "Adding…" : `Add ${w.lines.length} line${w.lines.length === 1 ? "" : "s"} to the proposal`}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow="Property Maps" title={PW.mapTitle}
      subtitle={deal?.title ? `For ${deal.title}` : undefined} size="report" z={70} footer={footer}>
      <div className="flex flex-col gap-3" data-measure-dialog>
        <AddressStep w={w} />
        <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr) 400px" }}>
          <MapStep w={w} />
          <PriceStep w={w} />
        </div>
      </div>
    </IadmModal>
  );
}

export default MeasurePropertyDialog;
