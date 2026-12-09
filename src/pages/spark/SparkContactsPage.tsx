import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AddWebsiteFollowupCard } from "../../components/spark/AddWebsiteFollowupCard";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
// Banners everywhere (LOCKED 2026-09-04): the same 60/75/90 component the Lead
// Inbox and the campaign sends use, so "you are running out" always looks and
// reads the same wherever it happens.
import { SparkUsageCapacityBanner } from "../../components/spark/SparkCapacityBanner";
import { SparkStatStrip } from "../../components/spark/SparkStatStrip";
import { SparkDrawer } from "../../components/spark/SparkDrawer";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { SparkContactModal } from "../../components/spark/SparkContactModal";
import { SparkQuickAddGrid } from "../../components/spark/SparkQuickAddGrid";
import { SparkTagsModal } from "../../components/spark/SparkTagsModal";
import { SparkTable, type SparkTableColumn } from "../../components/spark/SparkTable";
import { SparkFilterPills } from "../../components/spark/SparkFilterPills";
import { SparkSearchBox } from "../../components/spark/SparkSearchBox";
import { SparkTooltip } from "../../components/spark/SparkTooltip";
import {
  Users, Plus, Upload, Download, Mail, Phone, Building2, Sparkles, Trash2,
  Rows3, Tag as TagIcon, ListPlus, Send, MoreHorizontal, AlertTriangle, ChevronUp, ChevronDown, Activity,
  UserSearch,
  LayoutList, Columns3,
} from "lucide-react";
// F5 (Brandon 2026-06-25) — Kanban view of lumen.contact rows grouped by
// lifecycle_stage. Columns rendered from the tenant's lifecycle_preset
// (simplified=3, moderate=5, advanced=10) via GET /api/v1/lifecycle/preset.
import { SparkLifecycleKanban } from "../../components/spark/SparkLifecycleKanban";
import { readSpreadsheet, parseDelimited, gridToRows, toContact } from "../../lib/sheetImport";
import { PhoneInput } from "../../components/PhoneInput";
import { ReportBar } from '../../components/insights/ReportBar';
import { useProductInsightsPayload } from '../../hooks/useProductInsightsPayload';
// The MIXED list (customer model spec, section 7 point 1) and the one place
// its two decisions live: which rows are a group, and what "People only" means.
import {
  type MixedCustomerRow, type MixedListMeta, contactsCounts, groupMixedList, peopleOnly, customerKey, hasMoney,
  type CustomerRole, ROLE_LABEL, ROLE_HELP, type PersonRole, personName,
} from "../../lib/customerModel";
import { CompanyTypeahead, NO_COMPANY, resolveCompanyChoice, type CompanyChoice } from "../../components/customers/CompanyTypeahead";
import { CompanyDeleteDialog } from "../../components/customers/CompanyDeleteDialog";
import { marketingAfterRoleChange } from "../../lib/contactCompany";
import { rankContactSearch } from "../../lib/customerModel";
import { planLimitFromError, type PlanLimit } from "../../lib/planLimit";
import { PlanLimitBox } from "../../components/planLimit/PlanLimit";
import { importAnswer, type ImportAnswer } from "../../lib/contactImportAnswer";
import { refreshSparkUsage } from "../../lib/sparkUsageRefresh";
import { AddCustomerDrawer } from "../../components/customers/AddCustomerDrawer";
import { PlaceholderPill } from "../../components/customers/PlaceholderPill";
import { useQuickAddParam } from "../../hooks/useQuickAddParam";

/** Initials for a person row on the mixed list. */
function rowInitials(row: { name: string }): string {
  const parts = String(row.name || "").trim().split(/\s+/);
  const a = (parts[0]?.[0] || "?").toUpperCase();
  const b = (parts[1]?.[0] || "").toUpperCase();
  return a + b;
}

type SortKey = "name" | "email" | "score" | "company" | "created";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 25;

