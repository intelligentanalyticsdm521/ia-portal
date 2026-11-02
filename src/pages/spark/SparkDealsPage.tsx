// SparkDealsPage — SPARK Sales: the pipeline board, on real records.
//
// SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 6. One card per deal,
// each about a real person (a Lead Inbox person or a contact; nothing typed
// twice), with value, close date, win chance and owner. A card moves through
// the open stages, closes Won or Lost, and makes a proposal with OLIVER's one
// proposal builder (no OLIVER needed: signing it makes the person a Customer
// and the deal Won). The forecast strip is the open total (Essentials) and, from
// Growth, one line per rep. A business without SPARK Sales sees the page's
// lock with what to buy (SparkPageShell reads LUMEN's refusal).
//
// Words and sums: src/lib/salesBoard.ts (pure; test/sales-board.test.mjs).
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { TOUR_TARGET_EVENT, currentTourTarget, type TourTargetDetail } from "../../lib/tourTarget";
import { useLocation } from "react-router-dom";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { RowActions } from "../../components/mobile/Sheet";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
// SPARK Sales Growth (23 Oct 2026): Call and Sequence on the card, Renewal and Upsell deals from OLIVER.
import { DealOutreachDrawer, type OutreachTarget } from "../../components/spark/salesGrowth/DealOutreachDrawer";
import { AccountGrowthPanel } from "../../components/spark/salesGrowth/AccountGrowthPanel";
import { GROWTH_WORDS, growthBadge } from "../../lib/salesGrowth";
import { Phone, Mail } from "lucide-react";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkStatStrip } from "../../components/spark/SparkStatStrip";
import { SparkDrawer } from "../../components/spark/SparkDrawer";
import { ProposalBuilder } from "../../builder/proposal/ProposalBuilder";
import { MeasurePropertyDialog } from "../../components/propertyMeasure/MeasurePropertyDialog";
import { Plus, Trophy, XCircle, DollarSign, Briefcase, ArrowRight, FileText, TrendingUp, Ruler, CalendarClock, Settings2 } from "lucide-react";
// SPARK Sales Essentials on the card (23 Oct 2026): proposal tracking, "Quiet N
// days", booking links and their settings (src/lib/salesSignals.ts).
import { DealSignalChips } from "../../components/spark/sales/DealSignalChips";
import { BookingLinkDrawer } from "../../components/spark/sales/BookingLinkDrawer";
import { SalesSettingsCard } from "../../components/spark/sales/SalesSettingsCard";
// SPARK Sales Authority (23 Oct 2026): loss and win reasons, the Forecast panel,
// manager approval, the AI deal assistant and round robin (src/lib/salesAuthority.ts).
import { CloseReasonDialog } from "../../components/spark/salesAuthority/CloseReasonDialog";
import { ForecastReasonsPanel } from "../../components/spark/salesAuthority/ForecastReasonsPanel";
import { DealAssistantDialog } from "../../components/spark/salesAuthority/DealAssistantDialog";
import { AuthoritySettingsCard } from "../../components/spark/salesAuthority/AuthoritySettingsCard";
import { ApprovalsWaiting } from "../../components/spark/salesAuthority/ApprovalsWaiting";
import { Sparkles } from "lucide-react";
import { DealHistoryDialog } from "../../components/spark/salesAuthority/DealHistoryDialog";
import {
  AUTHORITY_KEYS, AUTHORITY_WORDS, asksReason, isOn, lockWords, stateOf, type AuthorityAnswer, type WaitingApproval,
} from "../../lib/salesAuthority";
import { SIGNAL_WORDS, quoteChip, quietChip, signalIds, wantsSalesSettings, type SignalsAnswer } from "../../lib/salesSignals";
import {
  SALES_WORDS, closeWords, dealsIn, forecastWords, money, openStages, personWords, proposalButtonLabel, winChanceOf,
  type Forecast, type SalesDeal, type SalesStage,
} from "../../lib/salesBoard";

interface Pipeline { id: number; name: string; is_default: boolean }
interface Person { kind: "lead" | "contact"; id: number; name: string; email?: string | null }
interface LeadRow { id: number; first_name?: string | null; last_name?: string | null; business_name?: string | null; email?: string | null; contact_id?: number | null }
interface ContactRow { id: number; first_name?: string | null; last_name?: string | null; company?: string | null; email?: string | null }
interface ProposalPerson { deal_id: number; oliver_contact_id: string | null; name: string; email: string | null; moved_to_contacts: boolean; title: string; proposal_id?: string | null }

