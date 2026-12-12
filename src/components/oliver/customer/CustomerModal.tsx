/**
 * CustomerModal — THE one modal for OLIVER.
 *
 * Founder spec LOCKED 2026-05-25:
 *   "It should all be one modal, not separate modals. Then depending on
 *   where they are coming from it should open the appropriate section."
 *
 * One modal, customer-rooted, deep-linkable by entry point:
 *   <CustomerModal customerId="…" />                  → opens Overview
 *   <CustomerModal focusJobId="…" />                  → resolves customer
 *                                                       → opens Jobs section
 *                                                       → expands that job
 *   <CustomerModal focusSubscriptionId="…" />         → ditto for Subs
 *   <CustomerModal focusInvoiceId="…" />              → opens Invoices section
 *
 * The modal is fixed-size (Stripe pattern — 1200px × 80vh, whitespace if
 * content is short). Internal scroll handles overflow so the page never
 * jumps between calls.
 *
 * Sections:
 *   Overview      — contact info + financial snapshot + addresses
 *   Jobs          — list; click → JobDetailPanel inline (back link returns)
 *   Quotes        — list; click → the Quotes & Proposals list's own quote drawer
 *   Proposals     — list; click → its proposal drawer; Edit / Delete-Archive
 *                   are the list's own row buttons (ProposalRowActions)
 *   Invoices      — list; click → the Invoices page's own invoice drawer
 *   Payments      — list; click → the Payments page's own payment drawer
 *   Subscriptions — list; click → SubscriptionDetailPanel inline
 */
import { firstRows, showAllLabel, paidRowCap } from "../../../lib/oliver/phoneRows";
import { useIsPhone } from "../../../hooks/useBreakpoint";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { customerRecordType, recordTitle, type ViewAs } from "../../../lib/oliver/customerRecordType";
import { DetailDrawer, Button, StatusBadge, DataTable } from "../ui";
import { JobDetailPanel } from "./JobDetailPanel";
import { isStripeNotConnected, type StripeNotConnectedError } from "../../../lib/stripeNotConnected";
import { StripeNotConnectedNotice } from "../StripeNotConnectedNotice";
import { SubscriptionDetailPanel } from "./SubscriptionDetailPanel";
import {
  JobCreatePanel, QuoteCreatePanel, InvoiceCreatePanel, SubscriptionCreatePanel,
} from "./CreatePanels";
import { PaymentMethodsCard } from "./PaymentMethodsCard";
import { CardOnFileBadge } from "./CardOnFileBadge";
import { formatPhone } from "../../../lib/formatPhone";
import { PhoneInput } from "../../PhoneInput";
// The customer model: the five cards, the location page and the LUMEN client
// they all read. The SAME components SPARK's Companies page uses — one answer
// to "who is the billing contact" on both screens (spec section 7 point 2).
import { useSparkApi } from "../../../hooks/useSparkApi";
import { BillingCard, LocationsCard, NotesCard, ActivityCard, type LocationRow } from "../../customers/CustomerCards";
import { ContactPointsCard } from "../../customers/ContactPointsCard";
import { RolesCard } from "../../customers/RolesCard";
// D-136 — the account's own files (the MSA, the COI). A SITE's files live on
// the location page; these are the ones that cover every site.
import { FilesCard } from "../../customers/FilesCard";
import { LocationPanel } from "../../customers/LocationPanel";
import type { PersonRole, BillingProfile } from "../../../lib/customerModel";
import { brandColor } from "../../../config/brand";
import { ProposalFlow } from "../../proposalFlow/ProposalFlow";
// D-CUSTOMER-WINDOW-ROWS-DONT-OPEN (Brandon, 18 Nov 2026): "I can't open an
// edit or send or update a proposal in the OLIVER Customer modal." Every row
// now opens the SAME drawer its own list page opens, with that page's row
// buttons, and the Total says a per-event proposal's basis totals.
import { amountWords } from "../../../lib/proposalFlow/amountWords";
import { ProposalRowActions, ProposalDeleteConfirm, type ProposalRowRef } from "../ProposalRowActions";
import type { Proposal } from "../../../pages/oliver/OliverProposalsPage";
// Who to chase (Brandon, 7 Dec 2026): the window carries Outstanding / Late /
// All / Paid / Drafts and a search on its Invoices tab, says "Company (Person)",
// and its footer offers Send a reminder (asked first) like every record window.
import {
  INVOICE_FILTERS, passesInvoiceFilter, matchesInvoiceSearch, invoiceFilterSummary, splitInvoiceGroups, customerWindowTitle,
  isLateRow, orderOwedFirst, customerOwedLine, type InvoiceFilter,
} from "../../../lib/oliver/customerInvoiceFilter";
import { invoiceStatusWord } from "../../../lib/invoiceList";
import { RecordWindowFooter } from "../../RecordWindowFooter";
import { ConfirmDialog, type ConfirmAsk } from "../../ConfirmDialog";

/** The list pages' own drawers, loaded when a row is first opened, so every
 *  page that shows this window does not carry Document Studio up front. */
const named = <T extends Record<string, unknown>>(load: () => Promise<T>, name: keyof T) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lazy(() => load().then((m) => ({ default: m[name] as React.ComponentType<any> })));
const QuoteDetailDrawer = named(() => import("../../../pages/oliver/OliverQuotesPage"), "QuoteDetailDrawer");
const ProposalDetailDrawer = named(() => import("../../../pages/oliver/OliverProposalsPage"), "ProposalDetailDrawer");
const CreateProposalDrawer = named(() => import("../../../pages/oliver/OliverProposalsPage"), "CreateProposalDrawer");
const InvoiceDetailDrawer = named(() => import("../../../pages/oliver/OliverInvoicesPage"), "InvoiceDetailDrawer");
const PaymentDetailDrawer = named(() => import("../../../pages/oliver/OliverPaymentsPage"), "PaymentDetailDrawer");

/** Which record a row click opened, in the list page's own drawer. */
type OpenDoc = { kind: "quote" | "proposal" | "invoice" | "payment"; id: string };

type Tab = "overview" | "jobs" | "quotes" | "proposals" | "invoices" | "payments" | "subscriptions";

interface ContactDetail {
  contact_id: string;
  legacy_oliver_uuid?: string;
  /** F-184 — Stripe's top-level customer.name. Shows on invoices. */
  display_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  company_name?: string | null;
  /** F-42 — crew-only customer-level notes that auto-prefill into each
   *  new job's team_notes. Never surfaced in the customer portal. */
  internal_notes?: string | null;
  /** F-66 — customer worker preferences. preferred_worker_id is the
   *  primary; backup_worker_ids is an ordered list of fallbacks. Drives
   *  the auto_assign_worker 'preferred_worker' strategy. */
  preferred_worker_id?: string | null;
  backup_worker_ids?: string[] | string | null;
  addresses?: Array<{ address_id: string; address_line_1: string; city: string; state: string; postal_code: string }>;
  financial_snapshot?: {
    total_jobs: number;
    last_job_date?: string | null;
    net_collected: number;
    total_paid: number;
    avg_invoice_value: number;
    outstanding_balance: number;
    last_payment_date?: string | null;
    service_types?: string | null;
  };
  overdue_balance?: number;
  /** 2026-06-20 — oliver-api /contacts/:id now returns spark_only:true
   *  when the UUID resolves to a SPARK-prospect that's filtered out of the
   *  OLIVER customer view (migration 080: is_oliver_customer = 1). Render
   *  a yellow "Still a SPARK prospect" banner + a "View in SPARK" CTA so
   *  Weekly Glance / Jobs board clicks no longer surface a hard 404. */
  spark_only?: boolean;
  spark_contact_id?: number;
  lifecycle_stage?: string | null;
  /** The company a PERSON works for (GET /customers/:kind/:id `company`). */
  person_company?: string | null;
  /** Customer-model facts, from GET /customers/:kind/:id. */
  customer_kind?: "company" | "person";
  lumen_id?: string;
  account_id?: number | null;
  domain?: string | null;
  oliver_contact_ids?: string[];
}

/** What GET /customers/:kind/:id returns. */
interface CustomerRecord {
  kind: "company" | "person";
  lumen_id: number;
  account_id: number | null;
  name: string;
  /** The company a person works for (null for a company). */
  company?: string | null;
  email: string | null;
  phone: string | null;
  domain: string | null;
  oliver_contact_ids: string[];
  financial_snapshot: ContactDetail["financial_snapshot"];
}

interface Activity {
  jobs: Array<{ job_id: string; job_number?: string; title?: string; status: string; scheduled_start?: string | null; completed_by?: string | null }>;
  quotes: Array<{ quote_id: string; status: string; total: number; valid_until?: string | null; created_at: string }>;
  /** Added 2026-09-16 — the company page's tabs include Proposals (spec 7.2). */
  proposals?: Array<{
    proposal_id: string; proposal_number?: string | null; title?: string | null; status: string;
    total: number | null; created_at: string;
    /** D-164: "per_event" when the lines are on several billing bases (no one total). */
    pricing_basis?: string | null;
    /** "$2,826 per storm · $840 once a season", from the server. */
    basis_totals_words?: string | null;
  }>;
  invoices: Array<{
    invoice_id: string; invoice_number: string; status: string; total: number; amount_paid: number; balance_due: number;
    source?: string; created_at: string; due_date?: string | null;
    /** Owed / late by the server's one rule (oliver-api lib/lateInvoices.js). */
    is_owed?: number | boolean | null; is_late?: number | boolean | null; days_late?: number | null;
  }>;
  payments: Array<{ payment_id: string; paid_at: string; invoice_number?: string; type: string; amount: number; status: string }>;
  subscriptions?: Array<{
    subscription_id: string;
    service_name: string;
    line_items?: string;
    amount: number;
    billing_interval: string;
    billing_interval_count: number;
    coupon_name?: string | null;
    discount_percent?: number | null;
    discount_amount?: number | null;
    current_period_end?: string;
    cancel_at_period_end?: boolean;
    status: string;
  }>;
}

