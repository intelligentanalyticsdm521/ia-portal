// SparkContactModal — unified contact modal (F-88).
//
// Replaces the SparkDrawer side-panel contact detail with a centered modal
// that holds EVERYTHING about a contact in one place. Mirrors OLIVER's
// CustomerModal pattern: tabbed sections, inline edit, related entities,
// quick actions — so you never have to navigate away to do common work.
//
// Tabs:
//   Overview  — profile, status flags, inline edit
//   Activity  — recent email/SMS/form events
//   Notes     — add/read internal notes
//   Tags      — manage taxonomy
//   Danger    — soft-delete + unsubscribe controls
//
// Why a modal, not a drawer:
//   - Drawers compete with main content; users lose context of the list
//     they were filtering. A centered modal puts the contact front-and-center.
//   - Modal layout scales to richer tabs (Activity timeline, Notes thread).
//   - Same interaction model OLIVER uses → users recognise the pattern.
import { stageLabel, presetLabel } from "../../lib/lifecycleStages";
import { ContactReferralLink } from "./ContactReferralLink";
import { ContactPointsCard } from "../customers/ContactPointsCard";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Mail, Phone, Building2, MapPin, Cake, Tag as TagIcon, List as ListIcon,
  Activity as ActivityIcon, FileText, AlertTriangle, Edit3, Save, Trash2,
  Plus, X, Lock,
} from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { IadmModal, IadmButton } from "../IadmModal";
import { ContactCustomFields } from "./ContactCustomFields";
import { PhoneInput } from "../PhoneInput";
import { displayPhone } from "../../lib/formatPhone";
// B18 — a household bought from a licensed direct-mail list. Same badge and
// same sentence as the lead modal; the channel fields below are not editable
// because the database will not store what they would write (migration 164).
import { MailOnlyBadge, MAIL_ONLY_SHORT, isMailOnly } from "./MailOnlyBadge";
import { CallListPanel } from "./CallListPanel";
// D-CRM-TWO-COMPANY-LINKS / D-CRM-CONTACT-BILLING-ONLY /
// D-CRM-COMPANY-DETAILS-ON-CONTACT (27 Oct 2026): the person's company is a
// ROLE, picked here with the Company typeahead; the company's own details show
// read-only with a link to the company; Marketing emails is marketing_optin.
import { useNavigate } from "react-router-dom";
import { CompanyTypeahead, NO_COMPANY, resolveCompanyChoice, type CompanyChoice } from "../customers/CompanyTypeahead";
import { ROLE_LABEL, ROLE_HELP, ROLE_ORDER, type CustomerRole } from "../../lib/customerModel";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  type ContactCompanyCard, type CompanyAnswers,
  marketingIsOn, marketingAfterRoleChange, companyEditPayload, companyPageHref, companyAddressLine,
} from "../../lib/contactCompany";
// SPARK Sales Growth (23 Oct 2026): Call and Follow up on the contact (Follow up replaced Sequence, 2 Nov 2026).
import { DealOutreachDrawer } from "./salesGrowth/DealOutreachDrawer";
import { GROWTH_WORDS } from "../../lib/salesGrowth";
// Business groups phase 2 (mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html, tab 3): "Also a
// <business> customer" when the same person is a contact of another business the person runs.
import { useContactOverlap, AlsoCustomerChips, GroupOverlapCards } from "../businesses/GroupContactOverlap";
import { useBusinessGroupSummary } from "../../hooks/useBusinessGroupSummary";
import { formatDeadlineDay } from "../../lib/businessDates";