export function SparkContactsPage() {
  // Reports covering THIS function (Brandon 2026-08-14). Above any early
  // return — a hook below one runs on some renders only.
  const insightsPayload = useProductInsightsPayload('spark').payload;

  // put/del are needed by the Tags modal, which manages tags from this page.
  const { get, post, put, del, ready } = useSparkApi();
  const navigate = useNavigate();

  // List state.
  //
  // The rows are the MIXED list now (spec section 7 point 1): company rows
  // first, then the people who are not at a company. It is the same query
  // OLIVER's Customers page reads, which is the point - two lists built from
  // two queries disagree the first time one of them gets a filter fixed.
  const [rows, setRows] = useState<MixedCustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  /** The list's meta: the three counts (D-CONTACTS-ALL-COUNT-OFF). */
  const [listMeta, setListMeta] = useState<MixedListMeta | null>(null);
  const [error, setError] = useState<unknown>(null);
  // A refused "Save contact" is shown inside the New contact window, in the server's own
  // words. It never goes to `error`: that replaces the whole list (16 Nov 2026).
  const [addError, setAddError] = useState<string | null>(null);
  // 3.9 plan limits (MOCKUP_PLAN_LIMITS_2026-11-16 section 5b): a contact past the plan's number shows
  // the sentence and the way up in the drawer (what was typed stays); an import's answer shows in the
  // Import drawer, kept and held, never a browser pop-up.
  const [addLimit, setAddLimit] = useState<PlanLimit | null>(null);
  const [importResult, setImportResult] = useState<ImportAnswer | null>(null);
  const [loading, setLoading] = useState(true);
  // BY NAME, ascending, to start. The server orders the mixed list by name and
  // the artboard reads that way; defaulting to "newest first" re-sorted the
  // page into an order the pagination does not share, so page 2 could repeat a
  // row page 1 had already shown.
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  // F5 — view toggle [List | Kanban]. Default 'list' (Brandon LOCK 2026-06-25).
  // Kanban hits GET /api/v1/lifecycle/kanban; List hits the existing
  // /contacts endpoint.
  //
  // 2026-09-15 (prod defect, Brandon — "I can't get back to the full contacts
  // list"): the pick used to live in localStorage, so clicking Contacts in the
  // left nav re-landed on whatever view you last used — with no way out, since
  // the same route does not remount. The view lives in the URL (?view=kanban,
  // absent = list), which makes the nav link, the browser Back button, a
  // refresh and a deep link all agree.
  //
  // 2026-09-16 (D-128): "companies" left this union. Companies is its own page
  // again, so the Companies button navigates instead of switching a view —
  // and the back button that only existed to climb out of the nested surface
  // went with it, because the page it climbed out of now has its own.
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  /** Codex r12: the Saved line handed over by "Add these details to Drew" (saves and opens the record), shown on the record. */
  const [recordSavedLine, setRecordSavedLine] = useState<string | null>(null);
  const [recordSavedNote, setRecordSavedNote] = useState(false);
  const viewParam = searchParams.get("view");
  const view: "list" | "kanban" = viewParam === "kanban" ? "kanban" : "list";
  const setView = useCallback((next: "list" | "kanban") => {
    const params = new URLSearchParams(searchParams);
    if (next === "list") params.delete("view"); else params.set("view", next);
    params.delete("company");
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  // Selection state (bulk actions)
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<null | "tag" | "untag" | "delete" | "inactive">(null);
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [availableTags, setAvailableTags] = useState<Array<{ id: number; name: string }>>([]);
  const [newTagName, setNewTagName] = useState("");

  // Drawer state
  const [drawer, setDrawer] = useState<"add" | "add-old" | "import" | "detail" | null>(null);
  const [quickAdd, setQuickAdd] = useState(false);
  // The phone's Quick add > "New contact" (?new=contact). The link was in the sheet
  // (components/mobile/quickActions.ts) and nothing here read it until 18 Nov 2026
  // (D-SPARK-QUICK-ADD-CONTACT-LINK-DEAD): it opened Contacts and no form.
  useQuickAddParam("contact", () => setDrawer("add"));
  const [tagsOpen, setTagsOpen] = useState(false);
  // The open contact is an ID, not a row. The list now holds mixed rows, and a
  // stub row built to satisfy the modal's props is a record that looks loaded
  // and is not — the modal fetches by id anyway.
  const [detailId, setDetailId] = useState<number | null>(null);
  // ?contactId=<id>: the New contact form's "Open it" on an "already in your records" match. Nothing read it, so the link
  // landed on the plain list (Codex 7 Dec: "opened a list with 0 results"). It now opens that person's record.
  useEffect(() => {
    const wanted = Number(searchParams.get("contactId"));
    if (!wanted) return;
    setDetailId(wanted); setDrawer("detail");
    const line = (location.state as { savedLine?: string } | null)?.savedLine;
    setRecordSavedLine(line || null);
    setRecordSavedNote(!!(location.state as { savedNote?: boolean } | null)?.savedNote);
    const next = new URLSearchParams(searchParams); next.delete("contactId");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, location.state]);
  // Which row's "..." menu is open (customerKey), if any.
  const [menuKey, setMenuKey] = useState<string | null>(null);
  // The company whose delete dialog is open (Delete company and its people).
  const [deleteCompany, setDeleteCompany] = useState<{ id: string; name: string } | null>(null);
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", title: "" });
  /** The Company field's answer: an existing company, a new one, or none. */
  const [company, setCompany] = useState<CompanyChoice>(NO_COMPANY);
  /** The person's role at that company (spec section 7 point 3). */
  const [role, setRole] = useState<CustomerRole | "">("");
  /** "Marketing emails" (lumen.contact.marketing_optin). Billing turns it off. */
  const [marketing, setMarketing] = useState(true);
  const [saving, setSaving] = useState(false);
  /**
   * Id of the contact created in this session — marks its row for the
   * walkthrough's "open it back up" step.
   *
   * Replaces matching on email "test@email.com", which only worked if the user
   * typed exactly that. Keying on the returned id works whatever they type and
   * still can't point at a record they didn't just create.
   */
  const [justCreatedId, setJustCreatedId] = useState<number | null>(null);
  // After a save the window closes; this line on the page still says who was saved (8 Dec 2026).
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [importText, setImportText] = useState("");
  /** Rows parsed from an uploaded .csv/.xlsx, ready to send. */
  const [importFileRows, setImportFileRows] = useState<ReturnType<typeof toContact>[] | null>(null);
  const [importFileName, setImportFileName] = useState("");
  const [importFileError, setImportFileError] = useState<string | null>(null);

  // ─ Load ─────────────────────────────────────────────────────────────────
  // quiet: refresh the rows without the page's loading state, which swaps the page (and the
  // open Add drawer with its "Saved." box) for a spinner (D-OLIVER-RECORD-CLOSES-ON-ADD, SPARK half).
  const load = useCallback(async (opts?: { quiet?: boolean }) => {
    if (!ready) return;
    if (!opts?.quiet) setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ view: "mixed", page: String(page), limit: String(PAGE_SIZE) });
      // A full name ("Jordan Price") is not one string in the records (first and last name are apart), so the
      // server is asked with its first word and every word is checked here (Codex 8 Dec: search found nobody
      // while New contact found the same person).
      const words = search.trim().split(/\s+/).filter(Boolean);
      if (search) params.set("search", words.length > 1 ? words[0] : search);
      // The server's search matches a LOCATION's name, street, city and
      // postcode as well as the person's own fields, so typing a street finds
      // the customer it belongs to.
      const raw = await get<{ data: MixedCustomerRow[]; meta: MixedListMeta }>(`/api/v1/customers?${params}`);
      const every = (raw.data || []).filter((r) => words.length < 2 || words.every((w) => JSON.stringify(r).toLowerCase().includes(w.toLowerCase())));
      setRows(every);
      setTotal(words.length > 1 ? every.length : (raw.meta?.total || 0));
      setListMeta(raw.meta || null);
    } catch (err) { setError(err); }
    finally { setLoading(false); }
  }, [get, ready, page, search]);
  useEffect(() => { load(); }, [load]);
  // After a save, an import, a bulk add or a delete: the list, and the usage strip and the contacts
  // banner at the top (D-USAGE-STRIP-STALE-AFTER-SAVE, 17 Nov 2026: "CONTACTS n / 500" kept the old
  // number until a reload).
  const reload = useCallback(async (opts?: { quiet?: boolean }) => {
    await load(opts);
    refreshSparkUsage();
  }, [load]);

  // ─ Filter + sort ────────────────────────────────────────────────────────
  //
  // "People only" is a FILTER of the rows already fetched, not a second
  // request: the chip exists so bulk actions have checkboxes, and a chip that
  // re-queried would hand you a different page of people from the one you were
  // looking at. Every other pill is a person-only property, so each of them
  // implies the flatten - a "Tier X" list with company rows in it would be
  // claiming those companies are Tier X.
  const peopleOnlyView = filter !== "all";

  const filtered = useMemo(() => {
    let out = peopleOnlyView ? peopleOnly(rows) : rows;
    if (filter === "subscribed") out = out.filter(c => !c.email_unsubscribed && !c.email_invalid);
    else if (filter === "unsubscribed") out = out.filter(c => c.email_unsubscribed);
    // Bounced is its own filter, not a shade of unsubscribed: unsubscribed is
    // a choice the person made and must be respected, bounced is a broken
    // address you should go and replace.
    else if (filter === "bounced") out = out.filter(c => c.email_invalid);
    else if (filter === "tier_x") out = out.filter(c => c.contact_intelligence_tier === "X");
    else if (filter === "tier_y") out = out.filter(c => c.contact_intelligence_tier === "Y");
    else if (filter === "tier_z") out = out.filter(c => c.contact_intelligence_tier === "Z");
    else if (filter === "unscored") out = out.filter(c => !c.contact_intelligence_tier);
    else if (filter === "no_email") out = out.filter(c => !c.email);

    const sorted = [...out].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortKey) {
        case "email": return dir * (a.email || "").localeCompare(b.email || "");
        case "score": return dir * ((a.contact_intelligence_score || 0) - (b.contact_intelligence_score || 0));
        case "company": return dir * ((a.domain || "").localeCompare(b.domain || ""));
        case "created": return dir * (new Date(a.updated_at || 0).getTime() - new Date(b.updated_at || 0).getTime());
        case "name":
        default: return dir * a.name.localeCompare(b.name);
      }
    });
    // Companies first, then the labelled group - the order IS the decision, so
    // it is applied after the sort rather than smuggled into the comparator.
    if (peopleOnlyView) return sorted;
    // Searching (Codex r6): a person whose name matches comes above a business that only matched by its contact; the
    // companies-first split is for the plain list, not for a search.
    if (search.trim()) return rankContactSearch(sorted, search);
    const g = groupMixedList(sorted);
    return [...g.companies, ...g.peopleWithoutCompany];
  }, [rows, filter, peopleOnlyView, sortKey, sortDir, search]);

  /** The first person row, so the table knows where to draw the divider. */
  const firstPersonKey = useMemo(() => {
    if (peopleOnlyView || search.trim()) return null;
    const first = filtered.find(r => r.customer_kind === "person");
    return first ? customerKey(first) : null;
  }, [filtered, peopleOnlyView, search]);

  // ─ Stats ────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const counts = contactsCounts(listMeta, rows);
    const people = rows.filter(r => r.customer_kind === "person");
    const tierX = people.filter(c => c.contact_intelligence_tier === "X").length;
    const unsubscribed = people.filter(c => c.email_unsubscribed).length;
    const invalid = people.filter(c => c.email_invalid).length;
    return { total, all: counts.all, companies: counts.companies, notAtACompany: counts.notAtACompany, tierX, unsubscribed, invalid };
  }, [rows, total, listMeta]);

  // ─ Actions ──────────────────────────────────────────────────────────────
  /**
   * A row opens the thing it IS. A company row opens the Companies page at
   * that company — a destination with its own back button, its billing, its
   * people and its locations; a person row opens the contact modal it always
   * did. The list said which kind it was, so the click must not ask again.
   */
  function openRow(row: MixedCustomerRow) {
    if (row.customer_kind === "company") {
      navigate(`/app/services/spark_accounts?company=${row.customer_id}`);
      return;
    }
    setDetailId(Number(row.customer_id));
    setDrawer("detail");
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir(key === "score" ? "desc" : "asc"); }
  }

  function toggleSelected(id: number) {
    setSelected(s => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  /** Select-all reaches PEOPLE only. A company row carries no checkbox, so
   *  including it would put a bulk delete on rows the user cannot see ticked. */
  const selectablePeople = useMemo(
    () => filtered.filter(r => r.customer_kind === "person").map(r => Number(r.customer_id)),
    [filtered],
  );
  function toggleSelectAll() {
    if (selected.size === selectablePeople.length) setSelected(new Set());
    else setSelected(new Set(selectablePeople));
  }
  function clearSelection() { setSelected(new Set()); }

  // ── Bulk-action wiring (lumen-api endpoints exist; this just hooks them up).
  // Backend contracts (lumen-api routes/contactBulk.js):
  //   POST /contacts/bulk/tag      { contact_ids, tag_id }
  //   POST /contacts/bulk/untag    { contact_ids, tag_id }
  //   POST /contacts/bulk/delete   { contact_ids }  (soft-delete: is_deleted=1)
  //   GET  /tags                                  (list)
  //   POST /tags                   { name }       (create)
  const loadTags = useCallback(async () => {
    try {
      const r = await get<{ data: Array<{ id: number; name: string }> }>("/api/v1/tags");
      setAvailableTags((r as { data?: Array<{ id: number; name: string }> })?.data || []);
    } catch { /* empty list is fine */ }
  }, [get]);

  const applyBulkTag = useCallback(async (tagId: number, tagName: string) => {
    if (selected.size === 0) return;
    setBulkBusy("tag");
    try {
      await post("/api/v1/contacts/bulk/tag", { contact_ids: Array.from(selected), tag_id: tagId });
      clearSelection();
      await reload();
      // eslint-disable-next-line no-console
      console.log(`[bulk] tagged ${selected.size} contacts with "${tagName}"`);
    } catch (e) {
      alert(`Tagging failed: ${(e as Error)?.message || "unknown"}`);
    } finally { setBulkBusy(null); }
    // intentionally not adding `load` to deps — outer load pattern handles it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, post]);

  const createAndApplyTag = useCallback(async () => {
    const name = newTagName.trim();
    if (!name || selected.size === 0) return;
    setBulkBusy("tag");
    try {
      const created = await post<{ data: { id: number; name: string } }>("/api/v1/tags", { name });
      const tagId = (created as { data?: { id: number } })?.data?.id;
      if (!tagId) throw new Error("Tag create returned no id");
      await post("/api/v1/contacts/bulk/tag", { contact_ids: Array.from(selected), tag_id: tagId });
      setNewTagName("");
      setTagMenuOpen(false);
      setAvailableTags((tags) => [...tags, { id: tagId, name }]);
      clearSelection();
      await reload();
    } catch (e) {
      alert(`Tag create failed: ${(e as Error)?.message || "unknown"}`);
    } finally { setBulkBusy(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newTagName, selected, post]);

  const markInactive = useCallback(async () => {
    if (selected.size === 0) return;
    setBulkBusy("inactive");
    try {
      // Ensure the "inactive" tag exists; create if not.
      if (!availableTags.length) await loadTags();
      let inactiveTag = availableTags.find((t) => t.name.toLowerCase() === "inactive");
      if (!inactiveTag) {
        const created = await post<{ data: { id: number; name: string } }>("/api/v1/tags", { name: "inactive" });
        const id = (created as { data?: { id: number } })?.data?.id;
        if (!id) throw new Error("Could not create 'inactive' tag");
        inactiveTag = { id, name: "inactive" };
        setAvailableTags((tags) => [...tags, inactiveTag!]);
      }
      await post("/api/v1/contacts/bulk/tag", { contact_ids: Array.from(selected), tag_id: inactiveTag.id });
      clearSelection();
      await reload();
    } catch (e) {
      alert(`Mark inactive failed: ${(e as Error)?.message || "unknown"}`);
    } finally { setBulkBusy(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, availableTags, post, loadTags]);

  // #355 — Bulk cascade preview. Loops the single-contact preview endpoint for
  // each selected id and sums the counts client-side. P0 slice; server-side
  // batch aggregation can come later.
  interface CascadePreview {
    invoices?: number;
    subs?: number;
    proposals?: number;
    docs?: number;
    stripe_subs_to_cancel?: number;
  }
  const [bulkCascadeOpen, setBulkCascadeOpen] = useState(false);
  const [bulkCascadeLoading, setBulkCascadeLoading] = useState(false);
  const [bulkCascadeTotals, setBulkCascadeTotals] = useState<CascadePreview | null>(null);
  // The contacts the confirmation is about: the checked rows (bulk bar) or the
  // one person a row's "..." menu named (Brandon 28 Oct: "..." loads options
  // like delete).
  const [deleteIds, setDeleteIds] = useState<number[]>([]);

  const confirmAndBulkDelete = useCallback(async (only?: number[]) => {
    const ids = only && only.length ? only : Array.from(selected);
    if (ids.length === 0) return;
    setDeleteIds(ids);
    setBulkCascadeLoading(true);
    setBulkCascadeTotals(null);
    setBulkCascadeOpen(true);
    try {
      const results = await Promise.all(ids.map(async (id) => {
        try { return await get<CascadePreview>(`/api/v1/contacts/${id}/archive-cascade/preview`); }
        catch { return {} as CascadePreview; }
      }));
      const totals: CascadePreview = { invoices: 0, subs: 0, proposals: 0, docs: 0, stripe_subs_to_cancel: 0 };
      for (const r of results) {
        totals.invoices! += r.invoices || 0;
        totals.subs! += r.subs || 0;
        totals.proposals! += r.proposals || 0;
        totals.docs! += r.docs || 0;
        totals.stripe_subs_to_cancel! += r.stripe_subs_to_cancel || 0;
      }
      setBulkCascadeTotals(totals);
    } finally {
      setBulkCascadeLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, get]);

  const performBulkDelete = useCallback(async () => {
    if (deleteIds.length === 0) return;
    setBulkBusy("delete");
    try {
      await post("/api/v1/contacts/bulk/delete", { contact_ids: deleteIds });
      setBulkCascadeOpen(false);
      setSelected(prev => { const next = new Set(prev); deleteIds.forEach(id => next.delete(id)); return next; });
      setDeleteIds([]);
      await reload();
    } catch (e) {
      alert(`Delete failed: ${(e as Error)?.message || "unknown"}`);
    } finally { setBulkBusy(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleteIds, post]);

  async function handleAdd() {
    if (!form.first_name && !form.email) return;
    setSaving(true);
    setAddError(null);
    setAddLimit(null);
    try {
      // The company FIRST, because the contact carries its id. "Add as a new
      // company" creates it here; picking an existing one just hands over the
      // id it already has. Either way an explicit id beats the server's
      // email-domain guess, which is the whole reason the field stopped being
      // free text.
      const accountId = await resolveCompanyChoice(company, post);
      // D-CRM-TWO-COMPANY-LINKS (27 Oct 2026): the role goes WITH the contact.
      // LUMEN files the person at the company through its one link writer
      // (the role row and the account_id copy together), so there is no second
      // call that can fail and leave a contact "at" a company with no role.
      // No role picked = Primary if the company has none yet, else Working.
      const created = await post<{ data?: { id?: number } }>("/api/v1/contacts", {
        ...form,
        company: company.name.trim() || null,
        account_id: accountId,
        company_role: role || undefined,
        marketing_optin: marketing,
      });
      const newId = created?.data?.id;
      // Keep the new id so its row can carry the walkthrough hook — see
      // justCreatedId. If the response has no id we simply mark nothing,
      // which is the safe direction: no hook beats the wrong hook.
      if (newId) setJustCreatedId(newId);
      setAddedNotice(`Saved ${[form.first_name, form.last_name].filter(Boolean).join(" ").trim() || form.email}.`);
      setDrawer(null);
      setForm({ first_name: "", last_name: "", email: "", phone: "", title: "" });
      setCompany(NO_COMPANY);
      setRole("");
      setMarketing(true);
      await reload();
    } catch (err) {
      const lim = planLimitFromError(err);
      if (lim) setAddLimit(lim); else setAddError(apiErrorMessage(err));
    }
    finally { setSaving(false); }
  }

  /** Read the chosen file and show what we found BEFORE anything is sent. */
  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setImportFileError(null);
    setImportFileRows(null);
    setImportFileName("");
    if (!file) return;
    try {
      const grid = await readSpreadsheet(file);
      const rows = gridToRows(grid)
        .map(toContact)
        .filter((c) => c.email || c.first_name);   // skip blank/filler rows
      if (!rows.length) {
        setImportFileError(
          "No contacts found. Check the first row holds column names like First Name and Email.",
        );
        return;
      }
      setImportFileRows(rows);
      setImportFileName(file.name);
    } catch (err) {
      // SheetImportError messages are written for the user; anything else is
      // surfaced verbatim rather than swallowed into a generic failure.
      setImportFileError(String((err as Error)?.message || err));
    }
  }

  async function handleImport() {
    // File wins when one is loaded; otherwise parse the pasted text.
    //
    // The paste path used to be `line.split(",")`, which corrupted any row
    // containing a quoted comma — "Smith, Jane" became two columns and shifted
    // every field after it. Both paths now share the RFC4180 parser in
    // lib/sheetImport.ts.
    const rows = importFileRows
      ?? gridToRows(parseDelimited(importText)).map(toContact).filter((c) => c.email || c.first_name);
    if (!rows.length) return;

    setSaving(true);
    setImportResult(null);
    try {
      // One row at a time through POST /contacts, as before (Gate D: each new contact still gets its
      // own timeline entry, contact.created webhook and audit line). A row past the plan's contacts
      // (3.9) is HELD: counted apart from the failures, with the server's sentence and the way up.
      let count = 0;
      let held = 0;
      let limit: PlanLimit | null = null;
      const failures: string[] = [];
      for (const r of rows) {
        try {
          await post("/api/v1/contacts", r);
          count++;
        } catch (err) {
          const lim = planLimitFromError(err);
          if (lim && lim.code === "contact_limit_reached") { held++; limit = lim; continue; }
          // Don't let one bad row abort the whole import — collect and report, in words.
          failures.push(`${r.email || r.first_name}: ${apiErrorMessage(err)}`);
        }
      }
      setImportText("");
      setImportFileRows(null);
      setImportFileName("");
      await reload();
      // The answer stays in the Import drawer (no browser pop-up); Done closes it.
      setImportResult(importAnswer({ count, total: rows.length, held, failures, limit }));
    } catch (err) { setError(err); }
    finally { setSaving(false); }
  }

  function handleExport() {
    // The list on screen, exported as it reads: a company row is a company row.
    const csv = ["kind,name,email,phone,domain,people,locations,tier,score"]
      .concat(filtered.map(c => [
        c.customer_kind, c.name, c.email || "", c.phone || "", c.domain || "",
        c.customer_kind === "company" ? c.contact_count : "",
        c.location_count,
        c.contact_intelligence_tier || "", c.contact_intelligence_score ?? "",
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `contacts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  }

  // ─ Column defs ──────────────────────────────────────────────────────────
  //
  // ONE column set for both kinds of row. A company row differs by what each
  // cell renders — no checkbox, a building mark, its people and location
  // counts — not by being a different table, because the divider between the
  // two groups is the only boundary the user should see.
  const columns: SparkTableColumn<MixedCustomerRow>[] = [
    {
      key: "select", header: "", width: "narrow",
      cell: c => c.customer_kind === "company" ? null : (
        <input
          type="checkbox"
          aria-label={`Select ${c.name}`}
          checked={selected.has(Number(c.customer_id))}
          onChange={() => toggleSelected(Number(c.customer_id))}
          onClick={e => e.stopPropagation()}
          className="cursor-pointer"
        />
      ),
    },
    {
      key: "name", header: <SortHeader label="Name" col="name" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />,
      cell: c => (
        // data-contact-name: the Tour's "A person's window" stop lights a PERSON's name (the list shows companies first).
        <div className="flex items-center gap-2 min-w-0" data-contact-name={c.customer_kind === "company" ? "company" : "person"}>
          {c.customer_kind === "company" ? (
            <div className="h-7 w-7 rounded-md bg-[#E8F4FB] flex items-center justify-center flex-shrink-0">
              <Building2 className="h-3.5 w-3.5 text-[#0C4A60]" />
            </div>
          ) : (
            <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
              <span className="text-[11px] font-semibold text-slate-700">{rowInitials(c)}</span>
            </div>
          )}
          <div className="min-w-0">
            <div className="font-medium truncate text-slate-900 flex items-center gap-1.5">
              <span className="truncate">{c.name || "—"}</span>
              <PlaceholderPill on={c.is_placeholder} />
              <SubscriptionPill status={c.subscription_status} />
            </div>
            {c.email_unsubscribed && <div className="text-[10px] text-rose-600">Unsubscribed</div>}
            {/* Amber, deliberately not rose: rose means unsubscribed — a choice
                to respect — while amber means the address is broken and wants
                a better one. "Bounced" says what happened; "Invalid email"
                read like a validation complaint about something you typed. */}
            {c.email_invalid && (
              <div className="text-[10px] font-medium text-amber-600" title="Mail to this address hard-bounced. Get a current address for this contact.">
                Bounced: needs a new address
              </div>
            )}
          </div>
        </div>
      ),
      width: "wide",
    },
    {
      key: "email", header: <SortHeader label="Email / domain" col="email" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />,
      cell: c => c.customer_kind === "company"
        ? (c.domain ? <span className="font-mono text-xs text-slate-600">{c.domain}</span> : <span className="text-xs text-slate-400">—</span>)
        : (c.email ? <span className="text-sm text-slate-700">{c.email}</span> : <span className="text-xs text-slate-400">—</span>),
      hideOnMobile: true,
    },
    {
      key: "company", header: <SortHeader label="People · locations" col="company" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />,
      cell: c => c.customer_kind === "company"
        ? (
          <span className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
            {c.contact_count > 0
              ? <span className="rounded-full border border-slate-200 px-2 py-px">{c.contact_count === 1 ? "1 person" : `${c.contact_count} people`}</span>
              : <span className="text-slate-400">no people yet</span>}
            {c.location_count > 0
              ? <span className="rounded-full border border-slate-200 px-2 py-px">{c.location_count === 1 ? "1 location" : `${c.location_count} locations`}</span>
              : <span className="text-slate-400">no locations yet</span>}
          </span>
        )
        : c.location_count > 0
          ? <span className="rounded-full border border-slate-200 px-2 py-px text-xs text-slate-600">{c.location_count === 1 ? "1 location" : `${c.location_count} locations`}</span>
          : <span className="text-xs text-slate-400">—</span>,
      hideOnMobile: true,
    },
    {
      key: "score", header: <SortHeader label="Score" col="score" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />,
      width: "compact",
      cell: c => c.customer_kind === "company"
        ? <span className="text-xs text-slate-400">—</span>
        : <ScoreBadge tier={c.contact_intelligence_tier} score={c.contact_intelligence_score} />,
    },
    {
      key: "source", header: "Source", width: "compact",
      cell: c => c.source ? <span className="text-xs text-slate-500 capitalize">{c.source.replace(/_/g, " ")}</span> : <span className="text-xs text-slate-400">—</span>,
      hideOnMobile: true,
    },
  ];

  // ─ Render ───────────────────────────────────────────────────────────────
  return (
    <SparkPageShell
      title="Contacts"
      subtitle={peopleOnlyView
        ? "Everyone in your CRM: people only, ready for bulk actions"
        : "Everyone in your CRM: companies first, then people who are not at a company"}
      help={
        <>
          <strong className="block mb-1">What you can do here:</strong>
          Manage every person in your CRM. Import from a CSV, add manually, or let SPARK forms capture them automatically.
          <br /><br />
          <strong>Tier X / Y / Z:</strong> Contact Intelligence auto-scores each person based on engagement, behavior, and (when OLIVER is connected) job history. <strong>X</strong> = highest value, most engaged. <strong>Y</strong> = warm but not your best. <strong>Z</strong> = stale or cold.
          <br /><br />
          Companies auto-link via email domain. Bulk-select rows to tag, add to a list, or send a campaign.
        </>
      }
      actions={
        <>
          {/* F5 — view toggle [List | Kanban] (Brandon LOCK 2026-06-25). */}
          <div className="inline-flex rounded-md ring-1 ring-slate-200 bg-white p-0.5" role="group" aria-label="View toggle">
            <button
              type="button"
              onClick={() => setView("list")}
              className={`px-2 py-1 text-xs flex items-center gap-1 rounded ${
                view === "list" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
              title="List view"
            >
              <LayoutList className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`px-2 py-1 text-xs flex items-center gap-1 rounded ${
                view === "kanban" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
              title="Lifecycle kanban: drag cards between lifecycle statuses"
            >
              <Columns3 className="h-3.5 w-3.5" /> Kanban
            </button>
            {/* D-128 (2026-09-15): Companies is its OWN page again, not a view
                rendered inside this one. It grew a billing card, roles,
                locations, notes and activity — a destination, with its own
                back button — and nesting that inside Contacts is what left
                Brandon "stuck on the Midwest Ag page". The button stays where
                it is, because this is where people look for it; it navigates. */}
            <button
              type="button"
              data-tour="contacts-companies-tab"
              onClick={() => navigate("/app/services/spark_accounts")}
              className="px-2 py-1 text-xs flex items-center gap-1 rounded text-slate-600 hover:bg-slate-100"
              title="Companies: the businesses your contacts belong to"
            >
              <Building2 className="h-3.5 w-3.5" /> Companies
            </button>
          </div>
          <button data-tour="contact-export" onClick={handleExport} className="spark-btn spark-btn-secondary" disabled={!rows.length}>
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button data-tour="contact-import" onClick={() => setDrawer("import")} className="spark-btn spark-btn-secondary">
            <Upload className="h-3.5 w-3.5" /> Import
          </button>
          <button data-tour="contact-tags" onClick={() => setTagsOpen(true)} className="spark-btn spark-btn-secondary">
            <TagIcon className="h-3.5 w-3.5" /> Tags
          </button>
          <button data-tour="contact-bulk-add" onClick={() => setQuickAdd(true)} className="spark-btn spark-btn-secondary">
            <Rows3 className="h-3.5 w-3.5" /> Bulk add
          </button>
          <button data-tour="new-contact" onClick={() => setDrawer("add")} className="spark-btn spark-btn-accent">
            <Plus className="h-3.5 w-3.5" /> New contact
          </button>
        </>
      }
      stats={
        <SparkStatStrip stats={[
          { label: "Companies", value: stats.companies, icon: Building2 },
          { label: "Not at a company", value: stats.notAtACompany, icon: Users },
          { label: "Tier X (top)", value: stats.tierX, accent: "emerald", icon: Sparkles },
          { label: "Bounced", value: stats.invalid, accent: stats.invalid > 0 ? "amber" : "default", icon: AlertTriangle },
        ]} />
      }
      filters={
        <SparkFilterPills
          active={filter}
          onChange={f => { setFilter(f); setPage(1); clearSelection(); }}
          pills={[
            { key: "all", label: "All", count: stats.all },
            // The flatten (spec section 7 point 1). Its own pill, carrying no
            // other predicate: folding it into "Active" would have made "show
            // me the people" quietly also mean "and hide the unsubscribed
            // ones", which is a different list from the one the chip promises.
            { key: "people", label: "People only", count: stats.notAtACompany },
            { key: "subscribed", label: "Active" },
            { key: "tier_x", label: "Tier X", count: stats.tierX },
            { key: "tier_y", label: "Tier Y" },
            { key: "tier_z", label: "Tier Z" },
            { key: "unscored", label: "Unscored" },
            { key: "unsubscribed", label: "Unsubscribed", count: stats.unsubscribed },
            { key: "bounced", label: "Bounced", count: stats.invalid },
            { key: "no_email", label: "No email" },
          ]}
          right={
            <SparkSearchBox
              value={search}
              onChange={v => { setSearch(v); setPage(1); }}
              placeholder="Search name, email, phone, company, location…"
              width="wide"
            />
          }
        />
      }
      loading={loading}
      error={error}
    >
      <SparkUsageCapacityBanner metric="contacts" className="mb-3" />
      {addedNotice && (
        <div role="status" data-testid="customer-saved-notice" style={{ padding: 12, margin: "8px 0", background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, color: "#15803D", fontSize: 13 }}>
          <strong>{addedNotice}</strong>
        </div>
      )}
      {/* IDA Basic after Add a website (MOCKUP_ADD_A_WEBSITE_2026-11-11): keep the new website's contacts apart. */}
      <AddWebsiteFollowupCard />
      <ReportBar product="spark" detail={insightsPayload?.detail} reports={[
        { id: 'spark_list_health', label: 'List health' },
        { id: 'spark_contact_sources', label: 'By source' },
        { id: 'spark_lifecycle_stages', label: 'By lifecycle status' },
        { id: 'spark_segments', label: 'Segments' },
        { id: 'spark_tag_usage', label: 'Tag usage' },
        { id: 'spark_contact_scoring', label: 'Engagement scores' },
      ]} />
      {/* Bulk action toolbar */}
      {selected.size > 0 && (
        <div className="mb-3 flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-slate-900 text-white text-sm">
          <div className="flex items-center gap-3">
            <span><strong>{selected.size}</strong> selected</span>
            <button onClick={clearSelection} className="text-xs text-slate-400 hover:text-white underline">Clear</button>
          </div>
          <div className="flex items-center gap-1 relative">
            {/* Tag dropdown — applies existing or new tag to selection */}
            <button
              onClick={() => { setTagMenuOpen((v) => !v); if (!availableTags.length) loadTags(); }}
              disabled={bulkBusy !== null}
              className="px-2 py-1 rounded hover:bg-white/10 text-xs flex items-center gap-1 disabled:opacity-40"
              title="Apply a tag to all selected contacts"
            >
              <TagIcon className="h-3 w-3" /> Tag
            </button>
            {tagMenuOpen && (
              <div className="absolute right-32 top-full mt-1 z-50 w-64 max-h-72 overflow-auto rounded-lg border border-slate-200 bg-white text-slate-800 shadow-lg p-2">
                <div className="text-[10px] uppercase font-bold text-slate-500 px-2 pb-1">Apply tag</div>
                {availableTags.length === 0 && <div className="text-xs text-slate-400 px-2 py-1">No tags yet. Create one below.</div>}
                {availableTags.map((t) => (
                  <button key={t.id} type="button"
                    onClick={() => { setTagMenuOpen(false); applyBulkTag(t.id, t.name); }}
                    className="w-full text-left px-2 py-1 rounded hover:bg-orange-50 text-xs">
                    {t.name}
                  </button>
                ))}
                <div className="border-t border-slate-100 mt-1 pt-1.5 px-2">
                  <div className="text-[10px] uppercase font-semibold text-slate-500 mb-1">Create new tag</div>
                  <div className="flex gap-1">
                    <input
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="Tag name"
                      className="flex-1 rounded border border-slate-300 px-1.5 py-0.5 text-xs text-slate-800"
                    />
                    <button type="button"
                      onClick={createAndApplyTag}
                      disabled={!newTagName.trim()}
                      className="px-2 py-0.5 rounded text-[10px] font-semibold bg-orange-500 text-white disabled:opacity-40">
                      Create
                    </button>
                  </div>
                  {/* Renaming/removing tags is rare enough to live one click
                      away rather than in the nav — but it has to be reachable
                      from here, or hiding the Tags page would strand the
                      taxonomy. */}
                  <button
                    type="button"
                    data-tour="manage-tags"
                    onClick={() => { setTagMenuOpen(false); setTagsOpen(true); }}
                    className="mt-2 w-full rounded px-2 py-1 text-left text-[11px] text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                  >
                    Manage all tags →
                  </button>
                </div>
              </div>
            )}
            <button onClick={markInactive} disabled={bulkBusy !== null}
              className="px-2 py-1 rounded hover:bg-white/10 text-xs flex items-center gap-1 disabled:opacity-40"
              title="Apply the 'inactive' tag to all selected contacts">
              <Activity className="h-3 w-3" /> Mark inactive
            </button>
            <button onClick={() => navigate("/app/services/spark_campaigns")} className="px-2 py-1 rounded hover:bg-white/10 text-xs flex items-center gap-1">
              <Send className="h-3 w-3" /> Send campaign
            </button>
            <button onClick={() => confirmAndBulkDelete()} disabled={bulkBusy !== null}
              className="px-2 py-1 rounded text-xs flex items-center gap-1 text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
              title="Soft-delete all selected contacts">
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          </div>
        </div>
      )}

      {/* F5 — Kanban view (Brandon LOCK 2026-06-25). The kanban surface
          ignores the list filter pills + search box (its own preset-driven
          server query handles grouping) and clicking a card opens the same
          SparkContactModal the list view uses. */}
      {view === "kanban" ? (
        <SparkLifecycleKanban
          onOpenContact={(id) => { setDetailId(id); setDrawer("detail"); }}
        />
      ) : rows.length === 0 && !loading && !search ? (
        <EmptyContactsState onAdd={() => setDrawer("add")} onImport={() => setDrawer("import")} />
      ) : (
        <SparkTable<MixedCustomerRow>
          rows={filtered}
          getRowKey={c => customerKey(c)}
          onRowClick={c => openRow(c)}
          columns={columns}
          totalCount={filtered.length}
          /* The one boundary in the list, said out loud. Drawn before the
             first person row, and only when the list is actually mixed — the
             "People only" chip has no companies above it to separate from. */
          groupHeader={(row) => (!peopleOnlyView && customerKey(row) === firstPersonKey) ? (
            <>
              People not at a company
              <span className="spark-table-group-note">
                : form intakes, bookings, personal addresses. Set a company from their record when you know it.
              </span>
            </>
          ) : null}
          rowActions={c => (
            <RowMenu
              row={c}
              open={menuKey === customerKey(c)}
              onToggle={() => setMenuKey(k => k === customerKey(c) ? null : customerKey(c))}
              onClose={() => setMenuKey(null)}
              tourHook={c.customer_kind !== "company" && Number(c.customer_id) === justCreatedId}
              onOpen={() => { setMenuKey(null); openRow(c); }}
              onOpenPerson={(id) => { setMenuKey(null); setDetailId(id); setDrawer("detail"); }}
              onDelete={() => {
                setMenuKey(null);
                if (c.customer_kind === "company") setDeleteCompany({ id: c.customer_id, name: c.name });
                else confirmAndBulkDelete([Number(c.customer_id)]);
              }}
              loadPeople={() => get<{ data: PersonRole[] }>(`/api/v1/customers/company/${c.customer_id}/people`).then(r => r?.data || [])}
            />
          )}
          emptyState={search ? <span>No customers match "{search}".</span> : "Nothing in this filter."}
        />
      )}

      {/* THE shared add drawer (17 Nov 2026): Individual | Business, the same form OLIVER opens.
          It replaces the person-only form below, which is kept (Gate D) behind the drawer's
          "Compare with the old form" link until Brandon has walked both and passed the retire. */}
      <AddCustomerDrawer
        open={drawer === "add"}
        door="spark-contacts"
        onClose={() => setDrawer(null)}
        onOpenOld={() => setDrawer("add-old")}
        onCreated={(added) => {
          // Keep the new person's id so its row carries the walkthrough hook (justCreatedId),
          // and refresh the list and the usage strip, as the old form did.
          if (added.contact_id) setJustCreatedId(added.contact_id);
          setAddedNotice(`Saved ${added.name}.`);
          void reload({ quiet: true });
        }}
      />

      {/* The OLD add contact form (kept for the Gate D side-by-side walk) */}
      <SparkDrawer
        open={drawer === "add-old"}
        onClose={() => { setDrawer(null); setAddError(null); }}
        title="New contact"
        subtitle="A person. Pick their company below, or add a new one."
        footer={
          <>
            <button onClick={() => { setDrawer(null); setAddError(null); }} className="spark-btn spark-btn-secondary">Cancel</button>
            <button data-tour="save-contact" onClick={handleAdd} disabled={saving || (!form.first_name && !form.email)} className="spark-btn spark-btn-primary">
              {saving ? "Saving…" : "Save contact"}
            </button>
          </>
        }
      >
        {addError && (
          <div role="alert" data-testid="new-contact-error" className="mb-3 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {addError}
          </div>
        )}
        {addLimit && <PlanLimitBox limit={addLimit} className="mb-3" testid="new-contact-limit" />}
        <div className="grid grid-cols-2 gap-3">
          <div className="spark-field">
            <label className="spark-field-label">First name</label>
            <input data-tour="contact-first-name" name="first_name" className="spark-field-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} autoFocus />
          </div>
          <div className="spark-field">
            <label className="spark-field-label">Last name</label>
            <input data-tour="contact-last-name" name="last_name" className="spark-field-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
          </div>
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Email</label>
          <input data-tour="contact-email" name="email" type="email" className="spark-field-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" />
        </div>
        <div className="spark-field">
          <label className="spark-field-label">Phone</label>
          {/* 2026-06-28 (#245) drop bare input for shared PhoneInput so
              "6414304320" formats to "(641) 430-4320" as the user types. */}
          <PhoneInput className="spark-field-input" value={form.phone}
            onChange={v => setForm({ ...form, phone: v })} />
        </div>
        <CompanyTypeahead value={company} onChange={setCompany} inputTestId="contact-company" />
        <div className="grid grid-cols-2 gap-3">
          <div className="spark-field">
            <label className="spark-field-label">Role at this company</label>
            <select
              className="spark-field-input"
              value={role}
              disabled={!company.name.trim()}
              onChange={e => {
                const next = e.target.value as CustomerRole | "";
                setRole(next);
                setMarketing(m => marketingAfterRoleChange(next, m));
              }}
            >
              <option value="">{company.name.trim() ? "Primary if they have none, else Working" : "No company"}</option>
              <option value="primary">{ROLE_LABEL.primary} contact</option>
              <option value="working">{ROLE_LABEL.working} contact</option>
              <option value="billing">{ROLE_LABEL.billing} contact</option>
              <option value="site">{ROLE_LABEL.site} contact</option>
            </select>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {role ? ROLE_HELP[role] : "Roles decide who gets job updates and who gets invoices. Billing is for OLIVER invoices."}
            </p>
          </div>
          <div className="spark-field">
            <label className="spark-field-label">Title</label>
            <input className="spark-field-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Facilities Manager" />
          </div>
        </div>
        <label className="spark-field flex items-center justify-between gap-3">
          <span>
            <span className="spark-field-label">Marketing emails</span>
            <span className="block text-[11px] text-slate-500">
              {marketing ? "On: campaigns and newsletters can go to this person." : "Off: no campaigns or newsletters. Invoices and receipts still go."}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            data-testid="new-contact-marketing"
            checked={marketing}
            onChange={e => setMarketing(e.target.checked)}
            className="h-4 w-4 accent-[#EF6C33]"
          />
        </label>
      </SparkDrawer>

      {/* Import drawer — replaces the standalone Import (CSV) nav page.
          Brandon 2026-07-27: "no longer needed this is a feature already
          available in the contacts section. Also, need to expand to xlsx
          file format in the contacts button." The old page's one advantage
          was a file picker; that's here now, plus xlsx. */}
      <SparkDrawer
        open={drawer === "import"}
        onClose={() => { setDrawer(null); setImportResult(null); }}
        title="Import contacts"
        subtitle="Upload a spreadsheet, or paste your rows"
        width="wide"
        footer={importResult ? (
          <button data-testid="import-done" onClick={() => { setDrawer(null); setImportResult(null); }} className="spark-btn spark-btn-primary">Done</button>
        ) : (
          <>
            <button onClick={() => setDrawer(null)} className="spark-btn spark-btn-secondary">Cancel</button>
            <button
              onClick={handleImport}
              disabled={saving || (!importText.trim() && !importFileRows)}
              className="spark-btn spark-btn-primary"
            >
              {saving ? "Importing…" : importFileRows ? `Import ${importFileRows.length}` : "Import"}
            </button>
          </>
        )}
      >
        {importResult ? (
          <div className="flex flex-col gap-3" data-testid="import-result">
            <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{importResult.headline}</div>
            {importResult.failures.length > 0 && (
              <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <div className="font-semibold">{importResult.failureLine}</div>
                <ul className="mt-1 list-disc pl-4">{importResult.failures.slice(0, 5).map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            )}
            {importResult.limit && <PlanLimitBox limit={importResult.limit} testid="import-limit" />}
          </div>
        ) : (<>
        {/* File upload — the primary path. Most people have a file, not text. */}
        <div className="spark-field">
          <label className="spark-field-label">Upload a file</label>
          <p className="text-[11px] text-slate-500 mb-2">
            Excel (<code className="bg-slate-100 px-1 rounded text-[10px]">.xlsx</code>) or
            <code className="bg-slate-100 px-1 rounded text-[10px] ml-1">.csv</code>. We read the first
            sheet and match your column names automatically: "First Name", "E-mail" and
            "Given Name" all work.
          </p>
          <input
            data-tour="contact-import-file"
            type="file"
            accept=".csv,.tsv,.xlsx,text/csv"
            onChange={handleImportFile}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-[#EF6C33] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#d95f2b]"
          />
          {importFileError && (
            <p className="mt-2 rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] text-rose-700">
              {importFileError}
            </p>
          )}
          {importFileRows && (
            <div className="mt-2 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-800">
              <strong>{importFileRows.length}</strong> contact{importFileRows.length === 1 ? "" : "s"} ready
              from <strong>{importFileName}</strong>
              {importFileRows[0] && (
                <span className="block mt-0.5 text-emerald-700">
                  First row: {importFileRows[0].first_name || "—"} {importFileRows[0].last_name || ""} · {importFileRows[0].email || "no email"}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-wide text-slate-400">
          <span className="h-px flex-1 bg-slate-200" /> or paste <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="spark-field">
          <label className="spark-field-label">CSV data</label>
          <p className="text-[11px] text-slate-500 mb-2">
            First row must be headers. Supported columns: <code className="bg-slate-100 px-1 rounded text-[10px]">first_name, last_name, email, phone, company, title</code>
          </p>
          <textarea
            value={importText}
            onChange={e => setImportText(e.target.value)}
            className="spark-field-textarea font-mono text-xs"
            rows={12}
            placeholder={`first_name,last_name,email,phone,company,title\nFirst,Last,you@yourbusiness.com,555-1234,Your business,Owner`}
          />
        </div>
        <button
          onClick={() => setImportText("first_name,last_name,email,phone,company,title\n")}
          className="spark-btn spark-btn-secondary spark-btn-sm"
        >
          <Download className="h-3 w-3" /> Insert template headers
        </button>
        <div className="mt-4 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-3">
          <strong>Tip:</strong> Duplicate emails will <em>merge</em> with existing contacts rather than create duplicates.
          The contact's company will auto-link if the email domain matches an existing Company.
        </div>
        </>)}
      </SparkDrawer>

      {/* F-88 — Contact detail is now a unified modal (centered, tabbed)
          instead of a side-panel drawer. Mirrors OLIVER's CustomerModal
          pattern: one place to view + edit + see activity + take action,
          so users don't have to bounce between pages to do common work. */}
      {/* #255 (2026-06-21) — the modal's save() and softDelete() already
          fire `onChanged` so the list reloads on success. We also re-fire
          load() on modal close as belt-and-suspenders: in practice users
          edit+close in one motion and a stale React closure on `onChanged`
          (when load was rebuilt between the modal mount and the save) could
          otherwise leave the row showing pre-edit values. Re-fetching on
          close is cheap and guarantees the list reflects the latest state. */}
      <SparkTagsModal
        open={tagsOpen}
        onClose={() => setTagsOpen(false)}
        get={get}
        post={post}
        put={put}
        del={del}
        ready={ready}
        onChanged={() => { loadTags(); reload(); }}
      />

      <SparkQuickAddGrid
        open={quickAdd}
        onClose={() => { setQuickAdd(false); reload(); }}
        onSaved={() => { reload(); }}
      />

      <SparkContactModal
        contactId={drawer === "detail" ? detailId : null}
        open={drawer === "detail" && detailId !== null}
        onClose={() => { setDrawer(null); setDetailId(null); setRecordSavedLine(null); reload(); }}
        onChanged={() => { reload(); }}
        savedLine={recordSavedLine}
        savedNote={recordSavedNote}
      />

      {/* #355 — Bulk cascade delete confirm modal. Same UX pattern as the
           single-contact confirm in SparkContactModal, but aggregates counts
           across all selected ids. If nothing links back to OLIVER (empty
           totals), we show plain-copy confirmation. */}
      {deleteCompany && (
        <CompanyDeleteDialog
          companyId={deleteCompany.id}
          companyName={deleteCompany.name}
          get={get}
          post={post}
          del={del}
          onClose={() => setDeleteCompany(null)}
          onDeleted={() => { setDeleteCompany(null); reload(); }}
        />
      )}

      {bulkCascadeOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl ring-1 ring-slate-200">
            <div className="border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="h-4 w-4" />
                <h3 className="text-sm font-semibold">
                  Delete {deleteIds.length} contact{deleteIds.length === 1 ? "" : "s"}?
                </h3>
              </div>
            </div>
            <div className="px-4 py-4 text-sm text-slate-700">
              {bulkCascadeLoading || !bulkCascadeTotals ? (
                <div className="text-slate-500">Checking linked records…</div>
              ) : (bulkCascadeTotals.invoices || bulkCascadeTotals.subs || bulkCascadeTotals.proposals || bulkCascadeTotals.docs) ? (
                <div className="space-y-2">
                  <p>This will archive:</p>
                  <ul className="ml-4 list-disc space-y-0.5 text-slate-700">
                    {!!bulkCascadeTotals.invoices && <li>{bulkCascadeTotals.invoices} invoice{bulkCascadeTotals.invoices === 1 ? "" : "s"}</li>}
                    {!!bulkCascadeTotals.subs && (
                      <li>
                        {bulkCascadeTotals.subs} subscription{bulkCascadeTotals.subs === 1 ? "" : "s"}
                        {!!bulkCascadeTotals.stripe_subs_to_cancel && (
                          <> ({bulkCascadeTotals.stripe_subs_to_cancel} Stripe sub{bulkCascadeTotals.stripe_subs_to_cancel === 1 ? "" : "s"} will be canceled at period end)</>
                        )}
                      </li>
                    )}
                    {!!bulkCascadeTotals.proposals && <li>{bulkCascadeTotals.proposals} proposal{bulkCascadeTotals.proposals === 1 ? "" : "s"}</li>}
                    {!!bulkCascadeTotals.docs && <li>{bulkCascadeTotals.docs} consulting doc{bulkCascadeTotals.docs === 1 ? "" : "s"}</li>}
                  </ul>
                  <p className="text-xs text-slate-500">Reversible from trash for 30 days.</p>
                </div>
              ) : (
                <p>Soft-delete {deleteIds.length} contact{deleteIds.length === 1 ? "" : "s"}? Reversible from trash for 30 days.</p>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
              <button
                onClick={() => setBulkCascadeOpen(false)}
                disabled={bulkBusy === "delete"}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={performBulkDelete}
                disabled={bulkBusy === "delete" || bulkCascadeLoading}
                className="inline-flex items-center gap-1 rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {bulkBusy === "delete" ? "Deleting…" : "Confirm delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </SparkPageShell>
  );
}

// ─ Helpers ──────────────────────────────────────────────────────────────────

function SortHeader({ label, col, sortKey, sortDir, onSort }: {
  label: string; col: SortKey; sortKey: SortKey; sortDir: SortDir; onSort: (c: SortKey) => void;
}) {
  const active = sortKey === col;
  return (
    <button onClick={() => onSort(col)} className="flex items-center gap-1 hover:text-slate-900 transition">
      <span>{label}</span>
      {active ? (sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : null}
    </button>
  );
}

// #255 (2026-06-21) — inline subscription status pill on the contact row.
// Renders nothing when null/undefined (no Stripe sub on file). Cancelled is
// the headline case (Brandon's report: "no cancelled-sub status pill"),
// past_due/unpaid get amber, trialing/incomplete get slate. Active is
// rendered as a tiny dot rather than a pill so it doesn't dominate the row.
function SubscriptionPill({ status }: { status?: MixedCustomerRow["subscription_status"] }) {
  if (!status) return null;
  if (status === "active") {
    return (
      <span title="Subscription active" aria-label="Subscription active"
        className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
    );
  }
  const styles: Record<string, { label: string; cls: string }> = {
    cancelled:  { label: "Canceled",  cls: "bg-rose-50 text-rose-700 ring-rose-200" },
    past_due:   { label: "Past due",   cls: "bg-amber-50 text-amber-700 ring-amber-200" },
    unpaid:     { label: "Unpaid",     cls: "bg-amber-50 text-amber-700 ring-amber-200" },
    trialing:   { label: "Trialing",   cls: "bg-blue-50 text-blue-700 ring-blue-200" },
    incomplete: { label: "Incomplete", cls: "bg-slate-100 text-slate-600 ring-slate-200" },
  };
  const s = styles[status];
  if (!s) return null;
  return (
    <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-px rounded ring-1 ${s.cls} flex-shrink-0`}>
      {s.label}
    </span>
  );
}

function ScoreBadge({ tier, score }: { tier: string | null; score: number | null }) {
  if (!tier) return <span className="text-xs text-slate-400">Unscored</span>;
  const colors: Record<string, string> = {
    X: "bg-emerald-100 text-emerald-700 ring-emerald-300",
    Y: "bg-blue-100 text-blue-700 ring-blue-300",
    Z: "bg-slate-100 text-slate-600 ring-slate-300",
  };
  return (
    <div className="inline-flex items-center gap-1">
      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ring-1 ${colors[tier] || colors.Z}`}>
        {tier}
      </span>
      {score != null && <span className="text-[11px] text-slate-500 font-mono">{score}</span>}
    </div>
  );
}

function EmptyContactsState({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
  return (
    <div className="spark-mini-card py-12 text-center">
      <div className="mx-auto w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-3">
        <Users className="h-7 w-7 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900">No contacts yet</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
        Add your first contact manually, import a CSV, or connect a form on your website to capture leads automatically.
      </p>
      <div className="mt-5 flex items-center justify-center gap-2">
        <button onClick={onAdd} className="spark-btn spark-btn-primary">
          <Plus className="h-3.5 w-3.5" /> Add contact
        </button>
        <button onClick={onImport} className="spark-btn spark-btn-secondary">
          <Upload className="h-3.5 w-3.5" /> Import CSV
        </button>
      </div>
      <div className="mt-6 pt-6 border-t border-slate-100 text-xs text-slate-500">
        <strong>Tip:</strong> Use ARION forms or SPARK forms to capture contacts automatically.
        Email-based dedup means re-importing won't create duplicates.
      </div>
    </div>
  );
}

// F-88 — ContactDetail + DetailRow side-panel helpers removed; replaced
// by the centered SparkContactModal (full tabbed UI) imported above.

export default SparkContactsPage;

/** A row's "..." menu (Brandon 28 Oct 2026: clicking "..." should load options
 *  like delete, not walk into the record). A person: Open, See everything,
 *  Delete. A company: Open company, and the people at it, each opening their
 *  own window (which has Delete); people at a company are not rows of their own
 *  in this list, so this is how you reach them from here. */
function RowMenu({ row, open, onToggle, onClose, tourHook, onOpen, onOpenPerson, onDelete, loadPeople }: {
  row: MixedCustomerRow;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  tourHook: boolean;
  onOpen: () => void;
  onOpenPerson: (id: number) => void;
  onDelete: () => void;
  loadPeople: () => Promise<PersonRole[]>;
}) {
  const c = row;
  const isCompany = c.customer_kind === "company";
  const [people, setPeople] = useState<PersonRole[] | null>(null);
  const [peopleErr, setPeopleErr] = useState(false);
  useEffect(() => {
    if (!open || !isCompany || people) return;
    let cancelled = false;
    loadPeople().then(p => { if (!cancelled) setPeople(p); }).catch(() => { if (!cancelled) setPeopleErr(true); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isCompany]);
  // One entry per person (a person can hold several roles at the company).
  const uniquePeople = (people || []).filter((p, i, all) => all.findIndex(q => q.person_contact_id === p.person_contact_id) === i);
  const item = "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100";
  return (
    <div className="relative">
      <button
        type="button"
        data-tour={tourHook ? "contact-menu" : isCompany ? "contact-company-menu" : "contact-row-menu"}
        onClick={onToggle}
        className="spark-btn-icon"
        title="Options"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />
          <div role="menu" className="absolute right-0 z-50 mt-1 w-56 rounded-md border border-slate-200 bg-white p-1 shadow-lg">
            {isCompany ? (
              <>
                <button role="menuitem" type="button" className={item} onClick={onOpen}>
                  <Building2 className="h-3.5 w-3.5" /> Open company
                </button>
                <div className="mt-1 border-t border-slate-100 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">People here</div>
                {peopleErr ? (
                  <div className="px-2 py-1 text-xs text-slate-500">We couldn't load the people just now.</div>
                ) : people == null ? (
                  <div className="px-2 py-1 text-xs text-slate-500">Loading…</div>
                ) : uniquePeople.length === 0 ? (
                  <div className="px-2 py-1 text-xs text-slate-500">Nobody yet.</div>
                ) : uniquePeople.map(p => (
                  <button key={p.person_contact_id} role="menuitem" type="button" className={item} onClick={() => onOpenPerson(Number(p.person_contact_id))}>
                    <Users className="h-3.5 w-3.5" /> {personName(p)}
                  </button>
                ))}
                <div className="mt-1 border-t border-slate-100 pt-1">
                  <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50" onClick={onDelete}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete company and its people
                  </button>
                </div>
              </>
            ) : (
              <>
                <button role="menuitem" type="button" data-tour={tourHook ? "contact-open" : undefined} className={item} onClick={onOpen}>
                  <Users className="h-3.5 w-3.5" /> Open
                </button>
                <Link role="menuitem" to={`/app/services/spark_contact_360?id=${c.customer_id}`} className={item} onClick={onClose}>
                  <UserSearch className="h-3.5 w-3.5" /> See everything about this person
                </Link>
                <button role="menuitem" type="button" className={`${item} text-rose-700 hover:bg-rose-50`} onClick={onDelete}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
