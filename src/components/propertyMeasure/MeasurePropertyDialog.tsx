/**
 * components/propertyMeasure/MeasurePropertyDialog.tsx — "Measure the property"
 * (SPARK Sales Authority; Brandon, 22 Oct 2026).
 *
 * Opened from a proposal (the builder's bar) and from a deal card. The business
 * types the property's address and picks it; the map shows it from above with
 * the shapes the free sources already know (OpenStreetMap, Microsoft's
 * footprints, the county's lot line); the county's facts sit beside the map
 * where the county publishes them free (52 Iowa counties on 31 Oct 2026; oliver-api lib/propertyMeasure). Each shape is
 * kept or deleted, adjusted on the map, named, and priced from the business's
 * catalog or a typed rate with its pricing type (per push, per inch, per
 * season...). Drawn shapes measure the same way: an area in square feet and
 * acres, a line in linear feet.
 *
 * "Save measurements" keeps them on the deal and the address (oliver-api
 * oliver.property_measure), so next season's quote uses them in one click
 * ("Use these"). "Add to the proposal" (from a proposal) puts one priced line
 * per kept shape where the author is, and the measured map as an exhibit.
 *
 * Without the plan (any Pro plan since 3 Nov 2026) the dialog shows the plan card, not an error.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Map as MapIcon, PenLine, Spline, Maximize2, Trash2 } from "lucide-react";
import { IadmModal } from "../IadmModal";
import FeatureLocked from "../FeatureLocked";
import { useOliverApi } from "../../hooks/useOliverApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  PRICING_TYPES, UNITS, defaultUnit, lineForShape, measureGeometry, measureWords, quantityIn,
  type Geometry, type LngLat, type MeasuredLine, type MeasuredShape, type Unit,
} from "../../lib/propertyMeasure/geometry";
import { boxMiddle, fitZoom, type TileSource } from "../../lib/propertyMeasure/mercator";
import { uniquePlaces } from "../../lib/propertyMeasure/places";
import { MeasureMap, colourOf, type DrawMode } from "./MeasureMap";
import { composeExhibit } from "./exhibit";
import { PROPERTY_MEASURE_KEY, useSalesFeature } from "./useSalesFeature";
import { unitsLine } from "./unitsLine";
import type { CatalogOffering } from "../oliver/ProposalCatalogPicker";

interface Place { label: string; display_name: string; lat: number; lon: number; county: string | null; state: string | null; city?: string | null }
interface MapCfg { provider: "esri" | "mapbox" | "osm"; token: string | null; attribution: string; note: string | null }
interface Lookups { allowance: number; used_this_month: number; left_this_month: number; pack_left: number }
interface Facts {
  county: string; parcel_number: string | null; address: string | null; lot_sq_ft: number | null; lot_acres: number | null;
  lot_size_from: string | null; property_class: string | null; assessed_total: number | null; assessment_year: number | null;
  last_deeded: string | null; building_sq_ft: number | null; year_built: number | null; not_available_note?: string;
  assessor_url?: string; source_name: string; notice?: string;
  /** At a condominium building: how many unit parcels share the lot line (oliver-api counts them); the figures are one unit's. */
  unit_count?: number | null;
}
interface SavedRow { measure_id: string; address: string; shape_count: number; updated_at: string; deal_id: number | null; has_exhibit: boolean }

export interface MeasureResult {
  measureId: string | null;
  address: string;
  lines: MeasuredLine[];
  exhibit: string | null;
}

export const KIND_LABELS: Record<string, string> = {
  parking: "Parking lot", sidewalk: "Sidewalk", lawn: "Lawn", roof: "Roof", driveway: "Drive", parcel: "Lot line", other: "Other",
};

const SOURCE_WORDS: Record<string, string> = { osm: "OpenStreetMap", microsoft: "Microsoft footprints", county: "County", drawn: "Drawn", saved: "Saved" };

function rows<T>(r: any): T[] { return Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : []; }
/** useOliverApi strips oliver-api's { data } envelope already (lib/oliverApi.ts); read either shape. */
const body = (r: any) => (r && typeof r === "object" && !Array.isArray(r) && "data" in r ? r.data : r);
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const rateWords = (n: number | null) => (n === null ? "" : n < 1 ? `$${n}` : money(n));

