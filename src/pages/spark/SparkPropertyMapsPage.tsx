// SparkPropertyMapsPage: CRM & Marketing > Sales > Property Maps (Brandon
// approved the mockup 3 Nov 2026: MOCKUP_PROPERTY_MAPS_2026-11-03.html, screen
// 1; catalog key spark_sales_property_measure, SPARK Pro since 6 Nov 2026, migration 115).
//
// Every saved map for the business: the property, the customer or deal it is
// for, what was measured, the quote or proposal it is used in and when it was
// measured, with Open and (not in a quote yet) Start a quote. On top: saved
// maps, how many are in a quote or proposal, and this month's paid property
// lookups of the allowance, with the business's own month of maps (maps run,
// satellite tiles, street map tiles). Find and "Not in a quote yet" filter the
// list; + Map a property opens Map a property (PropertyMapEditor).
//
// ?map=new opens Map a property; ?map=<id> opens that map. What the deal card
// or a row hands over (the deal, the person, the proposal) travels in the
// router's state, never in the address bar.
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkStatStrip } from "../../components/spark/SparkStatStrip";
// PBP-44 (28 Nov 2026): the list is the shared table, so a phone gets one card per map (the "What was
// measured" column was about 65 px wide at 390, and Measured / Actions sat off the right edge).
import { DataTable, Pager, usePhonePaging, type Column } from "../../components/oliver/ui";
import { PropertyMapEditor } from "../../components/propertyMeasure/PropertyMapEditor";
import {
  PROPERTY_MAPS_ROUTE, PROPERTY_MAPS_WORDS as W, addressLines, customerOrDeal, lookupsWords, mapMonthWords,
  mapsListPath, measuredOn, measuredWords, usedInWords, type LookupsAnswer, type MapPreset, type MapsRow,
} from "../../lib/propertyMeasure/propertyMaps";

interface ListAnswer { rows: MapsRow[]; counts: { saved: number; in_proposal: number }; more: boolean }
const body = (r: any) => (r && typeof r === "object" && !Array.isArray(r) && "data" in r ? r.data : r);

export function SparkPropertyMapsPage() {
  const { search, state } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const map = params.get("map");
  const nav = (state || {}) as { preset?: MapPreset; startProposal?: boolean };
  const [notice, setNotice] = useState<string | null>(null);

  // Map a property and the list open at the top. The page scrolls inside
  // <main>, which keeps the scroll of the page before it: from a deal card low
  // on Deals, Map a property opened 387px down with Step 1 out of sight
  // (clicked on the dev copy, 3 Nov 2026).
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.querySelector("main")?.scrollTo?.({ top: 0 });
    window.scrollTo?.(0, 0);
  }, [map]);

  if (map) {
    return (
      <PropertyMapEditor
        key={map}
        preset={nav.preset || {}}
        startMeasureId={map === "new" ? null : map}
        startProposal={!!nav.startProposal}
        onBack={() => navigate(PROPERTY_MAPS_ROUTE)}
        onNotice={setNotice}
      />
    );
  }
  return <PropertyMapsList notice={notice} />;
}

