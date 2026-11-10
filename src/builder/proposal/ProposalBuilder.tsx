/**
 * builder/proposal/ProposalBuilder.tsx — the PROPOSAL adapter.
 *
 * BUILDER_PLATFORM_SCOPE_2026-09-15 §5 step 2 and §8. This is the whole of
 * "what a proposal is" — the engine (BuilderShell) knows none of it:
 *
 *   · the customer, picked ONCE (a company or a person), then which of their
 *     locations the document covers. Every merge field fills from that choice.
 *   · Products & Services, for the pricing table's rows and for priced lines.
 *   · the business's clause library, for the numbered-clause sections.
 *   · the property's own fields, for the service plan the crew also reads.
 *   · Ask ARGUS — one gold button, credit-metered, whose output is SECTIONS.
 *   · save as draft / send / save as a template.
 *
 * ── IT REPLACES THE OLD EDITOR ────────────────────────────────────────────
 * CreateProposalDrawer (the modal of stacked field lists) is gone from
 * OliverProposalsPage.tsx in the same pass. Same route, same list, same
 * buttons — a different editor behind them. "Replace means delete."
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Sparkles, UserRound, Building2, MapPin, Plus, X } from "lucide-react";
import { IadmModal } from "../../components/IadmModal";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { BuilderShell } from "../BuilderShell";
import type { BuilderProblem } from "../problems";
import {
  addSection, addWidget, deserialise, emptyColumn, emptyDocument, makeSection, makeWidget, setPropPath,
  // `patchNode` is THE ONE WRITER of a node's props, at any depth, with the
  // model's own rules on it (it comes from `treeOps`, re-exported here so
  // there is one door). See `patch` below for the walk this replaced.
  insertBeside, patchNode, removeWidgetsWhere, walkWidgets,
  type BuilderDocument, type Section as BuilderSection, type Selection, type Widget,
} from "../model";
/* WHERE A PICK LANDS (G-2). The engine's one placement rule, so the catalogue
   picker and a tile pressed in the left panel put things in the same place. */
import { insertNodes, insertNodesAt, type InsertSpot } from "../insertPosition";
import {
  bindPlansToLocation, blankTokens, blanksRefusal, documentLogo, mergeValues, parseMoney,
  plainLabel, setMergeValue, tokenHelp, widgetForToken,
} from "./documentDetails";
/* 11.13.2 — the three widgets that fill themselves from the database. They
   are what the DELETED Details group is replaced by, so the adapter draws
   them (`ctx.extra`) and keeps their live values in one place. */
import { type RecordBook } from "./recordWidgets";
/* D-167 — ONE widget shows ONE database field. The three block widgets it
   replaced are deleted; a stored one unpacks into a Container of these on
   open. The family folder is where the lander expects a widget to live. */
import {
  CUSTOM_FIELD_KIND, choiceOf, isRetyped, putCustomFieldBackProps, renderCustomFieldWith,
} from "../widgets/families/ia/customField";
/* D-168 — the offer file's nine section templates, each a Container tree of
   normal widgets the author can pull apart. */
import {
  CLAUSE_TEMPLATE_KEY, PROPOSAL_SECTION_TEMPLATES, SECTION_TEMPLATE_TAGS,
} from "./sectionTemplates";
/* THE SECOND UPGRADE TABLE IS DELETED (integration, 2026-09-19).
   `upgradeProposal.ts` converted six kinds on open; `src/builder/upgrade.ts`
   converts eleven INSIDE `deserialise`, which is the one door a stored
   document comes through. Two tables for one job, and they disagreed about
   what an address block leaves behind — one wrote flat props the record
   widgets never read. There is one now, and `openProposalDocument` /
   `deserialise` already run it. */
import {
  isCatalogueTile, isPickerTile, nodesForClauses, nodesForPicks,
  type CatalogueTileKind,
} from "./catalogueTiles";
import { isPropertyMapsTile, propertyMapsLockedKinds, propertyMapsTileLock } from "./propertyMapsTile";
import { PROPOSAL_ANCHORS, requestItemAnchor } from "./refusalAnchors";
import { DOCUMENT_CSS, makeContext, renderDocument, type LocationLite, type RenderContext } from "../render";
import { documentTotals, money } from "../totals";
import { diffDocuments, diffSummary } from "../diff";
import { locationsUsedBy, openProposalDocument, toWire } from "../proposalDoc";
import {
  applyBrandDefaults, hydrateClauses, isSavedBlock, proposalLibrary, savedIdOf,
  savedTemplateEntries, templateByKey, withTotalBeforeSignature,
  PER_EVENT_SENTENCE, pricingBasisOf, type ClauseRow,
} from "../templates";
import { NameBlockDialog } from "../NameBlockDialog";
import { ProposalPreview } from "../../design/documents/ProposalPreview";
import { RecipientPickerDialog } from "../../components/consulting/RecipientPickerDialog";
import { sentMessage, sentToLine, type RecipientInput, type SentToRow } from "../../lib/projectPeople";
import { TemplateLibrary } from "../TemplateLibrary";
import { BLANK_TEMPLATE_ID } from "../templateLibraryModel";
import {
  basisOf, buildPick, cadenceOf, fmtMoney, CatalogPicker, CatalogueMultiPicker,
  type CatalogOffering, type CatalogPrice,
} from "../../components/oliver/ProposalCatalogPicker";
/* D-156 — the atomic widgets. The adapter owns the controls only it can draw:
   which product, which location, the business's tax rate and a coupon code. */
import {
  ON_EMPTY_CHOICES, PUT_IT_BACK, REFRESH_MODES, RIBBON_PRESETS, TAG_COLOURS, TYPED_NOT_LIVE,
  bindingOf, findInCatalogue, onEmptyOf, overriddenFields, putItBackProps,
  NO_BUSINESS_RATE_SENTENCE, priceLinePropsFromCatalogue,
  resolveCatalogCard, ribbonProps, selectionProps, snapshotFrom, tagOf,
} from "../widgets";
import { documentMoneySettings, totalsSettings } from "../totals";
/* Measure the property and smart pricing (SPARK Sales Authority, 22 Oct 2026). */
import { MeasurePropertyDialog, type MeasureResult } from "../../components/propertyMeasure/MeasurePropertyDialog";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { PROPERTY_MAPS_KEY } from "../../lib/propertyMeasure/propertyMaps";
import { measuredLanding, measuredNodes } from "../../components/propertyMeasure/measuredNodes";
import { SmartPriceHint, SmartPricePanel, useSmartPricing } from "../../components/propertyMeasure/SmartPricing";
// SPARK Sales Authority: manager approval before a proposal goes out.
import { ProposalApprovalChip } from "../../components/spark/salesAuthority/ProposalApprovalChip";
import { sendAnswerWords } from "../../lib/salesAuthority";
import { PhoneStop } from "../../components/mobile/PhoneStop";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { brandColor } from "../../config/brand";

export interface ProposalApi {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, body?: unknown) => Promise<T>;
  patch: <T>(p: string, body: unknown) => Promise<T>;
}

export interface ProposalBuilderProps {
  api: ProposalApi;
  /** Editing an existing draft, or null for a new one. */
  proposalId?: string | null;
  /**
   * Editing a REVISION of a sent document, rather than the document itself.
   *
   * §11.5's remaining item. A revision opens in THIS builder — the same
   * sections, the same widgets, the same pane — with two additions and nothing
   * else: the customer's requested changes as a checklist in the pane, and a
   * badge on every section that differs from the version the customer read.
   * There is no second editor.
   */
  revision?: { proposalId: string; revisionId: string } | null;
  /**
   * The consulting project this proposal belongs to (scope 2026-10-01 §5). A
   * new proposal opened from the project modal's Proposals tab is born with
   * it, and Send asks "Who gets this?" from the project's people instead of
   * needing a single customer picked. An existing proposal brings its own
   * `project_id` when it is opened.
   */
  projectId?: string | null;
  /**
   * SPARK Sales (21 Oct 2026): a proposal made from a deal card. The person
   * comes with it (their OLIVER contact id, which is their SPARK contact), the
   * deal's title starts the document's, and the deal is kept on the proposal
   * (deal_id), so signing it marks the deal Won and the person a Customer.
   */
  deal?: { dealId: number; contactId: string; name: string; email?: string | null; title?: string | null } | null;
  /** SPARK Sales: the new proposal's id, once it is first saved, so the deal card keeps it (LUMEN POST /deals/:id/proposal). */
  onCreated?: (proposalId: string) => void;
  /**
   * Property Maps (3 Nov 2026): a map's lines and picture arriving from
   * CRM & Marketing > Sales > Property Maps (Add to a proposal…, Start a
   * proposal with these lines). They land once, the moment the document is
   * open (after the start step for a new one), where a click on the builder's
   * Property Maps widget puts them (after the last priced line).
   */
  arriving?: MeasureResult | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}


/** The customer's words, one line at a time, with a tick beside each. */
interface RequestItem { text: string; done: boolean }

interface RevisionMeta {
  revision_number: number;
  document_version: number;
  status: string;
  requested_by: string | null;
  request_note: string | null;
  public_token: string | null;
}

interface ContactRow {
  contact_id: string; first_name?: string; last_name?: string;
  email?: string; company_name?: string;
}

interface LocationRow extends LocationLite { is_default?: boolean }

const rows = <T,>(r: any): T[] => (Array.isArray(r) ? r : r?.data ?? []);

/**
 * SAVE OPTIONS — the reference editor's chevron beside the verb (D-172).
 *
 * One button, one menu. It exists because the bar had three flat save buttons
 * in it and the reference has none: Publish, then a chevron holding Save
 * Draft, Save as Template and View Page. The rows are handed in, so the
 * revision bar and the draft bar are the same control with different verbs and
 * there is no second copy of the popover.
 */
function SaveOptions({ busy, children }: { busy: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative", display: "inline-flex" }}>
      <button
        type="button"
        data-save-options={open ? "open" : "closed"}
        aria-label="Save Options"
        aria-expanded={open}
        title="Save Options"
        disabled={busy}
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: 26, height: 28, borderRadius: 4, border: "1px solid rgba(255,255,255,0.25)",
          background: "transparent", color: "#fff", cursor: busy ? "default" : "pointer",
          opacity: busy ? 0.35 : 1,
        }}
      >
        <ChevronDown size={14} />
      </button>
      {open && (
        <>
          <div onMouseDown={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 9490 }} />
          <div role="menu" data-save-options-menu="open"
            onClick={() => setOpen(false)}
            style={{
              position: "absolute", top: 32, right: 0, zIndex: 9500, width: 210,
              background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8,
              boxShadow: "0 18px 44px rgba(11,28,36,0.24)", padding: "5px 0",
              display: "flex", flexDirection: "column",
            }}>
            {children}
          </div>
        </>
      )}
    </div>
  );
}

/** One row inside the Save Options menu. */
const saveRow: React.CSSProperties = {
  display: "block", width: "100%", textAlign: "left", border: "none",
  background: "transparent", padding: "7px 12px", fontSize: 12.5,
  color: "#0B1C24", cursor: "pointer",
};

/**
 * THE PHONE STOP (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 5): the
 * block editor is for a tablet or computer. On a phone it shows "Open this on a
 * tablet or computer" instead (lib/phoneStop.ts); the proposal list, its detail
 * (reading it, its link, signatures) and sending it by asking ARGUS stay.
 */
export function ProposalBuilder(props: ProposalBuilderProps) {
  const isPhone = useIsPhone();
  if (isPhone) {
    return <PhoneStop title="Proposal builder" subtitle={props.revision ? "A new version" : props.proposalId ? "Your draft" : "A new proposal"} noun="proposal" onBack={props.onClose} />;
  }
  return <ProposalBlockEditor {...props} />;
}

