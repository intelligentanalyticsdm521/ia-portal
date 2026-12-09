// SparkCampaignComposerModal — F-90.
//
// Replaces the dead "Create Campaign" button on SparkCampaignsPage. Two-step
// modal: pick channel (Email Basic / Email Studio / SMS, 22 Oct 2026), then
// compose. Email Basic is the quick text editor on every plan; Email Studio is
// the designed email (the Design Builder's email mode), Pro and up by the
// catalog's spark_email_studio; a plan without it sees what it is and where to
// get it, never an error. Saves as draft via
// POST /api/v1/campaigns so the user can refine + send later from the
// campaigns list. Matches the modal-driven creation pattern: one entry
// point, no navigation between pages to start a new campaign.
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Mail, MessageSquare, ArrowRight, ArrowLeft, Sparkles, Trash2, Palette, Lock } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { IadmModal, IadmButton } from "../IadmModal";
// "Delete draft?" asks in the app's own window (BASE-10's Campaigns part, design
// decisions 28 Nov 2026), not a hand-built overlay.
import { ConfirmDialog } from "../ConfirmDialog";
import { MergeTagPicker, useMergeTagAutoComplete } from "./MergeTagPicker";
import { MergeTagHint } from "./MergeTagHint";
import { SparkSuggestionsPanel } from "./SparkSuggestionsPanel";
import { SparkBodyEditor } from "./SparkBodyEditor";
import { CTAEditorBlock, ctaToBlock, autoContrastColor, type CTAValue } from "./CTAEditorBlock";
// §7, campaigns: "keep the composer as the quick write-and-send mode … add ONE
// button, Design this in the builder, which opens the same email canvas as the
// newsletter and hands the result back as the campaign body. NO SECOND
// BUILDER." This is that one button and nothing else.
// Email Studio (22 Oct 2026): the designed email, from the one Design Builder.
import { EmailStudio } from "../../design/ui/EmailStudio";
import { readStudioDesign } from "../../design/email/finish";
import { isOldBuilderEmail } from "../../design/email/fromBuilderEmail";
// The designed body previewed light, with sample values in its merge tags (as the builder shows it).
import { inboxPreview } from "../../design/email/inboxPreview";
// THE brand kit — one fetch for the whole shell, shared with every other
// builder on screen and live the moment Brand Identity saves. This surface
// used to fetch brandColor/Secondary/Accent from oliver /settings for itself
// (BUILDER_PLATFORM_SCOPE_2026-09-15 §2, step 0).
import { useBrandKit } from "../../brand/BrandKitProvider";
import type { BrandKit } from "../../lib/brandKit";
import { PRODUCT_COLORS } from "../../config/productTheme";
// 23 Oct 2026 (Brandon): the AI Writer is in the composer, not a page of its own.
import { AiWriteAssist } from "./AiWriteAssist";
import { SparkCampaignSentPanel } from "./SparkCampaignSentPanel";
import { SparkCampaignStatusStrip } from "./SparkCampaignWindow";
import { textToParagraphs } from "../../lib/aiWriter";
import { BRAND } from "../../config/brand";
// Item 5.6 (MOCKUP_EMAIL_SENDING_LIMITS screens 2 and 3): the Send button knows when the
// business's marketing is paused, and a send bigger than what is left offers its two ways on.
import { useSendingHealth, forgetSendingHealth } from "../../hooks/useSendingHealth";
import { isPaused, isSendCapError, tomorrowSameTime } from "../../lib/emailSending";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  AB_AUTO_FINISH_OFF, abFinishPlanLine, abFinishStatus, abSplitChoices, abSplitLabel, smallListWarning,
  type AbAutoFinishConfig,
} from "../../lib/abAutoFinish";
import { planLimitFromError, type PlanLimit } from "../../lib/planLimit";
import { PlanLimitBox } from "../planLimit/PlanLimit";
import { useTextEntry } from "../../lib/textEntry";
import {
  ALL_CUSTOMERS_FILTERS, ALL_CUSTOMERS_NAME, ALL_CUSTOMERS_VALUE, allCustomersOptionLabel, allCustomersSendQuestion,
  allCustomersWords, groupRecipientLists, isAllCustomersSegment,
} from "../../lib/campaignAudience";

const SPARK_COLOR = PRODUCT_COLORS.spark;

/** lumen.campaign_ab_test, as GET /api/v1/ab-tests returns it. */
interface AbTestRow {
  id: number;
  name: string;
  variant_a_campaign_id: number;
  variant_b_campaign_id: number;
  split_pct: number;
  winner_metric: string;
  status: "draft" | "running" | "completed" | string;
  winner_variant: string | null;
  /** Finish by itself (migration 319; absent while the server's switch is off). */
  auto_finish?: boolean | number | null;
  decision_hours?: number | null;
  finish_state?: string | null;
  finish_note?: string | null;
}
type AbMetric = "open_rate" | "click_rate";
/** The test group's share of the list: 100 = everyone, half and half; less = a test group, then the winner goes to the rest. */
type AbSplit = number;

function abStateSentence(t: AbTestRow): string {
  if (t.finish_note) return t.finish_note;
  if (t.status === "completed") return `The test is finished. Winner: ${t.winner_variant || "not recorded"}.`;
  if (t.status === "running") return "The test is on. Send or schedule to start it.";
  return "The test is a draft and will not send until it is started.";
}

// Render a CTAValue into the inline HTML that gets appended to the email
// body. Mirrors the LUMEN-API emailBuilder button block output so the
// editor preview + the inbox preview stay visually consistent.
// `kit` is threaded in rather than read from a hook: this is a pure string
// builder, and the colour it bakes into the saved body must be the BUSINESS's
// accent. It used to fall back to Intelligent Analytics' navy
// (BUILDER_PLATFORM_SCOPE_2026-09-15 §2, step 0).
function ctaValueToHtml(v: CTAValue, kit: BrandKit): string {
  const block = ctaToBlock(v, kit) as Record<string, unknown>;
  if (block.type === "paragraph") {
    const align = (v.align || "center") as string;
    return `<p style="text-align:${align};">${block.html as string}</p>`;
  }
  const align = (v.align || "center") as string;
  const justify = align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";
  const radius = v.borderRadius ?? 6;
  const width = v.width || "fit";
  const bg = v.buttonColor || kit.colours.accent;
  const color = v.textColor || autoContrastColor(bg, kit);
  const label = (v.label || "Click here")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const url = (v.url || "#").replace(/"/g, "&quot;");
  return (
    `<p style="display:flex;justify-content:${justify};">`
    + `<a href="${url}" style="display:inline-block;`
    + `background:${bg};color:${color};padding:12px 24px;`
    + `border-radius:${radius}px;font-weight:600;font-size:16px;`
    + `text-decoration:none;text-align:center;`
    + (width === "full" ? "width:100%;" : "")
    + `">${label}</a></p>`
  );
}

interface Sender {
  id: number;
  display_name: string | null;
  effective_display_name?: string | null;
  email_address: string;
  reply_to_override: string | null;
  is_default: boolean;
  // 2026-06-24 — true for the IA shared defaults (noreply/welcome/support/
  // hello/notifications @ ia-dm.com) that the backend UNIONs into every
  // tenant's GET /senders response. Used here to label the option as
  // "(IA shared)" so the user understands they're sending from the
  // platform domain, not their own branded one.
  is_system?: boolean;
  // local_part is returned by GET /senders — needed so we can find the
  // canonical IA `noreply` fallback when no tenant-owned default exists.
  local_part?: string;
}

interface Signature {
  id: number;
  name: string;
  body_html: string | null;
  body_text: string | null;
  is_default: boolean;
}

type Channel = "email" | "sms";
/** Which email: the quick text editor or the designed one. Both are channel "email" on the campaign row. */
type EmailMode = "basic" | "studio";
type Step = "channel" | "compose";
// Inner tab inside the "compose" step. "Compose" is the existing form;
// "suggestions" is the F-CS.2 IL panel.
type ComposeTab = "compose" | "suggestions";

interface List { id: number; name: string; contact_count?: number; created_at?: string | null }

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called after a successful create so the parent can refresh + (optionally) open the draft. */
  onCreated?: (campaignId: number) => void;
  /** A draft was deleted: the list can drop its row at once instead of showing it until it reads again. */
  onDeleted?: (campaignId: number) => void;
  /**
   * When set, the modal opens in EDIT mode: skips the channel picker, fetches
   * GET /campaigns/:id, prefills the form, and saves with PUT instead of
   * POST. Sending a draft is allowed via the Send button. Backend already
   * supports GET/PUT/POST-send (campaigns.js routes 249/284/372); the modal
   * just wasn't wired for re-open until now (Brandon flagged 2026-06-20:
   * "I can see my test campaign in draft… but I can't open it to edit it
   * and make it active or see the suggestions").
   */
  editCampaignId?: number | null;
  /**
   * Optional contact context. When set, the IL Suggestions tab filters to
   * suggestions for this specific contact (e.g. opened from a contact card).
   * Otherwise the tab lists all open tenant-level suggestions.
   */
  contactId?: number | null;
  /**
   * SP-5 — when opened fresh (not edit mode) with a preset list, seed the
   * recipient list so a "Send" click from the Lists page lands in the
   * composer already targeting that list. Ignored in edit mode (the loaded
   * campaign's own recipient_list_id wins).
   */
  presetListId?: number | null;
}