/** A shape as the dialog holds it: pricing filled in, deleted shapes start out of the quote. */
function withDefaults(s: MeasuredShape, keep: boolean): MeasuredShape {
  return {
    ...s,
    kept: s.kept === undefined ? keep : s.kept,
    pricing: s.pricing || { unit: defaultUnit(s.geometry), rate: null, pricing_type: "once", per: 1, offering_id: null, price_id: null },
  };
}

export function MeasurePropertyDialog(props: {
  onClose: () => void;
  /** The deal the measurement belongs to (deal card, or a proposal made from one). */
  deal?: { dealId: number; contactId?: string | null; title?: string | null } | null;
  proposalId?: string | null;
  /** The address to start from (the proposal's location, the deal's person). */
  startAddress?: string | null;
  offerings?: CatalogOffering[];
  /** From a proposal: put the lines (and the picture) on it. Absent on a deal card. */
  onAdd?: (r: MeasureResult) => void;
  onSaved?: (message: string) => void;
}) {
  const gate = useSalesFeature(PROPERTY_MEASURE_KEY);
  if (gate.locked) {
    return (
      <IadmModal open onClose={props.onClose} product="spark" eyebrow="Property Maps" title="Measure the property" size="info" z={70}>
        <FeatureLocked name="Measure the property" requiredPlan={gate.needs} accent="#EF6C33"
          description="Type the address, see it from above with the parking lot, sidewalks, lawn and roof already outlined, adjust them, and every shape becomes a priced line on your quote: square feet, acres or linear feet.">
          <div style={{ height: 420, background: "#1f2937", borderRadius: 8 }} />
        </FeatureLocked>
      </IadmModal>
    );
  }
  return <MeasureBody {...props} />;
}

