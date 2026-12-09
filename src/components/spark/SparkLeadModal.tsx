// SparkLeadModal — the lead, opened from the Lead Inbox row.
//
// LOCKED 2026-09-04 (LEADGEN_POST_CAPTURE_SCOPE §1): the inbox row is the
// BUSINESS, and opening it shows the business card with its people underneath.
// That is how the data is shaped (lumen.lead + lumen.lead_contact) and how a
// salesperson thinks: "Waddle Exteriors — who do I call?"
//
// Built on the SparkContactModal pattern, not the component itself — a contact
// is one person, a lead is a business with several. Tabs:
//   Overview  — name, domain, phone, address, About this business, Is it a
//               fit? (18 Nov 2026, LeadFitPanel), score + the four sub-scores,
//               lifecycle, Source · via Channel, found date, run #
//   Contacts  — every lead_contact: name, title, email + verification badge,
//               phone, LinkedIn; per-person Promote; the primary marked
//   Notes     — free text; "follow up in 7 days" also raises the task
//   Activity  — the system timeline (notes, promotions, lifecycle, emails)
//   Actions   — Move to contacts, Modify lifecycle, Block email domain, Dismiss
//               (20 Oct 2026: Move to contacts carries the stage over, and a
//               Lead is asked "Make them a Prospect too?"; Set the stage is the
//               customer lifecycle's, and the lead stays in the Lead Inbox)
//
// Tier gate (T1/T2): Standard sees the capture facts; Pro and above see points,
// reasons and Hot / Warm / Cold. The server strips the numbers; this hides the
// places they would have gone so the page doesn't render a row of dashes.
//
// Contact quota is spent by PROMOTED contacts only. The modal says so where the
// client decides, because that is the moment the question comes up.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2, Phone, MapPin, Mail, ExternalLink, FileText, Activity as ActivityIcon,
  Zap, Users, ShieldCheck, ShieldX, ShieldAlert, Plus, Star, Lock, CheckCircle2, Sparkles,
  MessageSquare, User,
} from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { IadmModal } from "../IadmModal";
// The standard record window's footer and question (design decisions 28 Nov 2026, BASE-10/11/14; the
// lead window follows the same rule as the Invoices, Ledger and Campaigns windows).
import { RecordWindowFooter } from "../RecordWindowFooter";
import { ConfirmDialog, type ConfirmAsk } from "../ConfirmDialog";
import { rowSourceAndChannel } from "../../lib/leadSource";
import { friendlyApiError } from "../../lib/leadgenBilling";
// 2 Oct 2026 — why it scored what it scored, in one line under the score.
import { scoreWhyLine, localityLine, parseRelevance, relevancePhrases, parsePlace, distanceLine, addressSourceLine } from "../../lib/leadScoreWhy";
import { SCORE_PARTS, capReasonOf } from "../../lib/leadScoreParts";
// The ARGUS Responder's panel — one tab, its own component, so this modal
// stays a modal and the agent surface can grow without it.
import { LeadResponderPanel } from "./LeadResponderPanel";
import { MoveToContactsDialog, asksProspectFirst, setLeadsStage, useLifecycleLadder } from "./LeadStageActions";
import { leadStageOf, stageLabel } from "../../lib/lifecycleStages";
import { CallListPanel } from "./CallListPanel";
import { LeadTagsField } from "./LeadTagsField";
// Conversations 4 — the website chat behind this lead. One tab, its own
// component, for the same reason the Responder panel is one.
import { LeadChatPanel } from "./LeadChatPanel";
// Conversations 2 + 3 — the texts and the calls behind this lead. One tab, its
// own component, for the same reason the chat has one: the modal stays a modal
// and the channel grows in its own file.
import { LeadTextsCallsPanel } from "./LeadTextsCallsPanel";
// IL-2 — the owner's two-button correction. Its own component so this modal
// stays a modal (see the file header there).
import { LeadCorrectionButtons } from "./LeadCorrectionButtons";
import { useWebsiteSpamMark } from "../../hooks/useWebsiteSpamMark";
import { LEAD_SPAM_BODY, LEAD_SPAM_TITLE, websiteSpamTarget } from "../../lib/websiteInquiries";
import { LeadRuleChip } from "./LeadRuleChip";
// B18 — one badge component, three mounts. A household bought from a licensed
// direct-mail list may only be posted to; the badge says so where the empty
// email field would otherwise look like a bug.
import { MailOnlyBadge, isMailOnly } from "./MailOnlyBadge";
import { runLabel } from "../../lib/leadgenRunLabel";
import { actorLabel, activityActorLabel } from "../../lib/leadActivityActor";
// 13 Nov 2026: a person lead by their name, never their email address.
import { leadTitle, isPersonLead, personName, leadCompany } from "../../lib/leadDisplay";
// 18 Nov 2026 (scope SCOPE_LEAD_FIT_CHECK): "Is it a fit?", its own panel.
import { LeadFitPanel } from "./LeadFitPanel";