export interface ContactLite {
  id: number;
  /** F-184 — Stripe's top-level customer.name. Appears on invoices. */
  display_name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  company?: string;
  title?: string;
  source?: string;
  account_name?: string | null;
  account_domain?: string | null;
  contact_intelligence_tier?: string | null;
  contact_intelligence_score?: number | null;
  email_unsubscribed?: boolean;
  email_invalid?: boolean;
  /** B18 (migration 164): "full" | "mail_only". */
  contact_policy?: string | null;
  sms_unsubscribed?: boolean;
  tag_names?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface ContactFull extends ContactLite {
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  address_country?: string;
  date_of_birth?: string | null;
  mobile_phone?: string;
  preferred_contact_method?: string;
  // F5 — lumen.contact.lifecycle_stage + optimistic-concurrency version
  // (migration 110). Surfaced in the modal as a dropdown; legal options
  // come from GET /lifecycle/preset (tenant-level preset visible set).
  lifecycle_stage?: string | null;
  lifecycle_stage_version?: number;
  tags?: Array<{ id: number; name: string; color?: string | null }>;
  /** lumen.contact.marketing_optin — NULL = never asked (sends allowed). */
  marketing_optin?: boolean | null;
  /** Texts: NULL = not asked yet (business groups phase 2's "In <business>" card reads these). */
  sms_consent?: boolean | null;
  sms_opt_out?: boolean | null;
  account_id?: number | null;
  /** The company this person is at (from their company role), or null. */
  company_card?: ContactCompanyCard | null;
  // API shape (verified against routes/contacts.js GET /:id):
  //   { id, content, author, created_at, ... }
  // (Previously I had wrong field names body/author_email — D-06/D-07.)
  notes?: Array<{ id: number; content: string; created_at: string; author?: string | null }>;
}

interface ListMembership {
  id: number;
  name: string;
  description?: string | null;
  contact_count?: number;
  added_at: string;
}

interface AvailableList {
  id: number;
  name: string;
  contact_count?: number;
}

interface ActivityEvent {
  // API shape (verified against routes/contacts.js GET /:id/activity):
  //   { id, event_type, channel, metadata, occurred_at }
  // metadata is a JSON column. (Previously I had wrong field 'detail' — D-05.)
  id?: number;
  event_type: string;
  occurred_at: string;
  channel?: string | null;
  metadata?: string | null;
}

type Tab = "overview" | "activity" | "notes" | "lists" | "tags" | "danger";

/** The cross-product slice of GET /contacts/:id/360 that the record shows. */
interface Cross360 {
  email_events?: Array<{ id: number; event_type: string; campaign_name: string | null; occurred_at: string }>;
  sms_sends?: Array<{ id: number; campaign_name: string | null; status: string; sent_at: string }>;
  oliver_jobs?: Array<{ id: number; status: string; title?: string }>;
}

interface Props {
  contactId: number | null;
  open: boolean;
  onClose: () => void;
  /** Called after a successful save/delete so the parent list can refresh. */
  onChanged?: () => void;
  /** Codex r12: "Saved. Added to Drew. No new contact was made." shown at the top of the record after the one-press add. */
  savedLine?: string | null;
  /** The Saved line mentions a note: the line carries a "See it in Notes" link to that tab. */
  savedNote?: boolean;
}

const TIER_COLORS: Record<string, string> = {
  X: "bg-emerald-100 text-emerald-700 ring-emerald-300",
  Y: "bg-blue-100 text-blue-700 ring-blue-300",
  Z: "bg-slate-100 text-slate-600 ring-slate-300",
};

export function SparkContactModal({ contactId, open, onClose, onChanged, savedLine, savedNote }: Props) {
  const { get, post, put, del, ready } = useSparkApi() as {
    get: <T>(p: string) => Promise<T>;
    post: <T>(p: string, body?: unknown) => Promise<T>;
    put: <T>(p: string, body?: unknown) => Promise<T>;
    del: <T>(p: string) => Promise<T>;
    ready: boolean;
  };

  const [tab, setTab] = useState<Tab>("overview");
  const groupAlso = useContactOverlap(open ? contactId : null);
  const { hereName } = useBusinessGroupSummary();
  const [outreachTab, setOutreachTab] = useState<"call" | "followup" | null>(null);
  const [contact, setContact] = useState<ContactFull | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[] | null>(null);
  /**
   * Cross-product history, from GET /contacts/:id/360 — the endpoint that used
   * to back the standalone Contact 360 page. Only the parts the record doesn't
   * already show: email/SMS history and OLIVER jobs. Profile/tags/lists/notes
   * are already tabs here, so re-rendering them would just be the duplication
   * that made Contact 360 confusing in the first place.
   */
  const [x360, setX360] = useState<Cross360 | null>(null);
  const [lists, setLists] = useState<ListMembership[] | null>(null);
  const [availableLists, setAvailableLists] = useState<AvailableList[]>([]);
  const [pickerListId, setPickerListId] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // Inline edit state — local copies while editing, commit on Save.
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Partial<ContactFull>>({});
  // Custom field values staged while editing, committed by the same Save.
  const [customDraft, setCustomDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  // The company answers staged while editing: the company (typeahead), the
  // person's role there, and the Marketing emails switch.
  const [companyChoice, setCompanyChoice] = useState<CompanyChoice>(NO_COMPANY);
  const [companyRole, setCompanyRole] = useState<CustomerRole | "">("");
  const [marketing, setMarketing] = useState(true);
  const navigate = useNavigate();

  // Notes
  const [newNote, setNewNote] = useState("");
  const [postingNote, setPostingNote] = useState(false);

  // Tag management (uses lumen-api bulk endpoints with single id)
  const [allTags, setAllTags] = useState<Array<{ id: number; name: string }>>([]);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [tagBusy, setTagBusy] = useState<null | "add" | "remove" | "create" | "inactive">(null);

  // F5 — Lifecycle dropdown. Preset + visible stage list come from
  // GET /api/v1/lifecycle/preset; stage change goes through POST
  // /api/v1/contacts/:id/lifecycle-stage (server enforces preset gating +
  // optimistic concurrency).
  const [lifecyclePreset, setLifecyclePreset] = useState<{ preset: string; stages: string[] } | null>(null);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);

  // #355 — Cascade delete preview. Fetched on demand when the user clicks
  // Delete. If the API returns counts (invoices/subs/proposals/docs), we render
  // an itemised confirm. If it returns {} (feature flag off or no linked oliver
  // rows) we fall back to the plain "reversible from trash" copy.
  interface CascadePreview {
    invoices?: number;
    subs?: number;
    proposals?: number;
    docs?: number;
    stripe_subs_to_cancel?: number;
  }
  const [cascadePreview, setCascadePreview] = useState<CascadePreview | null>(null);
  const [cascadePreviewOpen, setCascadePreviewOpen] = useState(false);
  const [cascadePreviewLoading, setCascadePreviewLoading] = useState(false);
  const [cascadeDeleting, setCascadeDeleting] = useState(false);

  const reload = useCallback(async () => {
    if (!ready || !contactId) return;
    setLoading(true);
    setError(null);
    try {
      const r = await get<{ data: Omit<ContactFull, "company"> & { company?: unknown } }>(`/api/v1/contacts/${contactId}`);
      // GET /contacts/:id sends the company CARD as `company` (LUMEN
      // routes/contacts.js companyCard) over the contact's legacy `company`
      // text column; the card is moved to company_card here.
      const { company: card, ...rest } = r.data;
      const isCard = !!card && typeof card === "object";
      const row: ContactFull = {
        ...rest,
        company: isCard ? undefined : (card as string | undefined),
        company_card: isCard ? (card as ContactCompanyCard) : null,
      };
      setContact(row);
      setDraft(row);
      resetCompanyAnswers(row);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [get, contactId, ready]);

  const loadActivity = useCallback(async () => {
    if (!ready || !contactId) return;
    try {
      const r = await get<{ data: ActivityEvent[] }>(`/api/v1/contacts/${contactId}/activity`);
      setActivity(r.data || []);
    } catch {
      setActivity([]);
    }
  }, [get, contactId, ready]);

  const loadX360 = useCallback(async () => {
    if (!ready || !contactId) return;
    try {
      const r = await get<{ data: Cross360 }>(`/api/v1/contacts/${contactId}/360`);
      setX360(r.data || {});
    } catch {
      // Cross-product history is supplementary — if the 360 endpoint is
      // unavailable the record still works, it just shows no history block.
      setX360({});
    }
  }, [get, contactId, ready]);

  const loadLists = useCallback(async () => {
    if (!ready || !contactId) return;
    try {
      const r = await get<{ data: ListMembership[] }>(`/api/v1/contacts/${contactId}/lists`);
      setLists(r.data || []);
      // Also load the catalog of all lists so the picker is populated.
      const all = await get<{ data: AvailableList[] }>("/api/v1/lists");
      setAvailableLists(all.data || []);
    } catch {
      setLists([]);
      setAvailableLists([]);
    }
  }, [get, contactId, ready]);

  useEffect(() => {
    if (open && contactId) {
      setTab("overview");
      setEditing(false);
      reload();
    } else {
      setContact(null);
      setActivity(null);
      setX360(null);   // else the previous contact's history shows on the next
      setLists(null);
      setAvailableLists([]);
    }
  }, [open, contactId, reload]);

  // F5 — load the tenant's lifecycle preset once per open. The preset
  // determines which stages render as <option>s in the Lifecycle dropdown
  // (server also re-validates on POST so a stale local copy can't bypass).
  useEffect(() => {
    if (!open || !ready) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await get<{ data: { preset: string; stages: string[] } }>("/api/v1/lifecycle/preset");
        if (!cancelled) setLifecyclePreset(r.data);
      } catch {
        // Best-effort — if preset can't load we hide the dropdown rather than 500 the modal.
        if (!cancelled) setLifecyclePreset(null);
      }
    })();
    return () => { cancelled = true; };
  }, [open, ready, get]);

  async function setLifecycleStage(nextStage: string) {
    if (!contactId || !nextStage || nextStage === contact?.lifecycle_stage) return;
    setLifecycleBusy(true);
    try {
      await post(`/api/v1/contacts/${contactId}/lifecycle-stage`, { stage: nextStage });
      await reload();
      onChanged?.();
    } catch (err) {
      alert(`Lifecycle change failed: ${apiErrorMessage(err)}`);
    } finally {
      setLifecycleBusy(false);
    }
  }

