// salesApi.ts — every call the Sales & Leads menu pages make, in one place
// (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, pieces 2, 3, 4, 7 and 9).
//
// LUMEN and OLIVER were being built beside this, so each contract lives here
// once and the pages only call these functions: when an answer's shape moves,
// this file and its test change, not five screens. PURE apart from the `get` /
// `post` / `put` it is handed (the useSparkApi / useOliverApi functions), so
// test/sales-leads-menu.test.mjs runs it with fakes.
//
//   LUMEN  GET  /api/v1/deals/forecast?from&to&pipeline_id&owner_user_id&stage_id&source
//          GET  /api/v1/deals/follow-up-templates
//          POST /api/v1/deals/:id/follow-up { template_key }
//          GET  /api/v1/deals/sales-booking-page      PUT the same
//          GET  /api/v1/deals/booking-pages          (the sales page first, kind 'sales')
//          GET  /api/v1/deals?limit=200               (which deal holds which proposal)
//          GET  /api/v1/deals/signals?ids=            (the proposal's tracking chip)
//   OLIVER GET  /proposals                            ({ proposals, summary })
//          GET  /proposals/approvals                  ({ you_approve, waiting })
import { normalizeForecast, type ForecastFilters, type SalesForecast } from "./salesForecast";
import type { SignalsAnswer } from "./salesSignals";
import type { WaitingApproval } from "./salesAuthority";

type Get = <T>(path: string) => Promise<T>;
type Post = <T>(path: string, body: unknown) => Promise<T>;
type Put = <T>(path: string, body: unknown) => Promise<T>;

/* ── the forecast ───────────────────────────────────────────────────── */

/** The forecast's address with only the filters that are set. PURE. */
export function forecastPath(f: ForecastFilters = {}): string {
  const q = new URLSearchParams();
  const put = (k: string, v: unknown) => { if (v !== null && v !== undefined && String(v).trim() !== "") q.set(k, String(v)); };
  put("from", f.from); put("to", f.to); put("pipeline_id", f.pipeline_id);
  put("owner_user_id", f.owner_user_id); put("stage_id", f.stage_id); put("source", f.source);
  const s = q.toString();
  return `/api/v1/deals/forecast${s ? `?${s}` : ""}`;
}

export async function getForecast(get: Get, f: ForecastFilters = {}): Promise<SalesForecast> {
  const r = await get<{ data?: unknown }>(forecastPath(f));
  return normalizeForecast(r?.data ?? r);
}

/* ── Follow up (a Sales template run for one deal) ───────────────────── */

export interface FollowUpTemplate { key: string; name: string; description: string; locked: boolean; needs: string | null }

export async function getFollowUpTemplates(get: Get): Promise<FollowUpTemplate[]> {
  const r = await get<{ data?: FollowUpTemplate[] }>("/api/v1/deals/follow-up-templates");
  const rows = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? (r as unknown as FollowUpTemplate[]) : [];
  return rows.map((t) => ({ key: String(t.key), name: String(t.name || t.key), description: String(t.description || ""), locked: !!t.locked, needs: t.needs || null }));
}

/** The address a Follow up starts on: the deal's, or the contact's (the same template, for that one person). */
export function followUpPath(target: { kind: "deal" | "contact"; id: number }): string {
  return target.kind === "deal" ? `/api/v1/deals/${target.id}/follow-up` : `/api/v1/deals/people/${target.id}/follow-up`;
}

export async function startFollowUp(post: Post, target: { kind: "deal" | "contact"; id: number }, templateKey: string): Promise<{ flow_id: string | number | null; run_id: string | number | null }> {
  const r = await post<{ data?: { flow_id?: string | number; run_id?: string | number } }>(followUpPath(target), { template_key: templateKey });
  return { flow_id: r?.data?.flow_id ?? null, run_id: r?.data?.run_id ?? null };
}

/** Where a started Follow up shows: Journeys, the run's own page when the API says which. */
export function followUpRunRoute(run: { flow_id: string | number | null; run_id: string | number | null }): string {
  return run.flow_id ? `/app/services/spark_journey_builder?flow=${encodeURIComponent(String(run.flow_id))}` : "/app/services/spark_journey_builder";
}

/* ── the sales booking page ─────────────────────────────────────────── */

export interface AvailabilityWindow { day_of_week: number; start_time: string; end_time: string }
export interface SalesBookingPage {
  booking_page_id: string | null; title: string; slug: string | null; url: string | null;
  duration_minutes: number; availability: AvailabilityWindow[]; is_active: boolean; intro?: string | null;
}