export interface LeadContactRow {
  id: number;
  email: string | null;
  email_confidence: number | null;
  verification_status: string | null;
  first_name: string | null;
  last_name: string | null;
  position: string | null;
  seniority: string | null;
  phone: string | null;
  linkedin_url: string | null;
  is_primary: boolean | number | null;
  promoted?: boolean;
  contact_masked?: boolean;
}

interface LeadNote { id: number; content: string; author: string | null; created_at: string; created_by_organization?: string | null }
interface LeadActivityRow {
  id: number; activity_type: string; summary: string; occurred_at: string;
  actor_user_id?: string | null; actor_organization?: string | null;
  /** The person's name, read by LUMEN from core.users (null when it could not be read). */
  actor_name?: string | null;
}
interface LeadTask { task_id: number; title: string; status: string; due_at: string | null }

export interface LeadDetail {
  id: number;
  domain: string;
  business_name: string | null;
  /** A person lead's own name (lumen.lead first_name / last_name). */
  first_name?: string | null;
  last_name?: string | null;
  phone: string | null;
  email: string | null;
  full_address: string | null;
  composite_score: number | null;
  hot_warm_cold: "hot" | "warm" | "cold" | null;
  score_contact_accessibility: number | null;
  score_business_health: number | null;
  score_findability: number | null;
  score_enrichment_depth: number | null;
  // 2 Oct 2026 (migration 189): why it scored what it scored, and whether the
  // run could place it in the search area.
  score_reasons_json?: string | null;
  locality?: string | null;
  // 2 Oct 2026 (migration 190): what the website check found — one plain
  // sentence and the services the website lists, or "not checked" in words.
  relevance_json?: string | null;
  lifecycle_stage: string | null;
  /** Tags on the lead itself while it is in the Lead Inbox (a JSON list of names). */
  auto_tags_json?: string | null;
  status: string | null;
  source: string | null;
  /** The website row's own id for a website lead (arion-api's submission id). */
  external_ref?: string | null;
  sources_found: string | null;
  // G-1 (migration 146): what the client named the source and where the person
  // came from, written by the Intake framework. `domain` is now nullable — a
  // person who filled in a lead form has no website.
  source_label?: string | null;
  channel?: string | null;
  kind?: "business" | "person" | string | null;
  // 18 Nov 2026, the lead fit check: the verdict and its reasons (Pro and up;
  // the server nulls both for Standard), what their website shows (every plan).
  fit_verdict?: string | null;
  fit_json?: string | null;
  fit_shows_json?: string | null;
  fit_checked_at?: string | null;
  // B18 (migration 164): "full" | "mail_only". A mail_only row is a household
  // from a licensed direct-mail list and can never hold an email or a phone.
  contact_policy?: string | null;
  intake_message?: string | null;
  verification_status: string | null;
  created_at: string;
  search_job_id: number | null;
  /** The run's number for this business ("Run #3"), from LUMEN; never shown as the job id. */
  search_job_run_no?: number | null;
  contact_id: number | null;
  account_id: number | null;
  locked?: boolean | number | null;
  contacts: LeadContactRow[];
  notes: LeadNote[];
  activity: LeadActivityRow[];
  tasks: LeadTask[];
  account: { id: number; name: string; domain: string | null } | null;
}

type Tab = "overview" | "contacts" | "notes" | "conversation" | "textscalls" | "responder" | "activity" | "actions";
export type SparkLeadModalTab = Tab;


const TIER_BADGE: Record<string, string> = {
  hot: "bg-rose-100 text-rose-700 ring-1 ring-rose-200",
  warm: "bg-amber-100 text-amber-700 ring-1 ring-amber-200",
  cold: "bg-sky-100 text-sky-700 ring-1 ring-sky-200",
};

interface Props {
  leadId: number | null;
  open: boolean;
  onClose: () => void;
  /** Called after any change so the inbox list + capacity banner refresh. */
  onChanged?: () => void;
  /** Called when the lead leaves the inbox (suppressed / dismissed). */
  onRemoved?: (leadId: number) => void;
  /** Which tab opens first. ARGUS → Workflows → Needs you → Reply now opens
   *  straight onto Conversation, so answering is one click, not three. */
  initialTab?: SparkLeadModalTab;
}

