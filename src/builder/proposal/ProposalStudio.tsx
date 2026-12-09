/**
 * builder/proposal/ProposalStudio.tsx — DOCUMENT STUDIO for proposals and
 * quotes: the one Design Studio (design/ui/DesignBuilder) in its Document
 * config, with what a proposal is.
 *
 * Brandon, 11 Nov 2026: "it's supposed to be one literal Design Studio and the
 * bits and pieces are shared ... Document Studio is the Design Studio but for
 * documents like proposals. This is where we allow property maps, product
 * pulls, etc." So the editor is Design Studio's (its top bar, its widget panel,
 * its Page / Style / Advanced panel, its start screen); this file is only the
 * proposal's side of it:
 *
 *   · the customer, picked once, and the locations the document covers (the
 *     right panel's "This proposal", with nothing selected). Every merge field
 *     fills from that choice;
 *   · Products & services, Property Maps and Terms: their panel tiles open the
 *     catalogue picker, the measuring box and the clause picker, and what they
 *     make lands after the selection as one undoable change;
 *   · a proposal part's own settings (its controls from the proposal widget's
 *     definition, the catalogue binding, the totals' tax and coupon);
 *   · the money (builder/totals.ts, mirrored in oliver-api), Save draft,
 *     Send to customer (with approval holds and a project's "Who gets this?"),
 *     Save as template, revisions;
 *   · the document stays a proposal document (oliver.proposal.document_json,
 *     v2): design/documents/bridge.ts converts it both ways, losslessly, so
 *     oliver-api prices, prints and signs it exactly as before.
 *
 * The old proposal editor shell (BuilderShell) is deleted. Replace means delete.
 */
import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { REPEAT_RIBBON, businessFieldValues, hasLocationBlock, isLocationBlock, setLocationBlock } from "../repeatLocation";
import { findNode } from "../treeOps";
import { UserRound, Building2, MapPin, Plus, X } from "lucide-react";
import { IDA_ACTION } from "../AskIdaButton";
import { IadmModal } from "../../components/IadmModal";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  addSection, deserialise, emptyDocument, makeWidget,
  // `patchNode` is THE ONE WRITER of a node's props, at any depth, with the
  // model's own rules on it (it comes from `treeOps`, re-exported here so
  // there is one door). See `patch` below for the walk this replaced.
  insertBeside, patchNode, removeWidgetsWhere, walkWidgets,
  type BuilderDocument, type Widget,
} from "../model";
/* WHERE A PICK LANDS (G-2). The engine's one placement rule, so the catalogue
   picker and a tile pressed in the left panel put things in the same place. */
import {
  bindPlansToLocation, blankTokens, blanksRefusal, documentLogo, mergeValues,
  plainLabel, setMergeValue, tokenHelp,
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
import { PROPOSAL_SECTION_TEMPLATES } from "./sectionTemplates";
/* THE SECOND UPGRADE TABLE IS DELETED (integration, 2026-09-19).
   `upgradeProposal.ts` converted six kinds on open; `src/builder/upgrade.ts`
   converts eleven INSIDE `deserialise`, which is the one door a stored
   document comes through. Two tables for one job, and they disagreed about
   what an address block leaves behind — one wrote flat props the record
   widgets never read. There is one now, and `openProposalDocument` /
   `deserialise` already run it. */
import {
  isPickerTile, nodesForClauses, nodesForPicks,
  type CatalogueTileKind,
} from "./catalogueTiles";
import { isPropertyMapsTile, propertyMapsTileLock, PROPERTY_MAPS_TILE_KIND } from "./propertyMapsTile";
import { PROPOSAL_ANCHORS, requestItemAnchor } from "./refusalAnchors";
import { makeContext, type LocationLite, type RenderContext } from "../render";
import { documentBasisGroups, documentTotals, money } from "../totals";
import { diffDocuments, diffSummary } from "../diff";
import { locationsUsedBy, openProposalDocument, toWire } from "../proposalDoc";
import {
  applyBrandDefaults, hydrateClauses, proposalLibrary, savedIdOf,
  savedTemplateEntries, templateByKey, withTotalBeforeSignature,
  PER_EVENT_SENTENCE, pricingBasisOf, type ClauseRow,
} from "../templates";
import { DesignBuilder, type HostEdit } from "../../design/ui/DesignBuilder";
import { fromBuilderDocument, toBuilderDocument, widgetFrom } from "../../design/documents/bridge";
import { insertWidgets } from "../../design/editOps";
import { colorResolver } from "../../design/canvas";
import type { StyleMapOpts } from "../../design/styleMap";
import { kindOfPart, proposalPartType, TERMS_DOOR } from "../../design/documents/widgets";
import type { StudioTemplate } from "../../design/studioTemplates";
import type { DesignSite, WidgetNode } from "../../design/schema";
import { WIDGETS_BY_KIND } from "../registry";
import DefinitionControls from "../definitionControls";
import { RecipientPickerDialog } from "../../components/consulting/RecipientPickerDialog";
import { sentMessage, sentToLine, type RecipientInput, type SentToRow } from "../../lib/projectPeople";
import {
  basisOf, buildPick, fmtMoney, CatalogPicker, CatalogueMultiPicker,
  type CatalogOffering, type CatalogPrice,
} from "../../components/oliver/ProposalCatalogPicker";
/* D-156 — the atomic widgets. The adapter owns the controls only it can draw:
   which product, which location, the business's tax rate and a coupon code. */
import {
  ON_EMPTY_CHOICES, PUT_IT_BACK, REFRESH_MODES, RIBBON_PRESETS, TAG_COLOURS, TYPED_NOT_LIVE,
  bindingOf, findInCatalogue, onEmptyOf, overriddenFields, putItBackProps,
  priceLinePropsFromCatalogue,
  resolveCatalogCard, ribbonProps, selectionProps, snapshotFrom, tagOf,
} from "../widgets";
import { documentMoneySettings, totalsSettings } from "../totals";
/* Measure the property and smart pricing (SPARK Sales Authority, 22 Oct 2026). */
import { MeasurePropertyDialog, type MeasureResult } from "../../components/propertyMeasure/MeasurePropertyDialog";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { OVER_DESIGN_BUILDER_Z } from "../../design/ui/layers";
import { PROPERTY_MAPS_KEY, propertyMapsAnswer } from "../../lib/propertyMeasure/propertyMaps";
import { measuredNodes } from "../../components/propertyMeasure/measuredNodes";
import { SmartPriceHint, SmartPricePanel, useSmartPricing } from "../../components/propertyMeasure/SmartPricing";
// SPARK Sales Authority: manager approval before a proposal goes out.
import { ProposalApprovalChip } from "../../components/spark/salesAuthority/ProposalApprovalChip";
import { sendAnswerWords } from "../../lib/salesAuthority";
import { PhoneStop } from "../../components/mobile/PhoneStop";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { brandColor } from "../../config/brand";
import { restorePath, versionPath, versionsPath, type TemplateVersion, type TemplateVersionView } from "../../lib/templateVersions";

export interface ProposalApi {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, body?: unknown) => Promise<T>;
  patch: <T>(p: string, body: unknown) => Promise<T>;
}