function MeasureBody({ onClose, deal, proposalId, startAddress, offerings: given, onAdd, onSaved }: Parameters<typeof MeasurePropertyDialog>[0]) {
  const api = useOliverApi();
  // From a deal card nobody hands the catalog in: read it here (a business without OLIVER has none, and types rates).
  const [ownOfferings, setOwnOfferings] = useState<CatalogOffering[]>([]);
  useEffect(() => {
    if (given) return;
    api.get<any>("/catalog/offerings?include_prices=1").then((r) => setOwnOfferings(rows<CatalogOffering>(r))).catch(() => setOwnOfferings([]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const offerings = given || ownOfferings;
  const [cfg, setCfg] = useState<MapCfg | null>(null);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [query, setQuery] = useState(startAddress || "");
  const [places, setPlaces] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [facts, setFacts] = useState<Facts | null>(null);
  const [countyKey, setCountyKey] = useState<string | null>(null);
  const [shapes, setShapes] = useState<MeasuredShape[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState<DrawMode>("none");
  const [view, setView] = useState<{ center: LngLat; zoom: number }>({ center: [-93.6091, 41.5868], zoom: 15 });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedRow[]>([]);
  const [measureId, setMeasureId] = useState<string | null>(null);
  const [withExhibit, setWithExhibit] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const tiles: TileSource = useMemo(() => ({ provider: cfg?.provider || "osm", token: cfg?.token || null, attribution: cfg?.attribution || "© OpenStreetMap contributors" }), [cfg]);

  useEffect(() => {
    api.get<any>("/property-measure/config").then((r) => { const d = body(r); setCfg(d.map); setLookups(d.lookups); }).catch((e) => setError(apiErrorMessage(e)));
    if (deal?.dealId) api.get<any>(`/property-measure?deal_id=${deal.dealId}`).then((r) => setSaved(rows<SavedRow>(r))).catch(() => undefined);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fitTo = useCallback((list: MeasuredShape[], fallback?: LngLat) => {
    const pts = list.filter((s) => s.kept !== false).flatMap((s) => (s.geometry.type === "Polygon" ? s.geometry.coordinates[0] : s.geometry.coordinates));
    const mid = boxMiddle(pts) || fallback;
    if (!mid) return;
    setView({ center: mid, zoom: pts.length ? Math.min(19, fitZoom(pts, 760, 480, 30)) : 18 });
  }, []);

  async function find() {
    setError(null); setPlaces([]);
    if (query.trim().length < 4) { setError("Type the property's street address and city."); return; }
    setBusy("find");
    try {
      const r = await api.get<any>(`/property-measure/geocode?q=${encodeURIComponent(query.trim())}`);
      const list = uniquePlaces(rows<Place>(r));
      setPlaces(list);
      if (!list.length) setError("No place matched that address. Check the street number and city.");
      // The address's saved measurements, so last season's are one click away.
      api.get<any>(`/property-measure?address=${encodeURIComponent(query.trim())}`).then((x) => {
        const more = rows<SavedRow>(x);
        setSaved((prev) => [...prev, ...more.filter((m) => !prev.some((p) => p.measure_id === m.measure_id))]);
      }).catch(() => undefined);
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  }

  async function pick(p: Place) {
    setPlace(p); setPlaces([]); setError(null); setShapes([]); setFacts(null); setNotes([]); setSelectedId(null); setMeasureId(null);
    setView({ center: [p.lon, p.lat], zoom: 18 });
    setBusy("look");
    try {
      const r = await api.post<any>("/property-measure/look", { lat: p.lat, lon: p.lon, county: p.county, state: p.state, radius_m: 150 });
      const d = body(r) || {};
      setFacts(d.facts || null);
      setCountyKey(d.county_key || null);
      setNotes(d.notes || []);
      // The lot line and the shapes on the lot start kept (not a drive stub under 50 ft); the neighbours' start out of the quote.
      const list: MeasuredShape[] = (d.shapes || []).map((s: MeasuredShape) => withDefaults(s, s.kind === "parcel" ? true : s.on_lot === true && !(s.measure?.kind === "length" && s.measure.linear_ft < 50)));
      const anyOnLot = list.some((s) => s.kind !== "parcel" && s.kept);
      // No county line to tell what is on the lot: keep what sits within ~60 m of the point instead.
      const near = (s: MeasuredShape) => {
        const pts = s.geometry.type === "Polygon" ? s.geometry.coordinates[0] : s.geometry.coordinates;
        return pts.some(([x, y]) => Math.abs(x - p.lon) < 0.0008 && Math.abs(y - p.lat) < 0.0006);
      };
      const finalList = anyOnLot || d.facts ? list : list.map((s) => ({ ...s, kept: near(s) }));
      setShapes(finalList);
      fitTo(finalList, [p.lon, p.lat]);
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  }

  async function useSaved(id: string) {
    setBusy("saved"); setError(null);
    try {
      const r = await api.get<any>(`/property-measure/${id}`);
      const m = body(r);
      setPlace({ label: m.address, display_name: m.address, lat: m.lat, lon: m.lon, county: null, state: null });
      setQuery(m.address);
      setFacts(m.parcel || null);
      setCountyKey(m.county_key || null);
      const list = (m.shapes || []).map((s: MeasuredShape) => withDefaults(s, true));
      setShapes(list);
      setMeasureId(m.measure_id);
      setNotes([]);
      fitTo(list, [m.lon, m.lat]);
      setNotice(`Using the measurements saved ${new Date(m.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}. Change anything and save again.`);
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  }

  const patchShape = (id: string, patch: Partial<MeasuredShape>) => setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const patchPricing = (id: string, patch: Partial<NonNullable<MeasuredShape["pricing"]>>) =>
    setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, pricing: { ...(s.pricing as any), ...patch } } : s)));

  function onDrawn(g: Geometry) {
    const n = shapes.filter((s) => s.source === "drawn").length + 1;
    const isLine = g.type === "LineString";
    const s = withDefaults({ id: `drawn:${Date.now()}`, name: isLine ? "Sidewalks" : `Area ${n}`, kind: isLine ? "sidewalk" : "other", source: "drawn", kept: true, geometry: g }, true);
    setShapes((prev) => [...prev, s]);
    setSelectedId(s.id);
    setDrawMode("none");
  }

  const kept = shapes.filter((s) => s.kept !== false && s.kind !== "parcel");
  const lines = kept.map(lineForShape).filter(Boolean) as MeasuredLine[];
  const unpriced = kept.filter((s) => s.pricing?.rate === null || s.pricing?.rate === undefined);

  async function saveMeasurements(): Promise<string | null> {
    if (!place) { setError("Pick the property's address first."); return null; }
    const payload = {
      address: place.label || query, lat: place.lat, lon: place.lon, county_key: countyKey, parcel: facts,
      shapes: shapes.filter((s) => s.kept !== false), deal_id: deal?.dealId ?? null, contact_id: deal?.contactId ?? null, proposal_id: proposalId ?? null,
    };
    if (!payload.shapes.length) { setError("Keep or draw at least one shape before saving."); return null; }
    const r = measureId ? await api.patch<any>(`/property-measure/${measureId}`, payload) : await api.post<any>("/property-measure", payload);
    const id = measureId || body(r)?.measure_id || null;
    setMeasureId(id);
    return id;
  }

  async function onSave() {
    setBusy("save"); setError(null);
    try {
      const id = await saveMeasurements();
      if (!id) return;
      let pic: string | null = null;
      try { pic = await composeExhibit({ tiles, shapes: shapes.filter((s) => s.kept !== false), address: place!.label }); } catch { pic = null; }
      if (pic) await api.put(`/property-measure/${id}/exhibit`, { image: pic }).catch(() => undefined);
      const msg = `Saved ${kept.length} measurement${kept.length === 1 ? "" : "s"} for ${place!.label}${deal ? " on this deal" : ""}. Next season's quote can use them in one click.`;
      setNotice(msg);
      onSaved?.(msg);
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  }

  async function onAddToProposal() {
    if (!onAdd) return;
    if (!lines.length) { setError("Keep or draw at least one shape to add."); return; }
    setBusy("add"); setError(null);
    try {
      const id = await saveMeasurements();
      let pic: string | null = null;
      if (withExhibit) {
        pic = await composeExhibit({ tiles, shapes: shapes.filter((s) => s.kept !== false), address: place!.label });
        if (id) await api.put(`/property-measure/${id}/exhibit`, { image: pic }).catch(() => undefined);
      }
      onAdd({ measureId: id, address: place!.label, lines, exhibit: pic });
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  }

  const footer = (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="text-[11px] text-slate-500" data-lookups-line>
        {lookups
          ? `Property lookups this month: ${lookups.used_this_month} of ${lookups.allowance} used${lookups.pack_left ? `, ${lookups.pack_left} bought` : ""}. Everything on this screen is free and does not count.`
          : "Everything on this screen is free and does not count against your property lookups."}
      </div>
      <div className="flex items-center gap-2">
        {onAdd && (
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <input type="checkbox" checked={withExhibit} onChange={(e) => setWithExhibit(e.target.checked)} data-with-exhibit />
            Add the measured map as an exhibit
          </label>
        )}
        <button type="button" className="spark-btn spark-btn-secondary" onClick={onClose} data-measure-close>Close</button>
        <button type="button" className="spark-btn spark-btn-secondary" disabled={!place || !kept.length || !!busy} onClick={() => void onSave()} data-save-measurements>
          {busy === "save" ? "Saving…" : "Save measurements"}
        </button>
        {onAdd && (
          <button type="button" className="spark-btn spark-btn-primary" disabled={!lines.length || !!busy} onClick={() => void onAddToProposal()} data-add-measurements>
            {busy === "add" ? "Adding…" : `Add ${lines.length} line${lines.length === 1 ? "" : "s"} to the proposal`}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow="Property Maps" title="Measure the property"
      subtitle={deal?.title ? `For ${deal.title}` : undefined} size="report" z={70} footer={footer}>
      <div className="flex flex-col gap-3" data-measure-dialog>
        <div className="flex flex-wrap items-center gap-2">
          <input className="spark-field-input" style={{ flex: "1 1 360px" }} value={query} onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") void find(); }}
            placeholder="The property's address, e.g. 3800 Merle Hay Rd, Des Moines, IA" data-measure-address aria-label="Property address" />
          <button type="button" className="spark-btn spark-btn-primary" onClick={() => void find()} disabled={!!busy} data-measure-find>
            {busy === "find" ? "Finding…" : "Find the property"}
          </button>
        </div>
        {places.length > 0 && (
          <div className="rounded-md border border-slate-200 bg-white" data-measure-places>
            {places.map((p, i) => (
              <button key={i} type="button" onClick={() => void pick(p)} className="block w-full px-3 py-2 text-left text-sm hover:bg-emerald-50" data-measure-place={i}>
                <span className="font-medium text-slate-900">{p.label}</span>
                <span className="ml-2 text-xs text-slate-500">{p.county ? `${p.county}, ` : ""}{p.state || ""}</span>
              </button>
            ))}
          </div>
        )}
        {saved.length > 0 && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900" data-measure-saved>
            <div className="font-semibold">Measured before</div>
            {saved.map((m) => (
              <div key={m.measure_id} className="mt-1 flex items-center justify-between gap-2">
                <span>{m.address} · {m.shape_count} shape{m.shape_count === 1 ? "" : "s"} · {new Date(m.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                <button type="button" className="rounded bg-white px-2 py-0.5 font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100" onClick={() => void useSaved(m.measure_id)} data-use-saved={m.measure_id}>
                  Use these
                </button>
              </div>
            ))}
          </div>
        )}
        {error && <p className="text-sm text-rose-700" role="alert" data-measure-error>{error}</p>}
        {notice && <p className="text-sm text-emerald-700" data-measure-notice>{notice}</p>}

        <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr) 400px" }}>
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button type="button" className={`spark-btn ${drawMode === "polygon" ? "spark-btn-primary" : "spark-btn-secondary"}`} disabled={!place} onClick={() => setDrawMode(drawMode === "polygon" ? "none" : "polygon")} data-draw-area>
                <PenLine className="mr-1 inline h-3.5 w-3.5" /> Draw an area
              </button>
              <button type="button" className={`spark-btn ${drawMode === "line" ? "spark-btn-primary" : "spark-btn-secondary"}`} disabled={!place} onClick={() => setDrawMode(drawMode === "line" ? "none" : "line")} data-draw-line>
                <Spline className="mr-1 inline h-3.5 w-3.5" /> Draw a line
              </button>
              <button type="button" className="spark-btn spark-btn-secondary" disabled={!shapes.length} onClick={() => fitTo(shapes)} data-fit-map>
                <Maximize2 className="mr-1 inline h-3.5 w-3.5" /> Fit the kept shapes
              </button>
              {busy === "look" && <span className="text-xs text-slate-500">Looking up the property…</span>}
            </div>
            {cfg?.note && <p className="mb-2 text-[11px] text-amber-700" data-map-note>{cfg.note}</p>}
            {place ? (
              <MeasureMap tiles={tiles} center={view.center} zoom={view.zoom} shapes={shapes} selectedId={selectedId}
                onSelect={setSelectedId} onChangeGeometry={(id, g) => patchShape(id, { geometry: g })}
                drawMode={drawMode} onDrawn={onDrawn} onCancelDraw={() => setDrawMode("none")} height={480} />
            ) : (
              <div className="flex h-[480px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
                <MapIcon className="mr-2 h-5 w-5" /> Find the property to see it from above.
              </div>
            )}
            {notes.length > 0 && <ul className="mt-2 list-disc pl-5 text-[11px] text-slate-500" data-measure-notes>{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
          </div>

          <div className="flex max-h-[600px] flex-col gap-3 overflow-y-auto pr-1">
            {place && busy !== "look" && <FactsCard facts={facts} />}
            {place && (
              <div data-shape-list>
                <div className="mb-1 flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Shapes ({kept.length} in the quote)</div>
                  {shapes.some((s) => s.kept === false) && <span className="text-[11px] text-slate-400">Ticked = in the quote</span>}
                </div>
                {shapes.length === 0 && busy !== "look" && <p className="text-xs text-slate-500">Nothing outlined here yet. Draw the areas and lines you price.</p>}
                {[...shapes].sort((a, b) => Number(b.kept !== false) - Number(a.kept !== false)).map((s) => (
                  <ShapeRow key={s.id} s={s} selected={s.id === selectedId} offerings={offerings}
                    onSelect={() => setSelectedId(s.id)} onPatch={(pt) => patchShape(s.id, pt)} onPricing={(pt) => patchPricing(s.id, pt)}
                    onRemove={s.source === "drawn" ? () => setShapes((prev) => prev.filter((x) => x.id !== s.id)) : undefined} />
                ))}
              </div>
            )}
            {lines.length > 0 && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs" data-measure-lines>
                <div className="mb-1 font-semibold text-slate-700">The lines this makes</div>
                {lines.map((l, i) => (
                  <div key={i} className="flex justify-between gap-2 py-0.5">
                    <span className="truncate">{l.name}{l.cadence ? ` (${l.cadence})` : ""}</span>
                    <span className="whitespace-nowrap font-mono">{l.quantity.toLocaleString("en-US")} × {rateWords(l.unit_price)} = {money(Math.round(l.quantity * l.unit_price * 100) / 100)}</span>
                  </div>
                ))}
                {unpriced.length > 0 && <div className="mt-1 text-amber-700">{unpriced.length} without a rate yet: they go on at $0 until you type one.</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </IadmModal>
  );
}

function FactsCard({ facts }: { facts: Facts | null }) {
  if (!facts) {
    return <div className="rounded-md border border-slate-200 p-2 text-xs text-slate-500" data-county-facts="none">No county facts for this address. We read the county's own records where the county publishes them free, and this county is not covered yet.</div>;
  }
  // D-MEASURE-CONDO-UNITS: a condominium's county figures are one unit's; the line says so above them.
  const units = unitsLine(facts);
  const row = (k: string, v: string | null) => (v ? <div className="flex justify-between gap-2"><span className="text-slate-500">{k}</span><span className="text-right font-medium text-slate-900">{v}</span></div> : null);
  return (
    <div className="rounded-md border border-slate-200 p-2 text-xs" data-county-facts={facts.county}>
      <div className="mb-1 font-semibold text-slate-700">{facts.county}</div>
      {units && <p className="mb-1 rounded bg-amber-50 px-1.5 py-1 text-[11px] font-medium text-amber-800" data-county-units={facts.unit_count}>{units}</p>}
      {row("Parcel", facts.parcel_number)}
      {row("Address on record", facts.address)}
      {row("Lot size", facts.lot_sq_ft ? `${facts.lot_sq_ft.toLocaleString("en-US")} sq ft (${facts.lot_acres?.toLocaleString("en-US")} acres)` : null)}
      {row("Property class", facts.property_class)}
      {row(`Assessed value${facts.assessment_year ? ` (${facts.assessment_year})` : ""}`, facts.assessed_total ? money(facts.assessed_total).replace(/\.00$/, "") : null)}
      {row("Last sold or deeded", facts.last_deeded)}
      {row("Building sq ft", facts.building_sq_ft ? facts.building_sq_ft.toLocaleString("en-US") : null)}
      {row("Year built", facts.year_built ? String(facts.year_built) : null)}
      {facts.not_available_note && (
        <p className="mt-1 text-[11px] text-slate-500">
          {facts.not_available_note}{" "}
          {facts.assessor_url && <a href={facts.assessor_url} target="_blank" rel="noreferrer" className="text-emerald-700 underline">Open the Assessor's site</a>}
        </p>
      )}
      <p className="mt-1 text-[10px] text-slate-400">From {facts.source_name}{facts.lot_size_from ? `; lot size from ${facts.lot_size_from}` : ""}. {facts.notice || ""}</p>
    </div>
  );
}

function ShapeRow({ s, selected, offerings, onSelect, onPatch, onPricing, onRemove }: {
  s: MeasuredShape; selected: boolean; offerings: CatalogOffering[];
  onSelect: () => void; onPatch: (p: Partial<MeasuredShape>) => void;
  onPricing: (p: Partial<NonNullable<MeasuredShape["pricing"]>>) => void; onRemove?: () => void;
}) {
  const m = measureGeometry(s.geometry);
  const pr = s.pricing!;
  const units = (Object.keys(UNITS) as Unit[]).filter((u) => quantityIn(s.geometry, u) !== null);
  const line = lineForShape(s);
  const priced = offerings.flatMap((o) => (o.prices || []).map((p) => ({ o, p })));
  const pickedKey = pr.price_id ? `${pr.offering_id}|${pr.price_id}` : "";
  return (
    <div className={`mb-1.5 rounded-md border p-2 text-xs ${selected ? "border-emerald-400 bg-emerald-50/50" : "border-slate-200 bg-white"} ${s.kept === false ? "opacity-60" : ""}`}
      onClick={onSelect} data-shape-row={s.id} data-shape-kind={s.kind}>
      <div className="flex items-center gap-2">
        <input type="checkbox" checked={s.kept !== false} onChange={(e) => onPatch({ kept: e.target.checked })} onClick={(e) => e.stopPropagation()}
          title={s.kept !== false ? "In the quote (untick to leave it out)" : "Not in the quote (tick to keep it)"} data-shape-kept />
        <span className="inline-block h-3 w-3 flex-shrink-0 rounded-sm" style={{ background: colourOf(s.kind) }} />
        <input className="min-w-0 flex-1 rounded border border-slate-200 px-1.5 py-0.5 text-xs" value={s.name} onChange={(e) => onPatch({ name: e.target.value })} aria-label="Shape name" data-shape-name />
        <select className="rounded border border-slate-200 px-1 py-0.5 text-xs" value={s.kind} onChange={(e) => onPatch({ kind: e.target.value })} aria-label="What it is" data-shape-kind-select>
          {Object.entries(KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {onRemove && <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }} title="Delete this drawn shape" aria-label="Delete this drawn shape" data-shape-delete><Trash2 className="h-3.5 w-3.5 text-slate-400 hover:text-rose-600" /></button>}
      </div>
      <div className="mt-1 flex items-center justify-between text-slate-600">
        <span data-shape-measure>{measureWords(m)}</span>
        <span className="text-[10px] text-slate-400">{SOURCE_WORDS[s.source] || s.source}</span>
      </div>
      {s.kept !== false && s.kind !== "parcel" && (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5" onClick={(e) => e.stopPropagation()}>
          {priced.length > 0 && (
            <select className="col-span-2 rounded border border-slate-200 px-1 py-0.5" value={pickedKey} aria-label="From your catalog" data-shape-catalog
              onChange={(e) => {
                const hit = priced.find(({ o, p }) => `${o.offering_id}|${p.price_id}` === e.target.value);
                if (!hit) { onPricing({ offering_id: null, price_id: null }); return; }
                onPricing({ offering_id: hit.o.offering_id, price_id: hit.p.price_id, rate: Number(hit.p.unit_amount) || 0 });
              }}>
              <option value="">A typed rate (not from the catalog)</option>
              {priced.map(({ o, p }) => <option key={p.price_id} value={`${o.offering_id}|${p.price_id}`}>{o.name}{p.label ? ` — ${p.label}` : ""} (${Number(p.unit_amount || 0).toLocaleString("en-US")})</option>)}
            </select>
          )}
          <label className="flex items-center gap-1">
            <span className="text-slate-500">$</span>
            <input type="number" step="any" min={0} className="w-full rounded border border-slate-200 px-1 py-0.5" value={pr.rate ?? ""} placeholder="Rate"
              onChange={(e) => onPricing({ rate: e.target.value === "" ? null : Number(e.target.value) })} aria-label="Rate" data-shape-rate />
          </label>
          <select className="rounded border border-slate-200 px-1 py-0.5" value={`${pr.per}|${pr.unit}`} aria-label="Per" data-shape-unit
            onChange={(e) => { const [per, unit] = e.target.value.split("|"); onPricing({ per: Number(per), unit: unit as Unit }); }}>
            {units.flatMap((u) => (u === "acres" ? [1] : [1, 1000]).map((per) => (
              <option key={`${per}|${u}`} value={`${per}|${u}`}>per {per === 1 ? UNITS[u].replace(/s$/, "") : `1,000 ${UNITS[u]}`}</option>
            )))}
          </select>
          <select className="col-span-2 rounded border border-slate-200 px-1 py-0.5" value={pr.pricing_type} aria-label="Pricing type" data-shape-pricing-type
            onChange={(e) => onPricing({ pricing_type: e.target.value })}>
            {Object.entries(PRICING_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          {line && (
            <div className="col-span-2 text-right font-mono text-slate-700" data-shape-line>
              {line.quantity.toLocaleString("en-US")} × {rateWords(line.unit_price)} = {money(Math.round(line.quantity * line.unit_price * 100) / 100)}{line.cadence ? ` ${line.cadence}` : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MeasurePropertyDialog;