function ProposalBlockEditor({ api, proposalId = null, revision = null, projectId = null, deal = null, onCreated, arriving = null, onClose, onSaved }: ProposalBuilderProps) {
  const { kit } = useBrandKit();
  // §9/D-121 — the ONE custom-field mechanism. The property's own fields live
  // in lumen.custom_field, which already accepts entity_kind "property", so the
  // service plan reads and writes the fields the CREW sees on the job sheet
  // rather than inventing a second store on the document.
  const lumen = useLumenApi();

  /* ── What the document is about ──────────────────────────────────────── */
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [contactId, setContactId] = useState("");
  // The chosen customer is REMEMBERED, not looked up in the current search
  // results: searching again must not blank the name at the top of the page.
  const [pickedContact, setPickedContact] = useState<ContactRow | null>(null);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [pickedLocationIds, setPickedLocationIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  // A deal card's proposal: its person and its title, once.
  useEffect(() => {
    if (!deal || proposalId) return;
    setContactId(deal.contactId);
    setPickedContact({ contact_id: deal.contactId, first_name: deal.name, email: deal.email || undefined });
    if (deal.title) setTitle((t) => t || deal.title || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deal?.dealId]);
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  // What the proposal ROW arrived with. D-156 moved the two numbers onto the
  // Totals widget — see `docMoney` below — and these are what a document
  // written before that keeps until somebody touches the Totals panel.
  const [taxRate, setTaxRate] = useState("0");
  const [discount, setDiscount] = useState("0");
  /**
   * The business's own sales-tax rate, for the Totals panel's "Add tax".
   *
   * Read ONCE, like the catalogue, and written onto the widget when it is
   * used — never looked up at render time. See widgets/totals.ts for why.
   */
  // `percent: null` is "nobody has said" and is NOT 0% - see the read below.
  const [businessTax, setBusinessTax] = useState<{ percent: number | null; label: string } | null>(null);

  /* ── The document ────────────────────────────────────────────────────── */
  const [doc, setDoc] = useState<BuilderDocument>(() => emptyDocument());
  const [resetKey, setResetKey] = useState(0);
  /** Something landed from outside the shell (Measure, a catalogue pick) and is not saved. */
  const [addedOutside, setAddedOutside] = useState(false);
  useEffect(() => { setAddedOutside(false); }, [resetKey]);
  // A revision never starts from a template — it starts from the document the
  // customer already read.
  const [picking, setPicking] = useState(!proposalId && !revision);   // the "start from" step
  const [busy, setBusy] = useState(false);
  /**
   * A refusal, reported AT the control that was pressed (D-20 / N-1).
   *
   * The engine owns the popover (`AnchoredToast`) and the jump; this is only
   * which button and which sentence.
   *
   * 2026-09-17 — there is NO second channel any more. The pane-bottom red line
   * (`err`) was the last three refusals' home: the template save, the two
   * property-field answers and the request tick all printed at the bottom of
   * the far-left pane while the control that caused them was somewhere else
   * entirely, which is D-20 word for word. Every one of them now names its own
   * anchor, and the pane-bottom line is DELETED rather than left as a second
   * place a message can land — two homes for one fact is how they disagree.
   */
  const [refusal, setRefusal] = useState<{ anchor: string; message: string; nonce: number } | null>(null);
  const refuseRef = useRef(0);
  /** Refuse a press: the sentence appears beside the button that caused it. */
  const refuse = useCallback((anchor: string, message: string) => {
    refuseRef.current += 1;
    setRefusal({ anchor, message, nonce: refuseRef.current });
  }, []);
  /** D-36 — "Saved" said in the builder, because the builder STAYS OPEN now. */
  const [saved, setSaved] = useState<string | null>(null);
  /* `focusToken` LIVED HERE and is deleted with the Details group: there is no
     side box to put a caret in any more. `editingToken`, declared beside the
     record book below, is the one piece of state that says "this token is
     being typed", and the engine's own jump scrolls the page to the widget. */
  /**
   * The id of the row being edited, once one exists.
   *
   * A new document used to have no id until Save, and Save closed the builder
   * — so "save, keep working, save again" made a SECOND proposal. PROP-00068
   * in the 2026-09-16 test is exactly that: an exact duplicate of 00067 that
   * could not then be deleted. The id is remembered here the moment the POST
   * answers, and every later save is a PATCH of the same row.
   */
  const [liveId, setLiveId] = useState<string | null>(proposalId ?? null);
  // SPARK Sales Authority: re-read the approval chip after a send or a decision.
  const [approvalTick, setApprovalTick] = useState(0);

  /* ── The consulting project, when the proposal belongs to one ────────── */
  /** The prop for a new proposal; the row's own `project_id` once it opens. */
  const [attachedProjectId, setAttachedProjectId] = useState<string | null>(projectId);
  /** Who it went to, newest send first (GET /proposals/:id `sent_to`). */
  const [sentTo, setSentTo] = useState<SentToRow[]>([]);
  /** "Who gets this?" is up — Send was pressed on a project's proposal. */
  const [pickingRecipients, setPickingRecipients] = useState(false);

  /* ── The revision, when this is one ──────────────────────────────────── */
  const [revMeta, setRevMeta] = useState<RevisionMeta | null>(null);
  /** The document as the customer LAST READ IT. The diff's baseline. */
  const [baseDoc, setBaseDoc] = useState<BuilderDocument | null>(null);
  const [requestItems, setRequestItems] = useState<RequestItem[]>([]);

  /* ── The business's own material ─────────────────────────────────────── */
  const [clauses, setClauses] = useState<ClauseRow[]>([]);
  const [offerings, setOfferings] = useState<CatalogOffering[]>([]);
  /**
   * HAS THE CATALOGUE LANDED? (M-24)
   *
   * *"The shell, the pane and the canvas paint from the document alone, and
   * never block on the catalogue, the customer's locations, the clause library
   * or the brand kit — those arrive and fill in, with skeletons where they
   * land."* They already did arrive in the background; what was missing was any
   * way to tell "you have no services yet" from "your services are on their
   * way", and a picker that reads *"Nothing matches"* for half a second is a
   * picker a person stops trusting. ONE flag, cleared when the read settles
   * either way — a catalogue that FAILED must not say "loading" for ever.
   */
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [savedTemplates, setSavedTemplates] = useState<Array<{ id: string; name: string; description?: string | null; document?: any; body?: any }>>([]);
  const [askOpen, setAskOpen] = useState(false);
  /** Is the "name this template" dialog up? (It replaced a `window.prompt`.) */
  const [namingTemplate, setNamingTemplate] = useState(false);
  // The business's own identity for the document header, resolved exactly the
  // way DocumentBrandFrame resolves it (the document template's logo/accent
  // beats the brand kit's — §2 step 0 says that override stays).
  const [identity, setIdentity] = useState<{ name: string; email?: string; phone?: string; website?: string; logoUrl?: string | null; accent?: string | null }>({ name: "" });

  const loadedFor = useRef<string | null>(null);

  /* ── Load once ───────────────────────────────────────────────────────── */
  useEffect(() => {
    Promise.all([
      api.get<any>("/settings").catch(() => ({})),
      api.get<any>("/settings/invoice-template").catch(() => ({})),
    ]).then(([settings, tpl]) => setIdentity({
      name: settings.tenantFullName || settings.tenantName || "",
      email: settings.email, phone: settings.phone, website: settings.website,
      logoUrl: tpl.logoUrl || settings.logoUrl || null,
      accent: tpl.accentColor || null,
    })).catch(() => undefined);
    // include_prices=1 or every offering arrives priceless and the picker can
    // only offer "type one" — which is how the old picker under-quoted.
    api.get<any>("/catalog/offerings?include_prices=1")
      .then((r) => setOfferings(rows<CatalogOffering>(r)))
      .catch(() => setOfferings([]))
      .finally(() => setCatalogueLoading(false));
    api.get<any>("/proposal-builder/clauses").then((r) => setClauses(rows<ClauseRow>(r))).catch(() => setClauses([]));
    /**
     * THE BUSINESS'S OWN TAX RATE, FROM ITS ONE HOME.
     *
     * `GET /settings` -> `defaultTaxRate`, i.e. `oliver.tenant_settings.
     * default_tax_rate` (oliver migration 217), which is the single home the
     * three repos agreed on (shared vocabulary (c), 2026-09-17) and the one
     * `lib/taxRate.js` resolves on send.
     *
     * IT USED TO READ `/proposal-builder/money-settings`, the STELLA-backed
     * route, and that was two homes for one number with the halves
     * disagreeing: this business answers 7.25% there and null here, so the
     * canvas taxed a proposal at 7.25%, the author saw a total with tax in it,
     * and pressing Send came back 400 no_tax_rate. Found by driving it,
     * 2026-09-17. One home, so the number on the page is the number that is
     * charged.
     *
     * `null` and `0` ARE DIFFERENT ANSWERS: null is "nobody has said" and is
     * what the sentence beside the widget is for; 0 is "this business charges
     * no sales tax" and is a rate like any other. So `percent` is null when
     * the field is null, and a failed read is also null - silence is not "0%".
     *
     * There is no NAME in the one home. The rate row prints "Tax 7.25%", and
     * an author who wants it called something types that in the block's own
     * "What the rate is called" - which is stored on the document, so it
     * cannot drift from what the customer signed.
     */
    api.get<any>("/settings")
      .then((r) => {
        const d = (r && typeof r === "object" && "data" in r ? (r as any).data : r) || {};
        const raw = d.defaultTaxRate;
        setBusinessTax(raw == null || raw === "" || !Number.isFinite(Number(raw))
          ? { percent: null, label: "" }
          : { percent: Number(raw), label: "" });
      })
      .catch(() => setBusinessTax({ percent: null, label: "" }));
    api.get<any>("/proposal-templates").then((r) => setSavedTemplates(rows<any>(r).map((t: any) => ({
      id: t.proposal_template_id || t.template_id, name: t.name, description: t.description,
      document: t.document, body: t.body,
    })))).catch(() => setSavedTemplates([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── The customer picker asks the API, so a long list is still reachable ─ */
  useEffect(() => {
    const q = contactSearch.trim();
    const t = setTimeout(() => {
      const qs = q ? `?search=${encodeURIComponent(q)}&per_page=25` : "?per_page=25";
      api.get<any>(`/contacts${qs}`).then((r) => setContacts(rows<ContactRow>(r))).catch(() => setContacts([]));
    }, q ? 220 : 0);
    return () => clearTimeout(t);
  }, [api, contactSearch]);

  /* ── Editing an existing proposal ────────────────────────────────────── */
  useEffect(() => {
    if (!proposalId || loadedFor.current === proposalId) return;
    loadedFor.current = proposalId;
    api.get<any>(`/proposals/${proposalId}`).then((r) => {
      const row = r?.data ?? r;
      setTitle(row.title || "");
      setContactId(row.contact_id || "");
      if (row.project_id) setAttachedProjectId(String(row.project_id));
      setSentTo(Array.isArray(row.sent_to) ? row.sent_to : []);
      if (row.contact_id) {
        setPickedContact({
          contact_id: row.contact_id,
          first_name: (row.customer_name || "").split(" ")[0],
          last_name: (row.customer_name || "").split(" ").slice(1).join(" "),
          email: row.customer_email, company_name: row.customer_company,
        });
      }
      setPickedLocationIds((row.location_ids || []).map((x: string) => String(x).toLowerCase()));
      if (row.valid_until) setValidUntil(String(row.valid_until).slice(0, 10));
      // UPGRADE ON OPEN (11.13.3). Every kind the widget set deleted becomes
      // the standard parts that say the same thing, the first time anybody
      // opens the document. Same document by identity when there is nothing to
      // convert, so a draft merely opened saves byte-identical.
      const opened = (openProposalDocument(row) || emptyDocument());
      setDoc(applyBrandDefaults(opened, brandDefaults(kit)));
      setResetKey((k) => k + 1);
      setPicking(false);
    }).catch((e) => refuse("load", `We could not open that document: ${apiErrorMessage(e)}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proposalId]);

  /* ── Opening a REVISION ──────────────────────────────────────────────── */
  useEffect(() => {
    if (!revision) return;
    const key = `rev:${revision.revisionId}`;
    if (loadedFor.current === key) return;
    loadedFor.current = key;
    api.get<any>(`/proposals/${revision.proposalId}/revisions/${revision.revisionId}`).then((r) => {
      const row = r?.data ?? r;
      const p = row.proposal || {};
      setTitle(p.title || "");
      setContactId(p.contact_id || "");
      if (p.contact_id) {
        setPickedContact({
          contact_id: p.contact_id,
          first_name: (p.customer_name || "").split(" ")[0],
          last_name: (p.customer_name || "").split(" ").slice(1).join(" "),
          email: p.customer_email, company_name: p.customer_company,
        });
      }
      setPickedLocationIds((p.location_ids || []).map((x: string) => String(x).toLowerCase()));
      if (p.valid_until) setValidUntil(String(p.valid_until).slice(0, 10));
      if (p.tax_rate != null) setTaxRate(String(Math.round(Number(p.tax_rate) * 10000) / 100));
      if (p.discount_amount != null) setDiscount(String(Number(p.discount_amount) || 0));
      const opened = (row.document ? deserialise(row.document) : emptyDocument());
      setDoc(opened);
      setBaseDoc(row.base_document ? deserialise(row.base_document) : null);
      setRequestItems(Array.isArray(row.request_items) ? row.request_items : []);
      setRevMeta({
        revision_number: Number(row.revision_number) || 1,
        document_version: Number(row.document_version) || 2,
        status: String(row.status || "draft"),
        requested_by: row.requested_by || null,
        request_note: row.request_note || null,
        public_token: row.public_token || null,
      });
      setResetKey((k) => k + 1);
      setPicking(false);
    }).catch((e) => refuse("load", `We could not open that revision: ${apiErrorMessage(e)}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision?.revisionId]);

  /* ── A NEW proposal for a project starts addressed to its primary person ─
   * "New proposal for this project" used to open with no customer, so the
   * customer search sat open over the top of the panel until one was picked
   * (verifier, 2 Oct 2026). The project already knows who it is for: its
   * primary person's contact (Karrie, on MS Moments). Only a brand-new
   * proposal, only when nothing is picked yet, and "change" still works. */
  useEffect(() => {
    if (!projectId || proposalId || revision || contactId) return;
    let alive = true;
    api.get<{ people?: Array<{ contact_uuid?: string | null; is_primary?: boolean | number; person_kind?: string;
      display_name?: string | null; email?: string | null; company?: string | null }> }>(
      `/consulting/projects/${projectId}/people`,
    ).then((r) => {
      if (!alive) return;
      const people = Array.isArray(r?.people) ? r.people : [];
      const primary = people.find((p) => (p.is_primary === true || p.is_primary === 1) && p.contact_uuid)
        || people.find((p) => p.person_kind === "contact" && p.contact_uuid);
      if (!primary?.contact_uuid) return;
      const name = String(primary.display_name || "").trim();
      setContactId(primary.contact_uuid);
      setPickedContact({
        contact_id: primary.contact_uuid,
        first_name: name.split(" ")[0],
        last_name: name.split(" ").slice(1).join(" "),
        email: primary.email || undefined,
        company_name: primary.company || undefined,
      });
    }).catch(() => undefined);
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, proposalId, revision?.revisionId]);

  /** What this document changes, measured against what the customer read. */
  const diff = useMemo(() => diffDocuments(baseDoc, revision ? doc : null), [baseDoc, doc, revision]);

  /* ── The customer's locations, the moment a customer is chosen ───────── */
  useEffect(() => {
    if (!contactId) { setLocations([]); return; }
    api.get<any>(`/proposal-builder/customers/${contactId}/locations`)
      .then((r) => {
        const list = rows<LocationRow>(r);
        setLocations(list);
        setPickedLocationIds((prev) => {
          if (prev.length) return prev;
          const dflt = list.find((l) => l.is_default) || list[0];
          return dflt ? [String(dflt.location_id).toLowerCase()] : [];
        });
      })
      .catch(() => setLocations([]));
  }, [api, contactId]);

  const contact = pickedContact && pickedContact.contact_id === contactId
    ? pickedContact
    : contacts.find((c) => c.contact_id === contactId) || null;
  const pickedLocations = useMemo(
    () => locations.filter((l) => pickedLocationIds.includes(String(l.location_id).toLowerCase())),
    [locations, pickedLocationIds]);

  /* ── What the CUSTOMER PICK answers, on its own ──────────────────────── */
  //
  // Split out from the render context because the Details group needs to know
  // exactly this: a token these values already fill is not the author's to
  // type, and must not get a box. One list, two readers.
  const autoMerge = useMemo(() => {
    const primary = pickedLocations[0];
    const merge: Record<string, string> = {};
    const put = (k: string, v?: string | null) => { if (v && String(v).trim()) merge[k] = String(v); };
    put("customer.name", contact?.company_name || [contact?.first_name, contact?.last_name].filter(Boolean).join(" "));
    put("customer.legal_name", contact?.company_name || [contact?.first_name, contact?.last_name].filter(Boolean).join(" "));
    put("customer.contact_name", [contact?.first_name, contact?.last_name].filter(Boolean).join(" "));
    put("customer.email", contact?.email);
    put("property.name", primary?.name);
    put("property.address", addressLine(primary));
    put("property.access_notes", primary?.access_notes);
    put("property.gate_code", primary?.gate_code);
    put("contract.valid_until", validUntil);
    put("business.name", identity.name);
    put("business.email", identity.email);
    put("business.phone", identity.phone);
    return merge;
  }, [contact, pickedLocations, validUntil, identity]);

  /* ── THE RECORD BOOK — what the three dynamic widgets fill from ──────── */
  //
  // 11.13.2: "Every widget bound to the customer, the service location or the
  // business fills itself from the database the moment the customer is picked
  // or changed." This is that database reading, in the ONE shape
  // `recordWidgets.ts` draws from — so a re-pick is a new object here and
  // every Customer / Service Location / Business Info block on the page
  // refills on the next render. Nothing is copied ONTO the document, which is
  // why changing the customer refills rather than leaving last week's name in
  // the JSON; an edited field is an `overrides` entry and survives untouched.
  const recordBook = useMemo<RecordBook>(() => {
    const primary = pickedLocations[0];
    const person = [contact?.first_name, contact?.last_name].filter(Boolean).join(" ");
    const clean = (o: Record<string, string>) => {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(o)) if (String(v ?? "").trim()) out[k] = String(v);
      return out;
    };
    return {
      customer: clean({
        name: contact?.company_name || person,
        company: contact?.company_name || "",
        contact: person,
        email: contact?.email || "",
        phone: (contact as any)?.phone || (contact as any)?.mobile_phone || "",
        billing_address: addressLine(primary),
      }),
      service_location: clean({
        name: primary?.name || "",
        address: addressLine(primary),
        site_contact: (primary as any)?.site_contact || "",
        access_notes: primary?.access_notes || "",
      }),
      business_info: clean({
        logo: identity.logoUrl || kit.logo_url || "",
        name: identity.name || "",
        phone: identity.phone || "",
        email: identity.email || "",
        licence: (identity as any).licence || "",
      }),
    };
  }, [contact, pickedLocations, identity, kit]);

  /**
   * THE MERGE VALUE BEING TYPED, ON THE PAGE (11.13.2, item 3).
   *
   * A fact that lives in no record — a term date, a trigger depth — is a merge
   * token where it appears in the sentence. Clicking its chip opens ONE box,
   * beside the widget it is in; typing writes `settings.merge`, the store that
   * never moved. There is no side list, and Send's refusal opens this same box
   * on the first blank.
   */
  const [editingToken, setEditingToken] = useState<string | null>(null);

  /**
   * THE TWO TILES THAT LOAD PRODUCTS (11.13.2 item 4).
   *
   * Pressing **Product Cards** or **Product Line Items** in the pane does not
   * insert a widget — it opens the ONE catalogue picker, multi-select, and
   * what lands is one atomic `catalog_card` / `price_line` per pick. This is
   * the tile that was pressed, or null when the picker is closed.
   */
  const [pickingCatalogue, setPickingCatalogue] = useState<CatalogueTileKind | null>(null);
  /** The Terms tile's picker: saved clauses in, plain text out (11.13.2 item 5). */
  const [pickingTerms, setPickingTerms] = useState(false);
  /**
   * WHAT IS SELECTED — the WHOLE selection, not just its section (G-2).
   *
   * This kept `s?.sectionId` alone, and the catalogue picker then had nothing
   * finer than "which section" to aim at, so it appended a new section after
   * that one and the priced lines came out at the foot of the page. The engine
   * already knows where an insert goes (`insertPosition.ts`); it only needs to
   * be told what the author has selected.
   */
  const [selection, setSelection] = useState<Selection>(null);
  const selectedSectionId = selection?.sectionId ?? null;
  /**
   * WHAT A PICKER JUST PUT ON THE PAGE, handed back to the engine (R2-3).
   *
   * The engine selects, scrolls to and flashes anything IT inserts. A
   * catalogue pick is the one insert it does not make — the tile opens this
   * adapter's own picker — so the caret stayed BEHIND the lines that landed
   * and everything added next went in above them. The round-2 scorer measured
   * the harm as money: targets 03, 04 and 06 each print a Totals reading
   * Subtotal $0.00 / Total $0.00 above the lines it should be adding up.
   */
  const [pickLanded, setPickLanded] = useState<Selection>(null);

  /**
   * PUT PICKED NODES ON THE PAGE — the one path both pickers take.
   *
   * The catalogue and the clause library each drop a handful of ordinary
   * widgets, and they were two copies of the same six lines. One function, so
   * "where does a pick land and where does the caret end up" has one answer.
   *
   * THE CARET GOES ON THE LAST ONE. A pick of three priced lines followed by a
   * Totals has to put the Totals AFTER the lines; selecting the first would
   * put the next insert between line 1 and line 2.
   */
  const placePicked = useCallback((nodes: Widget[], label: string, at?: Selection | null) => {
    if (!nodes.length) return;
    setAddedOutside(true);
    const last = nodes[nodes.length - 1];
    const landed = insertNodes(doc, at ?? selection, nodes);
    if (landed.spot) {
      setDoc(landed.doc);
      // `landed.selection` and not one built here: the placement rule answers
      // where the caret goes, so the two cannot disagree.
      setPickLanded(landed.selection);
      return;
    }
    // NO SECTION TO LAND IN — a brand-new document. Make one, the same way the
    // add area does, and put the pick in it.
    const section = makeSection({ label, columns: [{ ...emptyColumn(), widgets: nodes }] });
    setDoc(addSection(doc, section));
    setPickLanded({
      kind: "widget", sectionId: section.id, columnIndex: 0, widgetIndex: nodes.length - 1, id: last.id,
    });
  }, [doc, selection]);

  /* Property Maps (3 Nov 2026): a map's lines arrive ONCE, as soon as the
     document is open (resetKey moves on every load and every start), and land
     where a click on the Property Maps widget puts them. */
  const arrivedRef = useRef(false);
  useEffect(() => {
    if (!arriving || arrivedRef.current || picking || resetKey === 0) return;
    arrivedRef.current = true;
    placePicked(measuredNodes(arriving), "Measured property", measuredLanding(doc));
    setSaved(`Added ${arriving.lines.length} measured line${arriving.lines.length === 1 ? "" : "s"}${arriving.exhibit ? " and the measured map" : ""} for ${arriving.address}. Save to keep them.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arriving, picking, resetKey]);

  /**
   * SECTION 10 IS ABOUT THE LOCATION THE DOCUMENT IS ABOUT (D-164).
   *
   * A property plan shipped with no location, so a document whose customer and
   * location chip were already chosen still opened its crew sheet saying
   * "Choose a location…" — asking the author a question the document had
   * already answered, on the one widget that writes back to the property.
   *
   * `bindPlansToLocation` binds only the plans that have NO location of their
   * own and returns the same document by identity when there is nothing to do,
   * so this settles in one pass and a plan the author pointed elsewhere is left
   * alone. The panel's own picker says which location it is and changes it.
   */
  const documentLocationId = pickedLocationIds[0] || "";
  /* The ids THIS customer really has, as one string, so the effect below runs
     when the customer changes and not on every render. */
  const knownLocationIds = useMemo(
    () => locations.map((l) => String(l.location_id).toLowerCase()).sort().join(","),
    [locations]);
  useEffect(() => {
    if (!documentLocationId) return;
    setDoc((d) => bindPlansToLocation(d, documentLocationId,
      knownLocationIds ? knownLocationIds.split(",") : []));
  }, [documentLocationId, knownLocationIds]);

  /**
   * A TOTALS WIDGET ON "YOUR BUSINESS RATE" FOLLOWS THE BUSINESS.
   *
   * The NUMBER always lives on the widget, because the customer's page and the
   * PDF are drawn by a server with no tax table. The MODE says whether to keep
   * it up to date, and this is where that happens: once, when the business's
   * rate has arrived and the document is in hand. A draft opened after the
   * rate changed shows the new one; a document set to a rate of its own is
   * never touched.
   */
  /**
   * THE WIDGETS THAT ARE WAITING FOR THE BUSINESS'S RATE.
   *
   * The ids of every Totals block set to "your business's own rate" whose
   * number is missing or stale. It is a STRING on purpose: it changes only
   * when that set changes, so the effect below runs when there is stamping to
   * do and not on every keystroke — and it becomes empty the moment the
   * stamping is done, which is what makes the effect terminate.
   *
   * Depending on the whole `doc` instead loops: the effect writes the doc,
   * the doc is the dependency, and React runs it again (found by driving it,
   * 2026-09-17 — "Maximum update depth exceeded" the moment the mode was
   * chosen). Depending on `businessTax` alone was the defect this replaces:
   * it ran once, when the rate arrived, so an author who chose the business
   * rate AFTER that — which is everybody, because the rate arrives while the
   * document is opening — stored a MODE and never got a NUMBER, and
   * `renderTotals` draws no tax row at all when the rate is null. A document
   * taxed at nothing with the word "business" written on it: the audit's
   * point 5 arriving by a second route.
   */
  const awaitingBusinessRate = useMemo(() => {
    // Nothing to stamp when the business has not set a rate: the widget keeps
    // `tax_rate: null`, `totalsSettings` reports `taxUnresolved`, and the
    // canvas prints the sentence rather than a rate nobody set.
    if (!businessTax || businessTax.percent == null) return "";
    const ids = [];
    for (const { widget: w } of walkWidgets(doc)) {
      if (w.kind !== "totals") continue;
      const st = totalsSettings(w.props);
      if (st.taxMode !== "business") continue;
      if (st.taxRatePercent === businessTax.percent && st.taxLabel === businessTax.label) continue;
      ids.push(w.id);
    }
    return ids.join(",");
  }, [doc, businessTax]);

  /**
   * A TOTALS WIDGET ON "YOUR BUSINESS RATE" FOLLOWS THE BUSINESS.
   *
   * The NUMBER always lives on the widget, because the customer's page and the
   * PDF are drawn by a server with no tax table. The MODE says whether to keep
   * it up to date, and this is where that happens — whenever a block is
   * waiting for it, however the mode got set: the widget's own Tax control is
   * the only one there is now, and it stores a mode, not a number.
   */
  useEffect(() => {
    if (!businessTax || !awaitingBusinessRate) return;
    setDoc((d) => {
      // THE WHOLE TREE (V-2). The hand-rolled walk this replaces read the top
      // of each column, so a Totals widget the author had put inside a box —
      // a per-property subtotal, which is exactly where one goes — never
      // heard the business's rate and quietly charged 0% tax.
      //
      // THE CANONICAL NAMES ((c), 2026-09-17): `tax_rate` and `tax_label`.
      let next = d;
      for (const id of awaitingBusinessRate.split(",")) {
        next = patchNode(next, id, { tax_rate: businessTax.percent, tax_label: businessTax.label });
      }
      return next;
    });
  }, [businessTax, awaitingBusinessRate]);

  /* ── The document's money ────────────────────────────────── */
  //
  // ONE MECHANISM (D-157): tax and discount are set on the Totals widget, and
  // the proposal row's `tax_rate` / `discount_amount` follow from it. The two
  // state variables below are what the row arrived with, and they are used
  // only while no Totals widget declares anything — which is every document
  // written before today.
  const docMoney = useMemo(
    () => documentMoneySettings(doc)
      ?? { taxRate: Number(taxRate) / 100, discount: Number(discount) || 0 },
    [doc, taxRate, discount],
  );

  /**
   * WHAT A COUPON CODE IS WORTH — a READ, never a redemption.
   *
   * `POST /coupons/apply` redeems: it stamps an invoice or a quote, bumps
   * `times_redeemed` and writes a redemption row. A proposal being written is
   * none of those things, and a builder that redeemed a coupon every time
   * somebody typed a code into a draft would burn a business's redemption
   * limit on documents that were never sent. So this asks what the coupon is
   * worth, and the discount is written onto the Totals widget as a number the
   * document carries.
   */
  const lookupCoupon = useCallback(async (code: string): Promise<CouponLookup> => {
    const clean = String(code || "").trim();
    if (!clean) return { ok: false, message: "Type the code first." };
    try {
      const r = await api.get<any>(`/proposal-builder/coupons/${encodeURIComponent(clean)}`);
      const d = (r && typeof r === "object" && "data" in r ? (r as any).data : r) || {};
      if (!d.code) return { ok: false, message: "We could not find that code." };
      return {
        ok: true,
        coupon: {
          code: String(d.code),
          percentOff: d.percent_off == null ? null : Number(d.percent_off),
          amountOff: d.amount_off == null ? null : Number(d.amount_off),
        },
      };
    } catch (e: any) {
      const msg = String(e?.message || "");
      return { ok: false, message: msg.includes("404") ? "We could not find that code." : "That code could not be checked just now." };
    }
  }, [api]);

  /**
   * PREVIEW CHANGES (D-172, round 2) — the reference's eye, and its Save
   * Options row "View Page", which are two doors to ONE thing.
   *
   * The reference's Preview Changes shows the page as its reader gets it. Ours
   * had no such button in the bar at all: Preview existed only as a row inside
   * Find. What it shows is the document through the ONE renderer in `view`
   * mode — literally the customer's own copy, not an editor's impression of
   * it — so there is nothing here that can drift from what gets sent.
   */
  const [previewing, setPreviewing] = useState(false);
  /** Property Maps is up (first "Measure the property", SPARK Sales Authority). */
  const [measuring, setMeasuring] = useState(false);
  /**
   * WHERE THE PROPERTY MAPS WIDGET WAS DROPPED (Brandon, 6 Nov 2026: "so they
   * can drop it exactly where they want it in the builder"). The tile opens
   * the box first; the map and its lines land here when the author adds them.
   * Null for a click, which lands where the caret is.
   */
  const [measureAt, setMeasureAt] = useState<{ at: InsertSpot; doc?: BuilderDocument } | null>(null);
  /**
   * Property Maps is SPARK Pro and up (platform-api migration 115). Its tile in
   * the Elements list is locked, with the sentence naming SPARK Pro, unless the
   * plan answer says allowed: true: an answer that is not in yet stays locked.
   */
  const featureGate = useFeatureGate();
  const mapsEntry = featureGate.entry(PROPERTY_MAPS_KEY);
  const mapsLockedKinds = useMemo(() => propertyMapsLockedKinds(mapsEntry),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mapsEntry?.allowed, mapsEntry?.needs]);
  /** What the business's own past proposals say beside each line and the total (smart pricing). */
  const smart = useSmartPricing(api, doc, liveId);
  /** Where "Measure" starts: the first location the document covers, written as an address. */
  const measureStartAddress = useMemo(() => {
    const loc = locations.find((l) => pickedLocationIds.includes(l.location_id)) || null;
    if (!loc) return null;
    const line1 = loc.address_line1 || loc.address_line_1 || "";
    return [line1, loc.city, [loc.state, loc.postal_code].filter(Boolean).join(" ")].filter((x) => String(x || "").trim()).join(", ") || null;
  }, [locations, pickedLocationIds]);

  /* ── The one render context ──────────────────────────────────────────── */
  const ctx: RenderContext = useMemo(() => {
    // What was typed on the page first, the customer pick over the top: the
    // customer's own name is authoritative and is never something to type
    // twice. `settings.merge` is still the ONE store (11.13.2) — only the
    // control that writes it moved onto the page.
    const merge: Record<string, string> = { ...mergeValues(doc), ...autoMerge };

    const locationMap: Record<string, LocationLite> = {};
    for (const l of locations) locationMap[String(l.location_id).toLowerCase()] = l;

    // D-39 — the title band's own logo, when the author chose one, else the
    // business's. ONE resolver: the same prop the server reads in
    // lib/proposalContext.js, so the canvas, the customer's page and the PDF
    // cannot show three different logos.
    const docLogo = documentLogo(doc);

    return makeContext(doc, {
      mode: "edit",
      merge,
      // The catalogue a Product card shows its LIVE price from. Loaded once
      // when the builder opens; a card falls back to its own snapshot when it
      // is absent, which is what the customer's page and the PDF do.
      catalogue: offerings,
      accent: doc.settings.accent || identity.accent || kit.colours.primary,
      headingFont: doc.settings.headingFont || kit.fonts.heading,
      bodyFont: doc.settings.bodyFont || kit.fonts.body,
      business: {
        name: identity.name || "Your business",
        tagline: identity.website || "",
        logoUrl: docLogo === "none" ? "" : (docLogo || identity.logoUrl || kit.logo_url),
        contactLine: [identity.email, identity.phone].filter(Boolean).join(" · "),
      },
      locations: locationMap,
      /* THE CUSTOM FIELD, drawn by the adapter because only the adapter has the
         customer, the site and the business in its hand. `extra` is the
         engine's own hook for exactly this (render.ts), so render.ts gains no
         `case` and there is no second renderer table. Everywhere else — the
         customer's own copy, the sent wire, a template preview — the family's
         own renderer builds the book out of the context instead. */
      extra: (w, c) => (w.kind === CUSTOM_FIELD_KIND ? renderCustomFieldWith(w, c, recordBook) : null),
      totals: documentTotals(doc, docMoney),
      // The ONE renderer draws the badges. The author's canvas and the
      // customer's revision page hand in the SAME map, so they cannot badge
      // different sections.
      ...(revision ? { changed: diff.sections } : {}),
    });
  }, [doc, autoMerge, locations, kit, identity, docMoney, offerings, revision, diff, recordBook]);

  const totals = ctx.totals;

  /**
   * "per_event", or null when the lines can honestly be added up (D-164).
   *
   * Read from the document by the ONE rule in templates.ts, so the pane, the
   * paper and the saved row cannot disagree about whether this document has a
   * total at all.
   */
  const perEventBasis = useMemo(() => pricingBasisOf(doc), [doc]);

  /* ── Starting points ─────────────────────────────────────────────────── */
  const startFromTemplate = useCallback((key: string) => {
    const t = templateByKey(key);
    if (!t) return;
    const built = withTotalBeforeSignature(hydrateClauses(t.build(), clauses));
    setDoc(applyBrandDefaults(built, brandDefaults(kit)));
    if (!title.trim()) setTitle(t.name);
    setResetKey((k) => k + 1);
    setPicking(false);
  }, [clauses, kit, title]);

  /** A saved row, as a document. Used by the library's picture and by opening it. */
  const openSavedDoc = useCallback((t: { document?: any; body?: any }) => (
    t.document
      ? deserialise(t.document)
      : openProposalDocument({ blocks: t.body?.blocks ? { v: 1, blocks: t.body.blocks } : null }) || emptyDocument()
  ), []);

  const startFromSaved = useCallback((t: { id: string; name: string; document?: any; body?: any }) => {
    setDoc(applyBrandDefaults(hydrateClauses(openSavedDoc(t), clauses), brandDefaults(kit)));
    if (!title.trim()) setTitle(t.name);
    setResetKey((k) => k + 1);
    setPicking(false);
  }, [clauses, kit, title, openSavedDoc]);

  /**
   * The library's list — §11.9. The shipped templates, the business's own
   * saved ones and the empty page, all as entries with a real picture. The
   * grid, the search and the chips are TemplateLibrary's; the adapter only
   * says what a proposal template is.
   */
  const libraryOpts = useMemo(() => ({
    clauses,
    accent: identity.accent || kit.colours.primary,
    headingFont: kit.fonts.heading,
    bodyFont: kit.fonts.body,
    business: {
      name: identity.name || "Your business",
      tagline: identity.website || "",
      logoUrl: identity.logoUrl || kit.logo_url,
      contactLine: [identity.email, identity.phone].filter(Boolean).join(" · "),
    },
  }), [clauses, identity, kit]);

  const libraryEntries = useMemo(() => [
    ...proposalLibrary(libraryOpts),
    ...savedTemplateEntries(
      savedTemplates.map((t) => ({ id: t.id, name: t.name, description: t.description, document: t.document })),
      (row) => openSavedDoc(savedTemplates.find((x) => x.id === row.id) || row),
      libraryOpts,
    ),
  ], [libraryOpts, savedTemplates, openSavedDoc]);

  /** One id back from the library: a shipped key, a saved row, or the empty page. */
  const startFrom = useCallback((id: string) => {
    if (id === BLANK_TEMPLATE_ID) {
      setDoc(applyBrandDefaults(emptyDocument(), brandDefaults(kit)));
      setResetKey((k) => k + 1);
      setPicking(false);
      return;
    }
    const savedId = savedIdOf(id);
    if (savedId) {
      const row = savedTemplates.find((x) => x.id === savedId);
      if (row) startFromSaved(row);
      return;
    }
    startFromTemplate(id);
  }, [kit, savedTemplates, startFromSaved, startFromTemplate]);

  /* ── Saving ──────────────────────────────────────────────────────────── */
  /**
   * The wire shape.
   *
   * `send` is `merge.fill`'s own mode, and it is what freezes every
   * catalogue-bound widget on the copy that goes to the customer (F.2). A
   * draft save passes nothing and the document comes back by identity.
   */
  const wire = useCallback((send = false) =>
    toWire(doc, { ...ctx, mode: "view", ...docMoney, fill: send ? "send" : "view" }),
    [ctx, doc, docMoney]);

  /**
   * WHAT IS STILL BLANK — ONE RULE, at any depth (2026-09-18).
   *
   * `blankTokens` is the rule and `documentDetails.ts` is where it is written
   * down. This used to be a hand-rolled walk over the top of each column, so a
   * merge tag inside a BOX was invisible to Send: a snow agreement went out
   * with both service-term dates empty, because the cover's key facts are a row
   * container and the two term tags lived in it. The Details group walks the
   * tree; the guard now walks the same one.
   */
  const blanks = useMemo(() => blankTokens(doc, ctx.merge), [doc, ctx.merge]);

  /** Plain words for every token the page uses. ONE map, read by the problems
   *  list, by both Send refusals and by the on-page editor's caption. The
   *  TEMPLATE's own labels win, then the shipped clause packs, then the
   *  platform's catalogue — `plainLabel` is the single ladder. */
  const detailLabels = useMemo(() => {
    const declared = declaredDetails(doc);
    const out: Record<string, string> = {};
    for (const [token, d] of Object.entries(declared)) out[token] = d.label;
    return out;
  }, [doc]);

  /**
   * THE LEFT-PANE COUNTER IS DELETED WITH THE GROUP IT SERVED (11.13.2).
   *
   * Scope, in as many words: *"Deleted with the Details group: its component,
   * **the 'still to fill in' counter in the left pane**, PACK_LABELS as a UI
   * list."* The adapter no longer feeds the engine's `problems` list, so
   * there is no counter and no second jump.
   *
   * ONE mechanism instead, and it is the one 11.13.2 names: **Send** refuses,
   * says what is blank in plain words, and OPENS THE BOX on the first one
   * where it appears on the page. A counter that lives beside a Send button
   * that already says the same thing is a second place for the two to drift,
   * which is how a document went out with two blank dates.
   *
   * `takeMeToTheBlank` is that jump. It is called by both Send buttons.
   */
  const takeMeToTheBlank = useCallback(() => {
    const first = blanks[0];
    if (first) setEditingToken(first);
  }, [blanks]);

  /**
   * Save the document.
   *
   * @param send  email it to the customer
   * @param close leave the builder afterwards. D-36: **Save draft no longer
   *              closes it.** Three of the four builders stayed open and this
   *              one did not, so pressing Save felt like losing the document —
   *              and the only route back burned a "free revision" (D-04).
   *              "Save and close" is now its own button, which is the whole of
   *              what that behaviour was ever for.
   */
  /**
   * @param recipients the people ticked in "Who gets this?" — only for a
   *              proposal that belongs to a consulting project. Present means
   *              the dialog already answered; a failure is thrown back to it so
   *              the sentence shows in the dialog the author is looking at.
   */
  async function save(send: boolean, close = true, recipients?: RecipientInput[]) {
    // N-1 / D-20: a refusal appears AT the button that was pressed. Every one
    // of these used to print in the far-left pane, 1,413px from Send.
    const anchor = send ? "send" : close ? "save-close" : "save";
    if (!title.trim()) { refuse(anchor, "Give the document a title at the top first."); return; }
    // A project's proposal is addressed from the project's people, ticked in
    // the dialog — so it needs no single customer picked here.
    if (send && !contactId && !attachedProjectId) { refuse(anchor, "Pick a customer to send it to, or press Save draft and share the link yourself."); return; }
    if (send && blanks.length) {
      // Assert the PRESENCE of the thing we want, not just the absence of an
      // error: a document sent with {{plow_rate}} on it is the failure. And
      // the names are PLAIN WORDS now — "snow_trigger" was two of the four
      // names a first-time user was shown and told to go and find (D-03).
      // ONE sentence, written down in documentDetails.ts, so the revision's
      // Send below cannot refuse in different words — and the box opens on the
      // first blank, on the page, which is the whole of 11.13.2's jump.
      refuse(anchor, blanksRefusal(blanks, detailLabels));
      takeMeToTheBlank();
      return;
    }
    // Ask WHO before anything is saved or sent: Cancel leaves no trace.
    if (send && attachedProjectId && recipients === undefined) { setPickingRecipients(true); return; }
    setSaved(null); setRefusal(null); setBusy(true);
    try {
      const w = wire(send);
      const payload = {
        contact_id: contactId || null,
        title: title.trim(),
        scope_html: w.scope_html || null,
        blocks: w.blocks,
        document: w.document,
        line_items: w.line_items,
        tax_rate: docMoney.taxRate,
        discount_amount: docMoney.discount,
        valid_until: validUntil || null,
        // The chips the author ticked, PLUS every location a property block or
        // a service plan on the page actually refers to. Accepting opens a job
        // per location from this list; a site priced on the document and
        // missing from it gets no job.
        location_ids: [...new Set([...pickedLocationIds, ...locationsUsedBy(doc)])],
      };
      // liveId, not proposalId: a document created earlier in THIS session is
      // patched, never posted again. That is the whole of D-25's duplicate.
      let id = liveId;
      let number = "";
      if (id) {
        await api.patch(`/proposals/${id}`, payload);
      } else {
        // Born on its project when opened from the project's Proposals tab.
        const body = attachedProjectId ? { ...payload, project_id: attachedProjectId } : payload;
        // A deal card's proposal keeps its deal (SPARK Sales): signing it marks the deal Won.
        const res = await api.post<{ proposal_id: string; proposal_number: string }>("/proposals",
          deal ? { ...body, deal_id: deal.dealId } : body);
        id = (res as any).proposal_id; number = (res as any).proposal_number;
        setLiveId(id);
        if (id) onCreated?.(id);
      }
      let msg = number ? `Saved ${number}.` : "Saved.";
      if (send && id) {
        // The people ticked in "Who gets this?" go with the send; one email
        // each, one recorded row each. An empty list is the dialog's fallback
        // (the customer picked above), which is today's send unchanged.
        const sent = await api.post<{ url: string; emailed_to?: string | null; sent_to?: SentToRow[] }>(
          `/proposals/${id}/send`,
          recipients && recipients.length ? { recipients } : undefined,
        );
        // SPARK Sales Authority: a business that requires a manager's approval
        // answers a rep's Send with a hold, and nothing went to the customer.
        const held = sendAnswerWords(sent as any);
        if (held) { setApprovalTick((n) => n + 1); setPickingRecipients(false); onSaved(`${msg} ${held}`); return; }
        const to = (sent as any).emailed_to;
        const named = sentMessage((sent as any).sent_to);
        msg += named
          ? ` ${named} Their link is ${(sent as any).url}`
          : to
            ? ` Sent to ${to}. Their link is ${(sent as any).url}`
            : ` Sent — the customer's link is ${(sent as any).url}`;
      }
      if (close || send) { setPickingRecipients(false); onSaved(msg); return; }
      // Stay put, and SAY so. A tick that appears and nothing else moving is
      // what "it saved" looks like in every editor a business owner has used.
      setAddedOutside(false);
      setSaved(`${msg} You are still in the builder.`);
    } catch (e) {
      if (recipients !== undefined) throw new Error(`Could not send: ${apiErrorMessage(e)}`);
      refuse(anchor, `Could not save: ${apiErrorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  }

  /* ── Saving a REVISION ───────────────────────────────────────────────── */

  /** The ticks, written straight through: a tick is work done, not a draft. */
  const toggleRequestItem = useCallback(async (index: number) => {
    if (!revision) return;
    const next = requestItems.map((it, i) => (i === index ? { ...it, done: !it.done } : it));
    setRequestItems(next);
    try {
      await api.patch(`/proposals/${revision.proposalId}/revisions/${revision.revisionId}`, { request_items: next });
    } catch (e) {
      // Put it back. A tick that looks saved and is not is worse than one that
      // refuses: the author would work from a list that lies to them — and the
      // sentence goes beside THAT tick, not at the bottom of the pane, because
      // the box visibly un-ticking itself with no word anywhere near it is the
      // same "nothing happened" D-20 was written about.
      setRequestItems(requestItems);
      refuse(requestItemAnchor(index), `Could not save that tick: ${apiErrorMessage(e)}`);
    }
  }, [api, refuse, requestItems, revision]);

  async function saveRevision(send: boolean) {
    if (!revision) return;
    const anchor = send ? "send" : "save";
    if (send && diff.identical) {
      refuse(anchor, "Nothing has changed yet, so there is nothing to send. Edit the document first.");
      return;
    }
    if (send && blanks.length) {
      refuse(anchor, blanksRefusal(blanks, detailLabels));
      takeMeToTheBlank();
      return;
    }
    setSaved(null); setRefusal(null); setBusy(true);
    try {
      const w = wire(send);
      // D-15 — the title is the PROPOSAL's, not the revision's, so a rename in
      // this builder used to be typed, saved and silently reverted. A rename is
      // not a content edit (the same reasoning /link already runs on), so the
      // API takes a title-only PATCH in any status.
      if (title.trim()) {
        await api.patch(`/proposals/${revision.proposalId}`, { title: title.trim() })
          .catch((e) => { throw new Error(`the title could not be saved (${apiErrorMessage(e)})`); });
      }
      await api.patch(`/proposals/${revision.proposalId}/revisions/${revision.revisionId}`, {
        document: w.document,
        request_items: requestItems,
      });
      if (!send) {
        setSaved("Revision saved. The customer still sees the version they were sent.");
        return;
      }
      const sent = await api.post<any>(`/proposals/${revision.proposalId}/revisions/${revision.revisionId}/send`, {
        document: w.document,
        blocks: w.blocks,
        scope_html: w.scope_html || null,
        line_items: w.line_items,
        tax_rate: docMoney.taxRate,
        discount_amount: docMoney.discount,
      });
      const held = sendAnswerWords(sent as any);
      if (held) { setApprovalTick((n) => n + 1); onSaved(held); return; }
      const url = (sent as any)?.data?.public_url || (sent as any)?.public_url;
      onSaved(`Revision v${revMeta?.document_version ?? 2} sent — they must sign it again.${url ? ` Their link is ${url}` : ""}`);
    } catch (e) {
      refuse(anchor, `Could not ${send ? "send" : "save"} the revision: ${apiErrorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  }

  /**
   * "Save as template" — asked in the BUILDER's own dialog, not the browser's.
   *
   * It used to be a `window.prompt`: the browser's grey box, in the browser's
   * words, with a "Cancel" the author reads as cancelling the document. It is
   * the same question M-23 already answers for a saved block — name it, and one
   * line about when to use it — so it is the same dialog (`NameBlockDialog`),
   * and the note is written onto the template so the gallery row says something
   * useful instead of "Saved from …".
   */
  async function saveAsTemplate(name: string, note: string) {
    setNamingTemplate(false);
    setBusy(true);
    try {
      const w = wire();
      await api.post("/proposal-templates", {
        name,
        description: note || (title.trim() ? `Saved from “${title.trim()}”` : null),
        body: { title: title.trim() || null, tax_rate: Number(taxRate) || 0, blocks: w.blocks.blocks },
        document: w.document,
      });
      onSaved(`Saved “${name}” as a template. It is in the gallery for your next document.`);
    } catch (e) {
      refuse(PROPOSAL_ANCHORS.saveTemplate, `Could not save the template: ${apiErrorMessage(e)}`);
    } finally { setBusy(false); }
  }

  /* ── The starting-point step ─────────────────────────────────────────── */
  if (picking) {
    return (
      <TemplateLibrary
        /* NO EYEBROW (D-172, round 2). The reference has no eyebrow line
           anywhere in the editor chrome, and the builder frame already passes
           an empty one — but the gallery that opens FIRST still read
           "OLIVER · DOCUMENT BUILDER" in small caps above its title, so the
           very first thing the author saw was the one line the reference
           never draws. Empty, not removed from the component: three other
           callers of TemplateLibrary are not the builder. */
        eyebrow=""
        open
        onClose={onClose}
        product="oliver"
        title="Start your document"
        subtitle="Every one of these opens in your colors with your details already on it. Pick the one closest to the job, change anything, and save it as your own."
        entries={libraryEntries}
        onPick={startFrom}
      />
    );
  }

  /* ── The builder ─────────────────────────────────────────────────────── */
  return (
    <>
      <BuilderShell
        open
        onClose={onClose}
        adapter="proposal"
        /* Property Maps: greyed with the padlock and the SPARK Pro sentence
           unless the plan answer says allowed: true (propertyMapsTile.ts). */
        lockedKinds={mapsLockedKinds}
        /* D-30's rule, in the one adapter that never took it up (R-1.4).
           Without this the engine's own noun is "page", so the Add-section
           pop-up offered "A ready-made page part" on a document somebody
           signs, and the Page group offered to "Start a new page here" in the
           engine's words rather than this builder's. */
        copy={{
          noun: "document",
          nounPlural: "documents",
          audience: "the customer who reads it",
          paneHeading: "Add to this document",
          paneHint: "Click one to add it where you are, or drag it onto the document.",
          outlineHeading: "This document, top to bottom",
          defaultFontLabel: "This document's own font",
          pageBreakLabel: "Start a new page here",
          emptyHeading: "What goes in this document?",
          emptyHint: "Pick one to start. You can add the rest after.",
          lockedReason: "This part has to stay on the document. You can change the wording inside it, but it cannot be removed.",
        }}
        resetKey={resetKey}
        unsavedOutside={addedOutside}
        /* THE EYE IN THE BAR (D-172, round 2). `BuilderFrame` has drawn one
           all along for any adapter that hands in a preview; the proposal
           builder never did, so the reference's own Preview Changes button
           was missing from the one builder the owner opens first. */
        onPreviewDoc={() => setPreviewing(true)}
        /* THE ADD AREA'S THIRD ROUND BUTTON and the Structure window's own
           AI icon (D-172, round 2). The reference has a pink "Build with AI"
           as the third button in its add area and an `ai-titles` icon in its
           navigator's title bar; ours is Ask ARGUS in both, opening the SAME
           door the bar's button opens. One door, three ways to it. */
        onAskArgus={() => setAskOpen(true)}
        /* OUR ANGIE: one door to the AI, in the bar (D-172). */
        askArgus={
          <button type="button" data-builder-argus onClick={() => setAskOpen(true)}
            title="Ask ARGUS"
            aria-label="Ask ARGUS"
            style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: 28, height: 28, borderRadius: 4, border: "1px solid rgba(255,255,255,0.25)",
              background: "transparent", color: "#FEC82C", cursor: "pointer",
            }}>
            <Sparkles size={15} />
          </button>
        }
        title={
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title this document — e.g. Commercial Service Agreement"
            /* TWO WORDS (D-172, round 2). Every tooltip in the reference's bar
               is one or two: Add Element, Angie, Page Settings, Finder,
               Structure, Preview Changes, Save Options — driven 2026-09-19.
               Ours explained what a title is, in a sentence, in the bar. */
            title="Document Name"
            style={{
              background: "transparent", border: "none", borderBottom: "1px dashed rgba(255,255,255,0.35)",
              color: "#fff", fontSize: 15, fontWeight: 600, outline: "none", width: "100%", minWidth: 0, padding: "0 0 2px",
              overflow: "hidden", textOverflow: "ellipsis",
            }}
          />
        }
        doc={doc}
        onChange={setDoc}
        ctx={ctx}
        /* D-156 — the interception is GONE. "Choose your plan" is a heading, a
           line of copy and a ROW OF CARDS in ONE section now, because a box can
           hold a row; the shell places it like every other ready-made section,
           in one step and therefore in one undo. */
        /* N-1 — the engine's problems mechanism, on the surface that needed it
           most. The counter in the pane, the jump, and the refusal beside the
           button that was pressed all come from these three props. */
        refusal={refusal}
        onDismissRefusal={() => setRefusal(null)}
        /* Clicking the chip the renderer draws round an unfilled merge tag is
           how a value with no record behind it is typed (11.13.2 item 3). */
        onTokenClick={(token) => setEditingToken(token)}
        /* 11.13.2 item 4 — the two product tiles open the ONE picker instead
           of inserting a widget. `false` is the engine's own "I handled it". */
        onInsertWidget={(def, _count, place) => {
          /* PROPERTY MAPS (Brandon, 6 Nov 2026). The pane greys a locked tile
             and refuses its click and drag; this is the other end of the same
             guard, for Find and anything else that inserts by kind. */
          if (isPropertyMapsTile(def.kind)) {
            const lock = propertyMapsTileLock(featureGate.entry(PROPERTY_MAPS_KEY));
            if (lock) { refuse(PROPOSAL_ANCHORS.save, lock.sentence); return false; }
            setMeasureAt(place ?? null);
            setMeasuring(true);
            return false;
          }
          if (!isPickerTile(def.kind)) return true;
          setPickingCatalogue(def.kind as CatalogueTileKind);
          return false;
        }}
        /* THE NINE SECTION TEMPLATES (D-168). Add section — Template shows
           exactly the offer file's list, and every one of them is a Container
           tree of normal widgets the author can take apart. */
        premade={PROPOSAL_SECTION_TEMPLATES}
        premadeTags={SECTION_TEMPLATE_TAGS}
        /* ...and placing **Terms and conditions** opens the clause picker, which
           is where the deleted Terms TILE went. What it drops is still plain
           Heading + Text Editor, with no live link back to the library: a term
           somebody signed must not change because the library did. */
        onPlaceSection={(t) => {
          if (t.key === CLAUSE_TEMPLATE_KEY) setPickingTerms(true);
          return true;
        }}
        onSelectionChange={(s) => setSelection(s ?? null)}
        /* THE CARET FOLLOWS A PICK (R2-3). The other half of the line
           above: what THIS adapter put on the page, handed to the engine so
           it finishes the insert the way it finishes its own. */
        selectLanded={pickLanded}
        /* N-2 — Ctrl+S. The "?" panel advertises it in every builder and this
           was the one that did not honour it. Save draft, which is what the
           other three do: it saves and stays open. */
        onSave={() => { void (revision ? saveRevision(false) : save(false, false)); }}
        swatches={[kit.colours.primary, kit.colours.secondary, kit.colours.accent, kit.colours.text, kit.colours.background]}
        fonts={kit.fonts.catalog.map((f) => f.value)}
        savedTemplates={savedTemplates.map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description,
          /* M-23 — a block and a template are the same saved row; a row holding
             exactly ONE section is a block, so there is one store and two
             lists rather than two stores that can disagree. */
          block: isSavedBlock(t),
          section: (t.document as { sections?: BuilderSection[] } | undefined)?.sections?.[0],
        }))}
        /* M-23 — right-click a section → name it → it is in the library under
           "Your own blocks" and in the "+" picker, on every document from now
           on. Saved through the ONE template store this builder already has. */
        onSaveBlock={async (section, name, note) => {
          try {
            await api.post("/proposal-templates", {
              name,
              description: note || `Your own block, saved from “${title.trim() || "a document"}”`,
              body: { title: null, tax_rate: 0, blocks: [] },
              document: { v: 2, settings: { style: doc.settings.style }, sections: [section] },
            });
            const r = await api.get<any>("/proposal-templates");
            setSavedTemplates(rows<any>(r).map((t: any) => ({
              id: t.proposal_template_id || t.template_id, name: t.name, description: t.description,
              document: t.document, body: t.body,
            })));
            setSaved(`Saved “${name}”. It is under “Your own blocks” whenever you press +.`);
          } catch (e) {
            refuse("save", `Could not save that block: ${apiErrorMessage(e)}`);
          }
        }}
        /* M-22 — this builder's own rows in Find, beside the engine's. */
        findActions={[
          { id: "save-draft", label: "Save draft", hint: "Keep your work and carry on" },
          { id: "send", label: "Send to customer", hint: "Email them a link to this document" },
          { id: "save-template", label: "Save as template", hint: "Start from this next time" },
          { id: "ask-argus", label: "Ask ARGUS", hint: "Have it write or rebuild a section" },
        ]}
        onFindAction={(id) => {
          if (id === "save-draft") { void save(false, false); return; }
          if (id === "send") { void save(true); return; }
          if (id === "save-template") { setNamingTemplate(true); return; }
          if (id === "ask-argus") setAskOpen(true);
        }}
        onOpenTemplate={(t) => { const full = savedTemplates.find((x) => x.id === t.id); if (full) startFromSaved(full); }}
        widgetExtras={(w, sectionId) => (
          <>
          <WidgetExtras
            widget={w} sectionId={sectionId} doc={doc} onChange={setDoc}
            offerings={offerings} clauses={clauses} locations={locations}
            catalogueLoading={catalogueLoading}
            businessTax={businessTax} lookupCoupon={lookupCoupon}
            documentLocationId={documentLocationId}
            onSaveClause={async (c) => {
              const saved = await api.post<any>("/proposal-builder/clauses", c);
              setClauses((prev) => [...prev.filter((x) => x.clause_key !== c.clause_key), (saved as any)]);
            }}
            onSeedClauses={async (pack) => {
              await api.post("/proposal-builder/clauses/seed", { pack });
              const r = await api.get<any>("/proposal-builder/clauses");
              setClauses(rows<ClauseRow>(r));
            }}
            onLoadPropertyFields={async (locationId) => {
              try {
                const r = await lumen.get<any>(`/api/v1/custom-fields/values/property/${locationId}`);
                return rows<any>(r)
                  .filter((f) => String(f.value_text ?? "").trim())
                  .map((f) => ({ label: f.label, value: String(f.value_text), field_key: f.field_key }));
              } catch { return []; }
            }}
            onSavePropertyFields={async (locationId, propRows) => {
              // Written back through the ONE custom-field API, keyed by the
              // field the row came from — a row the author typed by hand with
              // no field behind it stays on the document and is not invented
              // into the property's record.
              const values: Record<string, string> = {};
              for (const r of propRows as any[]) {
                if (r?.field_key) values[r.field_key] = String(r.value ?? "");
              }
              if (!Object.keys(values).length) {
                refuse(PROPOSAL_ANCHORS.propertySave, "These rows are not property fields yet, so there is nothing to save back. Add them in Settings → Custom fields first.");
                return;
              }
              try {
                await lumen.put(`/api/v1/custom-fields/values/property/${locationId}`, { values });
                onSaved("Saved to the property. Your crew sees the same details on the job.");
              } catch (e) {
                refuse(PROPOSAL_ANCHORS.propertySave, `Could not save to the property: ${apiErrorMessage(e)}`);
              }
            }}
          />
          {(w.kind === "price_line" || w.kind === "priced_line") && <SmartPriceHint smart={smart} widgetId={w.id} />}
          </>
        )}
        headerActions={
          <>
            {/* THE CUSTOMER PICKER — one of the agreed differences from the
                reference (D-165 (c)): the reference editor has no customer to
                choose. It used to ride in the modal's `subtitle`, which the
                reference bar has no room for, so it is a control in the bar. */}
            {/* Who it actually went to — the recorded send, not the contact
                the row happens to point at now (scope 2026-10-01 §5). */}
            {sentTo.length > 0 && (
              <div data-sent-to="1" title={sentToLine(sentTo)}
                style={{ fontSize: 11, color: "rgba(255,255,255,0.75)", maxWidth: 260, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {sentToLine(sentTo)}
              </div>
            )}
            <CustomerBar
              search={contactSearch} onSearch={setContactSearch}
              contact={contact} contacts={contacts}
              onPickContact={(id) => { setContactId(id); setPickedContact(contacts.find((c) => c.contact_id === id) || null); }}
              locations={locations} picked={pickedLocationIds} onPickLocations={setPickedLocationIds}
            />
            {/* SPARK Sales Authority: where this proposal stands with a manager's approval. */}
            <ProposalApprovalChip api={api} proposalId={revision ? revision.proposalId : liveId} revisionId={revision ? revision.revisionId : null}
              refreshKey={approvalTick} onDecided={(m) => setSaved(m)} />
            {revision ? (
            <>
              <button type="button" onClick={() => setAskOpen(true)} style={goldBtn}
                title="Ask ARGUS to write, rewrite or build a section. Uses your AI and agent usage.">
                <Sparkles size={13} /> Ask ARGUS
              </button>
              <SaveOptions busy={busy}>
                <button type="button" data-save-draft="1" data-builder-anchor="save" style={saveRow}
                  onClick={() => { void saveRevision(false); }} disabled={busy}
                  title="Save Draft">
                  {busy ? "Working…" : "Save Draft"}
                </button>
                <button type="button" data-save-close="1" data-builder-anchor="save-close" style={saveRow}
                  onClick={() => { void saveRevision(false).then(() => onClose()); }} disabled={busy}
                  title="Save and Close">
                  Save and Close
                </button>
                {/* The reference's View Page, in both menus, so the two menus
                    hold the same rows for the same job. */}
                <button type="button" data-view-page="1" data-builder-anchor="preview" style={saveRow}
                  onClick={() => setPreviewing(true)} disabled={busy}
                  title="View Page">
                  View Page
                </button>
              </SaveOptions>
              <button type="button" data-builder-anchor="send" onClick={() => saveRevision(true)} disabled={busy || diff.identical} style={orangeBtn}
                title={diff.identical
                  ? "Nothing has changed yet — edit the document first"
                  : blanks.length
                    ? `${blanks.length} detail(s) are still blank`
                    : `Send v${revMeta?.document_version ?? 2} to the customer. They must sign it again.`}>
                {busy ? "Working…" : `Send v${revMeta?.document_version ?? 2}`}
              </button>
            </>
          ) : (
            <>
              {/* THE VERB, AND ONE CHEVRON BESIDE IT (D-172).
                  The reference editor's bar ends with Publish and a "Save
                  Options" chevron holding Save Draft, Save as Template and
                  View Page. Ours had three flat buttons in the strip —
                  "Save as template", "Save draft", "Save and close" — which is
                  three of the four widest things in the bar. Ask ARGUS moved
                  to the bar's own AI position, where the reference keeps
                  Angie. */}
              {/* ONE WORD ON THE VERB (D-172, round 3). DRIVEN: the
                  reference's verb button reads "Update" and carries
                  `title="Publish"` — one word, the action, no sentence, and no
                  tooltip node of its own while hovering. Ours carried "Email
                  the customer a link to this document", a sentence on the
                  widest button in the bar. The blanks warning stays: that one
                  says why the button will not do what it says. */}
              {/* THE PROPERTY MAPS BUTTON LIVED HERE and is DELETED (Brandon,
                  6 Nov 2026). Property Maps is a widget in the Elements list
                  now (propertyMapsTile.ts): dropped where the author wants it,
                  locked there unless the plan has SPARK Pro. */}
              <button type="button" data-builder-anchor="send" onClick={() => save(true)} disabled={busy} style={orangeBtn}
                title={blanks.length ? `${blanks.length} detail(s) are still blank` : "Send"}>
                {busy ? "Working…" : "Send to customer"}
              </button>
              <SaveOptions busy={busy}>
                <button type="button" data-save-draft="1" data-builder-anchor="save" style={saveRow}
                  onClick={() => save(false, false)} disabled={busy}
                  title="Save Draft">
                  {busy ? "Working…" : "Save Draft"}
                </button>
                {/* SAVE AND CLOSE STAYS, and it is THE SCREEN LAW that keeps
                    it: `builder-elementor-screen.test.mjs` pins this row as a
                    MENU row (that was D-36, and the law's own point is that
                    the three save actions are rows in one chevron rather than
                    three flat buttons in the strip). The round-2 sheet asked
                    for it to be swapped for View Page; that would need the law
                    edited, so View Page is ADDED beside it and the extra row
                    is recorded as a difference instead. */}
                <button type="button" data-save-close="1" data-builder-anchor="save-close" style={saveRow}
                  onClick={() => save(false, true)} disabled={busy}
                  title="Save and Close">
                  Save and Close
                </button>
                <button type="button" data-builder-anchor={PROPOSAL_ANCHORS.saveTemplate} style={saveRow}
                  onClick={() => setNamingTemplate(true)} disabled={busy}
                  title="Save as Template">
                  Save as Template
                </button>
                {/* THE REFERENCE'S THIRD ROW (D-172, round 2) — it shows the
                    document as its reader gets it. The eye in the bar is the
                    other door to it, and both run the SAME preview. */}
                <button type="button" data-view-page="1" data-builder-anchor="preview" style={saveRow}
                  onClick={() => setPreviewing(true)} disabled={busy}
                  title="View Page">
                  View Page
                </button>
              </SaveOptions>
            </>
            )}
          </>
        }
        /* PAGE SETTINGS (§11.13.1 item 2). The left panel is the widgets panel
           and nothing else, so what is true of the DOCUMENT — what it totals,
           that it saved, what the customer asked to change — is the right-hand
           panel with nothing selected. The Inspector decides that, once, for
           every adapter; this slot just hands it the words. */
        documentExtras={
          <div style={{ fontSize: 11, color: "#5A7A8A", lineHeight: 1.4 }}>
            {/* THE SAME RULE THAT KEEPS THE TOTAL OFF THE PAPER (D-164).
                `withTotalBeforeSignature` obeyed `pricedOnOneBasis` and this
                pane did not, so a snow agreement printed no total on the
                document the customer signs and a running "Total $11,438.00"
                in the corner of the builder — per push plus per application
                plus per month. One rule, three surfaces: the pane, the stored
                row's total (oliver-api) and the Quotes & Proposals amount. */}
            <div data-doc-total={perEventBasis ? "" : totals.total}
              data-pricing-basis={perEventBasis || ""}
              style={{ fontWeight: 600, color: "#0B1C24" }}>
              {perEventBasis
                ? PER_EVENT_SENTENCE
                : totals.total > 0 ? `Total ${money(totals.total, ctx.currency)}` : "No priced lines yet"}
            </div>
            {/* No total comparison on a document that has no single total (priced per event). */}
            <SmartPricePanel smart={smart} doc={doc} noTotal={!!perEventBasis} />
            {/* THE DETAILS GROUP LIVED HERE AND IS DELETED (11.13, 2026-09-19).
                Brandon: "You have all this random details on the side. I never
                asked for any of that." Every blank is typed where it appears
                on the page now — the chip is the control — and the COUNTER
                went with the boxes: there is no "N details still to fill in"
                button anywhere. Send is the one refusal, it names the blanks
                in plain words and it jumps to the first one ON THE PAGE.
                Nothing renders a list of boxes. */}
            {saved && (
              <div data-saved-tick="1" style={{ color: "#047857", marginTop: 6, fontWeight: 600 }}>
                ✓ {saved}
              </div>
            )}
            {revision && (
              <RequestedChanges
                items={requestItems}
                note={revMeta?.request_note || null}
                requestedBy={revMeta?.requested_by || null}
                summary={diffSummary(diff)}
                onToggle={toggleRequestItem}
              />
            )}
            {/* The pane-bottom red line IS DELETED (2026-09-17). Every refusal
                this builder can make now names its own control and the engine
                puts the sentence beside it; a second place for a message to
                land is a second place to miss it. */}
          </div>
        }
      />

      {/* MEASURE THE PROPERTY (SPARK Sales Authority, 22 Oct 2026). The kept
          shapes land where the author is, as priced lines with the measured
          quantity, and the measured map as an Image widget above them. */}
      {measuring && (
        <MeasurePropertyDialog
          onClose={() => { setMeasuring(false); setMeasureAt(null); }}
          deal={deal ? { dealId: deal.dealId, contactId: deal.contactId, title: deal.title } : null}
          proposalId={liveId}
          startAddress={measureStartAddress}
          offerings={offerings}
          onSaved={(msg) => setSaved(msg)}
          onAdd={(r: MeasureResult) => {
            const nodes = measuredNodes(r);
            /* Where the widget was DROPPED; for a click, where the author is,
               and with nothing picked, after the last priced line. */
            const dropped = measureAt ? insertNodesAt(measureAt.doc ?? doc, measureAt.at, nodes) : null;
            if (dropped?.spot) {
              setAddedOutside(true);
              setDoc(dropped.doc);
              setPickLanded(dropped.selection);
            } else {
              placePicked(nodes, "Measured property", selection ? null : measuredLanding(doc));
            }
            setMeasuring(false);
            setMeasureAt(null);
            setSaved(`Added ${r.lines.length} measured line${r.lines.length === 1 ? "" : "s"}${r.exhibit ? " and the measured map" : ""} for ${r.address}.`);
          }}
        />
      )}

      {/* 11.13.2 item 4 — the ONE catalogue picker, multi-select, opened by
          the Product Cards / Product Line Items tiles. What it drops is atomic
          `catalog_card` / `price_line` widgets, never a "products" widget. */}
      {pickingCatalogue && (
        <IadmModal
          open
          size="info"
          product="oliver"
          eyebrow="OLIVER · Products & services"
          title={pickingCatalogue === "product_cards" ? "Add product cards" : "Add priced lines"}
          onClose={() => setPickingCatalogue(null)}
        >
          <div style={{ padding: 16 }}>
            <CatalogueMultiPicker
              offerings={offerings}
              loading={catalogueLoading}
              what={pickingCatalogue === "product_cards" ? "cards" : "lines"}
              onCancel={() => setPickingCatalogue(null)}
              onAdd={(picks) => {
                const nodes = nodesForPicks(pickingCatalogue, picks);
                if (!nodes.length) { setPickingCatalogue(null); return; }
                /* WHERE AN INSERT GOES (G-2), AND WHERE THE CARET GOES AFTER
                   IT (R2-3). The engine's one placement rule: into the
                   selected container, after the selected widget, or into the
                   section the author is in — and then the caret sits on the
                   last thing that landed, so the next thing goes after it and
                   not above it. One Undo still takes the whole pick back,
                   because the document is applied once. */
                placePicked(nodes as Widget[],
                  pickingCatalogue === "product_cards" ? "What we recommend" : "Your pricing");
                setPickingCatalogue(null);
                setSaved(`Added ${nodes.length === 1 && pickingCatalogue === "product_cards" ? picks.length : nodes.length} from your catalog.`);
              }}
            />
          </div>
        </IadmModal>
      )}

      {/* 11.13.2 item 5 — Terms: pick saved clauses, and they land as plain
          Text Editor widgets. No live link back to the library: a term
          somebody signed must not change because the library did. */}
      {pickingTerms && (
        <IadmModal
          open
          size="info"
          product="oliver"
          eyebrow="OLIVER · Your saved terms"
          title="Add terms"
          onClose={() => setPickingTerms(false)}
        >
          <div style={{ padding: 16 }}>
            <ClausePicker
              clauses={clauses}
              onCancel={() => setPickingTerms(false)}
              onAdd={(picked) => {
                const nodes = nodesForClauses(picked);
                if (!nodes.length) { setPickingTerms(false); return; }
                // Where an insert goes, and where the caret goes after it, for
                // the same reason as the catalogue above: a term picked with
                // the caret in a container belongs in that container, not in a
                // new section at the end — and the next one belongs after it.
                placePicked(nodes as Widget[], "Terms");
                setPickingTerms(false);
                setSaved(`Added ${picked.length} term${picked.length === 1 ? "" : "s"}. They are ordinary text now — edit them however you like.`);
              }}
            />
          </div>
        </IadmModal>
      )}

      {/* 11.13.2 item 3 — a fact that lives in no record, typed where it is.
          ONE box, opened by clicking the chip on the page or by the Send
          refusal's jump, writing the ONE store (`settings.merge`). */}
      {editingToken && (
        <TokenBox
          token={editingToken}
          label={plainLabel(editingToken, detailLabels)}
          help={declaredDetails(doc)[editingToken]?.help || tokenHelp(editingToken)}
          value={mergeValues(doc)[editingToken] || ""}
          onSet={(v) => setDoc((d) => setMergeValue(d, editingToken, v))}
          onClose={() => setEditingToken(null)}
        />
      )}

      {/* PREVIEW CHANGES (D-172, round 2) — the document as its reader gets
          it, through the ONE renderer in `view` mode. Not a second view of the
          document: the same `renderDocument` the sent copy and the PDF are
          built from, with the same context, so a preview that looks right and
          a send that does not is impossible by construction. */}
      {previewing && (
        <IadmModal open onClose={() => setPreviewing(false)} product="oliver" eyebrow=""
          title={title.trim() || "Preview"} size="builder" z={70}>
          {/* Design Builder phase 2: the preview is drawn by the engine (Documents
              mode); what is saved and sent is the same document as before. */}
          <div data-proposal-preview style={{ height: "100%" }}>
            <ProposalPreview doc={doc} ctx={ctx} title={title.trim()} kit={kit}
              onApply={(next) => { setDoc(next); setPreviewing(false); }} />
          </div>
        </IadmModal>
      )}

      {/* "Who gets this?" — a project's proposal is sent to the people ticked
          here, pre-ticked by the contractual rule (approver, else billing,
          else the primary; never the whole team). */}
      {pickingRecipients && attachedProjectId && (
        <RecipientPickerDialog
          api={api}
          projectId={attachedProjectId}
          kind="contractual"
          documentLabel={title.trim() || null}
          fallback={contact
            ? `${[contact.first_name, contact.last_name].filter(Boolean).join(" ") || contact.company_name || "the customer"}${contact.email ? ` (${contact.email})` : ""}`
            : null}
          onCancel={() => setPickingRecipients(false)}
          onSend={(recipients) => save(true, true, recipients)}
        />
      )}

      {/* M-23's dialog, reused: "Save as template" asks the same two questions
          in the same box, instead of the browser's `window.prompt`. */}
      {namingTemplate && (
        <NameBlockDialog
          title="Save this as a template"
          intro="It goes in your gallery, in your colors, with your details already on it — pick it as the starting point for your next document."
          defaultName={title.trim() || "Untitled document"}
          nameLabel="What do you call it?"
          noteLabel="One line about when to use it"
          confirmLabel="Save the template"
          onSave={(name, note) => { void saveAsTemplate(name, note); }}
          onClose={() => setNamingTemplate(false)}
        />
      )}

      {askOpen && (
        <AskArgusModal
          api={api}
          context={{
            business_name: identity.name,
            customer_name: ctx.merge["customer.name"],
            property_name: ctx.merge["property.name"],
            services: offerings.map((o) => o.name).slice(0, 40),
            clause_titles: clauses.map((c) => c.title).slice(0, 60),
          }}
          onClose={() => setAskOpen(false)}
          onAccept={(sections) => {
            let next = doc;
            for (const s of sections) next = addSection(next, s as any);
            setDoc(next);
            setResetKey((k) => k + 1);
            setAskOpen(false);
          }}
        />
      )}
    </>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   The customer's requested changes — a side note the author ticks off
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * What they asked for, in their words, beside the document.
 *
 * It is a CHECKLIST rather than a paragraph because the author is working
 * through it: the question they keep asking themselves is "have I done the
 * second thing?", and a paragraph cannot answer that. The note itself is shown
 * underneath in full, so nothing is lost to the splitter.
 *
 * Ticks are saved the moment they are made — a tick is work done, not a draft,
 * and an author who ticks three things and closes the tab has still done them.
 */
function RequestedChanges({
  items, note, requestedBy, summary, onToggle,
}: {
  items: RequestItem[];
  note: string | null;
  requestedBy: string | null;
  summary: string;
  onToggle: (index: number) => void;
}) {
  const done = items.filter((i) => i.done).length;
  return (
    <div style={{
      marginTop: 8, border: "1px solid #FCD34D", background: "#FFFBEB",
      borderRadius: 6, padding: "8px 9px",
    }}>
      <div style={{ fontWeight: 700, color: "#92400E", fontSize: 11, display: "flex", justifyContent: "space-between", gap: 6 }}>
        <span>{requestedBy === "customer" ? "What the customer asked for" : "What this revision changes"}</span>
        {items.length > 0 && <span style={{ fontWeight: 600 }}>{done}/{items.length}</span>}
      </div>

      {items.length > 0 ? (
        <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0, display: "grid", gap: 4 }}>
          {items.map((it, i) => (
            <li key={`${i}-${it.text.slice(0, 12)}`}>
              <label style={{ display: "flex", gap: 6, alignItems: "flex-start", cursor: "pointer", color: it.done ? "#78716C" : "#451A03" }}>
                <input
                  type="checkbox"
                  checked={it.done}
                  data-builder-anchor={requestItemAnchor(i)}
                  onChange={() => onToggle(i)}
                  title={it.done ? "Mark this as not done yet" : "Tick this off once the document covers it"}
                  style={{ marginTop: 2 }}
                />
                <span style={{ textDecoration: it.done ? "line-through" : "none", lineHeight: 1.35 }}>{it.text}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : note ? (
        <div style={{ marginTop: 4, color: "#451A03", whiteSpace: "pre-wrap" }}>{note}</div>
      ) : (
        <div style={{ marginTop: 4, color: "#92400E" }}>
          No note — you started this revision yourself.
        </div>
      )}

      {items.length > 0 && note && (
        <details style={{ marginTop: 6 }}>
          <summary style={{ cursor: "pointer", color: "#92400E", fontSize: 10 }} title="Show the message exactly as they typed it">
            Their message, in full
          </summary>
          <div style={{ marginTop: 4, color: "#451A03", whiteSpace: "pre-wrap" }}>{note}</div>
        </details>
      )}

      <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid #FDE68A", color: "#92400E" }}>
        {summary}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   The customer, picked once
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * The customer, chosen ONCE — by typing, not by scrolling.
 *
 * It was a <select> of the first page of customers, which is fine on the
 * fixture database and useless on a real one: `/contacts` pages at 50, so a
 * business with four hundred customers could not reach most of them, and the
 * one they wanted was never on screen. Typing asks the API, which already
 * matches name, email and company.
 *
 * Once a customer is chosen the bar reads like the design's: the name, the
 * locations this document covers as chips, and "change".
 */
function CustomerBar({
  search, contact, contacts, onSearch, onPickContact, locations, picked, onPickLocations,
}: {
  search: string;
  contact: ContactRow | null;
  contacts: ContactRow[];
  onSearch: (q: string) => void;
  onPickContact: (id: string) => void;
  locations: LocationRow[]; picked: string[]; onPickLocations: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const label = (c: ContactRow) =>
    c.company_name || [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "";

  /* FOUND BY DRIVING IT (D-172, 2026-09-19, :5189 at 1600x1000): with no
     customer chosen this drew the search box AND all twenty-five matches, open,
     in the top bar — because the list rendered on `contacts.length > 0` and
     nothing else. It used to sit in the modal's subtitle, which had a row to
     itself; the reference bar has one row. It is a PILL until it is pressed. */
  if (!contact && !open) {
    return (
      <button type="button" data-customer-pill onClick={() => setOpen(true)}
        title="Choose Customer"
        style={{
          display: "inline-flex", alignItems: "center", gap: 5, flex: "0 0 auto",
          background: "rgba(255,255,255,0.12)", color: "#fff", borderRadius: 999,
          border: "1px solid rgba(255,255,255,0.25)", padding: "3px 10px",
          fontSize: 11, cursor: "pointer",
        }}>
        <UserRound size={12} /> Choose customer
      </button>
    );
  }

  if (contact && !open) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          {contact.company_name ? <Building2 size={12} /> : <UserRound size={12} />}
          <span style={{ background: "rgba(255,255,255,0.12)", borderRadius: 999, padding: "2px 9px", fontWeight: 600 }}>
            {label(contact)}
          </span>
          <button type="button" onClick={() => setOpen(true)} title="Choose a different customer"
            style={{ background: "none", border: "none", color: "#fff", textDecoration: "underline", cursor: "pointer", fontSize: 11 }}>
            change
          </button>
        </span>
        {locations.length > 0 && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            <MapPin size={12} />
            {locations.map((l) => {
              const id = String(l.location_id).toLowerCase();
              const on = picked.includes(id);
              return (
                <button key={id} type="button"
                  title={on ? `${l.name} is covered by this document — click to remove it` : `Add ${l.name} to this document`}
                  onClick={() => onPickLocations(on ? picked.filter((x) => x !== id) : [...picked, id])}
                  style={{
                    borderRadius: 999, padding: "2px 9px", fontSize: 11, cursor: "pointer",
                    border: "1px solid rgba(255,255,255,0.3)",
                    background: on ? "#FFFFFF" : "transparent", color: on ? "#0B1C24" : "#fff",
                  }}>
                  {l.name}{l.city ? ` · ${l.city}` : ""}
                </button>
              );
            })}
          </span>
        )}
      </span>
    );
  }

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, position: "relative" }}>
      <UserRound size={12} />
      <input
        value={search}
        autoFocus
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onChange={(e) => onSearch(e.target.value)}
        placeholder="Type a customer's name…"
        title="Choose Customer"
        data-customer-search="1"
        style={{
          background: "rgba(255,255,255,0.12)", color: "#fff", borderRadius: 999,
          border: "1px solid rgba(255,255,255,0.25)", padding: "3px 10px", fontSize: 11, width: 240, outline: "none",
        }}
      />
      {/* The matches drop only while the box is being used. */}
      {open && contacts.length > 0 && (
        <span style={{
          position: "absolute", top: "100%", left: 20, zIndex: 20, marginTop: 4, background: "#fff",
          border: "1px solid #CBD5E1", borderRadius: 6, boxShadow: "0 8px 24px rgba(0,0,0,.18)",
          maxHeight: 260, overflowY: "auto", minWidth: 280,
        }}>
          {contacts.slice(0, 25).map((c) => (
            <button key={c.contact_id} type="button" title={`Use ${label(c)}`}
              onClick={() => { onPickContact(c.contact_id); onPickLocations([]); setOpen(false); }}
              style={{
                display: "block", width: "100%", textAlign: "left", border: "none", background: "transparent",
                padding: "7px 10px", fontSize: 12, color: "#0B1C24", cursor: "pointer",
              }}>
              {label(c)}
              {c.email && <span style={{ color: "#5A7A8A" }}> · {c.email}</span>}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Widget-specific panels: catalogue, clauses, locations
   ══════════════════════════════════════════════════════════════════════════ */

function WidgetExtras({
  widget, sectionId, doc, onChange, offerings, clauses, locations, catalogueLoading,
  businessTax, lookupCoupon, documentLocationId,
  onSaveClause, onSeedClauses, onLoadPropertyFields, onSavePropertyFields,
}: {
  widget: Widget; sectionId: string; doc: BuilderDocument;
  onChange: (d: BuilderDocument) => void;
  offerings: CatalogOffering[]; clauses: ClauseRow[]; locations: LocationRow[];
  /** The location the WHOLE document is about — the customer/location chip.
   *  A property plan with none of its own is bound to it (D-164). */
  documentLocationId: string;
  /** The business's own sales-tax rate, for the Totals panel. */
  /** `percent: null` is "nobody has said" and is NOT 0% (one home, (c)). */
  businessTax: { percent: number | null; label: string } | null;
  /** Read-only: what a coupon code is worth. It is never redeemed from here. */
  lookupCoupon: (code: string) => Promise<CouponLookup>;
  /** M-24 — the catalogue read has not settled yet. */
  catalogueLoading?: boolean;
  onSaveClause: (c: ClauseRow) => Promise<void>;
  onSeedClauses: (pack: string) => Promise<void>;
  onLoadPropertyFields: (locationId: string) => Promise<Array<{ label: string; value: string }>>;
  onSavePropertyFields: (locationId: string, rows: Array<{ label?: string; value?: string }>) => Promise<void>;
}) {
  /**
   * WRITE THIS WIDGET'S PROPS, WHEREVER IT SITS (V-2, §11.12).
   *
   * FOUND BY DRIVING IT TWICE, INDEPENDENTLY (the verifier's V-2 and the
   * conformance drive, both 2026-09-17, both on `d156/integration`): this
   * hand-rolled `sections.map(columns.map(widgets.map(…)))`, which only ever
   * looks at the TOP of a column. It was wrong in two ways at once.
   *
   *   · It could not reach a widget inside a box, so every control on this
   *     panel was a no-op for one — the catalogue picker ("Use this plan",
   *     loading a price onto a card, which is Brandon's literal ask), the Best
   *     Price tag, the location picker, the clause picker, the logo, a price
   *     line's quantity and unit price, and Totals' tax rate, discount and
   *     coupon. They all appeared to work: the select moved, and the document
   *     did not.
   *   · It was a SECOND writer beside `treeOps.patchNode`, so the one rule the
   *     model enforces there — at most one card in a row carries Recommended
   *     (catalogue F.1.4) — never ran for anything written from here.
   *
   * `patchNode` is the one write, by node id, at any depth — the same one the
   * canvas's typing and the inspector use, and the rule comes with it. The
   * hand-rolled walk is DELETED rather than kept beside it, because two
   * answers to "where is this widget" is how one of them stays wrong.
   */
  const patch = (props: Record<string, unknown>) => {
    onChange(patchNode(doc, widget.id, props));
  };

  const p: any = widget.props || {};

  // A property block needs BOTH: which location it is, and what is being done
  // there. The location picker used to sit in a later branch that an early
  // return never reached, so a block could be priced but never placed.
  /* ONE "Which location" CONTROL, for every widget that is about a site
     (D-33). 11.13.2's Service Location joins the two the upgrade converts,
     rather than declaring a second select with the same label two panels
     apart — which is the exact defect D-33 was opened for. */
  const locationPicker = (widget.kind === "property_plan" || widget.kind === "address_block"
    || widget.kind === "service_location") ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={LBL}>Which location</span>
        <select style={INPUT} value={String(p.locationId || "")}
          title="The location this block is about. Its name and address fill in automatically."
          onChange={async (e) => {
            const locationId = e.target.value;
            // Name the block after the location unless the author has already
            // named it. The totals list one line per site and can only print
            // the name the block carries.
            const loc = locations.find((l) => String(l.location_id).toLowerCase() === locationId);
            const heading = String(p.heading || "").trim() || loc?.name || "";
            patch({ locationId, heading });
            if (widget.kind === "property_plan" && locationId) {
              const planRows = await onLoadPropertyFields(locationId);
              if (planRows.length) patch({ locationId, heading, rows: planRows });
            }
          }}>
          <option value="">Choose a location…</option>
          {locations.map((l) => (
            <option key={String(l.location_id)} value={String(l.location_id).toLowerCase()}>
              {l.name}{l.city ? ` · ${l.city}` : ""}
            </option>
          ))}
        </select>
      </div>
      {/* D-164 — SAY WHICH, and offer the change. A plan that took the
          document's own location says so in plain words, so the author is
          never wondering whose property sheet they are filling in. */}
      {widget.kind === "property_plan" && !!documentLocationId
        && String(p.locationId || "").toLowerCase() === documentLocationId.toLowerCase() && (
        <div data-plan-from-document="1" style={{ fontSize: 10, color: "#5A7A8A", lineHeight: 1.4 }}>
          This is the location chosen for the whole document
          {planLocationName(locations, documentLocationId)
            ? ` — ${planLocationName(locations, documentLocationId)}` : ""}.
          Pick another above to point this page somewhere else.
        </div>
      )}
      {widget.kind === "property_plan" && p.locationId && (
        <button type="button" style={miniBtn} data-builder-anchor={PROPOSAL_ANCHORS.propertySave}
          title="Save what is on this page back to the property, so the crew sees the same sheet on the job"
          onClick={() => onSavePropertyFields(String(p.locationId), Array.isArray(p.rows) ? p.rows : [])}>
          Save these details to the property
        </button>
      )}
    </div>
  ) : null;

  /* ── 11.13.2 — the three record-bound widgets ────────────────────────── */

  if (widget.kind === CUSTOM_FIELD_KIND) {
    const choice = choiceOf(p);
    const retyped = isRetyped(p) && choice ? [choice.field] : [];
    return (
      <div data-record-panel={choice ? choice.record : ""} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {/* The ONE location control, shared with every other site widget. It is
            null unless this field comes out of a SERVICE LOCATION: the document
            has one customer and one business, chosen in the top bar, and a
            picker for either would ask a question already answered. */}
        {choice && choice.record === "service_location" ? locationPicker : null}
        {/* PUT IT BACK, per field. F.2's own words and F.2's own writer, so a
            field retyped on a Customer block is undone exactly the way a price
            retyped on a product card is. */}
        {retyped.length > 0 ? (
          <div data-record-overrides="1" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={LBL}>{TYPED_NOT_LIVE}</span>
            <div style={{ fontSize: 10, color: "#5A7A8A", lineHeight: 1.4 }}>
              These stopped following the record when you typed over them.
            </div>
            {retyped.map((key) => (
              <button key={key} type="button" style={miniBtn} data-put-back={key}
                title={`${PUT_IT_BACK} — this field follows your own record again`}
                onClick={() => patch(putCustomFieldBackProps(p))}>
                {PUT_IT_BACK}: {choice ? choice.label : key}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 10, color: "#5A7A8A", lineHeight: 1.4 }}>
            This comes straight from your own records and changes when the customer
            does. Type over it on the page and it stops following — you can put it
            back from here.
          </div>
        )}
      </div>
    );
  }

  /* ── D-156's atomic widgets ─────────────────────────────────── */

  if (widget.kind === "card") {
    return <TagControls widget={widget} patch={patch} />;
  }

  if (widget.kind === "catalog_card") {
    return (
      <CatalogCardPanel
        widget={widget} sectionId={sectionId} doc={doc} onChange={onChange}
        offerings={offerings} catalogueLoading={catalogueLoading} patch={patch}
      />
    );
  }

  if (widget.kind === "price_line") {
    return (
      <>
        <CatalogPicker
          offerings={offerings}
          loading={catalogueLoading}
          label="Fill from Products &amp; Services"
          /* ONE WRITER for a catalogue pick (D-164): it resets How many to 1
             and brings the price's own unit label with it, so a per-1,000-sq-ft
             rate can never land on a line still counting 165 of something
             else. `priceLinePropsFromCatalogue` is that writer, and it is the
             one the pricing table's branch below uses too. */
          onPick={(o, price) => patch(priceLinePropsFromCatalogue(buildPick(o, price).parts))}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ ...FIELD_COL, flex: 1 }}>
            <span style={LBL}>How many</span>
            <input type="number" min={0} step="1" style={INPUT} data-price-qty="1"
              title="How many of these the customer is buying"
              value={Number(p.quantity ?? 1)}
              onChange={(e) => patch({ quantity: Number(e.target.value) || 0 })} />
          </div>
          <div style={{ ...FIELD_COL, flex: 1 }}>
            <span style={LBL}>Price each</span>
            <input type="number" min={0} step="0.01" style={INPUT} data-price-unit="1"
              title="What one of them costs. The line and the total follow it."
              value={Number(p.unit_price ?? 0)}
              onChange={(e) => patch({ unit_price: Number(e.target.value) || 0 })} />
          </div>
        </div>
        {/* WHAT ONE OF THEM IS. Filled from the catalogue price's own label,
            and typeable for a line nobody loaded. It prints beside the rate on
            the canvas, the customer's page and the PDF, so "How many" can
            never be read as a count when it is a measurement. */}
        <div style={FIELD_COL}>
          <span style={LBL}>What one of them is</span>
          <input style={INPUT} data-price-unit-label="1"
            placeholder="e.g. Per 1,000 sq ft, or Per push"
            title="The unit the price is charged on. It is printed beside the rate."
            value={String(p.unit_label ?? "")}
            onChange={(e) => patch({ unit_label: e.target.value })} />
        </div>
        {String(p.help ?? "").trim() && (
          <div data-price-help="1" style={{ fontSize: 10, color: "#94A3B8", lineHeight: 1.4 }}>
            {String(p.help)}
          </div>
        )}
        <TagControls widget={widget} patch={patch} />
      </>
    );
  }

  if (widget.kind === "totals") {
    return <TotalsPanel widget={widget} patch={patch} businessTax={businessTax} lookupCoupon={lookupCoupon} />;
  }

  // D-156: `property_block` is DELETED — a property is a box holding an
  // address block and its own priced lines, and each of those has its own
  // panel. What is left here is the rate card and the priced line.
  if (widget.kind === "pricing_table" || widget.kind === "price_line" || widget.kind === "priced_line") {
    return (
      <>
      {locationPicker}
      <CatalogPicker
        offerings={offerings}
        loading={catalogueLoading}
        label={widget.kind === "pricing_table" ? "Add a service to the table" : "Fill from Products & Services"}
        onPick={(o, price) => {
          const pick = buildPick(o, price);
          if (widget.kind === "pricing_table") {
            patch({
              rows: [...(Array.isArray(p.rows) ? p.rows : []), {
                name: pick.parts.name,
                // D-09: the BASIS the catalogue carries, in plain words — "per
                // push", "per visit", "monthly", "one-time". It was
                // `cadenceOf(price) || price.label || "Each visit"`, and
                // cadenceOf said "billed monthly" for every per-push tier
                // because that is how the tiers bill; the tier's own label says
                // what the customer is buying and now wins. "Each visit" was
                // invented here and is gone.
                basis: basisOf(price),
                // D-29: $1,200.00, not $1200.00. toFixed has no separator.
                rate: fmtMoney(pick.parts.unit_price),
                offering_id: pick.parts.offering_id, price_id: pick.parts.price_id,
              }],
            });
          } else {
            // The SAME writer the price-line branch above uses (D-164).
            patch(priceLinePropsFromCatalogue(pick.parts));
          }
        }}
      />
      </>
    );
  }

  if (widget.kind === "clauses") {
    const used = new Set((Array.isArray(p.items) ? p.items : []).map((i: any) => i?.clause_key).filter(Boolean));
    const byCategory = new Map<string, ClauseRow[]>();
    for (const c of clauses) {
      const k = (c as any).category || "Other";
      byCategory.set(k, [...(byCategory.get(k) || []), c]);
    }
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={LBL}>From your clause library</span>
        {!clauses.length && (
          <div style={{ border: "1px dashed #CBD5E1", borderRadius: 6, padding: 10, fontSize: 11, color: "#5A7A8A" }}>
            Your library is empty. Start from a pack and edit the words — they become yours.
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <button type="button" style={miniBtn} title="Add the snow & ice starter clauses to your library"
                onClick={() => void onSeedClauses("snow_ice")}>Snow &amp; ice</button>
              <button type="button" style={miniBtn} title="Add the general service-business clauses to your library"
                onClick={() => void onSeedClauses("general")}>General</button>
            </div>
          </div>
        )}
        <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          {[...byCategory.entries()].map(([cat, list]) => (
            <div key={cat}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", marginBottom: 3 }}>{cat}</div>
              {list.map((c) => (
                <button key={c.clause_key} type="button" disabled={used.has(c.clause_key)}
                  title={used.has(c.clause_key) ? "Already on this page" : `Add “${c.title}” to this section`}
                  onClick={() => patch({ items: [...(Array.isArray(p.items) ? p.items : []).filter((i: any) => (i?.title || i?.body)), { title: c.title, body: c.body, clause_key: c.clause_key }] })}
                  style={{
                    ...miniBtn, width: "100%", justifyContent: "flex-start", marginBottom: 3,
                    opacity: used.has(c.clause_key) ? 0.45 : 1,
                  }}>
                  <Plus size={11} /> {c.title}
                </button>
              ))}
            </div>
          ))}
        </div>
        <button type="button" style={miniBtn} title="Save the clauses on this section back to your library so every document can use them"
          onClick={async () => {
            for (const i of (Array.isArray(p.items) ? p.items : [])) {
              const t = String(i?.title || "").trim();
              if (!t || !String(i?.body || "").trim()) continue;
              const key = (i?.clause_key || t.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")).slice(0, 80);
              await onSaveClause({ clause_key: key, title: t, body: String(i.body), ...(i?.category ? { category: i.category } : {}) } as ClauseRow);
            }
          }}>
          Save these clauses to my library
        </button>
      </div>
    );
  }

  // D-39 — the title band's logo. §8 req 1 says every part of the title page
  // is editable; this was the one part that was not.
  if (widget.kind === "doc_header") {
    const current = String(p.logoUrl || "");
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={LBL}>Logo on this document</span>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          <button type="button" data-logo="brand"
            style={{ ...miniBtn, background: !current ? "#0B6E8C" : "#fff", color: !current ? "#fff" : "#334155" }}
            title="Use the logo from your brand settings — the one every document wears"
            onClick={() => patch({ logoUrl: "" })}>Your brand logo</button>
          <button type="button" data-logo="none"
            style={{ ...miniBtn, background: current === "none" ? "#0B6E8C" : "#fff", color: current === "none" ? "#fff" : "#334155" }}
            title="No picture — your business name in its place"
            onClick={() => patch({ logoUrl: "none" })}>No logo</button>
          <label style={{ ...miniBtn, cursor: "pointer" }}
            title="Upload a picture for this document only. PNG, JPG or SVG, up to 200 KB.">
            Upload a picture
            <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" data-logo-upload="1"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                // 200 KB, said out loud: the whole document is capped at 1 MB
                // on the way into document_json, and a 4 MB logo would take
                // the save down with a message about bytes.
                if (file.size > 200 * 1024) {
                  patch({ logoError: "That picture is larger than 200 KB. Save a smaller copy and try again." });
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => patch({ logoUrl: String(reader.result || ""), logoError: "" });
                reader.readAsDataURL(file);
              }} />
          </label>
        </div>
        {current && current !== "none" && (
          <img src={current} alt="" style={{ maxHeight: 44, maxWidth: "100%", objectFit: "contain", alignSelf: "flex-start" }} />
        )}
        {p.logoError && <span style={{ fontSize: 10, color: "#B91C1C" }}>{String(p.logoError)}</span>}
      </div>
    );
  }

  if (locationPicker) return locationPicker;

  if (widget.kind === "key_value_table" || widget.kind === "property_plan") {
    return (
      <button type="button" style={miniBtn} title="Add another row to this list"
        onClick={() => patch({ rows: [...(Array.isArray(p.rows) ? p.rows : []), { label: "", value: "" }] })}>
        <Plus size={11} /> Add a row
      </button>
    );
  }

  return null;
}

/* `ComparisonCardsPanel` LIVED HERE and is DELETED (D-156, integration).

   It was the inspector for the `comparison_cards` composite: a catalogue
   picker that filled several cards at once, a field per card in tab order,
   and "Use this plan" per card. Every one of those is now a control on ONE
   card, in `widgets/card.ts` and `widgets/productCard.ts`, because a card is
   a widget: the picker is the catalogue card's own, the fields are its
   controls, and "Use this plan" is a button on the card it belongs to. The
   composite is deleted from the registry, from the renderers and from every
   stored document by the upgrade on the way in, so a panel for it would be a
   panel nothing can ever open. */


/* `scrollToToken` LIVED HERE and is deleted (A-1 / N-1), and so is the engine
   problems feed that replaced it (11.13.2). There is ONE jump on this screen:
   Send refuses, names the blanks in plain words and opens the box on the first
   one where it appears on the page. See `takeMeToTheBlank`. */

/* ══════════════════════════════════════════════════════════════════════════
   D-156 — the panels the atomic widgets need, and only the adapter can draw
   ══════════════════════════════════════════════════════════════════════════

   A widget's own fields are typed ON THE PAGE (every run with a `data-edit`
   path) or in the shared inspector's Content group. What is here is the three
   things the ENGINE cannot know: which of THIS business's products a card is
   bound to, what THIS business's tax rate is, and what a coupon code of theirs
   is worth. Exactly the reasoning D-33 settled for "Which location". */

export interface CouponLookup {
  ok: boolean;
  message?: string;
  coupon?: { code: string; percentOff: number | null; amountOff: number | null };
}

const FIELD_COL: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4 };

/**
 * ADD A TAG TO THIS CARD (D-157).
 *
 * Brandon: *"cards has a recommended section … add tag to this card … Best
 * Price & Most Popular"*. Three presets because those are the three he named,
 * a free-text box because the fourth one is somebody's own words, and a colour
 * beside it because "Best Price" in the same blue as everything else is not a
 * tag anybody notices. "Your brand colour" is the default and the first
 * choice, so a tag belongs to the business unless it is meant to shout.
 */
function TagControls({ widget, patch }: { widget: Widget; patch: (props: Record<string, unknown>) => void }) {
  const tag = tagOf(widget.props);
  /* EVERY WRITE GOES THROUGH `ribbonProps` (widgets/ribbon.ts), which spells
     the ribbon the way the price table does — `show_ribbon` + `ribbon_title` +
     `ribbon_color` + `ribbon_preset` — and clears every older spelling in the
     same write. And the six presets are the module's, not a copy: the
     one-Recommended-per-row rule is keyed on the PRESET, so a second list
     here would be a second answer to "which card is the recommended one". */
  return (
    <div style={FIELD_COL}>
      <span style={LBL}>Ribbon on this card</span>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {RIBBON_PRESETS.map((preset) => (
          <button key={preset.preset} type="button" data-tag-preset={preset.text}
            style={{
              ...miniBtn,
              background: tag?.preset === preset.preset ? "#0B6E8C" : "#fff",
              color: tag?.preset === preset.preset ? "#fff" : "#334155",
            }}
            title={preset.preset === "recommended"
              ? "Put “Recommended” on this card. Only one card in a row can have it — putting it here takes it off the others."
              : `Put “${preset.text}” on this card`}
            onClick={() => patch(ribbonProps({ text: preset.text, colour: preset.colour, preset: preset.preset }))}>
            {preset.text}
          </button>
        ))}
        <button type="button" data-tag-clear="1" style={miniBtn} title="Take the ribbon off this card"
          onClick={() => patch(ribbonProps(null))}>No ribbon</button>
      </div>
      <input style={INPUT} value={tag?.text || ""} data-tag-text="1"
        placeholder="Or type your own — “Best for corner lots”"
        title="The words on the ribbon at the top of the card"
        onChange={(e) => {
          const text = e.target.value;
          patch(ribbonProps(text.trim() ? { text, colour: tag?.colour || "", preset: "custom" } : null));
        }} />
      {tag && (
        <select style={INPUT} value={tag.colour || ""} data-tag-colour="1"
          title="The color of the ribbon"
          onChange={(e) => patch({ ribbon_color: e.target.value })}>
          {TAG_COLOURS.map((c) => <option key={c.label} value={c.value}>{c.label}</option>)}
        </select>
      )}
    </div>
  );
}

/**
 * A bound field's name, in a business owner's words.
 *
 * The Binding section's `overrides` are keyed by the FIELD, and "title" and
 * "bullets" are the model's words rather than the author's. One map, beside
 * the sentence that reads them.
 */
/**
 * PLAIN WORDS FOR ONE RECORD FIELD — the label the page itself prints.
 *
 * "Put it back: name" was the raw key on a screen, which is the thing
 * `plainLabel` exists to stop happening to merge tokens and had no equivalent
 * here. The widget's own field list already holds the words, so there is one
 * place they are written and the panel and the page cannot disagree.
 */
/* `recordFieldLabel` LIVED HERE and is DELETED (D-167). A Custom Field knows
   its own field, so the panel reads the choice's label and there is nothing
   to look up. */

function plainFieldName(key: string): string {
  const NAMES: Record<string, string> = {
    title: "the name", heading: "the name",
    description: "the description",
    bullets: "what is included", features_list: "what is included",
    price: "the price", per: "the billing period", period: "the billing period",
  };
  return NAMES[key] || key;
}

/**
 * THE PRODUCT CARD — bound to the catalogue, live, with "Use this plan".
 *
 * Brandon: *"product cards where they can directly load products/services from
 * their actual Product Catalog"*. Picking a product writes the BINDING plus a
 * snapshot of what the catalogue said; the card draws the live figure whenever
 * the builder is holding the catalogue and the snapshot everywhere else (the
 * customer's page and the PDF, where there is no catalogue in the request).
 *
 * "Use this plan" is unchanged in meaning from the old tier block: the card is
 * an OFFER and never sums, and pressing this puts a `price_line` under it —
 * which is money, and which the total counts. Pressing it on a second card
 * replaces the line rather than adding one, because the customer buys one.
 */
function CatalogCardPanel({
  widget, sectionId, doc, onChange, offerings, catalogueLoading, patch,
}: {
  widget: Widget; sectionId: string; doc: BuilderDocument;
  onChange: (d: BuilderDocument) => void;
  offerings: CatalogOffering[];
  catalogueLoading?: boolean;
  patch: (props: Record<string, unknown>) => void;
}) {
  const p: any = widget.props || {};
  const binding = bindingOf(p);
  const resolved = resolveCatalogCard(p, offerings);
  const live = findInCatalogue(binding, offerings);
  const overridden = overriddenFields(p);

  // THE BINDING SECTION's own writer (F.2): `_ia_source` + `_ia_selection` +
  // `_ia_snapshot`, through `selectionProps`, which also clears the four loose
  // spellings so a binding cannot come back from a key nothing reads.
  const bind = (o: CatalogOffering, price: CatalogPrice | null) => patch({
    ...selectionProps("oliver:catalogue", {
      offeringId: String(o.offering_id), priceId: String(price?.price_id || ""),
    }),
    _ia_snapshot: snapshotFrom(o, price),
  });

  const usePlan = () => {
    const line = makeWidget("price_line", {
      name: resolved.title,
      description: resolved.description,
      bullets: resolved.bullets,
      quantity: 1,
      unit_price: resolved.amount,
      cadence: resolved.cadence,
      // The line carries the SAME Binding section the card does, in the same
      // names — which is what makes "learn it once" true (F.2).
      ...selectionProps("oliver:catalogue", {
        offeringId: binding?.offeringId || "", priceId: binding?.priceId || "",
      }),
      fromCards: widget.id,
    });
    /**
     * BESIDE THE CARD, AT ANY DEPTH (V-2).
     *
     * Both halves of this used to read the top of a column only. So for the
     * card Brandon actually builds — one of two in a row inside a box —
     * "Use this plan" filtered nothing (a stale line inside the box stayed,
     * and a second press added a second line, which the total then counted
     * TWICE) and then dropped the new line at index 0 of the section's FIRST
     * column, nowhere near the card that was pressed.
     *
     * `walkWidgets` finds the old line wherever it is; `insertNode` puts the
     * new one directly after the card among its own siblings — one card, one
     * line, in the box the author is looking at.
     */
    const next = removeWidgetsWhere(doc, (w) => (w.props as any)?.fromCards === widget.id);
    onChange(insertBeside(next, widget.id, line));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <CatalogPicker
        offerings={offerings}
        loading={catalogueLoading}
        label={binding ? "Load a different product or service" : "Load one of your products or services"}
        onPick={bind}
      />

      {binding && (
        <>
          <div style={{ fontSize: 11, color: "#5A7A8A", lineHeight: 1.45 }} data-catalog-source={resolved.source}>
            {resolved.source === "live"
              ? `Showing ${live?.offering.name} at today's catalog price. Change the price in Products & Services and this card follows it.`
              : "This card is showing the price it was loaded with — your catalog is not open here. Reopen the builder to refresh it."}
          </div>
          <button type="button" style={miniBtn} data-use-plan={widget.id}
            title="Put this plan on the document as a priced line, so it counts towards the total"
            onClick={usePlan}>
            Use this plan
          </button>
          {/* "TYPED, NOT LIVE" and "PUT IT BACK" (catalogue F.2). The words
              are the Binding section's own, from `widgets/binding.ts`, so the
              canvas, the inspector and every other bound widget say the same
              thing about the same state. */}
          {overridden.length > 0 && (
            <div style={FIELD_COL} data-overridden={overridden.join(",")}>
              <span style={{ fontSize: 11, color: "#B45309", lineHeight: 1.45 }}>
                {TYPED_NOT_LIVE} — {overridden.map(plainFieldName).join(", ")}.
                {" "}These stay as you typed them and no longer follow your catalog.
              </span>
              <button type="button" style={miniBtn} data-clear-overrides="1"
                title="Throw away the words you typed over this card and show the catalog's own again"
                onClick={() => patch(putItBackProps())}>
                {PUT_IT_BACK}
              </button>
            </div>
          )}
          {/* The Binding section's `refresh`, all THREE modes (catalogue F.2).
              A document a customer has been sent must keep the price they were
              quoted; a published page can be pinned at publish; a draft being
              written should follow the catalogue. */}
          <div style={FIELD_COL}>
            <span style={LBL}>Keep the price up to date</span>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              {REFRESH_MODES.map((m) => (
                <button key={m.value} type="button" data-refresh={m.value}
                  style={{
                    ...miniBtn,
                    background: resolved.refresh === m.value ? "#0B6E8C" : "#fff",
                    color: resolved.refresh === m.value ? "#fff" : "#334155",
                  }}
                  title={m.help}
                  onClick={() => patch({ refresh: m.value })}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {/* `on_empty`, all THREE values. A bound card whose row is gone. */}
          <div style={FIELD_COL}>
            <span style={LBL}>When there is nothing to show</span>
            <select style={INPUT} data-on-empty="1" value={onEmptyOf(p)}
              title="What a customer sees if the product this is bound to is no longer there"
              onChange={(e) => patch({ on_empty: e.target.value })}>
              {ON_EMPTY_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <button type="button" style={miniBtn} data-unbind="1"
            title="Stop this card following a product. What is on it stays as typed words."
            onClick={() => patch(selectionProps("oliver:catalogue", {}))}>
            Unlink from the catalog
          </button>
        </>
      )}

      <TagControls widget={widget} patch={patch} />
    </div>
  );
}

/**
 * THE TOTALS PANEL — subtotal, tax rate, discount, coupon (D-157).
 *
 * Every number typed here is written ONTO the widget, never looked up at
 * render time: the customer's page and the signed PDF are drawn by a server
 * holding no tax table and no coupon table, and a figure that only existed in
 * the editor is the defect §11.10 recorded twice over.
 */
function TotalsPanel({ widget, patch, businessTax, lookupCoupon }: {
  widget: Widget;
  patch: (props: Record<string, unknown>) => void;
  /** `percent: null` is "nobody has said" and is NOT 0% (one home, (c)). */
  businessTax: { percent: number | null; label: string } | null;
  lookupCoupon: (code: string) => Promise<CouponLookup>;
}) {
  const s = totalsSettings(widget.props);
  const [code, setCode] = useState(s.coupon?.code || "");
  const [note, setNote] = useState("");
  // The rate box is offered whenever the document is taxed at all — in
  // business mode it is read-only and shows what resolved.
  const taxOn = s.taxMode !== "none";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* THE TAX CONTROL IS THE WIDGET'S OWN, and there is exactly one of
          it (landed 2026-09-17). This panel used to draw a second Tax
          select and rate box beside it, so the author saw TWO groups both
          labelled "Tax", with different words for the same three choices,
          writing the same three props. The widget definition
          (`widgets/totals.ts`) is the one kept: it renders wherever a
          Totals block is offered — a proposal, a send, a landing page —
          and it holds the canonical names.

          Nothing the author could read is lost. The rate itself is on the
          page: the tax row reads "Tax 7.25% · State + county", which is
          what the deleted sentence said. And when the business has NO rate,
          the canvas prints `NO_BUSINESS_RATE_SENTENCE` beside the block
          (`renderTotals`, author only) rather than taxing at zero in
          silence. Discount and Coupon stay here: they are this document's
          own money and are drawn nowhere else. */}
      <div style={FIELD_COL}>
        <span style={LBL}>Discount</span>
        <input type="number" min={0} max={100} step="0.1" style={INPUT} data-discount-pct="1"
          title="A percentage off the subtotal"
          value={Number(s.discountPercent || 0)}
          onChange={(e) => patch({ discountPercent: Number(e.target.value) || 0 })} />
        <span style={{ fontSize: 10, color: "#94A3B8" }}>Percent off the subtotal. Leave it at 0 for none.</span>
      </div>

      <div style={FIELD_COL}>
        <span style={LBL}>Coupon code</span>
        <div style={{ display: "flex", gap: 5 }}>
          <input style={{ ...INPUT, flex: 1 }} value={code} data-coupon-code="1"
            placeholder="SPRING25"
            title="One of your own coupon codes. We check what it is worth and put it on the document."
            onChange={(e) => { setCode(e.target.value); setNote(""); }} />
          <button type="button" style={miniBtn} data-coupon-apply="1"
            title="Check this code and take it off the total"
            onClick={async () => {
              const r = await lookupCoupon(code);
              if (!r.ok || !r.coupon) { setNote(r.message || "We could not find that code."); return; }
              patch({ coupon: r.coupon });
              setNote(r.coupon.percentOff
                ? `${r.coupon.code} takes ${r.coupon.percentOff}% off.`
                : `${r.coupon.code} takes ${fmtMoney(Number(r.coupon.amountOff || 0))} off.`);
            }}>Use it</button>
        </div>
        {s.coupon && (
          <button type="button" style={miniBtn} data-coupon-clear="1"
            title="Take this coupon off the document"
            onClick={() => { patch({ coupon: null }); setCode(""); setNote(""); }}>
            Take “{s.coupon.code}” off
          </button>
        )}
        {note && <span style={{ fontSize: 10, color: "#5A7A8A" }} data-coupon-note="1">{note}</span>}
        <span style={{ fontSize: 10, color: "#94A3B8" }}>
          Nothing is redeemed while you are writing. The coupon is counted when the work is invoiced.
        </span>
      </div>
    </div>
  );
}

/* `CatalogPicker` LIVED HERE and is DELETED (D-156 stream B). There were two
   catalogue pickers — this one, which every money widget used, and an
   unreachable one in components/oliver/ProposalCatalogPicker.tsx that nothing
   imported. It moved into that file, beside `buildPick` and `cadenceOf`, which
   are the readers it depends on; the unreachable one is gone. One picker,
   opened from the product card, the priced line, the pricing table and the
   property block. */

/* ══════════════════════════════════════════════════════════════════════════
   Ask ARGUS
   ══════════════════════════════════════════════════════════════════════════ */

function AskArgusModal({ api, context, onClose, onAccept }: {
  api: ProposalApi;
  context: Record<string, unknown>;
  onClose: () => void;
  onAccept: (sections: unknown[]) => void;
}) {
  const [instruction, setInstruction] = useState("");
  const [scope, setScope] = useState<"section" | "document">("section");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ sections: any[]; note: string } | null>(null);

  async function ask() {
    setBusy(true); setError(null);
    try {
      const r = await api.post<any>("/proposal-builder/argus/draft", { instruction, scope, context });
      setResult((r as any).data ?? r);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally { setBusy(false); }
  }

  return (
    <IadmModal open onClose={onClose} product="argus" eyebrow="Ask ARGUS" z={70}
      title="Have ARGUS draft this for you"
      subtitle="ARGUS writes sections you can then edit like anything else. It never invents a price."
      size="info"
      footer={
        <>
          <button type="button" style={ghostDark} onClick={onClose} title="Close without adding anything">Cancel</button>
          {result
            ? <button type="button" style={orangeBtn} title="Add these sections to the end of the document"
              onClick={() => onAccept(result.sections)}>Add {result.sections.length} section{result.sections.length === 1 ? "" : "s"}</button>
            : <button type="button" style={orangeBtn} disabled={busy || !instruction.trim()} onClick={ask}
              title="Send this to ARGUS. Uses your AI and agent usage.">{busy ? "Thinking…" : "Ask ARGUS"}</button>}
        </>
      }>
      <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {(["section", "document"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setScope(k)}
              title={k === "section" ? "One section" : "Several sections — a whole document"}
              style={{ ...miniBtn, background: scope === k ? "#0B1C24" : "#fff", color: scope === k ? "#fff" : "#334155" }}>
              {k === "section" ? "One section" : "A whole document"}
            </button>
          ))}
        </div>
        <textarea value={instruction} onChange={(e) => setInstruction(e.target.value)} rows={4} style={{ ...INPUT, resize: "vertical" }}
          placeholder="e.g. Write a scope-of-services section for commercial snow plowing with a 2 inch trigger"
          title="Say what you want in plain English" />
        {error && <div style={{ fontSize: 12, color: "#B91C1C" }}>{error}</div>}
        {result && (
          <div style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12, background: "#F8FAFC" }}>
            <div style={{ fontSize: 12, color: "#5A7A8A", marginBottom: 8 }}>{result.note}</div>
            {result.sections.map((s: any, i: number) => (
              <div key={i} style={{ fontSize: 12, marginBottom: 6 }}>
                <strong>{s.label || `Section ${i + 1}`}</strong>
                <span style={{ color: "#5A7A8A" }}> — {s.columns?.[0]?.widgets?.length ?? 0} part(s)</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 10, color: "#94A3B8" }}>
          ARGUS returns sections, never finished markup, so everything it writes stays editable on the page.
        </div>
      </div>
    </IadmModal>
  );
}

/* ── small shared bits ───────────────────────────────────────────────────── */

const LBL: React.CSSProperties = { fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#5A7A8A" };
const INPUT: React.CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 4, padding: "6px 8px", fontSize: 12, background: "#fff", color: "#0B1C24", width: "100%" };
const miniBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 4, border: "1px solid #CBD5E1", background: "#fff", borderRadius: 4, padding: "5px 9px", fontSize: 11, fontWeight: 600, color: "#334155", cursor: "pointer" };
const goldBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, background: "#FEC82C", border: "1px solid #FEC82C", color: "#1A3A4A", borderRadius: 4, padding: "7px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" };
const orangeBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, background: brandColor("#EF6C33"), border: brandColor("1px solid #EF6C33"), color: "#fff", borderRadius: 4, padding: "7px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" };
const ghostBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, background: "transparent", border: "1px solid rgba(255,255,255,0.25)", color: "#fff", borderRadius: 4, padding: "7px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" };
const ghostDark: React.CSSProperties = { ...miniBtn, padding: "7px 12px", fontSize: 12 };

/**
 * The plain-word labels and help a TEMPLATE declares for its own merge fields.
 *
 * A template that writes `{{snow_trigger}}` into a clause is the only thing
 * that knows the field means "start plowing at this many inches". It says so
 * in a `meta.details` map on the section it wrote, and the Details group reads
 * it — which is how the group shows "Trigger depth" and a sentence of help
 * instead of `snow_trigger`.
 */
function declaredDetails(doc: BuilderDocument): Record<string, { label: string; help?: string }> {
  const out: Record<string, { label: string; help?: string }> = {};
  for (const s of doc.sections) {
    const declared = (s as any)?.meta?.details;
    if (!declared || typeof declared !== "object") continue;
    for (const [token, spec] of Object.entries(declared as Record<string, any>)) {
      if (!spec) continue;
      const label = typeof spec === "string" ? spec : String(spec.label ?? "");
      if (!label) continue;
      out[token] = { label, ...(typeof spec === "object" && spec.help ? { help: String(spec.help) } : {}) };
    }
  }
  return out;
}

/* THE DETAILS GROUP LIVED HERE AND IS DELETED (scope 11.13, 2026-09-19).

   A group component drew a box per blank in the left pane. Brandon, on the fifth
   telling: "You have all this random details on the side. I never asked for
   any of that. The fields should be dynamic." Replace means delete, so the
   component, its "N filled" collapse, its focus-a-box effect and the
   focusToken state that drove it are gone rather than hidden behind a flag.

   What a person does instead: a fact that lives in a RECORD is a Customer /
   Service Location / Business Info widget that fills itself and is edited on
   the page (recordWidgets.ts); a fact that lives in NO record is the chip the
   renderer already draws round an unfilled merge tag, and TokenBox below is
   the one box that opens when it is clicked. */

/* ══════════════════════════════════════════════════════════════════════════
   THE CLAUSE PICKER — the Terms tile's half (11.13.2 item 5)
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * Tick the terms that go on this document.
 *
 * Multi-select for the same reason the catalogue picker is: nobody adds one
 * clause. The Add button says how many, and what lands is a Heading and a Text
 * Editor per clause — ordinary text from the moment it is placed, which is
 * what "plain text once placed" means and what stops a signed term changing
 * because somebody edited the library.
 */
function ClausePicker({ clauses, onAdd, onCancel }: {
  clauses: ClauseRow[];
  onAdd: (picked: ClauseRow[]) => void;
  onCancel: () => void;
}) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const list = useMemo(
    () => clauses.filter((c) => !q.trim() || String(c.title || "").toLowerCase().includes(q.trim().toLowerCase())),
    [clauses, q]);
  const picked = clauses.filter((c) => ticked.includes(String(c.clause_key)));

  return (
    <div data-clause-picker="1" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={LBL}>Which terms go on this document</span>
      <input style={INPUT} value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Search your saved terms…" title="Search your clause library" data-clause-search="1" />
      <div style={{ maxHeight: 260, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
        {!clauses.length && (
          <div style={{ fontSize: 11, color: "#5A7A8A" }}>
            You have no saved terms yet. Write one on a document and press “Save this clause”, and it is here every time.
          </div>
        )}
        {list.map((c) => (
          <label key={String(c.clause_key)} data-clause={String(c.clause_key)}
            style={{ display: "flex", gap: 6, alignItems: "flex-start", fontSize: 11, cursor: "pointer" }}>
            <input type="checkbox" checked={ticked.includes(String(c.clause_key))}
              title={`Put “${c.title}” on the page`}
              onChange={() => setTicked((prev) => (prev.includes(String(c.clause_key))
                ? prev.filter((k) => k !== String(c.clause_key))
                : [...prev, String(c.clause_key)]))} />
            <span>
              <span style={{ fontWeight: 600, color: "#0B1C24" }}>{c.title}</span>
              <span style={{ display: "block", color: "#5A7A8A" }}>
                {String(c.body || "").slice(0, 120)}{String(c.body || "").length > 120 ? "…" : ""}
              </span>
            </span>
          </label>
        ))}
        {!list.length && !!clauses.length && (
          <div style={{ fontSize: 11, color: "#94A3B8" }}>Nothing matches “{q}”.</div>
        )}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" data-add-terms="1" disabled={!picked.length} style={miniBtn}
          title={picked.length ? `Put ${picked.length} term(s) on the page as ordinary text` : "Tick a term first"}
          onClick={() => onAdd(picked)}>
          {picked.length ? `Add ${picked.length} term${picked.length === 1 ? "" : "s"}` : "Add terms"}
        </button>
        <button type="button" style={miniBtn} onClick={onCancel} title="Close without adding anything">Cancel</button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   THE ONE BOX A BLANK IS TYPED INTO (11.13.2 item 3)
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * A fact that lives in no record — a term date, a trigger depth, payment terms
 * — has no widget to bind to, so it is a merge token in the sentence that
 * needs it. The renderer already draws a CHIP round an unfilled token in edit
 * mode (`tokenChips`, render.ts, D-03). This is what the chip opens.
 *
 * ── WHY IT IS A BOX AND NOT A CONTENTEDITABLE RUN ─────────────────────────
 * The token is INSIDE a run of prose that is itself editable. Making the chip
 * separately editable would put a second caret target inside the first, and
 * the paragraph's own read-back (`innerText`) would then carry whatever was
 * typed into it AS PROSE — destroying the merge field, which is the exact
 * thing D-03 was opened for. One box, anchored to the page, writing
 * `settings.merge`; the sentence keeps its token and fills wherever it appears.
 *
 * It scrolls the chip into view and highlights it, so "jump to the first
 * blank" lands somewhere a person can see.
 */
function TokenBox({ token, label, help, value, onSet, onClose }: {
  token: string;
  label: string;
  help: string;
  value: string;
  onSet: (value: string) => void;
  onClose: () => void;
}) {
  const box = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    box.current?.focus();
    box.current?.select();
    const chip = document.querySelector<HTMLElement>(`.bx-tok[data-token="${CSS.escape(token)}"]`);
    chip?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [token]);

  return (
    <div data-token-box={token} role="dialog" aria-label={label}
      style={{
        position: "fixed", right: 28, bottom: 92, zIndex: 3000, width: 320,
        background: "#fff", border: "1px solid #CBD5E1", borderRadius: 8,
        boxShadow: "0 10px 30px rgba(11,28,36,0.18)", padding: "10px 12px",
      }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#0B1C24" }}>{label}</span>
        <button type="button" onClick={onClose} title="Close"
          style={{ background: "none", border: "none", cursor: "pointer", color: "#5A7A8A", padding: 0 }}>
          <X size={14} />
        </button>
      </div>
      <div style={{ fontSize: 10, color: "#5A7A8A", margin: "2px 0 6px", lineHeight: 1.4 }}>
        {help || "It fills in everywhere the document asks for it."}
      </div>
      <input ref={box} data-token-input={token} style={INPUT} value={value}
        placeholder={help || `Type the ${label.toLowerCase()}`}
        title={`${label} — typed once, filled everywhere it appears`}
        onChange={(e) => onSet(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") onClose(); }} />
    </div>
  );
}

/** The name of one of the customer's locations, by id. "" when unknown. */
function planLocationName(locations: LocationRow[], locationId: string): string {
  const id = String(locationId ?? "").toLowerCase();
  const l = locations.find((x) => String(x.location_id).toLowerCase() === id);
  return String(l?.name ?? "").trim();
}

function addressLine(l?: LocationRow | null): string {
  if (!l) return "";
  return [l.address_line1, l.address_line2, [l.city, l.state].filter(Boolean).join(", "), l.postal_code]
    .filter((x) => String(x ?? "").trim()).join(", ");
}

function brandDefaults(kit: ReturnType<typeof useBrandKit>["kit"]) {
  return { accent: kit.colours.primary, headingFont: kit.fonts.heading, bodyFont: kit.fonts.body };
}

export default ProposalBuilder;