export function SparkCampaignComposerModal({ open, onClose, onCreated, onDeleted, editCampaignId = null, contactId = null, presetListId = null }: Props) {
  const { get, post, put, del, ready } = useSparkApi() as {
    get: <T>(p: string) => Promise<T>;
    post: <T>(p: string, body?: unknown) => Promise<T>;
    put: <T>(p: string, body: unknown) => Promise<T>;
    del: <T>(p: string) => Promise<T>;
    ready: boolean;
  };

  // F-CS.2 — the IL Suggestions tab is the catalog row spark_campaign_suggest
  // (2026-10-11: the one feature list). It used to compare the SPARK tier from
  // /api/v1/usage against "pro"/"business" here and let the platform owner's
  // id through by name; the catalog answer covers both (platform-api answers
  // the platform owner as owning every product). While the answer is not in
  // yet the tab stays hidden, so it never flashes for a plan without it.
  const featureGate = useFeatureGate();
  const suggestionsAllowed = featureGate.ready && featureGate.allows("spark_campaign_suggest");
  // Email Studio is spark_email_studio (Pro and up). Locked only on a DECIDED no.
  const studioLocked = featureGate.ready && featureGate.locked("spark_email_studio");
  const studioNeeds = featureGate.needs("spark_email_studio");
  const [emailMode, setEmailMode] = useState<EmailMode>("basic");
  const [studioOpen, setStudioOpen] = useState(false);
  /** The checks' summary from the last "Use this email". */
  const [studioNote, setStudioNote] = useState<string | null>(null);
  // Leaving a design asks beside its button (no browser pop-up, 2 Nov 2026): 'basic' = Use Email Basic instead, 'plain' = Start over as plain text.
  const [askDrop, setAskDrop] = useState<null | "basic" | "plain">(null);
  /** The plan does not have Email Studio: what it is and where to get it. */
  const [studioUpsell, setStudioUpsell] = useState(false);

  const [step, setStep] = useState<Step>("channel");
  const [channel, setChannel] = useState<Channel | null>(null);
  const [composeTab, setComposeTab] = useState<ComposeTab>("compose");
  const [hasSuggestions, setHasSuggestions] = useState(false);
  // Show the tab if (a) tier qualifies AND (b) there are open suggestions
  // OR a contact context was passed in (so the user can ALWAYS see the empty
  // state when they explicitly opened the composer in a contact's context).
  const showSuggestionsTab = suggestionsAllowed && (hasSuggestions || !!contactId);

  // Form state
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  // How the words arrived (typed or pasted), sent with each save (lib/textEntry.ts; Terms "IDA Learning").
  const textEntry = useTextEntry();
  useEffect(() => { if (open) textEntry.reset(); }, [open, textEntry]);
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [contentText, setContentText] = useState("");
  const [contentSms, setContentSms] = useState("");
  const [listId, setListId] = useState<number | "">("");
  // 8 Dec 2026 (Brandon, Q9): the "All customers" choice. It is the saved segment named ALL_CUSTOMERS_NAME;
  // the count is read before anything is sent.
  const [allCustomers, setAllCustomers] = useState(false);
  const [allSegId, setAllSegId] = useState<number | null>(null);
  const [allCount, setAllCount] = useState<number | null>(null);
  // Campaign Composer v1.1 picker fields (locked 2026-06-24). When the user
  // selects a sender, fromName + fromEmail mirror that row (read-only for
  // backward compat with the legacy free-text columns).
  const [senderId, setSenderId] = useState<number | "">("");
  const [signatureId, setSignatureId] = useState<number | "">("");

  // Lookups
  const [lists, setLists] = useState<List[]>([]);
  // Smart audience first, your own lists, then ARGUS's dated lists (the newest of each name; Codex SPARK r2, 9 Dec 2026).
  const recipientGroups = useMemo(() => groupRecipientLists(lists, listId), [lists, listId]);
  const [senders, setSenders] = useState<Sender[]>([]);
  const [signatures, setSignatures] = useState<Signature[]>([]);

  // CTA editor — opened from the SparkBodyEditor toolbar. On save, the
  // rendered CTA HTML is appended to contentHtml; SparkBodyEditor's
  // setContent useEffect picks up the change and re-renders the editor.
  /**
   * The builder, open over the composer.
   *
   * The composer stays exactly what it was — the quick "write and send" mode.
   * This opens the SAME canvas the Newsletter Studio uses, pre-filled with
   * whatever is already typed here, and hands back the rendered HTML and the
   * model. There is one email builder on the platform.
   */
  /** The model, so re-opening the builder carries on rather than starting again. */
  const [documentJson, setDocumentJson] = useState<unknown>(null);
  const [ctaOpen, setCtaOpen] = useState(false);
  const [ctaValue, setCtaValue] = useState<CTAValue>({
    type: "button",
    label: "",
    url: "",
    align: "center",
    width: "fit",
    borderRadius: 6,
  });
  // The three chips on the CTA editor, straight off the kit. No local fetch,
  // no undefined-means-no-brand branch: the kit is always a complete palette.
  const { kit } = useBrandKit();
  const brandColors = {
    primary: kit.colours.primary,
    secondary: kit.colours.secondary,
    accent: kit.colours.accent,
  };

  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The send-limit refusal (screen 3): LUMEN's sentence, shown with Schedule for tomorrow
  // and Pick a smaller list. Cleared by either button or the next send.
  const [sendCap, setSendCap] = useState<string | null>(null);
  const listRef = useRef<HTMLSelectElement | null>(null);
  const { health: sendingHealth } = useSendingHealth();
  // A send past the month's emails (3.9 plan limits, Question 12): the red box with the way up.
  const [sendLimit, setSendLimit] = useState<PlanLimit | null>(null);
  /** Draft delete — confirm overlay open, and the request in flight. */
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Edit mode: the existing campaign row. Status drives what actions are
  // allowed (only 'draft' can be edited or sent; sent/sending/failed render
  // a read-only summary so the user can see what was queued without
  // clobbering it).
  const [editStatus, setEditStatus] = useState<string | null>(null);
  // Saving a NEW campaign used to close the composer, so Schedule and Send now
  // — both gated on edit mode — could not be reached without finding the draft
  // in the list and reopening it. Founder 2026-08-19: "I still don't see an
  // actual scheduler from the campaign builder. It's still just save draft."
  //
  // Creating one now promotes this composer into edit mode in place, so the
  // buttons appear the moment the draft exists. The load effect below stays
  // keyed on the PROP, so promotion never triggers a refetch of what is
  // already on screen.
  const [createdId, setCreatedId] = useState<number | null>(null);
  // A/B test the subject line, inside the campaign (Brandon 13 Oct: "build a
  // New Lead campaign > Email > A/B test > Email A, Email B"). Under the hood
  // it is still two campaigns joined by lumen.campaign_ab_test: this campaign
  // is A, a copy with Subject B is B, and the test is created already running.
  const [abOn, setAbOn] = useState(false);
  const [subjectB, setSubjectB] = useState("");
  const [abMetric, setAbMetric] = useState<AbMetric>("click_rate");
  const [abSplit, setAbSplit] = useState<AbSplit>(100);
  // Finish by itself (6.6): the server's switch, the owner's choices, and whether the
  // small-list warning was set aside with "Test anyway". Off = this block looks as before.
  const [abCfg, setAbCfg] = useState<AbAutoFinishConfig>(AB_AUTO_FINISH_OFF);
  const [abAuto, setAbAuto] = useState(true);
  const [abHours, setAbHours] = useState(4);
  const [abTestAnyway, setAbTestAnyway] = useState(false);
  /** The B campaign's id once it exists. */
  // A ref, not state: Save then Send in one click must see the B id that the
  // save just made, which a state value would only show on the next render.
  const bIdRef = useRef<number | null>(null);
  /** The test row once it exists (edit mode reads it from GET /ab-tests). */
  const [abTest, setAbTestState] = useState<AbTestRow | null>(null);
  const abTestRef = useRef<AbTestRow | null>(null);
  const setAbTest = (t: AbTestRow | null) => { abTestRef.current = t; setAbTestState(t); };
  const setBCampaignId = (id: number | null) => { bIdRef.current = id; };
  /** This campaign is the B half of a test (opened directly). */
  const [isBHalf, setIsBHalf] = useState(false);
  // The composer no longer closes on save, so it has to say so itself.
  const [justSaved, setJustSaved] = useState(false);
  const effectiveCampaignId = editCampaignId ?? createdId;
  const isEditMode = !!effectiveCampaignId;

  // Refs for MergeTagPicker — used to insert tokens at the cursor position
  // of the input/textarea fields (subject + SMS body). The email body is
  // owned by SparkBodyEditor (TipTap), which has its own merge-tag inserter.
  const subjectRef = useRef<HTMLInputElement>(null);
  const smsRef = useRef<HTMLTextAreaElement>(null);
  const replyToRef = useRef<HTMLInputElement>(null);

  // "{{" keystroke triggers — opens a small floating picker under each
  // input. The toolbar Insert button still works as a fallback. See
  // useMergeTagAutoComplete in MergeTagPicker.tsx. (The "From" field is a
  // sender picker, not a free-text input, so no autocomplete needed there.)
  const subjectAutoTag = useMergeTagAutoComplete({
    targetRef: subjectRef, value: subject, onChange: setSubject,
  });
  const smsAutoTag = useMergeTagAutoComplete({
    targetRef: smsRef, value: contentSms, onChange: setContentSms,
  });
  const replyToAutoTag = useMergeTagAutoComplete({
    targetRef: replyToRef, value: replyTo, onChange: setReplyTo,
  });

  // Reset state when modal opens.
  useEffect(() => {
    if (!open) return;
    // Reset baseline. Edit-mode load below will overwrite as needed.
    setStep("channel");
    setChannel(null);
    setEmailMode("basic"); setStudioOpen(false); setStudioNote(null); setStudioUpsell(false); setDocumentJson(null);
    setComposeTab("compose");
    setHasSuggestions(false);
    setCreatedId(null); setJustSaved(false);
    setName(""); setSubject(""); setFromName(""); setFromEmail(""); setReplyTo("");
    setContentHtml(""); setContentText(""); setContentSms(""); setListId(""); setAllCustomers(false); setAllCount(null);
    setSenderId(""); setSignatureId("");
    setAbOn(false); setSubjectB(""); setAbMetric("click_rate"); setAbSplit(100);
    setAbAuto(true); setAbHours(4); setAbTestAnyway(false);
    setBCampaignId(null); setAbTest(null); setIsBHalf(false);
    setEditStatus(null);
    setError(null);
    if (!ready) return;
    get<{ data: List[] }>("/api/v1/lists").then((r) => setLists(r?.data || [])).catch(() => setLists([]));
    // Do A/B tests finish by themselves on this server? Clicks become the default measure and a
    // new test starts as a 20% test group. A failed read keeps the old behavior.
    get<{ data: AbAutoFinishConfig }>("/api/v1/ab-tests/auto-finish")
      .then((r) => {
        const c = r?.data;
        if (!c?.enabled) { setAbCfg(AB_AUTO_FINISH_OFF); return; }
        setAbCfg(c);
        setAbHours(Number(c.decision_hours) || 4);
        if (!abTestRef.current) { setAbMetric(c.default_metric === "open_rate" ? "open_rate" : "click_rate"); setAbSplit(20); }
      })
      .catch(() => setAbCfg(AB_AUTO_FINISH_OFF));
    // v1.1 picker lookups. Both endpoints return { data: [...] }. If a
    // tenant hasn't set up senders yet the dropdown shows a "no senders"
    // hint pointing to Settings — but we still allow drafts so the user
    // isn't blocked while waiting on domain verification.
    get<{ data: Sender[] }>("/api/v1/senders").then((r) => {
      const list = r?.data || [];
      setSenders(list);
      // 2026-06-24 — prefill with a default. For NEW drafts, prefer the
      // tenant's own default; fall back to the IA shared `noreply`. For
      // EDIT mode, only prefill when the loaded draft has no senderId
      // (the migration-065 backfill scenario — legacy drafts saved before
      // the picker existed). We use a microtask check below in a second
      // useEffect, but for the no-prior-sender new-draft path this inline
      // pick is enough.
      if (!editCampaignId && list.length > 0) {
        const def =
          list.find((s) => !s.is_system && s.is_default) ||  // tenant-owned default
          list.find((s) => s.is_system && s.local_part === "noreply") || // IA noreply
          list.find((s) => s.is_default) ||                  // any default
          list[0];                                            // first row
        if (def) {
          setSenderId(def.id);
          setFromName(def.effective_display_name || def.display_name || "");
          setFromEmail(def.email_address || "");
          if (def.reply_to_override) setReplyTo(def.reply_to_override);
        }
      }
    }).catch(() => setSenders([]));
    get<{ data: Signature[] }>("/api/v1/signatures").then((r) => {
      const list = r?.data || [];
      setSignatures(list);
      if (!editCampaignId) {
        const def = list.find((s) => s.is_default);
        if (def) setSignatureId(def.id);
      }
    }).catch(() => setSignatures([]));

    // F-CS.2 — suggestion-count probe (the plan half is the catalog answer
    // above). Fetched in parallel with the lists so opening the modal stays
    // snappy; if it fails, the tab silently stays hidden.
    const suggestionsPath = contactId
      ? `/api/v1/il/suggestions?contact_id=${contactId}&limit=1`
      : "/api/v1/il/suggestions?limit=1";
    get<{ data: Array<{ suggestion_id: number }> }>(suggestionsPath)
      .then((r) => setHasSuggestions((r?.data?.length || 0) > 0))
      .catch(() => setHasSuggestions(false));

    // Edit mode: GET /campaigns/:id, prefill, skip the channel picker.
    if (editCampaignId) {
      get<{ data: any }>(`/api/v1/campaigns/${editCampaignId}`)
        .then((r) => {
          const c = r?.data;
          if (!c) {
            setError("Couldn't load this campaign.");
            return;
          }
          const t = c.type as Channel;
          setChannel(t);
          setStep("compose");
          setName(c.name || "");
          setSubject(c.subject || "");
          setFromName(c.from_name || "");
          setFromEmail(c.from_email || "");
          setReplyTo(c.reply_to || "");
          setContentHtml(c.content_html || "");
          setContentText(c.content_text || "");
          setContentSms(c.content_sms || "");
          // Migration 184. A campaign whose body was BUILT opens showing the
          // designed version rather than dropping it into a rich-text box that
          // would flatten it on the first keystroke.
          setDocumentJson((c as { document_json?: unknown }).document_json || null);
          // A campaign designed in Email Studio, or in the older email builder
          // (retired 11 Nov 2026), opens in Email Studio's compose view; the
          // older one is converted when Email Studio opens it (openStoredEmail).
          const dj = (c as { document_json?: unknown }).document_json;
          if (t === "email" && (readStudioDesign(dj) || isOldBuilderEmail(dj))) setEmailMode("studio");
          setListId(c.recipient_list_id ?? "");
          if (c.recipient_segment_id) {
            get<{ data: Array<{ id: number; name: string }> }>("/api/v1/segments")
              .then((sg) => {
                const mine = (sg?.data || []).find((x) => x.id === c.recipient_segment_id);
                if (mine && isAllCustomersSegment(mine)) { setAllSegId(mine.id); setAllCustomers(true); }
              })
              .catch(() => { /* the segment shows as no list picked */ });
          }
          setSenderId(c.sender_address_id ?? "");
          setSignatureId(c.signature_id ?? "");
          setEditStatus(c.status || null);
        })
        .catch((err) => setError(String((err as Error)?.message || err)));
      // Is this campaign half of an A/B test? Then the switch is on, with the
      // pair's subjects and the test's state.
      get<{ data: AbTestRow[] }>("/api/v1/ab-tests")
        .then(async (r) => {
          const t = (r?.data || []).find((x) =>
            Number(x.variant_a_campaign_id) === Number(editCampaignId)
            || Number(x.variant_b_campaign_id) === Number(editCampaignId));
          if (!t) return;
          setAbTest(t);
          setAbOn(true);
          setAbMetric(t.winner_metric === "open_rate" ? "open_rate" : "click_rate");
          setAbSplit(Number(t.split_pct) >= 100 ? 100 : Number(t.split_pct) || 40);
          setAbAuto(t.auto_finish === true || t.auto_finish === 1);
          if (t.decision_hours) setAbHours(Number(t.decision_hours));
          if (Number(t.variant_a_campaign_id) === Number(editCampaignId)) {
            setBCampaignId(Number(t.variant_b_campaign_id));
            const b = await get<{ data: { subject?: string | null } }>(`/api/v1/campaigns/${t.variant_b_campaign_id}`).catch(() => null);
            setSubjectB(b?.data?.subject || "");
          } else {
            setIsBHalf(true);
          }
        })
        .catch(() => { /* no test info: the campaign still edits as a single email */ });
    } else if (presetListId != null) {
      // SP-5 — opened from the Lists page "Send" action → preselect that list
      // as the campaign's recipient target. The user still picks the channel.
      setListId(presetListId);
    }
  }, [open, ready, get, editCampaignId, contactId, presetListId]);

  // Edit-mode back-fill: if the loaded draft was saved before the picker
  // had any senders to choose from (the migration-065 root-cause case), it
  // has senderId="" and from_email=NULL. As soon as the senders list
  // arrives, auto-pick a default so the user can save+send the existing
  // draft without re-opening it. Runs only in edit mode; the new-draft
  // path handles this inline in the senders fetch above.
  useEffect(() => {
    if (!open || !isEditMode) return;
    if (senders.length === 0) return;
    if (senderId !== "" && senderId != null) return;
    const def =
      senders.find((s) => !s.is_system && s.is_default) ||
      senders.find((s) => s.is_system && s.local_part === "noreply") ||
      senders.find((s) => s.is_default) ||
      senders[0];
    if (def) {
      setSenderId(def.id);
      if (!fromName) setFromName(def.effective_display_name || def.display_name || "");
      if (!fromEmail) setFromEmail(def.email_address || "");
      if (!replyTo && def.reply_to_override) setReplyTo(def.reply_to_override);
    }
  }, [open, isEditMode, senders, senderId, fromName, fromEmail, replyTo]);

  // Esc + click-outside close handled by IadmModal.

  const canSave = useCallback(() => {
    if (!name.trim() || !channel) return false;
    if (channel === "email" && !subject.trim() && !contentHtml.trim()) return false;
    if (channel === "sms" && !contentSms.trim()) return false;
    if (channel === "email" && abOn && !isBHalf && (!subject.trim() || !subjectB.trim())) return false;
    // 2026-06-24 — block save on email campaigns that have NO sender wired.
    // Previously the modal happily saved drafts with sender_address_id=null
    // (the "save fails" / "draft can't send" bug Brandon hit). The IA
    // shared defaults seeded by migration 065 mean senders[] is never
    // empty in practice; this guard catches the edge case where the
    // /senders fetch failed and the user is about to make an unsendable
    // draft. SMS doesn't have a From-address concept here — skip the
    // check on that channel.
    if (channel === "email" && senders.length > 0 && (senderId === "" || senderId == null)) {
      return false;
    }
    // Q9: All customers needs its saved segment found first (a moment after it is picked).
    if (allCustomers && !allSegId) return false;
    return true;
  }, [name, channel, subject, contentHtml, contentSms, senders.length, senderId, abOn, isBHalf, subjectB, allCustomers, allSegId]);

  // Q9: choosing All customers finds (or makes, once) its saved segment and reads how many people
  // will get the email, so the count is on screen before anything is sent.
  useEffect(() => {
    if (!allCustomers || !ready) return;
    let live = true;
    setAllCount(null);
    (async () => {
      try {
        const pv = await post<{ meta?: { total?: number } }>("/api/v1/segments/preview", { filters: ALL_CUSTOMERS_FILTERS });
        if (live) setAllCount(Number(pv?.meta?.total ?? 0));
        if (allSegId) return;
        const sg = await get<{ data: Array<{ id: number; name: string }> }>("/api/v1/segments");
        const found = (sg?.data || []).find((x) => isAllCustomersSegment(x));
        if (found) { if (live) setAllSegId(found.id); return; }
        const made = await post<{ data?: { id?: number } }>("/api/v1/segments", { name: ALL_CUSTOMERS_NAME, filters: ALL_CUSTOMERS_FILTERS });
        if (live && made?.data?.id) setAllSegId(made.data.id);
      } catch (e) {
        if (live) { setAllCount(null); setError(`Could not count your customers: ${String((e as Error)?.message || e)}`); }
      }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allCustomers, ready]);

  function buildPayload(): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      name: name.trim(),
      type: channel,
      recipient_list_id: listId === "" ? null : listId,
    };
    // Q9: All customers is a saved segment; picking a list clears it again.
    if (allCustomers && allSegId) payload.recipient_segment_id = allSegId;
    else if (listId !== "") payload.recipient_segment_id = null;
    if (channel === "email") {
      payload.subject = subject.trim() || null;
      // Send BOTH the picker IDs (v1.1) and the legacy free-text columns
      // (v1.0). When senderId is set, fromName/fromEmail mirror the picker
      // row — this gives backwards-compat for any downstream consumer that
      // still reads the flat columns (welcome-email worker, older drafts).
      payload.from_name = fromName.trim() || null;
      payload.from_email = fromEmail.trim() || null;
      payload.reply_to = replyTo.trim() || null;
      payload.sender_address_id = senderId === "" ? null : senderId;
      payload.signature_id = signatureId === "" ? null : signatureId;
      payload.content_html = contentHtml || null;
      payload.content_text = contentText || null;
      // The MODEL, so re-opening this campaign opens the builder on what was
      // built rather than on the rendered HTML (migration 184). Null for a body
      // typed straight into the composer, which stays a supported way to send.
      payload.document_json = documentJson || null;
      const typedOrPasted = textEntry.read();
      if (typedOrPasted) payload.text_entry = typedOrPasted;
    } else {
      payload.content_sms = contentSms || null;
    }
    return payload;
  }

  // Scheduling. lumen.campaign has always had scheduled_at; until 2026-08-19
  // nothing wrote it, so the only options here were "send now" or "save a draft
  // and remember to come back".
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const [scheduleMsg, setScheduleMsg] = useState<string | null>(null);

  async function scheduleSend() {
    if (!scheduleAt || !canSave()) return;
    setScheduling(true); setScheduleMsg(null); setError(null);
    try {
      // Saves first when this campaign has never been saved, so Schedule works
      // straight from a freshly composed campaign. The page is told (and closes
      // the composer) only at the end, once every half is scheduled.
      const id = await ensureSaved({ notify: false });
      if (!id) { setScheduleMsg("Could not save this campaign, so it was not scheduled."); return; }
      // datetime-local has no timezone; it is wall-clock in the user's zone.
      // new Date() reads it that way and toISOString converts to UTC, so the
      // server stores the instant the user actually meant.
      const iso = new Date(scheduleAt).toISOString();
      await post(`/api/v1/campaigns/${id}/schedule`, { scheduled_at: iso });
      // An A/B test schedules the pair: A, then B at the same time.
      const pairB = abPairB();
      if (pairB) {
        try {
          await post(`/api/v1/campaigns/${pairB}/schedule`, { scheduled_at: iso });
        } catch (e) {
          // The composer stays open so this is seen; the list reloads on close.
          setEditStatus("scheduled");
          setScheduleOpen(false);
          setError(`Campaign A was scheduled; the B half was not: ${(e as Error).message || "unknown error"}. Open the campaign and try again.`);
          return;
        }
      }
      setScheduleMsg(pairB
        ? `Both halves of the A/B test are scheduled for ${new Date(iso).toLocaleString()}.`
        : `Scheduled for ${new Date(iso).toLocaleString()}.`);
      setScheduleOpen(false);
      setJustSaved(false);
      setEditStatus("scheduled");
      onCreated?.(id);
    } catch (e) {
      setScheduleMsg((e as Error).message || "Could not schedule this campaign.");
    } finally {
      setScheduling(false);
    }
  }

  /**
   * Make the campaign exist and hold the latest edits, then hand back its id.
   *
   * Save / Schedule / Send are three things you can do with a campaign, not
   * three stages you pass through, so all three route through here and none of
   * them requires having pressed another one first. Scheduling a campaign you
   * never explicitly saved simply saves it on the way.
   *
   * PUT /campaigns/:id only accepts edits on a draft row; the backend rejects
   * anything else, which is what keeps a sent campaign from being rewritten.
   */
  async function ensureSaved(opts: { notify?: boolean } = {}): Promise<number | null> {
    const payload = buildPayload();
    let aId: number | null = null;
    if (effectiveCampaignId) {
      await put<{ data: { id: number } }>(`/api/v1/campaigns/${effectiveCampaignId}`, payload);
      aId = effectiveCampaignId;
    } else {
      const r = await post<{ data: { id: number } }>("/api/v1/campaigns", payload);
      aId = r?.data?.id ?? null;
      if (aId) {
        // Become an edit session for the row we just made, so reopening is not
        // required and a second Save updates instead of creating a duplicate.
        setCreatedId(aId);
        setEditStatus("draft");
      }
    }
    // A half-made pair throws before onCreated, because the page closes the
    // composer on onCreated and the banner saying what was saved must stay.
    if (aId && wantsAbPair()) await ensureAbPair(aId, payload);
    // Send and Schedule pass notify:false and tell the page once, after BOTH
    // halves went out. Telling it here closed the composer before a failed B
    // send or schedule could say so, and B then hid under A on the list.
    if (aId && opts.notify !== false) onCreated?.(aId);
    return aId;
  }

  /** The switch is on, on an email, and this campaign is the A half. */
  function wantsAbPair(): boolean {
    return channel === "email" && abOn && !isBHalf;
  }
  /** B's id when this campaign is the A half of a pair that exists. */
  function abPairB(): number | null {
    return wantsAbPair() && bIdRef.current ? bIdRef.current : null;
  }

  /**
   * Make B exist with the same body and Subject B, then join A and B in a
   * running test. Each failure throws one sentence that says what WAS saved,
   * and a second Save picks up where it stopped (B is reused, not duplicated).
   */
  async function ensureAbPair(aId: number, aPayload: Record<string, unknown>) {
    const bPayload = { ...aPayload, subject: subjectB.trim() || null, name: `${name.trim()} (B)` };
    let bId = bIdRef.current;
    try {
      if (bId) {
        await put(`/api/v1/campaigns/${bId}`, bPayload);
      } else {
        const r = await post<{ data: { id: number } }>("/api/v1/campaigns", bPayload);
        bId = r?.data?.id ?? null;
        if (!bId) throw new Error("The server did not return the B campaign.");
        setBCampaignId(bId);
      }
    } catch (e) {
      throw new Error(`${(e as Error).message || "Save failed."} Campaign A was saved; the B half was not. Open it and try again.`);
    }
    if (abTestRef.current) return;
    try {
      const r = await post<{ data: AbTestRow }>("/api/v1/ab-tests", {
        name: name.trim(),
        variant_a_campaign_id: aId,
        variant_b_campaign_id: bId,
        split_pct: abSplit,
        winner_metric: abMetric,
        status: "running",
        // Only said when the server offers it; the server also ignores it at 100%.
        ...(abCfg.enabled ? { auto_finish: abAuto && abSplit < 100, decision_hours: abHours } : {}),
      });
      if (r?.data) setAbTest(r.data);
    } catch (e) {
      throw new Error(`${(e as Error).message || "Save failed."} Campaigns A and B were saved, but they are not joined as an A/B test yet. Save again to try.`);
    }
  }

  async function saveDraft() {
    if (!channel || !canSave()) return;
    setSaving(true);
    setError(null);
    try {
      const id = await ensureSaved();
      // Stay open. Closing was what put Schedule and Send out of reach, so the
      // composer says it saved rather than proving it by vanishing.
      if (id) setJustSaved(true);
    } catch (err) {
      setError(String((err as Error)?.message || err));
    } finally {
      setSaving(false);
    }
  }

  // Delete a DRAFT. Drafts were previously un-removable from anywhere in the
  // UI, so every abandoned or practice campaign stayed in the list forever —
  // including the one the interactive walkthrough has you create.
  //
  // Draft-only, deliberately. A sent campaign's history feeds Campaign
  // Performance and the metric_monthly series, so deleting one would silently
  // rewrite past reporting. DELETE /campaigns/:id enforces the same rule
  // server-side (400 on any non-draft), so this isn't a UI-only guard.
  //
  // Unlike a contact, this is a HARD delete — there is no campaign trash — so
  // the confirm copy says so plainly rather than implying it's recoverable.
  async function deleteDraft() {
    if (!isEditMode || !effectiveCampaignId || editStatus !== "draft") return;
    setDeleting(true);
    setError(null);
    try {
      await del(`/api/v1/campaigns/${effectiveCampaignId}`);
      setDeleteConfirmOpen(false);
      onDeleted?.(effectiveCampaignId);
      onCreated?.(effectiveCampaignId); // parent reloads the list
      onClose();
    } catch (err) {
      // Surface it and stay put. Reporting a failed delete as success would
      // leave the row on screen with no explanation.
      setDeleteConfirmOpen(false);
      setError(String((err as Error)?.message || err));
    } finally {
      setDeleting(false);
    }
  }

  // Send a draft NOW — saves any pending edits first, then fires POST
  // /campaigns/:id/send. Only meaningful in edit mode for status='draft'.
  // The button is hidden otherwise.
  /** Put a scheduled campaign back to draft so it can be edited or re-timed. */
  async function unscheduleSend() {
    if (!effectiveCampaignId) return;
    setScheduling(true); setScheduleMsg(null); setError(null);
    try {
      await post(`/api/v1/campaigns/${effectiveCampaignId}/unschedule`, {});
      // An A/B pair was scheduled together, so it comes off together.
      // B has its own try: A is already a draft when B fails, and the screen
      // must say that rather than still showing A as scheduled.
      const pairB = abPairB();
      if (pairB) {
        try {
          await post(`/api/v1/campaigns/${pairB}/unschedule`, {});
        } catch (e) {
          setEditStatus("draft");
          setError(`Campaign A is a draft again; the B half is still scheduled: ${(e as Error).message || "unknown error"}`);
          return;
        }
      }
      setEditStatus("draft");
      setScheduleMsg("Unscheduled: this is a draft again, so you can edit or re-time it.");
      onCreated?.(effectiveCampaignId);
    } catch (e) {
      setError((e as Error).message || "Could not unschedule this campaign.");
    } finally {
      setScheduling(false);
    }
  }

  async function sendNow() {
    if (!canSave()) return;
    const pairing = wantsAbPair();
    if (!confirm(pairing
      ? (abSplit === 100
        ? "Send the A/B test now? Half the list gets Subject A and half gets Subject B."
        : `Send the A/B test now? ${abSplit / 2}% of the list gets Subject A and ${abSplit / 2}% gets Subject B; ${abCfg.enabled && abAuto ? `after ${abHours} ${abHours === 1 ? "hour" : "hours"} the winner goes to the rest on its own.` : "the rest waits for the winner."}`)
      : allCustomers ? allCustomersSendQuestion(allCount)
      : "Send this campaign now? This will go to every recipient on the list.")) return;
    setSending(true);
    setError(null);
    setSendCap(null);
    setSendLimit(null);
    try {
      // Save any pending edits first so the send uses the latest content,
      // then fire the send. Backend's POST /campaigns/:id/send accepts an
      // empty body and returns
      //   { data: { succeeded, suppressed, failed, recipients_count, status } }
      //
      // This used to read `data.sent`, which the API has never returned, so it
      // always fell back to 0 — a fully successful send reported
      // "Campaign sent — 0 delivered". The `as any` casts hid the mismatch from
      // the compiler; the response is typed properly now so the contract is
      // checked at build time.
      // Creates the campaign when it has never been saved, and otherwise
      // pushes the latest edits, so the send always uses what is on screen.
      // The page is told (and closes the composer) only after every half sent.
      const id = await ensureSaved({ notify: false });
      if (!id) { setError("Could not save this campaign, so nothing was sent."); return; }
      const r = await post<{
        data: {
          campaign_id: number;
          recipients_count: number;
          succeeded: number;
          suppressed: number;
          failed: number;
          status: string;
        };
      }>(`/api/v1/campaigns/${id}/send`, {});
      // An A/B test sends the pair: A (above), then B.
      const pairB = abPairB();
      let rb: typeof r | null = null;
      if (pairB) {
        try {
          rb = await post<typeof r>(`/api/v1/campaigns/${pairB}/send`, {});
        } catch (e) {
          // The composer stays open so this is seen; the list reloads on close.
          setEditStatus(r?.data?.status || "sent");
          setError(`Campaign A was sent; the B half was not: ${(e as Error).message || "unknown error"}. Open the campaign and try again.`);
          return;
        }
      }
      onCreated?.(id);
      onClose();

      const succeeded = (r?.data?.succeeded ?? 0) + (rb?.data?.succeeded ?? 0);
      const failed = (r?.data?.failed ?? 0) + (rb?.data?.failed ?? 0);
      const suppressed = (r?.data?.suppressed ?? 0) + (rb?.data?.suppressed ?? 0);

      // Suppressed recipients were deliberately skipped (unsubscribed or
      // previously hard-bounced). Surfacing them separately keeps the numbers
      // honest — they are neither delivered nor failed.
      const parts = [`${succeeded} delivered`];
      if (failed) parts.push(`${failed} failed`);
      if (suppressed) parts.push(`${suppressed} skipped (unsubscribed or bounced)`);
      alert(`Campaign sent: ${parts.join(", ")}.`);
    } catch (err) {
      const raw = String((err as Error)?.message || err);
      // The month's emails (3.9, plan limits Question 12): the sentence and "Move up a volume", never
      // "SPARK API 402: {...}". The rule is unchanged: the whole send waits.
      const lim = planLimitFromError(err);
      if (lim) setSendLimit(lim);
      else if (isSendCapError(raw)) {
        // Bigger than what can still go out today or this hour: nothing was sent.
        setSendCap(apiErrorMessage(err));
      } else {
        // A paused business's refusal: the banner should know at once, not in two minutes.
        if (/"error"\s*:\s*"sending_paused"/.test(raw)) forgetSendingHealth();
        setError(raw);
      }
    } finally {
      setSending(false);
    }
  }

  /** Screen 3: "Schedule for tomorrow" opens Schedule with tomorrow at this time filled in. */
  function scheduleTomorrow() {
    setSendCap(null);
    setScheduleMsg(null);
    setScheduleAt(tomorrowSameTime());
    setScheduleOpen(true);
  }

  /** Screen 3: "Pick a smaller list" takes you to the Recipients list. */
  function pickSmallerList() {
    setSendCap(null);
    setComposeTab("compose");
    window.setTimeout(() => {
      listRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      listRef.current?.focus();
    }, 0);
  }

  // Marketing email is held for this business (paused, and its email is on Amazon). SMS is not.
  const marketingPaused = channel === "email" && isPaused(sendingHealth);

  if (!open) return null;

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow={
        isEditMode
          ? `SPARK · ${editStatus === "draft" ? "EDIT DRAFT" : `CAMPAIGN · ${(editStatus || "VIEW").toUpperCase()}`}`
          : "SPARK · NEW CAMPAIGN"
      }
      title={
        step === "channel"
          ? "Pick a channel"
          : isEditMode
            ? `${name || "Untitled"} · ${channel === "email" && emailMode === "studio" ? "EMAIL STUDIO" : channel === "email" ? "EMAIL BASIC" : channel?.toUpperCase()}`
            : `Compose · ${channel === "email" && emailMode === "studio" ? "EMAIL STUDIO" : channel === "email" ? "EMAIL BASIC" : channel?.toUpperCase()}`
      }
      subtitle={
        step === "channel"
          ? "Email Basic, Email Studio or SMS: saved as a draft you can refine"
          : isEditMode && editStatus && editStatus !== "draft"
            ? `Read-only: campaigns can only be edited while in draft. Current status: ${editStatus}.`
            : undefined
      }
      // F-107 — dynamic size: nav-sized picker on step 1, info-sized form on
      // step 2. The picker is a 2-card grid; the compose form needs the full
      // standard canvas to match every other SPARK form modal.
      size={step === "channel" ? "nav" : "info"}
      footer={
        <>
          {step === "compose" && composeTab === "compose" && !isEditMode && (
            <button
              onClick={() => setStep("channel")}
              className="mr-auto text-xs text-slate-500 hover:text-slate-700 inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3 w-3" /> Back
            </button>
          )}
          {/* Danger zone, footer-left and away from the primary actions — the
              composer has no persistent tab strip to hang a Delete tab off,
              so this is the equivalent of SparkContactModal's last-position
              Delete tab. Draft-only; never shown for a sent campaign. */}
          {step === "compose" && composeTab === "compose" && isEditMode && editStatus === "draft" && (
            <button
              type="button"
              data-tour="campaign-delete"
              onClick={() => setDeleteConfirmOpen(true)}
              disabled={saving || sending || deleting}
              className="mr-auto inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
            >
              <Trash2 className="h-3 w-3" /> Delete draft
            </button>
          )}
          <IadmButton variant="ghost" onClick={onClose}>
            {isEditMode && editStatus !== "draft" ? "Close" : "Cancel"}
          </IadmButton>
          {step === "compose" && composeTab === "compose" && (!isEditMode || editStatus === "draft") && (
            <IadmButton
              variant="accent"
              product="spark"
              data-tour="save-campaign"
              onClick={saveDraft}
              disabled={saving || sending || !canSave()}
              icon={<ArrowRight className="h-3 w-3" />}
            >
              {saving ? "Saving…" : isEditMode ? "Save changes" : "Save draft"}
            </IadmButton>
          )}
          {/* Schedule and Send used to require edit mode, which a brand-new
              campaign is not — so composing one offered only Save draft, and
              the scheduler could not be reached until you saved, closed, hunted
              the draft down in the list and reopened it. They are peers of Save
              now: each one saves on the way if it needs to. The condition
              matches Save draft exactly, so a campaign already sent still
              offers none of them. */}
          {step === "compose" && composeTab === "compose" && (!isEditMode || editStatus === "draft") && (
            <IadmButton
              variant="ghost"
              onClick={() => { setScheduleOpen((v) => !v); setScheduleMsg(null); }}
              disabled={sending || saving || scheduling || !canSave()}
            >
              {scheduleOpen ? "Cancel schedule" : "Schedule"}
            </IadmButton>
          )}
          {step === "compose" && composeTab === "compose" && (!isEditMode || editStatus === "draft") && (
            <IadmButton
              variant="accent"
              product="spark"
              onClick={sendNow}
              disabled={sending || saving || scheduling || !canSave() || marketingPaused}
              data-tour="campaign-send-now"
            >
              {sending ? "Sending…" : "Send now"}
            </IadmButton>
          )}
          {step === "compose" && composeTab === "compose" && (!isEditMode || editStatus === "draft") && marketingPaused && (
            <span className="text-xs font-medium text-rose-700" data-testid="send-paused-note">Sending is paused for this business.</span>
          )}
          {/* A scheduled campaign is not editable, but the schedule panel has
              always told people they "can unschedule any time before then" and
              there was no control that did it. The endpoint existed. */}
          {step === "compose" && isEditMode && editStatus === "scheduled" && (
            <IadmButton
              variant="ghost"
              onClick={unscheduleSend}
              disabled={scheduling}
            >
              {scheduling ? "Unscheduling…" : "Unschedule"}
            </IadmButton>
          )}
        </>
      }
    >
      <div className="contents" {...textEntry.capture}>
      <div className="relative p-5">
          {/* The composer stays open after a save now, so it has to report the
              save itself. Shown until the next edit, schedule or send. */}
          {justSaved && !scheduleOpen && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <Sparkles className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-semibold">Draft saved.</strong> Keep editing, pick a time
                with <strong className="font-semibold">Schedule</strong>, or use{" "}
                <strong className="font-semibold">Send now</strong>: it is safe to close this too.
              </span>
            </div>
          )}
          {scheduleMsg && !scheduleOpen && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              {scheduleMsg}
            </div>
          )}
          {scheduleOpen && (
            <div className="mb-4 rounded-lg border border-[#EF6C33]/40 bg-[#EF6C33]/5 p-3">
              <div className="text-sm font-medium text-slate-800">Schedule this campaign</div>
              <p className="mt-1 text-xs text-slate-600">
                It sends automatically at the time you pick. You can unschedule any time before then.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  className="rounded border border-slate-300 px-2 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={scheduleSend}
                  disabled={!scheduleAt || scheduling}
                  className="rounded bg-[#EF6C33] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {scheduling ? "Scheduling…" : "Confirm schedule"}
                </button>
                <span className="text-xs text-slate-500">Times are in your local timezone.</span>
              </div>
              {scheduleMsg && <div className="mt-2 text-xs text-slate-700">{scheduleMsg}</div>}
            </div>
          )}
          {/* Delete confirm: the shared ConfirmDialog (28 Nov 2026; it was an
              inline overlay over the modal body). A campaign has no trash to
              restore from, so the words say "permanently". */}
          <ConfirmDialog
            product="spark"
            z={80}
            busy={deleting}
            ask={deleteConfirmOpen ? {
              title: `Delete “${name || "Untitled"}”?`,
              body: "This draft is deleted permanently: there's no trash to restore it from. It was never sent, so no reporting or campaign history changes.",
              confirmLabel: "Delete draft",
              cancelLabel: "Keep it",
              confirmTour: "campaign-delete-confirm",
              onConfirm: () => { void deleteDraft(); },
            } : null}
            onClose={() => setDeleteConfirmOpen(false)}
          />
          {error && (
            <div className="mb-3 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</div>
          )}
          {sendCap && (
            <div role="alert" data-testid="send-cap-refusal" className="mb-3 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <div>{sendCap}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={scheduleTomorrow} className="rounded bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white">Schedule for tomorrow</button>
                <button type="button" onClick={pickSmallerList} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800">Pick a smaller list</button>
              </div>
            </div>
          )}
          {sendLimit && <PlanLimitBox limit={sendLimit} className="mb-3" testid="campaign-send-limit" />}

          {step === "channel" && !studioUpsell && (
            <div className="grid grid-cols-3 gap-3">
              {([
                // Brandon's words, 22 Oct 2026.
                { key: "email",  channel: "email", mode: "basic",  label: "Email Basic",  icon: Mail,          blurb: "Write quick text-based emails to reach your contacts." },
                { key: "studio", channel: "email", mode: "studio", label: "Email Studio", icon: Palette,       blurb: "Design custom, branded emails, beautifully and simply, with Email Studio." },
                { key: "sms",    channel: "sms",   mode: "basic",  label: "SMS",          icon: MessageSquare, blurb: "Short, fast, ~160 char per part." },
              ] as Array<{ key: string; channel: Channel; mode: EmailMode; label: string; icon: typeof Mail; blurb: string }>).map((c) => {
                const Icon = c.icon;
                const locked = c.key === "studio" && studioLocked;
                return (
                  <button
                    key={c.key}
                    data-tour={`campaign-channel-${c.key}`}
                    onClick={() => {
                      if (locked) { setStudioUpsell(true); return; }
                      setChannel(c.channel);
                      setEmailMode(c.mode);
                      setStep("compose");
                      // Fewer clicks: Email Studio opens straight away; the audience and sender come after.
                      if (c.key === "studio") setStudioOpen(true);
                    }}
                    className="group relative flex flex-col items-start gap-2 rounded-lg border-2 border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#EF6C33] hover:bg-[#EF6C33]/5"
                  >
                    {locked && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        <Lock className="h-3 w-3" /> {studioNeeds}
                      </span>
                    )}
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EF6C33]/10 text-[#EF6C33] group-hover:bg-[#EF6C33] group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="font-semibold text-slate-900">{c.label}</div>
                    <div className="text-xs text-slate-500 leading-snug">{c.blurb}</div>
                  </button>
                );
              })}
            </div>
          )}
          {step === "channel" && studioUpsell && (
            <div className="rounded-lg border-2 border-slate-200 bg-white p-5" data-testid="email-studio-upsell">
              <div className="flex items-center gap-2 font-semibold text-slate-900"><Lock className="h-4 w-4 text-[#EF6C33]" /> Email Studio is in {studioNeeds}</div>
              <p className="mt-2 text-sm text-slate-600">Design custom, branded emails, beautifully and simply, with Email Studio: a layout every inbox can show, your brand on it, a newsletter that goes to your website, and checks that keep it out of spam.</p>
              <p className="mt-1 text-sm text-slate-600">Your plan has Email Basic: quick text-based emails to your contacts.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href="/app/settings/plan-pricing" className="rounded bg-[#EF6C33] px-3 py-1.5 text-sm font-semibold text-white">See plans</a>
                <button type="button" onClick={() => { setStudioUpsell(false); setChannel("email"); setEmailMode("basic"); setStep("compose"); }} className="rounded border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">Write it in Email Basic</button>
                <button type="button" onClick={() => setStudioUpsell(false)} className="rounded px-3 py-1.5 text-sm text-slate-500">Back</button>
              </div>
            </div>
          )}

          {step === "compose" && channel && showSuggestionsTab && (
            <div className="mb-3 flex items-center gap-1 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setComposeTab("compose")}
                className={`-mb-px px-3 py-2 text-xs font-semibold border-b-2 ${
                  composeTab === "compose"
                    ? "border-[#EF6C33] text-[#EF6C33]"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                Compose
              </button>
              <button
                type="button"
                onClick={() => setComposeTab("suggestions")}
                className={`-mb-px inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold border-b-2 ${
                  composeTab === "suggestions"
                    ? "border-[#EF6C33] text-[#EF6C33]"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                <Sparkles className="h-3 w-3" /> Suggestions
              </button>
            </div>
          )}

          {step === "compose" && composeTab === "suggestions" && (
            <SparkSuggestionsPanel
              contactId={contactId}
              onAccepted={() => {
                // Accepting makes a journey on the one flow engine and starts
                // the contact in it, not a campaign. The panel opens that
                // journey in the builder; once it is closed there, so is this.
                onClose();
              }}
            />
          )}

          {step === "compose" && composeTab === "compose" && channel && (
            <div className="space-y-3">
              {/* What went out, for a campaign a journey or a send already used
                  (27 Oct 2026, D-CAMPAIGN-JOURNEY-VISIBILITY). Shows nothing
                  for a campaign that has never been sent. */}
              {editCampaignId && channel === "email" && <SparkCampaignSentPanel campaignId={editCampaignId} />}
              {/* Draft / Ready / Archived (27 Oct 2026, D-CAMPAIGN-SENDS-DESIGN):
                  a journey picks Ready campaigns only, so a finished draft is
                  marked Ready here. */}
              {editCampaignId && channel === "email" && <SparkCampaignStatusStrip campaignId={editCampaignId} />}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">Campaign name</label>
                <input
                  data-tour="campaign-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  placeholder={channel === "email" ? "Q3 product launch" : "Friday flash sale"}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">Recipients (list)</label>
                <select
                  ref={listRef}
                  data-tour="campaign-recipients"
                  value={allCustomers ? ALL_CUSTOMERS_VALUE : listId}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === ALL_CUSTOMERS_VALUE) { setListId(""); setAllCustomers(true); return; }
                    setAllCustomers(false);
                    setListId(v === "" ? "" : Number(v));
                  }}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm bg-white focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                >
                  <option value="">Pick a list (or leave blank for now)</option>
                  {channel === "email" && (
                    <optgroup label="Smart audiences">
                      <option value={ALL_CUSTOMERS_VALUE} data-all-customers>{allCustomersOptionLabel(allCustomers ? allCount : null)}</option>
                    </optgroup>
                  )}
                  {recipientGroups.own.length > 0 && (
                    <optgroup label="Your lists">
                      {recipientGroups.own.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}{l.contact_count != null ? ` (${l.contact_count})` : ""}</option>
                      ))}
                    </optgroup>
                  )}
                  {recipientGroups.argus.length > 0 && (
                    <optgroup label={recipientGroups.hidden > 0 ? `Made by ARGUS (newest of each, ${recipientGroups.hidden} older not shown)` : "Made by ARGUS"}>
                      {recipientGroups.argus.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}{l.contact_count != null ? ` (${l.contact_count})` : ""}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
                {allCustomers && (
                  <p className="text-[11px] text-slate-700 mt-0.5" data-all-customers-count role="status">{allCustomersWords(allCount)}</p>
                )}
                <p className="text-[11px] text-slate-500 mt-0.5">You can change recipients before sending.</p>
              </div>

              {channel === "email" && (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] uppercase font-semibold text-slate-500">{abOn && !isBHalf ? "Subject A" : "Subject"}</label>
                      <span className="flex items-center gap-1.5">
                        {!isBHalf && (
                          <AiWriteAssist kind="subject" value={subject} source={contentText} onApply={(t) => setSubject(t)} tour="campaign-ai-subject" />
                        )}
                        <MergeTagPicker targetRef={subjectRef} value={subject} onChange={setSubject} compact />
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        data-tour="campaign-subject"
                        ref={subjectRef}
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        onKeyDown={subjectAutoTag.onKeyDown}
                        placeholder="Subject line"
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                      />
                      {subjectAutoTag.menu}
                    </div>
                    <MergeTagHint texts={[subject, subjectB]} />
                    {isBHalf ? (
                      <p className="mt-2 text-[11px] text-slate-600" data-tour="campaign-ab-b-half">
                        This is the B half of an A/B test. Open Campaign A to change both subjects, schedule or send the pair.
                        {abTest ? ` ${abStateSentence(abTest)}` : ""}
                      </p>
                    ) : (
                      <div className="mt-2 rounded border border-slate-200 bg-slate-50 p-2.5" data-tour="campaign-ab">
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            role="switch"
                            aria-checked={abOn}
                            checked={abOn}
                            // A test that exists cannot be undone from here yet.
                            disabled={!!abTest || (isEditMode && editStatus !== "draft")}
                            onChange={(e) => setAbOn(e.target.checked)}
                            style={{ accentColor: SPARK_COLOR }}
                          />
                          A/B test the subject line
                        </label>
                        {abOn && (
                          <div className="mt-2 space-y-2">
                            <div>
                              <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">Subject B</label>
                              <input
                                data-tour="campaign-subject-b"
                                value={subjectB}
                                onChange={(e) => setSubjectB(e.target.value)}
                                disabled={isEditMode && editStatus !== "draft"}
                                placeholder="A different subject line to test"
                                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:outline-none"
                              />
                              <p className="text-[11px] text-slate-500 mt-0.5">Both get the same email body below.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">{abCfg.enabled ? "Winner is the email with more" : "Pick the winner by"}</label>
                                <select
                                  data-tour="campaign-ab-metric"
                                  value={abMetric}
                                  onChange={(e) => setAbMetric(e.target.value as AbMetric)}
                                  disabled={!!abTest}
                                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm"
                                >
                                  <option value="click_rate">Clicks (recommended)</option>
                                  <option value="open_rate">Opens (Apple Mail inflates opens)</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">{abCfg.enabled ? "Test group (the rest wait for the winner)" : "Who gets the test"}</label>
                                <select
                                  data-tour="campaign-ab-split"
                                  value={abSplit}
                                  onChange={(e) => setAbSplit(Number(e.target.value))}
                                  disabled={!!abTest}
                                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm"
                                >
                                  {abCfg.enabled
                                    ? abSplitChoices(true, abSplit).map((n) => <option key={n} value={n}>{abSplitLabel(n)}</option>)
                                    : abSplitChoices(false, abSplit).map((n) => (
                                      <option key={n} value={n}>{n >= 100 ? "Everyone, half and half" : `A test group of ${n}%, then the winner goes to the rest`}</option>
                                    ))}
                                </select>
                              </div>
                            </div>
                            {abCfg.enabled && abSplit < 100 && (
                              <div data-tour="campaign-ab-auto">
                                <label className="flex items-start gap-2 text-xs text-slate-700">
                                  <input
                                    type="checkbox"
                                    className="mt-0.5"
                                    checked={abAuto}
                                    disabled={!!abTest}
                                    onChange={(e) => setAbAuto(e.target.checked)}
                                    style={{ accentColor: SPARK_COLOR }}
                                  />
                                  <span>
                                    After{" "}
                                    <input
                                      type="number" min={1} max={168} value={abHours}
                                      aria-label="Hours to wait before picking the winner"
                                      disabled={!!abTest || !abAuto}
                                      onChange={(e) => setAbHours(Math.min(168, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
                                      className="w-14 rounded border border-slate-300 bg-white px-1 py-0.5 text-xs font-bold"
                                    />{" "}
                                    {abHours === 1 ? "hour" : "hours"}, pick the winner and send it to everyone else
                                  </span>
                                </label>
                                <p className="mt-1 text-[11px] text-slate-500">{abFinishPlanLine(abAuto)}</p>
                              </div>
                            )}
                            {abCfg.enabled && !abTest && !abTestAnyway && listId !== "" && (() => {
                              const picked = lists.find((l) => l.id === listId);
                              if (!picked || picked.contact_count == null) return null;
                              const w = smallListWarning(picked.contact_count, abSplit, abCfg.min_per_email);
                              if (!w.small) return null;
                              return (
                                <div className="rounded border border-amber-300 bg-amber-50 p-2.5" data-tour="campaign-ab-small-list" role="status">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="text-xs font-semibold text-slate-800">Your list is small</div>
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{w.listSize.toLocaleString("en-US")} people</span>
                                  </div>
                                  <p className="mt-1 text-[11px] text-slate-600">{w.message}</p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    <button type="button" onClick={() => { setAbOn(false); setSubjectB(""); }}
                                      className="rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">Send one email to everyone</button>
                                    <button type="button" onClick={() => setAbTestAnyway(true)}
                                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">Test anyway</button>
                                  </div>
                                </div>
                              );
                            })()}
                            {abTest && (
                              <p className="text-[11px] text-slate-600">
                                {abCfg.enabled ? abFinishStatus(abTest) : abStateSentence(abTest)} The winner rule and who gets the test were set when the test was made.{" "}
                                <a href={`/app/services/spark_ab_tests?test=${abTest.id}`} className="font-medium hover:underline" style={{ color: SPARK_COLOR }}>
                                  Results
                                </a>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">From</label>
                      <select
                        data-tour="campaign-sender"
                        value={senderId}
                        onChange={(e) => {
                          const next = e.target.value === "" ? "" : Number(e.target.value);
                          setSenderId(next);
                          const picked = senders.find((s) => s.id === next);
                          if (picked) {
                            setFromName(picked.effective_display_name || picked.display_name || "");
                            setFromEmail(picked.email_address || "");
                            // Replace reply-to with the sender's override
                            // ONLY when the user hasn't customised it yet —
                            // never clobber a manual entry on every change.
                            if (!replyTo && picked.reply_to_override) {
                              setReplyTo(picked.reply_to_override);
                            }
                          } else {
                            setFromName("");
                            setFromEmail("");
                          }
                        }}
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm bg-white focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                      >
                        <option value="">Pick a sender</option>
                        {senders.map((s) => {
                          const dn = s.effective_display_name || s.display_name || s.email_address;
                          // Tag the IA shared defaults so users know
                          // they're sending from the platform's domain.
                          const tag = s.is_system ? ` (${BRAND.platformShortName} shared)` : s.is_default ? " (default)" : "";
                          return (
                            <option key={s.id} value={s.id}>
                              {dn} &lt;{s.email_address}&gt;{tag}
                            </option>
                          );
                        })}
                      </select>
                      {senders.length === 0 && (
                        /* The link here pointed at /app/services/spark_settings, which
                           does not exist — not in SERVICE_CATALOG, not routed, not in
                           the nav. So the single escape route offered to someone with
                           no sender landed on "Service not found". Sender Setup is the
                           real start of the flow: verify a domain there, then name
                           addresses on it under Senders. */
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {/* 2026-09-01 — this used to send people to two places in
                              sequence: verify a domain in "Sender Setup", THEN name an
                              address under "Senders". That was the plumbing showing
                              through, and it is now one page where adding a sender does
                              both. */}
                          No senders yet: set one up under{" "}
                          <a href="/app/services/spark_senders" className="text-[#EF6C33] hover:underline">Senders</a>.
                          It walks you through the whole thing, domain included.
                          Until then campaigns send from the {BRAND.platformName} address.
                        </p>
                      )}
                      {fromEmail && (
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate" title={fromEmail}>
                          {fromName ? `${fromName} <${fromEmail}>` : fromEmail}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">Signature</label>
                      <select
                        value={signatureId}
                        onChange={(e) => setSignatureId(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm bg-white focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                      >
                        <option value="">None</option>
                        {signatures.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}{s.is_default ? " (default)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">
                        Reply-to <span className="text-slate-400 normal-case font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <input
                          ref={replyToRef}
                          value={replyTo}
                          onChange={(e) => setReplyTo(e.target.value)}
                          onKeyDown={replyToAutoTag.onKeyDown}
                          placeholder="Defaults to the From address"
                          className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                        />
                        {replyToAutoTag.menu}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="block text-[10px] uppercase font-semibold text-slate-500">Body</label>
                      {emailMode === "studio" ? (
                        <button
                          type="button"
                          onClick={() => setStudioOpen(true)}
                          data-tour="campaign-open-studio"
                          className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#EF6C33] hover:text-[#EF6C33]"
                        >
                          <Palette className="h-3 w-3" />
                          {contentHtml ? "Edit in Email Studio" : "Open Email Studio"}
                        </button>
                      ) : (
                        // Email Basic: write the whole email from a brief, or rewrite the body.
                        <AiWriteAssist kind="email" value={contentText} tour="campaign-ai-body"
                          onApply={(t, extra) => {
                            setContentHtml(textToParagraphs(t));
                            setContentText(t);
                            if (extra?.subject && !subject.trim()) setSubject(extra.subject);
                          }} />
                      )}
                    </div>

                    {/* ── A BODY BUILT IN THE BUILDER IS NOT EDITED HERE ─────
                        The rich-text box is TipTap, whose schema has no table
                        node. A builder body is nothing but tables, so the first
                        keystroke in that box would silently flatten the whole
                        email to paragraphs — losing every column, every card
                        and every button, with nothing on screen to say so.
                        So it becomes a read-only preview with one way back in,
                        and one way out. Found on the 2026-09-16 walk. */}
                    {emailMode === "studio" ? (
                      <div className="rounded border border-slate-300 bg-white" data-testid="campaign-studio-body">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5">
                          <span className="text-[11px] font-semibold text-slate-600">
                            {contentHtml ? "Designed in Email Studio: this is what will be sent" : "Nothing designed yet"}
                            {studioNote ? ` · ${studioNote}` : ""}
                          </span>
                          <button
                            type="button"
                            className="text-[11px] font-semibold text-slate-500 underline hover:text-rose-600"
                            onClick={() => {
                              if (contentHtml) { setAskDrop("basic"); return; }
                              setEmailMode("basic");
                              setDocumentJson(null);
                              setContentHtml("");
                              setContentText("");
                              setStudioNote(null);
                            }}
                          >
                            Use Email Basic instead
                          </button>
                        </div>
                        {askDrop === "basic" && (
                          <div className="border-b border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-slate-700" data-testid="campaign-basic-confirm">
                            Write this in Email Basic instead? The design is not kept.
                            <span className="ml-2 inline-flex gap-2">
                              <button type="button" className="rounded bg-[#0F1F2A] px-2 py-0.5 font-semibold text-white"
                                onClick={() => { setAskDrop(null); setEmailMode("basic"); setDocumentJson(null); setContentHtml(""); setContentText(""); setStudioNote(null); }}>Yes, use Email Basic</button>
                              <button type="button" className="rounded border border-slate-300 px-2 py-0.5 font-semibold" onClick={() => setAskDrop(null)}>Keep the design</button>
                            </span>
                          </div>
                        )}
                        {contentHtml ? (
                          <iframe title="What this campaign will look like" srcDoc={inboxPreview(contentHtml, "apple").html} sandbox="" className="h-[320px] w-full rounded-b bg-white" />
                        ) : (
                          <div className="p-6 text-center text-sm text-slate-500">
                            <button type="button" onClick={() => setStudioOpen(true)} className="rounded bg-[#EF6C33] px-3 py-1.5 text-sm font-semibold text-white">Open Email Studio</button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <SparkBodyEditor
                          value={contentHtml}
                          onChange={(html, text) => {
                            setContentHtml(html);
                            setContentText(text);
                          }}
                          placeholder={"Hi {{first name}}, ..."}
                          onInsertCTA={() => {
                            setCtaValue({
                              type: "button",
                              label: "",
                              url: "",
                              align: "center",
                              width: "fit",
                              borderRadius: 6,
                            });
                            setCtaOpen(true);
                          }}
                        />
                        <MergeTagHint buttonLabel="Merge tag" mentionCta texts={[contentHtml, contentText]} />
                      </>
                    )}
                  </div>
                </>
              )}

              {channel === "sms" && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] uppercase font-semibold text-slate-500">SMS body</label>
                    <span className="flex items-center gap-1.5">
                      <AiWriteAssist kind="sms" value={contentSms} limit={160} onApply={(t) => setContentSms(t)} tour="campaign-ai-sms" />
                      <MergeTagPicker targetRef={smsRef} value={contentSms} onChange={setContentSms} compact />
                    </span>
                  </div>
                  <div className="relative">
                    <textarea
                      ref={smsRef}
                      value={contentSms}
                      onChange={(e) => setContentSms(e.target.value)}
                      onKeyDown={smsAutoTag.onKeyDown}
                      rows={4}
                      maxLength={480}
                      placeholder="Keep it short. Up to ~3 segments (480 chars)."
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-[#EF6C33] focus:outline-none focus:ring-1 focus:ring-[#EF6C33]"
                    />
                    {smsAutoTag.menu}
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 mt-0.5">
                    <span>{contentSms.length}/480</span>
                    <span>~{Math.ceil(contentSms.length / 160) || 0} segment(s)</span>
                  </div>
                  <MergeTagHint texts={[contentSms]} />
                </div>
              )}
            </div>
          )}
      </div>
      {/* Email Studio over the composer: "Use this email" hands back the HTML
          (pictures at their lasting address), the plain text, the subject and
          the design; the audience, sender and schedule stay here. */}
      {studioOpen && (
        <EmailStudio
          kind="email"
          initial={null}
          stored={documentJson ? { design: documentJson, html: contentHtml, subject } : null}
          subject={subject}
          draftKey={`campaign-${editCampaignId ?? createdId ?? "new"}`}
          applyLabel="Use this email"
          onClose={() => setStudioOpen(false)}
          // Save keeps the design in this campaign (the campaign's own Save draft keeps it on the account).
          onSaveDraft={async (f) => {
            setDocumentJson(f.document_json);
            setContentHtml(f.html);
            setContentText(f.text);
            if (f.subject.trim()) setSubject(f.subject.trim());
            return "Kept in this campaign. Use this email, then Save draft on the campaign, to keep it on your account.";
          }}
          onUse={(f) => {
            setDocumentJson(f.document_json);
            setContentHtml(f.html);
            setContentText(f.text);
            if (f.subject.trim()) setSubject(f.subject.trim());
            if (!name.trim() && f.subject.trim()) setName(f.subject.trim());
            const warn = f.guards.filter((g) => g.level === "warn").length;
            setStudioNote(warn ? `${warn} thing${warn === 1 ? "" : "s"} to check in Email Studio` : "every check passed");
            setStudioOpen(false);
          }}
        />
      )}
      {/* CTA Editor sub-modal — opened from the SparkBodyEditor CTA toolbar
          button. Save appends the rendered HTML to contentHtml; the editor's
          setContent useEffect picks up the new value and re-renders. */}
      {ctaOpen && (
        <IadmModal
          open={ctaOpen}
          onClose={() => setCtaOpen(false)}
          product="spark"
          eyebrow="SPARK · INSERT CTA"
          title="Add a call-to-action"
          size="info"
          footer={
            <>
              <IadmButton variant="ghost" onClick={() => setCtaOpen(false)}>Cancel</IadmButton>
              <IadmButton
                variant="accent"
                product="spark"
                onClick={() => {
                  const html = ctaValueToHtml(ctaValue, kit);
                  const next = contentHtml ? `${contentHtml}\n${html}` : html;
                  setContentHtml(next);
                  setCtaOpen(false);
                }}
                disabled={!ctaValue.url.trim() || !ctaValue.label.trim()}
              >
                Insert
              </IadmButton>
            </>
          }
        >
          <div className="p-5">
            <CTAEditorBlock
              value={ctaValue}
              onChange={setCtaValue}
              brandPrimaryColor={brandColors.primary}
              brandSecondaryColor={brandColors.secondary}
              brandAccentColor={brandColors.accent}
            />
          </div>
        </IadmModal>
      )}
      </div>
    </IadmModal>
  );
}

export default SparkCampaignComposerModal;
