/**
 * components/propertyMeasure/MeasureWorkspace.tsx: the body of Property Maps
 * (first "Measure the property", SPARK Sales Authority, 22 Oct 2026; its own
 * tool since Brandon approved the Property Maps mockup, 3 Nov 2026).
 *
 * ONE tool, two frames. The proposal builder's Property Maps widget opens it in
 * a box (MeasurePropertyDialog); CRM & Marketing > Sales > Property Maps > Map
 * a property, and the deal card's Measure, open it as a page
 * (PropertyMapEditor). Both hold the same state (useMeasureWork) and draw the
 * same three steps:
 *
 *   Step 1  the address: type it, Find the property, pick it; maps saved before
 *           at that address or on the deal come back with Use these;
 *   Step 2  the property from above with the shapes the free sources already
 *           know (OpenStreetMap, Microsoft's footprints, the county's lot line):
 *           keep, delete, adjust, or Draw an area / Draw a line. Before a
 *           property is found the map says where to start and the draw buttons
 *           wait (D-MEASURE-START-UNCLEAR, the walk's step 13);
 *   Step 3  with OLIVER each shape picks a product from Products & Services and
 *           the price fills in; without OLIVER it returns the specs (each
 *           shape's size and the picture), a typed rate optional.
 *
 * The county's facts sit in Step 3 where the county publishes them free. Every
 * map tile the session loads is counted once and reported once when the
 * session ends (lib/propertyMeasure/tileCounter.ts: Esri's satellite pictures
 * are free up to 2,000,000 tiles a month across all businesses).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Map as MapIcon, PenLine, Spline, Maximize2, Trash2 } from "lucide-react";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  PRICING_TYPES, UNITS, defaultUnit, lineForShape, measureGeometry, measureWords, quantityIn,
  type Geometry, type LngLat, type MeasuredLine, type MeasuredShape, type Unit,
} from "../../lib/propertyMeasure/geometry";
import { boxMiddle, fitZoom, type TileSource } from "../../lib/propertyMeasure/mercator";
import { uniquePlaces } from "../../lib/propertyMeasure/places";
import { createTileCounter, tileProviderOf, TILE_REPORT_PATH } from "../../lib/propertyMeasure/tileCounter";
import { PROPERTY_MAPS_WORDS as PW, type PricingMode } from "../../lib/propertyMeasure/propertyMaps";
import { MeasureMap, colourOf, type DrawMode } from "./MeasureMap";
import { composeExhibit } from "./exhibit";
import { proposalPicture } from "./measuredNodes";
import { unitsLine } from "./unitsLine";
import type { CatalogOffering } from "../oliver/ProposalCatalogPicker";

export interface Place { label: string; display_name: string; lat: number; lon: number; county: string | null; state: string | null; city?: string | null }
interface MapCfg { provider: "esri" | "mapbox" | "osm"; token: string | null; attribution: string; note: string | null }
export interface Lookups { allowance: number; used_this_month: number; left_this_month: number; pack_left: number }
export interface Facts {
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

/** What the map is attached to (all optional; saved on the measurement). */
export interface Attach { contactId: string | null; dealId: number | null; proposalId: string | null }

export const KIND_LABELS: Record<string, string> = {
  parking: "Parking lot", sidewalk: "Sidewalk", lawn: "Lawn", roof: "Roof", driveway: "Drive", parcel: "Lot line", other: "Other",
};

const SOURCE_WORDS: Record<string, string> = { osm: "OpenStreetMap", microsoft: "Microsoft footprints", county: "County", drawn: "Drawn", saved: "Saved" };

function rows<T>(r: any): T[] { return Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : []; }
/** useOliverApi strips oliver-api's { data } envelope already (lib/oliverApi.ts); read either shape. */
export const body = (r: any) => (r && typeof r === "object" && !Array.isArray(r) && "data" in r ? r.data : r);
export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const rateWords = (n: number | null) => (n === null ? "" : n < 1 ? `$${n}` : money(n));