function contactName(c: ContactDetail, viewAs?: ViewAs): string {
  // display_name carries the customer record's name (reload() sets it from
  // rec.name and leaves first/last null) — without it the header read the email.
  // A person at a company reads "Company (Person)", the money screens' rule (7 Dec 2026).
  if (c.customer_kind === "person" && c.person_company) {
    return recordTitle(c.display_name || "", c.person_company, customerRecordType(c.customer_kind, c.person_company, viewAs), customerWindowTitle);
  }
  return c.company_name || c.display_name || `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim() || c.email || "—";
}
function fmtMoney(n?: number | null) {
  return `$${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtDate(d?: string | null) { return d ? new Date(d).toLocaleDateString() : "—"; }

export interface CustomerModalProps {
  /** One of these three drives initial open. */
  customerId?: string;
  focusJobId?: string;
  focusSubscriptionId?: string;
  /**
   * The customer as the MIXED LIST names them: a kind and a LUMEN id. This is
   * how OLIVER's Customers page opens a record, and the only way to open a
   * COMPANY — a company has no OLIVER contact id, because nothing in oliver
   * knows what a company is.
   *
   * Everything else still opens with `customerId` (an OLIVER contact UUID), and
   * that resolves to the same {kind, id} through GET /customers/oliver/:uuid.
   * ONE page either way: two would have been two versions of one person's
   * record, and the one nobody opens from the list is the one that rots.
   */
  customerKind?: "company" | "person";
  /** Codex r4: open a person who is also a business contact as their own Homeowner record ("Quote Casey as a homeowner"). */
  viewAs?: ViewAs;
  customerLumenId?: string;
  /** Open straight onto a location (the Companies page links here). */
  focusLocationId?: string;
  /** Optional — open straight to invoices/payments section. */
  initialSection?: Tab;
  /** Open the Invoices tab on this filter (Who to chase opens it on "outstanding"). */
  initialInvoiceFilter?: InvoiceFilter;
  /** Optional — open the section's "+ New X" panel immediately. Used by the
   *  Job Board's "+ New job" launcher so the user lands ready to type. */
  initialCreating?: "job" | "quote" | "invoice" | "subscription";

  /** Optional — when opening straight into the job create panel from the
   *  Calendar Day View, prefill scheduled_start / scheduled_end with the
   *  clicked timeslot. Format: local `YYYY-MM-DDTHH:MM` (no tz). */
  prefillJob?: { scheduled_start?: string; scheduled_end?: string; service_address_id?: string | null };

  onClose: () => void;
  onChanged?: () => void;

  api: {
    get: <T>(p: string) => Promise<T>;
    post: <T>(p: string, b?: unknown) => Promise<T>;
    patch: <T>(p: string, b: unknown) => Promise<T>;
    /** Optional — only required for payment-method removal in the
     *  PaymentMethodsCard. Other surfaces are happy without it. */
    del?: <T>(p: string) => Promise<T>;
  };
}

export function CustomerModal({
  customerId: initialCustomerId,
  focusJobId,
  focusSubscriptionId,
  customerKind: initialKind,
  viewAs,
  customerLumenId: initialLumenId,
  focusLocationId,
  initialSection,
  initialInvoiceFilter,
  initialCreating,
  prefillJob,
  onClose,
  onChanged,
  api,
}: CustomerModalProps) {
  // Resolved customer id — may be derived from focusJobId / focusSubscriptionId.
  const [customerId, setCustomerId] = useState<string | null>(initialCustomerId || null);
  const [resolveErr, setResolveErr] = useState<string | null>(null);

  // Section + per-section focused item (job/sub being expanded inline).
  //
  // F-25 fix: persist the active tab to sessionStorage keyed on customerId
  // so a parent re-render that re-mounts CustomerModal preserves the user's
  // current section. Without this, saving inside Jobs/Quotes/Invoices/Payments
  // could snap them back to Overview when the parent reload triggered a
  // re-mount. Falls back to the prop-driven initial tab if no stored value.
  const tabStorageKey = `oliverCustomerModalTab:${initialCustomerId || focusJobId || focusSubscriptionId || "unset"}`;
  const [tab, setTab] = useState<Tab>(() => {
    // A caller that asks for a create panel gets that section, whatever tab was
    // last open for this customer (7 Dec 2026: Schedule > a day > Add job > New
    // quote opened on the remembered Jobs list, so the quote form never showed).
    const asked = !!(initialCreating || initialSection);
    const stored = !asked && typeof window !== "undefined" ? window.sessionStorage.getItem(tabStorageKey) : null;
    if (stored && ["overview","jobs","quotes","proposals","invoices","payments","subscriptions"].includes(stored)) {
      return stored as Tab;
    }
    return initialSection
      ? initialSection
      : initialCreating
        ? (initialCreating === "subscription" ? "subscriptions"
          : initialCreating === "quote" ? "quotes"
          : initialCreating === "invoice" ? "invoices"
          : "jobs")
        : focusJobId
          ? "jobs"
          : focusSubscriptionId
            ? "subscriptions"
            : "overview";
  });
  // Persist tab whenever it changes.
  useEffect(() => {
    if (typeof window !== "undefined") window.sessionStorage.setItem(tabStorageKey, tab);
  }, [tab, tabStorageKey]);
  const [focusedJobId, setFocusedJobId] = useState<string | null>(focusJobId || null);
  /** The Invoices tab's filter and search (7 Dec 2026). */
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>(initialInvoiceFilter || "all");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  /** The All view's folded groups that are open (Unpaid is always shown). */
  const [openInvGroups, setOpenInvGroups] = useState<Set<string>>(new Set());
  // Codex phone r10: the customer window's unpaid list opens on its first 5 rows at 390, then "Show all N".
  const phoneList = useIsPhone();
  const [showAllUnpaid, setShowAllUnpaid] = useState(false);
  const [showAllPaid, setShowAllPaid] = useState(false);
  /** Send a reminder: asked first, never sent on one press. */
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const [reminding, setReminding] = useState(false);
  const [focusedSubId, setFocusedSubId] = useState<string | null>(focusSubscriptionId || null);

  // Inline "+ New X" mode — when set, the matching section renders the create
  // panel in place of the list view. Keeps creation inside the modal per
  // founder spec. `initialCreating` lets external callers (e.g. the Job
  // Board's "+ New job" launcher) request the panel be open on mount.
  const [creating, setCreating] = useState<null | "job" | "quote" | "invoice" | "subscription">(
    initialCreating || null,
  );
  /** Proposal flow (17 Nov 2026): + New proposal, with this customer already picked. */
  const [proposalFlowOpen, setProposalFlowOpen] = useState(false);
  const [proposalFlowSaid, setProposalFlowSaid] = useState("");

  /** A row's record, open in its list page's own drawer. */
  const [openDoc, setOpenDoc] = useState<OpenDoc | null>(null);
  /** A proposal open in Document Studio (the row's Edit), where Send lives. */
  const [editProposalId, setEditProposalId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<ProposalRowRef | null>(null);
  const [docSaid, setDocSaid] = useState<{ text: string; ok: boolean } | null>(null);
  /** The verbs the list pages' drawers take. Every caller passes `del`; one
   *  that does not gets a refusal that says so, never a silent no-op. */
  const drawerApi = useMemo(() => ({
    get: api.get,
    post: api.post,
    patch: api.patch,
    del: api.del ?? (async <T,>(_p: string): Promise<T> => { throw new Error("Delete is not available from this screen."); }),
  }), [api.get, api.post, api.patch, api.del]);
  /**
   * The page behind is told when the WINDOW closes, not after every send or
   * archive in a drawer: the page swaps its children for a spinner while it
   * reloads, which unmounts this window and the drawer open in it (and the
   * sentence saying what just happened). Same reason as the location page's
   * onChanged below.
   */
  // The sentence belongs to the tab it was said on.
  useEffect(() => { setDocSaid(null); }, [tab]);
  const pageStale = useRef(false);
  const markPageStale = () => { pageStale.current = true; };
  const closeWindow = () => {
    onClose();
    if (pageStale.current) { pageStale.current = false; onChanged?.(); }
  };

  const [detail, setDetail] = useState<ContactDetail | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  // ── the customer model (spec section 7 point 2) ──────────────────────────
  // LUMEN owns WHO the customer is; OLIVER owns WHAT WAS DONE. This modal
  // reads both, and it reads LUMEN through the SPARK client because that is
  // what a LUMEN client is called here.
  const lumen = useSparkApi();
  /** {kind, id} as the mixed list names them. Resolved once, however we opened. */
  const [subject, setSubject] = useState<{ kind: "company" | "person"; id: string } | null>(
    initialKind && initialLumenId ? { kind: initialKind, id: initialLumenId } : null,
  );
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [roles, setRoles] = useState<PersonRole[]>([]);
  const [customerProfile, setCustomerProfile] = useState<BillingProfile | null>(null);
  const [focusedLocationId, setFocusedLocationId] = useState<string | null>(focusLocationId || null);
  /**
   * "Show: all locations" on the tab strip. It narrows the six lists to one
   * site; each document reaches a site by its OWN road, which is why the
   * filter is a server parameter rather than six browser-side predicates that
   * would each have to know a different join (lib/customerAggregate.js).
   */
  const [locationFilter, setLocationFilter] = useState<string>("");

  // If we were given a job/sub id but no customerId, fetch the entity first to
  // resolve its contactId. This keeps callers from having to know who the
  // customer is before opening the modal.
  useEffect(() => {
    if (customerId) return;
    if (!focusJobId && !focusSubscriptionId) return;
    (async () => {
      try {
        if (focusJobId) {
          const j = await api.get<{ data?: { contactId?: string } } | { contactId?: string }>(`/jobs/${focusJobId}`);
          const cid = ((j as any)?.data?.contactId) ?? ((j as any)?.contactId);
          if (!cid) throw new Error("This job has no linked customer.");
          setCustomerId(cid);
        } else if (focusSubscriptionId) {
          const s = await api.get<{ data?: { contact_id?: string } } | { contact_id?: string }>(`/subscriptions/${focusSubscriptionId}`);
          const cid = ((s as any)?.data?.contact_id) ?? ((s as any)?.contact_id);
          if (!cid) throw new Error("This subscription has no linked customer.");
          setCustomerId(cid);
        }
      } catch (e) {
        setResolveErr((e as Error).message);
      }
    })();
  }, [customerId, focusJobId, focusSubscriptionId, api]);

  // An OLIVER contact UUID resolves to the same {kind, id} the list uses, so
  // everything below runs ONE path however the modal was opened.
  useEffect(() => {
    if (subject) return;
    if (!customerId) return;
    let live = true;
    api.get<{ data?: { kind?: "company" | "person"; lumen_id?: number } }>(`/customers/oliver/${customerId}`)
      .then((r) => {
        // useOliverApi already strips the {data} envelope (lib/oliverApi.ts), so
        // the body IS the record; accept the wrapped shape too, like the /jobs
        // read above. Reading only `.data` left every job-card click on
        // "Loading customer…" forever (pane test 25 Sep).
        type Resolved = { kind?: "company" | "person"; lumen_id?: number };
        const d = ((r as { data?: Resolved })?.data ?? r) as Resolved | undefined;
        if (!live) return;
        if (d?.kind && d?.lumen_id != null) setSubject({ kind: d.kind, id: String(d.lumen_id) });
        else setLoadErr("Could not resolve this customer.");
      })
      .catch((e) => {
        // Saying so beats an empty page: a customer OLIVER cannot resolve is a
        // fact the user needs, not a blank record that looks like "no work".
        if (live) setLoadErr((e as Error)?.message || "Could not resolve this customer.");
      });
    return () => { live = false; };
  }, [subject, customerId, api]);

  // Load the customer + activity once we know who they are.
  const reload = useCallback(async () => {
    if (!subject) return;
    setLoadErr(null);
    try {
      const path = `/customers/${subject.kind}/${subject.id}`;
      const [d, a] = await Promise.all([
        api.get<{ data: CustomerRecord } | CustomerRecord>(path),
        api.get<Activity>(`${path}/activity${locationFilter ? `?location_id=${locationFilter}` : ""}`),
      ]);
      const rec = ((d as { data?: CustomerRecord })?.data ?? d) as CustomerRecord;
      setDetail({
        contact_id: rec.oliver_contact_ids?.[0] ?? "",
        display_name: rec.name,
        person_company: rec.kind === "person" ? (rec.company ?? null) : null,
        first_name: null,
        last_name: null,
        email: rec.email,
        phone: rec.phone,
        company_name: rec.kind === "company" ? rec.name : null,
        addresses: [],
        financial_snapshot: rec.financial_snapshot,
        customer_kind: rec.kind,
        lumen_id: String(rec.lumen_id),
        account_id: rec.account_id ?? null,
        domain: rec.domain ?? null,
        oliver_contact_ids: rec.oliver_contact_ids || [],
      });
      setActivity(a);
    } catch (e) {
      setLoadErr((e as Error)?.message || "Failed to load this customer.");
    }
  }, [subject, locationFilter, api]);

  useEffect(() => { reload(); }, [reload]);

  // Duplicate inside the quote or invoice drawer closes it and asks for the new
  // copy by event (the list pages listen the same way): open it here too.
  useEffect(() => {
    function onQuote(e: Event) {
      const id = (e as CustomEvent<{ quoteId: string }>).detail?.quoteId;
      if (id) { reload(); setOpenDoc({ kind: "quote", id }); }
    }
    function onInvoice(e: Event) {
      const id = (e as CustomEvent<{ invoiceId: string }>).detail?.invoiceId;
      if (id) { reload(); setOpenDoc({ kind: "invoice", id }); }
    }
    window.addEventListener("oliver:open-quote", onQuote);
    window.addEventListener("oliver:open-invoice", onInvoice);
    return () => {
      window.removeEventListener("oliver:open-quote", onQuote);
      window.removeEventListener("oliver:open-invoice", onInvoice);
    };
  }, [reload]);

  /** The sites, the roles and the billing profile — once per customer. */
  const reloadModel = useCallback(async () => {
    if (!subject || !lumen.ready) return;
    const base = `/api/v1/customers/${subject.kind}/${subject.id}`;
    try {
      const [ls, ps, bp] = await Promise.all([
        lumen.get<{ data: LocationRow[] }>(`${base}/locations`),
        lumen.get<{ data: PersonRole[] }>(`${base}/people`).catch(() => ({ data: [] })),
        lumen.get<{ data: BillingProfile | null }>(`${base}/billing-profile`).catch(() => ({ data: null })),
      ]);
      setLocations(ls.data || []);
      setRoles(ps.data || []);
      setCustomerProfile(bp.data || null);
    } catch {
      setLocations([]); setRoles([]); setCustomerProfile(null);
    }
  }, [subject, lumen]);
  useEffect(() => { reloadModel(); }, [reloadModel]);

  // Title + subtitle for the drawer header. While we're resolving job→customer
  // these stay placeholder so the modal still opens.
  // 2026-09-25 (Brandon, walk 3.5): a job whose customer record is gone used to
  // leave this drawer on "Loading customer…" with a 404 line and no job. The job
  // is still a job; it opens, with a banner saying the customer is missing.
  const customerMissing = !!(loadErr || resolveErr) && !detail && !!focusedJobId;
  const title = detail ? contactName(detail, viewAs) : (customerMissing ? "Customer record missing" : (resolveErr ? "Couldn't load" : "Loading customer…"));
  const subtitle = detail
    ? [
        customerRecordType(detail.customer_kind, detail.person_company, viewAs),
        detail.customer_kind === "person" && detail.person_company && customerRecordType(detail.customer_kind, detail.person_company, viewAs) === "Business" ? `Contact at ${detail.person_company}` : null,
        // Codex phone r8: a person opened as their own Homeowner record still says which business they work at.
        detail.customer_kind === "person" && detail.person_company && customerRecordType(detail.customer_kind, detail.person_company, viewAs) === "Homeowner" ? `Works at ${detail.person_company}` : null,
        detail.email,
        detail.phone,
        locations.length ? `${locations.length} ${locations.length === 1 ? "location" : "locations"}` : null,
      ].filter(Boolean).join(" · ")
    : "";

  /** Jobs per site, so the Locations card can say how much has happened where. */
  const jobCountsByLocation = (activity?.jobs || []).reduce<Record<string, number>>((acc, j) => {
    const id = (j as { service_address_id?: string | null }).service_address_id;
    if (id) acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  /** Jobs at the open location, for the location page's "Jobs here" card. */
  const jobsAtFocusedLocation = (activity?.jobs || []).filter(
    (j) => (j as { service_address_id?: string }).service_address_id === focusedLocationId,
  );

  // ── Who to chase (7 Dec 2026): the money on this customer, and a reminder ──
  const invoiceRows = activity?.invoices || [];
  const invSummary = invoiceFilterSummary(invoiceRows);
  const lateRows = invoiceRows.filter(isLateRow);
  const shownInvoices = orderOwedFirst(invoiceRows.filter((i) => passesInvoiceFilter(i, invoiceFilter) && matchesInvoiceSearch(i, invoiceSearch)));
  const showOwed = () => { setTab("invoices"); setCreating(null); setInvoiceFilter("outstanding"); };
  /** One reminder per late invoice, through the Reminders page's own send (POST /reminders/send/:id). */
  const sendReminders = async () => {
    setReminding(true);
    let ok = 0; const failed: string[] = [];
    for (const i of lateRows) {
      try { await api.post(`/reminders/send/${i.invoice_id}`); ok++; }
      catch { failed.push(i.invoice_number); }
    }
    setReminding(false);
    setDocSaid(failed.length
      ? { ok: false, text: `${ok} reminder${ok === 1 ? "" : "s"} sent; ${failed.join(", ")} could not be sent. Open the invoice to check its email address.` }
      : { ok: true, text: `${ok} reminder${ok === 1 ? "" : "s"} sent to ${detail?.email || "the customer"}.` });
  };
  const askReminder = () => setAsk({
    title: "Send a payment reminder?",
    body: `${detail ? contactName(detail, viewAs) : "This customer"}: ${lateRows.length} late invoice${lateRows.length === 1 ? "" : "s"} (${fmtMoney(invSummary.late)}): ${lateRows.map((i) => i.invoice_number).join(", ")}. Each one is emailed${detail?.email ? ` to ${detail.email}` : ""} with its pay link. This covers only the late invoices; they owe ${fmtMoney(invSummary.owed)} in all, so ${fmtMoney(Math.max(0, invSummary.owed - invSummary.late))} of it is not late and is not mentioned. Nothing else changes.`,
    confirmLabel: lateRows.length === 1 ? "Yes, send the reminder" : `Yes, send ${lateRows.length} reminders`,
    onConfirm: () => { void sendReminders(); },
  });
  const footer = detail && activity && !detail.spark_only ? (
    <RecordWindowFooter product="oliver" actions={[
      // Codex 7 Dec 2026 (chase-in-one-place): the button says what it covers.
      lateRows.length > 0 && { key: "remind", label: `Remind about ${lateRows.length} late invoice${lateRows.length === 1 ? "" : "s"}`, tone: "accent", onClick: askReminder, busy: reminding, tour: "customer-send-reminder",
        title: "Email a payment reminder for each late invoice (you are asked first)" },
      invSummary.counts.outstanding > 0 && { key: "owed", label: `What they owe (${fmtMoney(invSummary.owed)})`, onClick: showOwed, tour: "customer-show-owed",
        title: "The invoices this customer still owes" },
      !!customerId && { key: "new-invoice", label: "+ New invoice", onClick: () => { setTab("invoices"); setCreating("invoice"); },
        title: "Raise an invoice for this customer" },
    ]} />
  ) : undefined;

  return (
    <DetailDrawer
      open
      onClose={closeWindow}
      title={title}
      subtitle={subtitle}
      size="fixed"
      width="xl"
      footer={footer}
      headerActions={detail ? (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {/* On-site flow Phase B (1 Oct 2026): "Card on file •••• 1234" when
              the customer saved a card — on the crew's tablet, from the
              one-time link or here. The OLIVER contact the card hangs off:
              the one we opened with, else the record's first. */}
          <CardOnFileBadge contactId={customerId || detail.contact_id || null} api={api} />
          {/* Primary CTA — most common path is "skip the quote, create a job"
              per founder spec 2026-05-25. Quote/Invoice/Subscription creation
              are exposed inside their sections. */}
          {/* Proposal flow (approved 17 Nov 2026): the customer is already
              answered, so this opens on the template step. */}
          {customerId && (
            <button type="button" data-tour="customer-new-proposal" data-customer-new-proposal title="A designed document for the customer: pick the Simple quote template to send a quote this way" onClick={() => setProposalFlowOpen(true)}
              style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "7px 13px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: "#0B1C24" }}>
              + New proposal
            </button>
          )}
          {/* 8 Dec 2026 (Codex): a direct New quote, the customer already filled in: the customer's own Quotes tab form. */}
          {customerId && (
            <button type="button" data-customer-new-quote onClick={() => { setTab("quotes"); setCreating("quote"); }}
              title="A plain quote for this customer, priced and ready to send"
              style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "7px 13px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: "#0B1C24" }}>
              + New quote
            </button>
          )}
          {customerId && (
            <Button variant="primary" onClick={() => { setTab("jobs"); setFocusedJobId(null); setCreating("job"); }}>
              + New job
            </Button>
          )}
        </div>
      ) : undefined}
    >
      {resolveErr && !customerMissing && (
        <div style={{ color: "#991B1B", background: "#FEE2E2", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 14 }}>{resolveErr}</div>
      )}
      {loadErr && !customerMissing && (
        <div style={{ color: "#991B1B", background: "#FEE2E2", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 14 }}>
          {loadErr} <Button variant="ghost" onClick={reload}>Retry</Button>
        </div>
      )}

      {customerMissing ? (
        <>
          <div style={{ background: "#FEF3C7", border: "1px solid #FCD34D", color: "#78350F", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 14 }}>
            This job's customer record is missing, so the customer's other work cannot be shown. The job itself is below.
          </div>
          <JobDetailPanel jobId={focusedJobId as string} api={api} onChanged={() => { onChanged?.(); }} />
        </>
      ) : !detail || !activity ? (
        <div style={{ color: "#5A7A8A", padding: 20 }}>Loading customer…</div>
      ) : (
        <>
          {/* 2026-06-20 — spark_only contact banner. The OLIVER /contacts/:id
              endpoint returns spark_only:true when the contact is still a
              SPARK prospect (not promoted to OLIVER customer yet — typical
              for a fresh booking before first paid invoice). Without this
              banner the modal was showing an empty Jobs/Invoices view with
              no explanation. */}
          {detail.spark_only && (
            <div style={{
              background: "#FEF3C7",
              border: "1px solid #FCD34D",
              color: "#78350F",
              borderRadius: 8,
              padding: "10px 14px",
              fontSize: 13,
              marginBottom: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}>
              <div>
                <strong>Still a SPARK prospect.</strong> No OLIVER jobs/invoices yet: 
                this customer hasn't been promoted to OLIVER (typically on first
                paid invoice). Current lifecycle: <code style={{ background: "#FDE68A", padding: "1px 6px", borderRadius: 4 }}>{detail.lifecycle_stage || "lead"}</code>
              </div>
              <a
                href={detail.spark_contact_id
                  ? `/app/services/spark_contacts?contactId=${detail.spark_contact_id}`
                  : "/app/services/spark_contacts"}
                style={{
                  background: "#92400E",
                  color: "#FFF",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                View in SPARK →
              </a>
            </div>
          )}
          {/* Section tabs. "Show: <location>" narrows all six lists (spec
              section 7 point 2: "tabs Jobs / Quotes / Proposals / Invoices /
              Payments / Subscriptions filterable by location"). Only shown
              when there is more than one site — the degeneracy rule again. */}
          {locations.length > 1 && (
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 12, color: "#5A7A8A" }}>
              Show:
              <select
                aria-label="Filter by location"
                data-testid="location-filter"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                style={{ padding: "5px 8px", border: "1px solid rgba(45,156,219,0.22)", borderRadius: 6, fontSize: 12 }}
              >
                <option value="">All locations</option>
                {locations.map((l) => <option key={l.location_id} value={l.location_id}>{l.name}</option>)}
              </select>
            </div>
          )}

          {/* Section tabs */}
          <div className="ptabs" style={{ marginBottom: 16 }}>
            <button className={`ptab${tab === "overview" ? " active" : ""}`} onClick={() => { setTab("overview"); setFocusedJobId(null); setFocusedSubId(null); }}>Overview</button>
            <button className={`ptab${tab === "jobs" ? " active" : ""}`} onClick={() => { setTab("jobs"); setFocusedJobId(null); }}>Jobs ({activity.jobs.length})</button>
            <button className={`ptab${tab === "quotes" ? " active" : ""}`} onClick={() => setTab("quotes")}>Quotes ({activity.quotes.length})</button>
            <button className={`ptab${tab === "proposals" ? " active" : ""}`} onClick={() => setTab("proposals")}>Proposals ({activity.proposals?.length ?? 0})</button>
            <button className={`ptab${tab === "invoices" ? " active" : ""}`} onClick={() => setTab("invoices")}>Invoices ({activity.invoices.length})</button>
            <button className={`ptab${tab === "payments" ? " active" : ""}`} onClick={() => setTab("payments")}>Payments ({activity.payments.length})</button>
            <button className={`ptab${tab === "subscriptions" ? " active" : ""}`} onClick={() => { setTab("subscriptions"); setFocusedSubId(null); }}>Subscriptions ({activity.subscriptions?.length ?? 0})</button>
          </div>

          {/* ── Overview: the location page, or the five cards ── */}
          {tab === "overview" && focusedLocationId && subject && (
            <LocationPanel
              customerKind={subject.kind}
              customerId={subject.id}
              customerName={contactName(detail, viewAs)}
              locationId={focusedLocationId}
              location={locations.find((l) => l.location_id === focusedLocationId) || null}
              roles={roles}
              jobs={jobsAtFocusedLocation}
              customerProfile={customerProfile}
              onBack={() => setFocusedLocationId(null)}
              /* The MODAL's own two reloads, and deliberately NOT the page's.
                 OliverPageWrapper swaps its children for a spinner while the
                 list refetches, which unmounts this modal and takes the open
                 location with it — so editing a gate code bounced the user
                 back to the customer's Overview. Nothing on this panel changes
                 what the list shows; adding or archiving a location does, and
                 that call still tells the page. */
              onChanged={() => { reloadModel(); reload(); }}
              onOpenJob={(jobId) => { setFocusedLocationId(null); setTab("jobs"); setFocusedJobId(jobId); }}
            />
          )}

          {tab === "overview" && !focusedLocationId && (
            <>
              {detail.financial_snapshot && (
                <div className="stat-row" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
                  <div className="stat-card">
                    <div className="stat-lbl">Lifetime value</div>
                    <div className="stat-val">{fmtMoney(detail.financial_snapshot.net_collected)}</div>
                    <div className="stat-delta neu">net of refunds</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-lbl">Total jobs</div>
                    <div className="stat-val">{detail.financial_snapshot.total_jobs}</div>
                    <div className="stat-delta neu">last: {fmtDate(detail.financial_snapshot.last_job_date)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-lbl">Avg invoice</div>
                    <div className="stat-val">{fmtMoney(detail.financial_snapshot.avg_invoice_value)}</div>
                  </div>
                  <div className="stat-card" role="button" tabIndex={0} data-tour="customer-outstanding-card" onClick={showOwed}
                    onKeyDown={(e) => { if (e.key === "Enter") showOwed(); }}
                    title="Open the invoices this customer still owes" style={{ cursor: "pointer" }}>
                    <div className="stat-lbl">Outstanding</div>
                    <div className="stat-val">{fmtMoney(detail.financial_snapshot.outstanding_balance)}</div>
                    <div className="stat-delta neu">last paid: {fmtDate(detail.financial_snapshot.last_payment_date)}</div>
                  </div>
                </div>
              )}

              {/* The five cards, the SAME components SPARK's Companies page
                  renders. "Service addresses" is gone: it listed the very rows
                  the Locations card now shows, read-only and with no way to
                  open one — two views of one thing, and the weaker one was the
                  only one the crew could reach. */}
              {subject && (
                <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", marginTop: 12 }}>
                  <BillingCard
                    customerKind={subject.kind}
                    customerId={subject.id}
                    people={roles}
                    accent="#2D9CDB"
                    onChanged={() => { reloadModel(); }}
                  />
                  {/* The labeled emails and phones the shared Add drawer saves (mockup section 3). */}
                  <ContactPointsCard customerKind={subject.kind} customerId={subject.id} accent="#2D9CDB" onChanged={() => { reloadModel(); }} />
                  <RolesCard
                    customerKind={subject.kind}
                    customerId={subject.id}
                    locations={locations}
                    accent="#2D9CDB"
                    onChanged={() => { reloadModel(); }}
                  />
                  <div style={{ gridColumn: "1 / -1" }}>
                    <LocationsCard
                      customerKind={subject.kind}
                      customerId={subject.id}
                      customerName={contactName(detail, viewAs)}
                      locations={locations}
                      roles={roles}
                      jobCounts={jobCountsByLocation}
                      /* A person with one location gets the card COLLAPSED,
                         not hidden: a homeowner still has an address, and
                         hiding it is how the gate code becomes unreachable. */
                      collapsedWhenSingle={subject.kind === "person"}
                      accent="#2D9CDB"
                      onOpenLocation={(id) => setFocusedLocationId(id)}
                      onChanged={() => { reloadModel(); onChanged?.(); }}
                    />
                  </div>
                  <NotesCard
                    path={`/api/v1/customers/${subject.kind}/${subject.id}/notes`}
                    accent="#2D9CDB"
                  />
                  {/* D-136. The rows with NO location — a site map filed
                      against Ankeny is a fact about Ankeny and has no business
                      appearing here as if it covered every site. */}
                  <FilesCard
                    path={`/customers/${subject.kind}/${subject.id}/files`}
                    title="Files for the whole account"
                    subtitle="Contracts, insurance certificates and anything else that covers every site. A site's own map lives on its location page."
                    emptyText="Nothing here yet. The signed agreement and the certificate of insurance belong here."
                    accent="#2D9CDB"
                  />
                  <ActivityCard customerKind={subject.kind} customerId={subject.id} />
                </div>
              )}

              {/* Person-only, and only when OLIVER actually knows this person:
                  the record to edit, the crew they prefer and the cards on
                  file all hang off an OLIVER contact, which a company has
                  none of. */}
              {detail.customer_kind === "person" && customerId && (
                <>
                  <CustomerInfoCard
                    detail={detail}
                    api={api}
                    onSaved={() => { reload(); onChanged?.(); }}
                  />

                  {/* F-66 — Preferred crew picker (primary + ordered backups). */}
                  <PreferredCrewCard
                    detail={detail}
                    api={api}
                    onSaved={() => { reload(); onChanged?.(); }}
                  />

                  {api.del && (
                    <PaymentMethodsCard
                      customerId={customerId}
                      api={{
                        get: api.get,
                        post: api.post,
                        del: api.del,
                      }}
                    />
                  )}
                </>
              )}
            </>
          )}

          {/* ── Jobs (list / focused detail / create panel — all inline) ── */}
          {tab === "jobs" && (
            creating === "job" && customerId && subject ? (
              <JobCreatePanel
                customerName={detail ? contactName(detail, viewAs) : undefined}
                customerId={customerId}
                subject={subject}
                api={api}
                prefillJob={prefillJob}
                onCancel={() => setCreating(null)}
                onCreated={(newId) => {
                  setCreating(null);
                  reload();
                  onChanged?.();
                  if (newId) setFocusedJobId(newId);
                }}
                onRecurringCreated={({ firstJobId }) => {
                  // Recurring path: hop to the first auto-generated job so the
                  // user can schedule crew immediately.
                  setCreating(null);
                  reload();
                  onChanged?.();
                  if (firstJobId) setFocusedJobId(firstJobId);
                }}
              />
            ) : focusedJobId ? (
              <JobDetailPanel
                jobId={focusedJobId}
                api={api}
                onChanged={() => { reload(); onChanged?.(); }}
                topSlot={
                  <button
                    onClick={() => setFocusedJobId(null)}
                    style={{ background: "none", border: "none", color: "#1A7DB5", cursor: "pointer", fontSize: 12, fontWeight: 500, marginBottom: 10 }}
                  >
                    ← All jobs for {contactName(detail, viewAs)}
                  </button>
                }
              />
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                  <Button variant="primary" onClick={() => setCreating("job")}>+ New job</Button>
                </div>
                <table className="tbl">
                  <thead><tr><th>Job #</th><th>Title</th><th>Status</th><th>Scheduled</th><th></th></tr></thead>
                  <tbody>
                    {activity.jobs.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: "center", padding: "20px 0", color: "#5A7A8A" }}>No jobs yet: click "+ New job" to create the first.</td></tr>
                    ) : activity.jobs.map((j) => (
                      <tr key={j.job_id} style={{ cursor: "pointer" }} onClick={() => setFocusedJobId(j.job_id)}>
                        <td><strong>{j.job_number || j.job_id.slice(0, 8)}</strong></td>
                        <td>{j.title || "—"}</td>
                        <td><StatusBadge status={j.status} /></td>
                        <td>{fmtDate(j.scheduled_start)}</td>
                        <td style={{ textAlign: "right", color: "#1A7DB5", fontSize: 11 }}>Open →</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )
          )}

          {/* ── Quotes (list / create panel) ── */}
          {tab === "quotes" && (
            creating === "quote" && customerId && subject ? (
              <>
              {/* 8 Dec 2026 (Codex): a quote needs a service location. Said before the form, and the address is added HERE
                  (the Locations card's own add form), not by cancelling to Overview. */}
              {detail && locations.length === 0 && (
                <div data-quote-needs-location style={{ marginBottom: 12 }}>
                  <div style={{ background: "#FEF3C7", border: "1px solid #FDE68A", color: "#92400E", borderRadius: 6, padding: "8px 12px", fontSize: 12, marginBottom: 8 }}>
                    A quote needs the address of the work, and {contactName(detail, viewAs)} has none yet. Add it below (a name for the place and the street address), then finish the quote.
                  </div>
                  <LocationsCard
                    customerKind={subject.kind}
                    customerId={subject.id}
                    customerName={contactName(detail, viewAs)}
                    locations={locations}
                    roles={roles}
                    accent="#2D9CDB"
                    onChanged={() => { reloadModel(); onChanged?.(); }}
                  />
                </div>
              )}
              <QuoteCreatePanel
                key={`quote-${locations.length}`}
                customerName={detail ? contactName(detail, viewAs) : undefined}
                customerId={customerId}
                subject={subject}
                api={api}
                onCancel={() => setCreating(null)}
                onCreated={() => { setCreating(null); reload(); onChanged?.(); }}
              />
              </>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                  <Button variant="primary" onClick={() => setCreating("quote")}>+ New quote</Button>
                </div>
                <table className="tbl">
                  <thead><tr><th>Status</th><th style={{ textAlign: "right" }}>Total</th><th>Valid until</th><th>Created</th><th></th></tr></thead>
                  <tbody>
                    {activity.quotes.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: "center", padding: "20px 0", color: "#5A7A8A" }}>No quotes yet: quotes are optional. Click "+ New job" to skip straight to scheduling.</td></tr>
                    ) : activity.quotes.map((q) => (
                      /* The Quotes & Proposals list's own quote drawer: Send to
                         customer (a draft), Duplicate, Convert, Delete. */
                      <tr key={q.quote_id} data-customer-quote-row={q.quote_id} style={{ cursor: "pointer" }} onClick={() => setOpenDoc({ kind: "quote", id: q.quote_id })}>
                        <td><StatusBadge status={q.status} /></td>
                        <td style={{ textAlign: "right" }}>{fmtMoney(q.total)}</td>
                        <td>{fmtDate(q.valid_until)}</td>
                        <td>{fmtDate(q.created_at)}</td>
                        <td style={{ textAlign: "right", color: "#1A7DB5", fontSize: 11 }}>Open →</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )
          )}

          {/* ── Proposals: a row opens the proposal (a draft straight into
              Document Studio, where Send is); Edit and Delete/Archive are the
              Quotes & Proposals list's own row buttons. Creating one is still
              the builder's, from Quotes & Proposals. ── */}
          {tab === "proposals" && (
            <table className="tbl">
              <thead><tr><th>Title</th><th>Status</th><th style={{ textAlign: "right" }}>Total</th><th>Created</th><th></th></tr></thead>
              <tbody>
                {(activity.proposals?.length ?? 0) === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: "20px 0", color: "#5A7A8A" }}>
                    No proposals yet. Build one from Quotes &amp; Proposals: a proposal can cover several of this customer's locations.
                  </td></tr>
                ) : (activity.proposals || []).map((p) => (
                  <tr key={p.proposal_id} data-customer-proposal-row={p.proposal_id} style={{ cursor: "pointer" }} onClick={() => setOpenDoc({ kind: "proposal", id: p.proposal_id })}>
                    <td>
                      <strong>{p.title || p.proposal_id.slice(0, 8)}</strong>
                      {p.proposal_number && <div style={{ fontSize: 11, color: "#5A7A8A", fontFamily: "monospace" }}>{p.proposal_number}</div>}
                    </td>
                    <td><StatusBadge status={p.status} /></td>
                    {/* D-164: lines on several billing bases have no one total;
                        the cell says each basis's total, as the list does. */}
                    <td style={{ textAlign: "right" }}>
                      {amountWords(p)
                        ? <span data-per-event="1" style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24" }}
                            title="The lines on this document are charged on different bases, so each basis has its own total and they are never added together">
                            {amountWords(p)}
                          </span>
                        : fmtMoney(p.total)}
                    </td>
                    <td>{fmtDate(p.created_at)}</td>
                    <td style={{ textAlign: "right" }}>
                      <ProposalRowActions
                        row={proposalRef(p)}
                        onEdit={setEditProposalId}
                        onRemove={setConfirmRemove}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* ── Invoices (list / create panel) ── */}
          {tab === "invoices" && (
            creating === "invoice" && customerId && subject ? (
              <InvoiceCreatePanel
                customerName={detail ? contactName(detail, viewAs) : undefined}
                customerId={customerId}
                subject={subject}
                api={api}
                onCancel={() => setCreating(null)}
                onCreated={() => { setCreating(null); reload(); onChanged?.(); }}
              />
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                  <div className="ptabs" data-tour="customer-invoice-filter" style={{ marginBottom: 0 }}>
                    {INVOICE_FILTERS.map((f) => (
                      <button key={f.key} type="button" title={f.title} data-invoice-filter={f.key}
                        className={`ptab${invoiceFilter === f.key ? " active" : ""}`} onClick={() => setInvoiceFilter(f.key)}>
                        {f.label} <span style={{ opacity: 0.7, fontSize: 11 }}>{invSummary.counts[f.key]}</span>
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input type="search" value={invoiceSearch} onChange={(e) => setInvoiceSearch(e.target.value)}
                      placeholder="Search invoice #" aria-label="Search this customer's invoices" data-tour="customer-invoice-search"
                      style={{ width: 170, padding: "6px 10px", border: "1px solid rgba(45,156,219,0.22)", borderRadius: 6, fontSize: 12 }} />
                    <Button variant="primary" onClick={() => setCreating("invoice")}>+ New invoice</Button>
                  </div>
                </div>
                <div data-customer-owed-line style={{ fontSize: 12, color: "#5A7A8A", marginBottom: 8 }}>
                  {customerOwedLine(invoiceRows, shownInvoices.length, invoiceFilter, fmtMoney)}
                </div>
                {/* The base list structure (DataTable): a table on desktop, one card per invoice on a phone
                    (D-CODEX-CUSTOMER-WINDOW-INVOICES-PHONE, 7 Dec 2026). */}
                {(() => {
                  const table = (rows: typeof shownInvoices) => (
                <DataTable
                  rows={rows}
                  rowKey={(i) => i.invoice_id}
                  onRowClick={(i) => setOpenDoc({ kind: "invoice", id: i.invoice_id })}
                  rowAttrs={(i) => ({ "data-customer-invoice-row": i.invoice_id })}
                  emptyMessage={activity.invoices.length === 0 ? "No invoices yet" : "No invoices match this filter."}
                  columns={[
                    { key: "invoice_number", header: "Invoice #", phone: "title", render: (i) => <strong>{i.invoice_number}</strong> },
                    { key: "status", header: "Status", phone: "status", render: (i) => (
                      <StatusBadge status={invoiceStatusWord(i.status, isLateRow(i))} />
                    ) },
                    { key: "total", header: "Total", align: "right", phone: "line", render: (i) => fmtMoney(i.total) },
                    { key: "amount_paid", header: "Paid", align: "right", phone: "line", render: (i) => fmtMoney(i.amount_paid) },
                    { key: "balance_due", header: "Balance", align: "right", phone: "amount", render: (i) => fmtMoney(i.balance_due) },
                    { key: "source", header: "Source", phone: "hide", render: (i) => <span style={{ fontSize: 10, textTransform: "uppercase", color: "#5A7A8A" }}>{i.source || "oliver"}</span> },
                    // Codex 7 Dec 2026 (who-to-chase-first): "Date" did not say which date; the due date carries
                    // how late it is beside it, and the issued date has its own name.
                    { key: "due_date", header: "Due date", render: (i) => (
                      <span data-customer-invoice-due>
                        {i.due_date ? fmtDate(i.due_date) : "No due date set"}
                        {isLateRow(i) && <span style={{ fontSize: 10, color: "#B91C1C", marginLeft: 6 }}>{i.days_late} day{Number(i.days_late) === 1 ? "" : "s"} late</span>}
                      </span>
                    ) },
                    { key: "created_at", header: "Issued", phone: "hide", render: (i) => fmtDate(i.created_at) },
                    { key: "actions", header: "Actions", phone: "full", render: (i) => (
                      <span onClick={(e) => e.stopPropagation()}>
                        <InvoiceRowActions
                          invoiceId={i.invoice_id}
                          isPaid={i.status === "paid"}
                          balance={Number(i.balance_due ?? i.total)}
                          api={api}
                          onCharged={() => { reload(); onChanged?.(); }}
                        />
                      </span>
                    ) },
                  ]}
                />
                  );
                  if (invoiceFilter !== "all") return table(shownInvoices);
                  const g = splitInvoiceGroups(shownInvoices);
                  const group = (key: "paid" | "other", label: string, rows: typeof shownInvoices, total: string) => rows.length === 0 ? null : (
                    <div key={key} data-invoice-group={key} style={{ marginTop: 10 }}>
                      <button type="button" aria-expanded={openInvGroups.has(key)} data-invoice-group-toggle={key}
                        onClick={() => setOpenInvGroups((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; })}
                        style={{ width: "100%", textAlign: "left", padding: "8px 10px", border: "1px solid rgba(45,156,219,0.22)", borderRadius: 6, background: "#F2F6F9", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                        {openInvGroups.has(key) ? "▾" : "▸"} {label} ({rows.length}){total ? ` · ${total}` : ""}
                      </button>
                      {openInvGroups.has(key) && <div style={{ marginTop: 6 }}>{table(rows)}</div>}
                    </div>
                  );
                  return (
                    <>
                      <div data-invoice-group="unpaid">
                        <div data-invoice-group-head="unpaid" style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                          Unpaid ({g.unpaid.length}) · {fmtMoney(g.unpaidTotal)} owed
                        </div>
                        {g.unpaid.length ? table(phoneList ? firstRows(g.unpaid, showAllUnpaid) : g.unpaid) : <div style={{ fontSize: 12, color: "#5A7A8A" }}>Nothing unpaid.</div>}
                        {phoneList && !showAllUnpaid && showAllLabel(g.unpaid.length) && (
                          <button type="button" data-invoice-show-all onClick={() => setShowAllUnpaid(true)}
                            style={{ width: "100%", marginTop: 6, minHeight: 40, border: "1px solid rgba(45,156,219,0.35)", borderRadius: 6, background: "#fff", fontSize: 13, fontWeight: 600, color: "#1A7DB5" }}>
                            {showAllLabel(g.unpaid.length)}
                          </button>
                        )}
                      </div>
                      {phoneList && g.paid.length > 0 ? (
                        // Codex phone r11 (chase layout 3): the Paid history is a compact list under the unpaid summary, first 3 rows, not collapsed.
                        <div data-invoice-group="paid" data-invoice-paid-compact style={{ marginTop: 10 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Paid ({g.paid.length}) · {fmtMoney(g.paidTotal)} paid</div>
                          <div style={{ border: "1px solid rgba(45,156,219,0.22)", borderRadius: 6, background: "#fff" }}>
                            {firstRows(g.paid, showAllPaid, paidRowCap(g.paid.length)).map((i) => (
                              <button key={i.invoice_id} type="button" data-customer-invoice-row={i.invoice_id} onClick={() => setOpenDoc({ kind: "invoice", id: i.invoice_id })}
                                style={{ display: "flex", justifyContent: "space-between", gap: 8, width: "100%", minHeight: 40, alignItems: "center", padding: "0 10px", border: 0, borderBottom: "1px solid #EEF3F6", background: "transparent", fontSize: 13, textAlign: "left" }}>
                                <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><strong>{i.invoice_number}</strong> · Paid · {fmtDate(i.created_at)}</span>
                                <span style={{ fontVariantNumeric: "tabular-nums" }}>{fmtMoney(i.total)}</span>
                              </button>
                            ))}
                          </div>
                          {!showAllPaid && g.paid.length > paidRowCap(g.paid.length) && (
                            <button type="button" data-invoice-paid-show-all onClick={() => setShowAllPaid(true)}
                              style={{ width: "100%", marginTop: 6, minHeight: 40, border: "1px solid rgba(45,156,219,0.35)", borderRadius: 6, background: "#fff", fontSize: 13, fontWeight: 600, color: "#1A7DB5" }}>
                              Show all {g.paid.length} paid
                            </button>
                          )}
                        </div>
                      ) : group("paid", "Paid", g.paid, `${fmtMoney(g.paidTotal)} paid`)}
                      {group("other", "Drafts and other", g.other, "")}
                    </>
                  );
                })()}
              </>
            )
          )}

          {/* ── Payments ── */}
          {tab === "payments" && (
            <table className="tbl">
              <thead><tr><th>Date</th><th>Invoice</th><th>Type</th><th style={{ textAlign: "right" }}>Amount</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {activity.payments.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: "center", padding: "20px 0", color: "#5A7A8A" }}>No payments yet</td></tr>
                ) : activity.payments.map((p) => (
                  /* The Payments page's own drawer (Refund this payment). */
                  <tr key={p.payment_id} data-customer-payment-row={p.payment_id} style={{ cursor: "pointer" }} onClick={() => setOpenDoc({ kind: "payment", id: p.payment_id })}>
                    <td>{fmtDate(p.paid_at)}</td>
                    <td>{p.invoice_number ? <span style={{ fontFamily: "monospace" }}>{p.invoice_number}</span> : "—"}</td>
                    <td>{p.type}</td>
                    <td style={{ textAlign: "right", color: p.type === "refund" ? "#9333EA" : "#059669" }}>
                      {p.type === "refund" ? "−" : ""}{fmtMoney(p.amount)}
                    </td>
                    <td><StatusBadge status={p.status} /></td>
                    <td style={{ textAlign: "right", color: "#1A7DB5", fontSize: 11 }}>Open →</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* ── Subscriptions (list / focused detail / create — all inline) ── */}
          {tab === "subscriptions" && (
            creating === "subscription" && customerId && subject ? (
              <SubscriptionCreatePanel
                customerName={detail ? contactName(detail, viewAs) : undefined}
                customerId={customerId}
                subject={subject}
                api={api}
                onCancel={() => setCreating(null)}
                onCreated={(newId) => {
                  setCreating(null);
                  reload();
                  onChanged?.();
                  if (newId) setFocusedSubId(newId);
                }}
                onRecurringCreated={({ subscriptionId, firstJobId }) => {
                  // Founder spec 2026-05-25: after creating a subscription
                  // the modal jumps to the first auto-created job so the
                  // user can schedule crew. If for any reason no job got
                  // generated, fall back to focusing the new subscription.
                  setCreating(null);
                  reload();
                  onChanged?.();
                  if (firstJobId) {
                    setTab("jobs");
                    setFocusedJobId(firstJobId);
                  } else if (subscriptionId) {
                    setFocusedSubId(subscriptionId);
                  }
                }}
              />
            ) : focusedSubId ? (
              <SubscriptionDetailPanel
                subscriptionId={focusedSubId}
                api={api}
                onChanged={() => { reload(); onChanged?.(); }}
                topSlot={
                  <button
                    onClick={() => setFocusedSubId(null)}
                    style={{ background: "none", border: "none", color: "#1A7DB5", cursor: "pointer", fontSize: 12, fontWeight: 500, marginBottom: 10 }}
                  >
                    ← All subscriptions for {contactName(detail, viewAs)}
                  </button>
                }
              />
            ) : (
              <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                <Button variant="primary" onClick={() => setCreating("subscription")}>+ New subscription</Button>
              </div>
              <table className="tbl">
                <thead><tr>
                  <th>Service</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th>Cycle</th><th>Discount</th><th>Renews</th><th>Status</th><th></th>
                </tr></thead>
                <tbody>
                  {!(activity.subscriptions ?? []).length ? (
                    <tr><td colSpan={7} style={{ textAlign: "center", padding: "20px 0", color: "#5A7A8A" }}>No subscriptions yet</td></tr>
                  ) : (activity.subscriptions ?? []).map((s) => (
                    <tr key={s.subscription_id} style={{ cursor: "pointer" }} onClick={() => setFocusedSubId(s.subscription_id)}>
                      <td>
                        <div style={{ fontSize: 12, fontWeight: 500, color: "#0B1C24" }}>{s.service_name}</div>
                        {s.line_items && s.line_items !== s.service_name && (
                          <div style={{ fontSize: 11, color: "#5A7A8A" }}>{s.line_items}</div>
                        )}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "monospace" }}>{fmtMoney(s.amount)}</td>
                      <td>{s.billing_interval_count > 1 ? `every ${s.billing_interval_count} ${s.billing_interval}s` : `/${s.billing_interval}`}</td>
                      <td>
                        {s.coupon_name
                          ? <span style={{ fontSize: 11, color: "#9333EA" }}>{s.coupon_name}{s.discount_percent ? ` (${s.discount_percent}% off)` : s.discount_amount ? ` ($${s.discount_amount} off)` : ""}</span>
                          : "—"}
                      </td>
                      <td>{s.cancel_at_period_end ? <span style={{ color: "#B45309" }}>ends {fmtDate(s.current_period_end)}</span> : fmtDate(s.current_period_end)}</td>
                      <td><StatusBadge status={s.status} /></td>
                      <td style={{ textAlign: "right", color: "#1A7DB5", fontSize: 11 }}>Open →</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </>
            )
          )}
        </>
      )}
      {proposalFlowSaid && (
        <div role="status" data-customer-proposal-said style={{ position: "sticky", bottom: 0, background: "#E9F7EF", color: "#15803D", borderRadius: 6, padding: "8px 10px", fontSize: 13, marginTop: 10 }}>
          {proposalFlowSaid} It is under Invoicing &amp; Administration &gt; Billing &gt; Quotes &amp; Proposals.
        </div>
      )}
      {proposalFlowOpen && customerId && (
        <ProposalFlow customerId={customerId} onClose={(msg) => { setProposalFlowOpen(false); if (msg) setProposalFlowSaid(msg); }} />
      )}

      <ConfirmDialog ask={ask} product="oliver" onClose={() => setAsk(null)} />

      {/* What a drawer or a confirm did, said here (the list pages' flash). */}
      {docSaid && (
        <div role="status" data-customer-doc-said
          style={{ position: "sticky", bottom: 0, marginTop: 10, padding: "8px 10px", fontSize: 12, borderRadius: 6,
                   background: docSaid.ok ? "#D1FAE5" : "#FEF2F2", color: docSaid.ok ? "#047857" : "#991B1B",
                   border: `1px solid ${docSaid.ok ? "#A7F3D0" : "#FECACA"}` }}>
          {docSaid.text}
        </div>
      )}

      {/* ── The list pages' own drawers, opened from a row ── */}
      <Suspense fallback={null}>
        {openDoc?.kind === "quote" && (
          <QuoteDetailDrawer
            quoteId={openDoc.id}
            onClose={() => setOpenDoc(null)}
            onChanged={() => { reload(); markPageStale(); }}
            api={drawerApi}
          />
        )}
        {openDoc?.kind === "proposal" && (
          <ProposalDetailDrawer
            proposalId={openDoc.id}
            proposalSummary={proposalSummaryOf(openDoc.id)}
            onClose={() => { setOpenDoc(null); reload(); }}
            onChanged={() => { reload(); markPageStale(); }}
            api={drawerApi}
          />
        )}
        {openDoc?.kind === "invoice" && (
          <InvoiceDetailDrawer
            invoiceId={openDoc.id}
            onClose={() => setOpenDoc(null)}
            onChanged={() => { reload(); markPageStale(); }}
            api={drawerApi}
          />
        )}
        {openDoc?.kind === "payment" && (
          <PaymentDetailDrawer
            paymentId={openDoc.id}
            onClose={() => setOpenDoc(null)}
            onMutated={() => { reload(); markPageStale(); }}
            api={drawerApi}
          />
        )}
        {/* The row's Edit: Document Studio on the document itself (D-04), where
            Send to customer and its gate live. No revision is created. */}
        {editProposalId && (
          <CreateProposalDrawer
            proposalId={editProposalId}
            onClose={() => { setEditProposalId(null); reload(); }}
            onCreated={(msg: string) => { setEditProposalId(null); setDocSaid({ text: msg, ok: !/fail|could not/i.test(msg) }); reload(); markPageStale(); }}
            api={drawerApi}
          />
        )}
      </Suspense>
      {confirmRemove && (
        <ProposalDeleteConfirm
          row={confirmRemove}
          eyebrow="OLIVER · CUSTOMER"
          del={drawerApi.del}
          onClose={() => setConfirmRemove(null)}
          onDone={async (msg, ok) => {
            if (ok) setConfirmRemove(null);
            setDocSaid({ text: msg, ok });
            if (ok) { await reload(); markPageStale(); }
          }}
        />
      )}
    </DetailDrawer>
  );

  /** A proposal row as the shared row buttons and confirm name it. */
  function proposalRef(p: NonNullable<Activity["proposals"]>[number]): ProposalRowRef {
    return { id: p.proposal_id, title: p.title || "Proposal", number: p.proposal_number || p.proposal_id.slice(0, 8), status: p.status };
  }

  /** The row as the proposal drawer's summary (the list page hands it the list row the same way). */
  function proposalSummaryOf(id: string): Proposal | null {
    const p = (activity?.proposals || []).find((x) => x.proposal_id === id);
    return p ? ({ ...p, title: p.title ?? "Proposal", proposal_number: p.proposal_number ?? "" } as unknown as Proposal) : null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CustomerInfoCard — name / email / phone / company + inline edit.
// Patches lumen.contact via PATCH /contacts/:id (unified contact model since
// migration 017).
// ─────────────────────────────────────────────────────────────────────────────
function CustomerInfoCard({
  detail, api, onSaved,
}: {
  detail: ContactDetail;
  api: { patch: <T>(p: string, b: unknown) => Promise<T> };
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  // 3-field model (mirrors Stripe Dashboard's "More options" + invoice display):
  //   displayName = Stripe customer.name (appears on invoices)
  //   company     = Stripe metadata.business_name (the legal entity)
  //   first/last  = Stripe metadata.individual_name (the human contact)
  const [displayName, setDisplayName] = useState(detail.display_name || "");
  const [first, setFirst] = useState(detail.first_name || "");
  const [last, setLast] = useState(detail.last_name || "");
  const [email, setEmail] = useState(detail.email || "");
  const [phone, setPhone] = useState(detail.phone ? formatPhone(detail.phone) : "");
  const [company, setCompany] = useState(detail.company_name || "");
  // F-42 — crew-only customer notes that prefill new jobs.
  const [internalNotes, setInternalNotes] = useState(detail.internal_notes || "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function startEdit() {
    setDisplayName(detail.display_name || "");
    setFirst(detail.first_name || "");
    setLast(detail.last_name || "");
    setEmail(detail.email || "");
    setPhone(detail.phone ? formatPhone(detail.phone) : "");
    setCompany(detail.company_name || "");
    setInternalNotes(detail.internal_notes || "");
    setErr(null);
    setEditing(true);
  }

  async function save() {
    setErr(null);
    if (!first.trim() && !last.trim() && !company.trim() && !displayName.trim()) {
      setErr("Need at least a display name, customer name, or business name.");
      return;
    }
    setSaving(true);
    try {
      const targetId = detail.legacy_oliver_uuid || detail.contact_id;
      await api.patch(`/contacts/${targetId}`, {
        display_name: displayName.trim() || null,
        first_name: first.trim() || null,
        last_name: last.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        company_name: company.trim() || null,
        internal_notes: internalNotes.trim() || null,
      });
      setEditing(false);
      onSaved();
    } catch (e) { setErr((e as Error).message || "Save failed"); }
    finally { setSaving(false); }
  }

  const inputS: React.CSSProperties = {
    width: "100%", padding: "7px 10px", fontSize: 12,
    border: "1px solid rgba(45,156,219,0.28)", borderRadius: 6, background: "#fff",
  };
  const labelS: React.CSSProperties = {
    display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A",
    marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.4,
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <div className="card-ttl">Customer info</div>
          <div className="card-sub">Shared contact record: also visible in SPARK CRM.</div>
        </div>
        {!editing && (
          <Button variant="secondary" onClick={startEdit}>Edit</Button>
        )}
      </div>

      {err && (
        <div style={{ background: "#FEE2E2", border: "1px solid #FECACA", color: "#991B1B", borderRadius: 6, padding: "8px 12px", fontSize: 12, marginTop: 10 }}>
          {err}
        </div>
      )}

      {editing ? (
        <div style={{ marginTop: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelS}>Display name <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, color: "#7C97A6" }}>: appears on invoices</span></label>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={inputS} placeholder="Customer name" />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelS}>Business name</label>
              <input value={company} onChange={(e) => setCompany(e.target.value)} style={inputS} placeholder="The legal entity name, if different" />
            </div>
            <div>
              <label style={labelS}>Customer first name</label>
              <input value={first} onChange={(e) => setFirst(e.target.value)} style={inputS} placeholder="Owner / primary contact" />
            </div>
            <div>
              <label style={labelS}>Customer last name</label>
              <input value={last} onChange={(e) => setLast(e.target.value)} style={inputS} />
            </div>
            <div>
              <label style={labelS}>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputS} />
            </div>
            <div>
              <label style={labelS}>Phone</label>
              <PhoneInput value={phone} onChange={setPhone} style={inputS} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelS}>Internal notes (crew only: auto-prefills new jobs)</label>
              <textarea
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="e.g. Gate code 1234, dog in back yard, use side entrance. Never shown to the customer."
                style={{ ...inputS, fontFamily: "inherit", resize: "vertical" }}
              />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <InfoRow label="Display name" value={detail.display_name || detail.company_name || [detail.first_name, detail.last_name].filter(Boolean).join(" ") || "—"} />
            <InfoRow label="Business name" value={detail.company_name || "—"} />
            <InfoRow label="Customer name" value={[detail.first_name, detail.last_name].filter(Boolean).join(" ") || "—"} />
            <InfoRow label="Email" value={detail.email || "—"} />
            <InfoRow label="Phone" value={detail.phone ? formatPhone(detail.phone) : "—"} />
          </div>
          {detail.internal_notes && (
            <div style={{ marginTop: 12, padding: "10px 12px", background: "#FEF9C3", border: "1px solid #FDE68A", borderRadius: 6 }}>
              <div style={{ fontSize: 10, color: "#78350F", textTransform: "uppercase", letterSpacing: 0.4, fontWeight: 600, marginBottom: 4 }}>
                Internal notes · crew only
              </div>
              <div style={{ fontSize: 12, color: "#0B1C24", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                {detail.internal_notes}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 10, color: "#5A7A8A", textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontSize: 13, color: "#0B1C24", marginTop: 2 }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// F-66 — PreferredCrewCard
//
// Lets admin pick a primary worker + ordered backups for this customer.
// Drives the auto_assign_worker 'preferred_worker' strategy: when a job is
// created, the engine tries preferred first, then each backup in order, then
// falls back to whichever strategy is configured (round-robin / skill-match).
//
// Customer-facing equivalent of this lives on the Customer Portal Account
// page (F-54) — but admins can override here.
// ─────────────────────────────────────────────────────────────────────────────
interface WorkerLite {
  id: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  type?: string;
  status?: string;
}

function parseBackupIds(v: ContactDetail["backup_worker_ids"]): string[] {
  if (!v) return [];
  if (Array.isArray(v)) return v.map(String).filter(Boolean);
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return [];
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch { /* fall through */ }
    return s.split(",").map((x) => x.trim()).filter(Boolean);
  }
  return [];
}

function PreferredCrewCard({
  detail,
  api,
  onSaved,
}: {
  detail: ContactDetail;
  api: { get: <T>(p: string) => Promise<T>; patch: <T>(p: string, b: unknown) => Promise<T> };
  onSaved: () => void;
}) {
  const [workers, setWorkers] = useState<WorkerLite[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [preferred, setPreferred] = useState<string | "">(detail.preferred_worker_id || "");
  const [backups, setBackups] = useState<string[]>(parseBackupIds(detail.backup_worker_ids));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await api.get<WorkerLite[]>("/workers");
        if (!cancelled) setWorkers((list || []).filter((w) => !w.status || w.status === "active"));
      } catch (e) {
        if (!cancelled) setErr((e as Error).message || "Failed to load team list");
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [api]);

  // Reset local state if the underlying contact changes (e.g. modal switches
  // customers without unmount). Avoids stale picker state from a prior open.
  useEffect(() => {
    setPreferred(detail.preferred_worker_id || "");
    setBackups(parseBackupIds(detail.backup_worker_ids));
    setEditing(false);
  }, [detail.contact_id, detail.preferred_worker_id, detail.backup_worker_ids]);

  function nameOf(id: string | null | undefined): string {
    if (!id) return "—";
    const w = workers.find((x) => x.id === id);
    if (!w) return "(removed worker)";
    return w.name || `${w.first_name ?? ""} ${w.last_name ?? ""}`.trim() || w.email || "Unnamed";
  }

  function startEdit() {
    setPreferred(detail.preferred_worker_id || "");
    setBackups(parseBackupIds(detail.backup_worker_ids));
    setErr(null);
    setEditing(true);
  }

  function moveBackup(idx: number, dir: -1 | 1) {
    setBackups((cur) => {
      const next = [...cur];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return next;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }
  function removeBackup(idx: number) {
    setBackups((cur) => cur.filter((_, i) => i !== idx));
  }
  function addBackup(id: string) {
    if (!id) return;
    if (id === preferred) return; // can't be both
    if (backups.includes(id)) return; // de-dupe
    setBackups((cur) => [...cur, id]);
  }

  async function save() {
    setSaving(true); setErr(null);
    try {
      const targetId = detail.legacy_oliver_uuid || detail.contact_id;
      // De-dupe: if preferred is in backups, strip it
      const cleanedBackups = backups.filter((id) => id && id !== preferred);
      await api.patch(`/contacts/${targetId}`, {
        preferred_worker_id: preferred || null,
        backup_worker_ids: cleanedBackups,
      });
      setEditing(false);
      onSaved();
    } catch (e) { setErr((e as Error).message || "Save failed"); }
    finally { setSaving(false); }
  }

  const labelS: React.CSSProperties = {
    display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A",
    marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.4,
  };
  const inputS: React.CSSProperties = {
    width: "100%", padding: "7px 10px", fontSize: 12,
    border: "1px solid rgba(45,156,219,0.28)", borderRadius: 6, background: "#fff",
  };

  const availableForBackup = workers.filter(
    (w) => w.id !== preferred && !backups.includes(w.id)
  );
  const currentBackups = parseBackupIds(detail.backup_worker_ids);

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <div className="card-ttl">Preferred crew</div>
          <div className="card-sub">Auto-assign tries the primary first, then each backup in order. Falls back to your business's default strategy if no one is available.</div>
        </div>
        {!editing && loaded && (
          <Button variant="secondary" onClick={startEdit}>Edit</Button>
        )}
      </div>

      {err && (
        <div style={{ background: "#FEE2E2", border: "1px solid #FECACA", color: "#991B1B", borderRadius: 6, padding: "8px 12px", fontSize: 12, marginTop: 10 }}>
          {err}
        </div>
      )}

      {!loaded ? (
        <div style={{ marginTop: 10, fontSize: 12, color: "#5A7A8A" }}>Loading team…</div>
      ) : editing ? (
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={labelS}>Primary worker</label>
            <select value={preferred} onChange={(e) => setPreferred(e.target.value)} style={inputS}>
              <option value="">None (use business default)</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name || `${w.first_name ?? ""} ${w.last_name ?? ""}`.trim() || w.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelS}>Backup workers (in order of preference)</label>
            {backups.length === 0 ? (
              <div style={{ fontSize: 12, color: "#5A7A8A", fontStyle: "italic", padding: "4px 0" }}>No backups yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {backups.map((id, i) => (
                  <div key={`${id}-${i}`} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 6 }}>
                    <span style={{ flex: "0 0 22px", fontSize: 11, color: "#5A7A8A", fontWeight: 600 }}>{i + 1}.</span>
                    <span style={{ flex: 1, fontSize: 12, color: "#0B1C24" }}>{nameOf(id)}</span>
                    <button type="button" disabled={i === 0} onClick={() => moveBackup(i, -1)} style={{ background: "none", border: 0, color: i === 0 ? "#cbd5e1" : "#1A7DB5", cursor: i === 0 ? "not-allowed" : "pointer", fontSize: 12 }}>↑</button>
                    <button type="button" disabled={i === backups.length - 1} onClick={() => moveBackup(i, 1)} style={{ background: "none", border: 0, color: i === backups.length - 1 ? "#cbd5e1" : "#1A7DB5", cursor: i === backups.length - 1 ? "not-allowed" : "pointer", fontSize: 12 }}>↓</button>
                    <button type="button" onClick={() => removeBackup(i)} style={{ background: "none", border: 0, color: "#dc2626", cursor: "pointer", fontSize: 12 }}>Remove</button>
                  </div>
                ))}
              </div>
            )}

            {availableForBackup.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <select
                  value=""
                  onChange={(e) => { addBackup(e.target.value); e.currentTarget.value = ""; }}
                  style={inputS}
                >
                  <option value="">+ Add backup worker…</option>
                  {availableForBackup.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name || `${w.first_name ?? ""} ${w.last_name ?? ""}`.trim() || w.email}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <InfoRow label="Primary" value={detail.preferred_worker_id ? nameOf(detail.preferred_worker_id) : "—"} />
          <InfoRow
            label={currentBackups.length ? `Backups (${currentBackups.length})` : "Backups"}
            value={currentBackups.length ? currentBackups.map((id) => nameOf(id)).join(" → ") : "—"}
          />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// InvoiceRowActions — per-invoice "Charge now" + "Send payment link".
// Founder spec 2026-05-25 — admin charges in-portal (saved card via
// PaymentIntent); payment link is for customer-facing Stripe Checkout.
// ─────────────────────────────────────────────────────────────────────────────
function InvoiceRowActions({
  invoiceId, isPaid, balance, api, onCharged,
}: {
  invoiceId: string;
  isPaid: boolean;
  balance: number;
  api: {
    post: <T>(p: string, b?: unknown) => Promise<T>;
  };
  onCharged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [noStripe, setNoStripe] = useState<StripeNotConnectedError | null>(null);
  const [linkUrl, setLinkUrl] = useState<string | null>(null);

  if (isPaid) {
    return <span style={{ fontSize: 10, color: "#047857", fontWeight: 700 }}>PAID</span>;
  }
  if (balance <= 0) {
    return <span style={{ fontSize: 10, color: "#94A3B8" }}>—</span>;
  }

  async function charge() {
    if (!confirm(`Charge the default card on file for $${balance.toFixed(2)}?`)) return;
    setBusy("charge"); setErr(null); setNoStripe(null);
    try {
      const res = await api.post<{ status?: string; client_secret?: string; data?: any }>(`/payments/invoices/${invoiceId}/charge`, {});
      const status = (res as any)?.data?.status || (res as any)?.status;
      if (status === "paid") {
        onCharged();
      } else if (status === "requires_action") {
        setErr("Card requires 3DS confirmation: switch to 'Send payment link' for this one (full Elements confirm path lands in a follow-up).");
      } else {
        setErr(`Charge result: ${status || "unknown"}`);
      }
    } catch (e) {
      const msg = (e as Error).message || "";
      // Surface human-friendly variants
      if (isStripeNotConnected(e)) {
        setNoStripe(e);
      } else if (msg.includes("No payment method")) {
        setErr("No card on file: add one in Overview, or send a payment link.");
      } else { setErr(msg); }
    } finally { setBusy(null); }
  }

  async function paymentLink() {
    setBusy("link"); setErr(null); setNoStripe(null); setLinkUrl(null);
    try {
      const res = await api.post<{ url?: string; data?: { url?: string } }>(`/payments/invoices/${invoiceId}/payment-link`, {});
      const url = (res as any)?.url || (res as any)?.data?.url;
      if (!url) throw new Error("No URL returned");
      setLinkUrl(url);
      // Auto-copy to clipboard so the admin can paste into an email/text.
      try { await navigator.clipboard.writeText(url); } catch { /* ignore — show link in UI */ }
    } catch (e) {
      if (isStripeNotConnected(e)) setNoStripe(e);
      else setErr((e as Error).message);
    }
    finally { setBusy(null); }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", gap: 4 }}>
        <button
          onClick={charge}
          disabled={busy !== null}
          title="Charge the default card on file"
          style={{
            fontSize: 10, padding: "3px 8px",
            background: brandColor("#0C4A60"), color: "#fff",
            border: "none", borderRadius: 3, cursor: busy ? "wait" : "pointer",
          }}
        >
          {busy === "charge" ? "Charging…" : "Charge now"}
        </button>
        <button
          onClick={paymentLink}
          disabled={busy !== null}
          title="Generate a payment link, copy it to your clipboard, then email or text it to the customer"
          style={{
            fontSize: 10, padding: "3px 8px",
            background: "#fff", color: brandColor("#0C4A60"),
            border: "1px solid rgba(45,156,219,0.3)", borderRadius: 3, cursor: busy ? "wait" : "pointer",
          }}
        >
          {busy === "link" ? "Generating…" : "Copy payment link"}
        </button>
      </div>
      {linkUrl && (
        <div style={{ fontSize: 10, color: "#047857" }} title={linkUrl}>
          ✓ Link copied to clipboard
          <a href={linkUrl} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 4, color: "#1A7DB5" }}>open</a>
        </div>
      )}
      {noStripe && (
        <div style={{ maxWidth: 240 }}><StripeNotConnectedNotice message={noStripe.message} settingsPath={noStripe.settingsPath} compact /></div>
      )}
      {err && (
        <div style={{ fontSize: 10, color: "#991B1B", maxWidth: 200 }}>{err}</div>
      )}
    </div>
  );
}
