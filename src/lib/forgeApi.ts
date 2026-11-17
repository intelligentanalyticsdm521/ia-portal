/**
 * forge-api client — FORGE / HESTIA non-profit case management.
 *
 * Mirrors the arionApi/platformApi shape: caller supplies baseUrl, bearer token
 * and tenantId; nothing here reads app state directly.
 */
import type { PersonOutcome } from '../pages/forge/forgePersonOutcome';
import {
  fallbackFileName, fileNameFromDisposition, reportExportQuery,
  type ReportColumn, type ReportFormat,
} from '../pages/forge/forgeReportFormat';

export class ForgeApiError extends Error {
  status: number;
  /** The API's own sentence for a refusal ("Fill in the amount, then save
   *  again.", "Your role (Board member) can look at records but not change
   *  them…", "“Active” is locked. …"), when it sent one; null when it did not.
   *  Written for a person; safe to show beside the control that was pressed.
   *  `message` stays the machine code for logs. */
  userMessage: string | null;
  /** The field a refusal is about, when the API named one. */
  field?: string;
  /** The API's code for a refusal it explained in words ({ error: <code>,
   *  message: <sentence> }) — set only then; absent for every other failure. */
  code?: string;
  constructor(
    status: number, message: string,
    extra: { userMessage?: string | null; field?: string; code?: string } = {},
  ) {
    super(message);
    this.name = 'ForgeApiError';
    this.status = status;
    this.userMessage = extra.userMessage ?? null;
    this.field = extra.field;
    this.code = extra.code;
  }
}

export interface ForgeParams {
  baseUrl: string;
  bearerToken: string;
  tenantId: string;
}

export type EntityKey =
  | 'clients' | 'providers' | 'assistance' | 'services'
  | 'funders' | 'applications' | 'volunteers' | 'relationships'
  // Phase 2 — the constituent record and the fundraising ledger.
  | 'people' | 'funds' | 'campaigns' | 'donations' | 'pledges' | 'recurring'
  // Phase 3 — requests for help, before anyone is a client (D6).
  | 'intake'
  // Phase 3, stream V — a volunteer's hours and a client's outcomes (tabs, no screen of their own).
  | 'volunteer_hours' | 'outcomes'
  // Phase 3, stream P — payments made against an assistance award (a tab on the award, D14).
  | 'assistance_payments';

/** The headline a list screen leads with — what this screen IS, in numbers. */
export interface ListSummary {
  tiles: Array<{ key: string; label: string; hint?: string; money?: boolean; warnIfAny?: boolean }>;
  values: Record<string, number | null>;
}

export interface ListResult<T = Record<string, unknown>> {
  entity: string;
  page: number;
  pageSize: number;
  total: number;
  summary?: ListSummary | null;
  data: T[];
}

/**
 * The same rows the list route returns, with no page in them. A separate route
 * rather than `pageSize=25000` on the list: the list is what a screen renders
 * and is capped for that reason, and an export that worked only because the cap
 * happened to be loose would break the day the cap moved.
 */
export interface ExportResult<T = Record<string, unknown>> {
  entity: string;
  total: number;
  /** The row ceiling was hit — the file is a subset and must say so. */
  truncated: boolean;
  data: T[];
}

export interface DashboardStats {
  clients: number;
  active_assistance: number;
  active_services: number;
  providers: number;
  funders: number;
  volunteers: number;
  needs_review: number;
  total_assistance_value: number | null;
  active_monthly_cost: number | null;
}

/** The fundraising half of the dashboard, added in Phase 2. */
export interface FundraisingSnapshot {
  fiscal_year: number | null;
  raised_this_fy: number;
  donors_this_fy: number;
  raised_last_fy: number;
  /** The prior year cut at the same point in its fiscal calendar as today. */
  raised_last_fy_to_date: number;
  days_into_fiscal_year: number;
  /** Measured against raised_last_fy_to_date, not the prior year's total. */
  year_over_year_percent: number | null;
  acknowledgements_outstanding: number;
  pledges_outstanding: number;
  active_recurring: number;
  failed_recurring: number;
  lapsed_donors: number;
  grant_reports_due: number;
  grants_pending: number;
  people_served_all_time: number;
}

/** The people half of the Overview (Phase 3, stream V). */
export interface PeopleSnapshot {
  /** The calendar year "this year" means. */
  year: number;
  volunteer_hours_this_year: number;
  /** People flagged for review that the person looking can open. */
  people_to_review: number;
}

export interface DashboardResponse {
  stats: DashboardStats;
  /** Phase 3 intake: null (and no tile) while the organization has intake off. */
  intake?: { new_requests: number } | null;
  /** null when this database has no hours or people tables yet. */
  people?: PeopleSnapshot | null;
  /** null when this database has no fundraising tables (production today). */
  fundraising?: FundraisingSnapshot | null;
  /** The fundraising figures failed to load; the program numbers did not. */
  fundraisingUnavailable?: boolean;
  servicesByType: Array<{ provider_type: string; n: number }>;
  recentApplications: Array<{
    application_id: string | number;
    funder_name: string | null;
    applied_date: string | null;
    decision_type: string | null;
    amount_applied_for: number | null;
    amount_awarded: number | null;
    reporting_due_date: string | null;
  }>;
}

export interface NoteRow {
  note_id: number;
  body: string | null;
  note_date: string | null;
  /** JSON. Notes carried over from the old volunteer system keep the event
   *  date, campaign and shift here (see forgeNotes.ts). */
  custom_json?: string | null;
  created_by: string | null;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
}

export interface ActivityRow {
  activity_id: number;
  action: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  /** A reference field's record names (forge-api names them; null when hidden). */
  old_label?: string | null;
  new_label?: string | null;
  actor: string | null;
  occurred_at: string;
}

export interface ClientOverview {
  client: Record<string, unknown>;
  assistance: Array<Record<string, unknown>>;
  services: Array<Record<string, unknown>>;
  relationships: Array<Record<string, unknown>>;
  notes: NoteRow[];
  activity: ActivityRow[];
  totals: { total_assistance: number | null; assistance_count: number };
}

export type LookupSets = Record<string, { label: string; values: Array<{ id: number; value: string }> }>;