export interface ProposalStudioProps {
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
  /**
   * Proposal flow (17 Nov 2026): "Start blank" from the start box opens
   * Document Studio with the customer already loaded (a one-off design).
   */
  startContactId?: string | null;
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
 * THE PHONE STOP (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 5): the
 * block editor is for a tablet or computer. On a phone it shows "Open this on a
 * tablet or computer" instead (lib/phoneStop.ts); the proposal list, its detail
 * (reading it, its link, signatures) and sending it by asking ARGUS stay.
 */
export function ProposalStudio(props: ProposalStudioProps) {
  const isPhone = useIsPhone();
  if (isPhone) {
    return <PhoneStop title="Document Studio" subtitle={props.revision ? "A new version" : props.proposalId ? "Your draft" : "A new proposal"} noun="proposal" onBack={props.onClose} />;
  }
  return <ProposalDocument {...props} />;
}

/** A proposal document as Document Studio's work: one page in Documents mode, titled. */
function siteOf(bd: BuilderDocument, title: string): DesignSite {
  const d = fromBuilderDocument(bd, { id: "proposal", title: title || "Untitled document" });
  return { schema: "ia-design-site", version: 1, id: "proposal", name: title || "Proposal", theme: d.theme, header: [], footer: [], pages: [d] };
}

/** The id of the page's last priced line (a proposal part of kind price_line / priced_line), or null. */
function lastPricedId(doc: DesignSite["pages"][number] | undefined): string | null {
  let last: string | null = null;
  const walk = (ws: WidgetNode[]) => {
    for (const w of ws) {
      const kind = (w.ext?.source as { kind?: string } | undefined)?.kind;
      if (kind === "price_line" || kind === "priced_line") last = w.id;
      if (w.children) walk(w.children);
    }
  };
  for (const sec of doc?.sections ?? []) for (const c of sec.columns) walk(c.widgets);
  return last;
}

/** The work with its page's proposal document swapped for this one (look, size and title kept). */
function withDocument(site: DesignSite, bd: BuilderDocument): DesignSite {
  const page = site.pages[0];
  const fresh = fromBuilderDocument(bd, { id: page.id, title: page.title });
  return { ...site, pages: [{ ...page, sections: fresh.sections, ext: { ...(page.ext ?? {}), ...fresh.ext } }, ...site.pages.slice(1)] };
}

function ProposalDocument({ api, proposalId = null, revision = null, projectId = null, deal = null, startContactId = null, onCreated, arriving = null, onClose, onSaved }: ProposalStudioProps) {
  const { kit } = useBrandKit();
  // §9/D-121 — the ONE custom-field mechanism. The property's own fields live
  // in lumen.custom_field, which already accepts entity_kind "property", so the
  // service plan reads and writes the fields the CREW sees on the job sheet
  // rather than inventing a second store on the document.
  const lumen = useLumenApi();

  /* ── What the document is about ──────────────────────────────────────── */
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [contactId, setContactId] = useState(startContactId || "");
  // The chosen customer is REMEMBERED, not looked up in the current search
  // results: searching again must not blank the name at the top of the page.
  const [pickedContact, setPickedContact] = useState<ContactRow | null>(null);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [locTick, setLocTick] = useState(0);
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
  /* THE DOCUMENT is what Document Studio has on its page now, read back as a
     proposal document after every change (onSiteChange). Changes this file
     makes (a pick, the business's tax rate, a merge value) go INTO the studio
     as one undoable change each (hostEdit), never around it. */
  const [doc, setDoc] = useState<BuilderDocument>(() => emptyDocument());
  /** What Document Studio opens on: null for a new document (its start screen), the row's document once it is read. */
  const [opened, setOpened] = useState<DesignSite | null>(null);
  /** A new document opens at once; an existing one once it is read. */
  const [ready, setReady] = useState(!proposalId && !revision);
  const [hostEdit, setHostEdit] = useState<HostEdit | null>(null);
  const pending = useRef<HostEdit["apply"][]>([]);
  const editN = useRef(0);
  /** Queue one change for the studio; every queued change is applied, in order, as the studio takes them. */
  const queue = useCallback((fn: HostEdit["apply"]) => {
    pending.current.push(fn);
    editN.current += 1;
    setHostEdit({
      nonce: editN.current,
      apply: (site, page, selected) => {
        let cur: { site: DesignSite; select?: string | null } = { site };
        for (const f of pending.current.splice(0)) {
          const r = f(cur.site, page, selected);
          cur = { site: r.site, select: r.select ?? cur.select };
        }
        return cur;
      },
    });
  }, []);
  /** The Style tab's brand colors and fonts, said as the stored document's own (design/styleMap.ts). */
  const lookOpts = useCallback((site: DesignSite): StyleMapOpts => {
    const color = colorResolver(site.theme, kit);
    return {
      color: (v) => color(v, "") || undefined,
      font: (v) => (v === "heading" ? kit.fonts.heading : v === "body" ? kit.fonts.body : v),
    };
  }, [kit]);
  /** Change the proposal document as it is in the studio now (same document by identity: nothing changes). */
  const editDoc = useCallback((fn: (bd: BuilderDocument) => BuilderDocument) => {
    queue((site) => {
      const bd = toBuilderDocument(site.pages[0], lookOpts(site));
      const next = fn(bd);
      return { site: next === bd ? site : withDocument(site, next) };
    });
  }, [queue, lookOpts]);
  /** Proposal widgets put after the selection (inside it when it is a Box), the last one selected. */
  const putNodes = useCallback((nodes: Widget[], o: { afterLastPriced?: boolean } = {}) => {
    if (!nodes.length) return;
    queue((site, page, selected) => {
      // Property Maps with nothing selected: after the last priced line (where its lines belong), else the end.
      const at = selected ?? (o.afterLastPriced ? lastPricedId(site.pages[page]) : null);
      const r = insertWidgets(site, page, nodes.map((n) => widgetFrom(n)), at);
      return { site: r.site, select: r.ids[r.ids.length - 1] ?? null };
    });
  }, [queue]);
  /** What the studio says next (a refusal beside Send, "Saved"). */
  const [say, setSay] = useState<{ text: string; n: number } | null>(null);
  const sayN = useRef(0);
  const tell = useCallback((text: string) => { sayN.current += 1; setSay({ text, n: sayN.current }); }, []);
  const [, setBusy] = useState(false);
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
  /** Refuse a press, said in the studio's own line (the anchor names the control, for the record). */
  const refuse = useCallback((_anchor: string, message: string) => { tell(message); }, [tell]);
  /** D-36 — "Saved" said in the studio, because it STAYS OPEN. */
  const setSaved = useCallback((m: string | null) => { if (m) tell(m); }, [tell]);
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
  const [savedTemplates, setSavedTemplates] = useState<Array<{ id: string; name: string; description?: string | null; document?: any; body?: any; updatedAt?: string | null }>>([]);
  const [askOpen, setAskOpen] = useState(false);
  /** The business's proposal fields that have a value: token -> value (Settings > Your business > Proposal fields). */
  const [businessFields, setBusinessFields] = useState<Record<string, string>>({});
  useEffect(() => {
    api.get<any>("/proposal-flow/fields")
      .then((r) => setBusinessFields(businessFieldValues((r?.data ?? r)?.fields)))
      // Said, not hidden: without them a field shows as a blank to fill on the page, as it always did.
      .catch((e) => console.warn("[Document Studio] proposal fields not read:", apiErrorMessage(e)));
  }, [api]);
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
      document: t.document, body: t.body, updatedAt: t.updated_at ?? null,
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
      const read = (openProposalDocument(row) || emptyDocument());
      const bd = applyBrandDefaults(read, brandDefaults(kit));
      setDoc(bd);
      setOpened(siteOf(bd, row.title || ""));
      setReady(true);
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
      const read = (row.document ? deserialise(row.document) : emptyDocument());
      setDoc(read);
      setOpened(siteOf(read, p.title || ""));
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
      setReady(true);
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
  }, [api, contactId, locTick]);

  /** A location added from "Add another location": the customer's locations load again and the new one is covered. */
  async function addLocation(f: { name: string; street: string; city: string; state: string; zip: string }) {
    const who = await api.get<any>(`/customers/oliver/${contactId}`);
    const d = (who?.data ?? who) as { kind?: string; lumen_id?: number } | undefined;
    if (!d?.kind || d.lumen_id == null) throw new Error("This customer could not be found. Pick them again.");
    const made = await lumen.post<any>(`/api/v1/customers/${d.kind}/${d.lumen_id}/locations`, {
      name: f.name.trim() || f.street.trim(), address_line1: f.street.trim(), city: f.city.trim() || null,
      state: f.state.trim() || null, postal_code: f.zip.trim() || null, is_default: false,
    });
    const id = String((made?.data ?? made)?.location_id ?? "").toLowerCase();
    if (id) setPickedLocationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setLocTick((n) => n + 1);
  }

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
   * PUT PICKED NODES ON THE PAGE — the one path every picker takes (the
   * catalogue, the clause library, Property Maps). Document Studio puts them
   * after the selection, inside it when it is a Box, as ONE undoable change,
   * and selects the last one, so the next thing goes after it.
   */
  const placePicked = useCallback((nodes: Widget[], o: { afterLastPriced?: boolean } = {}) => { putNodes(nodes, o); }, [putNodes]);

  /* Property Maps (3 Nov 2026): a map's lines arrive ONCE, as soon as the
     document is open; they land where the author is. */
  const arrivedRef = useRef(false);
  useEffect(() => {
    if (!arriving || arrivedRef.current || !ready) return;
    arrivedRef.current = true;
    placePicked(measuredNodes(arriving), { afterLastPriced: true });
    setSaved(`Added ${arriving.lines.length} measured line${arriving.lines.length === 1 ? "" : "s"}${arriving.exhibit ? " and the measured map" : ""} for ${arriving.address}. Save to keep them.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arriving, ready]);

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
    editDoc((d) => bindPlansToLocation(d, documentLocationId,
      knownLocationIds ? knownLocationIds.split(",") : []));
  }, [documentLocationId, knownLocationIds, editDoc]);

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
    editDoc((d) => {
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
  }, [businessTax, awaitingBusinessRate, editDoc]);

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
  /** Property Maps is up (first "Measure the property", SPARK Sales Authority). */
  const [measuring, setMeasuring] = useState(false);
  /**
   * Property Maps is SPARK Pro and up (platform-api migration 115). Its tile
   * refuses, with the sentence naming SPARK Pro, unless the plan answer says
   * allowed: true: an answer that is not in yet refuses (pickWidget below).
   */
  const featureGate = useFeatureGate();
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
    // BUSINESS FIELDS UNDER BOTH (proposal flow, 17 Nov 2026): set once in
    // Settings > Your business > Proposal fields, they fill every proposal. A
    // value typed on this one document still wins, and the customer over that:
    // the same order the server renders the customer's page in
    // (oliver-api lib/proposalContext.js).
    const merge: Record<string, string> = { ...businessFields, ...mergeValues(doc), ...autoMerge };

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
      // The same book, for "one fact once" (render.ts `withoutRepeats`).
      recordBook,
      totals: documentTotals(doc, docMoney),
      // The ONE renderer draws the badges. The author's canvas and the
      // customer's revision page hand in the SAME map, so they cannot badge
      // different sections.
      ...(revision ? { changed: diff.sections } : {}),
    });
  }, [doc, autoMerge, locations, kit, identity, docMoney, offerings, revision, diff, recordBook, businessFields]);

  const totals = ctx.totals;

  /**
   * "per_event", or null when the lines can honestly be added up (D-164).
   *
   * Read from the document by the ONE rule in templates.ts, so the pane, the
   * paper and the saved row cannot disagree about whether this document has a
   * total at all.
   */
  const perEventBasis = useMemo(() => pricingBasisOf(doc), [doc]);
  /** Per storm $X · Once a season $Y — one total per basis (D-SNOW-TEMPLATE-NEVER-TOTALS). */
  const basisRows = useMemo(() => (perEventBasis ? documentBasisGroups(doc) : null), [doc, perEventBasis]);

  /* ── Starting points: Document Studio's start screen ─────────────────── */
  /** A shipped template, built, its clauses filled from the library, in the business's brand. */
  const builtTemplate = useCallback((key: string): BuilderDocument | null => {
    const t = templateByKey(key);
    if (!t) return null;
    return applyBrandDefaults(withTotalBeforeSignature(hydrateClauses(t.build(), clauses)), brandDefaults(kit));
  }, [clauses, kit]);

  /** A saved row, as a document. Used by the library's picture and by opening it. */
  const openSavedDoc = useCallback((t: { document?: any; body?: any }) => (
    t.document
      ? deserialise(t.document)
      : openProposalDocument({ blocks: t.body?.blocks ? { v: 1, blocks: t.body.blocks } : null }) || emptyDocument()
  ), []);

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
      savedTemplates.map((t) => ({ id: t.id, name: t.name, description: t.description, document: t.document, updatedAt: t.updatedAt })),
      (row) => openSavedDoc(savedTemplates.find((x) => x.id === row.id) || row),
      libraryOpts,
    ),
  ], [libraryOpts, savedTemplates, openSavedDoc]);

  /**
   * THE START SCREEN'S TEMPLATES: every studio opens on the same picker (pick
   * a template or start blank). The shipped proposal templates and the
   * business's own, each with its real picture; a deal's title or one typed
   * already stays the document's title.
   */
  const startTemplates = useMemo<StudioTemplate[]>(() => libraryEntries.filter((e) => !e.blank).map((e) => {
    const savedId = savedIdOf(e.id);
    return {
      id: e.id, name: e.title, source: savedId ? "yours" : "ia", categories: e.purpose ? [e.purpose] : [], useCase: e.useCase, bestFor: e.bestFor, note: e.note,
      site: () => {
        const row = savedId ? savedTemplates.find((x) => x.id === savedId) : null;
        const bd = row ? applyBrandDefaults(hydrateClauses(openSavedDoc(row), clauses), brandDefaults(kit)) : builtTemplate(e.id);
        return siteOf(bd ?? applyBrandDefaults(emptyDocument(), brandDefaults(kit)), title.trim() || e.title);
      },
    };
  }), [libraryEntries, savedTemplates, openSavedDoc, clauses, kit, builtTemplate, title]);
  /**
   * Document Studio > Your templates > Versions (Brandon, 8 Dec 2026, Q17): the versions each Save template updates kept,
   * with View, and Put back (the picker asks first). A put back reloads your templates so the cards show the restored one.
   */
  const startVersions = useMemo(() => ({
    list: async (t: StudioTemplate) => rows<any>(await api.get<any>(versionsPath(savedIdOf(t.id) || t.id))) as TemplateVersion[],
    view: async (t: StudioTemplate, v: TemplateVersion) => {
      const r = await api.get<any>(versionPath(savedIdOf(t.id) || t.id, v.version_id));
      return (r && typeof r === "object" && "data" in r ? r.data : r) as TemplateVersionView;
    },
    restore: async (t: StudioTemplate, v: TemplateVersion) => {
      await api.post(restorePath(savedIdOf(t.id) || t.id, v.version_id), {});
      const r = await api.get<any>("/proposal-templates");
      setSavedTemplates(rows<any>(r).map((x: any) => ({
        id: x.proposal_template_id || x.template_id, name: x.name, description: x.description, document: x.document, body: x.body, updatedAt: x.updated_at ?? null,
      })));
    },
  }), [api]);
  const blankSite = useCallback(() => siteOf(applyBrandDefaults(emptyDocument(), brandDefaults(kit)), title.trim() || "Untitled document"), [kit, title]);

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
  async function save(send: boolean, close = true, recipients?: RecipientInput[]): Promise<string | null> {
    // N-1 / D-20: a refusal is said where the author is looking (the studio's line).
    const anchor = send ? "send" : close ? "save-close" : "save";
    if (!title.trim()) { refuse(anchor, "Give the document a title first (This document, Title, on the right)."); return null; }
    // A project's proposal is addressed from the project's people, ticked in
    // the dialog — so it needs no single customer picked here.
    if (send && !contactId && !attachedProjectId) { refuse(anchor, "Pick a customer to send it to (This proposal, on the right), or press Save draft and share the link yourself."); return null; }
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
      return null;
    }
    // Ask WHO before anything is saved or sent: Cancel leaves no trace.
    if (send && attachedProjectId && recipients === undefined) { setPickingRecipients(true); return null; }
    setBusy(true);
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
        if (held) { setApprovalTick((n) => n + 1); setPickingRecipients(false); onSaved(`${msg} ${held}`); return msg; }
        const to = (sent as any).emailed_to;
        const named = sentMessage((sent as any).sent_to);
        msg += named
          ? ` ${named} Their link is ${(sent as any).url}`
          : to
            ? ` Sent to ${to}. Their link is ${(sent as any).url}`
            : ` Sent: the customer's link is ${(sent as any).url}`;
      }
      if (close || send) { setPickingRecipients(false); onSaved(msg); return msg; }
      // Stay put, and SAY so. Leaving later tells the list what was saved, so it shows the draft.
      keptRef.current = msg;
      return `${msg} You are still in Document Studio.`;
    } catch (e) {
      if (recipients !== undefined) throw new Error(`Could not send: ${apiErrorMessage(e)}`);
      refuse(anchor, `Could not save: ${apiErrorMessage(e)}`);
      return null;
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
    setBusy(true);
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
      onSaved(`Revision v${revMeta?.document_version ?? 2} sent: they must sign it again.${url ? ` Their link is ${url}` : ""}`);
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
  async function saveAsTemplate(name: string, note: string, picked?: DesignSite): Promise<string> {
    setBusy(true);
    try {
      /* M-23: a block and a template are the same saved row; a row holding
         exactly ONE section is a block. Save as template on ONE section (its
         right-click or its handle) keeps that section, never the whole document. */
      const one = picked?.pages[0];
      if (one && one.sections.length === 1 && doc.sections.length > 1) {
        await api.post("/proposal-templates", {
          name,
          description: note || `Your own block, saved from “${title.trim() || "a document"}”`,
          body: { title: null, tax_rate: 0, blocks: [] },
          document: { v: 2, settings: { style: doc.settings.style }, sections: toBuilderDocument(one, lookOpts(picked!)).sections.slice(0, 1) },
        });
      } else {
        const w = wire();
        await api.post("/proposal-templates", {
          name,
          description: note || (title.trim() ? `Saved from “${title.trim()}”` : null),
          body: { title: title.trim() || null, tax_rate: Number(taxRate) || 0, blocks: w.blocks.blocks },
          document: w.document,
        });
      }
      const r = await api.get<any>("/proposal-templates");
      setSavedTemplates(rows<any>(r).map((t: any) => ({
        id: t.proposal_template_id || t.template_id, name: t.name, description: t.description,
        document: t.document, body: t.body,
      })));
      return `Saved “${name}” as a template. It is on the start screen for your next document.`;
    } catch (e) {
      throw new Error(`Could not save the template: ${apiErrorMessage(e)}`);
    } finally { setBusy(false); }
  }

  /* ── Document Studio ─────────────────────────────────────────────────── */
  /** What a Save draft kept this visit: Back then hands it to the list (which reloads), never a silent close. */
  const keptRef = useRef<string | null>(null);
  const leave = useCallback(() => { if (keptRef.current) onSaved(keptRef.current); else onClose(); }, [onSaved, onClose]);
  /** The last refusal, so a Save the studio asked for can say why it did not happen. */
  const lastSaid = useRef<string | null>(null);
  useEffect(() => { lastSaid.current = say?.text ?? null; }, [say]);

  /** Document Studio's own door tiles: Products & services, Property Maps, Terms. */
  const pickWidget = useCallback((type: string): boolean => {
    if (type === TERMS_DOOR) { setPickingTerms(true); return true; }
    const kind = kindOfPart(type);
    if (!kind) return false;
    if (isPropertyMapsTile(kind)) {
      const lock = propertyMapsTileLock(featureGate.entry(PROPERTY_MAPS_KEY));
      if (lock) { refuse(PROPOSAL_ANCHORS.save, lock.sentence); return true; }
      setMeasuring(true);
      return true;
    }
    if (isPickerTile(kind)) { setPickingCatalogue(kind as CatalogueTileKind); return true; }
    return false;
  }, [featureGate, refuse]);

  /* THE PROPERTY MAPS PADLOCK (11 Nov 2026 loose end): the tile is drawn
     locked, with the plan on its badge, until the plan answer says yes; the
     same answer pickWidget refuses on. */
  const propertyMapsEntry = featureGate.entry(PROPERTY_MAPS_KEY);
  const partLocks = useMemo(() => {
    const lock = propertyMapsTileLock(propertyMapsEntry);
    return lock ? { [proposalPartType(PROPERTY_MAPS_TILE_KIND)]: { ...lock, plan: propertyMapsAnswer(propertyMapsEntry).needs } } : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyMapsEntry?.allowed, propertyMapsEntry?.needs]);

  /** A proposal part's own settings: its controls from the proposal widget's definition, and its panels. */
  const partSettings = (n: WidgetNode) => {
    /* A BOX: "Repeat for each location" (proposal flow, approved 17 Nov 2026,
       design 6.1). The box becomes the template's LOCATION BLOCK: when a
       proposal is made from the template, it is copied once per location
       ticked, each copy bound to its location. The mark lives on the box
       itself (`props.repeat`), so it is saved with the template. */
    if (n.type === "group") {
      const box = findNode(doc, n.id)?.node ?? ((n.ext?.source ?? null) as Widget | null);
      const on = isLocationBlock(box);
      const other = !on && hasLocationBlock(doc);
      return (
        <div data-proposal-part="box" data-repeat-location={on ? "1" : "0"} style={{ display: "grid", gap: 6, fontSize: 12 }}>
          {on && <div data-repeat-ribbon="1" style={{ justifySelf: "start", background: "#E8F3F8", color: "#1A7DB5", fontWeight: 700, fontSize: 12, padding: "4px 10px", borderRadius: 6 }}>{REPEAT_RIBBON}</div>}
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600, cursor: other ? "not-allowed" : "pointer" }}>
            <input type="checkbox" data-repeat-toggle="1" checked={on} disabled={other}
              onChange={(e) => editDoc((d) => setLocationBlock(d, n.id, e.target.checked))} />
            Repeat for each location
          </label>
          <div style={{ color: "#5A7A8A" }}>
            {other
              ? "Another box in this template already repeats for each location. A template has one."
              : "One copy per location ticked when a proposal is made. Put the service address, the lines and a Totals block inside it."}
          </div>
        </div>
      );
    }
    if (n.type !== "proposal-block") return null;
    const hit = walkWidgets(doc).find((x) => x.widget.id === n.id);
    const w = hit?.widget ?? ((n.ext?.source ?? null) as Widget | null);
    if (!w) return null;
    const def = WIDGETS_BY_KIND[w.kind];
    const patch = (props: Record<string, unknown>) => editDoc((d) => patchNode(d, n.id, props));
    const swatches = [kit.colours.primary, kit.colours.secondary, kit.colours.accent, kit.colours.text, kit.colours.background];
    return (
      <div data-proposal-part={w.kind} style={{ display: "grid", gap: 8 }}>
        {/* wordsInPanel: a Proposal part is drawn as the customer sees it, so its words are typed here (18 Nov 2026). */}
        <DefinitionControls def={def} tab="content" wordsInPanel props={(w.props ?? {}) as Record<string, unknown>} device="desktop" bandTitle={def?.label} swatches={swatches} onPatch={patch} />
        <DefinitionControls def={def} tab="style" asBands props={(w.props ?? {}) as Record<string, unknown>} device="desktop" swatches={swatches} onPatch={patch} />
        <WidgetExtras
          widget={w} sectionId={hit?.section.id ?? ""} doc={doc} onChange={(next) => editDoc(() => next)}
          offerings={offerings} clauses={clauses} locations={locations}
          catalogueLoading={catalogueLoading}
          businessTax={businessTax} lookupCoupon={lookupCoupon}
          documentLocationId={documentLocationId}
          onSaveClause={async (c) => {
            const savedClause = await api.post<any>("/proposal-builder/clauses", c);
            setClauses((prev) => [...prev.filter((x) => x.clause_key !== c.clause_key), (savedClause as any)]);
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
            // Written back through the ONE custom-field API, keyed by the field the row came from.
            const values: Record<string, string> = {};
            for (const r of propRows as any[]) {
              if (r?.field_key) values[r.field_key] = String(r.value ?? "");
            }
            if (!Object.keys(values).length) {
              refuse(PROPOSAL_ANCHORS.propertySave, "These rows are not property fields yet, so there is nothing to save back. Add them in Settings, Custom fields first.");
              return;
            }
            try {
              await lumen.put(`/api/v1/custom-fields/values/property/${locationId}`, { values });
              setSaved("Saved to the property. Your crew sees the same details on the job.");
            } catch (e) {
              refuse(PROPOSAL_ANCHORS.propertySave, `Could not save to the property: ${apiErrorMessage(e)}`);
            }
          }}
        />
        {(w.kind === "price_line" || w.kind === "priced_line") && <SmartPriceHint smart={smart} widgetId={w.id} />}
      </div>
    );
  };

  /** "This proposal": what is true of the whole document, in the right panel with nothing selected. */
  const proposalPanel = (
    <div data-proposal-panel style={{ display: "grid", gap: 8, fontSize: 12, color: "#0F1F2A", marginBottom: 10 }}>
      <h4 style={{ margin: "4px 0 0", fontSize: 13 }}>This proposal</h4>
      <CustomerFields
        search={contactSearch} onSearch={setContactSearch}
        contact={contact} contacts={contacts}
        onPickContact={(id) => { setContactId(id); setPickedContact(contacts.find((c) => c.contact_id === id) || null); }}
        locations={locations} picked={pickedLocationIds} onPickLocations={setPickedLocationIds}
        onAddLocation={addLocation}
      />
      <label style={{ display: "grid", gap: 3, fontWeight: 600 }}>Good until
        <input type="date" data-valid-until value={validUntil} onChange={(e) => setValidUntil(e.target.value)}
          style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "5px 8px", fontSize: 12, fontWeight: 400 }} />
      </label>
      {sentTo.length > 0 && <div data-sent-to="1" style={{ color: "#475569" }}>{sentToLine(sentTo)}</div>}
      {/* SPARK Sales Authority: where this proposal stands with a manager's approval. */}
      <ProposalApprovalChip api={api} proposalId={revision ? revision.proposalId : liveId} revisionId={revision ? revision.revisionId : null}
        refreshKey={approvalTick} onDecided={(m) => setSaved(m)} />
      {/* ONE RULE FOR THE TOTAL (D-164): never one sum across billing bases;
          a total per basis instead (D-SNOW-TEMPLATE-NEVER-TOTALS). */}
      <div data-doc-total={perEventBasis ? "" : totals.total} data-pricing-basis={perEventBasis || ""} style={{ fontWeight: 700 }}>
        {perEventBasis
          ? (basisRows ? basisRows.map((g) => `${g.label} ${money(g.amount, ctx.currency)}`).join(" · ") : PER_EVENT_SENTENCE)
          : totals.total > 0 ? `Total ${money(totals.total, ctx.currency)}` : "No priced lines yet"}
      </div>
      <SmartPricePanel smart={smart} doc={doc} noTotal={!!perEventBasis} />
      {revision && (
        <RequestedChanges
          items={requestItems}
          note={revMeta?.request_note || null}
          requestedBy={revMeta?.requested_by || null}
          summary={diffSummary(diff)}
          onToggle={toggleRequestItem}
        />
      )}
      <button type="button" data-ask-sections onClick={() => setAskOpen(true)}
        title="Have IDA write, rewrite or build a section from your services and terms. Uses your AI usage."
        style={{ justifySelf: "start", border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "5px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", color: "#8B3DFF" }}>
        Have IDA write a section
      </button>
    </div>
  );

  const sendLabel = revision ? `Send v${revMeta?.document_version ?? 2}` : "Send to customer";
  /* THE NINE SECTION TEMPLATES (D-168), on the canvas's own "Add template":
     each is a Container tree of normal widgets the author can take apart. */
  const sectionTemplates = useMemo(() => PROPOSAL_SECTION_TEMPLATES.map((t) => ({
    id: `section-${t.key}`, name: t.name,
    site: siteOf({ v: 2, settings: { ...doc.settings }, sections: [t.build()] } as BuilderDocument, t.name),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [doc.settings.style]);

  return (
    <>
      {!ready ? (
        <div role="status" data-proposal-opening style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15,31,42,.35)" }}>
          <div style={{ background: "#fff", borderRadius: 10, padding: "18px 22px", fontSize: 14, color: "#0F1F2A" }}>Opening your document…</div>
        </div>
      ) : (
        <DesignBuilder
          mode="document"
          studio="document"
          kit={kit}
          storageKey={`ia.design.doc.v1:proposal:${revision?.revisionId ?? liveId ?? "new"}`}
          browserCopy={false}
          initial={opened}
          startTemplates={startTemplates}
          startVersions={startVersions}
          starter={() => startTemplates[0]?.site() ?? blankSite()}
          blank={blankSite}
          data={ctx.merge}
          extras={{ proposalCtx: ctx, currency: ctx.currency }}
          hostEdit={hostEdit}
          say={say}
          onSiteChange={(site) => {
            const page = site.pages[0];
            if (!page) return;
            setDoc(toBuilderDocument(page, lookOpts(site)));
            if (page.title !== title) setTitle(page.title);
          }}
          templates={sectionTemplates}
          onPickWidget={pickWidget}
          widgetLocks={partLocks}
          widgetContent={partSettings}
          pagePanel={proposalPanel}
          applyLabel={sendLabel}
          onApply={() => { void (revision ? saveRevision(true) : save(true)); }}
          onSaveDraft={async () => {
            if (revision) { await saveRevision(false); return "Revision saved. The customer still sees the version they were sent."; }
            const said = await save(false, false);
            if (!said) throw new Error(lastSaid.current || "it was refused");
            return said;
          }}
          onSaveTemplate={revision ? undefined : (picked, name) => saveAsTemplate(name, "", picked)}
          onClose={leave}
        />
      )}

      {/* MEASURE THE PROPERTY (SPARK Sales Authority, 22 Oct 2026): the
          Property Maps tile. The kept shapes land where the author is, as
          priced lines with the measured quantity, and the map as a picture. */}
      {measuring && (
        <MeasurePropertyDialog
          onClose={() => setMeasuring(false)}
          deal={deal ? { dealId: deal.dealId, contactId: deal.contactId, title: deal.title } : null}
          proposalId={liveId}
          startAddress={measureStartAddress}
          offerings={offerings}
          onSaved={(msg) => setSaved(msg)}
          onAdd={(r: MeasureResult) => {
            placePicked(measuredNodes(r), { afterLastPriced: true });
            setMeasuring(false);
            setSaved(`Added ${r.lines.length} measured line${r.lines.length === 1 ? "" : "s"}${r.exhibit ? " and the measured map" : ""} for ${r.address}.`);
          }}
        />
      )}

      {/* The ONE catalogue picker, multi-select, opened by the Product Cards /
          Product Line Items tiles. What it drops is atomic `catalog_card` /
          `price_line` widgets. */}
      {pickingCatalogue && (
        <IadmModal
          open
          size="info"
          product="oliver"
          eyebrow="OLIVER · Products & services"
          title={pickingCatalogue === "product_cards" ? "Add product cards" : "Add priced lines"}
          onClose={() => setPickingCatalogue(null)}
          z={OVER_DESIGN_BUILDER_Z}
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
                placePicked(nodes as Widget[]);
                setPickingCatalogue(null);
                setSaved(`Added ${nodes.length === 1 && pickingCatalogue === "product_cards" ? picks.length : nodes.length} from your catalog.`);
              }}
            />
          </div>
        </IadmModal>
      )}

      {/* Terms: pick saved clauses, and they land as plain text. No live link
          back to the library: a term somebody signed must not change because
          the library did. */}
      {pickingTerms && (
        <IadmModal
          open
          size="info"
          product="oliver"
          eyebrow="OLIVER · Your saved terms"
          title="Add terms"
          onClose={() => setPickingTerms(false)}
          z={OVER_DESIGN_BUILDER_Z}
        >
          <div style={{ padding: 16 }}>
            <ClausePicker
              clauses={clauses}
              onCancel={() => setPickingTerms(false)}
              onAdd={(picked) => {
                const nodes = nodesForClauses(picked);
                if (!nodes.length) { setPickingTerms(false); return; }
                placePicked(nodes as Widget[]);
                setPickingTerms(false);
                setSaved(`Added ${picked.length} term${picked.length === 1 ? "" : "s"}. They are ordinary text now. Edit them however you like.`);
              }}
            />
          </div>
        </IadmModal>
      )}

      {/* A fact that lives in no record, typed in ONE box, opened by the Send
          refusal's jump, writing the ONE store (`settings.merge`). */}
      {editingToken && (
        <TokenBox
          token={editingToken}
          label={plainLabel(editingToken, detailLabels)}
          help={declaredDetails(doc)[editingToken]?.help || tokenHelp(editingToken)}
          value={mergeValues(doc)[editingToken] || ""}
          onSet={(v) => editDoc((d) => setMergeValue(d, editingToken, v))}
          onClose={() => setEditingToken(null)}
        />
      )}

      {/* "Who gets this?": a project's proposal is sent to the people ticked here. */}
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
          onSend={async (recipients) => { await save(true, true, recipients); }}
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
            editDoc((d) => (sections as unknown[]).reduce<BuilderDocument>((next, sec) => addSection(next, sec as any), d));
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
          No note: you started this revision yourself.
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
 * THE CUSTOMER, in Document Studio's right panel ("This proposal", with
 * nothing selected): who the document is for, picked once, and which of their
 * locations it covers. Searches the API as you type (name, email, company).
 */