export function SparkLeadModal({ leadId, open, onClose, onChanged, onRemoved, initialTab }: Props) {
  const { get, post, put, ready } = useSparkApi();
  const websiteSpam = useWebsiteSpamMark();
  const [tab, setTab] = useState<Tab>("overview");
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [showIntel, setShowIntel] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [newNote, setNewNote] = useState("");
  const [followUpDays, setFollowUpDays] = useState<string>("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  // 20 Oct 2026: "Make them a Prospect too?" before a Lead moves to contacts.
  const [moveAsk, setMoveAsk] = useState<{ ids: number[] | null; createAccount: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const ladder = useLifecycleLadder();

  const load = useCallback(async () => {
    if (!ready || !leadId) return;
    setLoading(true);
    setError(null);
    try {
      const r = await get<{ data: LeadDetail; meta?: { lead_intelligence?: boolean } }>(`/api/v1/leads/${leadId}`);
      setLead(r.data);
      setShowIntel(r.meta?.lead_intelligence !== false);
      // Default selection = the primary person, matching what Promote does.
      const primary = (r.data.contacts || []).find((c) => !!c.is_primary);
      setSelected(new Set(primary ? [primary.id] : []));
    } catch (err) {
      setError(friendlyApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [get, ready, leadId]);

  useEffect(() => {
    if (open && leadId) { setTab(initialTab ?? "overview"); load(); }
    if (!open) { setLead(null); setNewNote(""); setFollowUpDays(""); }
  }, [open, leadId, load, initialTab]);

  const name = lead ? leadTitle(lead, "Lead") : "Lead";
  const locked = !!lead?.locked;

  // 21 Oct 2026 — score v2's four parts (lib/leadScoreParts.ts), each with its hover help.
  const subScores = useMemo(() => SCORE_PARTS.map((p) => ({ label: p.label, help: p.help, value: lead ? lead[p.key] : null })), [lead]);
  // A capped lead says why first ("Capped at cold. Not checked: ...").
  const capReason = useMemo(() => capReasonOf(lead?.score_reasons_json), [lead?.score_reasons_json]);
  // What the website check found (lumen.lead.relevance_json); null for leads
  // that never went through it (intake, older runs).
  const relevance = useMemo(() => parseRelevance(lead?.relevance_json), [lead?.relevance_json]);
  // Where the run placed the business (relevance_json.place, 2 Oct 2026): the
  // address's source under the Address field, the distance beside "In your area".
  const place = useMemo(() => parsePlace(lead?.relevance_json), [lead?.relevance_json]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
      onChanged?.();
    } catch (err) {
      setError(friendlyApiError(err).message);
    } finally {
      setBusy(null);
    }
  }

  // Move to contacts (the people picked, or the primary): the stage carried
  // over ("keep"), or made a Prospect as they move.
  const moveNow = async (ids: number[] | null, createAccount: boolean, stage: "prospect" | "keep"): Promise<string> => {
    const r = await post<{ data?: { stage?: string } }>(`/api/v1/leads/${leadId}/move-to-contacts`, {
      ...(ids && ids.length ? { lead_contact_ids: ids } : {}),
      create_account: createAccount,
      stage,
    });
    await load();
    onChanged?.();
    const st = (r as { data?: { stage?: string } })?.data?.stage;
    return `Moved to your contacts${st ? ` as ${stageLabel(st)}` : ""}.`;
  };
  const promote = (ids: number[] | null, createAccount: boolean) => {
    if (!lead) return;
    setNotice(null);
    // A Lead still in the Lead Inbox is asked first; anyone else moves with their stage.
    if (asksProspectFirst([{ id: lead.id, lifecycle_stage: lead.lifecycle_stage, contact_id: lead.contact_id }])) {
      setMoveAsk({ ids, createAccount });
      return;
    }
    void run(ids && ids.length === 1 ? `promote-${ids[0]}` : "promote", async () => {
      setNotice(await moveNow(ids, createAccount, "keep"));
    });
  };

  const changeLifecycle = (stage: string) => run("lifecycle", async () => {
    setNotice(await setLeadsStage(put, post, [{ id: Number(leadId), lifecycle_stage: lead?.lifecycle_stage, contact_id: lead?.contact_id }], stage));
    await load();
  });

  const addNote = () => run("note", async () => {
    const days = parseInt(followUpDays, 10);
    await post(`/api/v1/leads/${leadId}/notes`, {
      content: newNote.trim(),
      ...(Number.isFinite(days) && days > 0 ? { follow_up_days: days } : {}),
    });
    setNewNote("");
    setFollowUpDays("");
    await load();
  });

  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const suppress = () => {
    if (!lead) return;
    setAsk({
      title: `Block ${lead.domain || name}?`,
      body: "Future searches will skip this business, and nothing is sent to it.",
      confirmLabel: "Yes, block it",
      onConfirm: () => suppressNow(),
      confirmTour: "lead-window-suppress-confirm",
    });
  };
  const suppressNow = () => {
    if (!lead) return;
    void run("suppress", async () => {
      await post(`/api/v1/leads/${leadId}/suppress`, { scope: "domain", reason: "Suppressed from the lead card" });
      onRemoved?.(lead.id);
      onClose();
    });
  };

  const dismiss = () => {
    if (!lead) return;
    void run("dismiss", async () => {
      await post(`/api/v1/leads/${leadId}/dismiss`, {});
      onRemoved?.(lead.id);
      onClose();
    });
  };

  // 22 Oct 2026, the spam lockdown: a lead from the business's own website
  // form can be marked as spam. The inquiry is marked in ARION (it teaches the
  // website's checks) and then this lead is dismissed, in that order, so a
  // failed mark leaves the lead where it was.
  const spamSubmissionId = websiteSpamTarget(lead);
  const markSpam = () => {
    if (!lead || !spamSubmissionId) return;
    void run("spam", async () => {
      await websiteSpam.mark(spamSubmissionId, true);
      await post(`/api/v1/leads/${leadId}/dismiss`, {});
      onRemoved?.(lead.id);
      onClose();
    });
  };

  const toggleSelected = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const scoreBadge = showIntel && lead?.composite_score != null ? (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${lead.hot_warm_cold ? TIER_BADGE[lead.hot_warm_cold] : "bg-slate-100 text-slate-600"}`}>
      {lead.composite_score}
      {lead.hot_warm_cold && <span className="ml-1 uppercase opacity-80">{lead.hot_warm_cold}</span>}
    </span>
  ) : null;

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow="SPARK · LEAD"
      title={loading && !lead ? "Loading…" : name}
      subtitle={lead ? (
        <>
          {/* A person lead has no domain (G-1) — show what we DO know rather
              than a stray separator. */}
          {lead.domain ? `${lead.domain} · ` : lead.email ? `${lead.email} · ` : ""}
          {rowSourceAndChannel(lead)}
        </>
      ) : undefined}
      headerActions={scoreBadge}
      size="info"
      footer={lead ? (
        <RecordWindowFooter
          product="spark"
          actions={[
            { key: "move", label: busy === "promote" ? "Moving…" : lead.contact_id ? "Move more people" : "Move to contacts", tone: "accent", disabled: !!busy || locked, onClick: () => promote(selected.size ? [...selected] : null, true), title: "Moves them from your Lead Inbox to your contacts, with their lifecycle status", tour: "lead-window-move" },
            { key: "lifecycle", label: "Modify lifecycle", onClick: () => setTab("actions"), title: "Where they are in your customer lifecycle", tour: "lead-window-lifecycle" },
            { key: "suppress", label: busy === "suppress" ? "Blocking…" : "Block email domain", tone: "danger", disabled: !!busy, onClick: suppress, title: "Blocks this business from every future search and every outbound send", tour: "lead-window-suppress" },
            { key: "dismiss", label: busy === "dismiss" ? "Dismissing…" : "Dismiss", tone: "danger", disabled: !!busy, onClick: dismiss, title: "Takes it out of your inbox without blocking the business", tour: "lead-window-dismiss" },
            spamSubmissionId && websiteSpam.ready ? { key: "spam", label: LEAD_SPAM_TITLE, tone: "danger", inMore: true, disabled: !!busy, onClick: markSpam, tour: "lead-window-spam" } : null,
          ]}
        />
      ) : undefined}
    >
      <div className="flex h-full flex-col">
        {/* PHONE PASS 2026-09-06: `overflow-x-auto`. At 375px this strip is 501px
            of tabs in a 353px modal with `overflow: visible`, so the last two —
            Tags and Delete on the contact, Conversation on the lead — sat off the
            right of the screen with no way to reach them. 29 Nov 2026 (re-click 390, as the job window's tabs and
            Conversations' chips): on a phone the tabs wrap, so Conversation and the rest are seen, not hidden past
            the edge behind a thin scrollbar. */}
        <div className="flex items-center gap-1 overflow-x-auto max-md:flex-wrap max-md:overflow-x-visible border-b border-slate-200 bg-slate-50 px-2 py-1 flex-shrink-0" data-lead-window-tabs>
          {([
            { key: "overview", label: "Overview", icon: Building2 },
            { key: "contacts", label: lead?.contacts?.length ? `Contacts (${lead.contacts.length})` : "Contacts", icon: Users },
            { key: "notes", label: lead?.notes?.length ? `Notes (${lead.notes.length})` : "Notes", icon: FileText },
            { key: "conversation", label: "Conversation", icon: MessageSquare },
            { key: "textscalls", label: "Texts & calls", icon: Phone },
            { key: "responder", label: "Responder", icon: Sparkles },
            { key: "activity", label: "Activity", icon: ActivityIcon },
            { key: "actions", label: "Actions", icon: Zap },
          ] as Array<{ key: Tab; label: string; icon: typeof Building2 }>).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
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

        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div className="mb-3 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</div>
          )}
          {locked && (
            <div className="mb-3 flex items-start gap-2 rounded border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
              <Lock className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              <span>
                The invoice for this lead's search run is unpaid, so the email and phone are hidden and the
                lead can't be promoted yet. Pay it under Lead Inbox → Billing.
              </span>
            </div>
          )}
          {/* B18 — the one mount in this modal. Above the tabs' content so it
              is read before the empty Phone field is puzzled over, on every
              tab, because "why can't I email them" is asked from all of them. */}
          {lead && isMailOnly(lead.contact_policy) && <MailOnlyBadge className="mb-3" />}
          {loading && !lead && <div className="text-sm text-slate-500">Loading…</div>}
          {/* 21 Oct 2026: the Call list in the lead window, on every tab. */}
          {lead && <CallListPanel leadId={lead.contact_id ? null : lead.id} contactId={lead.contact_id || null} onChanged={() => { void load(); onChanged?.(); }} />}

          {/* ── Overview ─────────────────────────────────────────────── */}
          {tab === "overview" && lead && (
            <div className="space-y-4">
              {/* FIRST in the Overview (Codex r4, 9 Dec 2026): what the person actually said. Only an Intake / Inbound lead
                  has this (a B2B search lead was never asked a question), so
                  the block is absent rather than empty for everything else. */}
              {lead.intake_message && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3" data-testid="lead-intake-message">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">
                    What they told you
                  </div>
                  <div className="whitespace-pre-wrap text-xs text-slate-800">{lead.intake_message}</div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isPersonLead(lead)
                  ? <Field icon={Building2} label="Person">{personName(lead) || lead.business_name || "—"}</Field>
                  : <Field icon={Building2} label="Business">{lead.business_name || "—"}</Field>}
                {/* A person's company, only when there is one (13 Nov 2026). */}
                {isPersonLead(lead) && leadCompany(lead) && <Field icon={Building2} label="Business">{leadCompany(lead)}</Field>}
                <Field icon={Mail} label="Domain">{lead.domain}</Field>
                <Field icon={Phone} label="Phone">{lead.phone || "—"}</Field>
                <Field icon={MapPin} label="Address">
                  {lead.full_address || "—"}
                  {lead.full_address && addressSourceLine(place) && (
                    <span className="block text-[10px] text-slate-500" data-testid="lead-address-source">{addressSourceLine(place)}</span>
                  )}
                </Field>
              </div>

              {/* 2 Oct 2026 — what the website check found, before any email was
                  looked up. A description of the business, not a score, so
                  every tier sees it. */}
              {relevance && relevance.status === "checked" && (relevance.reason || relevance.services.length > 0) && (
                <div data-testid="lead-relevance">
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">About this business</h3>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    {/* Written from the business's own (untrusted) website — said so, never stated as fact. */}
                    {relevance.reason && <p className="text-sm text-slate-800"><span className="font-semibold text-slate-600">From their website:</span> {relevance.reason}</p>}
                    {relevance.services.length > 0 && (
                      <div className={relevance.reason ? "mt-2" : ""}>
                        <div className="text-[10px] uppercase tracking-wide text-slate-500 font-semibold mb-1">Services on their website</div>
                        <div className="flex flex-wrap gap-1.5">
                          {relevance.services.map((s) => (
                            <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {relevance && relevance.status === "not_checked" && (
                <div className="text-[11px] text-slate-500" data-testid="lead-relevance-not-checked">
                  {relevance.reason || "Not checked: the website could not be reviewed for this search."}
                </div>
              )}

              {/* 18 Nov 2026 — Is it a fit? Between About this business and Score
                  (approved mockup screen 2). What their website shows on every
                  plan; the verdict, reasons and opener on Pro and up. */}
              <LeadFitPanel
                lead={lead}
                showIntel={showIntel}
                onChecked={(r) => { setLead((cur) => (cur ? { ...cur, ...r } : cur)); onChanged?.(); }}
              />

              {showIntel ? (
                <div>
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">Score</h3>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-900">{lead.composite_score ?? "—"}</span>
                      {lead.hot_warm_cold && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${TIER_BADGE[lead.hot_warm_cold]}`}>
                          {lead.hot_warm_cold}
                        </span>
                      )}
                      {localityLine(lead.locality) && (
                        <span className="text-[11px] text-slate-500">· {localityLine(lead.locality)}</span>
                      )}
                      {/* 2 Oct 2026 — how far the address is from the search's centre town. */}
                      {localityLine(lead.locality) && distanceLine(place) && (
                        <span className="text-[11px] text-slate-500" data-testid="lead-distance">· {distanceLine(place)}</span>
                      )}
                    </div>
                    {capReason && (
                      <div className="mt-1.5 rounded border border-sky-200 bg-sky-50 px-2 py-1 text-xs font-medium text-sky-900" data-testid="lead-score-cap">{capReason}</div>
                    )}
                    {/* 2 Oct 2026 — why, in one line, from the run's own reasons (the cap is above) */}
                    {scoreWhyLine(lead.score_reasons_json, [...relevancePhrases(relevance), ...(capReason ? [capReason] : [])]) && (
                      <div className="mt-1.5 text-xs text-slate-600" data-testid="lead-score-why">{scoreWhyLine(lead.score_reasons_json, [...relevancePhrases(relevance), ...(capReason ? [capReason] : [])])}</div>
                    )}
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {subScores.map((s) => (
                        <div key={s.label} className="rounded bg-slate-50 px-2 py-1.5" title={s.help} data-testid="lead-score-part">
                          <div className="text-[9px] uppercase tracking-wide text-slate-500 font-semibold">{s.label}</div>
                          <div className="text-sm font-semibold text-slate-800 tabular-nums">{s.value ?? "—"}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                // T1: Standard gets the inbox and the capture facts, not the scoring.
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Lead scoring, points, the reasons behind them, and Hot / Warm / Cold, comes with{" "}
                  <strong className="text-slate-800">SPARK Pro</strong>.
                </div>
              )}

              {/* IL-2 — the owner can overrule the score, right where it is shown. */}
              {showIntel && (
                <LeadCorrectionButtons leadId={lead.id} onChanged={() => { void load(); onChanged?.(); }} />
              )}

              {/* IL-3 — what the owner's OWN rules did to this inquiry, and the
                  two buttons when one of them is holding it. Renders nothing at
                  all when the rules had nothing to say. */}
              {showIntel && (
                <LeadRuleChip leadId={lead.id} onChanged={() => { void load(); onChanged?.(); }} />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Lifecycle status">{stageLabel(leadStageOf(lead.lifecycle_stage))}{lead.contact_id ? " (in your contacts)" : ""}</Field>
                <Field label="Source">{rowSourceAndChannel(lead)}</Field>
                <Field label="Found">{new Date(lead.created_at).toLocaleDateString()}</Field>
                <Field label="Run">{runLabel(lead.search_job_run_no) ?? "—"}</Field>
              </div>

              {/* 21 Oct 2026: tags on a person still in the Lead Inbox (a lead in
                  your contacts is tagged on the contact window). */}
              {!lead.contact_id && <LeadTagsField leadId={lead.id} tags={lead.auto_tags_json} onChanged={() => { void load(); onChanged?.(); }} />}

              {lead.account && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                  In your CRM as the business <strong>{lead.account.name}</strong>.
                </div>
              )}

              {/* Contact 360 deep link (SPARK pack 1, 2026-09-08). That page shows
                  everything the platform knows about one person across SPARK,
                  OLIVER and ARION, and its only way in used to be typing a
                  database id into a box. This modal already knows the id — so it
                  links, and only once the lead has actually become a contact,
                  because there is nothing to show before that. */}
              {lead.contact_id != null && (
                <Link
                  to={`/app/services/spark_contact_360?id=${lead.contact_id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#EF6C33] hover:text-[#EF6C33]"
                >
                  <User className="h-3.5 w-3.5" />
                  See everything about this person
                </Link>
              )}

              {lead.tasks?.length > 0 && (
                <div>
                  <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2">Follow-ups</h3>
                  <ul className="space-y-1">
                    {lead.tasks.map((t) => (
                      <li key={t.task_id} className="flex items-baseline justify-between gap-3 rounded bg-slate-50 px-2.5 py-1.5 text-xs">
                        <span className="text-slate-800">{t.title}</span>
                        <span className="text-[10px] text-slate-500 tabular-nums whitespace-nowrap">
                          {t.status === "open" ? "due " : ""}{t.due_at ? new Date(t.due_at).toLocaleDateString() : "—"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* ── Contacts ─────────────────────────────────────────────── */}
          {tab === "contacts" && lead && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Everyone we found at this business. Promoting a person is what adds them to your Contacts: 
                the rest sit here and cost you nothing.
              </p>
              {(lead.contacts || []).length === 0 && (
                <div className="text-sm text-slate-500 italic">No named people on this business yet.</div>
              )}
              <ul className="space-y-2">
                {(lead.contacts || []).map((c) => (
                  <li key={c.id} className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900">
                            {[c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "Unnamed"}
                          </span>
                          {!!c.is_primary && (
                            <span title="Primary contact: promoted by default" className="inline-flex items-center gap-1 rounded-full bg-[#EF6C33]/10 px-2 py-0.5 text-[9px] font-bold uppercase text-[#B84817]">
                              <Star className="h-2.5 w-2.5" /> Primary
                            </span>
                          )}
                          <VerifyBadge status={c.verification_status} />
                          {c.promoted && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
                              In Contacts
                            </span>
                          )}
                        </div>
                        {c.position && <div className="text-[11px] text-slate-500">{c.position}</div>}
                        <div className="mt-1 space-y-0.5 text-xs text-slate-700">
                          {c.email && <div className="truncate"><Mail className="inline h-3 w-3 mr-1 text-slate-400" />{c.email}</div>}
                          {c.phone && <div><Phone className="inline h-3 w-3 mr-1 text-slate-400" />{c.phone}</div>}
                          {c.linkedin_url && (
                            <div className="truncate">
                              <ExternalLink className="inline h-3 w-3 mr-1 text-slate-400" />
                              <a href={c.linkedin_url} target="_blank" rel="noreferrer" className="text-[#EF6C33] hover:underline">LinkedIn</a>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <label className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <input
                            type="checkbox"
                            checked={selected.has(c.id)}
                            onChange={() => toggleSelected(c.id)}
                            className="rounded border-slate-300"
                          />
                          Include
                        </label>
                        <button
                          type="button"
                          disabled={!!busy || c.promoted || locked}
                          onClick={() => promote([c.id], false)}
                          title={locked ? "Locked until the invoice for this run is paid." : "Move just this person to your contacts"}
                          className="rounded-md border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {c.promoted ? "In your contacts" : busy === `promote-${c.id}` ? "Moving…" : "Move to contacts"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {(lead.contacts || []).length > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                  <span className="text-xs text-slate-600">
                    {selected.size} selected: {selected.size === 1 ? "1 contact" : `${selected.size} contacts`} of your quota.
                  </span>
                  <button
                    type="button"
                    disabled={!!busy || selected.size === 0 || locked}
                    onClick={() => promote([...selected], true)}
                    className="rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D85F2A] disabled:opacity-50"
                  >
                    {busy === "promote" ? "Moving…" : "Move the business + selected to contacts"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Notes ────────────────────────────────────────────────── */}
          {tab === "notes" && lead && (
            <div className="space-y-3">
              <div>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Called, talked to the owner, follow up in 7 days…"
                  rows={3}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    Follow up in
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={followUpDays}
                      onChange={(e) => setFollowUpDays(e.target.value)}
                      placeholder="—"
                      className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                    />
                    days
                    <span className="text-slate-400">(or just say so in the note)</span>
                  </label>
                  <button
                    onClick={addNote}
                    disabled={!!busy || !newNote.trim()}
                    className="text-xs px-3 py-1 rounded bg-[#EF6C33] text-white disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> {busy === "note" ? "Adding…" : "Add note"}
                  </button>
                </div>
              </div>
              {(lead.notes || []).length > 0 ? (
                <ul className="space-y-2">
                  {lead.notes.map((n) => (
                    <li key={n.id} className="rounded bg-slate-50 border border-slate-200 p-2.5">
                      <div className="text-xs text-slate-700 whitespace-pre-wrap">{n.content}</div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {[actorLabel(n.created_by_organization, n.author), new Date(n.created_at).toLocaleString()].filter(Boolean).join(" · ")}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-slate-500 italic">No notes yet.</div>
              )}
            </div>
          )}

          {/* ── Activity ─────────────────────────────────────────────── */}
          {tab === "activity" && lead && (
            <div>
              {(lead.activity || []).length === 0 ? (
                <div className="text-sm text-slate-500 italic">
                  Nothing yet. Notes, promotions, lifecycle changes and emails to this business land here.
                </div>
              ) : (
                <ul className="space-y-2">
                  {lead.activity.map((a) => (
                    <li key={a.id} className="flex items-start gap-3 border-l-2 border-slate-200 pl-3 py-1">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-slate-900">{activityLabel(a.activity_type)}</div>
                        <div className="text-[11px] text-slate-600">{a.summary}</div>
                        {activityActorLabel(a) && <div className="text-[10px] text-slate-400" data-activity-actor>{activityActorLabel(a)}</div>}
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
                        {new Date(a.occurred_at).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* ── Conversation ─────────────────────────────────────────── */}
          {tab === "conversation" && lead && (
            <LeadChatPanel leadId={lead.id} onChanged={() => { void load(); onChanged?.(); }} />
          )}

          {/* ── Responder ────────────────────────────────────────────── */}
          {tab === "textscalls" && lead && (
            <LeadTextsCallsPanel leadId={lead.id} onChanged={onChanged} />
          )}

          {tab === "responder" && lead && (
            <LeadResponderPanel leadId={lead.id} onChanged={onChanged} />
          )}

          {/* ── Actions ──────────────────────────────────────────────── */}
          {tab === "actions" && lead && (
            <div className="space-y-4">
              {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 ring-1 ring-emerald-200" data-lead-modal-notice>{notice}</p>}
              <ActionRow
                title="Move to contacts"
                body="Moves them from your Lead Inbox to your contacts, with their lifecycle status: the people you picked on the Contacts tab, and their business when it is one. In your Lead Inbox they count toward its room; in your contacts, toward your contact plan."
              >
                <button
                  type="button"
                  disabled={!!busy || locked}
                  onClick={() => promote(selected.size ? [...selected] : null, true)}
                  className="rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D85F2A] disabled:opacity-50"
                >
                  {busy === "promote" ? "Moving…" : lead.contact_id ? "Move more people" : "Move to contacts"}
                </button>
              </ActionRow>

              <ActionRow title="Modify lifecycle" body="Where they are in your customer lifecycle (SPARK, Settings, Customer lifecycle). Only the lifecycle status changes: they stay where they are.">
                <div className="flex flex-wrap gap-1.5">
                  {ladder.map((st) => {
                    const current = leadStageOf(lead.lifecycle_stage) === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={!!busy || current}
                        onClick={() => changeLifecycle(st)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors disabled:opacity-100 ${
                          current ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                        data-modal-set-stage={st}
                      >
                        {stageLabel(st)}
                      </button>
                    );
                  })}
                </div>
              </ActionRow>

              <ActionRow
                title="Block email domain"
                body="Blocks this business from every future search and every outbound send. Use it for competitors and for anyone who asks not to be contacted."
              >
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={suppress}
                  className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  {busy === "suppress" ? "Blocking…" : "Block email domain"}
                </button>
              </ActionRow>

              {spamSubmissionId && websiteSpam.ready && (
                <ActionRow title={LEAD_SPAM_TITLE} body={LEAD_SPAM_BODY}>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={markSpam}
                    data-lead-mark-spam
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                  >
                    {busy === "spam" ? "Marking…" : LEAD_SPAM_TITLE}
                  </button>
                </ActionRow>
              )}

              <ActionRow
                title="Dismiss"
                body="Takes it out of your inbox without blocking the business. Frees up inbox space."
              >
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={dismiss}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {busy === "dismiss" ? "Dismissing…" : "Dismiss"}
                </button>
              </ActionRow>
            </div>
          )}
        </div>
      </div>
      <ConfirmDialog ask={ask} product="spark" onClose={() => setAsk(null)} z={70} />
      {lead && (
        <MoveToContactsDialog
          open={!!moveAsk}
          leads={[{ id: lead.id, lifecycle_stage: lead.lifecycle_stage, contact_id: lead.contact_id, name }]}
          onClose={() => setMoveAsk(null)}
          onChoose={(stage) => moveNow(moveAsk?.ids ?? null, moveAsk?.createAccount ?? true, stage)}
          onMoved={(sentence) => { setMoveAsk(null); setNotice(sentence); }}
        />
      )}
    </IadmModal>
  );
}

function Field({ icon: Icon, label, children }: { icon?: typeof Building2; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="text-[9px] uppercase tracking-wide text-slate-500 font-semibold">{label}</div>
      <div className="text-sm text-slate-800 break-words">
        {Icon && <Icon className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5 text-slate-400" />}
        {children}
      </div>
    </div>
  );
}

function ActionRow({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-md">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <div className="text-xs text-slate-600 mt-0.5">{body}</div>
        </div>
        <div className="flex-shrink-0">{children}</div>
      </div>
    </div>
  );
}

function VerifyBadge({ status }: { status: string | null }) {
  if (status === "promoted" || status === "valid") {
    return (
      <span title="Verified: passed the SMTP probe and domain freshness check." className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
        <ShieldCheck className="h-2.5 w-2.5" /> Verified
      </span>
    );
  }
  if (status === "suppressed" || status === "invalid") {
    return (
      <span title="Failed verification." className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-bold uppercase text-rose-700">
        <ShieldX className="h-2.5 w-2.5" /> Failed
      </span>
    );
  }
  if (!status) return null;
  return (
    <span title="Not confirmed either way." className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-800">
      <ShieldAlert className="h-2.5 w-2.5" /> Unverified
    </span>
  );
}


const ACTIVITY_LABELS: Record<string, string> = {
  note_added: "Note added",
  follow_up_scheduled: "Follow-up scheduled",
  lifecycle_changed: "Lifecycle changed",
  lifecycle_stage_changed: "Lifecycle status changed",
  moved_back_to_lead_inbox: "Back in your Lead Inbox",
  promoted: "Promoted to Contacts",
  contact_promoted: "Contact promoted",
  suppressed: "Domain suppressed",
  dismissed: "Dismissed",
  moved_to_contacts: "Moved to your contacts",
  removed_from_inbox: "Removed from the inbox",
  email_sent: "Email sent",
  // 2 Oct 2026 — every score and re-score says why, in one sentence.
  found: "Found by a search",
  scored: "Scored",
  rescored: "Re-scored",
};
function activityLabel(key: string): string {
  return ACTIVITY_LABELS[key] || titleCase(key.replace(/_/g, " "));
}
function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default SparkLeadModal;