  useEffect(() => {
    if (open && tab === "overview" && groupAlso.length > 0 && lists === null) loadLists();
    if (open && tab === "activity" && activity === null) loadActivity();
    if (open && tab === "activity" && x360 === null) loadX360();
    if (open && tab === "lists" && lists === null) loadLists();
  }, [open, tab, activity, x360, lists, loadActivity, loadX360, loadLists, groupAlso.length]);

  async function addToList() {
    if (!contactId || pickerListId === "") return;
    try {
      await post(`/api/v1/contacts/${contactId}/lists`, { list_id: pickerListId });
      setPickerListId("");
      await loadLists();
    } catch (err) { setError(err); }
  }

  async function removeFromList(listId: number) {
    if (!contactId) return;
    if (!confirm("Remove from this list?")) return;
    try {
      await del(`/api/v1/contacts/${contactId}/lists/${listId}`);
      await loadLists();
    } catch (err) { setError(err); }
  }

  // Esc closes
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function answersOf(c: ContactFull | null): CompanyAnswers {
    return {
      accountId: c?.company_card?.account_id ?? null,
      role: c?.company_card?.role ?? null,
      marketing: marketingIsOn(c?.marketing_optin),
    };
  }
  function resetCompanyAnswers(c: ContactFull | null) {
    const card = c?.company_card;
    setCompanyChoice(card ? { accountId: card.account_id, name: card.name, createNew: false } : NO_COMPANY);
    setCompanyRole(card?.role ?? "");
    setMarketing(marketingIsOn(c?.marketing_optin));
  }

  const fullName = useMemo(() => {
    if (!contact) return "";
    return `${contact.first_name || ""} ${contact.last_name || ""}`.trim() || contact.email || `Contact #${contact.id}`;
  }, [contact]);