async function request<T>(
  params: ForgeParams,
  path: string,
  init?: { method?: string; body?: unknown }
): Promise<T> {
  const res = await fetch(`${params.baseUrl}${path}`, {
    method: init?.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${params.bearerToken}`,
      'Content-Type': 'application/json',
      /* x-tenant-key is the platform convention every other client sends
         (arionApi, platformApi). forge-api reads it first and still accepts
         the x-tenant-id this used to send, so this is no flag-day. */
      'x-tenant-key': params.tenantId,
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) {
    let detail = res.statusText;
    let userMessage: string | null = null;
    let field: string | undefined;
    let code: string | undefined;
    try {
      const j = await res.json();
      detail = j?.error || j?.details || detail;
      /* A refusal carries a sentence for the person; everything else keeps
         only the code. */
      if (typeof j?.message === 'string' && j.message.trim()) {
        userMessage = j.message;
        code = typeof j?.error === 'string' && j.error ? j.error : 'refused';
      }
      if (typeof j?.field === 'string') field = j.field;
    } catch { /* keep statusText */ }
    throw new ForgeApiError(res.status, detail, { userMessage, field, code });
  }
  return res.json() as Promise<T>;
}

function qs(query: Record<string, string | number | boolean | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== '') p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const getDashboard = (p: ForgeParams) =>
  request<{ data: DashboardResponse }>(p, '/forge/dashboard').then((r) => r.data);

export const listEntity = <T = Record<string, unknown>>(
  p: ForgeParams,
  entity: EntityKey,
  query: Record<string, string | number | boolean | undefined> = {}
) => request<ListResult<T>>(p, `/forge/${entity}${qs(query)}`);

/**
 * Every row a set of list parameters matches, for a file. Takes the SAME query
 * as listEntity — search, sort, filters, includeArchived — minus the paging, so
 * the file holds the list the person is looking at rather than a second,
 * differently-filtered list that happens to share a name.
 */
export const exportEntity = <T = Record<string, unknown>>(
  p: ForgeParams,
  entity: EntityKey,
  query: Record<string, string | number | boolean | undefined> = {}
) => request<ExportResult<T>>(p, `/forge/${entity}/export${qs(query)}`);

/** One row of a spreadsheet, keyed by field key (or the entity's id column). */
export type ImportRow = Record<string, string | number | null>;

export interface ImportPreview {
  counts: { create: number; update: number; error: number; warning: number };
  rows: Array<{
    index: number;
    action: 'create' | 'update' | 'error';
    matchedId: string | null;
    errors: string[];
    warnings: string[];
  }>;
  /** Columns the entity has no home for. Named, never silently dropped. */
  ignoredColumns: string[];
}

export interface ImportResult {
  created: number;
  updated: number;
  failed: number;
  errors: Array<{ index: number; message: string }>;
  ignoredColumns: string[];
}

/** The API's own ceiling per request; the caller batches to it. */
export const IMPORT_BATCH = 500;

/** What WOULD happen. Writes nothing. */
export const previewImport = (p: ForgeParams, entity: EntityKey, rows: ImportRow[]) =>
  request<ImportPreview>(p, `/forge/${entity}/import/preview`, { method: 'POST', body: { rows } });

/** Do it. Same classification, performed. */
export const commitImport = (p: ForgeParams, entity: EntityKey, rows: ImportRow[]) =>
  request<ImportResult>(p, `/forge/${entity}/import`, { method: 'POST', body: { rows } });

export const getEntityRow = <T = Record<string, unknown>>(p: ForgeParams, entity: EntityKey, id: string | number) =>
  request<{ data: T }>(p, `/forge/${entity}/${id}`).then((r) => r.data);

/* `person` says what happened to the person behind a client or volunteer
   (forgePersonOutcome.ts); absent for other record types. */
export const createEntityRow = (p: ForgeParams, entity: EntityKey, body: Record<string, unknown>) =>
  request<{ data: Record<string, number>; person?: PersonOutcome }>(p, `/forge/${entity}`, { method: 'POST', body });

/* Add hours > Several days (13 Nov 2026): one Hours entry per day, saved all
   or none in one call; a refused day is named in words in the error. */
export const createVolunteerHoursBatch = (p: ForgeParams, body: {
  volunteer_id: string | number; activity_type?: string | null; days: Array<{ worked_on: string; hours: string | number }>;
}) => request<{ data: { created: number; total_hours: number; ids: number[] } }>(p, '/forge/volunteer_hours/batch', { method: 'POST', body });

export const updateEntityRow = (p: ForgeParams, entity: EntityKey, id: string | number, body: Record<string, unknown>) =>
  request<{ ok: boolean; person?: PersonOutcome }>(p, `/forge/${entity}/${id}`, { method: 'PATCH', body });

export const archiveEntityRow = (p: ForgeParams, entity: EntityKey, id: string | number, restore = false) =>
  request<{ ok: boolean }>(p, `/forge/${entity}/${id}${restore ? '?restore=true' : ''}`, { method: 'DELETE' });

/** Clear a record's review flag and record the decision in its notes — one
 *  act on the server, so the note can never claim a flag was cleared when it
 *  was not. 409 = it was already cleared. */
export const markReviewed = (p: ForgeParams, entity: EntityKey, id: string | number) =>
  request<{ ok: boolean; note_id: number }>(p, `/forge/${entity}/${id}/mark-reviewed`, { method: 'POST' });

/* ---------------- Phase 3: who can do what ---------------- */

/** Mirrors lib/access.js in forge-api. The API enforces; screens only mirror. */
export type HestiaRole = 'admin' | 'staff' | 'board' | 'read_only' | 'volunteer';

export interface MyAccess {
  role: HestiaRole;
  roleLabel: string;
  /** 'unknown': a stored role nobody recognises, treated as read only. */
  roleSource: 'assigned' | 'default' | 'account' | 'support' | 'unknown';
  roleSourceLabel: string | null;
  can: {
    self: boolean; read: boolean; write: boolean; import: boolean;
    manage_access: boolean; manage_organisation: boolean;
    record_board_decision: boolean; see_sensitive: boolean;
    /** Change the organization's own dropdown lists, fields and record names (administrators). */
    configure?: boolean;
  };
  /** Staff limited to the clients assigned to them. */
  restrictedToAssigned: boolean;
  userId: string | null;
  /** The organization's HESTIA plan (standard | pro | premium); absent from an API older than the plan ladder (17 Nov 2026). */
  plan?: string | null;
  /** "HESTIA Standard" */
  planLabel?: string | null;
  planPriceMonthly?: number | null;
  /** Each row of the plan table (pages/forge/hestiaPlanLadder.json): the plan that has it, and whether this plan is below it. */
  planFeatures?: Record<string, { plan: string; locked: boolean }>;
}

export interface OrgMember {
  user_id: string; full_name: string | null; email: string | null;
  /** false: an administrator turned this person's HESTIA access off (they can't sign in to it). */
  hestia_access?: boolean;
}

export interface AccessUser extends OrgMember {
  role: HestiaRole;
  role_label: string;
  source: MyAccess['roleSource'];
  source_label: string | null;
  /** The account owner made this person read-only everywhere; HESTIA cannot lift it. */
  locked: boolean;
  is_me: boolean;
}

export interface AccessSettings {
  restrict_staff_to_assigned: boolean;
  updated_at: string | null;
  updated_by: string | null;
}

export const getMyAccess = (p: ForgeParams) =>
  request<{ data: MyAccess }>(p, '/forge/me/access').then((r) => r.data);

export const listOrgMembers = (p: ForgeParams) =>
  request<{ data: OrgMember[] }>(p, '/forge/members').then((r) => r.data);

export const listAccessUsers = (p: ForgeParams) =>
  request<{
    data: AccessUser[];
    roles: Array<{ key: HestiaRole; label: string }>;
    settings: AccessSettings;
  }>(p, '/forge/access/users');

export const setUserRole = (p: ForgeParams, userId: string, role: HestiaRole) =>
  request<{ data: { user_id: string; role: HestiaRole; role_label: string; source: MyAccess['roleSource']; source_label: string | null } }>(
    p, `/forge/access/users/${encodeURIComponent(userId)}`, { method: 'PUT', body: { role } }
  ).then((r) => r.data);

export const saveAccessSettings = (p: ForgeParams, body: { restrict_staff_to_assigned: boolean }) =>
  request<{ data: AccessSettings }>(p, '/forge/access/settings', { method: 'PUT', body }).then((r) => r.data);

export const getClientOverview = (p: ForgeParams, id: string | number) =>
  request<{ data: ClientOverview }>(p, `/forge/clients/${id}/overview`).then((r) => r.data);

export const getLookups = (p: ForgeParams) =>
  request<{ data: LookupSets }>(p, '/forge/lookups').then((r) => r.data);

export const getNotes = (p: ForgeParams, entity: EntityKey, id: string | number) =>
  request<{ data: NoteRow[] }>(p, `/forge/${entity}/${id}/notes`).then((r) => r.data);

export const addNote = (p: ForgeParams, entity: EntityKey, id: string | number, body: string) =>
  request<{ data: { note_id: number } }>(p, `/forge/${entity}/${id}/notes`, { method: 'POST', body: { body } });

export const getActivity = (p: ForgeParams, entity: EntityKey, id: string | number) =>
  request<{ data: ActivityRow[] }>(p, `/forge/${entity}/${id}/activity`).then((r) => r.data);

/* ---------------- Phase 2: reports ---------------- */

export interface ReportSummary {
  key: string;
  title: string;
  group: string;
  description: string;
  filters: string[];
  /** Phase 3 stream P: what each filter is (its words, choices and default). Absent on the older reports. */
  filterDefs?: ReportFilterDef[];
  /** Reports redesign (13 Nov 2026): the area of the Reports screen it sits in. */
  area?: ReportAreaKey | null;
}

/** The Reports screen's areas (lib/reportAreas.js in forge-api). */
export type ReportAreaKey = 'overview' | 'programs' | 'fundraising' | 'grants' | 'money';

/** One way to narrow a program report (stream P), as the API describes it. */
export interface ReportFilterDef {
  key: string;
  label: string;
  type: 'choice' | 'date' | 'text' | 'lookup';
  /** For 'lookup': the organization's own list it picks from. */
  lookup?: string;
  /** What a blank means, in words ("Every status"). */
  emptyLabel?: string;
  choices?: Array<{ value: string | number; label: string }>;
  default: string | number | null;
}

/** How a report column is written: money as $1,234.00, a date as Oct 10, 2026, a count as 1,234. */
export type ReportColumnKind = 'text' | 'count' | 'money' | 'date' | 'number';
export interface ReportColumnDef { key: string; label: string; kind: ReportColumnKind }

export interface ReportResult<T = Record<string, unknown>> {
  key: string;
  title: string;
  group: string;
  description: string;
  generatedAt: string;
  rowCount: number;
  /** True when the row limit was hit — the report is partial and says so. */
  truncated: boolean;
  /** Sent only when the table was cut at its row limit: the small chart's counts over the
   *  whole report (People by role, Lapsed donors), so the chart is never the first rows only. */
  chartCounts?: { column: string; items: Array<{ value: unknown; count: number }> };
  columns: string[];
  /** What each column is, in words (heading, kind, a code list's labels) —
   *  the same description the CSV, Excel and PDF files are made from. */
  columnInfo?: ReportColumn[];
  /** Sentences every copy of the report carries (the basis of a total). */
  notes?: string[];
  /** The filters it ran with, in words. */
  filtersApplied?: Array<{ label: string; value: string }>;
  data: T[];
  /* Phase 3 stream P (the program reports) — absent on the older reports. */
  columnDefs?: ReportColumnDef[];
  /** The total line, worked out from the rows shown; null when a total would mislead. */
  totals?: { label: string; values: Record<string, unknown> } | null;
  /** Sentences above the table (a count of different people, which is not a sum of the rows). */
  summary?: string[];
  /** What was counted and what was not — the status basis of every money total among them. */
  basis?: string[];
  /** The one sentence to show when there are no rows. */
  emptyMessage?: string;
  /** The values the report ran with, defaults filled in. */
  params?: Record<string, string | number | null>;
}

export const listReports = (p: ForgeParams) =>
  request<{ data: ReportSummary[] }>(p, '/forge/reports').then((r) => r.data);

/** The catalogue with the areas this person is shown, and whether the Board summary is one of them. */
export interface ReportCatalogue {
  data: ReportSummary[];
  areas?: Array<{ key: ReportAreaKey; label: string; shown: boolean }>;
  boardSummary?: boolean;
}
export const listReportCatalogue = (p: ForgeParams) => request<ReportCatalogue>(p, '/forge/reports');

/* ---------------- Reports redesign (13 Nov 2026): the dashboards ---------------- */

export type DashFormat = 'count' | 'money' | 'percent' | 'hours';
export interface DashKpi {
  key: string; label: string; format: DashFormat; value: number | null; compare: number | null;
  /** True when a rise is good news (gifts), false when it is not (reports past due). */
  up: boolean; spark: number[] | null; note: string | null; report: string | null;
  /** The feature this needs is off, in words; no figure is shown. */
  off: string | null; tip: string | null;
}
export interface DashSeries { name: string; tone: 'd1' | 'd2' | 'd3' | 'd4' | 'cmp'; values: Array<number | null>; dashed?: boolean }
export interface DashVisual {
  key: string; title: string; what: string;
  kind: 'line' | 'bars' | 'columns' | 'donut' | 'funnel' | 'goal' | 'pairs' | 'list' | 'timeline';
  report: string | null; area: ReportAreaKey | null; format: DashFormat;
  off: string | null; empty: string | null; sensitive: boolean;
  /** Clicking a bar filters the whole page by this slicer. */
  slicer: 'county' | 'program' | 'fund' | null; legend: string[] | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
}
export interface DashInsight {
  key: string; area: ReportAreaKey; report: string; short: string; what: string; why: string; todo: string[];
}
export interface ReportDashboard {
  area: ReportAreaKey; title: string; subtitle: string; today: string;
  period: { key: string; label: string; from: string; to: string } | null;
  compare: { key: 'ly' | 'pp'; label: string; from: string; to: string };
  fy: number | null;
  applied: { county: string | null; program: string | null; fund: string | null };
  slicers: Array<'period' | 'compare' | 'county' | 'program' | 'fund' | 'fy'>;
  lists: { counties?: string[]; programs?: string[]; funds?: Array<{ value: string; label: string }>; fiscalYears?: Array<{ value: number; label: string }> };
  kpis: DashKpi[]; visuals: DashVisual[]; well: DashInsight[]; focus: DashInsight[];
  nothingWell: string; nothingFocus: string;
  areas: Array<{ key: ReportAreaKey; label: string; shown: boolean }>;
}
export interface DashboardQuery {
  area: ReportAreaKey; period?: string; compare?: string; county?: string; program?: string; fund?: string; fy?: string | number;
}
export const getReportDashboard = (p: ForgeParams, q: DashboardQuery) =>
  request<{ data: ReportDashboard }>(p, `/forge/reports/dashboard${qs(q as unknown as Record<string, string | number | undefined>)}`).then((r) => r.data);

/* What board members see in Reports (administrators; Roles screen). */
export interface BoardReportsSetting {
  areas: Array<{
    key: ReportAreaKey; label: string; shown: boolean;
    reports: Array<{ key: string; title: string; shown: boolean; locked: boolean; locked_words: string | null }>;
  }>;
  board_summary: { key: string; label: string; shown: boolean };
  hidden: string[];
  updated_at: string | null;
  updated_by: string | null;
}
export const getBoardReports = (p: ForgeParams) =>
  request<{ data: BoardReportsSetting }>(p, '/forge/access/board-reports').then((r) => r.data);
export const saveBoardReports = (p: ForgeParams, hidden: string[]) =>
  request<{ data: BoardReportsSetting }>(p, '/forge/access/board-reports', { method: 'PUT', body: { hidden } }).then((r) => r.data);

/** An older report's filters as dropdowns of what it holds, in words (a program report's come with the catalogue). */
export const reportFilters = (p: ForgeParams, key: string) =>
  request<{ data: ReportFilterDef[] }>(p, `/forge/reports/${key}/filters`).then((r) => r.data);

export const runReport = <T = Record<string, unknown>>(
  p: ForgeParams,
  key: string,
  filters: Record<string, string | number | undefined> = {}
) => request<ReportResult<T>>(p, `/forge/reports/${key}${qs(filters)}`);

/* ---------------- Phase 3 stream P: the board one-pager and the yearly limit ---------------- */

export interface BoardLine { label: string; value: string | number; kind: ReportColumnKind }
export interface BoardSection {
  key: string;
  title: string;
  lines?: BoardLine[];
  table?: { columnDefs: ReportColumnDef[]; rows: Array<Record<string, unknown>> };
  /** The organization has this turned off: said instead of figures. */
  off?: string;
  /** Nothing to list. */
  empty?: string;
}
export interface BoardSummary {
  title: string;
  asOf: string;
  generatedAt: string;
  period: { start: string; end: string; label: string };
  sections: BoardSection[];
  basis: string[];
}

export const getBoardSummary = (p: ForgeParams) =>
  request<{ data: BoardSummary }>(p, '/forge/board-summary').then((r) => r.data);

/**
 * The board one-pager as a PDF (scope D16), drawn by the API from the same
 * figures and sentences as the page. `timeZone` is the reader's, for
 * "Generated …" and the date in the file name.
 */
export const downloadBoardSummaryPdf = async (p: ForgeParams, timeZone?: string): Promise<DownloadedFile> => {
  const res = await fileRequest(p, `/forge/board-summary/pdf${timeZone ? `?tz=${encodeURIComponent(timeZone)}` : ''}`);
  return {
    blob: await res.blob(),
    fileName: fileNameFromDisposition(res.headers.get('Content-Disposition'), 'board-summary.pdf'),
    rows: null,
    truncated: false,
  };
};

/** The yearly-limit check behind the Assistance form's warning (and the payment form's). */
export interface CapCheck {
  applies: boolean;
  reason?: 'off' | 'counts_other';
  counts?: 'awarded' | 'paid';
  year_label?: string;
  yearly_limit?: number;
  used_before?: number;
  after?: number;
  over?: boolean;
  /** The warning to show, or null when the amount stays within the limit. */
  message?: string | null;
  basis?: string;
}

export const checkAssistanceCap = (p: ForgeParams, query: Record<string, string | number | undefined>) =>
  request<{ data: CapCheck }>(p, `/forge/assistance/cap-check${qs(query)}`).then((r) => r.data);

/** A file the API made: its bytes, its name, and (for a report) how many rows it holds. */
export interface DownloadedFile {
  blob: Blob;
  fileName: string;
  rows: number | null;
  /** The report hit its row limit: the file is the first part only. */
  truncated: boolean;
}

/**
 * A report as a file — CSV, Excel or PDF — made by the API from the same run
 * the screen shows, with the report's own checks (role, caseload, a feature
 * that is off). `filters` are the screen's; `timeZone` is the reader's, for
 * "Generated …" and the date in the file name.
 */
export const downloadReport = async (
  p: ForgeParams, key: string, format: ReportFormat,
  filters: Record<string, string | number | undefined> = {}, timeZone?: string,
): Promise<DownloadedFile> => {
  const res = await fileRequest(p, `/forge/reports/${encodeURIComponent(key)}/export${reportExportQuery(filters, format, timeZone)}`);
  const rows = res.headers.get('X-Report-Rows');
  return {
    blob: await res.blob(),
    fileName: fileNameFromDisposition(res.headers.get('Content-Disposition'), fallbackFileName(key, format)),
    rows: rows === null || rows === '' ? null : Number(rows),
    truncated: res.headers.get('X-Report-Truncated') === '1',
  };
};

/* ---------------- Phase 2: receipting ---------------- */

export interface ReceiptRow {
  receipt_id: number;
  receipt_no: string;
  receipt_kind: 'per_gift' | 'year_end';
  tax_year: number | null;
  total_amount: number;
  deductible_amount: number;
  issued_at: string | null;
  delivery: string | null;
  donation_id: number | null;
  donor_name: string;
  donor_email: string | null;
  created_at: string;
  created_by: string | null;
  /** 0 when the receipt covers donated property only: it states no deductible figure. */
  has_cash_gift?: number;
  /** The receipt's live email, if any (one per receipt), and when it went. */
  email_stage?: 'waiting' | 'sending' | 'sent' | null;
  emailed_at?: string | null;
}

export interface ReceiptGenerateResult {
  taxYear: number;
  kind: string;
  preview: boolean;
  generated: number;
  skipped: number;
  /** Phase 3 (D18): set only while "Email acknowledgements to donors" is on —
   *  what this run put in Waiting to send, and who could not be (no address). */
  email?: { queued: number; skipped: OutboundSkip[]; failed?: boolean; message?: string } | null;
  receipts: Array<{
    receipt_id?: number;
    receipt_no?: string;
    donor_name: string;
    gift_count?: number;
    total_amount?: number;
    deductible_amount?: number;
    body?: string;
    skipped?: boolean;
    reason?: string;
  }>;
}

export const listReceipts = (p: ForgeParams, query: { taxYear?: number; personId?: number } = {}) =>
  request<{ data: ReceiptRow[] }>(p, `/forge/receipts${qs(query)}`).then((r) => r.data);

export const getReceipt = (p: ForgeParams, id: number) =>
  request<{ data: ReceiptRow & { body_snapshot: string } }>(p, `/forge/receipts/${id}`).then((r) => r.data);

/**
 * An ISSUED acknowledgement or year-end statement as a PDF, printed by the
 * API from its stored wording. A receipt that was never issued has none (the
 * API refuses, in words).
 */
export const downloadReceiptPdf = async (p: ForgeParams, id: number, receiptNo: string): Promise<DownloadedFile> => {
  const res = await fileRequest(p, `/forge/receipts/${id}/pdf`);
  return {
    blob: await res.blob(),
    fileName: fileNameFromDisposition(res.headers.get('Content-Disposition'), `acknowledgement-${receiptNo}.pdf`),
    rows: null,
    truncated: false,
  };
};

export const generateReceipts = (
  p: ForgeParams,
  body: { taxYear: number; kind: 'per_gift' | 'year_end'; personId?: number; donationId?: number; preview?: boolean }
) => request<ReceiptGenerateResult>(p, '/forge/receipts/generate', { method: 'POST', body });

/* ---------------- Phase 2: settings, payments, designations, roles ---------------- */

export interface OrgSettings {
  legal_name: string | null;
  ein: string | null;
  fiscal_year_start_month: number;
  street: string | null;
  city: string | null;
  state_province: string | null;
  postal_code: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  receipt_signer_name: string | null;
  receipt_signer_title: string | null;
  receipt_statement: string | null;
  receipt_prefix: string;
  /** "Collect demographics": the client form asks date of birth, gender, … OFF by default. */
  collect_demographics?: boolean;
  /** "Record units of service": the service form asks how many, and of what. OFF by default. */
  record_service_units?: boolean;
  /* Phase 3 stream P (D13): the yearly assistance limit. OFF by default. */
  assistance_cap_on?: boolean;
  assistance_cap_amount?: number;
  assistance_cap_year?: 'calendar' | 'fiscal';
  assistance_cap_counts?: 'awarded' | 'paid';
  /** "Track funder reports sent" (D15): the Funding Applications form asks when each report was sent. OFF by default. */
  track_funder_reports?: boolean;
  /** The organization's clock (an IANA name), for scheduled report emails. Empty = Central time. */
  time_zone?: string | null;
}

export const getOrgSettings = (p: ForgeParams) =>
  request<{ configured: boolean; data: OrgSettings | null }>(p, '/forge/settings');

export const saveOrgSettings = (p: ForgeParams, body: Partial<OrgSettings>) =>
  request<{ data: OrgSettings }>(p, '/forge/settings', { method: 'PUT', body });

export interface PaymentAccount {
  processor: string;
  account_ref: string | null;
  account_status: string;
  charity_rate_status: 'not_applied' | 'applied' | 'approved' | 'declined';
  charity_rate_applied_on: string | null;
  charity_rate_approved_on: string | null;
  platform_fee_bps: number;
  platform_fee_note: string | null;
  is_live: boolean;
}

export interface PaymentAccountResponse {
  connected: boolean;
  data: PaymentAccount | null;
  rates: {
    standard: { percent: number; fixed: number };
    charity: { percent: number; fixed: number };
    how_to_apply: string;
    requirements: string;
    review_time: string;
    retroactive: boolean;
  };
  effective_rate: { percent: number; fixed: number };
  /** IA's fee on a gift: one rule for every organization ($0.05, 13 Nov 2026). */
  our_fee?: { fixed: number; note: string };
  warning: string | null;
}

export const getPaymentAccount = (p: ForgeParams) =>
  request<PaymentAccountResponse>(p, '/forge/payment-account');

export const savePaymentAccount = (p: ForgeParams, body: Partial<PaymentAccount>) =>
  request<{ data: PaymentAccount }>(p, '/forge/payment-account', { method: 'PUT', body });

export interface Designation {
  designation_id?: number;
  fund_id: number;
  amount: number;
  fund_name?: string;
  restriction?: string;
}

export const getDesignations = (p: ForgeParams, donationId: number | string) =>
  request<{ data: Designation[] }>(p, `/forge/donations/${donationId}/designations`).then((r) => r.data);

export const saveDesignations = (p: ForgeParams, donationId: number | string, designations: Designation[]) =>
  request<{ data: Designation[] }>(p, `/forge/donations/${donationId}/designations`, {
    method: 'PUT', body: { designations },
  }).then((r) => r.data);

export interface PersonRole {
  person_role_id: number;
  role_key: string;
  started_at: string | null;
  ended_at: string | null;
  notes: string | null;
}

export const getPersonRoles = (p: ForgeParams, personId: number | string) =>
  request<{ available: string[]; data: PersonRole[] }>(p, `/forge/people/${personId}/roles`);

export const addPersonRole = (p: ForgeParams, personId: number | string, roleKey: string) =>
  request<{ ok: boolean }>(p, `/forge/people/${personId}/roles`, { method: 'POST', body: { role_key: roleKey } });

export const endPersonRole = (p: ForgeParams, personId: number | string, roleKey: string) =>
  request<{ ended: number }>(p, `/forge/people/${personId}/roles/${roleKey}`, { method: 'DELETE' });

export interface FinancialImportRow {
  import_id: number;
  source: string;
  period_start: string;
  period_end: string;
  label: string | null;
  line_count: number;
  created_at: string;
  created_by: string | null;
}

export const listFinancialImports = (p: ForgeParams) =>
  request<{ data: FinancialImportRow[] }>(p, '/forge/financial-imports').then((r) => r.data);

export const createFinancialImport = (
  p: ForgeParams,
  body: {
    period_start: string; period_end: string; label?: string; source?: string; notes?: string;
    lines: Array<{
      line_kind: 'revenue' | 'expense';
      functional_category?: 'program' | 'management_general' | 'fundraising';
      restriction?: string; account_label: string; amount: number;
    }>;
  }
) => request<{ import_id: number; lines: number }>(p, '/forge/financial-imports', { method: 'POST', body });

export interface SearchHit { entity: EntityKey; id: number; label: string; detail: string }
export interface SearchResult {
  hits: SearchHit[];
  /** The groups the API cut at its per-group cap. The list is partial for
   *  these, and the screen must say so rather than look complete. */
  truncated: EntityKey[];
}

export const globalSearch = (p: ForgeParams, q: string) =>
  request<{ data: SearchHit[]; truncated?: EntityKey[] }>(p, `/forge/search${qs({ q })}`)
    .then((r): SearchResult => ({ hits: r.data, truncated: r.truncated ?? [] }));

/* ---------------- Phase 3: your own lists, fields, record names, person merge ---------------- */

export interface ConfigListValue {
  id: number;
  value: string;
  order: number;
  archived: boolean;
  /** Why this value cannot be renamed or archived, in words — null when it is the organization's to change. */
  locked: string | null;
}

export interface ConfigList {
  type_key: string;
  lookup_type_id: number | null;
  name: string;
  /** A list one of HESTIA's own screens uses (false = a list the organization made). */
  built_in: boolean;
  used_on: Array<{ entity: EntityKey; column: string }>;
  custom_fields: Array<{ entity: EntityKey; label: string }>;
  /** The longest value the records using this list can hold. */
  max_length: number;
  values: ConfigListValue[];
}

export interface ValueUsage {
  value: string;
  total: number;
  places: Array<{ entity: EntityKey; column?: string; field?: string; count: number }>;
}

export const getConfigLists = (p: ForgeParams) =>
  request<{ data: ConfigList[] }>(p, '/forge/config/lists').then((r) => r.data);

export const createConfigList = (p: ForgeParams, name: string) =>
  request<{ data: { type_key: string; name: string } }>(p, '/forge/config/lists', { method: 'POST', body: { name } })
    .then((r) => r.data);

export const renameConfigList = (p: ForgeParams, typeKey: string, name: string) =>
  request<{ data: { type_key: string; name: string } }>(
    p, `/forge/config/lists/${encodeURIComponent(typeKey)}`, { method: 'PATCH', body: { name } }
  );

export const addListValue = (p: ForgeParams, typeKey: string, value: string) =>
  request<{ data: { id: number; value: string } }>(
    p, `/forge/config/lists/${encodeURIComponent(typeKey)}/values`, { method: 'POST', body: { value } }
  );

export const getValueUsage = (p: ForgeParams, typeKey: string, valueId: number) =>
  request<{ data: ValueUsage }>(p, `/forge/config/lists/${encodeURIComponent(typeKey)}/values/${valueId}/usage`)
    .then((r) => r.data);

export const renameListValue = (p: ForgeParams, typeKey: string, valueId: number, value: string) =>
  request<{ data: { value: string; previous: string; total: number } }>(
    p, `/forge/config/lists/${encodeURIComponent(typeKey)}/values/${valueId}`, { method: 'PATCH', body: { value } }
  ).then((r) => r.data);

export const setListValueArchived = (p: ForgeParams, typeKey: string, valueId: number, archived: boolean) =>
  request<{ data: { archived: boolean } }>(
    p, `/forge/config/lists/${encodeURIComponent(typeKey)}/values/${valueId}/${archived ? 'archive' : 'restore'}`,
    { method: 'POST' }
  );

export const reorderListValues = (p: ForgeParams, typeKey: string, ids: number[]) =>
  request<{ data: { order: number[] } }>(
    p, `/forge/config/lists/${encodeURIComponent(typeKey)}/order`, { method: 'PUT', body: { ids } }
  );

export type CustomFieldKind = 'text' | 'number' | 'date' | 'bool' | 'lookup';

export interface CustomFieldDef {
  id: number;
  entity: EntityKey;
  /** Where the value is stored, inside the record's custom_json under "fields". Never changes. */
  key: string;
  label: string;
  type: CustomFieldKind;
  /** The dropdown's list, for type 'lookup'. */
  list: string | null;
  list_name: string | null;
  required: boolean;
  archived: boolean;
  order: number;
}

export const getConfigFields = (p: ForgeParams, entity?: EntityKey) =>
  request<{ entities: EntityKey[]; data: CustomFieldDef[] }>(p, `/forge/config/fields${qs({ entity })}`);

export const createCustomField = (
  p: ForgeParams,
  body: { entity: EntityKey; label: string; type: CustomFieldKind; list?: string | null; required?: boolean }
) => request<{ data: CustomFieldDef }>(p, '/forge/config/fields', { method: 'POST', body }).then((r) => r.data);

export const updateCustomField = (p: ForgeParams, id: number, body: { label?: string; required?: boolean }) =>
  request<{ data: CustomFieldDef }>(p, `/forge/config/fields/${id}`, { method: 'PATCH', body }).then((r) => r.data);

export const setCustomFieldArchived = (p: ForgeParams, id: number, archived: boolean) =>
  request<{ data: { archived: boolean } }>(p, `/forge/config/fields/${id}/${archived ? 'archive' : 'restore'}`, { method: 'POST' });

export const reorderCustomFields = (p: ForgeParams, entity: EntityKey, ids: number[]) =>
  request<{ data: { order: number[] } }>(p, '/forge/config/fields/order', { method: 'PUT', body: { entity, ids } });

/** The live fields a record form draws, grouped by record type. */
export const getCustomFields = (p: ForgeParams) =>
  request<{ data: Partial<Record<EntityKey, CustomFieldDef[]>> }>(p, '/forge/custom-fields').then((r) => r.data);

export interface ServerEntityLabel {
  singular: string;
  plural: string;
  default_singular: string;
  default_plural: string;
  renamed: boolean;
}
export type ServerLabels = Partial<Record<EntityKey, ServerEntityLabel>>;

export const getLabels = (p: ForgeParams) =>
  request<{ data: ServerLabels }>(p, '/forge/labels').then((r) => r.data);

export const saveLabel = (p: ForgeParams, entity: EntityKey, body: { singular: string; plural: string }) =>
  request<{ data: ServerLabels }>(p, `/forge/labels/${entity}`, { method: 'PUT', body }).then((r) => r.data);

export const resetLabel = (p: ForgeParams, entity: EntityKey) =>
  request<{ data: ServerLabels }>(p, `/forge/labels/${entity}`, { method: 'DELETE' }).then((r) => r.data);

export interface MergeRow { id: number | null; label: string }
export interface MergeGroup {
  key: string;
  /** In words: "Donations", "Roles", "Client records". */
  label: string;
  moving: number;
  staying: number;
  rows: MergeRow[];
  staying_rows: MergeRow[];
  staying_reason: string | null;
}
export interface MergePlan {
  keep: { id: number; name: string };
  merge: { id: number; name: string; already_archived: boolean };
  groups: MergeGroup[];
  fills: Array<{ field: string; label: string; value: string }>;
  total_moving: number;
  total_staying: number;
  /** Hand back to the merge; it refuses if anything changed since this preview. */
  token: string;
}
export interface MergeResult {
  keep: { id: number; name: string };
  merge: { id: number; name: string };
  moved: Array<{ label: string; count: number }>;
  filled: string[];
  stayed: number;
  review_cleared: boolean;
}

/** What a merge WOULD do. Writes nothing. */
export const previewPersonMerge = (p: ForgeParams, keepId: number, mergeId: number) =>
  request<{ data: MergePlan }>(p, '/forge/people/merge/preview', {
    method: 'POST', body: { keep_id: keepId, merge_id: mergeId },
  }).then((r) => r.data);

/** The merge the preview described — or nothing. */
export const mergePeople = (p: ForgeParams, keepId: number, mergeId: number, token: string) =>
  request<{ data: MergeResult }>(p, '/forge/people/merge', {
    method: 'POST', body: { keep_id: keepId, merge_id: mergeId, token },
  }).then((r) => r.data);

/* ---------------- Phase 3: intake (D6) ---------------- */

export type IntakeStatus = 'new' | 'reviewing' | 'accepted' | 'declined' | 'withdrawn';

export interface IntakeSettings {
  enabled: boolean;
  /** Administrators only; null for everyone else. Never the key itself. */
  key: { set: boolean; hint: string | null; set_at: string | null; set_by: string | null } | null;
}

export type IntakeCounts = Record<IntakeStatus, number>;

/** What a step answers. An accept also carries the client it made and what happened to its person. */
export interface IntakeStepResult {
  data: {
    intake_request_id: number;
    full_name: string;
    status: IntakeStatus;
    client_id: number | null;
    decline_reason: string | null;
    decided_by: string | null;
    decided_at: string | null;
    client?: { client_id: number; full_name: string; assigned_user_id: string | null; missing_fields: string[] };
  };
  person?: PersonOutcome;
}

export const getIntakeSettings = (p: ForgeParams) =>
  request<{ data: IntakeSettings }>(p, '/forge/intake/settings').then((r) => r.data);

export const saveIntakeSettings = (p: ForgeParams, enabled: boolean) =>
  request<{ data: IntakeSettings }>(p, '/forge/intake/settings', { method: 'PUT', body: { enabled } }).then((r) => r.data);

/** Makes (or replaces) the website form's key. The ONLY time the key is ever returned. */
export const makeIntakeKey = (p: ForgeParams) =>
  request<{ data: { key: string; hint: string; set_at: string; set_by: string } }>(p, '/forge/intake/key', { method: 'POST' })
    .then((r) => r.data);

export const getIntakeCounts = (p: ForgeParams) =>
  request<{ data: IntakeCounts }>(p, '/forge/intake/counts').then((r) => r.data);

/** Start reviewing, accept, decline (with a reason) or withdraw. */
export const moveIntakeRequest = (
  p: ForgeParams, id: string | number, status: Exclude<IntakeStatus, 'new'>, reason?: string,
) => request<IntakeStepResult>(p, `/forge/intake/${id}/status`, {
  method: 'POST', body: reason === undefined ? { status } : { status, reason },
});
/* ---------------- Phase 3 (stream B): features, documents, board review ---------------- */

/** Features an organization's administrator turns on. Off until then. */
export type FeatureKey = 'documents' | 'board_review' | 'volunteer_hours' | 'outcomes' | 'assistance_payments'
  | 'donor_email' | 'report_email';

export interface FeatureState {
  key: FeatureKey;
  label: string;
  /** What it does, in words, for the Customize screen. */
  description: string;
  on: boolean;
  updated_at: string | null;
  updated_by: string | null;
  /** The plan that has this switch, and whether the organization's plan is below it (a locked switch reads as off). */
  plan?: string;
  plan_label?: string;
  plan_price_monthly?: number;
  locked?: boolean;
}
export type FeatureSet = Partial<Record<FeatureKey, FeatureState>>;

export const getFeatures = (p: ForgeParams) =>
  request<{ data: FeatureSet }>(p, '/forge/features').then((r) => r.data);

/** `added`: what turning it on put in place (board review's status words). */
export const setFeature = (p: ForgeParams, key: FeatureKey, on: boolean) =>
  request<{ data: FeatureState & { added: string[] } }>(p, `/forge/features/${key}`, { method: 'PUT', body: { on } })
    .then((r) => r.data);

/**
 * A call whose body or answer is a FILE rather than JSON (a document upload or
 * download). Same headers and the same refusal handling as `request`: a
 * refusal's sentence lands on ForgeApiError.userMessage.
 */
async function fileRequest(
  params: ForgeParams, path: string, init: { method?: string; body?: Blob; headers?: Record<string, string> } = {},
): Promise<Response> {
  const res = await fetch(`${params.baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${params.bearerToken}`,
      'x-tenant-key': params.tenantId,
      ...(init.headers ?? {}),
    },
    body: init.body,
  });
  if (!res.ok) {
    let detail = res.statusText;
    let userMessage: string | null = null;
    let code: string | undefined;
    try {
      const j = await res.json();
      detail = j?.error || j?.details || detail;
      if (typeof j?.message === 'string' && j.message.trim()) {
        userMessage = j.message;
        code = typeof j?.error === 'string' && j.error ? j.error : 'refused';
      }
    } catch { /* keep statusText */ }
    throw new ForgeApiError(res.status, detail, { userMessage, code });
  }
  return res;
}

export interface DocumentRow {
  document_id: number;
  entity_key: EntityKey;
  record_id: number;
  file_name: string;
  content_type: string;
  size_bytes: number;
  uploaded_by: string | null;
  uploaded_at: string;
  is_archived: boolean;
  updated_at: string;
  updated_by: string | null;
}

export const listDocuments = (p: ForgeParams, entity: EntityKey, id: string | number, includeArchived = false) =>
  request<{ data: DocumentRow[] }>(p, `/forge/${entity}/${id}/documents${includeArchived ? '?archived=1' : ''}`)
    .then((r) => r.data);

/** The file is the body; its name travels URL-encoded in x-file-name. */
export const uploadDocument = async (p: ForgeParams, entity: EntityKey, id: string | number, file: File) => {
  const res = await fileRequest(p, `/forge/${entity}/${id}/documents`, {
    method: 'POST',
    body: file,
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name),
    },
  });
  return ((await res.json()) as { data: DocumentRow }).data;
};

/** The file itself, streamed through the API. Never a public link. */
export const downloadDocument = async (p: ForgeParams, documentId: number) =>
  (await fileRequest(p, `/forge/documents/${documentId}/download`)).blob();

export const setDocumentArchived = (p: ForgeParams, documentId: number, archived: boolean) =>
  request<{ data: DocumentRow }>(p, `/forge/documents/${documentId}/${archived ? 'archive' : 'restore'}`, { method: 'POST' })
    .then((r) => r.data);

export type BoardStage = 'draft' | 'open' | 'decided' | 'applied';
export type BoardDecision = 'approved' | 'declined' | 'deferred';

export interface BoardReviewSummary {
  board_review_id: number;
  title: string;
  meeting_on: string | null;
  stage: BoardStage;
  stage_label: string;
  is_archived: boolean;
  item_count: number;
  decided_count: number;
  approved_total?: number | null;
  opened_at: string | null;
  opened_by: string | null;
  decided_at: string | null;
  decided_by: string | null;
  applied_at: string | null;
  applied_by: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export interface BoardReviewItem {
  item_id: number;
  assistance_id: number;
  award_ref: string;
  client_id: number;
  client_name: string | null;
  status_when_added: string | null;
  amount_when_added: number | null;
  /** The award as it stands now. */
  current_status: string | null;
  current_amount: number | null;
  award_archived: boolean;
  decision: BoardDecision | null;
  amount_approved: number | null;
  note: string | null;
  decided_by: string | null;
  decided_at: string | null;
  start_date: string | null;
  end_date: string | null;
}

/** One award as Apply will leave it. */
export interface BoardPlanLine {
  item_id: number;
  assistance_id: number;
  award_ref: string;
  client_name: string | null;
  decision: BoardDecision | null;
  from_status: string | null;
  to_status: string | null;
  from_amount: number | null;
  to_amount: number | null;
  changes: boolean;
}

export interface BoardProblem {
  item_id: number;
  award: string;
  reason: 'undecided' | 'archived' | 'status_changed' | 'amount_changed' | 'client_changed' | 'paid_over' | 'paid_declined';
  current_status?: string | null;
  /** amount_changed: the amount when it went on the review, and now. */
  from?: number | null;
  to?: number | null;
  /** client_changed: the award's reference and the client it is with now (the old one is not named). */
  award_ref?: string | null;
  now_client?: string | null;
  /** paid_over / paid_declined: what has been paid on the award, and the amount the board approved. */
  paid?: number | null;
  approved?: number | null;
}

export interface BoardReviewDetail {
  review: BoardReviewSummary;
  items: BoardReviewItem[];
  /** Awards on this review for clients not assigned to you (a limited caseload). */
  hidden_items: number;
  /** The assistance status words board review reads and writes. */
  words: { waiting: string; approved: string; declined: string };
  /** What Apply will do, once the review is decided. */
  plan: BoardPlanLine[] | null;
  problems: BoardProblem[];
  activity: ActivityRow[];
}

export interface WaitingAward {
  assistance_id: number;
  award_ref: string;
  client_id: number;
  client_name: string | null;
  status: string | null;
  value_amount: number | null;
  start_date: string | null;
  end_date: string | null;
}

export const listBoardReviews = (p: ForgeParams, includeArchived = false) =>
  request<{ data: BoardReviewSummary[] }>(p, `/forge/board-reviews${includeArchived ? '?archived=1' : ''}`).then((r) => r.data);

export const getBoardReview = (p: ForgeParams, id: number) =>
  request<{ data: BoardReviewDetail }>(p, `/forge/board-reviews/${id}`).then((r) => r.data);

export const createBoardReview = (p: ForgeParams, body: { title: string; meeting_on?: string | null }) =>
  request<{ data: { board_review_id: number } }>(p, '/forge/board-reviews', { method: 'POST', body }).then((r) => r.data);

export const updateBoardReview = (p: ForgeParams, id: number, body: { title?: string; meeting_on?: string | null }) =>
  request<{ data: { changed: number } }>(p, `/forge/board-reviews/${id}`, { method: 'PATCH', body }).then((r) => r.data);

export const listWaitingAwards = (p: ForgeParams) =>
  request<{ data: WaitingAward[] }>(p, '/forge/board-reviews/waiting-awards').then((r) => r.data);

export const addBoardReviewAwards = (p: ForgeParams, id: number, assistanceIds: number[]) =>
  request<{ data: { added: number } }>(p, `/forge/board-reviews/${id}/items`, { method: 'POST', body: { assistance_ids: assistanceIds } })
    .then((r) => r.data);

export const removeBoardReviewAward = (p: ForgeParams, id: number, itemId: number) =>
  request<{ data: { removed: number } }>(p, `/forge/board-reviews/${id}/items/${itemId}`, { method: 'DELETE' }).then((r) => r.data);

export const openBoardReview = (p: ForgeParams, id: number) =>
  request<{ data: { stage: BoardStage } }>(p, `/forge/board-reviews/${id}/open`, { method: 'POST' }).then((r) => r.data);

/** The board's decision on one award — the one thing a board member can change. */
export const recordBoardDecision = (
  p: ForgeParams, id: number, itemId: number,
  body: { decision: BoardDecision; amount_approved?: number | null; note?: string | null },
) => request<{ data: { item_id: number; decision: BoardDecision; amount_approved: number | null; note: string | null } }>(
  p, `/forge/board-reviews/${id}/items/${itemId}/decision`, { method: 'PUT', body },
).then((r) => r.data);

export const markBoardReviewDecided = (p: ForgeParams, id: number) =>
  request<{ data: { stage: BoardStage } }>(p, `/forge/board-reviews/${id}/decided`, { method: 'POST' }).then((r) => r.data);

export const applyBoardReview = (p: ForgeParams, id: number) =>
  request<{ data: { stage: BoardStage; summary: string; applied: BoardPlanLine[] } }>(
    p, `/forge/board-reviews/${id}/apply`, { method: 'POST' },
  ).then((r) => r.data);

export const archiveBoardReview = (p: ForgeParams, id: number) =>
  request<{ data: { is_archived: boolean } }>(p, `/forge/board-reviews/${id}/archive`, { method: 'POST' }).then((r) => r.data);

/* ---------------- Phase 3 (stream E): email ---------------- */

/** An acknowledgement email waiting for a person to press Send, or one that was sent or discarded. */
export interface OutboundRow {
  outbound_review_id: number;
  outbound_key: string;
  kind: 'donor_acknowledgement';
  receipt_id: number | null;
  person_id: number;
  to_name: string | null;
  to_address: string;
  subject: string;
  attachment_name: string | null;
  /** waiting | sending (someone is sending it right now) | sent | discarded */
  stage: 'waiting' | 'sending' | 'sent' | 'discarded';
  outbox_result: 'queued' | 'suppressed' | 'duplicate' | null;
  last_error: string | null;
  sent_at: string | null;
  sent_by: string | null;
  discarded_at: string | null;
  discarded_by: string | null;
  created_at: string;
  created_by: string | null;
  receipt_no: string | null;
  receipt_kind: 'per_gift' | 'year_end' | null;
  tax_year: number | null;
  total_amount: number | null;
  donor_name: string | null;
  /** Sent ones only: what became of it, in a sentence. */
  mail?: string;
  /** "View" only: the email's words, exactly as they go. */
  body_text?: string;
}

export interface OutboundSkip {
  receipt_id: number;
  receipt_no: string | null;
  donor_name: string | null;
  reason: 'not_found' | 'not_issued' | 'no_address' | 'bad_address' | 'already_waiting' | 'already_sent';
  message: string;
}

export interface OutboundResult {
  id: number;
  result: 'sent' | 'refused' | 'failed' | 'discarded';
  reason?: string;
  message?: string;
  to?: string;
  outbox_result?: 'queued' | 'suppressed' | 'duplicate';
}

export const listOutbound = (p: ForgeParams, stage: 'waiting' | 'sent' | 'discarded' = 'waiting') =>
  request<{ data: OutboundRow[] }>(p, `/forge/outbound${qs({ stage })}`).then((r) => r.data);

export const getOutbound = (p: ForgeParams, id: number) =>
  request<{ data: OutboundRow }>(p, `/forge/outbound/${id}`).then((r) => r.data);

/** Put issued acknowledgements in Waiting to send. Sends nothing. */
export const queueAcknowledgementEmails = (p: ForgeParams, receiptIds: number[]) =>
  request<{ data: { queued: Array<{ outbound_review_id: number; receipt_id: number; receipt_no: string; to: string }>; skipped: OutboundSkip[] } }>(
    p, '/forge/outbound/acknowledgements', { method: 'POST', body: { receiptIds } },
  ).then((r) => r.data);

/** SEND — the only call that emails anyone outside the organization. */
export const sendOutbound = (p: ForgeParams, ids: number[]) =>
  request<{ data: OutboundResult[] }>(p, '/forge/outbound/send', { method: 'POST', body: { ids } }).then((r) => r.data);

export const discardOutbound = (p: ForgeParams, ids: number[]) =>
  request<{ data: OutboundResult[] }>(p, '/forge/outbound/discard', { method: 'POST', body: { ids } }).then((r) => r.data);

export type ScheduleFormat = 'xlsx' | 'pdf' | 'csv';
export type ScheduleCadence = 'weekly' | 'monthly' | 'quarterly';

export interface ReportScheduleInput {
  report_key: string;
  filters: Record<string, string>;
  file_format: ScheduleFormat;
  cadence: ScheduleCadence;
  day_of_week: number | null;
  day_of_month: number | null;
  send_hour: number;
  /** Members of the organization, by user id. Anyone else is refused. */
  recipients: string[];
}

export interface ReportSchedule extends Omit<ReportScheduleInput, 'recipients'> {
  report_schedule_id: number;
  report_title: string | null;
  /** A donor, campaign or fund filter by name ({ personId: 'Ada Fernsby' }), read from the record. */
  filter_names?: Record<string, string>;
  time_zone: string;
  time_zone_words: string;
  /** "Every Monday at 8 AM Central time". */
  when_words: string;
  next_run_at: string | null;
  next_run_words: string | null;
  recipients: Array<{ user_id: string; name: string | null; still_member: boolean; hestia_access?: boolean }>;
  created_at: string;
  created_by: string | null;
  /** summary is null while a run is in progress (or stopped part way). */
  last_run: { outcome: ReportRunOutcome; summary: string | null; started_at: string; started_words: string; trigger: 'schedule' | 'run_now' } | null;
}

export type ReportRunOutcome = 'running' | 'sent' | 'partly_sent' | 'not_sent' | 'failed';

export const listReportSchedules = (p: ForgeParams, reportKey?: string) =>
  request<{ data: ReportSchedule[] }>(p, `/forge/report-schedules${qs({ report: reportKey })}`).then((r) => r.data);

export const createReportSchedule = (p: ForgeParams, body: ReportScheduleInput) =>
  request<{ data: { report_schedule_id: number; next_run_at: string; next_run_words: string; when_words: string } }>(
    p, '/forge/report-schedules', { method: 'POST', body },
  ).then((r) => r.data);

/** Change a schedule: the same checks as a new one; the next send is worked out again. */
export const updateReportSchedule = (p: ForgeParams, id: number, body: ReportScheduleInput) =>
  request<{ data: { report_schedule_id: number; next_run_at: string; next_run_words: string; when_words: string } }>(
    p, `/forge/report-schedules/${id}`, { method: 'PUT', body },
  ).then((r) => r.data);

export const stopReportSchedule = (p: ForgeParams, id: number) =>
  request<{ data: { stopped: boolean } }>(p, `/forge/report-schedules/${id}`, { method: 'DELETE' }).then((r) => r.data);

export const runReportScheduleNow = (p: ForgeParams, id: number) =>
  request<{ data: { report_run_id: number; outcome: ReportRunOutcome; summary: string } }>(
    p, `/forge/report-schedules/${id}/run`, { method: 'POST' },
  ).then((r) => r.data);