/** A shape as the tool holds it: pricing filled in, deleted shapes start out of the quote. */
function withDefaults(s: MeasuredShape, keep: boolean): MeasuredShape {
  return {
    ...s,
    kept: s.kept === undefined ? keep : s.kept,
    pricing: s.pricing || { unit: defaultUnit(s.geometry), rate: null, pricing_type: "once", per: 1, offering_id: null, price_id: null },
  };
}

export interface MeasureApi {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  patch: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body?: unknown) => Promise<T>;
}

export interface MeasureWorkOpts {
  api: MeasureApi;
  /** The deal the map belongs to (deal card, or a proposal made from one). */
  deal?: { dealId: number; contactId?: string | null; title?: string | null } | null;
  proposalId?: string | null;
  contactId?: string | null;
  /** The address to start from (the proposal's location, the deal's person). */
  startAddress?: string | null;
  /** A saved map to open (a Property Maps row's Open). */
  startMeasureId?: string | null;
  offerings?: CatalogOffering[];
  mode: PricingMode;
}

export function useMeasureWork(o: MeasureWorkOpts) {
  const { api } = o;
  const apiRef = useRef(api);
  apiRef.current = api;
  // A deal card or the Sales page hands no catalog in: read it here (a business without OLIVER has none, and types rates).
  const [ownOfferings, setOwnOfferings] = useState<CatalogOffering[]>([]);
  useEffect(() => {
    if (o.offerings) return;
    api.get<any>("/catalog/offerings?include_prices=1").then((r) => setOwnOfferings(rows<CatalogOffering>(r))).catch(() => setOwnOfferings([]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const offerings = o.offerings || ownOfferings;
  const [cfg, setCfg] = useState<MapCfg | null>(null);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [query, setQuery] = useState(o.startAddress || "");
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
  const [attach, setAttach] = useState<Attach>({
    contactId: o.contactId ?? o.deal?.contactId ?? null,
    dealId: o.deal?.dealId ?? null,
    proposalId: o.proposalId ?? null,
  });

  const tiles: TileSource = useMemo(() => ({ provider: cfg?.provider || "osm", token: cfg?.token || null, attribution: cfg?.attribution || "© OpenStreetMap contributors" }), [cfg]);

  // COST TRACKING: every tile this session loads, once; ONE report when the session ends.
  const counter = useRef(createTileCounter());
  const tilesRef = useRef(tiles);
  tilesRef.current = tiles;
  const countTile = useCallback((key: string) => counter.current.loaded(tileProviderOf(tilesRef.current), key), []);
  useEffect(() => {
    const flush = () => {
      const report = counter.current.take();
      if (report) void apiRef.current.post(TILE_REPORT_PATH, report).catch(() => undefined);
    };
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, []);

  const fitTo = useCallback((list: MeasuredShape[], fallback?: LngLat) => {
    const pts = list.filter((s) => s.kept !== false).flatMap((s) => (s.geometry.type === "Polygon" ? s.geometry.coordinates[0] : s.geometry.coordinates));
    const mid = boxMiddle(pts) || fallback;
    if (!mid) return;
    setView({ center: mid, zoom: pts.length ? Math.min(19, fitZoom(pts, 760, 480, 30)) : 18 });
  }, []);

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
      // An opened map keeps what it is attached to, unless this frame picked something already.
      setAttach((a) => ({
        contactId: a.contactId ?? m.contact_id ?? null,
        dealId: a.dealId ?? m.deal_id ?? null,
        proposalId: a.proposalId ?? m.proposal_id ?? null,
      }));
      fitTo(list, [m.lon, m.lat]);
      setNotice(`Using the measurements saved ${new Date(m.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}. Change anything and save again.`);
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  }

  useEffect(() => {
    api.get<any>("/property-measure/config").then((r) => { const d = body(r); setCfg(d.map); setLookups(d.lookups); }).catch((e) => setError(apiErrorMessage(e)));
    if (o.deal?.dealId) api.get<any>(`/property-measure?deal_id=${o.deal.dealId}`).then((r) => setSaved(rows<SavedRow>(r))).catch(() => undefined);
    if (o.startMeasureId) void useSaved(o.startMeasureId);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  const patchShape = (id: string, patch: Partial<MeasuredShape>) => setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const patchPricing = (id: string, patch: Partial<NonNullable<MeasuredShape["pricing"]>>) =>
    setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, pricing: { ...(s.pricing as any), ...patch } } : s)));
  const removeShape = (id: string) => setShapes((prev) => prev.filter((x) => x.id !== id));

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

  /** Save (or change) the map with what it is attached to. `over` changes the attachment for this save. */
  async function saveMeasurements(over: Partial<Attach> = {}): Promise<string | null> {
    if (!place) { setError("Pick the property's address first."); return null; }
    const a = { ...attach, ...over };
    const payload = {
      address: place.label || query, lat: place.lat, lon: place.lon, county_key: countyKey, parcel: facts,
      shapes: shapes.filter((s) => s.kept !== false), deal_id: a.dealId ?? null, contact_id: a.contactId ?? null, proposal_id: a.proposalId ?? null,
    };
    if (!payload.shapes.length) { setError("Keep or draw at least one shape before saving."); return null; }
    const r = measureId ? await api.patch<any>(`/property-measure/${measureId}`, payload) : await api.post<any>("/property-measure", payload);
    const id = measureId || body(r)?.measure_id || null;
    setMeasureId(id);
    if (Object.keys(over).length) setAttach(a);
    return id;
  }

  /** The labeled picture of the kept shapes (its tiles counted with the map's). */
  async function picture(): Promise<string | null> {
    try { return await composeExhibit({ tiles, shapes: shapes.filter((s) => s.kept !== false), address: place!.label, onTile: countTile }); }
    catch { return null; }
  }

  /** Save, with the picture kept on the map. Returns the map's id. */
  async function save(over: Partial<Attach> = {}): Promise<string | null> {
    setBusy("save"); setError(null);
    try {
      const id = await saveMeasurements(over);
      if (!id) return null;
      const pic = await picture();
      if (pic) await api.put(`/property-measure/${id}/exhibit`, { image: pic }).catch(() => undefined);
      setNotice(`Saved ${kept.length} measurement${kept.length === 1 ? "" : "s"} for ${place!.label}${attach.dealId ? " on this deal" : ""}. Next season's quote can use them in one click.`);
      return id;
    } catch (e) { setError(apiErrorMessage(e)); return null; } finally { setBusy(null); }
  }

  /** Save and hand back the lines and (when ticked) the picture, for a proposal. */
  async function result(over: Partial<Attach> = {}): Promise<MeasureResult | null> {
    if (!lines.length) { setError("Keep or draw at least one shape to add."); return null; }
    setBusy("add"); setError(null);
    try {
      const id = await saveMeasurements(over);
      let pic: string | null = null;
      if (withExhibit) {
        pic = await composeExhibit({ tiles, shapes: shapes.filter((s) => s.kept !== false), address: place!.label, onTile: countTile });
        // The proposal takes the picture by its stored address (D-PROPERTY-MAPS-DOC-OVER-1MB);
        // when it could not be stored, the picture itself, once.
        if (id) pic = proposalPicture(await api.put(`/property-measure/${id}/exhibit`, { image: pic, for_proposal: true }).catch(() => undefined), pic);
      }
      return { measureId: id, address: place!.label, lines, exhibit: pic };
    } catch (e) { setError(apiErrorMessage(e)); return null; } finally { setBusy(null); }
  }

  return {
    mode: o.mode, offerings, cfg, lookups, tiles, countTile,
    query, setQuery, places, place, facts, shapes, setShapes, notes, selectedId, setSelectedId,
    drawMode, setDrawMode, view, busy, error, setError, saved, measureId, withExhibit, setWithExhibit,
    notice, setNotice, attach, setAttach, kept, lines, unpriced,
    find, pick, useSaved, fitTo, patchShape, patchPricing, removeShape, onDrawn,
    saveMeasurements, save, result, picture,
  };
}

export type MeasureWork = ReturnType<typeof useMeasureWork>;

/* ── Step 1: the address ─────────────────────────────────────────────── */
export function AddressStep({ w }: { w: MeasureWork }) {
  return (
    <div className="flex flex-col gap-2" data-measure-step="address">
      <div className="flex flex-wrap items-center gap-2">
        <input className="spark-field-input" style={{ flex: "1 1 320px" }} value={w.query} onChange={(e) => w.setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void w.find(); }}
          placeholder="The property's address, for example your street address, city and state" data-measure-address aria-label="Property address" />
        <button type="button" className="spark-btn spark-btn-primary" onClick={() => void w.find()} disabled={!!w.busy} data-measure-find>
          {w.busy === "find" ? "Finding…" : "Find the property"}
        </button>
      </div>
      {w.places.length > 0 && (
        <div className="rounded-md border border-slate-200 bg-white" data-measure-places>
          {w.places.map((p, i) => (
            <button key={i} type="button" onClick={() => void w.pick(p)} className="block w-full px-3 py-2 text-left text-sm hover:bg-emerald-50" data-measure-place={i}>
              <span className="font-medium text-slate-900">{p.label}</span>
              <span className="ml-2 text-xs text-slate-500">{p.county ? `${p.county}, ` : ""}{p.state || ""}</span>
            </button>
          ))}
        </div>
      )}
      {w.saved.length > 0 && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900" data-measure-saved>
          <div className="font-semibold">Measured before</div>
          {w.saved.map((m) => (
            <div key={m.measure_id} className="mt-1 flex items-center justify-between gap-2">
              <span>{m.address} · {m.shape_count} shape{m.shape_count === 1 ? "" : "s"} · {new Date(m.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
              <button type="button" className="rounded bg-white px-2 py-0.5 font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100" onClick={() => void w.useSaved(m.measure_id)} data-use-saved={m.measure_id}>
                Use these
              </button>
            </div>
          ))}
        </div>
      )}
      {w.error && <p className="text-sm text-rose-700" role="alert" data-measure-error>{w.error}</p>}
      {w.notice && <p className="text-sm text-emerald-700" data-measure-notice>{w.notice}</p>}
    </div>
  );
}

/* ── Step 2: the shapes on the map ───────────────────────────────────── */
export function MapStep({ w, height = 480 }: { w: MeasureWork; height?: number }) {
  // Before a property is found the draw buttons wait, and say why (D-MEASURE-START-UNCLEAR).
  const waitTitle = w.place ? undefined : PW.findFirst;
  return (
    <div data-measure-step="map">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button type="button" className={`spark-btn ${w.drawMode === "polygon" ? "spark-btn-primary" : "spark-btn-secondary"}`} disabled={!w.place} title={waitTitle}
          onClick={() => w.setDrawMode(w.drawMode === "polygon" ? "none" : "polygon")} data-draw-area>
          <PenLine className="mr-1 inline h-3.5 w-3.5" /> Draw an area
        </button>
        <button type="button" className={`spark-btn ${w.drawMode === "line" ? "spark-btn-primary" : "spark-btn-secondary"}`} disabled={!w.place} title={waitTitle}
          onClick={() => w.setDrawMode(w.drawMode === "line" ? "none" : "line")} data-draw-line>
          <Spline className="mr-1 inline h-3.5 w-3.5" /> Draw a line
        </button>
        <button type="button" className="spark-btn spark-btn-secondary" disabled={!w.shapes.length} onClick={() => w.fitTo(w.shapes)} data-fit-map>
          <Maximize2 className="mr-1 inline h-3.5 w-3.5" /> Fit the kept shapes
        </button>
        {w.busy === "look" && <span className="text-xs text-slate-500">Looking up the property…</span>}
      </div>
      {w.cfg?.note && <p className="mb-2 text-[11px] text-amber-700" data-map-note>{w.cfg.note}</p>}
      {w.place ? (
        <MeasureMap tiles={w.tiles} center={w.view.center} zoom={w.view.zoom} shapes={w.shapes} selectedId={w.selectedId}
          onSelect={w.setSelectedId} onChangeGeometry={(id, g) => w.patchShape(id, { geometry: g })}
          drawMode={w.drawMode} onDrawn={w.onDrawn} onCancelDraw={() => w.setDrawMode("none")} height={height} onTileLoad={w.countTile} />
      ) : (
        <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 text-center text-sm font-medium text-slate-600"
          style={{ height }} data-measure-start>
          <MapIcon className="mr-2 h-5 w-5 flex-shrink-0" /> {PW.startHere}
        </div>
      )}
      {w.notes.length > 0 && <ul className="mt-2 list-disc pl-5 text-[11px] text-slate-500" data-measure-notes>{w.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
    </div>
  );
}

/* ── Step 3: price each shape (with OLIVER) or the specs (without) ───── */
export function PriceStep({ w, maxHeight = 600 }: { w: MeasureWork; maxHeight?: number }) {
  const specs = w.mode === "specs";
  return (
    <div className="flex flex-col gap-3 overflow-y-auto pr-1" style={{ maxHeight }} data-measure-step="price" data-pricing-mode={w.mode}>
      {w.place && w.busy !== "look" && <FactsCard facts={w.facts} />}
      {w.place && (
        <div data-shape-list>
          <div className="mb-1 flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Shapes ({w.kept.length} in the quote)</div>
            {w.shapes.some((s) => s.kept === false) && <span className="text-[11px] text-slate-400">Ticked = in the quote</span>}
          </div>
          {w.shapes.length === 0 && w.busy !== "look" && <p className="text-xs text-slate-500">Nothing outlined here yet. Draw the areas and lines you price.</p>}
          {[...w.shapes].sort((a, b) => Number(b.kept !== false) - Number(a.kept !== false)).map((s) => (
            <ShapeRow key={s.id} s={s} selected={s.id === w.selectedId} offerings={specs ? [] : w.offerings}
              onSelect={() => w.setSelectedId(s.id)} onPatch={(pt) => w.patchShape(s.id, pt)} onPricing={(pt) => w.patchPricing(s.id, pt)}
              onRemove={s.source === "drawn" ? () => w.removeShape(s.id) : undefined} />
          ))}
        </div>
      )}
      {specs && w.kept.length > 0 && (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs" data-measure-specs>
          <div className="mb-1 font-semibold text-slate-700">The specs</div>
          {w.kept.map((s) => (
            <div key={s.id} className="flex justify-between gap-2 py-0.5">
              <span className="truncate">{s.name}</span>
              <span className="whitespace-nowrap font-mono">{measureWords(measureGeometry(s.geometry))}</span>
            </div>
          ))}
        </div>
      )}
      {w.lines.length > 0 && (!specs || w.lines.some((l) => l.unit_price > 0)) && (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs" data-measure-lines>
          <div className="mb-1 font-semibold text-slate-700">The lines this makes</div>
          {w.lines.map((l, i) => (
            <div key={i} className="flex justify-between gap-2 py-0.5">
              <span className="truncate">{l.name}{l.cadence ? ` (${l.cadence})` : ""}</span>
              <span className="whitespace-nowrap font-mono">{l.quantity.toLocaleString("en-US")} × {rateWords(l.unit_price)} = {money(Math.round(l.quantity * l.unit_price * 100) / 100)}</span>
            </div>
          ))}
          {!specs && w.unpriced.length > 0 && <div className="mt-1 text-amber-700">{w.unpriced.length} without a rate yet: they go on at $0 until you type one.</div>}
        </div>
      )}
      <p className="text-[11px] text-slate-500" data-pricing-note>{specs ? PW.withoutOliver : PW.withOliver}</p>
    </div>
  );
}

/** The paid lookups line under the tool. */
export function lookupsLine(lookups: Lookups | null): string {
  return lookups
    ? `Property lookups this month: ${lookups.used_this_month} of ${lookups.allowance} used${lookups.pack_left ? `, ${lookups.pack_left} bought` : ""}. Everything on this screen is free and does not count.`
    : "Everything on this screen is free and does not count against your property lookups.";
}

export function FactsCard({ facts }: { facts: Facts | null }) {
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
              {priced.map(({ o, p }) => <option key={p.price_id} value={`${o.offering_id}|${p.price_id}`}>{o.name}{p.label ? ` - ${p.label}` : ""} (${Number(p.unit_amount || 0).toLocaleString("en-US")})</option>)}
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