  async function save() {
    if (!contactId) return;
    setSaving(true);
    try {
      const payload: Partial<ContactFull> = {};
      const fields: (keyof ContactFull)[] = [
        "display_name", "first_name", "last_name", "email", "phone", "title",
        "address_street", "address_city", "address_state", "address_zip", "address_country",
        "date_of_birth", "mobile_phone", "preferred_contact_method",
      ];
      for (const f of fields) {
        if (draft[f] !== contact?.[f]) payload[f] = draft[f] as never;
      }
      // The company: a typed new business is created first, then the person
      // is linked to it with the role (LUMEN writes the role and account_id
      // together). Only what changed is sent.
      const typedNothing = !companyChoice.name.trim();
      const pickedId = typedNothing ? null : await resolveCompanyChoice(companyChoice, post);
      // Text typed but neither picked nor "Add as new": the company is left as
      // it was, rather than unlinked by a half-finished search.
      const before = answersOf(contact);
      const companyFields = companyEditPayload(before, {
        accountId: !typedNothing && pickedId === null ? before.accountId : pickedId,
        role: (companyRole || null) as CustomerRole | null,
        marketing,
      });
      const extra = payload as Record<string, unknown>;
      Object.assign(extra, companyFields);
      if ("account_id" in companyFields) {
        // The contact's business-name text follows the company it is filed at.
        extra.company = companyFields.account_id === null ? null : companyChoice.name.trim();
      }
      // B18 — a household from a licensed direct-mail list never sends a
      // contact channel back. The fields are not editable and the API refuses
      // it anyway (400 contact_policy_mail_only), but a stale draft in state
      // must not turn a name edit into a rejected save.
      if (isMailOnly(contact?.contact_policy)) {
        delete payload.email; delete payload.phone; delete payload.mobile_phone;
      }
      // Custom values are saved even when nothing standard changed — the early
      // return below used to drop them on the floor in exactly that case.
      if (Object.keys(customDraft).length) {
        await put(`/api/v1/custom-fields/values/contact/${contactId}`, { values: customDraft });
        setCustomDraft({});
      }
      if (Object.keys(payload).length === 0) {
        setEditing(false);
        await reload();
        onChanged?.();
        return;
      }
      await put(`/api/v1/contacts/${contactId}`, payload);
      setEditing(false);
      await reload();
      onChanged?.();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function addNote() {
    if (!contactId || !newNote.trim()) return;
    setPostingNote(true);
    try {
      // D-04 — API requires `content`, NOT `body`. Earlier shipped version
      // sent {body:...} → 400. Verified against routes/contacts.js POST /:id/notes.
      await post(`/api/v1/contacts/${contactId}/notes`, { content: newNote.trim() });
      setNewNote("");
      await reload();
    } catch (err) {
      setError(err);
    } finally {
      setPostingNote(false);
    }
  }

  // #355 — Fetch cascade preview counts before showing the confirm modal.
  // If preview returns any non-zero count OR the endpoint is enabled at all,
  // we open the itemised cascade modal. Otherwise fall back to plain-copy
  // confirm modal (still an in-component overlay for consistency).
  async function softDelete() {
    if (!contactId || !contact) return;
    setCascadePreviewLoading(true);
    setCascadePreview(null);
    try {
      const r = await get<CascadePreview>(`/api/v1/contacts/${contactId}/archive-cascade/preview`);
      setCascadePreview(r || {});
    } catch {
      setCascadePreview({});
    } finally {
      setCascadePreviewLoading(false);
      setCascadePreviewOpen(true);
    }
  }

  async function confirmCascadeDelete() {
    if (!contactId) return;
    setCascadeDeleting(true);
    try {
      await del(`/api/v1/contacts/${contactId}`);
      setCascadePreviewOpen(false);
      onChanged?.();
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setCascadeDeleting(false);
    }
  }

  // ── Tag management — uses lumen-api bulk endpoints with single contact_id.
  // GET /tags → list / POST /tags { name } → create
  // POST /contacts/bulk/tag   { contact_ids: [id], tag_id }
  // POST /contacts/bulk/untag { contact_ids: [id], tag_id }
  const loadAllTags = useCallback(async () => {
    try {
      const r = await get<{ data: Array<{ id: number; name: string }> }>("/api/v1/tags");
      setAllTags((r as { data?: Array<{ id: number; name: string }> })?.data || []);
    } catch { /* tolerate empty */ }
  }, [get]);

  async function addTag(tagId: number) {
    if (!contactId) return;
    setTagBusy("add");
    try {
      await post("/api/v1/contacts/bulk/tag", { contact_ids: [contactId], tag_id: tagId });
      setTagPickerOpen(false);
      await reload();
    } catch (err) { alert(`Add tag failed: ${apiErrorMessage(err)}`); }
    finally { setTagBusy(null); }
  }

  async function createAndAddTag() {
    const name = newTagName.trim();
    if (!name || !contactId) return;
    setTagBusy("create");
    try {
      const created = await post<{ data: { id: number; name: string } }>("/api/v1/tags", { name });
      const tagId = (created as { data?: { id: number } })?.data?.id;
      if (!tagId) throw new Error("Tag create returned no id");
      setAllTags((tags) => [...tags, { id: tagId, name }]);
      setNewTagName("");
      await post("/api/v1/contacts/bulk/tag", { contact_ids: [contactId], tag_id: tagId });
      setTagPickerOpen(false);
      await reload();
    } catch (err) { alert(`Create tag failed: ${apiErrorMessage(err)}`); }
    finally { setTagBusy(null); }
  }

  async function removeTag(tagId: number) {
    if (!contactId) return;
    setTagBusy("remove");
    try {
      await post("/api/v1/contacts/bulk/untag", { contact_ids: [contactId], tag_id: tagId });
      await reload();
    } catch (err) { alert(`Remove tag failed: ${apiErrorMessage(err)}`); }
    finally { setTagBusy(null); }
  }

  async function markInactive() {
    if (!contactId) return;
    setTagBusy("inactive");
    try {
      // Ensure tag exists.
      if (!allTags.length) await loadAllTags();
      let tag = allTags.find((t) => t.name.toLowerCase() === "inactive");
      if (!tag) {
        const created = await post<{ data: { id: number; name: string } }>("/api/v1/tags", { name: "inactive" });
        const id = (created as { data?: { id: number } })?.data?.id;
        if (!id) throw new Error("Could not create 'inactive' tag");
        tag = { id, name: "inactive" };
        setAllTags((tags) => [...tags, tag!]);
      }
      // Apply only if not already tagged.
      const already = contact?.tags?.some((t) => t.id === tag!.id);
      if (!already) {
        await post("/api/v1/contacts/bulk/tag", { contact_ids: [contactId], tag_id: tag.id });
        await reload();
      }
    } catch (err) { alert(`Mark inactive failed: ${apiErrorMessage(err)}`); }
    finally { setTagBusy(null); }
  }

  if (!open) return null;

  // Tier badge in the header right-side slot.
  const tierBadge = contact?.contact_intelligence_tier ? (
    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-[10px] font-bold ring-1 ${TIER_COLORS[contact.contact_intelligence_tier] || TIER_COLORS.Z}`}>
      {contact.contact_intelligence_tier}
    </span>
  ) : null;

  return (
    <>
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow="SPARK · CONTACT"
      title={loading ? "Loading…" : fullName}
      subtitle={
        <>
          {contact?.email || displayPhone(contact?.phone) || "—"}
          {contact?.account_name ? ` · ${contact.account_name}` : ""}
          <AlsoCustomerChips also={groupAlso} />
        </>
      }
      headerActions={
        <span className="flex items-center gap-1.5">
          {contact && (
            <>
              <button onClick={() => setOutreachTab("call")} className="inline-flex items-center gap-1 rounded border border-white/40 px-2 py-1 text-xs font-medium hover:bg-white/10" data-contact-call>
                <Phone className="h-3 w-3" /> {GROWTH_WORDS.callButton}
              </button>
              <button onClick={() => setOutreachTab("followup")} className="inline-flex items-center gap-1 rounded border border-white/40 px-2 py-1 text-xs font-medium hover:bg-white/10" data-contact-follow-up>
                <Mail className="h-3 w-3" /> {GROWTH_WORDS.followUpButton}
              </button>
            </>
          )}
          {tierBadge}
        </span>
      }
      size="info"
    >
      <div className="flex h-full flex-col">
        {savedLine && <div className="flex-shrink-0 border-b border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800" role="status" data-contact-saved-line>{savedLine}{savedNote && <button type="button" className="ml-2 underline" data-contact-saved-note-link onClick={() => setTab("notes")}>See it in Notes</button>}</div>}
        {/* Tabs */}
        {/* PHONE PASS 2026-09-06: `overflow-x-auto`. At 375px this strip is 501px
            of tabs in a 353px modal with `overflow: visible`, so the last two —
            Tags and Delete on the contact, Conversation on the lead — sat off the
            right of the screen with no way to reach them. */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 py-1 flex-shrink-0">
          {([
            { key: "overview", label: "Overview", icon: Edit3 },
            { key: "activity", label: "Activity", icon: ActivityIcon },
            { key: "notes",    label: contact?.notes?.length ? `Notes (${contact.notes.length})` : "Notes", icon: FileText },
            { key: "lists",    label: lists?.length ? `Lists (${lists.length})` : "Lists", icon: ListIcon },
            { key: "tags",     label: contact?.tags?.length ? `Tags (${contact.tags.length})` : "Tags", icon: TagIcon },
            // G4-S2: renamed 'More' → 'Delete' for discoverability. Position kept last (danger zone convention).
            { key: "danger",   label: "Delete", icon: AlertTriangle },
          ] as Array<{ key: Tab; label: string; icon: typeof Edit3 }>).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                data-tour={t.key === "danger" ? "contact-tab-delete" : undefined}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === t.key
                    ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {Boolean(error) && (
            <div className="mb-3 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              {apiErrorMessage(error)}
            </div>
          )}

          {/* 21 Oct 2026: the Call list in the contact window, on every tab. */}
          {contact && <CallListPanel contactId={contact.id} onChanged={() => { void reload(); void loadActivity(); onChanged?.(); }} />}

          {tab === "overview" && contact && (
            <div className="space-y-4">
              <GroupOverlapCards also={groupAlso} hereName={hereName} contact={contact} listNames={lists ? lists.map((l) => l.name) : null} />
              {/* B18 — read before the locked Email row below it. */}
              {isMailOnly(contact.contact_policy) && <MailOnlyBadge />}

              {/* Status flags */}
              {(contact.email_unsubscribed || contact.email_invalid || contact.sms_unsubscribed) && (
                <div className="space-y-1">
                  {contact.email_unsubscribed && <Flag color="rose">Email unsubscribed: campaigns will be suppressed</Flag>}
                  {contact.email_invalid && <Flag color="amber">Email marked invalid: past delivery failures</Flag>}
                  {contact.sms_unsubscribed && <Flag color="rose">SMS unsubscribed</Flag>}
                </div>
              )}

              {/* Profile grid */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Profile</h3>
                  {!editing ? (
                    <button onClick={() => setEditing(true)} className="text-xs text-[#EF6C33] hover:underline flex items-center gap-1">
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setDraft(contact); resetCompanyAnswers(contact); setEditing(false); }} className="text-xs text-slate-500 hover:text-slate-700">Cancel</button>
                      <button onClick={save} disabled={saving} className="text-xs px-2 py-0.5 rounded bg-[#EF6C33] text-white inline-flex items-center gap-1">
                        <Save className="h-3 w-3" /> {saving ? "Saving…" : "Save"}
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  <div className="col-span-2">
                    <Field label="Display name (invoice / billing)" value={contact.display_name} editing={editing}
                      onChange={(v) => setDraft({ ...draft, display_name: v })} draft={draft.display_name} />
                  </div>
                  <Field label="First name" value={contact.first_name} editing={editing}
                    onChange={(v) => setDraft({ ...draft, first_name: v })} draft={draft.first_name} />
                  <Field label="Last name" value={contact.last_name} editing={editing}
                    onChange={(v) => setDraft({ ...draft, last_name: v })} draft={draft.last_name} />
                  <Field label="Email" value={contact.email} editing={editing} icon={Mail}
                    onChange={(v) => setDraft({ ...draft, email: v })} draft={draft.email}
                    locked={isMailOnly(contact.contact_policy)} />
                  <Field label="Phone" value={contact.phone} editing={editing} icon={Phone}
                    onChange={(v) => setDraft({ ...draft, phone: v })} draft={draft.phone}
                    as="phone" locked={isMailOnly(contact.contact_policy)} />
                  <Field label="Title" value={contact.title} editing={editing}
                    onChange={(v) => setDraft({ ...draft, title: v })} draft={draft.title} />
                </div>
              </div>

              {/* Company — a person is linked to a company with a role. The
                  company's details are the company's: read-only here, edited
                  on the company (D-CRM-COMPANY-DETAILS-ON-CONTACT). */}
              <div data-testid="contact-company-card">
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                  <Building2 className="h-3 w-3" /> Company
                </h3>
                {editing ? (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    <div className="col-span-2">
                      <CompanyTypeahead
                        value={companyChoice}
                        onChange={setCompanyChoice}
                        inputTestId="contact-company-input"
                        help={<p className="mt-0.5 text-[11px] text-slate-500">Pick their company, or type a new business name and add it: that makes the company and links this person. Clear it for a person with no company.</p>}
                      />
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-semibold">Role at the company</div>
                      <select
                        data-testid="contact-company-role"
                        value={companyRole}
                        disabled={!companyChoice.name.trim()}
                        onChange={(e) => {
                          const next = e.target.value as CustomerRole | "";
                          setCompanyRole(next);
                          setMarketing((m) => marketingAfterRoleChange(next, m));
                        }}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
                      >
                        <option value="">{companyChoice.name.trim() ? "Working (default)" : "No company"}</option>
                        {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                      <div className="mt-0.5 text-[11px] text-slate-500">{companyRole ? ROLE_HELP[companyRole] : "Primary, Billing, Working or Site. Billing is for OLIVER invoices."}</div>
                    </div>
                  </div>
                ) : contact.company_card ? (
                  <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="contact-company-link"
                        onClick={() => { const id = contact.company_card!.account_id; onClose(); navigate(companyPageHref(id)); }}
                        className="font-semibold text-[#0C4A60] hover:underline"
                      >
                        {contact.company_card.name}
                      </button>
                      {contact.company_card.roles.map((r) => (
                        <span key={r.role_id} className="rounded-full bg-white px-2 py-px text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                          {ROLE_LABEL[r.role]}{r.location_id ? " · one location" : ""}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600">
                      <div><span className="text-slate-400">Website </span>{contact.company_card.website || "—"}</div>
                      <div><span className="text-slate-400">Phone </span>{displayPhone(contact.company_card.phone) || "—"}</div>
                      <div className="col-span-2"><span className="text-slate-400">Bill-to </span>{companyAddressLine(contact.company_card.billing) || "—"}</div>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">Company details are edited on the company. Click its name to open it.</div>
                  </div>
                ) : (
                  <div className="text-sm text-slate-500">
                    Not at a company.{contact.company ? <> Business name on file: <span className="text-slate-700">{contact.company}</span> (not linked: Edit to pick or add the company).</> : null}
                  </div>
                )}
              </div>

              {/* Marketing emails — lumen.contact.marketing_optin, the switch the
                  send gate's stage 2b reads. Off = no campaigns or newsletters;
                  invoices and receipts still go (D-CRM-CONTACT-BILLING-ONLY). */}
              <div className="flex items-center justify-between gap-3 rounded border border-slate-200 px-3 py-2">
                <div>
                  <div className="text-sm font-medium text-slate-900">Marketing emails</div>
                  <div className="text-[11px] text-slate-500">
                    {(editing ? marketing : marketingIsOn(contact.marketing_optin))
                      ? "On: campaigns and newsletters can go to this person."
                      : "Off: no campaigns or newsletters. Invoices and receipts still go."}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  data-testid="contact-marketing-switch"
                  aria-checked={(editing ? marketing : marketingIsOn(contact.marketing_optin))}
                  aria-label="Marketing emails"
                  disabled={!editing}
                  title={editing ? undefined : "Click Edit to change"}
                  onClick={() => setMarketing((m) => !m)}
                  className={`relative h-5 w-9 flex-shrink-0 rounded-full transition-colors disabled:cursor-default ${(editing ? marketing : marketingIsOn(contact.marketing_optin)) ? "bg-[#EF6C33]" : "bg-slate-300"} ${editing ? "" : "opacity-70"}`}
                >
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${(editing ? marketing : marketingIsOn(contact.marketing_optin)) ? "left-[18px]" : "left-0.5"}`} />
                </button>
              </div>

              {/* The PERSON's own address. A company's address is the company's
                  bill-to (shown above, edited on the company); this is only for
                  a person with no company, or an address already on file. */}
              {((!contact.company_card && editing) || contact.address_street || contact.address_city) && (
                <div>
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {contact.company_card ? "This person's own address" : "Address"}
                  </h3>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    <Field label="Street" value={contact.address_street} editing={editing}
                      onChange={(v) => setDraft({ ...draft, address_street: v })} draft={draft.address_street} />
                    <Field label="City" value={contact.address_city} editing={editing}
                      onChange={(v) => setDraft({ ...draft, address_city: v })} draft={draft.address_city} />
                    <Field label="State" value={contact.address_state} editing={editing}
                      onChange={(v) => setDraft({ ...draft, address_state: v })} draft={draft.address_state} />
                    <Field label="ZIP" value={contact.address_zip} editing={editing}
                      onChange={(v) => setDraft({ ...draft, address_zip: v })} draft={draft.address_zip} />
                    <Field label="Country" value={contact.address_country} editing={editing}
                      onChange={(v) => setDraft({ ...draft, address_country: v })} draft={draft.address_country} />
                  </div>
                </div>
              )}

              {/* Personal details.
                  Birthday is a real column rather than a custom field because
                  the platform automates on it — "whose birthday falls this
                  week" has to be an indexed date range, not a string compare
                  over an EAV table. Mobile is separate from phone because SMS
                  cannot tell whether the one phone number takes texts, so a
                  landline gets attempted and counted as a failure. */}
              {(editing || contact.date_of_birth || contact.mobile_phone || contact.preferred_contact_method) && (
                <div>
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                    <Cake className="h-3 w-3" /> Personal details
                  </h3>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-semibold">Date of birth</div>
                      {editing ? (
                        <input
                          type="date"
                          value={(draft.date_of_birth ?? "").slice(0, 10)}
                          onChange={(e) => setDraft({ ...draft, date_of_birth: e.target.value })}
                          className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                        />
                      ) : (
                        <div className="mt-0.5 text-sm text-slate-900">
                          {contact.date_of_birth
                            ? formatDeadlineDay(contact.date_of_birth, { month: "long", day: "numeric", year: "numeric" })
                            : <span className="text-slate-400 italic">—</span>}
                        </div>
                      )}
                    </div>
                    <Field label="Mobile (can receive texts)" value={contact.mobile_phone} editing={editing} as="phone"
                      onChange={(v) => setDraft({ ...draft, mobile_phone: v })} draft={draft.mobile_phone}
                      locked={isMailOnly(contact.contact_policy)} />
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-semibold">Prefers to be contacted by</div>
                      {editing ? (
                        <select
                          value={draft.preferred_contact_method ?? ""}
                          onChange={(e) => setDraft({ ...draft, preferred_contact_method: e.target.value })}
                          className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm"
                        >
                          <option value="">No preference</option>
                          <option value="email">Email</option>
                          <option value="sms">Text message</option>
                          <option value="phone">Phone call</option>
                          <option value="mail">Post</option>
                        </select>
                      ) : (
                        <div className="mt-0.5 text-sm text-slate-900 capitalize">
                          {contact.preferred_contact_method || <span className="text-slate-400 italic">—</span>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <ContactCustomFields
                contactId={contactId!}
                editing={editing}
                draft={customDraft}
                onDraftChange={setCustomDraft}
                get={get}
                post={post}
                ready={ready}
              />

              {/* F5 — Lifecycle dropdown (Brandon LOCK 2026-06-25). The
                  visible stage list is gated by the tenant's preset; LUMEN
                  enforces preset gating + optimistic-concurrency on POST. */}
              {lifecyclePreset && (
                <div>
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                    <ActivityIcon className="h-3 w-3" /> Lifecycle
                  </h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={contact.lifecycle_stage || ""}
                      onChange={(e) => setLifecycleStage(e.target.value)}
                      disabled={lifecycleBusy}
                      className="text-xs px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                    >
                      {!contact.lifecycle_stage && <option value="">No lifecycle status yet</option>}
                      {lifecyclePreset.stages.map((s) => (
                        <option key={s} value={s}>{stageLabel(s)}</option>
                      ))}
                      {/* If the persisted stage isn't in the preset's visible
                          set (a cutover edge case) render it as a read-only
                          option so the dropdown shows the truth without
                          forcing a save. */}
                      {contact.lifecycle_stage && !lifecyclePreset.stages.includes(contact.lifecycle_stage) && (
                        <option value={contact.lifecycle_stage}>
                          {stageLabel(contact.lifecycle_stage)} (not in your {presetLabel(lifecyclePreset.preset)} lifecycle statuses)
                        </option>
                      )}
                    </select>
                    <span className="text-[10px] uppercase text-slate-400 tracking-wider">
                      {presetLabel(lifecyclePreset.preset)}
                    </span>
                    {lifecycleBusy && <span className="text-[10px] text-slate-500">Saving…</span>}
                  </div>
                </div>
              )}

              {/* A customer's referral link (16 Nov 2026, PLAN_IDA_WORK 6.4, MOCKUP_SPARK_REFERRALS section 2):
                  only for a customer, only with Referrals in the plan, only while the switch is on. */}
              {contactId != null && (
                <ContactReferralLink contactId={contactId} stage={contact.lifecycle_stage} email={contact.email} phone={contact.phone} />
              )}

              {/* The labeled emails and phones the shared Add drawer saves (mockup section 3). */}
              {contactId != null && (
                <ContactPointsCard customerKind="person" customerId={String(contactId)} onChanged={() => { onChanged?.(); }} />
              )}

              {/* Meta */}
              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">Meta</h3>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">Source</div>
                    <div className="font-medium text-slate-900 capitalize">{contact.source?.replace(/_/g, " ") || "—"}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Score</div>
                    <div className="font-medium text-slate-900 font-mono">{contact.contact_intelligence_score ?? "—"}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Added</div>
                    <div className="font-medium text-slate-900">{contact.created_at ? new Date(contact.created_at).toLocaleDateString() : "—"}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "activity" && (
            <div>
              {activity === null && <div className="text-sm text-slate-500">Loading…</div>}
              {activity && activity.length === 0 && (
                <div className="text-sm text-slate-500 italic">No activity recorded yet. As you send campaigns and the contact engages, events land here.</div>
              )}
              {activity && activity.length > 0 && (
                <ul className="space-y-2">
                  {activity.map((e, i) => {
                    // metadata is a JSON column on lumen.communication_event.
                    // Try to parse and surface a short detail line.
                    let detail: string | null = null;
                    if (e.metadata) {
                      try {
                        const m = typeof e.metadata === "string" ? JSON.parse(e.metadata) : e.metadata;
                        detail = m?.subject || m?.body || m?.title || m?.summary || null;
                      } catch { /* keep null */ }
                    }
                    return (
                      <li key={i} className="flex items-start gap-3 border-l-2 border-slate-200 pl-3 py-1">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium text-slate-900 flex items-center gap-1.5">
                            <span>{e.event_type}</span>
                            {e.channel && <span className="text-[9px] uppercase font-bold px-1 py-px rounded bg-slate-200 text-slate-600">{e.channel}</span>}
                          </div>
                          {/* Wraps (up to 4 lines, all of it on hover): a form's
                              message is what the person asked (20 Nov 2026). */}
                          {detail && <div className="text-[11px] text-slate-600 break-words line-clamp-4" title={detail}>{detail}</div>}
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
                          {new Date(e.occurred_at).toLocaleString()}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* ── Cross-product history (absorbs the Contact 360 page) ──────
                  Brandon 2026-07-27 on the standalone page: "Contact 360 - no
                  clue what this is." It was a second place to look at the same
                  person, whose only unique content was their email/SMS history
                  and their OLIVER jobs. That belongs on the record itself, so
                  "everything about this person" is one screen and not a nav
                  item you have to know about. */}
              {x360 && (
                <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
                  {!!x360.email_events?.length && (
                    <div>
                      <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1.5">
                        Email history
                      </h3>
                      <ul className="space-y-1">
                        {x360.email_events.slice(0, 8).map((e) => (
                          <li key={e.id} className="flex items-baseline justify-between gap-3 text-xs">
                            <span className="min-w-0 truncate text-slate-700">
                              <span className="font-medium">{e.event_type}</span>
                              {e.campaign_name ? ` · ${e.campaign_name}` : ""}
                            </span>
                            <span className="whitespace-nowrap text-[10px] tabular-nums text-slate-400">
                              {new Date(e.occurred_at).toLocaleDateString()}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!!x360.sms_sends?.length && (
                    <div>
                      <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1.5">
                        SMS history
                      </h3>
                      <ul className="space-y-1">
                        {x360.sms_sends.slice(0, 6).map((s) => (
                          <li key={s.id} className="flex items-baseline justify-between gap-3 text-xs">
                            <span className="min-w-0 truncate text-slate-700">
                              {s.campaign_name || "Direct message"} · {s.status}
                            </span>
                            <span className="whitespace-nowrap text-[10px] tabular-nums text-slate-400">
                              {s.sent_at ? new Date(s.sent_at).toLocaleDateString() : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!!x360.oliver_jobs?.length && (
                    <div>
                      <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1.5">
                        Jobs in Invoicing &amp; Administration
                      </h3>
                      <ul className="space-y-1">
                        {x360.oliver_jobs.slice(0, 6).map((j) => (
                          <li key={j.id} className="flex items-baseline justify-between gap-3 text-xs">
                            <span className="min-w-0 truncate text-slate-700">{j.title || `Job #${j.id}`}</span>
                            <span className="whitespace-nowrap text-[10px] uppercase text-slate-500">{j.status}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!x360.email_events?.length && !x360.sms_sends?.length && !x360.oliver_jobs?.length && (
                    <p className="text-xs italic text-slate-500">
                      Nothing sent to this person yet, and no jobs on their record.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === "notes" && contact && (
            <div className="space-y-3">
              <div>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add an internal note…"
                  rows={3}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                />
                <div className="mt-1 flex justify-end">
                  <button
                    onClick={addNote}
                    disabled={postingNote || !newNote.trim()}
                    className="text-xs px-3 py-1 rounded bg-[#EF6C33] text-white disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> {postingNote ? "Adding…" : "Add note"}
                  </button>
                </div>
              </div>
              {contact.notes && contact.notes.length > 0 ? (
                <ul className="space-y-2">
                  {contact.notes.map((n) => (
                    <li key={n.id} className="rounded bg-slate-50 border border-slate-200 p-2.5">
                      <div className="text-xs text-slate-700 whitespace-pre-wrap">{n.content}</div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {n.author || "—"} · {new Date(n.created_at).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-slate-500 italic">No notes yet.</div>
              )}
            </div>
          )}

          {tab === "lists" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">Membership</h3>
                {lists === null ? (
                  <div className="text-sm text-slate-500">Loading…</div>
                ) : lists.length === 0 ? (
                  <div className="text-sm text-slate-500 italic">Not in any list.</div>
                ) : (
                  <ul className="space-y-1.5">
                    {lists.map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-2 rounded border border-slate-200 bg-white p-2.5">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">{l.name}</div>
                          {l.description && <div className="text-[11px] text-slate-500 truncate">{l.description}</div>}
                          <div className="text-[10px] text-slate-400">Added {new Date(l.added_at).toLocaleDateString()}</div>
                        </div>
                        <button
                          onClick={() => removeFromList(l.id)}
                          className="text-[11px] text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">Add to a list</h3>
                <div className="flex items-center gap-2">
                  <select
                    value={pickerListId}
                    onChange={(e) => setPickerListId(e.target.value === "" ? "" : Number(e.target.value))}
                    className="flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm bg-white focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                  >
                    <option value="">Pick a list</option>
                    {availableLists
                      .filter((al) => !lists?.some((l) => l.id === al.id))
                      .map((l) => (
                        <option key={l.id} value={l.id}>{l.name}{l.contact_count != null ? ` (${l.contact_count})` : ""}</option>
                      ))}
                  </select>
                  <IadmButton
                    variant="accent"
                    product="spark"
                    onClick={addToList}
                    disabled={pickerListId === ""}
                    icon={<Plus className="h-3 w-3" />}
                  >
                    Add
                  </IadmButton>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Lists are static, manually-curated groups. Segments are dynamic (auto-updated by filter rules): manage those on the Segments page.
                </p>
              </div>
            </div>
          )}

          {tab === "tags" && contact && (
            <div className="space-y-3">
              {/* Quick actions */}
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                <button
                  onClick={markInactive}
                  disabled={tagBusy !== null}
                  className="text-xs px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 inline-flex items-center gap-1 disabled:opacity-50"
                  title="Apply the 'inactive' tag (creates it if missing)"
                >
                  {tagBusy === "inactive" ? "Marking…" : "Mark inactive"}
                </button>
                <button
                  onClick={() => { setTagPickerOpen((v) => !v); if (!allTags.length) loadAllTags(); }}
                  disabled={tagBusy !== null}
                  className="text-xs px-3 py-1.5 rounded bg-[#EF6C33] text-white hover:bg-[#d85a25] inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <TagIcon className="h-3 w-3" /> Add tag
                </button>
              </div>

              {/* Active tags with remove button each */}
              <div>
                <div className="text-[10px] uppercase font-semibold text-slate-500 mb-1">Active tags</div>
                {contact.tags && contact.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {contact.tags.map((t) => (
                      <span key={t.id} className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                        {t.name}
                        <button
                          onClick={() => removeTag(t.id)}
                          disabled={tagBusy !== null}
                          className="hover:bg-rose-100 hover:text-rose-700 rounded p-0.5 disabled:opacity-50"
                          title={`Remove "${t.name}"`}
                          aria-label={`Remove tag ${t.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 italic">No tags on this contact.</div>
                )}
              </div>

              {/* Tag picker */}
              {tagPickerOpen && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="text-[10px] uppercase font-semibold text-slate-500">Pick a tag</div>
                  <div className="max-h-40 overflow-auto space-y-0.5">
                    {allTags.length === 0 ? (
                      <div className="text-xs text-slate-500 italic">No tags exist yet. Create one below.</div>
                    ) : (
                      allTags
                        .filter((t) => !contact.tags?.some((ct) => ct.id === t.id))
                        .map((t) => (
                          <button
                            key={t.id}
                            onClick={() => addTag(t.id)}
                            disabled={tagBusy !== null}
                            className="w-full text-left px-2 py-1 rounded text-xs hover:bg-orange-50 hover:text-orange-900 disabled:opacity-50"
                          >
                            {t.name}
                          </button>
                        ))
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <div className="text-[10px] uppercase font-semibold text-slate-500 mb-1">Create new tag</div>
                    <div className="flex gap-1">
                      <input
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        placeholder="Tag name"
                        className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                        onKeyDown={(e) => { if (e.key === "Enter") createAndAddTag(); }}
                      />
                      <button
                        onClick={createAndAddTag}
                        disabled={!newTagName.trim() || tagBusy !== null}
                        className="px-2 py-1 rounded text-[10px] font-semibold bg-orange-500 text-white disabled:opacity-40"
                      >
                        {tagBusy === "create" ? "Creating…" : "Create + add"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                Rename, merge or delete tags with the <strong>Tags</strong> button on Contacts.
              </p>
            </div>
          )}

          {tab === "danger" && contact && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">Communication preferences</h3>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2"><span className={`inline-block w-2 h-2 rounded-full ${contact.email_unsubscribed ? "bg-rose-500" : "bg-emerald-500"}`} /> Email: <strong className={contact.email_unsubscribed ? "text-rose-700" : "text-emerald-700"}>{contact.email_unsubscribed ? "unsubscribed" : "active"}</strong></div>
                  <div className="flex items-center gap-2"><span className={`inline-block w-2 h-2 rounded-full ${contact.sms_unsubscribed ? "bg-rose-500" : "bg-emerald-500"}`} /> SMS: <strong className={contact.sms_unsubscribed ? "text-rose-700" : "text-emerald-700"}>{contact.sms_unsubscribed ? "unsubscribed" : "active"}</strong></div>
                  <div className="flex items-center gap-2"><span className={`inline-block w-2 h-2 rounded-full ${contact.email_invalid ? "bg-amber-500" : "bg-emerald-500"}`} /> Email validity: <strong className={contact.email_invalid ? "text-amber-700" : "text-emerald-700"}>{contact.email_invalid ? "invalid" : "ok"}</strong></div>
                </div>
              </div>
              <div className="rounded border border-rose-200 bg-rose-50 p-3">
                <h3 className="text-xs font-bold text-rose-800 mb-1 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Danger zone
                </h3>
                <p className="text-[11px] text-rose-700 mb-2">
                  Soft-deletes the contact. Reversible from the trash for 30 days, then permanently purged.
                </p>
                <button
                  data-tour="contact-delete-confirm"
                  onClick={softDelete}
                  className="text-xs px-3 py-1.5 rounded bg-rose-600 text-white hover:bg-rose-700 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3 w-3" /> Delete contact
                </button>
              </div>
            </div>
          )}
        </div>

        {/* #355 — cascade-delete confirm overlay. Plain inline overlay
             (no extra dep) shown on top of the modal body. Copy varies by
             whether the preview endpoint returned counts. */}
        {cascadePreviewOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl ring-1 ring-slate-200">
              <div className="border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2 text-rose-700">
                  <AlertTriangle className="h-4 w-4" />
                  <h3 className="text-sm font-semibold">Delete {fullName}?</h3>
                </div>
              </div>
              <div className="px-4 py-4 text-sm text-slate-700">
                {cascadePreviewLoading ? (
                  <div className="text-slate-500">Checking linked records…</div>
                ) : cascadePreview && (
                  (cascadePreview.invoices || cascadePreview.subs || cascadePreview.proposals || cascadePreview.docs)
                    ? (
                      <div className="space-y-2">
                        <p>This will archive:</p>
                        <ul className="ml-4 list-disc space-y-0.5 text-slate-700">
                          {!!cascadePreview.invoices && <li>{cascadePreview.invoices} invoice{cascadePreview.invoices === 1 ? "" : "s"}</li>}
                          {!!cascadePreview.subs && (
                            <li>
                              {cascadePreview.subs} subscription{cascadePreview.subs === 1 ? "" : "s"}
                              {!!cascadePreview.stripe_subs_to_cancel && (
                                <> ({cascadePreview.stripe_subs_to_cancel} Stripe sub{cascadePreview.stripe_subs_to_cancel === 1 ? "" : "s"} will be canceled at period end)</>
                              )}
                            </li>
                          )}
                          {!!cascadePreview.proposals && <li>{cascadePreview.proposals} proposal{cascadePreview.proposals === 1 ? "" : "s"}</li>}
                          {!!cascadePreview.docs && <li>{cascadePreview.docs} consulting doc{cascadePreview.docs === 1 ? "" : "s"}</li>}
                        </ul>
                        <p className="text-xs text-slate-500">Reversible from trash for 30 days.</p>
                      </div>
                    )
                    : (
                      <p>Delete this contact? Reversible from trash for 30 days.</p>
                    )
                )}
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
                <IadmButton
                  variant="ghost"
                  onClick={() => setCascadePreviewOpen(false)}
                  disabled={cascadeDeleting}
                >
                  Cancel
                </IadmButton>
                <IadmButton
                  variant="primary"
                  data-tour="contact-delete-final"
                  onClick={confirmCascadeDelete}
                  disabled={cascadeDeleting || cascadePreviewLoading}
                >
                  {cascadeDeleting ? "Deleting…" : "Confirm delete"}
                </IadmButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </IadmModal>
    {outreachTab && contact && contactId && (
      <DealOutreachDrawer
        api={{ get, post: (p, b) => post(p, b) }}
        target={{ kind: "contact", id: contactId, name: fullName }}
        initialTab={outreachTab}
        onClose={() => setOutreachTab(null)}
      />
    )}
    </>
  );
}

function Flag({ color, children }: { color: "rose" | "amber" | "emerald"; children: React.ReactNode }) {
  const colors = {
    rose: "bg-rose-50 border-rose-200 text-rose-700",
    amber: "bg-amber-50 border-amber-200 text-amber-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
  };
  return <div className={`text-xs rounded border px-2 py-1 ${colors[color]}`}>{children}</div>;
}

function Field({
  label, value, draft, editing, onChange, icon: Icon,
  as, locked = false, lockedNote,
}: {
  label: string;
  value?: string | null;
  draft?: string | null;
  editing: boolean;
  onChange: (v: string) => void;
  icon?: typeof Mail;
  /** 2026-06-28 (#245) — render PhoneInput for phone fields so input
      auto-formats to (XXX) XXX-XXXX as the user types. */
  as?: "phone";
  /** B18 — a contact channel on a direct-mail-only household. The input is
      never rendered (a disabled box you can still paste into is a trap), and
      the reason is shown in its place. */
  locked?: boolean;
  lockedNote?: string;
}) {
  const editingClassName =
    "mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]";
  if (locked) {
    return (
      <div>
        <div className="text-[10px] uppercase text-slate-500 font-semibold">{label}</div>
        <div className="mt-0.5 flex items-center gap-1 text-sm text-slate-400">
          <Lock className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate italic">{lockedNote || MAIL_ONLY_SHORT}</span>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="text-[10px] uppercase text-slate-500 font-semibold">{label}</div>
      {editing ? (
        as === "phone" ? (
          <PhoneInput
            value={draft ?? ""}
            onChange={(v) => onChange(v)}
            className={editingClassName}
          />
        ) : (
          <input
            value={draft ?? ""}
            onChange={(e) => onChange(e.target.value)}
            className={editingClassName}
          />
        )
      ) : (
        <div className="mt-0.5 flex items-center gap-1 text-sm text-slate-900">
          {Icon && <Icon className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />}
          <span className="truncate">{(as === "phone" ? displayPhone(value) : value) || <span className="text-slate-400 italic">—</span>}</span>
        </div>
      )}
    </div>
  );
}

export default SparkContactModal;