function CustomerFields({
  search, contact, contacts, onSearch, onPickContact, locations, picked, onPickLocations, onAddLocation,
}: {
  search: string;
  contact: ContactRow | null;
  contacts: ContactRow[];
  onSearch: (q: string) => void;
  onPickContact: (id: string) => void;
  locations: LocationRow[]; picked: string[]; onPickLocations: (ids: string[]) => void;
  onAddLocation: (f: AddLocationFields) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const label = (c: ContactRow) =>
    c.company_name || [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "";
  const box: React.CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "5px 8px", fontSize: 12, width: "100%", boxSizing: "border-box" };

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <span style={{ fontWeight: 600 }}>Customer</span>
      {contact && !open ? (
        <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {contact.company_name ? <Building2 size={13} /> : <UserRound size={13} />}
          <strong data-customer-picked>{label(contact)}</strong>
          <button type="button" onClick={() => setOpen(true)} title="Choose a different customer"
            style={{ background: "none", border: "none", color: brandColor("#0C4A60"), textDecoration: "underline", cursor: "pointer", fontSize: 12, padding: 0 }}>
            Change
          </button>
        </span>
      ) : (
        <span style={{ position: "relative", display: "block" }}>
          <input
            value={search}
            autoFocus={open}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 150)}
            onChange={(e) => { onSearch(e.target.value); setOpen(true); }}
            placeholder="Type a customer's name"
            data-customer-search="1"
            style={box}
          />
          {open && contacts.length > 0 && (
            <span style={{
              position: "absolute", top: "100%", left: 0, right: 0, zIndex: 20, marginTop: 4, background: "#fff",
              border: "1px solid #CBD5E1", borderRadius: 6, boxShadow: "0 8px 24px rgba(0,0,0,.18)",
              maxHeight: 260, overflowY: "auto",
            }}>
              {contacts.slice(0, 25).map((c) => (
                <button key={c.contact_id} type="button" title={`Use ${label(c)}`}
                  onMouseDown={(e) => e.preventDefault()}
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
      )}
      {contact && locations.length > 0 && (
        <span style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
          <MapPin size={13} />
          {locations.map((l) => {
            const id = String(l.location_id).toLowerCase();
            const on = picked.includes(id);
            return (
              <button key={id} type="button" data-location-chip={on ? "on" : "off"}
                title={on ? `${l.name} is covered by this document. Click to remove it.` : `Add ${l.name} to this document`}
                onClick={() => onPickLocations(on ? picked.filter((x) => x !== id) : [...picked, id])}
                style={{
                  borderRadius: 999, padding: "2px 9px", fontSize: 11, cursor: "pointer",
                  border: "1px solid #CBD5E1",
                  background: on ? "#0F1F2A" : "#fff", color: on ? "#fff" : "#0B1C24",
                }}>
                {l.name}{l.city ? ` · ${l.city}` : ""}
              </button>
            );
          })}
        </span>
      )}
      {contact && <AddAnotherLocation onAdd={onAddLocation} />}
      {/* Several locations (Codex 8 Dec): say how many are covered, offer all-at-once, and say where the maps are run. */}
      {contact && locations.length > 1 && (
        <span data-locations-help="1" style={{ display: "grid", gap: 4, color: "#475569", fontSize: 11, lineHeight: 1.4 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span data-locations-count="1">{picked.length} of {locations.length} locations covered. Click a name to add or remove it.</span>
            <button type="button" data-locations-all="1"
              onClick={() => onPickLocations(picked.length === locations.length ? [] : locations.map((l) => String(l.location_id).toLowerCase()))}
              style={{ background: "none", border: "none", color: brandColor("#0C4A60"), textDecoration: "underline", cursor: "pointer", fontSize: 11, padding: 0 }}>
              {picked.length === locations.length ? "Clear all locations" : "Select all locations"}
            </button>
          </span>
          <span data-locations-maps-hint="1">
            Add a location with + Add another location above. To measure the maps for all the ticked locations at once and review each one before you send, use{" "}
            <Link to={CREATE_PROPOSAL_ROUTE} data-create-proposal-link="1" style={{ color: brandColor("#0C4A60"), textDecoration: "underline", fontWeight: 600 }}>Create a proposal</Link>
            {" "}(Invoicing &amp; Administration &gt; Billing &gt; Quotes &amp; Proposals): pick the customer and the template, tick the locations, then press Fill the proposal. This editor's changes are not saved when you go there.
          </span>
        </span>
      )}
    </div>
  );
}

/** Opens Quotes & Proposals with the Create a proposal flow already open (useQuickAddParam ?new=proposal). */
export const CREATE_PROPOSAL_ROUTE = "/app/services/oliver_quotes?new=proposal";

export interface AddLocationFields { name: string; street: string; city: string; state: string; zip: string }

/** What the control says beside it: one line, shown with the button (Codex nov r2, proposal-for-several-places). */
export const EACH_LOCATION_LINE = "Each location gets its own map and its own measurements, and its own block in the proposal.";

/**
 * "+ Add another location": a visible control under the customer's locations. Opens a small form (name, street, city,
 * state, ZIP), adds the location to the customer and covers it in this document. Same fields as the Locations card.
 */
function AddAnotherLocation({ onAdd }: { onAdd: (f: AddLocationFields) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<AddLocationFields>({ name: "", street: "", city: "", state: "", zip: "" });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const box: React.CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "4px 7px", fontSize: 12, minWidth: 0, boxSizing: "border-box" };
  const set = (k: keyof AddLocationFields) => (e: React.ChangeEvent<HTMLInputElement>) => setF((c) => ({ ...c, [k]: e.target.value }));
  async function save() {
    if (!f.street.trim()) { setProblem("Type the street address."); return; }
    setBusy(true); setProblem(null);
    try { await onAdd(f); setF({ name: "", street: "", city: "", state: "", zip: "" }); setOpen(false); }
    catch (e) { setProblem((e as Error).message || "That did not save. Try again."); }
    finally { setBusy(false); }
  }
  return (
    <span data-add-location="1" style={{ display: "grid", gap: 4, fontSize: 11, color: "#475569", lineHeight: 1.4 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button type="button" data-add-location-open="1" onClick={() => setOpen((v) => !v)}
          style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "3px 9px", fontWeight: 600, fontSize: 12, cursor: "pointer", color: "#0B1C24" }}>
          + Add another location
        </button>
        <span data-add-location-line="1">{EACH_LOCATION_LINE}</span>
      </span>
      {open && (
        <span style={{ display: "grid", gap: 4 }}>
          <input aria-label="Location name" placeholder="Name (North lot)" value={f.name} onChange={set("name")} style={box} />
          <input aria-label="Street" placeholder="Street" value={f.street} onChange={set("street")} style={box} />
          <span style={{ display: "grid", gridTemplateColumns: "1fr 56px 80px", gap: 4 }}>
            <input aria-label="City" placeholder="City" value={f.city} onChange={set("city")} style={box} />
            <input aria-label="State" placeholder="State" value={f.state} onChange={set("state")} style={box} />
            <input aria-label="ZIP" placeholder="ZIP" value={f.zip} onChange={set("zip")} style={box} />
          </span>
          {problem && <span role="alert" style={{ color: "#B91C1C" }}>{problem}</span>}
          <span style={{ display: "flex", gap: 6 }}>
            <button type="button" data-add-location-save="1" disabled={busy} onClick={() => void save()}
              style={{ border: 0, background: brandColor("#0C4A60"), color: "#fff", borderRadius: 6, padding: "4px 10px", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{busy ? "Adding…" : "Add location"}</button>
            <button type="button" disabled={busy} onClick={() => setOpen(false)}
              style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>Cancel</button>
          </span>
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
            ? `: ${planLocationName(locations, documentLocationId)}` : ""}.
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
                title={`${PUT_IT_BACK}: this field follows your own record again`}
                onClick={() => patch(putCustomFieldBackProps(p))}>
                {PUT_IT_BACK}: {choice ? choice.label : key}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 10, color: "#5A7A8A", lineHeight: 1.4 }}>
            This comes straight from your own records and changes when the customer
            does. Type over it on the page and it stops following: you can put it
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
            Your library is empty. Start from a pack and edit the words: they become yours.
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
            title="Use the logo from your brand settings: the one every document wears"
            onClick={() => patch({ logoUrl: "" })}>Your brand logo</button>
          <button type="button" data-logo="none"
            style={{ ...miniBtn, background: current === "none" ? "#0B6E8C" : "#fff", color: current === "none" ? "#fff" : "#334155" }}
            title="No picture: your business name in its place"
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
              ? "Put “Recommended” on this card. Only one card in a row can have it: putting it here takes it off the others."
              : `Put “${preset.text}” on this card`}
            onClick={() => patch(ribbonProps({ text: preset.text, colour: preset.colour, preset: preset.preset }))}>
            {preset.text}
          </button>
        ))}
        <button type="button" data-tag-clear="1" style={miniBtn} title="Take the ribbon off this card"
          onClick={() => patch(ribbonProps(null))}>No ribbon</button>
      </div>
      <input style={INPUT} value={tag?.text || ""} data-tag-text="1"
        placeholder="Or type your own: “Best for corner lots”"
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
              : "This card is showing the price it was loaded with: your catalog is not open here. Reopen the builder to refresh it."}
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
   Ask IDA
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
    <IadmModal open onClose={onClose} product="argus" brand="ida" eyebrow="Ask IDA" z={OVER_DESIGN_BUILDER_Z}
      title="Have IDA draft this for you"
      subtitle="IDA writes sections you can then edit like anything else. It never invents a price."
      size="info"
      footer={
        <>
          <button type="button" style={ghostDark} onClick={onClose} title="Close without adding anything">Cancel</button>
          {result
            ? <button type="button" style={IDA_ACTION} data-ask-ida-action title="Add these sections to the end of the document"
              onClick={() => onAccept(result.sections)}>Add {result.sections.length} section{result.sections.length === 1 ? "" : "s"}</button>
            : <button type="button" style={IDA_ACTION} data-ask-ida-action disabled={busy || !instruction.trim()} onClick={ask}
              title="Send this to IDA. Uses your AI and agent usage.">{busy ? "Thinking…" : "Ask IDA"}</button>}
        </>
      }>
      <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {(["section", "document"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setScope(k)}
              title={k === "section" ? "One section" : "Several sections: a whole document"}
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
          IDA returns sections, never finished markup, so everything it writes stays editable on the page.
        </div>
      </div>
    </IadmModal>
  );
}

/* ── small shared bits ───────────────────────────────────────────────────── */

const LBL: React.CSSProperties = { fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#5A7A8A" };
const INPUT: React.CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 4, padding: "6px 8px", fontSize: 12, background: "#fff", color: "#0B1C24", width: "100%" };
const miniBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 4, border: "1px solid #CBD5E1", background: "#fff", borderRadius: 4, padding: "5px 9px", fontSize: 11, fontWeight: 600, color: "#334155", cursor: "pointer" };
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
        title={`${label}: typed once, filled everywhere it appears`}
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

export default ProposalStudio;
