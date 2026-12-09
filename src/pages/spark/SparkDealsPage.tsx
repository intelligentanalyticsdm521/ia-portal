// SparkDealsPage — SPARK Sales: the pipeline board, on real records.
//
// SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 6. One card per deal,
// each about a real person (a Lead Inbox person or a contact; nothing typed
// twice), with value, close date, win chance and owner. A card moves through
// the open stages, closes Won or Lost, and makes a proposal with OLIVER's one
// proposal builder (no OLIVER needed: signing it makes the person a Customer
// and the deal Won). The forecast sits on top (Sales & Leads menu, 2 Nov 2026):
// Open value, Expected this month, Expected next 90 days, Win rate and won and
// expected value by close month, with Full report opening the version you can
// slice (by rep, by lead source, why deals are won and lost; those panels sat
// here before). A business without SPARK Sales sees the page's lock with what
// its plan adds (PlanWall, SalesPlanAdds).
//
// Words and sums: src/lib/salesBoard.ts (pure; test/sales-board.test.mjs).
//
// Wave 5 (design decisions 28 Nov 2026, RR-k2, k3, k4; Brandon: "OLIVER invoices and STELLA ledger
// should feel the same ... the same as email campaigns. The modal pop ups when selecting a record and
// what to do with it."): the page sits on the base list frame (SparkPageShell frame="base", the shared
// header, buttons and table, as SPARK Campaigns does); one line of three buttons above the board opens
// the approvals, the forecast or the renewals panel (k2.1); a phone shows one stage at a time with stage
// tabs (k2.2); a card has one next-step button, Move to and a ... menu in four groups (k3.1, k3.2); a
// click on a card opens the deal's record window (DealWindow, the one footer rule); the New deal person
// list has a second line, Owner is the team, and the Deal hint asks what you are selling (k4). Every
// feature of 28 Nov 2026 is kept: test/deals-wave5-parity.test.mjs holds the list. Pure rules:
// src/lib/dealCard.ts (test/deal-card.test.mjs).
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { TOUR_TARGET_EVENT, currentTourTarget, type TourTargetDetail } from "../../lib/tourTarget";
import { useLocation, useNavigate } from "react-router-dom";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { Button, DataTable, EmptyState, FilterPills, type Column } from "../../components/oliver/ui";
import { DealCardActions } from "../../components/spark/sales/DealCardActions";
import { DealWindow } from "../../components/spark/sales/DealWindow";
import { SparkContactModal } from "../../components/spark/SparkContactModal";
import { SparkLeadModal } from "../../components/spark/SparkLeadModal";
import { getForecast } from "../../lib/salesApi";
import { expectedThisMonth, rateWords } from "../../lib/salesForecast";
import {
  DEAL_WORDS, approvalsButtonWords, defaultOwner, dealNextStep, forecastButtonWords, ownerChoices, ownerName,
  panelForSelector, personSecondLine, renewalsButtonWords, stageTabs, teamFrom,
  type DealActionKey, type DealsPanel, type TeamMember,
} from "../../lib/dealCard";
import { parsePlace, cityLine } from "../../lib/leadScoreWhy";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
// SPARK Sales Growth (23 Oct 2026): Call and Follow up on the card (Follow up runs a Sales
// template in Journeys, 2 Nov 2026; it replaced Sequence), Renewal and Upsell deals from OLIVER.
import { DealOutreachDrawer, type OutreachTarget } from "../../components/spark/salesGrowth/DealOutreachDrawer";
import { AccountGrowthPanel } from "../../components/spark/salesGrowth/AccountGrowthPanel";
import { growthBadge } from "../../lib/salesGrowth";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkDrawer } from "../../components/spark/SparkDrawer";
import { ProposalStudio } from "../../builder/proposal/ProposalStudio";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { PROPERTY_MAPS_KEY, PROPERTY_MAPS_ROUTE, lockedButtonWords, propertyMapsAnswer, type MapPreset } from "../../lib/propertyMeasure/propertyMaps";
import { Settings2, ChevronDown, ChevronUp } from "lucide-react";
// SPARK Sales Essentials on the card (23 Oct 2026): proposal tracking, "Quiet N
// days", booking links and their settings (src/lib/salesSignals.ts).
import { DealSignalChips } from "../../components/spark/sales/DealSignalChips";
import { BookingLinkDrawer } from "../../components/spark/sales/BookingLinkDrawer";
import { SalesSettingsCard } from "../../components/spark/sales/SalesSettingsCard";
// Sales & Leads menu (2 Nov 2026): the forecast on top, and the sales booking page in Sales settings.
import { DealsForecastCard } from "../../components/spark/sales/DealsForecastCard";
import { SalesBookingPageCard } from "../../components/spark/sales/SalesBookingPageCard";
// SPARK Sales Authority (23 Oct 2026): loss and win reasons (shown in the full
// forecast report since 2 Nov 2026), manager approval, the AI deal assistant and
// round robin (src/lib/salesAuthority.ts).
import { CloseReasonDialog } from "../../components/spark/salesAuthority/CloseReasonDialog";
import { DealAssistantDialog } from "../../components/spark/salesAuthority/DealAssistantDialog";
import { AuthoritySettingsCard } from "../../components/spark/salesAuthority/AuthoritySettingsCard";
import { ApprovalsWaiting } from "../../components/spark/salesAuthority/ApprovalsWaiting";
import { DealHistoryDialog } from "../../components/spark/salesAuthority/DealHistoryDialog";
import {
  AUTHORITY_KEYS, AUTHORITY_WORDS, asksReason, isOn, type AuthorityAnswer, type WaitingApproval,
} from "../../lib/salesAuthority";
import { SIGNAL_WORDS, quoteChip, quietChip, signalIds, wantsSalesSettings, type SignalsAnswer } from "../../lib/salesSignals";
import {
  SALES_WORDS, closeWords, dealMadeCard, dealViewPills, renewalPill, renewalRows, renewalWhen, renewalsDue, BOARD_COLUMN_CAP, visibleDeals, hiddenDealCount, listRowsFor, LOST_DONE_WORDS, dealNextLine, openTotalLine, dealsIn, isNewLeadDeal, openDealsWords, lastCallInline, groupByOpenDeal, NO_DEAL_YET, HAS_DEAL_ALREADY, money, pickerPeople, recentPeopleWords, openDealsLine, openStages, sameOpenDeal, personWords, winChanceOf,
  type SalesDeal, type SalesStage,
} from "../../lib/salesBoard";