const nameOf = (r: { first_name?: string | null; last_name?: string | null; business_name?: string | null; company?: string | null; email?: string | null }) =>
  [r.first_name, r.last_name].filter(Boolean).join(" ").trim() || r.business_name || r.company || r.email || "Unnamed";

/** The API's own sentence from a thrown error ("SPARK API 403: {...}"), else its message. */
function errorWords(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const m = /^[A-Z ]*API (\d{3}): ([\s\S]*)$/.exec(raw);
  if (m) {
    try {
      const b = JSON.parse(m[2]) as { message?: string; error?: string; details?: string };
      return b.message || b.details || b.error || raw;
    } catch { /* not JSON */ }
  }
  return raw || "That did not work. Try again in a minute.";
}

export function SparkDealsPage() {
  const { get, post, put, ready } = useSparkApi();
  const { isPhone } = useBreakpoint();
  const oliver = useOliverApi();
  const { search } = useLocation();
  const askedLead = useMemo(() => Number(new URLSearchParams(search).get("lead_id")) || null, [search]);
  // The quiet-deal alert links here with ?deal=<id>: that card is ringed.
  const askedDeal = useMemo(() => Number(new URLSearchParams(search).get("deal")) || null, [search]);

  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipelineId, setPipelineId] = useState<number | null>(null);
  const [stages, setStages] = useState<SalesStage[]>([]);
  const [deals, setDeals] = useState<SalesDeal[]>([]);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // New deal
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [peopleSearch, setPeopleSearch] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [form, setForm] = useState({ title: "", value: 0, stage_id: 0, expected_close_date: "", win_chance: "", owner_user_id: "" });
  const [formError, setFormError] = useState<string | null>(null);
  // Growth: the Call / Sequence drawer for one card.
  const [outreachFor, setOutreachFor] = useState<(OutreachTarget & { tab: "call" | "sequence" }) | null>(null);

  // A proposal from a card
  const [proposalFor, setProposalFor] = useState<ProposalPerson | null>(null);
  // Measure the property from a card (SPARK Sales Authority): saved on the deal for its proposal and next season's.
  const [measureFor, setMeasureFor] = useState<SalesDeal | null>(null);
  // Essentials: tracking + quiet days per deal, a booking link from a card, the settings, and the list view.
  const [signals, setSignals] = useState<SignalsAnswer | null>(null);
  const [bookingFor, setBookingFor] = useState<SalesDeal | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  // A Tour or Self Guided stop inside Sales settings opens it (the SPARK Sales add-on
  // walkthrough, journeys/salesAddonJourney.ts, 2 Nov 2026), the way the Lead Journey
  // box opens its rows, so the stop lights the real card. Opening it saves nothing.
  const settingsOpenRef = useRef(false);
  settingsOpenRef.current = showSettings;
  useEffect(() => {
    if (wantsSalesSettings(currentTourTarget())) setShowSettings(true);
    function onTarget(e: Event) {
      if (!wantsSalesSettings((e as CustomEvent<TourTargetDetail>).detail?.selector)) return;
      if (settingsOpenRef.current) return;
      setShowSettings(true);
      e.preventDefault(); // tells the tour something opened: measure after it draws
    }
    window.addEventListener(TOUR_TARGET_EVENT, onTarget);
    return () => window.removeEventListener(TOUR_TARGET_EVENT, onTarget);
  }, []);
  // Authority: which of its four features are on, the close-reason box, the AI
  // assistant, and the proposals waiting for this person's approval.
  const [authority, setAuthority] = useState<AuthorityAnswer | null>(null);
  const [closeFor, setCloseFor] = useState<{ deal: SalesDeal; status: "won" | "lost"; error?: string | null } | null>(null);
  const [assistantFor, setAssistantFor] = useState<{ deal: SalesDeal; kind: "summary" | "email" } | null>(null);
  const [approvals, setApprovals] = useState<WaitingApproval[]>([]);
  const [approverHere, setApproverHere] = useState(false);
  const [boardTick, setBoardTick] = useState(0);
  const [historyFor, setHistoryFor] = useState<SalesDeal | null>(null);
  const askedProposal = useMemo(() => new URLSearchParams(search).get("proposal") || null, [search]);
  const [view, setView] = useState<"board" | "list">("board");

  const loadPipelines = useCallback(async () => {
    if (!ready) return;
    try {
      const r = await get<{ data: Pipeline[] }>("/api/v1/pipelines");
      setPipelines(r.data || []);
      const def = r.data?.find((p) => p.is_default) || r.data?.[0];
      if (def && !pipelineId) setPipelineId(def.id);
      if (!r.data?.length) setLoading(false);
    } catch (err) { setError(err); setLoading(false); }
  }, [get, ready, pipelineId]);

  const loadBoard = useCallback(async () => {
    if (!ready || !pipelineId) return;
    setLoading(true); setError(null);
    try {
      const [s, d] = await Promise.all([
        get<{ data: SalesStage[] }>(`/api/v1/pipelines/${pipelineId}/stages`),
        get<{ data: SalesDeal[] }>(`/api/v1/deals?pipeline_id=${pipelineId}&limit=200`),
      ]);
      setStages(s.data || []);
      setDeals(d.data || []);
      const ids = signalIds(d.data || []);
      get<SignalsAnswer>(`/api/v1/deals/signals?ids=${ids}`).then(setSignals).catch(() => setSignals(null));
      const first = openStages(s.data || [])[0];
      if (first) setForm((f) => (f.stage_id ? f : { ...f, stage_id: first.id }));
      get<{ data: Forecast }>(`/api/v1/deals/forecast?pipeline_id=${pipelineId}`).then((f) => setForecast(f.data)).catch(() => setForecast(null));
    } catch (err) { setError(err); } finally { setLoading(false); }
  }, [get, ready, pipelineId]);

  useEffect(() => { void loadPipelines(); }, [loadPipelines]);
  useEffect(() => { void loadBoard(); }, [loadBoard]);

  // Authority: the four features' states (fail closed: only "on" works), then
  // the approvals waiting when this business requires approval.
  useEffect(() => {
    if (!ready) return;
    get<{ data: AuthorityAnswer }>("/api/v1/deals/authority").then((r) => setAuthority(r.data)).catch(() => setAuthority(null));
  }, [get, ready]);
  const loadApprovals = useCallback(async () => {
    if (!isOn(authority, AUTHORITY_KEYS.approval)) { setApprovals([]); return; }
    try {
      const r = await oliver.get<{ you_approve: boolean; waiting: WaitingApproval[] }>("/proposals/approvals");
      setApprovals(r?.waiting || []);
      setApproverHere(!!r?.you_approve);
    } catch { setApprovals([]); }
  }, [authority, oliver]);
  useEffect(() => { void loadApprovals(); }, [loadApprovals, boardTick]);

  /** Open a deal's proposal in the builder (the approval email's link, the waiting list's Open). */
  const openProposal = useCallback(async (dealId: number, proposalId: string) => {
    try {
      const r = await post<{ data: ProposalPerson }>(`/api/v1/deals/${dealId}/proposal-person`, {});
      if (!r.data?.oliver_contact_id) { setNotice("This person has no record a proposal can go to yet."); return; }
      setProposalFor({ ...r.data, proposal_id: proposalId });
    } catch (err) { setNotice(errorWords(err)); }
  }, [post]);
  useEffect(() => {
    if (!ready || !askedProposal || !askedDeal) return;
    void openProposal(askedDeal, askedProposal);
  }, [ready, askedProposal, askedDeal, openProposal]);

  // The people a deal can be about: the Lead Inbox and the contacts (searched).
  const loadPeople = useCallback(async (q: string) => {
    if (!ready) return;
    const found: Person[] = [];
    try {
      const leads = await get<{ data: LeadRow[] }>("/api/v1/leads?limit=100");
      for (const l of leads.data || []) {
        if (l.contact_id) continue;
        const name = nameOf(l);
        if (!q || name.toLowerCase().includes(q.toLowerCase()) || String(l.email || "").toLowerCase().includes(q.toLowerCase())) found.push({ kind: "lead", id: l.id, name, email: l.email });
      }
    } catch { /* the Lead Inbox is not on this plan: contacts only */ }
    try {
      const c = await get<{ data: ContactRow[] }>(`/api/v1/contacts?limit=25${q ? `&search=${encodeURIComponent(q)}` : ""}`);
      for (const x of c.data || []) found.push({ kind: "contact", id: x.id, name: nameOf(x), email: x.email });
    } catch { /* none */ }
    setPeople(found);
    return found;
  }, [get, ready]);

  useEffect(() => {
    if (!drawerOpen) return;
    const t = setTimeout(() => { void loadPeople(peopleSearch.trim()); }, peopleSearch ? 250 : 0);
    return () => clearTimeout(t);
  }, [drawerOpen, peopleSearch, loadPeople]);

  // "Make a deal" from the Lead Inbox: the drawer opens with that person chosen.
  useEffect(() => {
    if (!askedLead || !ready || !stages.length) return;
    setDrawerOpen(true);
    void loadPeople("").then((list) => {
      const hit = (list || []).find((p) => p.kind === "lead" && p.id === askedLead);
      setPerson(hit || { kind: "lead", id: askedLead, name: `Lead Inbox person #${askedLead}` });
      if (hit) setForm((f) => ({ ...f, title: f.title || `Deal for ${hit.name}` }));
    });
  }, [askedLead, ready, stages.length, loadPeople]);

  async function moveDeal(dealId: number, stageId: number) {
    try { await post(`/api/v1/deals/${dealId}/move`, { stage_id: stageId }); await loadBoard(); }
    catch (err) { setNotice(errorWords(err)); }
  }

  async function closeDeal(d: SalesDeal, status: "won" | "lost", reasons?: Record<string, string | null>) {
    // Authority: Won and Lost ask why first (a loss reason is required).
    if (!reasons && asksReason(authority)) { setCloseFor({ deal: d, status }); return; }
    const target = stages.find((s) => (status === "won" ? s.is_won : s.is_lost));
    try {
      await put(`/api/v1/deals/${d.id}`, { status, stage_id: target?.id || d.stage_id, ...(reasons || {}) });
      setCloseFor(null);
      setBoardTick((n) => n + 1);
      await loadBoard();
    } catch (err) {
      if (reasons) setCloseFor({ deal: d, status, error: errorWords(err) });
      else setNotice(errorWords(err));
    }
  }

  async function createDeal() {
    setFormError(null);
    if (!person) { setFormError(SALES_WORDS.pickPerson); return; }
    if (!pipelineId || !form.stage_id) return;
    try {
      await post("/api/v1/deals", {
        pipeline_id: pipelineId, stage_id: form.stage_id,
        ...(person.kind === "lead" ? { lead_id: person.id } : { contact_id: person.id }),
        title: form.title.trim() || undefined, value: form.value || 0,
        expected_close_date: form.expected_close_date || null,
        win_chance: form.win_chance === "" ? null : Number(form.win_chance),
        owner_user_id: form.owner_user_id.trim() || null,
      });
      setDrawerOpen(false);
      setPerson(null);
      setForm({ title: "", value: 0, stage_id: openStages(stages)[0]?.id || 0, expected_close_date: "", win_chance: "", owner_user_id: "" });
      await loadBoard();
    } catch (err) { setFormError(errorWords(err)); }
  }

  async function makeProposal(d: SalesDeal) {
    setNotice(null);
    try {
      const r = await post<{ data: ProposalPerson }>(`/api/v1/deals/${d.id}/proposal-person`, {});
      if (!r.data?.oliver_contact_id) { setNotice("This person has no record a proposal can go to yet."); return; }
      if (r.data.moved_to_contacts) setNotice(SALES_WORDS.proposalMoved);
      setProposalFor(r.data);
    } catch (err) { setNotice(errorWords(err)); }
  }

  const columns = openStages(stages);
  const totals = useMemo(() => {
    const open = deals.filter((d) => d.status === "open");
    const won = deals.filter((d) => d.status === "won");
    const lost = deals.filter((d) => d.status === "lost");
    return {
      openCount: open.length,
      openValue: open.reduce((s, d) => s + Number(d.value || 0), 0),
      wonCount: won.length,
      wonValue: won.reduce((s, d) => s + Number(d.value || 0), 0),
      lostCount: lost.length,
    };
  }, [deals]);

  return (
    <SparkPageShell
      title={SALES_WORDS.boardTitle}
      subtitle={SALES_WORDS.boardSubtitle}
      actions={
        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowSettings((v) => !v)} className="spark-btn spark-btn-secondary" data-open-sales-settings>
            <Settings2 className="h-3.5 w-3.5" /> {SIGNAL_WORDS.settingsTitle}
          </button>
          <button onClick={() => setDrawerOpen(true)} className="spark-btn spark-btn-accent" disabled={!columns.length} data-new-deal>
            <Plus className="h-3.5 w-3.5" /> {SALES_WORDS.newDeal}
          </button>
        </div>
      }
      stats={
        <SparkStatStrip dataTour="deals-numbers" stats={[
          { label: "Open deals", value: totals.openCount, icon: Briefcase },
          { label: "Open value", value: money(totals.openValue), icon: DollarSign, accent: "emerald" },
          { label: "Expected", value: forecast ? money(forecast.total.weighted) : "—", icon: TrendingUp, accent: "emerald" },
          { label: "Won", value: totals.wonCount, icon: Trophy, accent: "emerald", delta: totals.wonValue > 0 ? money(totals.wonValue) : undefined, deltaPositive: true },
          { label: "Lost", value: totals.lostCount, icon: XCircle, accent: "rose" },
        ]} />
      }
      filters={
        <div className="flex flex-wrap items-center gap-1.5">
          {pipelines.map((p) => (
            <button key={p.id} onClick={() => setPipelineId(p.id)} className={`spark-pill ${pipelineId === p.id ? "spark-pill-active" : ""}`}>
              {p.name}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-slate-200" />
          <button onClick={() => setView("board")} className={`spark-pill ${view === "board" ? "spark-pill-active" : ""}`} data-view-board>{SIGNAL_WORDS.boardView}</button>
          <button onClick={() => setView("list")} className={`spark-pill ${view === "list" ? "spark-pill-active" : ""}`} data-view-list>{SIGNAL_WORDS.listView}</button>
        </div>
      }
      loading={loading}
      error={error}
    >
      {notice && <div className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="status" data-sales-notice>{notice}</div>}

      {showSettings && signals?.settings && (
        <SalesSettingsCard api={{ put }} settings={signals.settings} errorWords={errorWords}
          onSaved={(st) => {
            // Only the words on the cards change: ask for the signals again, keep the board (and this card) where it is.
            setSignals((cur) => (cur ? { ...cur, settings: st } : cur));
            get<SignalsAnswer>(`/api/v1/deals/signals?ids=${signalIds(deals)}`).then(setSignals).catch(() => {});
          }} />
      )}

      {showSettings && (
        <AuthoritySettingsCard spark={{ get, put }} oliver={{ get: oliver.get, put: oliver.put }} authority={authority}
          pipelines={pipelines} errorWords={errorWords} onSaved={() => setBoardTick((n) => n + 1)} />
      )}

      {approverHere && <ApprovalsWaiting rows={approvals} money={money} onOpen={(row) => {
        if (row.deal_id) void openProposal(Number(row.deal_id), row.proposal_id);
        else setNotice("This proposal is not on a deal. Open it from Quotes & Proposals.");
      }} />}

      {authority && stateOf(authority, AUTHORITY_KEYS.reasons) !== "unchecked" && (
        <ForecastReasonsPanel api={{ get }} pipelineId={pipelineId} state={stateOf(authority, AUTHORITY_KEYS.reasons)}
          lockWords={lockWords(authority, AUTHORITY_KEYS.reasons)} money={money} refreshKey={boardTick} />
      )}

      {forecast && (
        <div className="spark-mini-card mb-3" data-forecast>
          <div className="spark-mini-card-header">
            <span className="spark-mini-card-title">Forecast</span>
            <span className="text-xs text-slate-600">{forecastWords(forecast)}</span>
          </div>
          {forecast.by_rep ? (
            <ul className="space-y-0.5" data-forecast-by-rep>
              {forecast.by_rep.map((r) => (
                <li key={r.owner || "none"} className="flex justify-between text-xs text-slate-600">
                  <span>{r.owner || "No owner"}</span>
                  <span>{r.deals} · {money(r.value)} open · {money(r.weighted)} expected</span>
                </li>
              ))}
            </ul>
          ) : (
            forecast.by_rep_note && <p className="text-xs text-slate-500">{forecast.by_rep_note}</p>
          )}
        </div>
      )}

      {pipelines.length > 0 && <AccountGrowthPanel api={{ get, post, put }} onMade={(msg) => { setNotice(msg); void loadBoard(); }} />}

      {!pipelines.length && !loading ? (
        <div className="spark-mini-card py-8 text-center">
          <div className="text-sm text-slate-500">You have no pipeline yet.</div>
          <a href="/app/services/spark_pipelines" className="text-sm text-emerald-600 mt-2 inline-block">Make your pipeline →</a>
        </div>
      ) : columns.length === 0 ? (
        <div className="spark-mini-card py-8 text-center">
          <div className="text-sm text-slate-500">This pipeline has no stages yet.</div>
          <a href="/app/services/spark_pipelines" className="text-sm text-emerald-600 mt-2 inline-block">Add its stages →</a>
        </div>
      ) : view === "list" ? (
        <div className="spark-mini-card overflow-x-auto" data-deals-list>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-1 pr-3">Deal</th><th className="py-1 pr-3">Person</th><th className="py-1 pr-3">Stage</th>
                <th className="py-1 pr-3">Value</th><th className="py-1 pr-3">Proposal</th><th className="py-1 pr-3">Activity</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((d) => {
                const sig = signals?.data?.[String(d.id)];
                const q = quoteChip(sig?.quote);
                const quiet = quietChip(sig?.quiet);
                return (
                  <tr key={d.id} className="border-t border-slate-100" data-deal-row={d.id}>
                    <td className="py-1.5 pr-3 font-medium text-slate-900">{d.title}</td>
                    <td className="py-1.5 pr-3 text-slate-600">{personWords(d)}</td>
                    <td className="py-1.5 pr-3 text-slate-600">{d.status === "open" ? (stages.find((s) => s.id === d.stage_id)?.name || "") : d.status === "won" ? "Won" : "Lost"}</td>
                    <td className="py-1.5 pr-3 text-emerald-700">{money(d.value)}</td>
                    <td className="py-1.5 pr-3 text-slate-600" data-list-quote={d.id}>{q ? `${q.label}: ${q.detail}` : d.proposal_id ? "" : "No proposal"}</td>
                    <td className="py-1.5 pr-3 text-amber-800" data-list-quiet={d.id}>{quiet || ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        // On a phone the board IS a stage list (mobile app scope, Phase 2):
        // one stage under another, empty stages one line, and each deal's move
        // is a Move to picker with Won / Lost; the rest is in its ⋯ sheet.
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3" data-sales-board>
          {columns.map((stage) => {
            const open = dealsIn(deals, stage.id);
            const totalVal = open.reduce((a, d) => a + Number(d.value || 0), 0);
            return (
              <div key={stage.id} className={`bg-white border border-slate-200 rounded-lg flex flex-col ${isPhone ? "" : "min-h-[300px]"}`} data-stage={stage.name}>
                <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs uppercase font-semibold text-slate-700 tracking-wide">{stage.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{open.length} · {money(totalVal)}</span>
                </div>
                <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                  {open.length === 0 && <div className="text-center text-xs text-slate-400 py-6">No deals</div>}
                  {open.map((d) => (
                    <div key={d.id} className={`bg-slate-50 border border-slate-200 rounded-md p-2.5 hover:shadow-sm hover:border-slate-300 transition ${askedDeal === d.id ? "ring-2 ring-amber-300" : ""}`} data-deal-card={d.id}>
                      <div className="text-sm font-medium text-slate-900 truncate">{d.title}</div>
                      <div className="text-xs text-slate-600 truncate" data-deal-person>{personWords(d)}</div>
                      {growthBadge((d as SalesDeal & { growth_kind?: string | null }).growth_kind) && (
                        <div className="mt-0.5 text-[11px] text-emerald-800" data-deal-growth={(d as SalesDeal & { growth_kind?: string | null }).growth_kind || ""}
                          title={(d as SalesDeal & { growth_reason?: string | null }).growth_reason || ""}>
                          <span className="rounded bg-emerald-100 px-1 font-semibold">{growthBadge((d as SalesDeal & { growth_kind?: string | null }).growth_kind)}</span>{" "}
                          {(d as SalesDeal & { growth_reason?: string | null }).growth_reason}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                        <span className="font-semibold text-emerald-700">{money(d.value)}</span>
                        <span className="text-slate-500">{closeWords(d.expected_close_date)}</span>
                        <span className="text-slate-500" data-deal-win>{winChanceOf(d, stages)}% win chance</span>
                      </div>
                      {d.owner_user_id && <div className="text-[11px] text-slate-500 truncate">Owner: {d.owner_user_id}</div>}
                      <DealSignalChips signal={signals?.data?.[String(d.id)]} dealId={d.id} />
                      {isPhone ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2" data-deal-phone-actions={d.id}>
                          <select
                            aria-label={`Move ${d.title} to another stage`}
                            value={d.stage_id}
                            onChange={(e) => { const to = Number(e.target.value); if (to !== d.stage_id) moveDeal(d.id, to); }}
                            className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 text-sm"
                          >
                            {columns.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                          <button onClick={() => closeDeal(d, "won")} className="min-h-[44px] rounded-md bg-emerald-50 px-3 text-sm font-semibold text-emerald-700">Won</button>
                          <button onClick={() => closeDeal(d, "lost")} className="min-h-[44px] rounded-md bg-rose-50 px-3 text-sm font-semibold text-rose-700">Lost</button>
                          <RowActions
                            title={d.title}
                            actions={[
                              { label: GROWTH_WORDS.callButton, onSelect: () => setOutreachFor({ kind: "deal", id: d.id, name: personWords(d), title: d.title, tab: "call" }) },
                              { label: GROWTH_WORDS.sequenceButton, onSelect: () => setOutreachFor({ kind: "deal", id: d.id, name: personWords(d), title: d.title, tab: "sequence" }) },
                              { label: proposalButtonLabel(d), onSelect: () => void makeProposal(d) },
                              ...(isOn(authority, AUTHORITY_KEYS.ai) ? [
                                { label: AUTHORITY_WORDS.summarize, onSelect: () => setAssistantFor({ deal: d, kind: "summary" }) },
                                { label: AUTHORITY_WORDS.draftEmail, onSelect: () => setAssistantFor({ deal: d, kind: "email" }) },
                              ] : []),
                              ...(signals?.features?.booking_links?.allowed ? [{ label: SIGNAL_WORDS.bookingButton, onSelect: () => setBookingFor(d) }] : []),
                              { label: "History", onSelect: () => setHistoryFor(d) },
                              { label: "Measure the property", onSelect: () => setMeasureFor(d) },
                            ]}
                          />
                        </div>
                      ) : (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {columns.filter((s) => s.id !== d.stage_id).slice(0, 2).map((s) => (
                          <button key={s.id} onClick={() => moveDeal(d.id, s.id)}
                            className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 px-1.5 py-0.5 rounded transition">
                            <ArrowRight className="h-2.5 w-2.5" /> {s.name}
                          </button>
                        ))}
                        <button onClick={() => closeDeal(d, "won")} className="text-[10px] bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-1.5 py-0.5 rounded" data-deal-won={d.id}>Won</button>
                        <button onClick={() => closeDeal(d, "lost")} className="text-[10px] bg-rose-50 text-rose-700 hover:bg-rose-100 px-1.5 py-0.5 rounded" data-deal-lost={d.id}>Lost</button>
                        <button onClick={() => setHistoryFor(d)} className="text-[10px] bg-white border border-slate-200 hover:bg-slate-100 px-1.5 py-0.5 rounded" data-deal-history-open={d.id}>History</button>
                        {isOn(authority, AUTHORITY_KEYS.ai) && (
                          <>
                            <button onClick={() => setAssistantFor({ deal: d, kind: "summary" })} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-violet-50 px-1.5 py-0.5 rounded" data-deal-summarize={d.id}>
                              <Sparkles className="h-2.5 w-2.5" /> {AUTHORITY_WORDS.summarize}
                            </button>
                            <button onClick={() => setAssistantFor({ deal: d, kind: "email" })} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-violet-50 px-1.5 py-0.5 rounded" data-deal-draft-email={d.id}>
                              <Sparkles className="h-2.5 w-2.5" /> {AUTHORITY_WORDS.draftEmail}
                            </button>
                          </>
                        )}
                        <button onClick={() => void makeProposal(d)} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-emerald-50 px-1.5 py-0.5 rounded" data-make-proposal>
                          <FileText className="h-2.5 w-2.5" /> {proposalButtonLabel(d)}
                        </button>
                        <button onClick={() => setOutreachFor({ kind: "deal", id: d.id, name: personWords(d), title: d.title, tab: "call" })} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-emerald-50 px-1.5 py-0.5 rounded" data-deal-call={d.id}>
                          <Phone className="h-2.5 w-2.5" /> {GROWTH_WORDS.callButton}
                        </button>
                        <button onClick={() => setOutreachFor({ kind: "deal", id: d.id, name: personWords(d), title: d.title, tab: "sequence" })} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-emerald-50 px-1.5 py-0.5 rounded" data-deal-sequence={d.id}>
                          <Mail className="h-2.5 w-2.5" /> {GROWTH_WORDS.sequenceButton}
                        </button>
                        <button onClick={() => setMeasureFor(d)} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-amber-50 px-1.5 py-0.5 rounded" data-measure-deal={d.id}
                          title="Measure the property: parking lot, sidewalks, lawn and roof from above">
                          <Ruler className="h-2.5 w-2.5" /> Measure
                        </button>
                        {signals?.features?.booking_links?.allowed && (
                          <button onClick={() => setBookingFor(d)} className="text-[10px] flex items-center gap-0.5 bg-white border border-slate-200 hover:bg-blue-50 px-1.5 py-0.5 rounded" data-booking-link={d.id}>
                            <CalendarClock className="h-2.5 w-2.5" /> {SIGNAL_WORDS.bookingButton}
                          </button>
                        )}
                      </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SparkDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={SALES_WORDS.newDeal}
        subtitle={SALES_WORDS.pickPersonHelp}
        footer={
          <>
            <button onClick={() => setDrawerOpen(false)} className="spark-btn spark-btn-secondary">Cancel</button>
            <button onClick={() => void createDeal()} disabled={!person} className="spark-btn spark-btn-primary" data-create-deal>Make the deal</button>
          </>
        }
      >
        <div className="spark-field">
          <label className="spark-field-label">{SALES_WORDS.pickPerson}</label>
          {person ? (
            <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm" data-picked-person>
              <span>{person.name}{person.kind === "lead" ? " (Lead Inbox)" : ""}</span>
              <button className="text-xs text-slate-500 hover:underline" onClick={() => setPerson(null)}>Change</button>
            </div>
          ) : (
            <>
              <input className="spark-field-input" value={peopleSearch} onChange={(e) => setPeopleSearch(e.target.value)} placeholder="Search by name or email" autoFocus data-tour="deal-person-search" />
              <div className="mt-1 max-h-48 overflow-y-auto rounded-md border border-slate-100">
                {people.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500">{SALES_WORDS.noPeople}</div>
                ) : people.map((p) => (
                  <button key={`${p.kind}:${p.id}`} onClick={() => { setPerson(p); setForm((f) => ({ ...f, title: f.title || `Deal for ${p.name}` })); }}
                    className="flex w-full justify-between px-3 py-1.5 text-left text-xs hover:bg-slate-50" data-person-option={`${p.kind}:${p.id}`}>
                    <span>{p.name}</span>
                    <span className="text-slate-400">{p.kind === "lead" ? "Lead Inbox" : "Contact"}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Deal</label>
          <input className="spark-field-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Roof replacement" data-tour="deal-title" />
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Value (USD)</label>
          <input type="number" className="spark-field-input" value={form.value || ""} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} placeholder="15000" data-tour="deal-value" />
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Close date</label>
          <input type="date" className="spark-field-input" value={form.expected_close_date} onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })} data-tour="deal-close" />
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Win chance (%), empty = the stage's</label>
          <input type="number" min={0} max={100} className="spark-field-input" value={form.win_chance} onChange={(e) => setForm({ ...form, win_chance: e.target.value })} placeholder="50" />
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Owner</label>
          <input className="spark-field-input" value={form.owner_user_id} onChange={(e) => setForm({ ...form, owner_user_id: e.target.value })} placeholder="rep@yourbusiness.com" />
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Starting stage</label>
          <select className="spark-field-select" value={form.stage_id || ""} onChange={(e) => setForm({ ...form, stage_id: Number(e.target.value) })} data-tour="deal-stage">
            {columns.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {formError && <p className="text-xs text-rose-700" role="alert" data-deal-error>{formError}</p>}
      </SparkDrawer>

      {bookingFor && (
        <BookingLinkDrawer
          api={{ get, post }}
          deal={bookingFor}
          stages={columns}
          errorWords={errorWords}
          onClose={() => setBookingFor(null)}
          onDone={(msg) => { setBookingFor(null); setNotice(msg); void loadBoard(); }}
        />
      )}

      {measureFor && (
        <MeasurePropertyDialog
          onClose={() => setMeasureFor(null)}
          deal={{ dealId: measureFor.id, title: measureFor.title }}
          onSaved={(msg) => setNotice(msg)}
        />
      )}

      {outreachFor && (
        <DealOutreachDrawer
          api={{ get, post }}
          target={outreachFor}
          initialTab={outreachFor.tab}
          onClose={() => { setOutreachFor(null); void loadBoard(); }}
        />
      )}

      {closeFor && authority && (
        <CloseReasonDialog status={closeFor.status} title={closeFor.deal.title}
          reasons={closeFor.status === "lost" ? authority.loss_reasons : authority.win_reasons}
          error={closeFor.error || null}
          onCancel={() => setCloseFor(null)}
          onConfirm={(body) => void closeDeal(closeFor.deal, closeFor.status, body)} />
      )}

      {historyFor && (
        <DealHistoryDialog api={{ get }} deal={historyFor} onClose={() => setHistoryFor(null)}
          stageName={(id) => stages.find((x) => String(x.id) === String(id))?.name || "a stage"} />
      )}

      {assistantFor && (
        <DealAssistantDialog api={{ post }} deal={assistantFor.deal} kind={assistantFor.kind} errorWords={errorWords} onClose={() => setAssistantFor(null)} />
      )}

      {proposalFor && (
        <ProposalBuilder
          api={{ get: oliver.get, post: oliver.post, patch: oliver.patch }}
          proposalId={proposalFor.proposal_id || null}
          deal={{ dealId: proposalFor.deal_id, contactId: String(proposalFor.oliver_contact_id), name: proposalFor.name, email: proposalFor.email, title: proposalFor.title }}
          onCreated={(pid) => { void post(`/api/v1/deals/${proposalFor.deal_id}/proposal`, { proposal_id: pid }).catch(() => {}); }}
          onClose={() => { setProposalFor(null); setBoardTick((n) => n + 1); void loadBoard(); }}
          onSaved={(msg) => { setProposalFor(null); setNotice(msg); setBoardTick((n) => n + 1); void loadBoard(); }}
        />
      )}
    </SparkPageShell>
  );
}

export default SparkDealsPage;