/** The answer as the page uses it: windows always an array (OLIVER stores them as JSON text). PURE. */
export function normalizeBookingPage(raw: unknown): SalesBookingPage | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  let windows: unknown = p.availability ?? p.availability_windows ?? [];
  if (typeof windows === "string") { try { windows = JSON.parse(windows); } catch { windows = []; } }
  return {
    booking_page_id: p.booking_page_id ? String(p.booking_page_id) : null,
    title: String(p.title || ""),
    slug: p.slug ? String(p.slug) : null,
    url: p.url ? String(p.url) : null,
    duration_minutes: Number(p.duration_minutes) || 30,
    availability: Array.isArray(windows) ? (windows as AvailabilityWindow[]) : [],
    is_active: p.is_active === true || p.is_active === 1,
    intro: typeof p.intro === "string" ? p.intro : (typeof p.description === "string" ? p.description : null),
  };
}

export async function getSalesBookingPage(get: Get): Promise<SalesBookingPage | null> {
  const r = await get<{ data?: { page?: unknown } }>("/api/v1/deals/sales-booking-page");
  return normalizeBookingPage(r?.data?.page ?? null);
}

export async function saveSalesBookingPage(put: Put, page: Omit<SalesBookingPage, "booking_page_id" | "slug" | "url">): Promise<SalesBookingPage | null> {
  const r = await put<{ data?: { page?: unknown } }>("/api/v1/deals/sales-booking-page", {
    title: page.title, duration_minutes: page.duration_minutes, availability: page.availability,
    is_active: page.is_active, intro: page.intro ?? null,
  });
  return normalizeBookingPage(r?.data?.page ?? null);
}

/** The booking page a deal card's Booking link starts on: the sales page, else the first. PURE. */
export function defaultBookingPageId(pages: Array<{ booking_page_id: string; kind?: string | null }>): string {
  return (pages.find((p) => p.kind === "sales") || pages[0])?.booking_page_id || "";
}

/* ── the Proposals list ─────────────────────────────────────────────── */

export interface ProposalsAnswer {
  proposals: OliverProposal[];
  deals: Array<{ id: number; title: string; proposal_id?: string | null }>;
  signals: SignalsAnswer | null;
  approvals: WaitingApproval[];
}
export interface OliverProposal {
  proposal_id: string; proposal_number?: string | null; title?: string | null; status: string;
  total?: number | null; pricing_basis?: string | null; basis_totals_words?: string | null; sent_at?: string | null; created_at?: string | null;
  viewed_count?: number | null; last_viewed_at?: string | null; contact_id?: string | null;
  customer_name?: string | null; customer_company?: string | null;
  /** When the customer asked for a change and it has not been answered (not sent by OLIVER's list yet). */
  changes_requested_at?: string | null;
}

/**
 * Everything the Proposals page shows, in as few calls as it takes: OLIVER's
 * list (the one the Quotes & Proposals page reads), the deals that hold a
 * proposal, their tracking (one signals call, as the Deals board makes), and,
 * when the plan has approval, the proposals waiting. The extras fail soft: the
 * list still shows with OLIVER's own status.
 */
export async function getProposalsList(spark: { get: Get }, oliver: { get: Get }, withApprovals: boolean): Promise<ProposalsAnswer> {
  const p = await oliver.get<{ proposals?: OliverProposal[] } | OliverProposal[]>("/proposals");
  const proposals = Array.isArray(p) ? p : Array.isArray(p?.proposals) ? p.proposals : [];
  let deals: ProposalsAnswer["deals"] = [];
  try {
    const d = await spark.get<{ data?: ProposalsAnswer["deals"] }>("/api/v1/deals?limit=200");
    deals = (d?.data || []).filter((x) => x.proposal_id);
  } catch { /* no deals on this plan: the Deal column stays empty */ }
  let signals: SignalsAnswer | null = null;
  if (deals.length) {
    try { signals = await spark.get<SignalsAnswer>(`/api/v1/deals/signals?ids=${deals.map((x) => x.id).slice(0, 200).join(",")}`); } catch { signals = null; }
  }
  let approvals: WaitingApproval[] = [];
  if (withApprovals) {
    try { approvals = (await oliver.get<{ waiting?: WaitingApproval[] }>("/proposals/approvals"))?.waiting || []; } catch { approvals = []; }
  }
  return { proposals, deals, signals, approvals };
}