function PropertyMapsList({ notice }: { notice: string | null }) {
  const oliver = useOliverApi();
  const navigate = useNavigate();
  const [find, setFind] = useState("");
  const [unquoted, setUnquoted] = useState(false);
  const [answer, setAnswer] = useState<ListAnswer | null>(null);
  const [usage, setUsage] = useState<LookupsAnswer | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const get = oliver.get;
  const load = useCallback(async (offset = 0) => {
    if (!oliver.ready) return;
    if (!offset) setLoading(true);
    setError(null);
    try {
      const d = body(await get<any>(mapsListPath({ find, unquoted, offset }))) as ListAnswer;
      setAnswer((prev) => (offset && prev ? { ...d, rows: [...prev.rows, ...d.rows] } : d));
    } catch (e) { setError(e); } finally { setLoading(false); }
  }, [get, oliver.ready, find, unquoted]);
  useEffect(() => { const t = setTimeout(() => void load(0), find ? 250 : 0); return () => clearTimeout(t); }, [load, find]);
  useEffect(() => {
    if (!oliver.ready) return;
    get<any>("/property-measure/usage").then((r) => setUsage(body(r))).catch(() => setUsage(null));
  }, [get, oliver.ready]);

  const open = (r: MapsRow, startProposal = false) => navigate(`${PROPERTY_MAPS_ROUTE}?map=${encodeURIComponent(r.measure_id)}`, {
    state: {
      startProposal,
      preset: {
        deal: r.deal_id ? { dealId: r.deal_id, title: r.deal_title, personName: null } : null,
        contact: r.contact_id ? { contactId: r.contact_id, name: r.contact_name || "" } : null,
        proposal: r.proposal_id ? { proposalId: r.proposal_id, title: r.proposal_title || r.proposal_number || "Proposal" } : null,
      } satisfies MapPreset,
    },
  });

  const month = mapMonthWords(usage);
  const shown = answer?.rows || [];
  // The six columns of 28 Nov 2026, unchanged; on a phone: the property is the card's title, the next
  // four are label / value lines, and Open / Start a quote sit full width at the foot (PBP-44).
  const mapColumns: Column<MapsRow>[] = [
    { key: "property", header: W.head[0], phone: "title", render: (r) => { const [line1, line2] = addressLines(r.address); return <div><div className="font-medium text-slate-900">{line1}</div>{line2 && <div className="text-[11px] font-normal text-slate-500">{line2}</div>}</div>; } },
    { key: "who", header: W.head[1], render: (r) => <span className="text-slate-700">{customerOrDeal(r) || "-"}</span> },
    { key: "measured", header: W.head[2], phone: "line", render: (r) => <span className="text-slate-700">{measuredWords(r) || "-"}</span> },
    { key: "used", header: W.head[3], phone: "line", render: (r) => <span className={r.proposal_id ? "text-slate-700" : "text-amber-700"}>{usedInWords(r)}</span> },
    { key: "on", header: W.head[4], phone: "line", render: (r) => <span className="whitespace-nowrap text-slate-600">{measuredOn(r.updated_at)}</span> },
    {
      key: "actions", header: W.head[5], phone: "full",
      render: (r) => (
        <span className="whitespace-nowrap">
          <button type="button" className="font-semibold text-emerald-700 hover:underline max-md:min-h-[44px]" onClick={() => open(r)} data-property-map-open={r.measure_id}>{W.open}</button>
          {!r.proposal_id && (
            <>
              <span className="mx-1 text-slate-300">·</span>
              <button type="button" className="font-semibold text-emerald-700 hover:underline max-md:min-h-[44px]" onClick={() => open(r, true)} data-property-map-start-quote={r.measure_id}>{W.startQuote}</button>
            </>
          )}
        </span>
      ),
    },
  ];

  // D-PHONE390-PROPERTYMAPS (29 Nov 2026): 9.5 screens of cards at 390. A phone pages the loaded maps ten at a time
  // with the shared Pager (a new search or filter starts at the first page; Show more still loads the next batch).
  const mapsPage = usePhonePaging(shown, mapColumns, null, `${find}|${unquoted}`);

  return (
    <SparkPageShell
      title={W.title}
      subtitle={W.subtitle}
      actions={
        <button onClick={() => navigate(`${PROPERTY_MAPS_ROUTE}?map=new`)} className="spark-btn spark-btn-accent" data-new-property-map>
          <Plus className="h-3.5 w-3.5" /> {W.newMap}
        </button>
      }
      stats={
        <div data-property-maps-counts>
          <SparkStatStrip dataTour="property-maps-counts" stats={[
            { label: W.savedMaps, value: answer ? answer.counts.saved : "-" },
            { label: W.inProposal, value: answer ? answer.counts.in_proposal : "-" },
            { label: W.paidLookups, value: lookupsWords(usage) },
          ]} />
          {month && <p className="mt-1 text-[11px] text-slate-500" data-property-maps-month>{month}</p>}
        </div>
      }
      filters={
        <div className="flex flex-wrap items-center gap-2" data-property-maps-filters>
          <input className="spark-field-input" style={{ minWidth: "min(280px, 100%)" }} value={find} onChange={(e) => setFind(e.target.value)}
            placeholder={W.findPlaceholder} aria-label={W.find} data-property-maps-find />
          <label className="flex items-center gap-1.5 text-xs text-slate-700">
            <input type="checkbox" checked={unquoted} onChange={(e) => setUnquoted(e.target.checked)} data-property-maps-unquoted />
            {W.notInQuote}
          </label>
        </div>
      }
      loading={loading}
      error={error}
    >
      {notice && <div className="mb-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status">{notice}</div>}
      <div data-property-maps-list>
        {shown.length === 0 ? (
          <div className="spark-mini-card"><p className="py-6 text-center text-sm text-slate-500">{find || unquoted ? W.emptyFiltered : W.empty}</p></div>
        ) : (
          <DataTable
            rows={mapsPage.rows}
            {...mapsPage.tableSort}
            columns={mapColumns}
            rowKey={(r) => String(r.measure_id)}
            rowAttrs={(r) => ({ "data-property-map-row": String(r.measure_id) })}
          />
        )}
      </div>
      {mapsPage.isPhone && shown.length > 0 && <Pager {...mapsPage.pager} prevTitle="The maps before these" nextTitle="The next maps" testId="property-maps-pager" />}
      {answer?.more && (
        <div className="mt-2 text-center">
          <button type="button" className="spark-btn spark-btn-secondary" onClick={() => void load(shown.length)} data-property-maps-more>{W.showMore}</button>
        </div>
      )}
    </SparkPageShell>
  );
}

export default SparkPropertyMapsPage;