interface Pipeline { id: number; name: string; is_default: boolean }
// The second line under each name (RR-k4.1): email or phone, town, the day added.
interface Person { kind: "lead" | "contact"; id: number; name: string; email?: string | null; line?: string; at?: string | null }
interface LeadRow { id: number; first_name?: string | null; last_name?: string | null; business_name?: string | null; email?: string | null; phone?: string | null; contact_id?: number | null; relevance_json?: string | null; created_at?: string | null }
interface ContactRow { id: number; first_name?: string | null; last_name?: string | null; company?: string | null; email?: string | null; phone?: string | null; address_city?: string | null; created_at?: string | null }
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
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // New deal
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Home's "+ New deal" lands here with ?new=1 and the New deal window opens at once (Codex r6, 9 Dec 2026).
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("new") === "1") {
      setDrawerOpen(true);
      url.searchParams.delete("new");
      window.history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
    }
  }, []);
  const [people, setPeople] = useState<Person[]>([]);
  const [peopleSearch, setPeopleSearch] = useState("");
  // The deal just made: scrolled to and ringed on the board for a few seconds (Codex SPARK r2, 9 Dec 2026).
  const [freshDealId, setFreshDealId] = useState<number | null>(null);
  // "New leads": only the deals for people still in the Lead Inbox (Codex r4, 9 Dec 2026). The made-deal confirmation card.
  const [dealsShow, setDealsShow] = useState<"all" | "new_leads" | "renewals">("all");
  const [madeDeal, setMadeDeal] = useState<{ id: number; title: string; person: string; amount: number; stage: string } | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [form, setForm] = useState({ title: "", value: 0, stage_id: 0, expected_close_date: "", win_chance: "", owner_user_id: "" });
  const [formError, setFormError] = useState<string | null>(null);
  // Growth: the Call / Follow up drawer for one card.
  const [outreachFor, setOutreachFor] = useState<(OutreachTarget & { tab: "call" | "followup" }) | null>(null);

  // A proposal from a card
  const [proposalFor, setProposalFor] = useState<ProposalPerson | null>(null);
  // Measure on a card opens Property Maps > Map a property, already set to this deal and its
  // person (Brandon approved the Property Maps mockup, 3 Nov 2026): the map is saved on the deal
  // for its proposal and next season's, and listed on Property Maps. It follows the same answer as
  // the document builder's Property Maps widget (propertyMapsAnswer; Brandon, 6 Nov 2026): open only
  // when the plan answer says allowed: true (SPARK Pro and up). A decided no says SPARK Pro on the
  // button; an answer not in yet keeps the button's name and says so when pressed.
  const navigate = useNavigate();
  const featureGate = useFeatureGate();
  const maps = propertyMapsAnswer(featureGate.entry(PROPERTY_MAPS_KEY));
  const mapsLocked = maps.decided && !maps.open;
  const measureWords = mapsLocked ? lockedButtonWords("Measure", maps.needs) : "Measure";
  const measureDeal = (d: SalesDeal) => {
    if (!maps.open) { setNotice(maps.decided ? lockedButtonWords("Property Maps", maps.needs) + "." : maps.sentence); return; }
    const preset: MapPreset = { deal: { dealId: d.id, title: d.title, personName: d.person_name || null } };
    navigate(`${PROPERTY_MAPS_ROUTE}?map=new`, { state: { preset } });
  };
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
  // The list shows every deal, won and lost mixed in; "Open" keeps the ones still being worked (Codex 7 Dec).
  // Open first (Codex rel-spark r2): the List is the open deals; All deals is one press away.
  const [listShow, setListShow] = useState<"all" | "open" | "lost">("open");
  /** After Mark lost: the deal the Lost deals list is narrowed to, and the "Lost. See it in Lost deals" line. */
  const [lostFocusId, setLostFocusId] = useState<number | null>(null);
  const [lostMade, setLostMade] = useState<{ id: number; title: string } | null>(null);
  /** Board columns opened past the cap with "Show N more". */
  const [expandedStages, setExpandedStages] = useState<Set<number>>(() => new Set());
  // RR-k2.1: which panel the line of three buttons has open (one at a time; none to start).
  const [panel, setPanel] = useState<DealsPanel | null>(null);
  const [forecastLine, setForecastLine] = useState<{ open: string; month: string; winRate: string } | null>(null);
  // RR-k2.2: the stage a phone shows.
  const [phoneStage, setPhoneStage] = useState<number | null>(null);
  // The deal whose record window is open (a click on its card or its row).
  const [openDealId, setOpenDealId] = useState<number | null>(null);
  // 8 Dec 2026 (Brandon, Q6): the deal's person, opened from their name in the deal window.
  const [openPerson, setOpenPerson] = useState<{ kind: "contact" | "lead"; id: number } | null>(null);
  // RR-k4.2: the team (OLIVER /tenant-users, the list Authority settings already reads) and you.
  // You = the person signed in to this business (its own user record), else the sign-in's name; the dev
  // sign-in's stand-in account is not on any team, which is why the business's user comes first.
  const account = useActiveAccount();
  const { active } = useAppState();
  const you = String(active?.user?.email || account?.username || "").toLowerCase();
  const [team, setTeam] = useState<TeamMember[]>([]);
  useEffect(() => {
    if (!ready) return;
    oliver.get<unknown>("/tenant-users").then((r) => setTeam(teamFrom(r))).catch(() => setTeam([]));
  }, [ready, oliver]);
  // A Tour or Self Guided stop inside a panel opens that panel, as Sales settings does.
  const panelRef = useRef<DealsPanel | null>(null);
  panelRef.current = panel;
  useEffect(() => {
    const first = panelForSelector(currentTourTarget());
    if (first) setPanel(first);
    function onTarget(e: Event) {
      const want = panelForSelector((e as CustomEvent<TourTargetDetail>).detail?.selector);
      if (!want || panelRef.current === want) return;
      setPanel(want);
      e.preventDefault();
    }
    window.addEventListener(TOUR_TARGET_EVENT, onTarget);
    return () => window.removeEventListener(TOUR_TARGET_EVENT, onTarget);
  }, []);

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
    } catch (err) { setError(err); } finally { setLoading(false); }
  }, [get, ready, pipelineId]);

  useEffect(() => { void loadPipelines(); }, [loadPipelines]);
  useEffect(() => { void loadBoard(); }, [loadBoard]);
  // The Forecast button's words: the same numbers the panel shows (Open value, Expected this month, Win rate).
  // Read again whenever the board's open deals change (a new deal, a move, a close), so the button never
  // lags the board (found clicking 29 Nov: it kept $13,761 after a $1,180 deal was made).
  const openKey = useMemo(() => deals.filter((d) => d.status === "open").map((d) => `${d.id}:${d.stage_id}:${d.value}`).join(","), [deals]);
  useEffect(() => {
    if (!ready || !pipelineId) return;
    let live = true;
    getForecast(get, { pipeline_id: pipelineId })
      .then((f) => { if (live) setForecastLine({ open: money(f.totals.open_value), month: money(expectedThisMonth(f)), winRate: rateWords(f.totals.win_rate) }); })
      .catch(() => { if (live) setForecastLine(null); });
    return () => { live = false; };
  }, [get, ready, pipelineId, boardTick, openKey]);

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
      // A typed search looks through the whole Lead Inbox, up to five pages of a hundred (Codex 8 Dec: the picker must find by typing).
      for (let page = 1; page <= (q ? 5 : 1); page++) {
        const leads = await get<{ data: LeadRow[]; meta?: { total_pages?: number } }>(`/api/v1/leads?limit=100&page=${page}`);
        for (const l of leads.data || []) {
          if (l.contact_id) continue;
          const name = nameOf(l);
          if (!q || name.toLowerCase().includes(q.toLowerCase()) || String(l.email || "").toLowerCase().includes(q.toLowerCase())) found.push({ kind: "lead", id: l.id, name, email: l.email, at: l.created_at, line: personSecondLine({ email: l.email, phone: l.phone, town: cityLine(parsePlace(l.relevance_json || null)), created_at: l.created_at }) });
        }
        if (page >= Number(leads.meta?.total_pages || 1)) break;
      }
    } catch { /* the Lead Inbox is not on this plan: contacts only */ }
    try {
      const c = await get<{ data: ContactRow[] }>(`/api/v1/contacts?limit=25${q ? `&search=${encodeURIComponent(q)}` : ""}`);
      for (const x of c.data || []) found.push({ kind: "contact", id: x.id, name: nameOf(x), email: x.email, at: x.created_at, line: personSecondLine({ email: x.email, phone: x.phone, town: x.address_city, company: x.company, created_at: x.created_at }) });
    } catch { /* none */ }
    setPeople(found);
    return found;
  }, [get, ready]);

  // RR-k4.2: Owner starts as you (when you are on the team); round robin still picks when it is left empty.
  useEffect(() => {
    if (!drawerOpen) return;
    setForm((f) => (f.owner_user_id ? f : { ...f, owner_user_id: defaultOwner(team, you) }));
  }, [drawerOpen, team, you]);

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
      if (status === "lost") setLostMade({ id: d.id, title: d.title });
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
      const made = await post<{ data?: { id?: number } }>("/api/v1/deals", {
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
      const madeId = Number(made?.data?.id) || null;
      if (madeId) {
        setFreshDealId(madeId);
        setNotice(null);
        setMadeDeal({ id: madeId, title: form.title.trim() || `Deal for ${person.name}`, person: person.kind === "lead" ? `${person.name} (Lead Inbox)` : person.name, amount: Number(form.value) || 0, stage: stages.find((s) => s.id === form.stage_id)?.name || "" });
      }
    } catch (err) { setFormError(errorWords(err)); }
  }

  // Scroll to the new deal's card once the board has drawn it, ring it, and let the ring go after a few seconds.
  useEffect(() => {
    if (!freshDealId) return;
    const el = document.querySelector(`[data-deal-card="${freshDealId}"]`);
    if (el && typeof (el as HTMLElement).scrollIntoView === "function") (el as HTMLElement).scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    const t = setTimeout(() => setFreshDealId(null), 8000);
    return () => clearTimeout(t);
  }, [freshDealId, deals]);

  // "Make a proposal" for someone still in the Lead Inbox moves them to Contacts: it asks first (Codex r5, 9 Dec 2026),
  // says what moved when it has, and Undo puts them back. Open deal is its own button beside it.
  const [confirmProposal, setConfirmProposal] = useState<SalesDeal | null>(null);
  const [movedFor, setMovedFor] = useState<{ dealId: number; name: string } | null>(null);
  const askProposal = (d: SalesDeal) => {
    if (isNewLeadDeal(d) && !d.proposal_id) { setMovedFor(null); setConfirmProposal(d); return; }
    void makeProposal(d);
  };
  async function undoMove(dealId: number) {
    try {
      await post(`/api/v1/deals/${dealId}/undo-proposal-person`, {});
      setMovedFor(null); setProposalFor(null);
      setNotice("Moved back to your Lead Inbox. The deal is for the lead again.");
      await loadBoard();
    } catch (err) { setNotice(errorWords(err)); }
  }
  async function makeProposal(d: SalesDeal) {
    setNotice(null); setConfirmProposal(null);
    try {
      const r = await post<{ data: ProposalPerson }>(`/api/v1/deals/${d.id}/proposal-person`, {});
      if (!r.data?.oliver_contact_id) { setNotice("This person has no record a proposal can go to yet."); return; }
      if (r.data.moved_to_contacts) setMovedFor({ dealId: d.id, name: d.person_name || "They" });
      setProposalFor(r.data);
      if (r.data.moved_to_contacts) void loadBoard();
    } catch (err) { setNotice(errorWords(err)); }
  }

  const pickerList = pickerPeople(people, peopleSearch);
  const columns = openStages(stages);
  const ownerOf = (d: SalesDeal) => ownerName(d.owner_user_id, team);
  const gates = { ai: isOn(authority, AUTHORITY_KEYS.ai), booking: !!signals?.features?.booking_links?.allowed };
  const nextFor = (d: SalesDeal) => dealNextStep(d, signals?.data?.[String(d.id)]?.quote?.state);
  type GrowthDeal = SalesDeal & { growth_kind?: string | null; growth_reason?: string | null };
  const openDeal = openDealId != null ? deals.find((d) => d.id === openDealId) || null : null;
  const stageNameOf = (d: SalesDeal) => (d.status === "open" ? (stages.find((s) => s.id === d.stage_id)?.name || "") : d.status === "won" ? "Won" : "Lost");

  /** One place every action goes, from the card's button, its ... menu and the deal's window. */
  const runAction = (d: SalesDeal, k: DealActionKey) => {
    switch (k) {
      case "won": void closeDeal(d, "won"); break;
      case "lost": void closeDeal(d, "lost"); break;
      case "history": setHistoryFor(d); break;
      case "summarize": setAssistantFor({ deal: d, kind: "summary" }); break;
      case "draft_email": setAssistantFor({ deal: d, kind: "email" }); break;
      case "proposal": askProposal(d); break;
      case "call": setOutreachFor({ kind: "deal", id: d.id, name: personWords(d), title: d.title, tab: "call" }); break;
      case "follow_up": setOutreachFor({ kind: "deal", id: d.id, name: personWords(d), title: d.title, tab: "followup" }); break;
      case "measure": measureDeal(d); break;
      case "booking_link": setBookingFor(d); break;
      case "move": setOpenDealId(d.id); break;
    }
  };

  // RR-k2.1: the line of three buttons. Approvals shows to an approver when something waits (as the panel always did).
  const growthOpen = (kind: string) => deals.filter((d) => d.status === "open" && (d as GrowthDeal).growth_kind === kind).length;
  const panelButtons: Array<{ key: DealsPanel; label: string; show: boolean; tone?: "amber" }> = [
    { key: "approvals", label: approvalsButtonWords(approvals.length), show: approverHere && approvals.length > 0, tone: "amber" },
    { key: "forecast", label: forecastButtonWords(forecastLine), show: pipelines.length > 0 },
    { key: "renewals", label: renewalsButtonWords(growthOpen("renewal"), growthOpen("upsell"), deals.filter((d) => d.status === "open" && (d as GrowthDeal).growth_kind === "renewal").map((d) => d.expected_close_date)), show: pipelines.length > 0 },
  ];
  const shownStage = isPhone ? (columns.find((s) => s.id === phoneStage) || columns[0] || null) : null;
  const boardColumns = isPhone ? (shownStage ? [shownStage] : []) : columns;

  const listColumns: Column<SalesDeal>[] = [
    { key: "title", header: "Deal", phone: "title", sortable: true, sortAccessor: (d) => d.title.toLowerCase(), render: (d) => <span className="font-medium text-slate-900">{d.title}</span> },
    { key: "stage", header: "Stage", phone: "status", sortable: true, sortAccessor: (d) => stageNameOf(d), render: (d) => stageNameOf(d) },
    { key: "value", header: "Value", align: "right", sortable: true, sortAccessor: (d) => Number(d.value) || 0, render: (d) => <span className="text-emerald-700">{money(d.value)}</span> },
    { key: "person", header: "Person", render: (d) => personWords(d) },
    { key: "owner", header: "Owner", render: (d) => ownerOf(d) || "" },
    { key: "proposal", header: "Proposal", render: (d) => { const q = quoteChip(signals?.data?.[String(d.id)]?.quote); return <span data-list-quote={d.id}>{q ? `${q.label}: ${q.detail}` : d.proposal_id ? "" : "No proposal"}</span>; } },
    { key: "activity", header: "Activity", render: (d) => <span className="text-amber-800" data-list-quiet={d.id}>{quietChip(signals?.data?.[String(d.id)]?.quiet) || ""}</span> },
  ];

  return (
    <SparkPageShell
      frame="base"
      title={SALES_WORDS.boardTitle}
      actions={
        <>
          <Button variant="secondary" onClick={() => setShowSettings((v) => !v)} data-open-sales-settings="" title="When deals count as quiet, your sales booking page, and Authority settings">
            <Settings2 className="h-3.5 w-3.5" /> {SIGNAL_WORDS.settingsTitle}
          </Button>
          <Button variant="primary" onClick={() => setDrawerOpen(true)} disabled={!columns.length} data-new-deal="" title="Start a deal for someone in your Lead Inbox or your contacts">
            + {SALES_WORDS.newDeal}
          </Button>
        </>
      }
      filters={
        <div className="mb-3 flex flex-wrap items-center gap-3" data-deals-filters>
          {pipelines.length > 1 && (
            <FilterPills pills={pipelines.map((p) => ({ key: String(p.id), label: p.name }))} active={String(pipelineId ?? "")} onChange={(k) => setPipelineId(Number(k))} dataTour="deals-pipelines" />
          )}
          <span data-view-toggle>
            <FilterPills pills={[{ key: "board", label: SIGNAL_WORDS.boardView }, { key: "list", label: SIGNAL_WORDS.listView }]} active={view} onChange={(k) => setView(k as "board" | "list")} dataTour="deals-view" />
          </span>
          {view === "list" && (
            <span data-list-show>
              <FilterPills pills={[{ key: "all", label: "All deals" }, { key: "open", label: "Open" }, { key: "lost", label: "Lost deals" }]} active={listShow} onChange={(k) => { setLostFocusId(null); setListShow(k as "all" | "open" | "lost"); }} />
            </span>
          )}
          <span data-deals-show>
            <FilterPills pills={[...dealViewPills(deals), renewalPill(deals)]} active={dealsShow} onChange={(k) => setDealsShow(k as "all" | "new_leads" | "renewals")} dataTour="deals-new-leads" />
          </span>
          {deals.length > 0 && <span className="text-xs text-slate-600" data-open-deals-line>{openDealsLine(deals)}</span>}
          {(() => {
            const due = renewalsDue(deals as GrowthDeal[]);
            return due ? (
              <span className="text-xs text-slate-700" data-renewals-due>
                <button type="button" className="font-semibold underline" onClick={() => setDealsShow("renewals")} data-renewals-due-label>{due.label}</button>
                {": "}
                {due.items.map((it, i) => (
                  <span key={it.id}>{i > 0 ? ", " : ""}<button type="button" className="text-sky-700 underline" onClick={() => setOpenDealId(it.id)} data-renewals-due-name={it.id}>{it.text}</button></span>
                ))}
              </span>
            ) : null;
          })()}
        </div>
      }
      loading={loading}
      error={error}
    >
      {madeDeal && (() => {
        const card = dealMadeCard(madeDeal);
        return (
          <div className="mb-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950" role="status" data-deal-made={madeDeal.id}>
            <div className="font-semibold">{card.heading}</div>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
              {card.rows.map((r) => (<div key={r.label} className="contents"><dt className="text-emerald-800">{r.label}</dt><dd className="font-medium">{r.value}</dd></div>))}
            </dl>
            <div className="mt-2 flex gap-2">
              <button type="button" className="spark-btn spark-btn-sm spark-btn-primary" data-deal-made-open onClick={() => { setOpenDealId(madeDeal.id); setMadeDeal(null); }}>Open the deal</button>
              <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" data-deal-made-done onClick={() => setMadeDeal(null)}>Done</button>
            </div>
          </div>
        );
      })()}
      {confirmProposal && (
        <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="alertdialog" aria-label="Move to Contacts first" data-proposal-confirm={confirmProposal.id}>
          <div className="font-semibold">This moves {(confirmProposal.person_name || "this person").split(" ")[0]} to Contacts.</div>
          <p className="mt-0.5 text-xs">A proposal goes to a contact, so {confirmProposal.person_name || "they"} leave your Lead Inbox and keep their lifecycle status. You can undo it. To just look at the deal, use Open deal.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="spark-btn spark-btn-sm spark-btn-primary" data-proposal-confirm-yes onClick={() => void makeProposal(confirmProposal)}>Move them and make the proposal</button>
            <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" data-proposal-open-deal onClick={() => { setOpenDealId(confirmProposal.id); setConfirmProposal(null); }}>Open deal</button>
            <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" data-proposal-confirm-no onClick={() => setConfirmProposal(null)}>Cancel</button>
          </div>
        </div>
      )}
      {movedFor && !proposalFor && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="status" data-proposal-moved={movedFor.dealId}>
          <span>{movedFor.name} was moved from your Lead Inbox to your contacts so the proposal can go to them.</span>
          <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" data-proposal-undo onClick={() => void undoMove(movedFor.dealId)}>Undo</button>
        </div>
      )}
      {lostMade && (
        <div className="mb-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800 ring-1 ring-slate-200" role="status" data-deal-lost-line>
          <b>{LOST_DONE_WORDS.line}</b>{" "}
          <button type="button" className="font-semibold underline" data-deal-lost-link
            onClick={() => { setView("list"); setListShow("lost"); setLostFocusId(lostMade.id); setLostMade(null); }}>{LOST_DONE_WORDS.link}</button>
        </div>
      )}
      {notice && <div className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="status" data-sales-notice>{notice}</div>}

      {showSettings && signals?.settings && (
        <SalesSettingsCard api={{ put }} settings={signals.settings} errorWords={errorWords}
          onSaved={(st) => {
            // Only the words on the cards change: ask for the signals again, keep the board (and this card) where it is.
            setSignals((cur) => (cur ? { ...cur, settings: st } : cur));
            get<SignalsAnswer>(`/api/v1/deals/signals?ids=${signalIds(deals)}`).then(setSignals).catch(() => {});
          }} />
      )}

      {showSettings && <SalesBookingPageCard api={{ get, put }} errorWords={errorWords} />}

      {showSettings && (
        <AuthoritySettingsCard spark={{ get, put }} oliver={{ get: oliver.get, put: oliver.put }} authority={authority}
          pipelines={pipelines} errorWords={errorWords} onSaved={() => setBoardTick((n) => n + 1)} />
      )}

      {/* RR-k2.1: one line of three buttons; each opens its panel (the panels themselves are unchanged). */}
      {panelButtons.some((b) => b.show) && (
        <div className="mb-3 flex flex-wrap items-center gap-2" data-deals-panel-buttons data-tour="deals-panel-buttons">
          {panelButtons.filter((b) => b.show).map((b) => {
            const on = panel === b.key;
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => setPanel(on ? null : b.key)}
                aria-expanded={on}
                className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-3 text-xs font-medium max-md:min-h-[44px] ${on ? "border-slate-800 bg-slate-800 text-white" : b.tone === "amber" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
                data-deals-panel-button={b.key}
                data-approvals-button={b.key === "approvals" ? "" : undefined}
                data-forecast-button={b.key === "forecast" ? "" : undefined}
                data-renewals-button={b.key === "renewals" ? "" : undefined}
              >
                {b.label} {on ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}

      {panel === "approvals" && approverHere && <ApprovalsWaiting rows={approvals} money={money} onOpen={(row) => {
        if (row.deal_id) void openProposal(Number(row.deal_id), row.proposal_id);
        else setNotice("This proposal is not on a deal. Open it from Quotes & Proposals.");
      }} />}

      {panel === "forecast" && pipelines.length > 0 && <DealsForecastCard get={get} pipelineId={pipelineId} refreshKey={boardTick} deals={deals} />}

      {panel === "renewals" && pipelines.length > 0 && <AccountGrowthPanel api={{ get, post, put }} onMade={(msg) => { setNotice(msg); void loadBoard(); }} />}

      {!pipelines.length && !loading ? (
        <EmptyState
          title="You have no pipeline yet."
          description="A pipeline is the steps a deal moves through, from interested to won."
          action={<a href="/app/services/spark_pipelines" className="text-sm font-semibold text-emerald-700 hover:underline">Make your pipeline →</a>}
        />
      ) : columns.length === 0 ? (
        <EmptyState
          title="This pipeline has no stages yet."
          description="Add the steps a deal moves through; each one is a column on the board."
          action={<a href="/app/services/spark_pipelines" className="text-sm font-semibold text-emerald-700 hover:underline">Add its stages →</a>}
        />
      ) : dealsShow === "renewals" ? (
        <div data-renewals-list className="card overflow-x-auto p-0">
          {(() => {
            const rows = renewalRows(deals as GrowthDeal[]);
            return rows.length === 0 ? <p className="p-4 text-sm text-slate-600">No renewals due.</p> : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-1.5">Renewal</th><th className="px-3 py-1.5 text-right">Value</th><th className="px-3 py-1.5">Renewal date</th></tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" data-renewal-row={r.id} onClick={() => setOpenDealId(r.id)} title="Open this deal">
                    <td className="px-3 py-1.5 font-medium text-slate-900">{r.title}</td>
                    <td className="px-3 py-1.5 text-right text-emerald-700">{money(r.value)}</td>
                    <td className="px-3 py-1.5" data-renewal-when>{renewalWhen(r)}</td>
                  </tr>))}</tbody>
              </table>
            );
          })()}
        </div>
      ) : view === "list" ? (
        <div data-deals-list>
          <p className="mb-2 text-sm font-semibold text-slate-900" data-deals-list-total>{openTotalLine(deals)}</p>
          {listShow === "lost" && lostFocusId != null && (
            <p className="mb-2 text-xs text-slate-700" data-lost-focus>Showing only the deal you just marked lost. <button type="button" className="underline" data-lost-focus-clear onClick={() => setLostFocusId(null)}>Show all lost deals</button></p>
          )}
          <DataTable
            rows={listRowsFor(deals, listShow, lostFocusId).filter((d) => dealsShow === "all" || isNewLeadDeal(d))}
            columns={listColumns}
            rowKey={(d) => String(d.id)}
            onRowClick={(d) => setOpenDealId(d.id)}
            emptyMessage="No deals on this pipeline yet."
            rowAttrs={(d) => ({ "data-deal-row": String(d.id), title: "Open this deal" })}
          />
        </div>
      ) : (
        <>
          {/* RR-k2.2: a phone shows one stage at a time, with stage tabs and each stage's open count. */}
          {isPhone && (
            <div className="mb-2 overflow-x-auto" data-deals-stage-tabs>
              <FilterPills
                pills={stageTabs(columns, deals).map((t) => ({ key: t.key, label: t.label, count: t.count }))}
                active={String(shownStage?.id ?? "")}
                onChange={(k) => setPhoneStage(Number(k))}
                dataTour="deals-stage-tabs"
              />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3" data-sales-board>
            {boardColumns.map((stage) => {
              const open = dealsIn(deals, stage.id).filter((d) => dealsShow === "all" || isNewLeadDeal(d));
              const totalVal = open.reduce((a, d) => a + Number(d.value || 0), 0);
              return (
                <div key={stage.id} className={`bg-white border border-slate-200 rounded-lg flex flex-col ${isPhone ? "" : "min-h-[300px]"}`} data-stage={stage.name}>
                  <div className="sticky top-0 z-10 rounded-t-lg bg-white px-3 py-2 border-b border-slate-100 flex items-center justify-between" data-stage-header>
                    <span className="text-xs uppercase font-semibold text-slate-700 tracking-wide">{stage.name}</span>
                    <span className="text-[11px] text-slate-600 font-mono" data-stage-count>{open.length} · {money(totalVal)}</span>
                  </div>
                  <div className="flex-1 p-2 space-y-1.5 overflow-y-auto">
                    {open.length === 0 && <div className="text-center text-xs text-slate-400 py-6">No deals</div>}
                    {visibleDeals(open, expandedStages.has(stage.id)).map((d) => {
                      const g = d as GrowthDeal;
                      const who = ownerOf(d);
                      return (
                        <div
                          key={d.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setOpenDealId(d.id)}
                          onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) setOpenDealId(d.id); }}
                          title="Open this deal"
                          className={`group cursor-pointer bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 hover:shadow-sm hover:border-slate-300 transition ${askedDeal === d.id || freshDealId === d.id ? "ring-2 ring-amber-300" : ""}`}
                          data-deal-fresh={freshDealId === d.id ? "1" : undefined}
                          data-deal-card={d.id}
                        >
                          {/* Two lines (Codex r4, 9 Dec 2026): the deal and its amount, then who it is for and when it closes.
                              Win chance, owner and the growth reason are in the deal's window; the growth badge stays. */}
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-medium text-slate-900" title={`${personWords(d)} · ${closeWords(d.expected_close_date)} · ${winChanceOf(d, stages)}% win chance`}>{d.title}</span>
                            <span className="shrink-0 text-sm font-semibold text-emerald-700">{money(d.value)}</span>
                          </div>
                          <div className="truncate text-xs text-slate-700" data-deal-next-line={d.id} data-deal-compact>{dealNextLine(nextFor(d).label, d.expected_close_date, who)}</div>
                          {/* Compact (Codex r4): the card is two short lines; the rest opens on hover or keyboard focus, and always on a phone. */}
                          <div className={isPhone ? "mt-1 space-y-1" : "mt-1 hidden space-y-1 group-hover:block group-focus-within:block"} data-deal-extras={d.id}>
                          <div className="flex items-center gap-1.5 text-xs text-slate-600" title={`${personWords(d)} · ${closeWords(d.expected_close_date)} · ${winChanceOf(d, stages)}% win chance${who ? ` · ${who}` : ""}`}>
                            <span className="truncate"><span data-deal-person>{personWords(d)}</span> · <span data-deal-close>{closeWords(d.expected_close_date)}</span> · <span data-deal-win>{winChanceOf(d, stages)}% win chance</span>{who && <> · <span data-deal-owner>{who}</span></>}</span>
                            {growthBadge(g.growth_kind) && (
                              <span className="shrink-0 rounded bg-emerald-100 px-1 text-[11px] font-semibold text-emerald-800" data-deal-growth={g.growth_kind || ""} title={g.growth_reason || ""}>{growthBadge(g.growth_kind)}</span>
                            )}
                          </div>
                          {lastCallInline(d) && <div className="text-xs font-medium text-emerald-800" data-deal-last-call={d.id}>{lastCallInline(d)}</div>}
                          <DealSignalChips signal={signals?.data?.[String(d.id)]} dealId={d.id} />
                          <DealCardActions
                            deal={d}
                            stages={columns}
                            next={nextFor(d)}
                            gates={gates}
                            measureWords={measureWords}
                            measureLocked={mapsLocked}
                            isPhone={isPhone}
                            onAction={(k) => runAction(d, k)}
                            onMove={(to) => void moveDeal(d.id, to)}
                            onOpen={() => setOpenDealId(d.id)}
                          />
                          </div>
                        </div>
                      );
                    })}
                    {open.length > BOARD_COLUMN_CAP && (
                      <button type="button" data-board-show-more={stage.id}
                        onClick={() => setExpandedStages((prev) => { const n = new Set(prev); if (n.has(stage.id)) n.delete(stage.id); else n.add(stage.id); return n; })}
                        className="w-full rounded-md border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        {expandedStages.has(stage.id) ? "Show fewer" : `Show ${hiddenDealCount(open.length, false)} more`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <DealWindow
        deal={openDeal}
        stages={columns}
        stageName={openDeal ? stageNameOf(openDeal) : ""}
        winChance={openDeal ? winChanceOf(openDeal, stages) : 0}
        owner={openDeal ? ownerOf(openDeal) : null}
        team={ownerChoices(team, you, null)}
        onAssign={(who) => { if (!openDeal) return; void put(`/api/v1/deals/${openDeal.id}`, { owner_user_id: who }).then(() => loadBoard()).catch(() => undefined); }}
        signal={openDeal ? signals?.data?.[String(openDeal.id)] : null}
        growth={openDeal ? { badge: growthBadge((openDeal as GrowthDeal).growth_kind), reason: (openDeal as GrowthDeal).growth_reason } : undefined}
        next={openDeal ? nextFor(openDeal) : dealNextStep({})}
        gates={gates}
        measureWords={measureWords}
        onClose={() => setOpenDealId(null)}
        onOpenPerson={() => {
          if (!openDeal) return;
          // One window at a time: the deal's window closes, the person's opens.
          if (openDeal.contact_id) setOpenPerson({ kind: "contact", id: Number(openDeal.contact_id) });
          else if (openDeal.lead_id) setOpenPerson({ kind: "lead", id: Number(openDeal.lead_id) });
          else return;
          setOpenDealId(null);
        }}
        onAction={(k) => {
          if (!openDeal) return;
          // A step that opens its own window closes this one first, so one window is on screen at a time.
          setOpenDealId(null);
          runAction(openDeal, k);
        }}
        onMove={(to) => { if (openDeal) void moveDeal(openDeal.id, to); }}
      />

      <SparkContactModal
        contactId={openPerson?.kind === "contact" ? openPerson.id : null}
        open={openPerson?.kind === "contact"}
        onClose={() => setOpenPerson(null)}
      />
      <SparkLeadModal
        leadId={openPerson?.kind === "lead" ? openPerson.id : null}
        open={openPerson?.kind === "lead"}
        onClose={() => setOpenPerson(null)}
        onRemoved={() => setOpenPerson(null)}
      />

      <SparkDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={SALES_WORDS.newDeal}
        subtitle={SALES_WORDS.pickPersonHelp}
        footer={
          <>
            <button onClick={() => setDrawerOpen(false)} className="spark-btn spark-btn-secondary" data-deal-cancel>Cancel</button>
            {!person && <span className="mr-auto self-center text-xs text-slate-500" data-create-deal-why>Pick a customer first</span>}
            <button onClick={() => void createDeal()} disabled={!person} title={!person ? "Pick a customer first" : undefined} className="spark-btn spark-btn-primary" data-create-deal>Make the deal</button>
          </>
        }
      >
        <div className="spark-field">
          <label className="spark-field-label">{SALES_WORDS.pickPerson}</label>
          {person ? (
            <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm" data-picked-person>
              <span className="min-w-0">
                <span className="block">{person.name}{person.kind === "lead" ? " (Lead Inbox)" : ""}</span>
                {person.line && <span className="block text-xs text-slate-500">{person.line}</span>}
                {openDealsWords(deals, person) && <span className="block text-xs font-semibold text-amber-800" data-picked-open-deals>{openDealsWords(deals, person)}</span>}
              </span>
              <button className="text-xs text-slate-500 hover:underline" onClick={() => setPerson(null)}>Change</button>
            </div>
          ) : (
            <>
              <input className="spark-field-input" value={peopleSearch} onChange={(e) => setPeopleSearch(e.target.value)} placeholder="Search customers by name or email" autoFocus data-tour="deal-person-search" />
              <div className="mt-1 max-h-56 overflow-y-auto rounded-md border border-slate-100" data-person-results>
                {people.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500">{SALES_WORDS.noPeople}</div>
                ) : pickerList.recent && (
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-600" data-person-recent>{recentPeopleWords(pickerList.more)}</div>
                )}
                {(() => {
                  const groups = groupByOpenDeal(pickerList.shown, deals);
                  const row = (p: Person) => (
                  <button key={`${p.kind}:${p.id}`} onClick={() => { setPerson(p); setForm((f) => ({ ...f, title: f.title || `Deal for ${p.name}` })); }}
                    className="flex w-full items-start justify-between gap-2 px-3 py-1.5 text-left text-xs hover:bg-slate-50" data-person-option={`${p.kind}:${p.id}`}>
                    <span className="min-w-0">
                      <span className="block font-medium text-slate-900">{p.name}</span>
                      {p.line && <span className="block text-[11px] text-slate-500 [overflow-wrap:anywhere]" data-person-line>{p.line}</span>}
                      {openDealsWords(deals, p) && <span className="block text-[11px] font-semibold text-amber-800" data-person-open-deals>{openDealsWords(deals, p)}</span>}
                    </span>
                    <span className="shrink-0 text-slate-400">{p.kind === "lead" ? "Lead Inbox" : "Contact"}</span>
                  </button>
                );
                  return (
                    <>
                      {groups.noDeal.length > 0 && <div className="px-3 pt-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500" data-people-group="no-deal">{NO_DEAL_YET}</div>}
                      {groups.noDeal.map(row)}
                      {groups.hasDeal.length > 0 && <div className="px-3 pt-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-800" data-people-group="has-deal">{HAS_DEAL_ALREADY}</div>}
                      {groups.hasDeal.map(row)}
                    </>
                  );
                })()}
              </div>
            </>
          )}
        </div>
        <div className="spark-field">
          <label className="spark-field-label">{person && form.title === `Deal for ${person.name}` ? "Deal (suggested)" : "Deal"}</label>
          <input className="spark-field-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} onFocus={(e) => e.currentTarget.select()} placeholder={DEAL_WORDS.dealHint} data-tour="deal-title" data-deal-title-input />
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
          <label className="spark-field-label">{DEAL_WORDS.ownerLabel}</label>
          {/* RR-k4.2: the team, set to you. No team list (it could not be read): the typed box, as before. */}
          {team.length > 0 ? (
            <select className="spark-field-select" value={form.owner_user_id} onChange={(e) => setForm({ ...form, owner_user_id: e.target.value })} data-tour="deal-owner" data-deal-owner-select>
              <option value="">{DEAL_WORDS.ownerNobody}</option>
              {ownerChoices(team, you, form.owner_user_id).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <input className="spark-field-input" value={form.owner_user_id} onChange={(e) => setForm({ ...form, owner_user_id: e.target.value })} placeholder="rep@yourbusiness.com" data-tour="deal-owner" />
          )}
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Starting stage</label>
          <select className="spark-field-select" value={form.stage_id || ""} onChange={(e) => setForm({ ...form, stage_id: Number(e.target.value) })} data-tour="deal-stage">
            {columns.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {sameOpenDeal(deals, person, form.title, form.value) && (
          <p className="text-xs text-amber-800" role="status" data-deal-duplicate>
            This person already has an open deal called "{form.title.trim()}" for the same amount. Open that deal instead, or change the name or amount to make a second one.
          </p>
        )}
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

      {outreachFor && (
        <DealOutreachDrawer
          api={{ get, post }}
          target={outreachFor}
          initialTab={outreachFor.tab}
          onChanged={() => void loadBoard()}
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
        <ProposalStudio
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
