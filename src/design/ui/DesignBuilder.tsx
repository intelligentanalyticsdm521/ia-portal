/**
 * design/ui/DesignBuilder.tsx — THE Design Builder, opened in a mode.
 *
 * Phase 1 wires Website mode. The canvas is an iframe whose document IS the
 * compiler's output (compile.ts, the same module the publish uses), so what
 * the author sees is what publishes; the only difference is the data-ds-id
 * attributes that let a click find a widget (stripAnnotations removes them,
 * and the determinism test proves the rest is byte-identical).
 *
 * The iframe is sandboxed WITHOUT scripts: a raw HTML widget's code cannot
 * run inside the Portal. The builder reads clicks from the parent.
 *
 * Editing works the way Elementor's editor does (28 Oct 2026, Brandon's
 * newsletter walk): the canvas layer (CanvasChrome.ts) gives each section its
 * handle, a widget is selected with one click, widgets and sections drag, a
 * panel tile drags onto the page at the drop point, and "+ Add section |
 * Add template" sit on the page. The right panel is Content | Style |
 * Advanced for every widget, column and section.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { builderProduct, type BuilderProduct } from "../../lib/builderProduct";
import { productColor, textOnColor } from "../../config/productTheme";
import { AskIdaButton, IDA_ACTION } from "../../builder/AskIdaButton";
import { IDA_DARK, IdaOrb } from "../../components/ida/IdaParts";
import type { BrandKit } from "../../lib/brandKit";
import { compilePage, pagePathOf, previewHtml } from "../compile";
import { markDraftLinks } from "../draftLinks";
import { brandChecks } from "../brandChecks";
import { socialChecks, type PlanItem } from "../social";
import { effectCosts, weightReadout } from "../effects";
import { weightRows, speedChipTitle, SPEED_WORDS, SPEED_DETAILS_TITLE } from "../speedWords";
import {
  addColumn, addSection, addWidget, duplicateNode, findInSite, moveNode, patchSection,
  removeNode, setAmbient, setAnimation, setOption, setSlot, setPanelsHold, setStyle, setTheme, setFrame, setSize,
  refreshAssetUrls, assetIdsOf, addSectionAt, canDrop, insertSections, insertWidgetAt, moveSectionTo,
  moveWidgetTo, patchColumn, setFlex, setPartStyle, setStructure, setStyleMeta, type DropTarget,
  copyNode, pasteNode, pasteStyle, resetStyle, deleteNode, arrangeWidget, renameWidget, moveOnto, setEditorHidden, type Clip,
} from "../editOps";
import { AMBIENT_EFFECTS, AMBIENT_STRENGTHS, AURORA_DIM, ambientColorLabel, ambientFields, ambientHelp, ambientPick, auroraColorPick } from "../ambientEffects";
import { keyAction, UNDO_SCOPE_ATTR } from "./keys";
import { missingAlt, renamePage } from "../pagesOps";
import { setAddress } from "../newPage";
import { PostsGuide } from "./PostsGuide";
import { PostsQueryPicker } from "./PostsQueryPicker";
import { addBlogToMenu } from "../blogPage";
import type { PostsGuideHost } from "../postsGuide";
import { PagesDialog } from "./PagesDialog";
import { CanvasSizeField } from "./CanvasSizeField";
import { NewPageDialog } from "./NewPageDialog";
import { partStudioTitle, regionsFor, siteMenuItems, siteParts, type PartKind, type PartSettings } from "../siteParts";
import { builderStart } from "../studioOpen";
import { replaceWidget } from "../editOps";
import { markWordsIn, widgetWithWords } from "../email/heldWords";
import { webStudioTemplates, newFromTemplate, startPanelWords, type StudioKind, type StudioTemplate } from "../studioTemplates";
import { STUDIOS, studioOfMode, widgetsForStudio, type StudioId } from "../studios";
import { StudioTemplatePicker, type StudioTemplatePickerProps } from "./StudioTemplatePicker";
import { PageSearchFields } from "./PageSearchFields";
import { logoStartingPoints } from "../samples/canvas";
import { readSavedSections, removeSavedSections, saveSections, sectionKind, SECTION_KINDS, type SavedSections, type SectionKind } from "../sectionLibrary";
import { barName, browserCopyId, keepInLibrary, listTemplates as listAccountTemplates, removeTemplate as removeAccountTemplate, saveDesign, saveStateLabel, saveTemplate as saveAccountTemplate, saveWithFallbackUsing, sectionTemplateSite, TEMPLATE_KIND, type AccountTemplate, type BrowserStore, type LibraryFormat } from "../accountStore";
import { SiteSettingsPanel } from "./SiteSettingsPanel";
import { siteBrandKit, socialLinksOf } from "../siteSettings";
import { holdsWidgets, panelFor } from "../tabPanels";
import { CustomFieldPicker, OfferedExtras } from "./OfferedWidgetExtras";
import { STUDIO_OFFERED_WIDGETS } from "../offeredSwitch";
import { alignFrames, deleteMany, distributeFrames, duplicateMany, groupFrames, moveFrames, setFrames, setStyleMany, toggleInSelection, type GroupAlign } from "../multiSelect";
import { editTargetFor, editedValue, editedPathValue, startEditing } from "./inlineEdit";
import { ContextMenu, Toast, menuItems, type MenuAction } from "./EditorMenus";
import { StructurePanel } from "./StructurePanel";
import { installChrome, type ChromeApi, type DragPayload, type Structure } from "./CanvasChrome";
import { GlobalSwatches } from "./StyleControls";
import { styleOffer, SizeWithPresets, Alignment, BackgroundFields, BorderFields, BOX_ALIGN, BoxAlignment, Check, Choice, ColorPick, ColorResolve, DeviceOverrides, EffectsFields, FlexFields, Group, HideOnFields, HoverExtras, HoverSpinFields, LayoutFields, NumberIn, PanelTabs, PartFields, ShadowFields, SidesIn, StateTabs, TextGradientFields, TransformFields, Typography, h4 } from "./StyleControls";
import { toolOn } from "../tools";
import { optionShown, slotShown } from "../widgets/types";
import { REMOVE_BACKGROUND } from "../imageTools";
import { RemoveBackgroundField } from "./ImageTools";
// Media Studio's logo tools (approved mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, built 16 Nov 2026).
import { CHANGE_WITH_AI, CleanVectorCheck, CombineShapesPanel, ImageLogoTools, LogoPageSettings, LogoTemplateAdvanced, LogoTemplateContent, LogoTemplateStyles, SaveAllDialog, ShapeLogoTools, TabOptions, tracePicture, WordsToShapesField, type SaveAllPayload } from "./LogoPanels";
import { downloadSettings, placeLogoTemplate } from "../logoKit";
import { loadLogoFonts } from "./logoFonts";
import { downloadIconPack } from "./logoFiles";
import type { LogoSet } from "../logo";
import { CanvasWidgetExtras } from "./CanvasWidgetExtras";
import { colorResolver } from "../canvas";
import { useLumenApi } from "../../hooks/useLumenApi";
import { useBrandIcon } from "./useBrandIcon";
import { MODES, widgetsForMode } from "../modes";
import { BUILDER_FEATURE } from "../panel";
import { WidgetPanel } from "./WidgetPanel";
import type { WidgetLock } from "../../builder/tier";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import type { FeatureMap } from "../../lib/entitlements";
import { normalizeSite, type DesignDoc, type DesignSite, type ImageValue, type ModeId, type Section, type SlotValue, type StyleProps, type StyleSet, type WidgetNode } from "../schema";
import { SKIN_IDS, SKIN_LABELS } from "../themes";
import { BP_PHONE, BP_TABLET } from "../tokens";
import { WIDGETS } from "../widgets";
import { NARROW_MEDIA_QUERY } from "../../builder/responsive";
import { PhoneGate } from "../../components/mobile/PhoneStop";
import type { StopNoun } from "../../lib/phoneStop";
import { openBuilder } from "../../builder/builderOpen";
import { postsCarouselCardsLabel } from "../widgets/offered";
import { DocumentFields, field, label, ListRowOpen, PagesForLinks, smallBtn, SlotEditor, type PickImage, type TextAssist } from "./SlotEditors";
import { BUILTIN_TAGS } from "../../builder/merge";
import { CanvasStage, canvasSlotValue, FrameFields, LogoVersionsPanel, useCanvasExports, framesOf, CanvasLayers, MultiPanel, CanvasPageStrip, CanvasPresent, CanvasPageGrid } from "./CanvasParts";
import { CanvasPagePanel } from "./CanvasPagePanel";
// Animate (approved Canvas mockup piece 14, 16 Nov 2026): Advanced > Animation, the MP4 and GIF buttons.
import { ARRIVE_MOVES, COUNT_TYPES, COUNT_UP, GROW, LEAVE_MOVES, SPEEDS, cleanMotion, countableWords, defaultVideoSize, hasNumber, motionOf, timeline as motionTimeline } from "../animate";
import { makeVideo } from "./videoExport";
import { saveBlob } from "./exporters";
import { browserMeasure as videoMeasure } from "./textMeasure";
import { TemplateWidgetPanel, YourDesignsPanel } from "./CanvasPickers";
import { addDesignPages, documentColors, downloadSettingsOf, fixContrast, guidesOf, loadTemplateInto, tidyFrames } from "../canvasPage";
import { eraseStrokes, makeStroke, penOf, strokesOf } from "../widgets/drawing";
import { DocumentColors } from "./StyleControls";
import { addCanvasPage, deleteCanvasPage, duplicateCanvasPage, MAX_CANVAS_PAGES, moveCanvasPage } from "../canvasPages";
import { DesignMediaPicker } from "./DesignMediaPicker";
import { getShopContext } from "../shopContext";
import { CANVAS_TYPES, canvasBox as canvasBoxOf, canvasWidgets } from "../canvas";
import { newCanvasFrame } from "../canvasTools";
import { compileEmail } from "../email/compileEmail";
import { blockingGuards, emailGuards, sizeMeter, type Guard } from "../email/guards";
import { INBOX_VIEWS, inboxPreview, type InboxView } from "../email/inboxPreview";
import { fillPreview, type MergeSample } from "../email/mergeTags";
import { UNSUBSCRIBE_TOKEN } from "../email/widgets";
import { applyPicture, applyWords, askGate, currentWords, lumenAskSource, runAsk, textSlotOf, type AskAction, type AskSource } from "../askArgus";
import { aiWriterMessage } from "../../lib/aiWriter";
import { DESIGN_BUILDER_Z } from "./layers";
import { CANVAS_READY_ATTR, holdScroll, rewriteCanvas } from "./canvasWrite";
import { documentDef } from "../documents/bridge";

export interface DesignMediaApi {
  list: (params: { page: number; perPage: number; search: string }) => Promise<any>;
  upload: (file: File) => Promise<{ url: string; attachmentId: number | null }>;
  describe: (attachmentId: number, alt: string) => Promise<void>;
}

/** One change a studio host makes to the work (DesignBuilderProps.hostEdit). */
export interface HostEdit {
  nonce: number;
  apply: (site: DesignSite, page: number, selected: string | null) => { site: DesignSite; select?: string | null };
}

/** A message with a link and a tone (Pages draft + Publish: Draft saved / Published / Published with a problem). */
export interface BuilderNote { text: string; url?: string | null; urlLabel?: string; tone?: "live" | "draft" | "problem" }
const isNote = (v: unknown): v is BuilderNote => !!v && typeof v === "object" && typeof (v as BuilderNote).text === "string";

export interface DesignBuilderProps {
  mode?: ModeId;
  kit: BrandKit;
  /** Where the work is kept in this browser (phase 1; the server store is phase 5). */
  storageKey: string;
  /** A site to start from when nothing is saved yet. */
  starter: () => DesignSite;
  /** A blank site. */
  blank: () => DesignSite;
  media?: DesignMediaApi | null;
  /** The dev publish target's address (dev only). */
  publishUrl?: string | null;
  /** Open THIS work (a proposal converted for Documents mode) instead of anything saved. */
  initial?: DesignSite | null;
  /**
   * Documents: hand the work back to the screen that opened it ("Use in the
   * proposal"). A promise that answers true says the work is saved (Website
   * Studio on a WordPress page: Publish wrote it to the website).
   */
  onApply?: (site: DesignSite, page: number) => void | Promise<boolean | string | BuilderNote | void>;
  /** Logo mode: upload the SVG and make it the Brand kit's logo. */
  onSetBusinessLogo?: (svg: string, version: string) => Promise<void>;
  /** Logo/icon mode: keep the icon in the business's library. */
  onSaveIcon?: (svg: string) => Promise<void>;
  /** Media Studio: Save all to Brand kit (every version to the library, the logo, the colors and fonts the person said yes to). */
  onSaveAllToBrandKit?: (p: SaveAllPayload) => Promise<void>;
  /** A message from the screen that opened the builder (an upload that failed). */
  notice?: string | null;
  /** Social: the content plan item this post is for. */
  plan?: PlanItem | null;
  applyLabel?: string;
  /** Merge values for documents ({{customer.name}}). */
  data?: Record<string, string>;
  /** Passed to the mode's own widgets (the proposal's render context). */
  extras?: Record<string, unknown>;
  /** Email Studio: send the design to the signed-in person's own inbox through the real send path; answers what to say. */
  onSendTest?: (site: DesignSite) => Promise<string>;
  /** Email Studio: a marketing email must carry the unsubscribe footer (default true). */
  emailMarketing?: boolean;
  /**
   * Email mode: "Write with AI" beside the subject and each text block (23 Oct
   * 2026, Brandon: the AI is in Email Studio, not a page of its own). The
   * caller supplies it (EmailStudio, with the AI Writer's calls and plan gate),
   * so the builder itself names no product.
   */
  textAssist?: TextAssist;
  /**
   * Where the bar's Ask ARGUS gets its words and pictures (askArgus.ts).
   * Default: the old My Brand editor's LUMEN calls. Email Studio passes the
   * AI Writer's (the calls its "Write with AI" makes).
   */
  askSource?: AskSource;
  /** The name in the title bar ("Newsletter Studio"); the mode's label otherwise. */
  studioName?: string;
  /**
   * The product whose color the studio wears (Brandon, walk 11 Nov 2026 step
   * 1.6: "The website studio is all yellows which is OLIVER"). Left out: Website
   * Studio is ARION's, every other mode wears the page it was opened from, then
   * its home product (lib/builderProduct.ts DESIGN_MODE_HOME).
   */
  product?: BuilderProduct;
  /** The top-left button's words ("Back to setup" when the AI website setup opens the logo editor); "Back" otherwise. */
  backLabel?: string;
  /**
   * The plan answer Ask ARGUS is judged on, when the screen that opened the
   * builder has its own (the AI website setup, before the owner has signed in:
   * arion-api's answer for the business). Default: the signed-in business's.
   */
  askFeatures?: FeatureMap | null;
  /**
   * Which studio this is (design/studios.ts): its widget subset, its start
   * screen's words and its final action. Absent = the mode's own studio.
   * Every studio is this one builder; only the config differs.
   */
  studio?: StudioId;
  /**
   * The start screen's templates ("Pick a template" or "Start blank"), shown
   * when nothing is given to open. Absent = the studio's own sample (starter).
   * The builder never opens what was on the screen last (builderStart).
   */
  startTemplates?: StudioTemplate[] | null;
  /** Your templates' Versions (Document Studio, Q17): passed to the start picker. */
  startVersions?: StudioTemplatePickerProps["versions"];
  /** A line over the start screen's cards (templates that did not load). */
  startNotice?: string | null;
  /**
   * The studio host's own settings for the item, at the top of the right
   * panel when nothing on the page is selected (an email template's category
   * and sender; a proposal's customer, dates and send). The page's own
   * settings follow. Same panel, same place, in every studio.
   */
  pagePanel?: React.ReactNode;
  /**
   * A studio host's own door widgets (Document Studio: Products & Services,
   * Property Maps, Terms): adding one from the panel, by click or by drag,
   * asks the host first; true = the host opens its own picker and hands the
   * result back through `inject`.
   */
  onPickWidget?: (type: string) => boolean;
  /**
   * The host's own plan locks on its tiles (Document Studio: Property Maps
   * without SPARK Pro), drawn greyed with the padlock badge naming `plan`.
   */
  widgetLocks?: Record<string, WidgetLock & { plan?: string }> | null;
  /**
   * A change the host makes to the work (Document Studio: catalogue picks,
   * clauses and a property map's lines put after the selection; the
   * business's tax rate stamped on a Totals block), applied as ONE undoable
   * change to the work as it is now. A new `nonce` is a new change. `select`
   * is what is selected after it.
   */
  hostEdit?: HostEdit | null;
  /** The host's own controls for a selected widget, at the top of its Content tab (a proposal part's settings). */
  widgetContent?: (w: WidgetNode, update: (next: WidgetNode) => void) => React.ReactNode;
  /** A line from the host about what just happened (a refusal beside Send, "Saved PROP-00071"); each new `n` is said again. */
  say?: { text: string; n: number } | null;
  /** Hears every change, so the host always has the work as it is now (a proposal's totals and Send). */
  onSiteChange?: (site: DesignSite) => void;
  /**
   * Keep the work on the ACCOUNT as a draft; answers what to say. When given,
   * Save keeps a draft there, and leaving with unsaved changes asks: Save as
   * draft / Exit without saving / Keep editing (D-NEWSLETTER-EXIT-ASKS-TO-SAVE).
   */
  onSaveDraft?: (site: DesignSite) => Promise<string>;
  /** Keep this design as a reusable start ("Save as template"); answers what to say. */
  onSaveTemplate?: (site: DesignSite, name: string) => Promise<string>;
  /**
   * Keep the design on the business's ACCOUNT (Canvas Studio and Media Studio,
   * 2 Nov 2026; design/accountStore.ts). Save, and an autosave a moment after
   * each change, write it there; Save as template keeps a template there and
   * Save to Media Library keeps the file the canvas draws. When the account
   * does not answer, the design is kept in this browser and the bar says
   * "Saved in this browser only" until a save works. `id` is the design's row
   * (null: a new design, made on the first save; an old editor design saves
   * back to its own row); `onSaved` hears the row's id.
   */
  account?: {
    id: string | null; templateId?: string | null; onSaved?: (id: string) => void;
    /**
     * The save itself, when it is not a LUMEN design row (the Website Design
     * Builder saves its site to arion-api, per website; 2 Nov 2026). Answers
     * the row's id; `kind` is "save" for the Save button, "autosave" otherwise.
     * A throw keeps the design in this browser ("Saved in this browser only").
     */
    save?: (site: DesignSite, id: string | null, kind: "autosave" | "save") => Promise<string>;
    /** What the chip's title says about where the design is kept. */
    where?: string;
  } | null;
  /**
   * Versions (the Website Design Builder): the last saves kept on the account,
   * newest first, and Restore. `restore` answers the design as restored; the
   * builder shows it and it is already saved.
   */
  versions?: {
    list: () => Promise<{ id: string; label: string; current: boolean }[]>;
    restore: (id: string) => Promise<DesignSite>;
  } | null;
  /** Email: the values the preview fills the sender's own tags with (the business's real ones). */
  previewSample?: MergeSample;
  /**
   * Saved templates for this mode ("Add template" on the canvas): a whole
   * template or one of its sections goes onto the page. The mode's own sample
   * is always offered first.
   */
  templates?: { id: string; name: string; site: DesignSite }[] | null;
  onClose: () => void;
  /**
   * Website Studio opens on THIS page (its index in the site), never on
   * whatever was open last (D-STUDIO-REOPENS-LAST-CACHED, 6 Nov 2026).
   */
  initialPage?: number;
  /**
   * false: the builder never opens or keeps a copy of its own in this browser;
   * the screen that opened it chose the copy and keeps one itself when a save
   * fails (Website Studio: arion/sites/siteDesignStore.ts). Default true.
   */
  browserCopy?: boolean;
  /**
   * Website Studio on a page: its header and footer are drawn greyed (shared)
   * with Edit header / Edit footer, which open that one in its own Studio.
   */
  onEditPart?: (kind: PartKind, id: string) => void;
  /**
   * Website Studio on ONE header or footer (mockup screen 9): the working copy's
   * one page is the band; the rest of a page is drawn around it, greyed, from
   * `previews` (pick another page to preview); the panel holds the header
   * settings when nothing is selected.
   */
  part?: { kind: PartKind; previews: { id: string; title: string; before: Section[]; after: Section[] }[]; start?: number } | null;
  /** Website Studio on a post's body: one page, no page list; the title and details stay in Website > Posts. */
  post?: { title: string } | null;
  /** The Save button's word (a post on the Newsletters page: "Save draft", 17 Nov 2026). Default Save / Save draft. */
  saveLabel?: string;
  /**
   * After an explicit Save reached the account: what else the save does, and the words to show (a post on
   * the Newsletters page: its newsletter issue made or updated from it, Newsletter from a post, 17 Nov 2026).
   */
  afterSave?: (site: DesignSite, page: number) => Promise<string | BuilderNote | null>;
  /**
   * Website Studio on a page or a header or footer (Pages draft + Publish, approved 9 Dec 2026): the status
   * beside the name in the bar (Live, Draft, Unpublished changes), worked out from the site on screen.
   */
  publishStatus?: (site: DesignSite, page: number) => { label: string; tone: "live" | "draft" } | null;
  /** The final action's tooltip ("Publishes every page with this header"). */
  applyTitle?: string;
  /**
   * Why the final action will not work, said in words beside it BEFORE the press (Codex 9 Dec 2026 r2: "No host yet"
   * only after Publish). blocks: the button is held too. null: nothing in the way.
   */
  applyReason?: (site: DesignSite, page: number) => { words: string; blocks: boolean } | null;
  /** The step beside a held final action (Codex 9 Dec 2026 r3: "No host yet" with no way to ask for one), drawn after the reason while it blocks. */
  applyHelp?: ReactNode;
  /** The addresses of pages that are only drafts (never live yet): the preview's menu draws a link to one as a draft. */
  draftPaths?: (site: DesignSite) => string[];
  /** Said, and the final action held, while it runs ("Publishing…"). */
  applyBusy?: string;
  /** The business's booking page, for the templates' Book now buttons. */
  booking?: { label: string; href: string } | null;
  /**
   * "Set up with IDA" on a selected Posts widget (approved mockup
   * MOCKUP_BLOG_PAGE_GUIDED_2026-11-12, in Website Studio): the blog page's
   * save, its categories and tags, SPARK's lists and the business's facts.
   * Without it the guide still sets the widget up; it just cannot make the
   * blog page. `openOn`: a widget to open the guide on as the Studio opens.
   */
  postsGuide?: PostsGuideHost | null;
  /** The words a hold names (an agent's held email): the block holding them opens selected and in view, the words marked in the canvas. */
  heldWords?: string[] | null;
}

/** Elementor's "Select your structure": shares of the row. Email keeps to three columns (a 600px inbox). */
const STRUCTURES: Structure[] = [
  { label: "One column", spans: [1] }, { label: "Two columns", spans: [1, 1] }, { label: "A third and two thirds", spans: [1, 2] },
  { label: "Two thirds and a third", spans: [2, 1] }, { label: "Three columns", spans: [1, 1, 1] }, { label: "Quarter, quarter, half", spans: [1, 1, 2] },
  { label: "Half, quarter, quarter", spans: [2, 1, 1] }, { label: "Quarter, half, quarter", spans: [1, 2, 1] }, { label: "Four columns", spans: [1, 1, 1, 1] },
];
const EMAIL_STRUCTURES = STRUCTURES.filter((s) => s.spans.length <= 3);
/** Widgets whose words have a typeface (the Style tab's Typography group). */
const NO_TYPE = new Set(["spacer", "divider", "image", "group", "video", "map", "html", "anchor", "gallery", "carousel", "shape", "qr-code", "audio", "frame", "photo-grid", "chart", "line", "graphic"]);
/** Widgets whose words take a text gradient on every output (11 Nov 2026 port). */
const TEXT_GRADIENT_TYPES = new Set(["heading", "text", "text-mark"]);
/** Widgets with pictures: the Style tab offers CSS filters (blur, brightness...). */
const FILTER_TYPES = new Set(["image", "video", "map", "gallery", "carousel", "image-box", "site-logo", "cta"]);
/** Entrance effects (parity spec item 27): every one is CSS only, and none plays for people who ask for less motion. */
/** Entrance effect > Word by word (15 Nov 2026): offered on a Heading only (its words are split for it). */
export const WORD_BY_WORD: [string, string] = ["words", "Word by word (a heading)"];
export const ENTRANCE_EFFECTS: [string, string][] = [["", "None"], ["fade", "Fade in"], ["rise", "Rise"], ["fall", "Drop in"], ["zoom", "Zoom in"], ["zoom-out", "Zoom out"], ["slide-left", "Slide from the right"], ["slide-right", "Slide from the left"], ["bounce", "Bounce in"], ["flip", "Flip in"], ["turn", "Turn in"]];

const DEVICES: { key: "desktop" | "tablet" | "phone"; label: string; width: number | null }[] = [
  { key: "desktop", label: "Desktop (1280px)", width: 1280 },
  { key: "tablet", label: `Tablet (up to ${BP_TABLET}px)`, width: BP_TABLET },
  { key: "phone", label: `Phone (up to ${BP_PHONE}px)`, width: 390 },
];

const bar: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#0F1F2A", color: "#fff", flexWrap: "wrap" };
const ghost: React.CSSProperties = { border: "1px solid rgba(255,255,255,.35)", background: "transparent", color: "#fff", borderRadius: 6, padding: "6px 11px", fontSize: 12, fontWeight: 600, cursor: "pointer" };
/** The studio's own verbs (Publish, Save as draft, Use these changes) in its product's color (walk 11 Nov 2026 step 1.6). */
function productBtn(product: BuilderProduct): React.CSSProperties {
  const c = productColor(product);
  return { ...ghost, background: c, color: textOnColor(c), border: "none" };
}
/** A pane as a full-screen drawer over the canvas (narrow layout). */
const drawerStyle: React.CSSProperties = {
  position: "absolute", inset: 0, zIndex: 30, width: "100%", padding: "0 14px calc(80px + env(safe-area-inset-bottom))", borderWidth: 0,
};
const bottomBar: React.CSSProperties = {
  display: "flex", gap: 8, padding: "8px 12px calc(8px + env(safe-area-inset-bottom))", background: "#0F1F2A", flex: "none",
};
const barBtn: React.CSSProperties = {
  flex: 1, minHeight: 44, borderRadius: 8, border: "1px solid rgba(255,255,255,.3)", background: "rgba(255,255,255,.08)",
  color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer",
};

/** Show tab `i` of a Tabs widget on the canvas (its title selected, its panel shown), as the published script does. */
function showCanvasTab(t: Element, i: number) {
  t.querySelectorAll(":scope>[role=tablist]>[role=tab]").forEach((b, j) => b.setAttribute("aria-selected", j === i ? "true" : "false"));
  t.querySelectorAll(":scope>[role=tabpanel]").forEach((p, j) => { (p as HTMLElement).hidden = j !== i; });
}

function DrawerHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div style={{ position: "sticky", top: 0, zIndex: 2, display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", padding: "8px 0", borderBottom: "1px solid #E2E8F0", marginBottom: 8 }}>
      <strong style={{ fontSize: 16 }}>{title}</strong>
      <button type="button" onClick={onClose} style={{ minHeight: 44, minWidth: 44, border: 0, background: "transparent", fontSize: 15, fontWeight: 600, color: "#0F1F2A", cursor: "pointer" }}>Done</button>
    </div>
  );
}

const pane: React.CSSProperties = { width: 300, flex: "none", overflowY: "auto", background: "#fff", borderColor: "#E2E8F0", borderStyle: "solid", borderWidth: 0 };

/**
 * Website Studio: the screen that opened the builder keeps the WHOLE website in
 * this browser when a save fails (siteDesignStore keepBrowserCopy); the builder
 * must not write what is on its screen (one page, or one header) over it.
 */
const KEPT_BY_CALLER: BrowserStore = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

function readSaved(key: string): DesignSite | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? normalizeSite(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function naturalSize(src: string): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || undefined, height: img.naturalHeight || undefined });
    img.onerror = () => resolve({});
    img.src = src;
  });
}

/** The phone stop's noun for a Design Studio mode (lib/phoneStop.ts). */
export function designStopNoun(mode: ModeId, studioName?: string | null): StopNoun {
  if (mode === "website") return "page";
  if (mode === "document") return "document";
  if (mode === "email") return /newsletter/i.test(studioName || "") ? "newsletter" : "email";
  return "design";
}

/**
 * THE PHONE STOP (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 5, approved:
 * "the phone Design Builder layout is withdrawn on phones (tablets keep it)").
 * On a phone (767 px wide or less) the editor is not drawn: "Open this on a
 * tablet or computer" with Email me the link and Or ask ARGUS to change it, and
 * Back closes it. A tablet keeps the narrow layout (below 900 px, below).
 */
export function DesignBuilder(props: DesignBuilderProps) {
  const mode = props.mode ?? "website";
  const site = props.initial ?? null;
  const pageTitle = site?.pages?.[props.initialPage ?? 0]?.title || null;
  return (
    <PhoneGate stop={{ title: props.studioName || MODES[mode].studio, subtitle: pageTitle || site?.name || null, noun: designStopNoun(mode, props.studioName), onBack: props.onClose }}>
      <DesignBuilderEditor {...props} />
    </PhoneGate>
  );
}

function DesignBuilderEditor(props: DesignBuilderProps) {
  const mode = props.mode ?? "website";
  /* THE PRODUCT'S COLOR (walk 11 Nov 2026 step 1.6): Website Studio ARION blue,
     Document Studio OLIVER yellow, SPARK's studios coral, Creative Studio the
     product it was opened from. Every verb here was OLIVER gold. */
  const { pathname } = useLocation();
  const studioId: StudioId = props.studio ?? studioOfMode(mode);
  const studio = STUDIOS[studioId];
  const product = builderProduct({ kind: mode, pathname, explicit: props.product ?? studio.product });
  const gold = productBtn(product);
  // A design kept on the account that also has a copy in this browser: the
  // account did not answer when it was last saved, so the browser copy is the
  // newer one. It opens, and it goes to the account on the first autosave.
  // Website Studio (browserCopy false): the screen that opened it chose the copy; this browser's is never opened in its place.
  const ownCopy = props.browserCopy !== false;
  // What opens, decided in one place (design/studioOpen.ts, D-STUDIO-REOPENS-LAST-CACHED).
  const [start] = useState(() => builderStart({ account: !!props.account, accountId: props.account?.id ?? null, browserCopy: props.browserCopy, saved: ownCopy ? readSaved(props.storageKey) : null, initial: props.initial ?? null, initialPage: props.initialPage }));
  const [fromBrowser] = useState<DesignSite | null>(() => (start.fromBrowser ? start.site : null));
  const [site, setSiteRaw] = useState<DesignSite | null>(() => start.site);
  // Unsaved changes: every edit, undo and redo counts; a draft save catches up.
  const [edits, setEdits] = useState(fromBrowser ? 1 : 0);
  const [savedEdits, setSavedEdits] = useState(0);
  const dirty = edits !== savedEdits;
  const [leaving, setLeaving] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  // Back pressed once while the account did not answer: the second press leaves.
  const [leaveAnyway, setLeaveAnyway] = useState(false);
  const [naming, setNaming] = useState<string | null>(null);
  const isPage = MODES[mode].page === "print";
  const isCanvas = MODES[mode].page === "canvas";
  // Email Studio: the email compiler, inbox previews and the deliverability checks.
  const isEmail = MODES[mode].page === "email";
  const [inbox, setInbox] = useState<InboxView>("gmail");
  const [darkPreview, setDarkPreview] = useState(false);
  const [plainView, setPlainView] = useState(false);
  // D-NL-TAGS-NOT-SAMPLES: the canvas shows merge tags as written ({{first name|reader}}); "Sample names" shows them filled.
  const [sampleNames, setSampleNames] = useState(false);
  const [tab, setTab] = useState<"content" | "style" | "advanced">("content");
  const [templatesAt, setTemplatesAt] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [past, setPast] = useState<DesignSite[]>([]);
  const [future, setFuture] = useState<DesignSite[]>([]);
  // The page asked for (Edit on a row, a new page just set up), never the one open last.
  const [page, setPage] = useState(start.page);
  // Website Studio on a header or footer: the page drawn around it (mockup screen 9: "pick another page to preview").
  // It opens on the first page the header lands on (6 Nov 2026, found clicking: it opened on the home page).
  const [previewAt, setPreviewAt] = useState(() => props.part?.start ?? 0);
  const [selected, setSelected] = useState<string | null>(() => props.postsGuide?.openOn ?? (props.heldWords?.length && start.site ? widgetWithWords(start.site.pages[start.page]?.sections ?? [], props.heldWords) : null));
  // The Posts widget whose right panel shows "Set up with IDA" (else All settings), and what it outlines on the page.
  const [guideFor, setGuideFor] = useState<string | null>(() => props.postsGuide?.openOn ?? null);
  const [guidePreview, setGuidePreview] = useState<{ focus: string | null; categories: string[] }>({ focus: null, categories: [] });
  // A Menu's link open in the panel: the canvas draws its mega menu open (approved 15 Nov 2026).
  const [menuRow, setMenuRow] = useState<{ widgetId: string; index: number } | null>(null);
  const onListRow = useCallback((name: string, index: number | null) => {
    const m = /^(.+)-items$/.exec(name);
    if (!m) return;
    setMenuRow((cur) => (index === null ? (cur?.widgetId === m[1] ? null : cur) : cur?.widgetId === m[1] && cur.index === index ? cur : { widgetId: m[1], index }));
  }, []);
  const guideScrolled = useRef<string | null>(null);
  const heldScrolled = useRef(false);
  // More than one selected (Shift-click, a drag box on a canvas, a group): the whole selection, `selected` first.
  // Empty when one or none is selected; it is let go when the selection moves to something outside it.
  const [multi, setMulti] = useState<string[]>([]);
  useEffect(() => { setMulti((m) => (!m.length || (selected && m.includes(selected)) ? m : [])); }, [selected]);
  const multiRef = useRef<string[]>([]);
  multiRef.current = multi;
  // NARROW (a small tablet; mobile app scope Phase 2 gave it to phones too, and
  // 9 Nov 2026 withdrew it there: a phone gets the stop above, never this
  // editor). The same number the proposal builder switches at
  // (builder/responsive.ts CHROME_DRAWER_MAX, 900px): the canvas takes the
  // whole width, the widget pane and the settings pane become full-screen
  // drawers opened from a bottom bar, tapping a widget adds it and opens its
  // settings, and the bar carries Move up / Move down for the selection.
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(NARROW_MEDIA_QUERY).matches);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(NARROW_MEDIA_QUERY);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  const [drawer, setDrawer] = useState<null | "widgets" | "settings">(null);
  const [device, setDevice] = useState<"desktop" | "tablet" | "phone">("desktop");
  const [styleDevice, setStyleDevice] = useState<"base" | "tablet" | "phone">("base");
  const [styleState, setStyleState] = useState<"normal" | "hover">("normal");
  const [themeOpen, setThemeOpen] = useState(false);
  // Canvas parity (16 Nov 2026): Present full screen and the page grid.
  const [presenting, setPresenting] = useState(false);
  // A Drawing selected: Draw on the page (on until switched off), else the pointer moves it (Canvas parity 16 Nov 2026).
  const [drawOn, setDrawOn] = useState(true);
  const [pageGrid, setPageGrid] = useState(false);
  const [message, setMessageText] = useState<string | null>(null);
  // A message's link and tone (BuilderNote); a plain message clears them.
  const [messageNote, setMessageNote] = useState<BuilderNote | null>(null);
  const [applying, setApplying] = useState(false);
  const setMessage = useCallback((m: string | BuilderNote | null) => {
    if (isNote(m)) { setMessageNote(m); setMessageText(m.text); } else { setMessageNote(null); setMessageText(m); }
  }, []);
  const [picking, setPicking] = useState<{ current: ImageValue | null; resolve: (v: ImageValue | null) => void } | null>(null);
  // Ask ARGUS (the bar's one door to the AI, D-DESIGN-STUDIO-NO-ARGUS-CREATE): write words, make a picture.
  const [askOpen, setAskOpen] = useState(false);
  // Media Studio's Ask IDA: then trace the picture into clean shapes (approved mockup, 16 Nov 2026; on by default as drawn).
  const [askTrace, setAskTrace] = useState(true);
  const [askPrompt, setAskPrompt] = useState("");
  const [askBusy, setAskBusy] = useState<AskAction | null>(null);
  const [askOptions, setAskOptions] = useState<string[]>([]);
  // Ask IDA to rewrite, Shorter, Friendlier in a canvas text widget (Canvas parity 16 Nov 2026): IDA's options for that widget.
  const [rewrite, setRewrite] = useState<{ id: string; busy: boolean; list: string[]; why: string | null } | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const canvas = useRef<HTMLElement | null>(null);
  const [canvasBox, setCanvasBox] = useState({ w: 1000, h: 700 });
  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setCanvasBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  });
  const scrollY = useRef(0);
  // What the canvas layer reads: the latest work, never a stale copy from the load that installed it.
  const siteRef = useRef<DesignSite | null>(site);
  siteRef.current = site;
  const pageRef = useRef(page);
  pageRef.current = page;
  const selectedRef = useRef<string | null>(selected);
  selectedRef.current = selected;
  /** Shift-click: add to the selection or take away. Only widgets go together (a section or column starts afresh). */
  const toggleMore = (id: string) => {
    const s0 = siteRef.current;
    const isWidget = (x: string | null) => !!x && !!s0 && findInSite(s0, pageRef.current, x)?.kind === "widget";
    if (!isWidget(id)) { setSelected(id); setMulti([]); return; }
    const prim = selectedRef.current;
    const cur = multiRef.current.length ? multiRef.current : isWidget(prim) ? [prim!] : [];
    const next = toggleInSelection(cur, id);
    setMulti(next.length > 1 ? next : []);
    setSelected(prim && next.includes(prim) ? prim : next[0] ?? null);
  };
  /** A drag box or a group on a canvas: exactly these. */
  const selectMany = (ids: string[]) => { setMulti(ids.length > 1 ? ids : []); setSelected(ids[0] ?? null); };
  const payloadRef = useRef<DragPayload | null>(null);
  const addAtRef = useRef<number | null>(null);
  const pickingRef = useRef<number | null>(null);
  const chromeRef = useRef<{ repaint: () => void } | null>(null);
  // Tabs on the canvas (G10): which tab each Tabs widget shows while you work (editor only, never saved).
  const tabShown = useRef<Record<string, number>>({});
  // Copy keeps the element here (session state): it pastes on any page of this work.
  const clipRef = useRef<Clip | null>(null);
  const [clipKind, setClipKind] = useState<Clip["kind"] | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: boolean } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string | null } | null>(null);
  const [structureOpen, setStructureOpen] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [siteSettingsOpen, setSiteSettingsOpen] = useState(false);
  // Versions (website): the list as the account answered it, null while it is read.
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versionRows, setVersionRows] = useState<{ id: string; label: string; current: boolean }[] | null>(null);
  const [versionsNote, setVersionsNote] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<string | null>(null);
  // A name the builder asks for (a section template, a new page): its own small box, never a browser pop-up (2 Nov 2026).
  const [nameAsk, setNameAsk] = useState<null | { title: string; text?: string; label: string; value: string; ok: string; onOk: (name: string) => void }>(null);
  // Website Studio's New page screen (approved mockup screen 6), in place of the name box.
  const [newPageOpen, setNewPageOpen] = useState(false);
  // Restore asks first, in the row (Yes, restore it / Cancel).
  const [confirmVersion, setConfirmVersion] = useState<string | null>(null);
  // Section templates (Website and Documents; item 26) are kept on the
  // ACCOUNT, shared by everyone in the business (2 Nov 2026). This browser
  // keeps one only when the account does not answer, and the gallery says so;
  // any kept here before stay listed as "saved in this browser only".
  const localTplKey = !props.onSaveTemplate && !isCanvas ? `ia.design.sections.v1:${props.storageKey}` : null;
  const [savedSections, setSavedSections] = useState<SavedSections[]>(() => (localTplKey ? readSavedSections(localTplKey) : []));
  const [accountSections, setAccountSections] = useState<AccountTemplate[]>([]);
  /** The latest edit actions, for listeners installed once (the keyboard, the canvas layer). */
  const actionsRef = useRef<{ key: (e: KeyboardEvent) => void; del: (id: string) => void; undo: () => void } | null>(null);
  useEffect(() => {
    const on = (e: KeyboardEvent) => actionsRef.current?.key(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const commit = useCallback((next: DesignSite) => {
    setSiteRaw((cur) => {
      if (cur) setPast((p) => [...p.slice(-49), cur]);
      setFuture([]);
      return next;
    });
    setEdits((e) => e + 1);
  }, []);
  // The host's changes (Document Studio's pickers, the business's tax rate): one undoable change each.
  const hostDone = useRef<number | null>(null);
  useEffect(() => {
    const he = props.hostEdit;
    if (!he || he.nonce === hostDone.current || !siteRef.current) return;
    hostDone.current = he.nonce;
    const r = he.apply(siteRef.current, pageRef.current, selectedRef.current);
    if (r.site !== siteRef.current) commit(r.site);
    if (r.select) { setSelected(r.select); setTab("content"); }
  }, [props.hostEdit, commit, site]);
  const hearChange = useRef(props.onSiteChange);
  hearChange.current = props.onSiteChange;
  useEffect(() => { if (site) hearChange.current?.(site); }, [site]);
  const pickRef = useRef(props.onPickWidget);
  pickRef.current = props.onPickWidget;
  const undo = () => { if (!past.length || !site) return; setToast((t) => (t?.undo ? null : t)); setEdits((e) => e + 1); setFuture((f) => [site, ...f]); setSiteRaw(past[past.length - 1]); setPast((p) => p.slice(0, -1)); };
  const redo = () => { if (!future.length || !site) return; setEdits((e) => e + 1); setPast((p) => [...p, site]); setSiteRaw(future[0]); setFuture((f) => f.slice(1)); };

  // Library pictures: their signed addresses expire, so refresh them by asset id when the work opens.
  const lumen = useLumenApi();
  // Section templates on the account (Website, Documents): read once the client is ready.
  const sectionsRead = useRef(false);
  useEffect(() => {
    if (!localTplKey || !TEMPLATE_KIND[mode] || sectionsRead.current || !lumen.ready) return;
    sectionsRead.current = true;
    listAccountTemplates(lumen, mode).then(setAccountSections, () => { /* the account did not answer: this browser's are still listed */ });
  }, [localTplKey, mode, lumen]);
  // Canvas Studio and Media Studio: Save as template keeps it on the account, for everyone in the business.
  const saveTemplateFn = props.onSaveTemplate ?? (props.account && isCanvas && TEMPLATE_KIND[mode]
    ? async (s: DesignSite, name: string) => { await saveAccountTemplate(lumen, mode, name, s); return `Saved "${name}" as a template on your account. Everyone in your business finds it under Your templates in Canvas Studio.`; }
    : undefined);

  /*
   * The design on the ACCOUNT (props.account): Save, and an autosave 1.5
   * seconds after the last change, write it to the same row. One save at a
   * time; a change made while one is on its way is saved right after it.
   */
  const browserStore = (): BrowserStore | null => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; } };
  const accountId = useRef<string | null>(props.account?.id ?? (fromBrowser ? browserCopyId(browserStore(), props.storageKey) : null));
  const [accountWhere, setAccountWhere] = useState<"account" | "browser" | "saving" | "new">(() => (fromBrowser ? "browser" : props.account?.id ? "account" : "new"));
  const [accountReason, setAccountReason] = useState<string | null>(null);
  const accountReasonRef = useRef<string | null>(null);
  const editsRef = useRef(edits);
  editsRef.current = edits;
  const accountRef = useRef(props.account);
  accountRef.current = props.account;
  const inFlight = useRef<Promise<boolean> | null>(null);
  const saveAgain = useRef(false);
  // The next save is the Save button's (a version of its own on a website), not an autosave.
  const explicitSave = useRef(false);
  const saveToAccount = useCallback((): Promise<boolean> => {
    const acct = accountRef.current;
    if (!acct || !siteRef.current) return Promise.resolve(false);
    if (inFlight.current) { saveAgain.current = true; return inFlight.current; }
    const run = (async () => {
      const at = editsRef.current;
      setAccountWhere("saving");
      const kind = explicitSave.current ? "save" : "autosave";
      explicitSave.current = false;
      const saver = acct.save
        ? (id: string | null, s: DesignSite) => acct.save!(s, id, kind)
        : (id: string | null, s: DesignSite) => saveDesign(lumen, id, s, { templateId: acct.templateId ?? null });
      // Website Studio keeps its own browser copy (the whole website) when a save fails: the builder's would be only what is on screen.
      const r = await saveWithFallbackUsing(saver, ownCopy ? browserStore() : KEPT_BY_CALLER, props.storageKey, accountId.current, siteRef.current!);
      if (r.id && r.id !== accountId.current) { accountId.current = r.id; acct.onSaved?.(r.id); }
      setSavedEdits(at);
      setAccountWhere(r.where);
      setAccountReason(r.reason ?? null);
      accountReasonRef.current = r.reason ?? null;
      return r.where === "account";
    })();
    inFlight.current = run;
    return run.finally(() => {
      inFlight.current = null;
      if (saveAgain.current) { saveAgain.current = false; void saveToAccount(); }
    });
  }, [lumen, props.storageKey]);
  const onAccount = !!props.account;
  useEffect(() => {
    if (!onAccount || !dirty || !site) return;
    const t = setTimeout(() => { void saveToAccount(); }, 1500);
    return () => clearTimeout(t);
  }, [site, dirty, onAccount, saveToAccount]);
  useEffect(() => {
    if (!versionsOpen || !props.versions) return;
    let live = true;
    setVersionRows(null);
    setVersionsNote(null);
    setConfirmVersion(null);
    props.versions.list().then((rows) => { if (live) setVersionRows(rows); }, (e) => { if (live) { setVersionRows([]); setVersionsNote(`Your versions could not be read: ${(e as Error).message || "try again"}.`); } });
    return () => { live = false; };
  }, [versionsOpen, props.versions]);
  /**
   * Restore a version: what is on screen is saved first (so it is a version
   * too and the restore can be undone), then the account's design goes back
   * to that version and the builder shows it, already saved.
   */
  const restoreVersion = async (id: string, label: string) => {
    if (!props.versions || restoring) return;
    setRestoring(id);
    setVersionsNote(null);
    try {
      if (props.account && (dirty || accountWhere === "browser")) {
        const ok = await saveToAccount();
        if (!ok) { setVersionsNote(`Nothing was restored: your account did not answer (${accountReasonRef.current ?? "no reply"}). Try again in a moment.`); return; }
      }
      const next = await props.versions.restore(id);
      commit(next);
      // Already on the account: the builder shows it as saved.
      setSavedEdits(editsRef.current + 1);
      setAccountWhere("account");
      setPage(0);
      setSelected(null);
      setVersionsOpen(false);
      setConfirmVersion(null);
      setMessage(`Restored the version from ${label}. It is your website on the account now; the one you had is in Versions.`);
    } catch (e) {
      setVersionsNote(`That version was not restored: ${(e as Error).message || "try again"}.`);
    } finally {
      setRestoring(null);
    }
  };
  useEffect(() => { if (fromBrowser) setMessage("This design has changes kept in this browser only (your account did not answer last time). They are going to your account now."); }, [fromBrowser]);
  // The server's answer for this builder's higher-plan widgets (panel.ts BUILDER_FEATURE). No entry = offered.
  const gate = useFeatureGate();
  const planEntry = gate.entry(BUILDER_FEATURE[mode].key);
  const planAnswer = planEntry ? { allowed: planEntry.allowed, needs: planEntry.needs ?? null } : null;
  // Ask ARGUS: the calls (LUMEN's, or the screen's own) and each action's plan answer, asked as a spend.
  const askSource = useMemo(() => props.askSource ?? lumenAskSource(lumen.post), [props.askSource, lumen.post]);
  const askFeatures = props.askFeatures !== undefined ? props.askFeatures : gate.features;
  const askGates = { write: askGate(askFeatures, askSource.keys.write), picture: askGate(askFeatures, askSource.keys.picture) };
  const refreshed = useRef(false);
  useEffect(() => {
    if (!site || refreshed.current || !lumen.ready) return;
    const ids = assetIdsOf(site);
    refreshed.current = true;
    if (!ids.length) return;
    void (async () => {
      try {
        const r = await lumen.get<{ rows?: Array<{ asset_id: string; url: string }>; data?: { rows?: Array<{ asset_id: string; url: string }> } }>("/api/v1/my-brand/assets?limit=200&offset=0");
        const rows = r?.rows ?? r?.data?.rows ?? [];
        const map: Record<string, string> = {};
        for (const a of rows) if (a.url) map[String(a.asset_id).toLowerCase()] = a.url;
        setSiteRaw((cur) => (cur ? refreshAssetUrls(cur, map) : cur));
      } catch { /* the stored addresses stay; a picture may show broken until the next open */ }
    })();
  }, [site, lumen]);

  // Work is kept as it is made: a reload (or a dev server restart) never loses it.
  // With a draft kept on the account (Newsletter Studio), only UNSAVED changes
  // are kept here: an issue opened and left untouched never comes back as
  // "Continue your draft" (D-NEWSLETTER-START-SCREEN).
  // On the account (props.account): this browser keeps a copy only when the account does not answer (saveWithFallback).
  const keepInBrowser = ownCopy && !props.account && (!props.onSaveDraft || dirty);
  useEffect(() => {
    if (!site || !keepInBrowser) return;
    const t = setTimeout(() => {
      try { localStorage.setItem(props.storageKey, JSON.stringify(site)); } catch { /* private window: Save says so */ }
    }, 400);
    return () => clearTimeout(t);
  }, [site, props.storageKey, keepInBrowser]);

  // Site settings > Brand kit for this site (G2): a website with its own brand is drawn, checked and
  // offered (color boxes, fonts, logo) with it; every other website and studio uses the business's.
  const siteBrand = site?.settings?.brand;
  const kit = useMemo(() => (mode === "website" ? siteBrandKit(props.kit, { settings: siteBrand ? { brand: siteBrand } : undefined }) : props.kit), [props.kit, mode, siteBrand]);
  // The Brand kit icon (the logo's icon version): a website with no Site icon of its own carries it.
  const brandIcon = useBrandIcon(mode === "website" ? props.kit : null);
  const doc = site?.pages[page] ?? null;
  const pagePath = doc && site ? pagePathOf(doc, page) : "/";

  // Website Studio: a page's header and footer are shared, drawn greyed (lockRegions); a header or footer is drawn with a page around it.
  const partPreview = props.part ? props.part.previews[Math.min(previewAt, props.part.previews.length - 1)] ?? null : null;
  const studioWeb = mode === "website" && !!(props.onEditPart || props.part);
  // The guide's outline and the sample cards' categories reach the preview only (never a saved or published page).
  const megaOpen = menuRow && menuRow.widgetId === selected ? menuRow : null;
  const draftFn = props.draftPaths;
  const draftKey = site && draftFn ? draftFn(site).join("|") : "";
  const drafts = useMemo(() => (draftKey ? draftKey.split("|") : []), [draftKey]);
  const previewExtras = useMemo(() => {
    const base = guideFor ? { ...(props.extras ?? {}), postsGuide: { widgetId: guideFor, focus: guidePreview.focus, categories: guidePreview.categories } } : props.extras;
    return megaOpen ? { ...(base ?? {}), megaOpen } : base;
  }, [guideFor, guidePreview, props.extras, megaOpen]);
  const compiled = useMemo(() => (doc && site && !isCanvas && !isEmail ? compilePage({ ...doc, theme: site.theme }, {
    site: isPage ? undefined : site, kit: kit, annotate: true, pagePath, data: props.data, extras: previewExtras,
    ...(studioWeb && !props.part ? { lockRegions: true } : {}),
    ...(props.part ? { around: { before: partPreview?.before ?? [], after: partPreview?.after ?? [] } } : {}),
    ...(brandIcon ? { brandIcon } : {}),
  }) : null), [doc, site, kit, pagePath, isPage, isCanvas, isEmail, props.data, previewExtras, studioWeb, props.part, partPreview, brandIcon]);
  // The header and footer this page gets, named on the canvas with Edit header / Edit footer.
  const regions = useMemo(() => (doc && site && studioWeb && !props.part ? regionsFor(site, doc) : null), [doc, site, studioWeb, props.part]);
  const partDoc = props.part && doc ? ((doc.ext as { part?: { id?: string; settings?: PartSettings } } | undefined)?.part ?? null) : null;
  const email = useMemo(() => (doc && site && isEmail ? compileEmail({ ...doc, theme: site.theme }, { kit: kit, annotate: true, businessName: site.name }) : null), [doc, site, isEmail, kit]);
  const guards = useMemo<Guard[]>(() => (email ? emailGuards(email, { marketing: props.emailMarketing !== false }) : []), [email, props.emailMarketing]);
  const meter = email ? sizeMeter(email) : null;
  // The PDF prints every page of a canvas design (pages, 11 Nov 2026 port).
  const allCanvasPages = useMemo(() => (isCanvas && site ? site.pages.map((p) => ({ ...p, theme: site.theme })) : undefined), [isCanvas, site]);
  // Media Studio's Download settings (see-through PNG, its size, words as shapes in the SVG and PDF); the other canvases download as before.
  const logoDl = mode === "logo" && doc ? downloadSettings(doc) : null;
  const dlKey = logoDl ? JSON.stringify(logoDl) : "";
  const dlSettings = useMemo(() => (logoDl ? { clear: logoDl.clear, scale: logoDl.scale, width: logoDl.width, outline: logoDl.signPdf } : null), [dlKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const exportsFor = useCanvasExports(isCanvas && doc && site ? { ...doc, theme: site.theme } : null, kit, setMessage, allCanvasPages, dlSettings, page);
  // The logo fonts: read once in Media Studio, so the canvas draws them, every SVG carries them and words turn into shapes.
  useEffect(() => { if (mode === "logo") void loadLogoFonts(); }, [mode]);
  // The business's own logo templates, for the Logo template widget's Yours (read when the widget is first selected).
  const [logoYours, setLogoYours] = useState<{ id: string; name: string; site: DesignSite }[] | null>(null);
  const selectedType = selected && site ? findInSite(site, page, selected)?.widget?.type ?? null : null;
  useEffect(() => {
    if (mode !== "logo" || selectedType !== "logo-template" || logoYours !== null || !lumen.ready) return;
    listAccountTemplates(lumen, "logo").then((l) => setLogoYours(l.map((t) => ({ id: t.id, name: t.name, site: t.site }))), () => setLogoYours([]));
  }, [mode, selectedType, logoYours, lumen]);
  const [saveAll, setSaveAll] = useState<LogoSet[] | null>(null);
  // The colors this design already uses (every color control's "This design's colors"; Canvas parity 16 Nov 2026).
  const docColors = useMemo(() => (isCanvas && site ? documentColors(site) : []), [isCanvas, site]);
  const costs = useMemo(() => (compiled && doc ? effectCosts(doc, compiled, site ?? undefined) : []), [compiled, doc, site]);
  const weight = useMemo(() => (compiled ? weightReadout(compiled, costs) : null), [compiled, costs]);
  const findings = useMemo(() => {
    if (!doc || !site) return [];
    const brand = brandChecks(doc, kit, site);
    if (mode !== "social") return brand;
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return [...brand, ...socialChecks(doc, { plan: props.plan, today })];
  }, [doc, site, kit, mode, props.plan]);
  useEffect(() => { if (props.notice) setMessage(props.notice); }, [props.notice]);
  useEffect(() => { if (props.say?.text) setMessage(props.say.text); }, [props.say?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const srcDoc = useMemo(() => {
    if (email) {
      if (plainView) return `<!doctype html><meta charset="utf-8"><pre style="margin:0;padding:24px;font:14px/1.6 ui-monospace,Consolas,monospace;white-space:pre-wrap">${(sampleNames ? fillPreview(email.text, props.previewSample) : email.text).split(UNSUBSCRIBE_TOKEN).join("(your unsubscribe link)").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`;
      return inboxPreview(email.html, inbox, { dark: darkPreview, sample: props.previewSample, fill: sampleNames }).html;
    }
    return compiled ? markDraftLinks(previewHtml(compiled), drafts) : "";
  }, [compiled, email, inbox, darkPreview, plainView, props.previewSample, sampleNames, drafts]);
  /* The canvas frame's own page (D-DOC-STUDIO-SCROLL-JUMPS): `frameSrc` is what
     the iframe was LOADED with and changes only when there is no page to write
     into; `shownRef` is what is on it now; `liveSrc` is the latest work. */
  const [frameSrc, setFrameSrc] = useState(srcDoc);
  const propSrc = useRef(frameSrc);
  const shownRef = useRef<string | null>(null);
  const liveSrc = useRef(srcDoc);
  const writing = useRef(false);
  const onFrameLoadRef = useRef<() => void>(() => {});
  const inboxNotes = email && !plainView ? inboxPreview(email.html, inbox, { dark: darkPreview, sample: props.previewSample }).notes : [];

  /*
   * The canvas layer (CanvasChrome.ts): section handles, one-click widget
   * selection, the selection box, drag and drop, "+ Add section | Add
   * template". None of it is in the published bytes. Its callbacks read the
   * refs, so a layer installed on an earlier load still edits the latest work.
   */
  const chromeApi = useMemo<ChromeApi>(() => {
    const cur = () => siteRef.current!;
    const pg = () => pageRef.current;
    const sections = () => cur().pages[pg()]?.sections ?? [];
    const footerAt = () => sections().findIndex((s) => s.columns.some((c) => c.widgets.some((w) => w.type === "email-footer")));
    const place = (to: DropTarget | { newSectionAt: number }, then: (s: DesignSite, t: DropTarget) => { site: DesignSite; id?: string }) => {
      let s = cur();
      let t: DropTarget;
      if ("newSectionAt" in to) {
        const r = addSectionAt(s, pg(), [1], to.newSectionAt);
        s = r.site;
        t = { ownerId: `${r.id}-c1`, index: 0 };
      } else t = to;
      return then(s, t);
    };
    return {
      kindOf: (id) => {
        const h = findInSite(cur(), pg(), id);
        return !h ? null : h.kind === "widget" ? (h.widget!.type === "group" ? "box" : "widget") : h.kind;
      },
      sectionIds: () => sections().map((s) => s.id),
      addAreaIndex: () => { const f = footerAt(); return MODES[mode].page === "email" && f >= 0 ? f : sections().length; },
      sectionOf: (id) => findInSite(cur(), pg(), id)?.section.id ?? null,
      columnsOf: (sid) => findInSite(cur(), pg(), sid)?.section.columns.map((c) => c.id) ?? [],
      childrenOf: (owner) => {
        const h = findInSite(cur(), pg(), owner);
        if (h?.kind === "column") return h.column!.widgets.map((w) => w.id);
        if (h?.kind === "widget") return (h.widget!.children ?? []).map((w) => w.id);
        return [];
      },
      ownerIsRow: (owner) => {
        const h = findInSite(cur(), pg(), owner);
        if (h?.kind === "column") { const c = h.column!; return (c.flex?.direction ?? (c.layout === "row" ? "row" : "column")) === "row"; }
        if (h?.kind === "widget") { const d = String(h.widget!.options?.direction ?? "column"); return d === "row" || d === "grid"; }
        return false;
      },
      ownerOf: (id) => { const h = findInSite(cur(), pg(), id); return h?.kind === "widget" ? { ownerId: h.ownerId!, index: h.widgetIndex! } : null; },
      canDrop: (id, owner) => canDrop(cur(), pg(), id, owner),
      label: (id) => { const h = findInSite(cur(), pg(), id); return h?.widget ? WIDGETS[h.widget.type]?.label ?? h.widget.type : ""; },
      structures: MODES[mode].page === "email" ? EMAIL_STRUCTURES : STRUCTURES,
      selected: () => selectedRef.current,
      openAddAt: () => addAtRef.current,
      setOpenAddAt: (i) => { addAtRef.current = i; },
      picking: () => pickingRef.current,
      setPicking: (i) => { pickingRef.current = i; },
      payload: () => payloadRef.current,
      setPayload: (p) => { payloadRef.current = p; },
      onSelect: (id) => { setSelected(id); setMulti([]); setTab("content"); },
      // Shift-click a widget on the page: add it to the selection or take it away (multi-select).
      onSelectMore: (id) => toggleMore(id),
      others: () => multiRef.current.filter((x) => x !== selectedRef.current),
      onAddSection: (index, spans) => {
        const r = addSectionAt(cur(), pg(), spans, index);
        addAtRef.current = null; pickingRef.current = null;
        commit(r.site); setSelected(r.id); setTab("content");
      },
      onOpenTemplates: (index) => setTemplatesAt(index),
      onDuplicate: (id) => { const r = duplicateNode(cur(), pg(), id); commit(r.site); setSelected(r.id); },
      onDelete: (id) => actionsRef.current?.del(id),
      onKey: (e) => actionsRef.current?.key(e),
      // Double-click words on the page to type them in place (parity spec item 14).
      onEditText: (id, target) => {
        const w = findInSite(cur(), pg(), id)?.widget;
        const d = frame.current?.contentDocument;
        if (!w || !d) return false;
        const root = d.querySelector(`[data-ds-id="${id.replace(/["\\]/g, "\\$&")}"]`) as HTMLElement | null;
        if (!root) return false;
        // A Menu's mega menu: the words carry the path they are kept at (preview only).
        const pathEl = target.closest("[data-ds-edit]") as HTMLElement | null;
        if (pathEl && root.contains(pathEl)) {
          const at = pathEl.getAttribute("data-ds-edit") ?? "";
          startEditing(d, pathEl, false, (keep) => {
            if (!keep) return;
            const latest = findInSite(cur(), pg(), id)?.widget;
            const r = latest ? editedPathValue(latest, at, pathEl.textContent ?? "") : null;
            if (latest && r && JSON.stringify(r.value) !== JSON.stringify(latest.content[r.slot])) commit(setSlot(cur(), pg(), id, r.slot, r.value));
          });
          return true;
        }
        const chain: { tag: string }[] = [];
        for (let el: Element | null = target; el && el !== root.parentElement; el = el.parentElement) chain.push({ tag: el.tagName.toLowerCase() });
        const t = editTargetFor(w.type, chain);
        if (!t) return false;
        let el: HTMLElement | null = null;
        let index = 0;
        if (t.listItem) {
          const li = target.closest("li");
          if (!li || !root.contains(li)) return false;
          index = [...root.querySelectorAll("li")].indexOf(li);
          el = li.querySelector("span");
        } else el = t.selector ? root.querySelector(t.selector) : (w.type === "heading" ? root.querySelector("a") : null) ?? root;
        if (!el) return false;
        const target2 = el;
        startEditing(d, target2, t.rich, (keep) => {
          if (!keep) return;
          const latest = findInSite(cur(), pg(), id)?.widget;
          if (!latest) return;
          const v = editedValue(latest, t, target2, index);
          if (JSON.stringify(v) !== JSON.stringify(latest.content[t.slot])) commit(setSlot(cur(), pg(), id, t.slot, v));
        });
        return true;
      },
      onContext: (id, x, y) => {
        // The canvas is scaled: its coordinates become the screen's.
        const f = frame.current;
        const r = f?.getBoundingClientRect();
        const sc = Number(f?.getAttribute("data-scale") ?? 1) || 1;
        setMenu({ id, x: (r?.left ?? 0) + x * sc, y: (r?.top ?? 0) + y * sc });
      },
      onDropNew: (type, to) => {
        if (pickRef.current?.(type)) return;
        const r = place(to, (s, t) => insertWidgetAt(s, pg(), type, t));
        if (r.id) { commit(r.site); setSelected(r.id); setTab("content"); }
      },
      onDropMove: (id, to) => {
        const r = place(to, (s, t) => ({ site: moveWidgetTo(s, pg(), id, t) }));
        if (r.site !== cur() && findInSite(r.site, pg(), id)) { commit(r.site); setSelected(id); }
      },
      onDropSection: (id, index) => { const next = moveSectionTo(cur(), pg(), id, index); if (next !== cur()) { commit(next); setSelected(id); } },
    };
  }, [commit, mode]);

  const onFrameLoad = useCallback(() => {
    const win = frame.current?.contentWindow;
    const d = frame.current?.contentDocument;
    if (!d || !win) return;
    /* ONCE PER PAGE (D-DOC-STUDIO-SCROLL-JUMPS): a page written in place is
       wired by the writer's own call; the frame's `load` after it is not a
       second wiring. The marker lives on the page, so the next write clears it. */
    if (d.documentElement?.hasAttribute(CANVAS_READY_ATTR)) return;
    d.documentElement?.setAttribute(CANVAS_READY_ATTR, "");
    // Loaded by `srcdoc` (not written): the frame shows what its prop said, and
    // the work may have moved on while it loaded (or it was put back on screen).
    if (!writing.current) {
      shownRef.current = propSrc.current;
      if (liveSrc.current !== shownRef.current && rewriteCanvas(frame.current, liveSrc.current, scrollY.current)) {
        shownRef.current = liveSrc.current;
        writing.current = true;
        try { onFrameLoadRef.current(); } finally { writing.current = false; }
        return;
      }
    }
    win.scrollTo(0, scrollY.current);
    holdScroll(d, win, scrollY.current);
    win.addEventListener("scroll", () => { scrollY.current = win.scrollY; });
    d.addEventListener("submit", (e) => e.preventDefault(), true);
    // The canvas runs no scripts (sandbox); show the menu and tabs the way
    // their script leaves them on the published page.
    d.querySelectorAll(".ds-nav,.ds-tabs,.ds-carw").forEach((el) => el.classList.add("ds-js"));
    // Tabs (G10): a click on a tab's title shows that tab, as on the published page, so its widgets
    // can be changed and widgets dropped into it; the shown tab is kept while the page redraws.
    d.querySelectorAll(".ds-tabs[data-ds-id]").forEach((t) => {
      const id = t.getAttribute("data-ds-id") ?? "";
      const at = tabShown.current[id];
      if (typeof at === "number") showCanvasTab(t, at);
      t.querySelectorAll(":scope>[role=tablist]>[role=tab]").forEach((b, i) => b.addEventListener("click", () => { tabShown.current[id] = i; showCanvasTab(t, i); chromeRef.current?.repaint(); }));
    });
    // The guide's piece: scrolled into view once each time IDA moves to another one.
    const focusEl = d.querySelector("[data-ida-focus]") as HTMLElement | null;
    const focusKey = focusEl?.getAttribute("data-ida-focus") ?? null;
    if (focusEl && focusKey !== guideScrolled.current) { focusEl.scrollIntoView({ block: "center" }); scrollY.current = win.scrollY; }
    guideScrolled.current = focusKey;
    // A held email: the words the hold names are marked, and the first one is brought into view (once).
    const held = props.heldWords;
    if (held?.length) {
      const mark = markWordsIn(d, held);
      if (mark && !heldScrolled.current) { mark.scrollIntoView({ block: "center" }); scrollY.current = win.scrollY; heldScrolled.current = true; }
    }
    // The plain-text view has nothing to select.
    chromeRef.current = d.querySelector("[data-ds-id]") || d.querySelector("main") || d.querySelector("table.ec") ? installChrome(win, d, chromeApi) : null;
  }, [chromeApi, props.heldWords]);
  onFrameLoadRef.current = onFrameLoad;
  /* EVERY EDIT AFTER THE FIRST PAGE IS WRITTEN IN PLACE (D-DOC-STUDIO-SCROLL-JUMPS).
     A new `srcdoc` is a navigation: the page painted at the top and was scrolled
     back only once it had loaded. Now the canvas keeps its page and its place;
     `srcdoc` is used only when there is no finished page to write into. */
  liveSrc.current = srcDoc;
  useEffect(() => {
    if (srcDoc === shownRef.current) return;
    const wired = !!frame.current?.contentDocument?.documentElement?.hasAttribute(CANVAS_READY_ATTR);
    if (wired && rewriteCanvas(frame.current, srcDoc, scrollY.current)) {
      shownRef.current = srcDoc;
      writing.current = true;
      try { onFrameLoad(); } finally { writing.current = false; }
      return;
    }
    propSrc.current = srcDoc;
    setFrameSrc(srcDoc);
  }, [srcDoc, onFrameLoad]);
  useEffect(() => {
    // Something picked inside a tab that is not shown (from Structure, say): show that tab (G10).
    const d = frame.current?.contentDocument;
    // Ids are class-safe (schema cleanId), so they sit in the selector as they are.
    const el = selected && d ? d.querySelector(`[data-ds-id="${selected}"]`) : null;
    for (let p = el?.closest("[role=tabpanel][hidden]"); p; p = p.parentElement?.closest("[role=tabpanel][hidden]") ?? null) {
      const t = p.parentElement;
      const i = t ? [...t.querySelectorAll(":scope>[role=tabpanel]")].indexOf(p) : -1;
      if (t && i >= 0) { tabShown.current[t.getAttribute("data-ds-id") ?? ""] = i; showCanvasTab(t, i); }
    }
    chromeRef.current?.repaint();
  }, [selected, multi]);

  // THE one media picker, in every mode: choose existing (from anywhere the
  // business has pictures), upload, or generate with AI.
  const pickImage: PickImage = (current) => new Promise((resolve) => setPicking({ current, resolve }));

  // D-STUDIO-TEMPLATE-PICK-CRASH (readiness audit, 22 Nov 2026): this hook sat below the
  // start-screen return, so picking any template (site null -> a design) rendered one more
  // hook and the studio crashed ("Rendered more hooks than during the previous render").
  // Every hook of this editor stays ABOVE the return (test/design-builder-hooks-order).
  const [videoBusy, setVideoBusy] = useState(false);

  if (!site) {
    /* THE SHARED START SCREEN (one Creative Studio, Brandon 11 Nov 2026: "Click
       a studio it opens to those templates or a start blank, then it loads the
       Design Studio"). The same picker every studio opens on
       (StudioTemplatePicker); the studio's own sample is a template like any
       other; the blank card is first. Nothing reopens from this browser. */
    const kind: StudioKind = studioId === "website" || studioId === "wordpress" ? "page" : studioId;
    const sample: StudioTemplate = {
      id: "studio-sample", name: studioId === "newsletter" ? "Monthly newsletter" : studioId === "email" ? "Announcement" : studioId === "document" ? "Sample quote" : "Sample",
      source: "ia", categories: [], useCase: "Our sample, already in your colors, fonts and logo.", bestFor: "Anyone who wants a head start.", site: props.starter,
    };
    const list = props.startTemplates ?? [sample];
    return (
      <Shell onClose={props.onClose} backLabel={props.backLabel} product={product} title={props.studioName ?? studio.name}>
        <div data-testid="studio-start-panel" style={{ padding: "28px 24px", color: "#E2E8F0", display: "grid", gap: 6, fontSize: 14 }}>
          <strong style={{ fontSize: 16 }}>{startPanelWords(list).heading}</strong>
          {startPanelWords(list).lines.map((l) => <span key={l}>{l}</span>)}
        </div>
        <StudioTemplatePicker kind={kind} templates={list} kit={props.kit} product={product} z={1300} notice={props.startNotice ?? null} versions={props.startVersions}
          onClose={props.onClose}
          onBlank={() => setSiteRaw(props.blank())}
          onUse={(t) => setSiteRaw(t.id === "studio-sample" ? props.starter() : isEmail || isPage || studio.onePage ? (JSON.parse(JSON.stringify(t.site())) as DesignSite) : newFromTemplate(t))} />
      </Shell>
    );
  }

  const hit = selected ? findInSite(site, page, selected) : null;
  // Swatches show each token as it looks on THIS design (the brand kit and the theme).
  const resolveColor = colorResolver(site.theme, kit);
  // Site settings > Colors (item 24): the website's own named colors, in every color box (website only).
  const globalColors = mode === "website" ? site.settings?.colors ?? [] : [];
  const globalSwatches = globalColors.map((c) => ({ value: c.token, label: c.name }));
  const swatchColor = (t: string) => globalColors.find((c) => c.token === t)?.value ?? resolveColor(t, "#CBD5E1");
  // Every link offers "Pick one of my pages" (website); Documents offer "Insert field" (item 18, D1).
  const linkPages = !isCanvas && !isPage && !isEmail ? site.pages.map((p, i) => ({ title: p.title, path: pagePathOf(p, i) })) : [];
  const docFields = isPage ? [
    ...BUILTIN_TAGS.map((t) => ({ key: t.token, label: `${t.group}: ${t.label}` })),
    ...Object.keys(props.data ?? {}).filter((k) => !BUILTIN_TAGS.some((t) => t.token === k)).sort().map((k) => ({ key: k, label: k.replace(/[._]/g, " ") })),
  ] : null;
  // The studio's subset of the ONE widget registry (design/studios.ts).
  const panel = (props.studio ? widgetsForStudio(props.studio) : widgetsForMode(mode)).filter((d) => !isCanvas || CANVAS_TYPES.has(d.type));
  const pageWidthPx = doc?.size ? Math.round(doc.size.unit === "in" ? doc.size.width * 96 : doc.size.unit === "mm" ? (doc.size.width * 96) / 25.4 : doc.size.width) : 816;
  const deviceWidth = isEmail ? (INBOX_VIEWS.find((v) => v.key === inbox)?.width ?? 760) : isPage ? pageWidthPx + 120 : DEVICES.find((d) => d.key === device)?.width ?? null;
  const stops = blockingGuards(guards);
  /** Add a widget where the author is: after the selection; on a canvas, centered; in an email, above the footer. */
  const addHere = (s: DesignSite, type: string) => {
    const d = s.pages[page] ?? null;
    const f = isCanvas ? newFrame(d, type) : undefined;
    // A Tabs that holds widgets selected (G10): the new widget goes into the tab shown on the page.
    const sel = selected ? findInSite(s, page, selected)?.widget : null;
    const into = sel && holdsWidgets(sel) ? panelFor(sel, tabShown.current[sel.id] ?? 0)?.id ?? selected : selected;
    const r = addWidget(s, page, type, isCanvas ? null : into ?? (isEmail ? aboveFooter(d) : null), f);
    const placed = isCanvas && r.id ? moveIntoCanvas(r.site, page, r.id) : r.site;
    // Media Studio's Logo template: a dashed frame around the whole logo, behind every part (approved mockup, 16 Nov 2026).
    return { site: type === "logo-template" && r.id ? placeLogoTemplate(placed, page, r.id) : placed, id: r.id };
  };

  /* ── Ask ARGUS: the old My Brand editor's two actions, in the bar (D-DESIGN-STUDIO-NO-ARGUS-CREATE) ── */
  const askWidget = hit?.kind === "widget" ? hit.widget! : null;
  const askWords = askWidget && textSlotOf(askWidget.type) ? askWidget : null;
  const askImage = askWidget?.type === "image" ? askWidget : null;
  const askLabel = (w: WidgetNode) => WIDGETS[w.type]?.label ?? w.type;
  const closeAsk = () => { setAskOpen(false); setAskError(null); setAskOptions([]); };
  const askWrite = async () => {
    if (!askPrompt.trim() || askBusy) return;
    setAskBusy("write"); setAskError(null); setAskOptions([]);
    try {
      const r = await runAsk(askGates.write, () => askSource.write(askPrompt, currentWords(askWords)));
      if (!r.ok) { setAskError(r.why); return; }
      if (!r.value.length) { setAskError("Nothing came back. Try saying it another way."); return; }
      setAskOptions(r.value);
    } catch (e) {
      setAskError(aiWriterMessage(e));
    } finally { setAskBusy(null); }
  };
  const askUse = (words: string) => {
    const r = applyWords(site, page, askWords?.id ?? null, words, mode, addHere);
    if (!r.id) return;
    commit(r.site); setSelected(r.id); setTab("content");
    setToast({ text: askWords ? `IDA's words are in the ${askLabel(askWords)}.` : "IDA's words are on the page.", undo: true });
    setAskPrompt(""); closeAsk();
  };
  /** Ask IDA to rewrite, Shorter or Friendlier (a canvas text widget's Content): three options from IDA, click one to use it. */
  const rewriteWords = async (w: WidgetNode, prompt: string) => {
    setRewrite({ id: w.id, busy: true, list: [], why: null });
    try {
      const r = await runAsk(askGates.write, () => askSource.write(prompt, currentWords(w)));
      if (!r.ok) { setRewrite({ id: w.id, busy: false, list: [], why: r.why }); return; }
      setRewrite({ id: w.id, busy: false, list: r.value, why: r.value.length ? null : "Nothing came back. Try again." });
    } catch (e) {
      setRewrite({ id: w.id, busy: false, list: [], why: aiWriterMessage(e) });
    }
  };
  const askPicture = async () => {
    if (!askPrompt.trim() || askBusy) return;
    setAskBusy("picture"); setAskError(null); setAskOptions([]);
    try {
      const r = await runAsk(askGates.picture, () => askSource.picture(askPrompt));
      if (!r.ok) { setAskError(r.why); return; }
      // The latest work: the picture took a while, and the canvas may have moved on.
      const cur = siteRef.current ?? site;
      const d = cur.pages[page];
      const placed = applyPicture(cur, page, askImage?.id ?? null, r.value, addHere, isCanvas && d ? canvasBoxOf(d) : undefined);
      if (!placed.id) return;
      commit(placed.site); setSelected(placed.id); setTab("content");
      setToast({ text: askImage ? "IDA's picture is in the selected Image. It is kept in your library too." : "IDA's picture is on the page. It is kept in your library too.", undo: true });
      setAskPrompt(""); closeAsk();
      // Media Studio: the picture traced into clean shapes by our code (no more image uses), when the switch is on.
      if (mode === "logo" && askTrace && toolOn(studioId, "trace")) {
        const t = await tracePicture(placed.site, page, placed.id);
        if (t.ok) { commit(t.site); setToast({ text: "IDA's picture is traced into clean shapes: an Icon widget you can recolor. Undo puts the picture back.", undo: true }); }
        else setMessage(t.why);
      }
    } catch (e) {
      setAskError(aiWriterMessage(e));
    } finally { setAskBusy(null); }
  };
  const apply = () => {
    if (!props.onApply) return;
    if (isEmail && stops.length) { setMessage(`Fix this first: ${stops.map((g) => g.title).join("; ")}.`); return; }
    const at = edits;
    if (applying) return;
    const r = props.onApply(site, page);
    if (props.applyBusy && r && typeof (r as Promise<unknown>).then === "function") {
      setApplying(true);
      setMessage(props.applyBusy);
      void (r as Promise<unknown>).then(() => setApplying(false), () => setApplying(false));
    }
    // A final action that answers true has saved the work (a WordPress page published): nothing is left to ask about on Back.
    // Words instead of true: saved, and they are said (a post's Publish with the newsletter, 17 Nov 2026).
    // A page's Publish answers a note with a link and a tone (Pages draft + Publish, 9 Dec 2026).
    if (r && typeof (r as Promise<unknown>).then === "function") void (r as Promise<unknown>).then((ok) => { if (ok === true || typeof ok === "string" || isNote(ok)) setSavedEdits(at); if (typeof ok === "string" || isNote(ok)) setMessage(ok); }, (e) => setMessage({ text: (e as Error)?.message || "That did not work. Your work is still here.", tone: "problem" }));
  };
  const sendTest = async () => {
    if (!props.onSendTest) return;
    if (stops.length) { setMessage(`Fix this first: ${stops.map((g) => g.title).join("; ")}.`); return; }
    setTesting(true);
    setMessage("Sending a test to your inbox…");
    try { setMessage(await props.onSendTest(site)); } catch (e) { setMessage((e as Error).message || "The test did not send."); } finally { setTesting(false); }
  };
  const setEmailMeta = (patch: Partial<NonNullable<DesignDoc["email"]>>) => commit({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, email: { ...p.email, ...patch } } : p)) });

  /* Documents: HTML → PDF through the browser's own print, from the published bytes. */
  const printPdf = () => {
    if (!doc) return;
    const out = compilePage({ ...doc, theme: site.theme }, { kit: kit, data: props.data, extras: props.extras });
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(f);
    const d = f.contentDocument!;
    d.open(); d.write(previewHtml(out)); d.close();
    setTimeout(() => { f.contentWindow?.focus(); f.contentWindow?.print(); setTimeout(() => f.remove(), 1000); }, 300);
  };

  /** Keep a draft on the account. Leaving: close once it is kept; a refusal keeps the builder open and says why. */
  const saveDraft = async (thenClose: boolean) => {
    if (!props.onSaveDraft || savingDraft) return;
    setSavingDraft(true);
    setMessage("Saving your draft…");
    const at = edits;
    try {
      const said = await props.onSaveDraft(site);
      setSavedEdits(at);
      if (thenClose) { setLeaving(false); props.onClose(); return; }
      setMessage(said);
    } catch (e) {
      setLeaving(false);
      setMessage(`The draft did not save: ${(e as Error).message || "try again"}. Your work is still here.`);
    } finally {
      setSavingDraft(false);
    }
  };
  /** Back: with unsaved changes (and a place to keep a draft), ask first. */
  /** Leave for `then` (Back: the list it came from; Edit header: that header's Studio), the work saved first. */
  const leaveTo = async (then: () => void) => {
    if (props.account && (dirty || accountWhere === "browser" || accountWhere === "saving") && !leaveAnyway) {
      const ok = await saveToAccount();
      if (!ok) {
        setLeaveAnyway(true);
        setMessage(`Your account did not answer (${accountReasonRef.current ?? "no reply"}), so this design is kept in this browser only. Press Back again to leave; it goes to your account the next time you open it here and the account answers.`);
        return;
      }
    }
    if (props.onSaveDraft && dirty) { setLeaving(true); return; }
    then();
  };
  const back = () => leaveTo(props.onClose);
  /** Exit without saving: the copy kept in this browser goes too, so it is not offered again. */
  const discard = () => {
    try { localStorage.removeItem(props.storageKey); localStorage.removeItem(`${props.storageKey}:id`); } catch { /* private window */ }
    setLeaving(false);
    props.onClose();
  };
  const saveTemplate = async (name: string) => {
    if (!saveTemplateFn) return;
    setNaming(null);
    setMessage("Keeping it as a template…");
    try { setMessage(await saveTemplateFn(site, name)); } catch (e) { setMessage(`The template did not save: ${(e as Error).message || "try again"}.`); }
  };

  /**
   * MP4 and GIF (Animate, approved Canvas mockup piece 14, 16 Nov 2026): every page with its moves, at
   * This design > Download settings > MP4 and GIF size, made in this browser (our code), silent.
   */
  const makeVideoFile = async (kind: "mp4" | "gif") => {
    if (!site || !doc || videoBusy) return;
    const pages = site.pages.map((p) => ({ ...p, theme: site.theme }));
    const size = downloadSettingsOf(pages[0]).videoSize ?? defaultVideoSize(pages[0]);
    const label = kind.toUpperCase();
    setVideoBusy(true);
    setMessage(`Making the ${label} (${Math.round(motionTimeline(pages).total * 10) / 10} seconds)…`);
    try {
      let last = -1;
      const v = await makeVideo({ kind, pages, kit, size, measure: videoMeasure(), onProgress: (x) => { const pct = Math.floor(x * 10) * 10; if (pct !== last) { last = pct; setMessage(`Making the ${label}: ${pct}%`); } } });
      const name = (site.pages[0]?.title || "design").replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "design";
      saveBlob(`${name}.${kind}`, v.blob);
      setMessage(`${label} made: ${v.width} x ${v.height}, ${Math.round(v.seconds * 10) / 10} seconds, silent${v.missing ? `; ${v.missing} picture(s) could not be read and are left out` : ""}.`);
    } catch (e) {
      setMessage(`The ${label} was not made: ${(e as Error).message || "try again"}.`);
    } finally { setVideoBusy(false); }
  };

  /** Save to Media Library (canvas): the file the canvas draws (our code), kept on the account beside the design. */
  const toLibrary = async (format: LibraryFormat) => {
    if (!exportsFor || !props.account) return;
    setMessage(`Making the ${format.toUpperCase()} for your Media Library…`);
    const ok = await saveToAccount();
    if (!ok || !accountId.current) { setMessage("The design has to be saved to your account before it can go in the Media Library, and the account did not answer. Try again in a moment."); return; }
    try {
      const f = await exportsFor.file(format);
      await keepInLibrary(lumen, accountId.current, { format, ...f });
      setMessage(`The ${format.toUpperCase()} is in your Media Library${f.missing ? `; ${f.missing} picture(s) could not be read and are left out` : ""}.`);
    } catch (e) {
      setMessage(`The ${format.toUpperCase()} did not go in the Media Library: ${(e as Error).message || "try again"}.`);
    }
  };

  const save = () => {
    if (props.account) {
      explicitSave.current = true;
      void saveToAccount().then(async (ok) => {
        if (ok && props.afterSave) {
          try { setMessage((await props.afterSave(site, page)) || "Saved to your account."); } catch (e) { setMessage(`Saved to your account. ${(e as Error).message || ""}`.trim()); }
          return;
        }
        setMessage(ok ? "Saved to your account." : `Saved in this browser only: your account did not answer (${accountReasonRef.current ?? "no reply"}). It goes to your account on the next save that works.`);
      });
      return;
    }
    if (props.onSaveDraft) { void saveDraft(false); return; }
    try {
      localStorage.setItem(props.storageKey, JSON.stringify(site));
      setMessage("Saved in this browser.");
    } catch {
      setMessage("This browser would not keep it (private window?).");
    }
  };

  const publish = async () => {
    if (!props.publishUrl) return;
    setMessage("Publishing to the dev folder…");
    try {
      const r = await fetch(`${props.publishUrl}/__publish`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site, kit: kit, shop: getShopContext(), ...(brandIcon ? { brandIcon } : {}) }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || r.statusText);
      setMessage(`Published ${j.files.length} files to ${j.dir}.|${j.url}`);
    } catch (e) {
      setMessage(`The dev publish target did not answer (${(e as Error).message}). Start it with: npm run design:publish`);
    }
  };

  const anim = hit ? (hit.kind === "widget" ? hit.widget!.style?.animation : hit.kind === "column" ? hit.column!.style?.animation : hit.section.style?.animation) : undefined;
  const ambient = hit ? (hit.kind === "widget" ? hit.widget!.style?.ambient : hit.kind === "column" ? hit.column!.style?.ambient : hit.section.style?.ambient) : undefined;

  /* ── Edit actions: one set, reached from the handle, the right-click menu, the keys and the panel header (parity spec item 1). ── */
  const doDelete = (id: string) => {
    const was = findInSite(site, page, id);
    const r = deleteNode(site, page, id);
    if (!r.what) {
      if (was?.kind === "column") setToast({ text: "A section keeps at least one column. Delete the section instead, or change its structure." });
      return;
    }
    commit(r.site);
    setSelected(null);
    setToast({ text: `Deleted ${r.what}.`, undo: true });
  };
  const doDuplicate = (id: string) => {
    const r = duplicateNode(site, page, id);
    if (r.site === site) return;
    commit(isCanvas ? nudgeCopy(r.site, page, r.id) : r.site);
    setSelected(r.id);
  };
  const doCopy = (id: string) => {
    const c = copyNode(site, page, id);
    if (!c) { setToast({ text: "A column is copied with its section: copy the section." }); return; }
    clipRef.current = c;
    setClipKind(c.kind);
    setToast({ text: `Copied. Paste with Ctrl+V, or Paste style with Ctrl+Shift+V.` });
  };
  const doPaste = () => {
    const c = clipRef.current;
    if (!c) return;
    const r = pasteNode(site, page, c, selected);
    commit(r.site);
    setSelected(r.id);
  };
  const doPasteStyle = (id: string) => {
    const c = clipRef.current;
    if (!c) return;
    commit(pasteStyle(site, page, c, id));
    setToast({ text: "Style pasted.", undo: true });
  };
  const doResetStyle = (id: string) => { commit(resetStyle(site, page, id)); setToast({ text: "Style reset to the theme.", undo: true }); };
  const nudge = (dx: number, dy: number) => {
    // The arrows move the whole selection; a locked one stays (K5, K11).
    const ids = multi.length > 1 ? multi : selected ? [selected] : [];
    const items = doc ? framesOf(doc).filter((i) => ids.includes(i.id)) : [];
    const patches = moveFrames(items, dx, dy);
    if (Object.keys(patches).length) commit(setFrames(site, page, patches));
  };
  /* ── More than one selected (multi-select): delete, duplicate, align and spread out together ── */
  const doDeleteMany = () => {
    const r = deleteMany(site, page, multi);
    if (!r.count) return;
    commit(r.site);
    setSelected(null); setMulti([]);
    setToast({ text: `Deleted ${r.count} ${r.count === 1 ? "item" : "items"}.`, undo: true });
  };
  const doDuplicateMany = () => {
    const r = duplicateMany(site, page, multi);
    if (!r.ids.length) return;
    let next = r.site;
    if (isCanvas) for (const id of r.ids) next = nudgeCopy(next, page, id);
    commit(next);
    setSelected(r.ids[0]); setMulti(r.ids.length > 1 ? r.ids : []);
  };
  const doAlignMany = (how: GroupAlign) => {
    if (!doc) return;
    const patches = alignFrames(framesOf(doc).filter((i) => multi.includes(i.id)), how);
    if (Object.keys(patches).length) commit(setFrames(site, page, patches));
  };
  const doSpreadMany = (axis: "across" | "down") => {
    if (!doc) return;
    const patches = distributeFrames(framesOf(doc).filter((i) => multi.includes(i.id)), axis);
    if (Object.keys(patches).length) commit(setFrames(site, page, patches));
  };
  const busyDialog = leaving || naming !== null || templatesAt !== null || !!picking || pagesOpen || newPageOpen || askOpen;
  actionsRef.current = {
    del: doDelete,
    undo,
    key: (e: KeyboardEvent) => {
      if (busyDialog) return;
      const a = keyAction(e);
      if (!a) return;
      const sel = selected && findInSite(site, page, selected) ? selected : null;
      const textChosen = () => { try { const s = (e.target as Node | null)?.ownerDocument?.getSelection?.() ?? window.getSelection(); return !!s && !s.isCollapsed && String(s).length > 0; } catch { return false; } };
      const step = e.shiftKey ? 10 : 1;
      switch (a) {
        case "escape": if (menu) setMenu(null); else { setSelected(null); setMulti([]); } return;
        case "delete": if (multi.length > 1) { e.preventDefault(); doDeleteMany(); } else if (sel) { e.preventDefault(); doDelete(sel); } return;
        case "duplicate": if (multi.length > 1) { e.preventDefault(); doDuplicateMany(); } else if (sel) { e.preventDefault(); doDuplicate(sel); } return;
        case "copy": if (sel && !textChosen()) { e.preventDefault(); doCopy(sel); } return;
        case "paste": if (clipRef.current) { e.preventDefault(); doPaste(); } return;
        case "paste-style": if (sel && clipRef.current) { e.preventDefault(); doPasteStyle(sel); } return;
        case "undo": e.preventDefault(); undo(); return;
        case "redo": e.preventDefault(); redo(); return;
        case "save": e.preventDefault(); save(); return;
        case "structure": if (!isCanvas) { e.preventDefault(); setStructureOpen((o) => !o); } return;
        case "nudge-left": if (isCanvas && sel) { e.preventDefault(); nudge(-step, 0); } return;
        case "nudge-right": if (isCanvas && sel) { e.preventDefault(); nudge(step, 0); } return;
        case "nudge-up": if (isCanvas && sel) { e.preventDefault(); nudge(0, -step); } return;
        case "nudge-down": if (isCanvas && sel) { e.preventDefault(); nudge(0, step); } return;
        default: return;
      }
    },
  };
  const runMenu = (a: MenuAction, id: string | null) => {
    if (a === "paste") { doPaste(); return; }
    if (a === "structure") { setStructureOpen(true); return; }
    if (!id) return;
    // A right-click on one of several selected acts on them all.
    if (multi.length > 1 && multi.includes(id) && (a === "delete" || a === "duplicate")) { if (a === "delete") doDeleteMany(); else doDuplicateMany(); return; }
    if (a === "edit") { setSelected(id); setTab("content"); if (narrow) setDrawer("settings"); }
    else if (a === "duplicate") doDuplicate(id);
    else if (a === "copy") doCopy(id);
    else if (a === "paste-style") doPasteStyle(id);
    else if (a === "reset-style") doResetStyle(id);
    else if (a === "delete") doDelete(id);
    else if (a === "save-template" && !saveTemplateFn && localTplKey) {
      const h = findInSite(site, page, id);
      const sections = h?.kind === "section" ? [h.section] : h?.widget ? [{ id: "tpl-s1", columns: [{ id: "tpl-s1-c1", widgets: [h.widget] }] } as Section] : [];
      if (!sections.length) return;
      const snapshot = sectionTemplateSite(site, page, sections);
      setNameAsk({
        title: "Save as template", label: "Template name", ok: "Save template",
        text: "It is kept on your business's account: Add template on the page lists it, for everyone in your business.",
        value: h?.kind === "section" ? (h.section.label || "My section") : "My container",
        onOk: (name) => {
      const nm = name.trim() || "My section";
      // The account first (shared by the business); this browser only when the account does not answer.
      saveAccountTemplate(lumen, mode, nm, snapshot).then(
        (t) => { setAccountSections((l) => [t, ...l]); setToast({ text: `Saved "${nm}" to your account. Add template on the page lists it, for everyone in your business.` }); },
        () => {
          const r = saveSections(localTplKey, nm, sections, Date.now());
          setSavedSections(r.list);
          setToast({ text: r.ok ? `Your account did not answer, so "${nm}" is saved in this browser only. Add template on the page lists it.` : "Your account did not answer and this browser would not keep the template (it may be full, or private). Try again in a moment." });
        },
      );
        },
      });
    }
    else if (a === "save-template" && saveTemplateFn) {
      const h = findInSite(site, page, id);
      const sections = h?.kind === "section" ? [h.section] : h?.widget ? [{ id: "tpl-s1", columns: [{ id: "tpl-s1-c1", widgets: [h.widget] }] } as Section] : [];
      if (!sections.length) return;
      const one: DesignSite = { ...site, header: [], footer: [], pages: [{ ...doc!, id: "template", sections }] };
      setNameAsk({
        title: "Save as template", label: "Template name", ok: "Save template",
        value: h?.kind === "section" ? (h.section.label || "My section") : "My container",
        onOk: (name) => { void saveTemplateFn(one, name).then(setMessage, (e) => setMessage(`The template did not save: ${(e as Error).message || "try again"}.`)); },
      });
    }
  };

  /* ONE BAR FOR EVERY STUDIO (one Creative Studio, Brandon 11 Nov 2026: "all
     the different studios look and function the exact same"): Back · the
     studio's view controls · Undo · Redo · Theme · Structure … Ask IDA · Save ·
     Save as template · Send me a test · the final action (product color).
     Newsletter Studio's own order (28 Oct 2026) is folded into it. */
  const themeButton = <button type="button" style={ghost} aria-expanded={themeOpen} onClick={() => setThemeOpen((o) => !o)}>Theme: {SKIN_LABELS[site.theme.skin] ?? site.theme.skin} · {site.theme.scheme} · {site.theme.preset}</button>;
  const saveButton = <button type="button" style={ghost} onClick={save} disabled={savingDraft} data-testid="ds-save">{props.saveLabel ?? (props.onSaveDraft ? "Save draft" : "Save")}</button>;
  // Versions (the website): beside where it is kept.
  const versionsButton = props.versions ? <button type="button" style={ghost} aria-expanded={versionsOpen} data-testid="ds-versions-open" data-tour="ds-versions" title="Your last saves, kept on your account: open one to restore it" onClick={() => { setVersionsOpen((o) => !o); }}>Versions</button> : null;
  // Where the design is kept (props.account): on the account, or in this browser only, said plainly.
  const accountChip = props.account ? (
    <>
      <span data-testid="ds-account-state" data-tour="ds-account-state" data-where={accountWhere} role="status"
        title={accountWhere === "browser" ? `This design is kept in this browser only (${accountReason ?? "your account did not answer"}) until a save works.` : props.account.where ?? "Designs here are kept on your business's account: open them on any computer."}
        style={{ fontSize: 12, padding: "5px 9px", borderRadius: 6, background: accountWhere === "browser" ? "#7C2D12" : accountWhere === "account" && !dirty ? "#14532D" : "rgba(255,255,255,.12)" }}>
        {saveStateLabel({ where: accountWhere, dirty })}
      </span>
      {versionsButton}
    </>
  ) : null;
  // Live / Draft / Unpublished changes (Pages draft + Publish, approved 9 Dec 2026), from the site on screen.
  const pubState = props.publishStatus ? props.publishStatus(site, page) : null;
  const applyReason = props.applyReason ? props.applyReason(site, page) : null;
  const publishPill = pubState ? (
    <span data-testid="ds-publish-state" data-tour="ds-publish-state" data-state={pubState.tone} role="status"
      style={{ fontSize: 12, fontWeight: 600, padding: "5px 9px", borderRadius: 999, background: pubState.tone === "live" ? "#E5F5EC" : "#FEF3E2", color: pubState.tone === "live" ? "#0E7A4F" : "#B45309" }}>
      {pubState.label}
    </span>
  ) : null;
  const saveTemplateButton = saveTemplateFn ? <button type="button" style={ghost} onClick={() => setNaming(`${(doc?.email?.subject || doc?.title || "Newsletter").trim()} (template)`)} data-testid="ds-save-template">Save as template</button> : null;
  const sendTestButton = isEmail && props.onSendTest ? <button type="button" style={ghost} onClick={() => { void sendTest(); }} disabled={testing} data-testid="email-send-test">Send me a test</button> : null;

  return (
    <Shell onClose={back} backLabel={props.backLabel} product={product} title={props.part ? partStudioTitle(props.part.kind, doc?.title ?? "") : studioTitle({ mode, studioName: props.studioName, studio: props.studio ? studio.name : undefined, name: barName(site, page, isCanvas) })} toolbar={
      <>
        {props.part && (
          <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>Preview under
            <select aria-label="Preview under this page" data-testid="ds-part-preview" style={{ ...field, width: 190, padding: "5px 8px" }} value={Math.min(previewAt, props.part.previews.length - 1)} onChange={(e) => setPreviewAt(Number(e.target.value))}>
              {props.part.previews.map((p, i) => <option key={p.id} value={i}>{p.title}</option>)}
            </select>
          </label>
        )}
        {!isEmail && !isCanvas && !props.part && !props.post && !studio.onePage && <select aria-label="Page" style={{ ...field, width: 170, padding: "5px 8px" }} value={page} onChange={(e) => { const v = e.target.value; if (v === "new") { setNewPageOpen(true); } else { setPage(Number(v)); setSelected(null); } }}>
          {site.pages.map((p, i) => <option key={p.id} value={i}>{p.title}</option>)}
          <option value="new">+ New page…</option>
        </select>}
        {!isEmail && !isCanvas && mode === "website" && !props.part && !props.post && !studio.onePage && <button type="button" style={smallBtn} data-testid="ds-pages-open" data-tour="ds-pages-open" title="Rename, duplicate, delete, reorder and set the home page" onClick={() => setPagesOpen(true)}>Pages</button>}
        {isEmail && (
          <>
            <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>View as
              <select aria-label="View as" data-testid="email-view-as" style={{ ...field, width: 170, padding: "5px 8px" }} value={plainView ? "plain" : inbox} onChange={(e) => { if (e.target.value === "plain") setPlainView(true); else { setPlainView(false); setInbox(e.target.value as InboxView); } }}>
                {INBOX_VIEWS.map((v) => <option key={v.key} value={v.key}>{v.label}</option>)}
                <option value="plain">Plain-text version</option>
              </select>
            </label>
            {!plainView && <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}><input type="checkbox" checked={darkPreview} onChange={(e) => setDarkPreview(e.target.checked)} />Dark mode</label>}
            <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4 }} title="Off: merge tags show as written ({{first name|reader}}). On: filled with sample names, the way a contact reads them.">
              <input type="checkbox" data-testid="email-sample-names" checked={sampleNames} onChange={(e) => setSampleNames(e.target.checked)} />Sample names
            </label>
            {meter && (
              <span data-testid="email-size" title="Gmail clips an email past about 102 KB" style={{ fontSize: 12, padding: "5px 9px", borderRadius: 6, background: meter.level === "ok" ? "#14532D" : meter.level === "warn" ? "#713F12" : "#7F1D1D", display: "inline-flex", alignItems: "center", gap: 6 }}>
                {meter.kb} KB
                <span aria-hidden="true" style={{ width: 60, height: 6, borderRadius: 3, background: "rgba(255,255,255,.25)", overflow: "hidden", display: "inline-block" }}>
                  <span style={{ display: "block", height: "100%", width: `${Math.min(100, Math.round(meter.share * 100))}%`, background: meter.level === "ok" ? "#86EFAC" : meter.level === "warn" ? "#FCD34D" : "#FCA5A5" }} />
                </span>
                of 102
              </span>
            )}
            <span data-testid="email-checks" style={{ fontSize: 12, padding: "5px 9px", borderRadius: 6, background: stops.length ? "#7F1D1D" : guards.some((g) => g.level === "warn") ? "#713F12" : "#14532D" }}>
              {stops.length ? `${stops.length} to fix` : guards.filter((g) => g.level === "warn").length ? `${guards.filter((g) => g.level === "warn").length} to check` : "Ready to send"}
            </span>
          </>
        )}
        {(isPage || mode === "social") && MODES[mode].sizes && doc && (
          <select aria-label="Size" style={{ ...field, width: 190, padding: "5px 8px" }} value={doc.size?.name ?? ""} onChange={(e) => { const sz = MODES[mode].sizes!.find((x) => x.name === e.target.value); if (sz) commit(setSize(site, page, sz)); }}>
            {!MODES[mode].sizes!.some((x) => x.name === doc.size?.name) && <option value="">Custom size</option>}
            {MODES[mode].sizes!.map((sz) => <option key={sz.name} value={sz.name}>{sz.name!.replace(/-/g, " ")} · {sz.width}×{sz.height}{sz.unit === "px" ? "" : sz.unit}{sz.bleed ? " + bleed" : ""}</option>)}
          </select>
        )}
        {!isPage && !isCanvas && !isEmail && <div role="group" aria-label="Preview width" style={{ display: "flex", gap: 4 }}>
          {DEVICES.map((d) => <button key={d.key} type="button" title={d.label} data-tour={`ds-device-${d.key}`} aria-pressed={device === d.key} style={{ ...ghost, background: device === d.key ? "rgba(255,255,255,.18)" : "transparent" }} onClick={() => setDevice(d.key)}>{d.key === "desktop" ? "Desktop" : d.key === "tablet" ? "Tablet" : "Phone"}</button>)}
        </div>}
        <button type="button" style={ghost} onClick={undo} disabled={!past.length} data-tour="ds-undo">Undo</button>
        <button type="button" style={ghost} onClick={redo} disabled={!future.length}>Redo</button>
        {themeButton}
        {!isCanvas && <button type="button" style={ghost} aria-pressed={structureOpen} title="Structure: everything on the page (Ctrl+Shift+I)" data-testid="ds-structure-open" onClick={() => setStructureOpen((o) => !o)}>Structure</button>}
        {/* RR-a1.1 (28 Nov 2026): a web page's chip is the same light in plain words; the numbers are under
            the page's Advanced tab (RR-a1.3). Document Studio keeps its numbers until RR-a1.2 is answered. */}
        {weight && (
          <span data-testid="ds-weight" data-speed={weight.verdict} title={isPage ? "What this page weighs as published, before pictures" : speedChipTitle(weight)} style={{ fontSize: 12, padding: "5px 9px", borderRadius: 6, background: weight.verdict === "light" ? "#14532D" : weight.verdict === "medium" ? "#713F12" : "#7F1D1D" }}>
            {isPage
              ? <>{weight.totalKb} KB · CSS {weight.cssKb} KB · JS {weight.jsKb} KB{weight.lcpMs ? ` · effects +${weight.lcpMs} ms` : ""}</>
              : SPEED_WORDS[weight.verdict]}
          </span>
        )}
        <span data-testid="ds-brand" style={{ fontSize: 12, padding: "5px 9px", borderRadius: 6, background: findings.length ? "#7C2D12" : "#14532D" }}>
          {findings.length ? `${findings.length} brand check${findings.length > 1 ? "s" : ""}` : "On brand"}
        </span>
        <span style={{ flex: 1 }} />
        {/* ASK ARGUS: the old My Brand editor's bar button, in every studio (D-DESIGN-STUDIO-NO-ARGUS-CREATE). */}
        {/* IDA's own brand, never OLIVER gold (walk 11 Nov 2026 step 1.6: "ask IDA, needs our branding"). */}
        <AskIdaButton variant="label" data-testid="ds-ask-argus" data-tour="ds-ask-argus" aria-haspopup="dialog" aria-expanded={askOpen}
          title="Ask IDA: write words or make a picture for this design"
          onClick={() => { setAskOpen(true); setAskError(null); setAskOptions([]); }} />
        {publishPill}
        {accountChip}
        {saveButton}
        {saveTemplateButton}
        {isPage && <button type="button" style={ghost} onClick={printPdf}>Print / Save as PDF</button>}
        {sendTestButton}
        {props.onApply && applyReason && <span data-testid="ds-apply-reason" role="status" style={{ fontSize: 12, fontWeight: 600, color: "#FCD34D" }}>{applyReason.words}</span>}
        {props.onApply && applyReason?.blocks && props.applyHelp}
        {props.onApply && <button type="button" style={gold} onClick={apply} data-testid="ds-apply" data-tour="ds-apply" title={props.applyTitle} disabled={applying || !!applyReason?.blocks} aria-busy={applying || undefined}>{applying && props.applyBusy ? props.applyBusy : props.applyLabel ?? "Use these changes"}</button>}
        {props.publishUrl && !isPage && !isCanvas && <button type="button" style={gold} onClick={publish}>Publish to dev folder</button>}
        {isCanvas && exportsFor && (
          <>
            <button type="button" style={ghost} onClick={exportsFor.png}>PNG</button>
            <button type="button" style={ghost} onClick={exportsFor.jpg}>JPG</button>
            <button type="button" style={ghost} onClick={exportsFor.pdf}>PDF</button>
            <button type="button" style={ghost} onClick={exportsFor.svg}>SVG</button>
            {/* MP4 and GIF (Animate, approved Canvas mockup piece 14, 16 Nov 2026): every page with its moves, silent. */}
            {toolOn(studioId, "animate") && (
              <>
                <button type="button" style={ghost} data-testid="ds-video-mp4" data-tour="ds-video-mp4" disabled={videoBusy} title="A silent video of every page with its moves (size in This design > Download settings)" onClick={() => void makeVideoFile("mp4")}>MP4</button>
                <button type="button" style={ghost} data-testid="ds-video-gif" data-tour="ds-video-gif" disabled={videoBusy} title="A moving picture of every page with its moves, looping (size in This design > Download settings)" onClick={() => void makeVideoFile("gif")}>GIF</button>
              </>
            )}
            {/* Media Studio: the website icon pack in one click (approved mockup, 16 Nov 2026). */}
            {mode === "logo" && doc && site && <button type="button" style={ghost} data-testid="ds-favicon-set" data-tour="ds-favicon-set" title="favicon.ico, PNG 16 to 512, the site file and a read-me, in one zip" onClick={() => { void downloadIconPack({ ...doc, theme: site.theme }, kit).catch((e) => setMessage((e as Error).message)); }}>Favicon set</button>}
            {props.account && (
              <select aria-label="Save to Media Library" data-testid="ds-to-library" data-tour="ds-to-library" title="Keep a PNG, JPG, PDF or SVG of this design in your Media Library" style={{ ...field, width: 170, padding: "5px 8px" }} value=""
                onChange={(e) => { const f = e.target.value as LibraryFormat | ""; if (f) void toLibrary(f); }}>
                <option value="">Save to Media Library…</option>
                <option value="png">PNG to Media Library</option>
                <option value="jpg">JPG to Media Library</option>
                <option value="pdf">PDF to Media Library</option>
                <option value="svg">SVG to Media Library</option>
              </select>
            )}
          </>
        )}
      </>
    }>
      {themeOpen && (
        <div style={{ position: "absolute", top: 8, right: 312, zIndex: 5, background: "#fff", color: "#0F1F2A", borderRadius: 10, boxShadow: "0 12px 40px rgba(0,0,0,.25)", padding: 16, width: 320, display: "grid", gap: 10 }}>
          <strong>Theme</strong>
          <span style={{ fontSize: 12, color: "#475569" }}>Changes the look of every page. Your words and pictures stay as they are.</span>
          <label style={label}>Look
            <select style={field} value={site.theme.skin} onChange={(e) => commit(setTheme(site, { ...site.theme, skin: e.target.value }))}>
              {SKIN_IDS.map((s) => <option key={s} value={s}>{SKIN_LABELS[s]}</option>)}
            </select>
          </label>
          <label style={label}>Light or dark
            <select style={field} value={site.theme.scheme} onChange={(e) => commit(setTheme(site, { ...site.theme, scheme: e.target.value as "light" | "dark" }))}>
              <option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </label>
          <label style={label}>Style
            <select style={field} value={site.theme.preset} onChange={(e) => commit(setTheme(site, { ...site.theme, preset: e.target.value as "simple" | "classic" | "bold" }))}>
              <option value="simple">Simple</option><option value="classic">Classic</option><option value="bold">Bold</option>
            </select>
          </label>
          <label style={{ ...label, display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={site.theme.useBrandColors !== false} onChange={(e) => commit(setTheme(site, { ...site.theme, useBrandColors: e.target.checked }))} />Buttons in my brand color
          </label>
          <button type="button" style={smallBtn} onClick={() => setThemeOpen(false)}>Done</button>
        </div>
      )}
      <GlobalSwatches.Provider value={globalSwatches}><ColorResolve.Provider value={swatchColor}><PagesForLinks.Provider value={linkPages}><DocumentFields.Provider value={docFields}><ListRowOpen.Provider value={onListRow}><DocumentColors.Provider value={docColors}><div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* ── Widgets ── */}
        <aside
          style={narrow
            ? (drawer === "widgets" ? { ...pane, ...drawerStyle } : { display: "none" })
            : { ...pane, borderRightWidth: 1, padding: "8px 12px" }}
          aria-label="Widgets"
          data-tour="ds-widgets"
          data-ds-drawer={narrow ? "widgets" : undefined}
        >
          {narrow && <DrawerHead title="Widgets" onClose={() => setDrawer(null)} />}
          {/* Widgets only (parity spec item 2): sections are made on the page itself. */}
          <WidgetPanel defs={panel} mode={mode} answer={planAnswer} hostLocks={props.widgetLocks ?? null} draggable={!isCanvas} narrow={narrow} upgradeHref="/app/settings/plan-pricing"
            onDragStart={(type, e) => {
              // D-BUILDER-DRAG-FROM-PANEL: the canvas layer reads what is being dragged from here.
              payloadRef.current = { kind: "new", type };
              try { e.dataTransfer.setData("text/plain", `ds-widget:${type}`); e.dataTransfer.effectAllowed = "copy"; } catch { /* the payload is kept in the ref */ }
            }}
            onDragEnd={() => { payloadRef.current = null; chromeRef.current?.repaint(); }}
            onAdd={(type) => {
              if (props.onPickWidget?.(type)) return;
              // Email: with nothing selected, a new widget goes in the last section above the footer, never under the unsubscribe line.
              const r = addHere(site, type);
              commit(r.site); if (r.id) setSelected(r.id);
              if (narrow) { setDrawer(r.id ? "settings" : null); if (r.id) setTab("content"); }
            }} />
        </aside>

        {/* ── Canvas ── */}
        <main ref={canvas} style={{ flex: 1, minWidth: 0, background: "#E2E8F0", overflow: "hidden", position: "relative" }}>
          {isCanvas && doc && (() => {
            // Pages (11 Nov 2026 port): the strip sits below the stage, never over it. Not for a picture handed back to
            // the screen that opened it (a post's picture is one picture).
            const strip = toolOn(studioId, "pages") && !props.onApply;
            return (
            <>
            {pageGrid && <CanvasPageGrid pages={site.pages.map((pg) => ({ ...pg, theme: site.theme }))} kit={kit} current={page} onOpen={(i) => { setPage(i); setSelected(null); setMulti([]); setPageGrid(false); }} onClose={() => setPageGrid(false)} />}
            {presenting && <CanvasPresent pages={site.pages.map((pg) => ({ ...pg, theme: site.theme }))} kit={kit} start={page} onClose={() => setPresenting(false)} animate={toolOn(studioId, "animate")} />}
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: strip ? 48 : 0 }}>
            <CanvasStage doc={{ ...doc, theme: site.theme }} kit={kit} selected={selected} onSelect={setSelected} box={canvasBox} guides={toolOn(studioId, "canvas-page") ? guidesOf(doc) : undefined}
              draw={(() => {
                const dw = selected && multi.length < 2 ? findInSite(site, page, selected)?.widget : null;
                if (!dw || dw.type !== "drawing" || !drawOn || !dw.frame) return null;
                const pen = penOf(dw);
                return {
                  id: dw.id, pen: { ...pen, color: swatchColor(pen.color) },
                  onStroke: (points) => { const s = makeStroke(points, { ...pen, tool: pen.tool === "eraser" ? "pen" : pen.tool }); if (s) commit(setSlot(site, page, dw.id, "strokes", [...strokesOf(dw), s] as unknown as SlotValue)); },
                  onErase: (points) => { const before = strokesOf(dw); const after = eraseStrokes(before, points, Math.max(10, (pen.width / Math.max(1, dw.frame!.w)) * 1000 * 1.5)); if (after.length !== before.length) commit(setSlot(site, page, dw.id, "strokes", after as unknown as SlotValue)); },
                };
              })()}
              others={multi.filter((x) => x !== selected)} onSelectMore={toggleMore} onSelectMany={selectMany}
              onMoveMany={(patches) => commit(setFrames(site, page, patches))}
              onKey={(e) => actionsRef.current?.key(e)} onContext={(id, x, y) => setMenu({ id, x, y })}
              onFrame={(id, patch) => commit(setFrame(site, page, id, patch))}
              onText={(id, words) => { const w = findInSite(site, page, id)?.widget; if (!w) return; const r = canvasSlotValue(w.type, words); if (r.value !== w.content[r.slot]) commit(setSlot(site, page, id, r.slot, r.value)); }}
              onMove={(id, dx, dy) => { const w = findInSite(site, page, id)?.widget; if (w?.frame) commit(setFrame(site, page, id, { x: w.frame.x + dx, y: w.frame.y + dy })); }} />
            </div>
            {strip && (
              <CanvasPageStrip titles={site.pages.map((p) => p.title)} current={page} max={MAX_CANVAS_PAGES}
                onOpen={(i) => { setPage(i); setSelected(null); setMulti([]); }}
                onGrid={() => setPageGrid(true)}
                onAdd={() => { const r = addCanvasPage(site, page); commit(r.site); setPage(r.index); setSelected(null); setMulti([]); }}
                onDuplicate={() => { const r = duplicateCanvasPage(site, page); commit(r.site); setPage(r.index); setSelected(null); setMulti([]); }}
                onMove={(delta) => { const next = moveCanvasPage(site, page, delta); if (next !== site) { commit(next); setPage(page + delta); } }}
                onDelete={() => { const next = deleteCanvasPage(site, page); if (next !== site) { commit(next); setPage(Math.max(0, page - 1)); setSelected(null); setMulti([]); setToast({ text: "Page deleted.", undo: true }); } }} />
            )}
            </>
            );
          })()}
          {!isCanvas && (() => {
            // The page is drawn at the device's real width and scaled to fit,
            // so the desktop layout is the desktop layout even on a small screen.
            const dw = deviceWidth ?? 1280;
            const scale = Math.min(1, Math.max(0.2, (canvasBox.w - 24) / dw));
            // Website Studio on a page: a strip above for its header and one below for its footer (Edit header / Edit footer).
            const strips = regions ? 44 : 0;
            const h = Math.max(300, (canvasBox.h - 24 - strips * 2) / scale);
            const strip = (kind: PartKind, at: "top" | "bottom") => {
              const part = regions?.[kind] ?? null;
              const words = kind === "header" ? "header" : "footer";
              return (
                <div data-testid={`ds-region-${kind}`} data-tour={`ds-region-${kind}`} style={{ position: "absolute", [at]: 6, left: 12, right: 12, height: 36, display: "flex", alignItems: "center", gap: 10, padding: "0 12px", border: "1px dashed #94A3B8", borderRadius: 6, background: "rgba(255,255,255,.85)", color: "#475569", fontSize: 12 }}>
                  <span style={{ flex: 1 }}>{part ? `${part.name} (from Brand & Layout; shared, so edit it there)` : `No ${words} on this page`}</span>
                  {part && props.onEditPart && <button type="button" style={smallBtn} data-testid={`ds-edit-${kind}`} onClick={() => { void leaveTo(() => props.onEditPart!(kind, part.id)); }}>Edit {words}</button>}
                </div>
              );
            };
            return (
              <>
              {regions && strip("header", "top")}
              {regions && strip("footer", "bottom")}
              <div style={{ position: "absolute", top: 12 + strips, left: Math.max(12, (canvasBox.w - dw * scale) / 2), width: dw * scale, height: h * scale }}>
                <iframe
                  ref={frame}
                  title="Page preview"
                  sandbox="allow-same-origin"
                  srcDoc={frameSrc}
                  onLoad={onFrameLoad}
                  data-scale={scale.toFixed(3)}
                  style={{ border: 0, background: "#fff", width: dw, height: h, transform: `scale(${scale})`, transformOrigin: "0 0", boxShadow: "0 4px 24px rgba(0,0,0,.15)" }}
                />
              </div>
              </>
            );
          })()}
        </main>

        {/* ── Inspector ── */}
        <aside
          style={narrow
            ? (drawer === "settings" ? { ...pane, ...drawerStyle, color: "#0F1F2A" } : { display: "none" })
            : { ...pane, borderLeftWidth: 1, padding: "8px 14px 30px", color: "#0F1F2A" }}
          aria-label="Settings"
          data-tour="ds-settings"
          {...{ [UNDO_SCOPE_ATTR]: "" }}
          data-ds-drawer={narrow ? "settings" : undefined}
        >
          {narrow && <DrawerHead title="Settings" onClose={() => setDrawer(null)} />}
          {!hit && isCanvas && (
            <>
              <h4 style={h4}>This design</h4>
              <label style={label}>Name
                {/* The design's name is its first page's (accountStore); with more than one page, every page edits that one name. */}
                <input style={field} value={site.pages[0]?.title ?? doc!.title} onChange={(e) => commit({ ...site, pages: site.pages.map((p, i) => (i === 0 ? { ...p, title: e.target.value } : p)) })} />
              </label>
              {/* Background: one color, or a linear or radial gradient where the studio has gradients (11 Nov 2026 port). No Glows (G7): a canvas does not draw them. */}
              {toolOn(studioId, "gradient")
                ? <BackgroundFields st={doc!.sections[0]?.style?.base ?? {}} set={(p) => commit(setStyle(site, page, doc!.sections[0].id, "base", p))} glows={false} />
                : <ColorPick label="Background" value={doc!.sections[0]?.style?.base?.background} onChange={(v) => commit(setStyle(site, page, doc!.sections[0].id, "base", { background: v }))} />}
              {/* This design > Size (approved mockup screen 4): the New Canvas / New Media sizes and Custom, Keep or Fit; Undo puts it back. */}
              {(mode === "designhub" || mode === "logo") && <CanvasSizeField mode={mode} site={site} page={page} onChange={commit} />}
              {/* Custom size (canvas basics K24): any width and height, in the size's own unit. */}
              {mode === "social" && doc!.size && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }} data-testid="ds-custom-size">
                  {(["width", "height"] as const).map((k) => (
                    <label key={k} style={label}>{k === "width" ? "Width" : "Height"} ({doc!.size!.unit})
                      <input type="number" min={doc!.size!.unit === "px" ? 16 : 0.5} step={doc!.size!.unit === "px" ? 1 : 0.125} style={field} value={doc!.size![k]}
                        onChange={(e) => { const v = Number(e.target.value); if (v > 0) commit(setSize(site, page, { ...doc!.size!, name: undefined, [k]: v })); }} />
                    </label>
                  ))}
                </div>
              )}
              {/* The approved Canvas mockup's page settings (Canvas parity 16 Nov 2026): photo or pattern, Copy into other sizes,
                  Layouts, Styles, Guides, Page notes, Download settings, Share and present. */}
              {toolOn(studioId, "canvas-page") && (
                <CanvasPagePanel site={site} page={page} kit={kit} commit={commit} pickImage={pickImage}
                  canCopy={!!props.account} saveCopy={(s) => saveDesign(lumen, null, s)}
                  setMessage={setMessage} setToast={setToast} onPresent={() => setPresenting(true)} animate={toolOn(studioId, "animate")} />
              )}
              {mode === "logo" && doc && (
                // Start from, Layout, Versions, Small-size preview, Guides and Download settings (approved Media Studio mockup, 16 Nov 2026).
                <LogoPageSettings site={site} page={page} doc={{ ...doc, theme: site.theme }} kit={kit} commit={commit} accent={productColor(product)}
                  toast={(t) => setToast(t)} deselect={() => setSelected(null)}
                  onSetBusinessLogo={props.onSetBusinessLogo} onSaveIcon={props.onSaveIcon}
                  onSaveAll={props.onSaveAllToBrandKit ? (sets) => setSaveAll(sets) : undefined} />
              )}
              <h4 style={h4}>Layers</h4>
              <CanvasLayers doc={doc!} onSelect={(id, more) => (more ? toggleMore(id) : setSelected(id))}
                onFrame={(id, patch) => commit(setFrame(site, page, id, patch))} onArrange={(id, how) => commit(arrangeWidget(site, page, id, how))}
                onRename={(id, name) => commit(renameWidget(site, page, id, name))} />
              <h4 style={h4}>Brand checks</h4>
              {findings.length === 0 ? <p style={{ fontSize: 12, margin: 0, color: "#166534" }}>Everything uses your Brand kit.</p> : findings.map((f, i) => <button key={i} type="button" onClick={() => setSelected(f.id)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, borderBottom: "1px solid #F1F5F9", padding: "6px 0", cursor: "pointer", fontSize: 12, color: "#0F1F2A" }}><strong>{f.message}</strong><br /><span style={{ color: "#475569" }}>{f.fix}</span></button>)}
              {mode === "logo" && doc && toolOn(studioId, "logo-tools") && (
                <CleanVectorCheck doc={doc} onTrace={(id) => { void tracePicture(site, page, id).then((r) => { if (!r.ok) { setMessage(r.why); return; } commit(r.site); setSelected(r.id); setToast({ text: "Traced into clean shapes. The Image widget is now an Icon widget you can recolor.", undo: true }); }); }} />
              )}
              {/* Fix contrast (the old editor's, Canvas parity 16 Nov 2026): words too faint on the page, made dark or light. */}
              {toolOn(studioId, "canvas-page") && (() => {
                const fx = fixContrast({ ...doc!, theme: site.theme }, kit);
                return (
                  <div style={{ display: "grid", gap: 4, marginTop: 6 }} data-testid="ds-fix-contrast">
                    <span style={{ fontSize: 12, color: fx.count ? "#B45309" : "#166534" }}>{fx.count ? `${fx.count} piece${fx.count === 1 ? " has" : "s have"} words that are hard to read on the page's color.` : "Every word reads clearly on the page's color."}</span>
                    {fx.count > 0 && <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-fix-contrast-go" onClick={() => { commit(fx.site(site, page)); setToast({ text: `Fixed: ${fx.count} made easier to read.`, undo: true }); }}>Fix contrast</button>}
                  </div>
                );
              })()}
              <p style={{ fontSize: 12, color: "#64748B" }}>Click anything on the design to change it; drag it to move it. Shift-click, or drag a box on an empty part, to pick more than one.</p>
            </>
          )}
          {/* The studio's own item settings (a template's category and sender, a proposal's customer), above the page's. */}
          {!hit && multi.length < 2 && props.pagePanel && <div data-testid="ds-studio-panel">{props.pagePanel}</div>}
          {!hit && isEmail && doc && (
            <>
              <h4 style={h4}>{doc.email?.kind === "newsletter" ? "This issue" : "This email"}</h4>
              <label style={label}>Subject
                <input data-testid="email-subject" style={field} value={doc.email?.subject ?? ""} placeholder="What it is about, point first" onChange={(e) => setEmailMeta({ subject: e.target.value })} />
              </label>
              {props.textAssist && <div style={{ marginTop: 4 }}>{props.textAssist({ kind: "subject", value: doc.email?.subject ?? "", source: email?.text ?? "", onChange: (v) => setEmailMeta({ subject: v }) })}</div>}
              <label style={{ ...label, marginTop: 8 }}>Preview line (shown after the subject)
                <input data-testid="email-preheader" style={field} value={doc.email?.preheader ?? ""} placeholder="One line that makes them open it" onChange={(e) => setEmailMeta({ preheader: e.target.value })} />
              </label>
              <p style={{ fontSize: 11, color: "#64748B", margin: "6px 0 0" }}>Merge tags work anywhere: {"{{first name|there}}"} prints "there" for a contact with no first name; {"{{my business name}}"} is yours, {"{{business name}}"} is theirs.</p>
              <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                <input type="checkbox" checked={!!doc.email?.webFonts} onChange={(e) => setEmailMeta({ webFonts: e.target.checked || undefined })} />Use my Brand kit fonts (web fonts; Outlook and some apps show a standard font instead)
              </label>
              <h4 style={h4}>Before you send</h4>
              <div data-testid="email-guards">
                {guards.map((g, i) => (
                  <button key={i} type="button" onClick={() => g.widgetId && setSelected(g.widgetId)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, borderBottom: "1px solid #F1F5F9", padding: "6px 0", cursor: g.widgetId ? "pointer" : "default", fontSize: 12, color: "#0F1F2A" }}>
                    <strong style={{ color: g.level === "stop" ? "#B91C1C" : g.level === "warn" ? "#B45309" : "#166534" }}>{g.level === "stop" ? "Fix: " : g.level === "warn" ? "Check: " : "OK: "}{g.title}</strong><br /><span style={{ color: "#475569" }}>{g.detail}</span>
                  </button>
                ))}
              </div>
              <h4 style={h4}>Brand checks</h4>
              {findings.length === 0 ? <p style={{ fontSize: 12, margin: 0, color: "#166534" }}>Everything uses your Brand kit.</p> : findings.map((f, i) => <button key={i} type="button" onClick={() => setSelected(f.id)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, borderBottom: "1px solid #F1F5F9", padding: "6px 0", cursor: "pointer", fontSize: 12, color: "#0F1F2A" }}><strong>{f.message}</strong><br /><span style={{ color: "#475569" }}>{f.fix}</span></button>)}
              <h4 style={h4}>About the previews</h4>
              <p style={{ fontSize: 12, color: "#475569", margin: 0 }}>{inboxNotes.length ? `${inboxNotes.join(" ")} ` : "The plain-text version is sent alongside the designed one. "}Previews are drawn by our own rules for each inbox, so they are close, not exact. "Send me a test" shows the real thing.</p>
              <p style={{ fontSize: 12, color: "#64748B" }}>Click anything in the email to change it.</p>
            </>
          )}
          {!hit && multi.length < 2 && mode === "website" && siteSettingsOpen && (
            <SiteSettingsPanel settings={site.settings} onClose={() => setSiteSettingsOpen(false)} kit={props.kit} pickImage={pickImage} brandIcon={brandIcon} siteLinks={socialLinksOf(site)}
              onChange={(next) => { const { settings: _old, ...rest } = site; void _old; commit(next ? { ...rest, settings: next } : rest); }} />
          )}
          {!hit && props.part && doc && !siteSettingsOpen && (() => {
            // Header (or footer) settings (mockup screen 9): its name, stick to the top, background when stuck, hide on phone or desktop.
            const st: PartSettings = partDoc?.settings ?? {};
            const setSt = (patch: Partial<PartSettings>) => {
              const next: PartSettings = { ...st, ...patch };
              for (const k of Object.keys(next) as (keyof PartSettings)[]) if (next[k] === undefined || next[k] === false || next[k] === "") delete next[k];
              const ext = { ...(doc.ext ?? {}), part: { ...(partDoc ?? {}), settings: next } };
              commit({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, ext } : p)) });
            };
            const isHeader = props.part.kind === "header";
            return (
              <div data-testid="ds-part-settings" style={{ display: "grid", gap: 10 }}>
                <h4 style={{ ...h4, margin: 0 }}>{isHeader ? "Header settings" : "Footer settings"}</h4>
                <label style={label}>Name <span style={{ fontWeight: 400, color: "#64748B" }}>(only you see this)</span>
                  <input style={field} data-testid="ds-part-name" value={doc.title} onChange={(e) => commit({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, title: e.target.value } : p)) })} />
                </label>
                {isHeader && <Check label="Stick to the top when scrolling" testId="ds-part-sticky" checked={!!st.sticky} onChange={(v) => setSt({ sticky: v || undefined, ...(v ? {} : { stuckBackground: undefined }) })} />}
                {isHeader && st.sticky && (
                  <label style={label}>Background when stuck
                    <select style={field} data-testid="ds-part-stuck-bg" value={st.stuckBackground ?? ""} onChange={(e) => setSt({ stuckBackground: e.target.value || undefined })}>
                      <option value="">As it is (see-through)</option>
                      <option value="@bg">Page background</option>
                      <option value="@surface">Card background</option>
                      <option value="@primary">Main brand color</option>
                      <option value="@text">Dark (your text color)</option>
                    </select>
                  </label>
                )}
                <Check label="Hide on phones" testId="ds-part-hide-phone" checked={!!st.hideOnPhone} onChange={(v) => setSt({ hideOnPhone: v || undefined })} />
                <Check label="Hide on desktops" testId="ds-part-hide-desktop" checked={!!st.hideOnDesktop} onChange={(v) => setSt({ hideOnDesktop: v || undefined })} />
                <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>Where it shows is set in Brand &amp; Layout, Headers &amp; footers, Where it shows. Click anything in the {isHeader ? "header" : "footer"} for its Content, Style and Advanced settings.</p>
              </div>
            );
          })()}
          {!hit && props.post && doc && !siteSettingsOpen && (
            <div data-testid="ds-post-settings" style={{ display: "grid", gap: 10 }}>
              <h4 style={{ ...h4, margin: 0 }}>This post</h4>
              <p style={{ fontSize: 12, color: "#475569", margin: 0 }}>Here you build what is under the post's title, date and picture. The title, address, category, tags, summary and search words are the post's details in Website, Posts.</p>
              {(["header", "footer"] as PartKind[]).map((kind) => (
                <label key={kind} style={label}>{kind === "header" ? "Header" : "Footer"}
                  <select style={field} data-testid={`ds-post-${kind}`} value={doc.parts?.[kind] ?? ""} onChange={(e) => {
                    const v = e.target.value;
                    const pc = { ...(doc.parts ?? {}) };
                    if (v) pc[kind] = v; else delete pc[kind];
                    commit({ ...site, pages: site.pages.map((x, i) => (i === page ? { ...x, parts: pc.header || pc.footer ? pc : undefined } : x)) });
                  }}>
                    <option value="">Whatever fits this post (the rules in Brand &amp; Layout)</option>
                    {siteParts(site).filter((x) => x.kind === kind).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    <option value="none">No {kind}</option>
                  </select>
                </label>
              ))}
            </div>
          )}
          {!hit && !props.part && !props.post && !isCanvas && !isEmail && doc && !studio.hostPage && !(mode === "website" && siteSettingsOpen) && (() => {
            // Page settings (parity spec item 4, E17): Page | Style | Advanced, like every element.
            const setDoc = (patch: Partial<DesignDoc>) => commit({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, ...patch } : p)) });
            const setMeta = (patch: Partial<NonNullable<DesignDoc["meta"]>>) => {
              const m = { ...(doc.meta ?? {}), ...patch } as Record<string, unknown>;
              for (const k of Object.keys(m)) if (m[k] === undefined || m[k] === "" || m[k] === false) delete m[k];
              setDoc({ meta: Object.keys(m).length ? (m as DesignDoc["meta"]) : undefined });
            };
            return (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <h4 style={{ ...h4, flex: 1 }} data-testid="ds-page-settings">{isPage ? "This document" : "This page"}</h4>
                  {mode === "website" && !studio.onePage && <button type="button" style={smallBtn} data-testid="ds-site-settings-open" title="Site icon, business details for search, colors, fonts, buttons, layout and form fields for the whole website" onClick={() => setSiteSettingsOpen(true)}>Site settings</button>}
                </div>
                <PanelTabs tab={tab} setTab={setTab} first={isPage ? "Document" : "Page"} />
                {tab === "content" && (
                  <>
                    <label style={label}>{isPage ? "Title" : "Page name"}
                      <input style={field} value={doc.title} onChange={(e) => setDoc({ title: e.target.value })} />
                      {!isPage && <span data-testid="ds-page-name-hint" style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>This is the page's title: it shows in Pages and the menu. The search title below is what Google shows.</span>}
                    </label>
                    {!isPage && (
                      <>
                        {/* The New page screen's fields, still editable (approved mockup screen 6). */}
                        <PageSearchFields site={site} page={page} onChange={commit} pickImage={pickImage} />
                        {/* This page's own header and footer (New page > Header and footer), beating the rules in Brand & Layout. */}
                        {studioWeb && (["header", "footer"] as PartKind[]).map((kind) => {
                          const list = siteParts(site).filter((x) => x.kind === kind);
                          return (
                            <label key={kind} style={label}>{kind === "header" ? "Header" : "Footer"}
                              <select style={field} data-testid={`ds-page-${kind}`} value={doc.parts?.[kind] ?? ""} onChange={(e) => {
                                const v = e.target.value;
                                const pc = { ...(doc.parts ?? {}) };
                                if (v) pc[kind] = v; else delete pc[kind];
                                setDoc({ parts: pc.header || pc.footer ? pc : undefined });
                              }}>
                                <option value="">Whatever fits this page (the rules in Brand &amp; Layout)</option>
                                {list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                                <option value="none">No {kind}</option>
                              </select>
                            </label>
                          );
                        })}
                        {/* Search checklist (item 25, S5): pictures that still need words for search engines and screen readers. */}
                        {(() => {
                          const need = missingAlt(doc);
                          return (
                            <div data-testid="ds-alt-check" style={{ marginTop: 8, fontSize: 12 }}>
                              <strong>Picture words (alt text)</strong>
                              {need.length === 0 ? <p style={{ margin: "4px 0 0", color: "#166534" }}>Every picture on this page has words for search engines and screen readers.</p> : (
                                <>
                                  <p style={{ margin: "4px 0", color: "#B45309" }}>{need.length} {need.length === 1 ? "widget has a picture" : "widgets have pictures"} with no words. Click one, then fill in the picture words in its Content tab.</p>
                                  {need.map((n) => <button key={n.id} type="button" style={{ ...smallBtn, margin: "0 4px 4px 0" }} onClick={() => setSelected(n.id)}>{WIDGETS[n.type]?.label ?? n.type}</button>)}
                                </>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    )}
                    {isPage && (
                      <Group title="Every printed page" testId="ds-print-furniture">
                        {/* Page header, footer and numbers (item 18, D2): printed in the page margins, on every page. */}
                        <SlotEditor name="print-header" spec={{ type: "text", label: "Words at the top" }} value={doc.print?.header ?? ""} onChange={(v) => setDoc({ print: { ...doc.print, header: String(v ?? "") || undefined } })} />
                        <SlotEditor name="print-footer" spec={{ type: "text", label: "Words at the bottom" }} value={doc.print?.footer ?? ""} onChange={(v) => setDoc({ print: { ...doc.print, footer: String(v ?? "") || undefined } })} />
                        <Check label="Page numbers (Page 1 of 3)" testId="ds-print-numbers" checked={!!doc.print?.pageNumbers} onChange={(v) => setDoc({ print: { ...doc.print, pageNumbers: v || undefined } })} />
                        <span style={{ fontSize: 11, color: "#64748B" }}>They show when you press Print / Save as PDF.</span>
                      </Group>
                    )}
                    <Readouts weight={weight} weightTable={isPage} costs={costs} findings={findings} unknown={compiled?.unknown ?? []} onPick={setSelected} />
                    <p style={{ fontSize: 12, color: "#64748B" }}>Click anything on the page to change it. Right-click for Copy, Paste and Delete.</p>
                  </>
                )}
                {tab === "style" && (
                  <>
                    <Group title="Background">
                      <ColorPick label="Page background" value={doc.background} onChange={(v) => setDoc({ background: v })} />
                    </Group>
                    {!isPage && (
                      <Group title="Layout">
                        <NumberIn label="Content width (px), for boxed sections" value={doc.contentWidth} min={600} max={2400} placeholder="1200" onChange={(v) => setDoc({ contentWidth: v })} />
                      </Group>
                    )}
                  </>
                )}
                {tab === "advanced" && (
                  <>
                    <Group title="Search engines">
                      <label style={label}>Canonical address (the one address search engines should list)
                        <input style={field} value={doc.meta?.canonical ?? ""} placeholder="https://example.com/page/" onChange={(e) => setMeta({ canonical: e.target.value.trim() })} />
                      </label>
                      <label style={label}>Language (for example en, es, fr)
                        <input style={field} value={doc.meta?.lang ?? ""} placeholder={site.lang ?? "en"} onChange={(e) => setMeta({ lang: e.target.value.trim().slice(0, 12) })} />
                      </label>
                    </Group>
                    {/* RR-a1.3 (28 Nov 2026): a web page's seven page-weight rows, closed, one click deeper. All rows kept. */}
                    {!isPage && weight && (
                      <details data-testid="ds-speed-details" style={{ fontSize: 12 }}>
                        <summary style={{ cursor: "pointer", fontWeight: 700, padding: "6px 0" }}>{SPEED_DETAILS_TITLE}</summary>
                        <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 6px" }}>{SPEED_WORDS[weight.verdict]}. What this page weighs as published, before pictures.</p>
                        <WeightTable weight={weight} />
                      </details>
                    )}
                  </>
                )}
              </>
            );
          })()}
          {multi.length > 1 && (
            <MultiPanel count={multi.length} canvas={isCanvas}
              grouped={isCanvas && !!doc && (() => { const g = framesOf(doc).filter((i) => multi.includes(i.id)).map((i) => i.frame.group); return !!g[0] && g.every((x) => x === g[0]); })()}
              onDelete={doDeleteMany} onDuplicate={doDuplicateMany} onClose={() => { setSelected(null); setMulti([]); }}
              onAlign={doAlignMany} onSpread={doSpreadMany}
              onGroup={(on) => commit(groupFrames(site, page, multi, on ? `g-${multi[0]}` : null))}
              onLock={(on) => commit(setFrames(site, page, Object.fromEntries(multi.map((id) => [id, { lock: on || undefined }]))))}
              onAlignPage={(v) => commit(setStyleMany(site, page, multi, styleDevice, { alignSelf: v }))}
              onTidy={isCanvas && toolOn(studioId, "canvas-page") && doc ? (how) => { const items = multi.map((id) => framesOf(doc).find((i) => i.id === id)).filter((i): i is NonNullable<typeof i> => !!i); commit(setFrames(site, page, tidyFrames(items, how))); } : undefined}
              extra={mode === "logo" && toolOn(studioId, "logo-tools") && multi.every((id) => findInSite(site, page, id)?.widget?.type === "shape")
                ? <CombineShapesPanel site={site} page={page} ids={multi} commit={commit} select={(id) => { setMulti([]); setSelected(id); }} toast={(t) => setToast(t)} /> : undefined} />
          )}
          {hit && multi.length < 2 && (() => {
            // D-BUILDER-PANEL-TABS: Content | Style | Advanced for every widget, column and section (the old single "Look" panel is gone).
            const nodeId = hit.kind === "widget" ? hit.widget!.id : hit.kind === "column" ? hit.column!.id : hit.section.id;
            const nodeStyle: StyleSet | undefined = hit.kind === "widget" ? hit.widget!.style : hit.kind === "column" ? hit.column!.style : hit.section.style;
            // Normal | Hover (item 9): the Hover tab edits style.hover, all screens.
            // What this studio can store and print (Documents: only what reaches the customer's page and the PDF).
            const offer = styleOffer(mode);
            const hovering = tab === "style" && styleState === "hover" && !isEmail && !isCanvas && offer.hover;
            const slotKey = hovering ? "hover" : styleDevice;
            const st = (nodeStyle?.[slotKey] ?? {}) as StyleProps;
            const set = (patch: Partial<StyleProps>) => commit(setStyle(site, page, nodeId, slotKey, patch));
            const fonts = { heading: kit.fonts.heading, body: kit.fonts.body };
            const web = !isEmail && !isCanvas;
            const structures = isEmail ? EMAIL_STRUCTURES : STRUCTURES;
            // The device switch is pinned at the top of the panel (item 13): it does not scroll away. Choosing a
            // device also shows the page at that width, as the top bar's Desktop / Tablet / Phone do.
            const deviceSwitch = !isCanvas && !isEmail && !hovering && (
              <div style={{ position: "sticky", top: 0, zIndex: 3, background: "#fff", padding: "6px 0", display: "grid", gap: 6 }}>
                <div role="group" aria-label="Device for the look" data-testid="ds-device-switch" style={{ display: "flex", gap: 4 }}>
                  {(["base", "tablet", "phone"] as const).map((d) => <button key={d} type="button" aria-pressed={styleDevice === d} style={{ ...smallBtn, flex: 1, background: styleDevice === d ? "#E0F2FE" : "#fff" }} onClick={() => { setStyleDevice(d); setDevice(d === "base" ? "desktop" : d); }}>{d === "base" ? "All screens" : d === "tablet" ? "Tablet" : "Phone"}</button>)}
                </div>
                <DeviceOverrides style={nodeStyle} device={styleDevice} onReset={(dev, key) => commit(setStyle(site, page, nodeId, dev, { [key]: undefined } as Partial<StyleProps>))} />
              </div>
            );
            const w = hit.kind === "widget" ? hit.widget! : null;
            // Documents: only what the saved proposal keeps (documents/bridge.ts DOCUMENT_UNSTORED).
            const def = w ? (mode === "document" && WIDGETS[w.type] ? documentDef(WIDGETS[w.type]) : WIDGETS[w.type]) : null;
            return (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 6 }}>
                  <strong style={{ flex: 1 }} data-testid="ds-panel-title">{w ? (w.type === "group" ? "Container" : def?.titleOf?.(w) ?? def?.label ?? w.type) : hit.kind === "column" ? "Column" : `Section${hit.region !== "page" ? ` (site ${hit.region})` : ""}`}</strong>
                  {/* Always in sight, as on the handle: Duplicate and Delete (trash). */}
                  {hit.kind !== "column" && <button type="button" style={iconBtn} title="Duplicate (Ctrl+D)" aria-label="Duplicate" data-testid="ds-panel-duplicate" onClick={() => doDuplicate(nodeId)}><IconDup /></button>}
                  <button type="button" style={{ ...iconBtn, color: "#B91C1C" }} title="Delete (Del)" aria-label="Delete" data-testid="ds-panel-delete" data-tour="ds-panel-delete" onClick={() => doDelete(nodeId)}><IconTrash /></button>
                  <button type="button" style={iconBtn} title="Close (Esc)" aria-label="Close" onClick={() => setSelected(null)}>✕</button>
                </div>
                {!isCanvas && <Breadcrumb hit={hit} onPick={(id) => { setSelected(id); }} />}
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap", margin: "8px 0" }}>
                  <button type="button" style={smallBtn} onClick={() => commit(moveNode(site, page, nodeId, -1))}>{isCanvas ? "Send back" : "Move up"}</button>
                  <button type="button" style={smallBtn} onClick={() => commit(moveNode(site, page, nodeId, 1))}>{isCanvas ? "Bring forward" : "Move down"}</button>
                </div>
                <PanelTabs tab={tab} setTab={setTab} />

                {/* ── Content ── */}
                {tab === "content" && w && props.widgetContent && (() => {
                  const own = props.widgetContent(w, (next) => commit(replaceWidget(site, page, w.id, next)));
                  return own ? <div data-testid="ds-host-content">{own}</div> : null;
                })()}
                {tab === "content" && w && (
                  !def ? <p>This widget type is not known to the builder.</p> : (
                    <>
                      {isCanvas && (
                        <Group title="Position and size">
                          <FrameFields w={w} onFrame={(patch) => commit(setFrame(site, page, w.id, patch))} page={doc ? { width: canvasBoxOf(doc).width, height: canvasBoxOf(doc).height } : undefined} onArrange={(how) => commit(arrangeWidget(site, page, w.id, how))} flip={toolOn(studioId, "flip-any") && w.type !== "image" && w.type !== "frame"} />
                        </Group>
                      )}
                      {w.type === "posts" && mode === "website" && props.studio !== "landing" && (
                        // A Posts widget: IDA's guided setup, or every setting (the 14 panels). Approved 12 Nov 2026.
                        // Not on a landing page (26 Nov 2026 port): it has no blog, so its cards are the author's own.
                        <div role="group" aria-label="How to set up these posts" data-testid="posts-guide-switch" style={{ display: "flex", gap: 4, margin: "4px 0 8px" }}>
                          <button type="button" data-testid="posts-guide-open" aria-pressed={guideFor === w.id} style={{ ...smallBtn, flex: 1, fontWeight: 700, background: guideFor === w.id ? "#EDE4FF" : "#fff" }} onClick={() => { setGuideFor(w.id); setTab("content"); }}>Set up with IDA</button>
                          <button type="button" data-testid="posts-guide-all" aria-pressed={guideFor !== w.id} style={{ ...smallBtn, flex: 1, background: guideFor !== w.id ? "#E0F2FE" : "#fff" }} onClick={() => { setGuideFor(null); setGuidePreview({ focus: null, categories: [] }); }}>All settings</button>
                        </div>
                      )}
                      {w.type === "posts" && mode === "website" && guideFor === w.id && doc && (
                        <PostsGuide key={w.id}
                          options={Object.fromEntries(Object.entries(def.options ?? {}).map(([k, o]) => [k, w.options?.[k] !== undefined ? w.options[k] : o.default]))}
                          setOptions={(patch) => commit(Object.entries(patch).reduce((s2, [k, v]) => setOption(s2, page, w.id, k, v), site))}
                          host={props.postsGuide ?? null}
                          page={{ title: doc.title, slug: String(doc.meta?.slug ?? "") }}
                          onPage={(name, slug) => {
                            // The page is the blog page: its name, its address (links follow), and the widget filled from the blog's posts.
                            let s2 = renamePage(site, page, name, false);
                            s2 = setAddress(s2, page, slug);
                            s2 = setSlot(s2, page, w.id, "source", `landing:${slug}`);
                            commit(addBlogToMenu(s2, page, w.id));
                          }}
                          onPreview={setGuidePreview}
                          writeHeading={async (prompt) => {
                            try {
                              const r = await runAsk(askGates.write, () => askSource.write(prompt, null));
                              return r.ok ? { ok: true as const, value: r.value } : { ok: false as const, why: r.why };
                            } catch (e) { return { ok: false as const, why: aiWriterMessage(e) }; }
                          }}
                          onAllSettings={() => { setGuideFor(null); setGuidePreview({ focus: null, categories: [] }); }} />
                      )}
                      {!(w.type === "posts" && guideFor === w.id) && Object.keys(def.slots).length > 0 && (
                        <Group title="Content" testId="ds-content-slots">
                          {/* Tabs (G10): what each tab holds. Widgets: each tab is a Container (Elementor's Nested Tabs); words: rich text. */}
                          {(w.type === "tabs" || (w.type === "carousel" && (STUDIO_OFFERED_WIDGETS || holdsWidgets(w)))) && (() => {
                            // The same switch for a Carousel's slides (Elementor's nested Carousel, 26 Nov 2026).
                            const tabs = w.type === "tabs";
                            const one = tabs ? "tab" : "slide";
                            const tid = tabs ? "ds-tabs-hold" : "ds-slides-hold";
                            return (
                            <div data-testid={tid} style={{ display: "grid", gap: 4 }}>
                              <span style={label}>Each {one} holds</span>
                              <div role="group" aria-label={`Each ${one} holds`} style={{ display: "flex", gap: 4 }}>
                                {([["widgets", "Widgets"], ["words", tabs ? "Words only" : "A picture and words"]] as const).map(([v, l]) => {
                                  const on = (v === "widgets") === holdsWidgets(w);
                                  return <button key={v} type="button" aria-pressed={on} data-testid={`${tid}-${v}`} style={{ ...smallBtn, flex: 1, ...(on ? { background: "#1E293B", color: "#fff", borderColor: "#1E293B" } : {}) }}
                                    onClick={() => { if (on) return; const r = setPanelsHold(site, page, w.id, v); commit(r.site); if (r.lost) setMessage(`${r.lost} widget${r.lost === 1 ? "" : "s"} in the ${one}s could not become words and ${r.lost === 1 ? "was" : "were"} taken out. Undo brings ${r.lost === 1 ? "it" : "them"} back.`); }}>{l}</button>;
                                })}
                              </div>
                              <span style={{ fontSize: 11, color: "#64748B" }}>{tabs ? (holdsWidgets(w)
                                ? "Each tab is a Container: click a tab's title on the page to show it, then drag widgets into it (or select it and click a widget on the left). Add, rename, move and remove tabs in the list below; a tab's widgets go with it."
                                : "Each tab's panel is words. Widgets puts each tab's words in a Text widget inside its own Container, so you can add any widget to a tab.")
                                : (holdsWidgets(w)
                                ? "Each slide is a Container: drag widgets into a slide on the page (or select the slide and click a widget on the left). Add, name, move and remove slides in the list below; a slide's widgets go with it."
                                : "Each slide is a picture, a title and words. Widgets turns each slide into a Container holding them, so you can add any widget to a slide.")}</span>
                            </div>
                            );
                          })()}
                          {/* A Proposal part's `kind` is what it IS (Totals, Signature), never a box to type in (18 Nov 2026: it showed "Kind: totals"). */}
                          {Object.entries(def.slots).filter(([k, sp]) => !(w.type === "proposal-block" && k === "kind") && slotShown(w, def, sp)).map(([k, raw]) => {
                            // The Posts block's Fill from is the Query picker (approved mockup 17 Nov 2026): in Query once it has a look, here before.
                            // A Pay button's price is picked from the shop (Pick from my shop, below), never typed.
                            if (w.type === "pay-button" && (k === "price" || k === "api")) return null;
                            // An inbox draws no icon on a button, so Book now's Icon is not offered in an email (a control works where it is shown).
                            if (w.type === "book-now" && k === "icon" && isEmail) return null;
                            // A landing page has no blog: its Posts are the cards its author adds in the list (26 Nov 2026 port).
                            if (w.type === "posts" && props.studio === "landing" && k === "source") return (
                              <span key={`${w.id}-landing-posts`} data-testid="ds-landing-posts-note" style={{ fontSize: 11, color: "#64748B" }}>A landing page stands on its own, so it has no posts of its own: add each card in the list above (title, summary, picture, address and category). The filter bar shows when the cards have two or more categories.</span>
                            );
                            if (w.type === "posts" && mode === "website" && k === "source") return w.options?.post_skin ? null : (
                              <PostsQueryPicker key={`${w.id}-query`} source={String(w.content.source ?? "")} options={{ ...(w.options ?? {}) }} data={props.postsGuide?.query ?? null}
                                onChange={(src, o) => commit(Object.entries(o).reduce((s2, [ok, ov]) => setOption(s2, page, w.id, ok, ov), setSlot(site, page, w.id, "source", src)))} />
                            );
                            // The Posts carousel fills from the same Query picker on a website; a landing page has no posts, so its cards are the author's own.
                            if (w.type === "posts-carousel" && k === "source") return props.studio !== "landing" && props.postsGuide?.query ? (
                              <PostsQueryPicker key={`${w.id}-query`} source={String(w.content.source ?? "")} options={{ ...(w.options ?? {}) }} data={props.postsGuide.query}
                                onChange={(src, o) => commit(Object.entries(o).reduce((s2, [ok, ov]) => setOption(s2, page, w.id, ok, ov), setSlot(site, page, w.id, "source", src)))} />
                            ) : null;
                            // A Custom field's Field offers only what works here, and a pick brings the business's own value with it.
                            if (w.type === "custom-field" && k === "field") return (
                              <CustomFieldPicker key={`${w.id}-field`} w={w} mode={mode} onPick={(f, v) => commit(setSlot(setSlot(site, page, w.id, "field", f), page, w.id, "value", v))} />
                            );
                            // A tab that holds widgets has no words box of its own (its Container holds them); a slide that holds widgets keeps only its name.
                            const spec = w.type === "tabs" && k === "items" && holdsWidgets(w) && raw.item ? { ...raw, item: Object.fromEntries(Object.entries(raw.item).filter(([f]) => f !== "body")) }
                              : w.type === "posts-carousel" && k === "posts" ? { ...raw, label: postsCarouselCardsLabel(props.studio) }
                              : w.type === "carousel" && k === "slides" && holdsWidgets(w) && raw.item ? { ...raw, item: { title: { ...raw.item.title, label: "Slide name (for you; not shown)" } } } : raw;
                            return (
                            <SlotEditor key={`${w.id}-${k}`} name={`${w.id}-${k}`} spec={spec} value={w.content[k] ?? null} pickImage={pickImage} tags={isEmail}
                              onChange={(v: SlotValue) => commit(setSlot(site, page, w.id, k, v))}
                              assist={isEmail && props.textAssist ? (value, onChange, rich) => props.textAssist!({ kind: "text", value, rich, onChange }) : undefined} />
                            );
                          })}
                          <OfferedExtras w={w} mode={mode} onSlot={(k, v) => commit(setSlot(site, page, w.id, k, v))} onSlots={(patch) => commit(Object.entries(patch).reduce((s2, [k, v]) => setSlot(s2, page, w.id, k, v), site))} say={setMessage} />
                        </Group>
                      )}
                      {def.options && !(w.type === "posts" && guideFor === w.id) && (() => {
                        // The widget's own options, grouped as the definition says (Button: Button, Icon), each
                        // responsive one with its own tablet and phone value (item 13).
                        // A tool's controls show only where the studio has that tool (design/tools.ts), and only while they apply (`when`);
                        // a control with a condition shows only while it holds (the plugin's own: Excerpt length only with Excerpt on).
                        const shownVal = (k: string) => { const v = w.options?.[k]; return v !== undefined ? v : def.options?.[k]?.default ?? ""; };
                        // An option the definition puts under a tab (OptionSpec.tab: Style or Advanced) is drawn there, not here.
                        const entries = Object.entries(def.options).filter(([, o]) => !o.tab && (!o.modes || o.modes.includes(mode)) && toolOn(studioId, o.tool) && optionShown(w, def, o)).filter(([, o]) => !o.showIf || o.showIf(shownVal));
                        const sections = [...new Set(entries.map(([, o]) => o.section ?? ""))];
                        const responsive = web && entries.some(([, o]) => o.responsive);
                        const dev = styleDevice;
                        const field1 = (k: string, o: (typeof entries)[number][1]) => {
                          const key = o.responsive && dev !== "base" ? `${k}@${dev}` : k;
                          const own = w.options?.[key];
                          const v = own !== undefined && own !== "" ? own : (key !== k ? w.options?.[k] : undefined) ?? o.default;
                          const put = (x: string | number | boolean) => commit(setOption(site, page, w.id, key, x));
                          const dot = o.responsive && (["tablet", "phone"] as const).some((d) => w.options?.[`${k}@${d}`] !== undefined && w.options?.[`${k}@${d}`] !== "")
                            ? <span title="Has its own value on a smaller screen" aria-label="changed for smaller screens" style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#F59E0B", marginLeft: 4 }} /> : null;
                          const reset = key !== k && own !== undefined && own !== "" ? <button type="button" style={{ ...smallBtn, padding: "0 5px", fontSize: 10, marginLeft: 6 }} onClick={() => put("")}>Reset</button> : null;
                          const lbl = <span>{o.label}{key !== k ? ` (${dev === "tablet" ? "tablet" : "phone"})` : ""}{dot}{reset}</span>;
                          const one = (() => {
                            if (o.type === "color") return <ColorPick key={k} label={o.label} value={typeof v === "string" && v ? v : undefined} onChange={(c) => put(c ?? "")} />;
                            if (o.type === "select") return <label key={k} style={label}>{lbl}<select style={field} value={String(v)} onChange={(e) => put(e.target.value)}>{o.choices!.filter((c) => toolOn(studioId, c.tool) || String(v) === c.value).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>;
                            if (o.type === "bool") return <label key={k} style={{ ...label, display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={v === true || v === "yes"} onChange={(e) => put(e.target.checked)} />{lbl}</label>;
                            if (o.type === "number") return <label key={k} style={label}>{lbl}<input type="number" style={field} min={o.min} max={o.max} value={Number(v)} onChange={(e) => put(Number(e.target.value))} /></label>;
                            return <label key={k} style={label}>{lbl}<input style={field} value={String(v)} onChange={(e) => put(e.target.value)} /></label>;
                          })();
                          if (!o.heading && !o.help) return one;
                          // The plugin's small headings ("Stat 1") and a one-line help under a field.
                          return (
                            <div key={k} style={{ display: "grid", gap: 4 }} data-option={k}>
                              {o.heading && <strong style={{ fontSize: 12, color: "#0F1F2A", marginTop: 4 }}>{o.heading}</strong>}
                              {one}
                              {o.help && <span style={{ fontSize: 11, color: "#64748B" }}>{o.help}</span>}
                            </div>
                          );
                        };
                        // Many panels (the Posts widget's 14): the first open, the rest one click away.
                        return sections.map((sec, si) => (
                          <Group key={sec || "own"} open={sections.length <= 4 || si === 0} title={sec || (w.type === "group" ? "Container layout" : def.label)} testId={sec ? `ds-options-${sec.toLowerCase()}` : "ds-options"}>
                            {!sec && responsive && (
                              <div role="group" aria-label="Screen for these settings" data-testid="ds-options-device" style={{ display: "flex", gap: 4 }}>
                                {(["base", "tablet", "phone"] as const).map((d) => <button key={d} type="button" aria-pressed={dev === d} style={{ ...smallBtn, flex: 1, background: dev === d ? "#E0F2FE" : "#fff" }} onClick={() => { setStyleDevice(d); setDevice(d === "base" ? "desktop" : d); }}>{d === "base" ? "All screens" : d === "tablet" ? "Tablet" : "Phone"}</button>)}
                              </div>
                            )}
                            {w.type === "posts" && mode === "website" && props.studio !== "landing" && sec === "Query" && (
                              <PostsQueryPicker source={String(w.content.source ?? "")} options={Object.fromEntries(Object.entries(def.options ?? {}).map(([ok, o]) => [ok, w.options?.[ok] !== undefined ? w.options[ok] : o.default]))} data={props.postsGuide?.query ?? null}
                                onChange={(src, o) => commit(Object.entries(o).reduce((s2, [ok, ov]) => setOption(s2, page, w.id, ok, ov), setSlot(site, page, w.id, "source", src)))} />
                            )}
                            {entries.filter(([k, o]) => (o.section ?? "") === sec && !(w.type === "posts" && mode === "website" && /^query_/.test(k))).map(([k, o]) => field1(k, o))}
                            {/* Documents: a Heading's size is a number (px) with Small to Extra large beside it, the same value as Style > Typography > Size (18 Nov 2026). */}
                            {!sec && mode === "document" && w.type === "heading" && (
                              <SizeWithPresets value={w.style?.base?.fontSize} onChange={(v) => commit(setStyle(site, page, w.id, "base", { fontSize: v, fontSizeUnit: undefined }))} />
                            )}
                            {!sec && w.type === "group" && <span style={{ fontSize: 11, color: "#64748B" }}>A Container is a box that holds other widgets. Drag widgets into it on the page, or select it and click a widget on the left; then set them side by side, stacked or in a grid here.</span>}
                          </Group>
                        ));
                      })()}
                      {/* Canvas parity (16 Nov 2026): the Graphic library, the Text combinations, a Table's Paste and Merge, a Chart's Paste. */}
                      {isCanvas && ["graphic", "text-combo", "table", "chart"].includes(w.type) && (
                        <Group title={w.type === "graphic" ? "Graphic" : w.type === "text-combo" ? "Combination" : w.type === "table" ? "Paste and merge" : "From a spreadsheet"} testId={`ds-extras-${w.type}`}>
                          <CanvasWidgetExtras w={w}
                            setOptions={(patch) => commit(Object.entries(patch).reduce((s2, [k, v]) => setOption(s2, page, w.id, k, v), site))}
                            setContent={(content, options) => commit(replaceWidget(site, page, w.id, { ...w, content, ...(options ? { options: { ...(w.options ?? {}), ...options } } : {}) }))} />
                        </Group>
                      )}
                      {/* The Template and Your designs widgets (Canvas parity 16 Nov 2026): pick in the right panel. */}
                      {isCanvas && w.type === "template" && doc && (
                        <Group title="Template" testId="ds-extras-template">
                          <TemplateWidgetPanel api={lumen} kit={kit} business={site.name} mode={mode} size={doc.size}
                            onLoad={(tpl, how) => { const r = loadTemplateInto(site, page, tpl, how, w.id, MAX_CANVAS_PAGES); commit(r.site); setPage(r.page); setSelected(null); setMulti([]); setToast({ text: how === "add" ? "The template is a new page after this one. Each part is its own widget." : "The template is on this page. Each part is its own widget.", undo: true }); }} />
                        </Group>
                      )}
                      {isCanvas && w.type === "your-designs" && (
                        <Group title="Design" testId="ds-extras-your-designs">
                          <YourDesignsPanel api={lumen} kit={kit} currentId={accountId.current}
                            onAdd={(other, name) => { const r = addDesignPages(site, other, w.id, page, MAX_CANVAS_PAGES); commit(r.site); setSelected(null); setMulti([]); setToast({ text: r.added ? `${r.added} page${r.added === 1 ? "" : "s"} from ${name} added at the end.` : `This design already has ${MAX_CANVAS_PAGES} pages.`, undo: true }); }} />
                        </Group>
                      )}
                      {/* The Drawing (Canvas parity 16 Nov 2026): Draw on the page, or move it; clear it. */}
                      {isCanvas && w.type === "drawing" && (
                        <Group title="On the page" testId="ds-drawing-mode">
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            <button type="button" style={{ ...smallBtn, background: drawOn ? "#EDE4FF" : "#fff" }} aria-pressed={drawOn} data-testid="ds-drawing-draw" onClick={() => setDrawOn(true)}>Draw</button>
                            <button type="button" style={{ ...smallBtn, background: !drawOn ? "#E0F2FE" : "#fff" }} aria-pressed={!drawOn} data-testid="ds-drawing-move" onClick={() => setDrawOn(false)}>Move or resize it</button>
                            <button type="button" style={{ ...smallBtn, color: "#B91C1C" }} data-testid="ds-drawing-clear" disabled={!strokesOf(w).length} onClick={() => { commit(setSlot(site, page, w.id, "strokes", [] as unknown as SlotValue)); setToast({ text: "Drawing cleared.", undo: true }); }}>Clear the drawing</button>
                          </div>
                          <span style={{ fontSize: 11, color: "#64748B" }}>Draw on the page inside the dashed box while this is selected. Hold Shift for a straight line. Undo takes back the last line.</span>
                        </Group>
                      )}
                      {/* Ask IDA to rewrite, Shorter, Friendlier (Canvas parity 16 Nov 2026, the approved mockup's Heading and Text Content). */}
                      {isCanvas && textSlotOf(w.type) && toolOn(studioId, "canvas-page") && (
                        <Group title="Ask IDA" testId="ds-text-assist">
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            {([["Ask IDA to rewrite", "Rewrite these words a better way. Keep what they say."], ["Shorter", "Say the same thing in fewer words."], ["Friendlier", "Say the same thing in a warmer, friendlier way."]] as const).map(([l, pr]) => (
                              <button key={l} type="button" data-testid={`ds-rewrite-${l === "Shorter" ? "shorter" : l === "Friendlier" ? "friendlier" : "rewrite"}`} style={{ ...smallBtn, borderColor: "#8B3DFF", color: "#5B21B6" }} disabled={rewrite?.id === w.id && rewrite.busy} onClick={() => void rewriteWords(w, pr)}>{l}</button>
                            ))}
                          </div>
                          {rewrite?.id === w.id && rewrite.busy && <span style={{ fontSize: 12, color: "#475569" }}>IDA is writing…</span>}
                          {rewrite?.id === w.id && rewrite.why && <span style={{ fontSize: 12, color: "#B91C1C" }}>{rewrite.why}</span>}
                          {rewrite?.id === w.id && rewrite.list.length > 0 && (
                            <div style={{ display: "grid", gap: 4 }} data-testid="ds-rewrite-options">
                              <span style={{ fontSize: 11, color: "#64748B" }}>Click one to use it (Undo puts yours back):</span>
                              {rewrite.list.map((t, i) => (
                                <button key={i} type="button" style={{ ...smallBtn, textAlign: "left", whiteSpace: "normal" }} onClick={() => { const r = applyWords(site, page, w.id, t, mode, addHere); if (r.id) { commit(r.site); setRewrite(null); setToast({ text: "IDA's words are in.", undo: true }); } }}>{t}</button>
                              ))}
                            </div>
                          )}
                          <span style={{ fontSize: 11, color: "#64748B" }}>Each uses your AI and agent usage.</span>
                        </Group>
                      )}
                      {/* Change it with AI > Pull the subject out (Canvas parity 16 Nov 2026): the cut-out as its own Image over this one. */}
                      {isCanvas && w.type === "image" && toolOn(studioId, "remove-background") && toolOn(studioId, "canvas-page") && (
                        <Group title="Change it with AI" testId="ds-change-with-ai">
                          <RemoveBackgroundField subject image={(w.content.image && typeof w.content.image === "object" && !Array.isArray(w.content.image) ? w.content.image : null) as ImageValue | null}
                            allowed={gate.allows(REMOVE_BACKGROUND.feature, "spend")} lockedNeeds={gate.locked(REMOVE_BACKGROUND.feature) ? gate.needs(REMOVE_BACKGROUND.feature) : null}
                            post={lumen.post} onDone={(img) => {
                              const r = duplicateNode(site, page, w.id);
                              let s2 = setSlot(r.site, page, r.id, "image", img as unknown as SlotValue);
                              if (w.frame) s2 = setFrame(s2, page, r.id, { ...w.frame });
                              commit(s2); setSelected(r.id);
                              setToast({ text: "The subject is its own Image now, over the first one.", undo: true });
                            }} />
                        </Group>
                      )}
                      {/* Remove background (11 Nov 2026 port): a picture from the Media Library, made again without its background. */}
                      {(w.type === "image" || w.type === "frame") && toolOn(studioId, "remove-background") && (
                        <Group title="Remove background" testId="ds-options-remove-background">
                          <RemoveBackgroundField image={(w.content.image && typeof w.content.image === "object" && !Array.isArray(w.content.image) ? w.content.image : null) as ImageValue | null}
                            allowed={gate.allows(REMOVE_BACKGROUND.feature, "spend")} lockedNeeds={gate.locked(REMOVE_BACKGROUND.feature) ? gate.needs(REMOVE_BACKGROUND.feature) : null}
                            post={lumen.post} onDone={(img) => commit(setSlot(site, page, w.id, "image", img as unknown as SlotValue))} />
                        </Group>
                      )}
                      {/* Media Studio (approved mockup, 16 Nov 2026): Trace into clean shapes and Change it with AI on a picture. */}
                      {w.type === "image" && (toolOn(studioId, "trace") || toolOn(studioId, "image-ai-change")) && (
                        <ImageLogoTools site={site} page={page} w={w} commit={commit} toast={(t) => setToast(t)} post={lumen.post}
                          showTrace={toolOn(studioId, "trace")} showAi={toolOn(studioId, "image-ai-change")}
                          aiAllowed={gate.allows(CHANGE_WITH_AI.feature, "spend")} aiLockedNeeds={gate.locked(CHANGE_WITH_AI.feature) ? gate.needs(CHANGE_WITH_AI.feature) : null} />
                      )}
                      {/* Shape > Outline: Outline to shape; a combined shape: Break apart. */}
                      {w.type === "shape" && toolOn(studioId, "logo-tools") && (
                        <Group title="Outline to shape" testId="ds-options-outline-to-shape">
                          <ShapeLogoTools site={site} page={page} w={w} commit={commit} select={(id) => setSelected(id)} toast={(t) => setToast(t)} />
                        </Group>
                      )}
                      {/* The Logo template widget: pick a template, start from your name, yours. */}
                      {w.type === "logo-template" && doc && (
                        <LogoTemplateContent site={site} page={page} doc={{ ...doc, theme: site.theme }} kit={kit} commit={commit} toast={(t) => setToast(t)} yours={logoYours} />
                      )}
                    </>
                  )
                )}
                {tab === "content" && hit.kind === "section" && (() => {
                  const s = hit.section;
                  const spans = s.columns.map((c) => c.span ?? 1);
                  const one = s.columns.length === 1 ? s.columns[0] : null;
                  return (
                    <>
                      <Group title="Structure" testId="ds-section-structure">
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
                          {structures.map((x) => {
                            const on = x.spans.length === spans.length && x.spans.every((v, i) => v / x.spans[0] === spans[i] / spans[0]);
                            return (
                              <button key={x.label} type="button" title={x.label} aria-label={x.label} aria-pressed={on}
                                onClick={() => commit(setStructure(site, page, s.id, x.spans))}
                                style={{ display: "flex", gap: 2, height: 30, padding: 3, border: `1px solid ${on ? "#2563EB" : "#CBD5E1"}`, borderRadius: 4, background: "#fff", cursor: "pointer" }}>
                                {x.spans.map((v, i) => <span key={i} style={{ flex: v, background: on ? "#93C5FD" : "#CBD5E1", borderRadius: 2 }} />)}
                              </button>
                            );
                          })}
                        </div>
                        <span style={{ fontSize: 11, color: "#64748B" }}>Fewer columns: the widgets of the ones taken away move into the last column.</span>
                        {!isEmail && <button type="button" style={{ ...smallBtn, justifySelf: "start" }} onClick={() => commit(addColumn(site, page, s.id))}>+ Add a column</button>}
                      </Group>
                      <Group title="Layout">
                        <label style={label}>Content width<select style={field} value={s.width ?? "contained"} onChange={(e) => commit(patchSection(site, page, s.id, { width: e.target.value === "contained" ? undefined : e.target.value as "full" | "narrow" }))}><option value="contained">Boxed (contained)</option><option value="narrow">Narrow (reading)</option><option value="full">Full width (edge to edge)</option></select></label>
                        {!isEmail && !s.flex && <label style={label}>Columns in a row (0 = all in one row)<input type="number" min={0} max={6} style={field} value={s.perRow ?? 0} onChange={(e) => commit(patchSection(site, page, s.id, { perRow: Number(e.target.value) || undefined }))} /></label>}
                        {/* G15 (12 Nov 2026): a header's logo, menu and button stay in one row on a phone. */}
                        {!isEmail && !isPage && !isCanvas && s.columns.length > 1 && (
                          <label style={label}>On a phone
                            <select style={field} data-testid="ds-section-phone" value={s.phoneLayout === "fit" ? "fit" : String(Math.max(1, Math.min(4, s.perRowPhone ?? 1)))}
                              onChange={(e) => commit(patchSection(site, page, s.id, e.target.value === "fit" ? { phoneLayout: "fit" } : { phoneLayout: undefined, perRowPhone: Number(e.target.value) > 1 ? Number(e.target.value) : undefined }))}>
                              <option value="1">Stack the columns (one per row)</option>
                              <option value="2">2 columns per row</option>
                              <option value="3">3 columns per row</option>
                              <option value="4">4 columns per row</option>
                              <option value="fit">Keep them in one row (first and last as wide as what they hold)</option>
                            </select>
                          </label>
                        )}
                      </Group>
                      {s.columns.length > 1 && (
                        <Group title="Container: the columns" testId="ds-section-flex">
                          <FlexFields value={s.flex} what="the columns" onChange={(p) => commit(setFlex(site, page, s.id, p))} />
                        </Group>
                      )}
                      {one && (
                        <Group title="Container: the widgets" testId="ds-column-flex">
                          <FlexFields value={one.flex} what="the widgets in this section" onChange={(p) => commit(setFlex(site, page, one.id, p))} />
                        </Group>
                      )}
                      <Group title="Section" open={false}>
                        <label style={label}>Name (only you see it)<input style={field} value={s.label ?? ""} onChange={(e) => commit(patchSection(site, page, s.id, { label: e.target.value || undefined }))} /></label>
                        <Check label="Use the theme's other scheme (a dark band on a light page)" checked={!!s.invert} onChange={(v) => commit(patchSection(site, page, s.id, { invert: v || undefined }))} />
                        {!isEmail && <label style={label}>Anchor name (for menu links)<input style={field} value={s.anchor ?? ""} onChange={(e) => commit(patchSection(site, page, s.id, { anchor: e.target.value || undefined }))} /></label>}
                      </Group>
                    </>
                  );
                })()}
                {tab === "content" && hit.kind === "column" && (
                  <>
                    <Group title="Layout">
                      <NumberIn label="Share of the row (1-12)" value={hit.column!.span} min={1} max={12} onChange={(v) => commit(patchColumn(site, page, hit.column!.id, { span: v }))} />
                    </Group>
                    <Group title="Container: the widgets" testId="ds-column-flex">
                      <FlexFields value={hit.column!.flex} what="the widgets in this column" onChange={(p) => commit(setFlex(site, page, hit.column!.id, p))} />
                    </Group>
                  </>
                )}

                {/* ── Style ── */}
                {tab === "style" && web && offer.hover && <StateTabs value={styleState} onChange={setStyleState} />}
                {tab === "style" && hovering && (
                  <>
                    <Group title="Colors (hover)" testId="ds-hover-colors">
                      <ColorPick label="Text color" value={st.color} onChange={(v) => set({ color: v })} />
                      <BackgroundFields st={st} set={set} />
                    </Group>
                    <Group title="Border and shadow (hover)" open={false}>
                      <BorderFields st={st} set={set} />
                      <ShadowFields st={st} set={set} />
                    </Group>
                    <Group title="Effects (hover)" open={false}>
                      <EffectsFields st={st} set={set} filters={!!w && FILTER_TYPES.has(w.type)} />
                      <TransformFields st={st} set={set} />
                    </Group>
                    <Group title="Animation" testId="ds-hover-animation">
                      <HoverExtras style={nodeStyle} onChange={(p) => commit(setStyleMeta(site, page, nodeId, p))} />
                    </Group>
                    {/* Spinning gradient border (15 Nov 2026, getida.ai's product cards): websites only. */}
                    {web && (
                      <Group title="Spinning gradient border" testId="ds-hover-spin">
                        <HoverSpinFields style={nodeStyle} onChange={(v) => commit(setStyleMeta(site, page, nodeId, { hoverSpin: v }))} />
                      </Group>
                    )}
                  </>
                )}
                {tab === "style" && !hovering && (
                  <>
                    {deviceSwitch}
                    {w && def && <TabOptions w={w} def={def} mode={mode} studio={studioId} tab="style" onPut={(k, v) => commit(setOption(site, page, w.id, k, v))} />}
                    {w?.type === "logo-template" && <LogoTemplateStyles site={site} page={page} commit={commit} toast={(t) => setToast(t)} />}
                    {/* Documents: a section or a column has no Typography (Elementor's container has none, and the stored section cannot carry it). */}
                    {(hit.kind !== "widget" ? offer.hover : (w && !NO_TYPE.has(w.type))) && (
                      <Group title="Typography" testId="ds-style-typography">
                        <Typography st={st} set={set} fonts={fonts} canvas={isCanvas} logoFonts={mode === "logo"} offer={offer} />
                      </Group>
                    )}
                    {/* Documents: a column's look reaches neither the customer's page nor the PDF, so it is not offered there. */}
                    {(offer.hover || hit.kind !== "column") && (
                    <Group title="Colors">
                      {(offer.hover || hit.kind === "widget") && <ColorPick label="Text color" value={st.color} onChange={(v) => set({ color: v })} />}
                      {/* Text gradient (11 Nov 2026 port): where the studio has gradients, on words (an email client drops it). */}
                      {w && !isEmail && offer.textGradient && TEXT_GRADIENT_TYPES.has(w.type) && toolOn(studioId, "gradient") && <TextGradientFields st={st} set={set} />}
                      {/* On a canvas only a button has a background of its own (the page's is under This design). Documents: a section's background is one color. */}
                      {web && (offer.hover || hit.kind === "widget") ? <BackgroundFields st={st} set={set} glows={offer.glows} radialOk={offer.radial} viaOk={offer.gradientVia} /> : (!isCanvas || w?.type === "button") && <ColorPick label="Background" value={st.background} onChange={(v) => set({ background: v })} />}
                      {hit.kind === "section" && web && offer.hover && styleDevice === "base" && (
                        <>
                          <ImageSlotLike label="Background picture" value={st.backgroundImage} pick={pickImage} onChange={(img) => set({ backgroundImage: img ?? undefined })} />
                          {st.backgroundImage && <ColorPick label="Overlay color" value={st.overlay?.color} onChange={(v) => set({ overlay: v ? { color: v, opacity: st.overlay?.opacity ?? 0.5 } : undefined })} />}
                          {st.overlay && <NumberIn label="Overlay strength (0-1)" value={st.overlay.opacity} min={0} max={1} step={0.05} onChange={(v) => set({ overlay: { ...st.overlay!, opacity: v ?? 0.5 } })} />}
                        </>
                      )}
                    </Group>
                    )}
                    <Group title="Alignment">
                      {/* A button, picture or icon moves as a box; words line up inside theirs (parity spec C3). */}
                      {w && BOX_ALIGN.has(w.type) && web && offer.boxAlign
                        ? <BoxAlignment value={st.alignSelf} onChange={(v) => set({ alignSelf: v })} />
                        : <Alignment value={st.align} onChange={(v) => set({ align: v })} />}
                      {hit.kind === "column" && <Choice label="Widgets sit (top to bottom)" value={st.alignItems} onChange={(v) => set({ alignItems: v })} choices={[["", "Top"], ["center", "Middle"], ["end", "Bottom"]]} />}
                    </Group>
                    {/* A widget's own options under Style (OptionSpec.tab "style": a Line's Look, a Table's Cells, the Tagline) are drawn ONCE, by TabOptions at the top of Style (review/1117: Canvas parity and Media Studio each drew them). */}
                    {/* A picture's Frame and corners, and its Shadow (Canvas parity 16 Nov 2026, the approved Canvas mockup's Image > Style). */}
                    {isCanvas && w?.type === "image" && toolOn(studioId, "image-style") && (
                      <>
                        <Group title="Frame and corners" testId="ds-picture-corners">
                          <NumberIn label="Round the corners (px)" value={st.radius} min={0} max={2000} onChange={(v) => set({ radius: v || undefined })} />
                          <NumberIn label="Border width (px)" value={st.border?.width} min={0} max={200} onChange={(v) => set({ border: v ? { width: v, color: st.border?.color ?? "#ffffff" } : undefined })} />
                          {!!st.border?.width && <ColorPick label="Border color" value={st.border.color} onChange={(c) => set({ border: { width: st.border!.width, color: c ?? "#ffffff" } })} />}
                          <span style={{ fontSize: 11, color: "#64748B" }}>See-through: Content, Position and size, Transparency.</span>
                        </Group>
                        <Group title="Shadow" testId="ds-picture-shadow">
                          <Choice label="Shadow" value={st.pictureShadow} onChange={(v) => set({ pictureShadow: v || undefined })} choices={[["", "None"], ["drop", "Drop"], ["glow", "Glow"], ["outline", "Outline"], ["curved", "Curved"]]} />
                        </Group>
                      </>
                    )}
                    {!isCanvas && (offer.hover || hit.kind !== "column") && (
                      <Group title={offer.shadowPreset || offer.boxShadow ? "Border and shadow" : "Border"} open={false}>
                        <BorderFields st={st} set={set} shadow={!isEmail && offer.shadowPreset} />
                        {web && offer.boxShadow && <ShadowFields st={st} set={set} />}
                      </Group>
                    )}
                    {web && offer.effects && (
                      <Group title={w && FILTER_TYPES.has(w.type) ? "Opacity and filters" : "Opacity"} open={false} testId="ds-style-effects">
                        <EffectsFields st={st} set={set} filters={!!w && FILTER_TYPES.has(w.type)} />
                      </Group>
                    )}
                    {w && def?.parts && Object.entries(def.parts).filter(([, part]) => !part.modes || part.modes.includes(mode)).map(([key, part]) => (
                      <Group key={key} title={part.label} open={false} testId={`ds-part-${key}`}>
                        <PartFields kind={part.kind ?? "text"} st={w.style?.parts?.[key] ?? {}} fonts={fonts} set={(p) => commit(setPartStyle(site, page, w.id, key, p))} />
                      </Group>
                    ))}
                  </>
                )}

                {/* ── Advanced ── */}
                {tab === "advanced" && (
                  <>
                    {deviceSwitch}
                    {w && def && <TabOptions w={w} def={def} mode={mode} studio={studioId} tab="advanced" onPut={(k, v) => commit(setOption(site, page, w.id, k, v))} />}
                    {/* Advanced > This widget: a name only you see (approved Media Studio mockup; the Layers list shows it). */}
                    {w && mode === "logo" && (
                      <Group title="This widget" testId="ds-adv-this-widget">
                        <label style={label}>Name (only you see it)
                          <input style={field} data-testid="ds-widget-name" value={w.label ?? ""} placeholder={WIDGETS[w.type]?.label ?? w.type} onChange={(e) => commit(renameWidget(site, page, w.id, e.target.value))} />
                        </label>
                      </Group>
                    )}
                    {w && (w.type === "text-mark" || w.type === "curved-text") && toolOn(studioId, "logo-tools") && (
                      <WordsToShapesField site={site} page={page} w={w} kit={kit} commit={commit} select={(id) => setSelected(id)} toast={(t) => setToast(t)} />
                    )}
                    {w?.type === "logo-template" && <LogoTemplateAdvanced />}
                    {/* Animate (approved Canvas mockup piece 14, 16 Nov 2026): the Advanced tab's first group, as the mockup has it. */}
                    {isCanvas && w && w.frame && toolOn(studioId, "animate") && (() => {
                      const mo = motionOf(w.frame) ?? {};
                      const put = (patch: Partial<NonNullable<NonNullable<typeof w.frame>["anim"]>>) => commit(setFrame(site, page, w.id, { anim: cleanMotion({ ...mo, ...patch }) }));
                      const counts = COUNT_TYPES.has(w.type) && hasNumber(countableWords(w.content));
                      const arrive = [...ARRIVE_MOVES, ...(counts || mo.in === "count" ? [COUNT_UP] : []), ...(w.type === "chart" || mo.in === "grow" ? [GROW] : [])];
                      return (
                        <Group title="Animation" testId="ds-animation">
                          <div data-tour="ds-animation" style={{ display: "grid", gap: 6 }}>
                            <label style={label}>When it arrives
                              <select style={field} data-testid="ds-anim-in" value={mo.in ?? ""} onChange={(e) => put({ in: (e.target.value || undefined) as typeof mo.in })}>
                                <option value="">None</option>
                                {arrive.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                              </select>
                            </label>
                            <label style={label}>When it leaves
                              <select style={field} data-testid="ds-anim-out" value={mo.out ?? ""} onChange={(e) => put({ out: (e.target.value || undefined) as typeof mo.out })}>
                                <option value="">None</option>
                                {LEAVE_MOVES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                              </select>
                            </label>
                            {(mo.in || mo.out) && (
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                                <label style={label}>Speed
                                  <select style={field} data-testid="ds-anim-speed" value={mo.speed ?? "normal"} onChange={(e) => put({ speed: e.target.value === "normal" ? undefined : (e.target.value as typeof mo.speed) })}>
                                    {SPEEDS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                                  </select>
                                </label>
                                {mo.in && <NumberIn label="Start after (s)" value={mo.after} min={0} max={30} step={0.1} placeholder="0" onChange={(v) => put({ after: v })} />}
                              </div>
                            )}
                            <span style={{ fontSize: 11, color: "#64748B" }} data-testid="ds-anim-note">Plays when the page is shown as slides or saved as MP4 or GIF. PNG, JPG, PDF and SVG show it where it ends up.</span>
                          </div>
                        </Group>
                      );
                    })()}
                    {/* Canvas parity (16 Nov 2026, the approved Canvas mockup's Advanced tab): Copy the look, and the widget's own name. */}
                    {isCanvas && w && toolOn(studioId, "canvas-page") && (
                      <>
                        <Group title="Copy the look" testId="ds-copy-look">
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            <button type="button" style={smallBtn} data-testid="ds-copy-look-copy" onClick={() => doCopy(w.id)}>Copy the look</button>
                            <button type="button" style={smallBtn} data-testid="ds-copy-look-paste" disabled={!clipKind} onClick={() => doPasteStyle(w.id)}>Paste the look</button>
                          </div>
                          <span style={{ fontSize: 11, color: "#64748B" }}>Copy the look here, select another piece and press Paste the look: its colors, font and effects come across, its words stay. Also on the right-click menu (Ctrl+Shift+V).</span>
                        </Group>
                        <Group title="This widget" testId="ds-widget-name">
                          <label style={label}>Name (only you see it)
                            <input style={field} data-testid="ds-widget-name-input" value={w.label ?? ""} placeholder={def?.label ?? w.type} onChange={(e) => commit(renameWidget(site, page, w.id, e.target.value))} />
                          </label>
                        </Group>
                      </>
                    )}
                    {/* A canvas places things by Position and size: spacing and width do nothing there, so they are not shown (spec K29). */}
                    {!isCanvas && (
                    <Group title="Spacing" testId="ds-adv-spacing">
                      <SidesIn label="Margin" value={st.margin} auto={web} onChange={(v) => set({ margin: v })} />
                      <SidesIn label="Padding" value={st.padding} onChange={(v) => set({ padding: v })} />
                    </Group>
                    )}
                    {!isCanvas && (
                    <Group title="Layout" testId="ds-adv-layout">
                      {/* Older designs may hold a bare px width: it shows as Custom. */}
                      {/* Documents: width and max width reach neither the customer's page nor the PDF; Min height does. */}
                      {web && offer.width ? <LayoutFields st={w && typeof st.width === "number" && !st.widthMode ? { ...st, widthMode: "custom", widthUnit: "px" } : st} set={set} widget={!!w} />
                        : !offer.width ? null : (<>{w && <NumberIn label="Width (px)" value={st.width} min={8} max={4000} onChange={(v) => set({ width: v })} />}<NumberIn label="Max width (px)" value={st.maxWidth} min={40} max={4000} onChange={(v) => set({ maxWidth: v })} /></>)}
                      {!isEmail && <NumberIn label="Min height (px)" value={st.minHeight} min={0} max={4000} onChange={(v) => set({ minHeight: v })} />}
                    </Group>
                    )}
                    {web && offer.transform && (
                      <Group title="Transform" open={false} testId="ds-adv-transform">
                        <TransformFields st={st} set={set} />
                      </Group>
                    )}
                    {web && offer.sticky && hit.kind === "section" && hit.region !== "footer" && (
                      <Group title="Sticky" open={false} testId="ds-adv-sticky">
                        <Check label="Stay at the top of the screen while the page scrolls" checked={st.position === "sticky"} testId="ds-sticky" onChange={(v) => set({ position: v ? "sticky" : undefined, offset: v ? st.offset : undefined })} />
                        {st.position === "sticky" && <NumberIn label="Distance from the top (px)" value={typeof st.offset?.top === "number" ? st.offset.top : undefined} min={0} max={400} placeholder="0" onChange={(v) => set({ offset: v === undefined ? undefined : { top: v } })} />}
                      </Group>
                    )}
                    {web && offer.position && w && (
                      <Group title="Position" open={false}>
                        <Choice<"relative" | "absolute"> label="Position" value={st.position === "sticky" ? undefined : st.position} onChange={(v) => set({ position: v })} choices={isPage ? [["", "Default"], ["relative", "Relative (lets the stacking order work)"]] : [["", "Default"], ["relative", "Relative (lets the stacking order work)"], ["absolute", "Absolute (out of the flow)"]]} />
                        {st.position === "absolute" && <SidesIn label="Offset" value={st.offset} onChange={(v) => set({ offset: v })} />}
                        <NumberIn label="Stacking order (z-index)" value={st.zIndex} min={-10} max={9999} onChange={(v) => set({ zIndex: v })} />
                      </Group>
                    )}
                    {!isCanvas && (
                      <Group title="Responsive" testId="ds-adv-responsive">
                        {offer.hideOn && <HideOnFields value={nodeStyle?.hideOn} email={isEmail} onChange={(h) => commit(setStyleMeta(site, page, nodeId, { hideOn: h }))} />}
                        <Check label={`Hide on ${styleDevice === "base" ? "all screens" : styleDevice === "tablet" ? "tablets and phones" : "phones"} (hidden from this screen size down)`} checked={!!st.hidden} onChange={(v) => set({ hidden: v || undefined })} />
                      </Group>
                    )}
                    {web && offer.motion && (
                      <Group title="Motion effects" open={false}>
                        <label style={label}>Entrance effect
                          <select style={field} data-testid="ds-entrance" value={anim?.name ?? ""} onChange={(e) => commit(setAnimation(site, page, selected!, e.target.value ? { name: e.target.value as NonNullable<typeof anim>["name"], trigger: e.target.value === "words" ? "load" : anim?.trigger ?? "scroll", duration: anim?.duration ?? 600 } : undefined))}>
                            {[...ENTRANCE_EFFECTS, ...(w?.type === "heading" || anim?.name === "words" ? [WORD_BY_WORD] : [])].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                          </select>
                        </label>
                        {anim?.name === "words" && <p style={{ fontSize: 12, margin: 0, color: "#475569" }} data-testid="ds-entrance-words">The words rise into place one at a time, once, when the page opens. Highlighted words that draw in come after them.</p>}
                        {anim && (
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }} data-testid="ds-motion-speed">
                            <label style={label}>Speed
                              <select style={field} value={(anim.duration ?? 600) >= 1000 ? "slow" : (anim.duration ?? 600) <= 300 ? "fast" : "normal"} onChange={(e) => commit(setAnimation(site, page, selected!, { ...anim, duration: e.target.value === "slow" ? 1000 : e.target.value === "fast" ? 300 : 600 }))}>
                                <option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option>
                              </select>
                            </label>
                            {(anim.trigger ?? "load") === "load" && <NumberIn label="Delay (ms)" value={anim.delay} min={0} max={3000} step={100} onChange={(v) => commit(setAnimation(site, page, selected!, { ...anim, delay: v }))} />}
                          </div>
                        )}
                        {anim && anim.name !== "words" && (
                          <label style={label}>When
                            <select style={field} value={anim.trigger ?? "load"} onChange={(e) => commit(setAnimation(site, page, selected!, { ...anim, trigger: e.target.value as "load" | "scroll" }))}>
                              <option value="scroll">As it scrolls into view (no load cost)</option><option value="load">When the page loads</option>
                            </select>
                          </label>
                        )}
                        {anim && costs.filter((c) => c.id === selected && !c.ambient).map((c, i) => <p key={i} style={{ fontSize: 12, margin: 0, color: c.lcpMs ? "#B45309" : "#166534" }}>{c.advice}</p>)}
                        {/* Ambient effect (15 Nov 2026): a continuous effect, CSS only; Strength shows once one is chosen. */}
                        <label style={label}>Ambient effect
                          <select style={field} data-testid="ds-ambient" value={ambient?.name ?? ""} onChange={(e) => commit(setAmbient(site, page, selected!, ambientPick(e.target.value, ambient)))}>
                            {AMBIENT_EFFECTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                          </select>
                        </label>
                        {ambient && ambientHelp(ambient.name) && <p style={{ fontSize: 12, margin: 0, color: "#475569" }} data-testid="ds-ambient-help">{ambientHelp(ambient.name)}</p>}
                        {ambientFields(ambient).strength && (
                          <label style={label}>Strength
                            <select style={field} data-testid="ds-ambient-strength" value={ambient!.strength === "bold" ? "bold" : "subtle"} onChange={(e) => commit(setAmbient(site, page, selected!, { ...ambient!, strength: e.target.value === "bold" ? "bold" : "subtle" }))}>
                              {AMBIENT_STRENGTHS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                            </select>
                          </label>
                        )}
                        {/* Start after (s) and the Ring's color (15 Nov 2026): rings over steps 1 to 4 take turns at 0, 1.5, 3 and 4.5 s. */}
                        {ambientFields(ambient).delay && <div data-testid="ds-ambient-delay"><NumberIn label="Start after (s)" value={ambient!.delay} min={0} max={30} step={0.5} placeholder="0" onChange={(v) => commit(setAmbient(site, page, selected!, { ...ambient!, delay: v }))} /></div>}
                        {ambientFields(ambient).color && <div data-testid="ds-ambient-color"><ColorPick label={ambientColorLabel(ambient!.name)} value={ambient!.color} onChange={(v) => commit(setAmbient(site, page, selected!, { ...ambient!, color: v }))} /></div>}
                        {/* Aurora (15 Nov 2026): two or three colors and where its light stays dim behind the words. */}
                        {ambientFields(ambient).colors && (
                          <div data-testid="ds-ambient-colors" style={{ display: "grid", gap: 6 }}>
                            {[0, 1, 2].map((i) => <ColorPick key={i} label={`Color ${i + 1}${i === 2 ? " (optional)" : ""}${i === 0 ? " (empty: your brand colors)" : ""}`} value={ambient!.colors?.[i] || undefined} onChange={(v) => commit(setAmbient(site, page, selected!, auroraColorPick(ambient!, i, v)))} />)}
                          </div>
                        )}
                        {ambientFields(ambient).dim && (
                          <label style={label}>Dim behind the words
                            <select style={field} data-testid="ds-ambient-dim" value={ambient!.dim ?? "left"} onChange={(e) => commit(setAmbient(site, page, selected!, { ...ambient!, dim: e.target.value as "left" | "right" | "even" }))}>
                              {AURORA_DIM.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                            </select>
                          </label>
                        )}
                        {ambient && costs.filter((c) => c.id === selected && c.ambient).map((c, i) => <p key={i} style={{ fontSize: 12, margin: 0, color: "#166534" }} data-testid="ds-ambient-cost">{c.advice}</p>)}
                        {ambient && !costs.some((c) => c.id === selected && c.ambient) && <p style={{ fontSize: 12, margin: 0, color: "#B45309" }} data-testid="ds-ambient-idle">Not playing yet: add what the line above asks for.</p>}
                      </Group>
                    )}
                    {web && (
                      <Group title="Attributes" open={false}>
                        <label style={label}>CSS ID<input style={field} data-testid="ds-css-id" value={nodeStyle?.cssId ?? ""} placeholder="my-section" onChange={(e) => commit(setStyleMeta(site, page, nodeId, { cssId: e.target.value.replace(/[^A-Za-z0-9_-]/g, "") }))} /></label>
                        <label style={label}>CSS classes<input style={field} data-testid="ds-css-classes" value={nodeStyle?.className ?? ""} placeholder="my-class another" onChange={(e) => commit(setStyleMeta(site, page, nodeId, { className: e.target.value }))} /></label>
                      </Group>
                    )}
                  </>
                )}
              </>
            );
          })()}
        </aside>
      </div></DocumentColors.Provider></ListRowOpen.Provider></DocumentFields.Provider></PagesForLinks.Provider></ColorResolve.Provider></GlobalSwatches.Provider>
      {narrow && (
        <div data-ds-bottom-bar role="toolbar" aria-label="Builder" style={bottomBar}>
          {!isCanvas && <button type="button" style={barBtn} onClick={() => setDrawer("widgets")}>+ Add</button>}
          <button type="button" style={barBtn} onClick={() => setDrawer("settings")}>{hit ? "Edit" : "Settings"}</button>
          {hit && !isCanvas && (
            <>
              <button type="button" aria-label="Move up" title="Move up" style={barBtn}
                onClick={() => commit(moveNode(site, page, hit.kind === "widget" ? hit.widget!.id : hit.kind === "column" ? hit.column!.id : hit.section.id, -1))}>↑</button>
              <button type="button" aria-label="Move down" title="Move down" style={barBtn}
                onClick={() => commit(moveNode(site, page, hit.kind === "widget" ? hit.widget!.id : hit.kind === "column" ? hit.column!.id : hit.section.id, 1))}>↓</button>
            </>
          )}
        </div>
      )}
      {message && (
        <div role="status" style={{ position: "absolute", bottom: 14, left: "50%", transform: "translateX(-50%)", background: "#0F1F2A", color: "#fff", padding: "10px 16px", borderRadius: 8, fontSize: 13, maxWidth: "80%", display: "flex", gap: 12, alignItems: "center" }}>
          {messageNote ? (
            <span data-testid="ds-note" data-tone={messageNote.tone ?? ""} style={{ whiteSpace: "pre-line", overflowWrap: "anywhere", borderLeft: messageNote.tone ? `4px solid ${messageNote.tone === "live" ? "#5FD09A" : "#F2B15C"}` : undefined, paddingLeft: messageNote.tone ? 10 : 0 }}>{messageNote.text}</span>
          ) : <span style={{ wordBreak: "break-all" }}>{message.split("|")[0]}</span>}
          {messageNote?.url ? <a data-testid="ds-note-link" href={messageNote.url} target="_blank" rel="noopener" style={{ color: productColor(product), fontWeight: 700, whiteSpace: "nowrap" }}>{messageNote.urlLabel ?? "Open it"}</a>
            : !messageNote && message.includes("|") && <a href={message.split("|")[1]} target="_blank" rel="noopener" style={{ color: productColor(product), fontWeight: 700 }}>Open the site</a>}<button type="button" style={ghost} onClick={() => setMessage(null)}>OK</button>
        </div>
      )}
      {versionsOpen && props.versions && (
        <div role="dialog" aria-modal="true" aria-label="Versions" data-testid="ds-versions" style={{ position: "absolute", inset: 0, zIndex: 25, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "#fff", borderRadius: 10, padding: 18, width: "min(520px, calc(100vw - 32px))", maxHeight: "80vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.25)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <strong style={{ fontSize: 16 }}>Versions</strong>
              <button type="button" style={smallBtn} onClick={() => setVersionsOpen(false)}>Close</button>
            </div>
            <p style={{ fontSize: 13, color: "#475569", margin: "6px 0 10px" }}>Your last saves of this website, kept on your account (newest first). Every Save is kept, and while you work an autosave is kept every few minutes. Restore one to go back to it; the version you have now stays here.</p>
            {versionsNote && <p role="alert" style={{ fontSize: 13, color: "#B91C1C" }}>{versionsNote}</p>}
            {versionRows === null ? <p style={{ fontSize: 13 }}>Reading your versions…</p> : versionRows.length === 0 ? <p style={{ fontSize: 13 }}>No versions yet. They start with your first save to the account.</p> : (
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {versionRows.map((v) => (
                  <li key={v.id} data-testid="ds-version-row" style={{ padding: "8px 0", borderTop: "1px solid #E2E8F0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ flex: 1, fontSize: 13 }}>{v.label}</span>
                      {v.current
                        ? <span style={{ fontSize: 12, color: "#14532D", fontWeight: 600 }}>Current</span>
                        : confirmVersion !== v.id && <button type="button" style={smallBtn} disabled={!!restoring} data-testid="ds-version-restore" onClick={() => { setConfirmVersion(v.id); }}>Restore</button>}
                    </div>
                    {confirmVersion === v.id && (
                      <div data-testid="ds-version-confirm" style={{ marginTop: 6, background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 8, padding: 10, fontSize: 13 }}>
                        Restore this version? Your website on the account goes back to how it was then. What you have now stays in Versions, so you can come back to it.
                        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                          <button type="button" style={{ ...smallBtn, background: "#0F6CBD", color: "#fff", borderColor: "#0F6CBD" }} disabled={!!restoring} data-testid="ds-version-restore-yes" onClick={() => { void restoreVersion(v.id, v.label); }}>{restoring === v.id ? "Restoring…" : "Yes, restore it"}</button>
                          <button type="button" style={smallBtn} disabled={!!restoring} onClick={() => setConfirmVersion(null)}>Cancel</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {pagesOpen && <PagesDialog site={site} current={page} onClose={() => setPagesOpen(false)} onOpen={(i) => { setPage(i); setSelected(null); setPagesOpen(false); }} onChange={(next, show) => { commit(next); setPage(Math.max(0, Math.min(show, next.pages.length - 1))); setSelected(null); }} />}
      {structureOpen && doc && !isCanvas && (
        <StructurePanel doc={doc} selected={selected} onClose={() => setStructureOpen(false)}
          onSelect={(id) => { setSelected(id); setTab("content"); }}
          onToggleHidden={(id, hidden) => commit(setEditorHidden(site, page, id, hidden))}
          onRename={(id, kind, name) => commit(kind === "section" ? patchSection(site, page, id, { label: name || undefined }) : kind === "widget" ? renameWidget(site, page, id, name) : site)}
          onMove={(id, onto) => { const next = moveOnto(site, page, id, onto); if (next !== site) commit(next); }}
          onContext={(id, x, y) => setMenu({ id, x, y })} />
      )}
      {toast && <Toast accent={productColor(product)} text={toast.text} onUndo={toast.undo ? () => actionsRef.current?.undo() : undefined} onClose={() => setToast(null)} />}
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)} onPick={(a) => runMenu(a, menu.id)}
          items={menuItems({
            kind: menu.id ? chromeApi.kindOf(menu.id) : null,
            canPaste: !!clipKind,
            canPasteStyle: !!clipKind && !!menu.id,
            canSaveTemplate: !!saveTemplateFn || !!localTplKey,
            canStructure: !isCanvas,
          })} />
      )}
      {leaving && (
        <div role="alertdialog" aria-modal="true" aria-label="Leave with unsaved changes?" data-testid="ds-leave" style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 420, maxWidth: "92%", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
            <strong style={{ fontSize: 16 }}>You have changes that are not saved</strong>
            <p style={{ fontSize: 13, color: "#475569", margin: "8px 0 16px" }}>Save it as a draft to finish later (it stays on your account, on any computer), or leave without saving.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" style={{ ...gold, fontSize: 13, padding: "8px 14px" }} disabled={savingDraft} onClick={() => { void saveDraft(true); }}>{savingDraft ? "Saving…" : "Save as draft"}</button>
              <button type="button" style={{ ...smallBtn, fontSize: 13, padding: "8px 14px", color: "#B91C1C" }} disabled={savingDraft} onClick={discard}>Exit without saving</button>
              <button type="button" style={{ ...smallBtn, fontSize: 13, padding: "8px 14px" }} disabled={savingDraft} onClick={() => setLeaving(false)}>Keep editing</button>
            </div>
          </div>
        </div>
      )}
      {naming !== null && (
        <div role="dialog" aria-modal="true" aria-label="Save as template" data-testid="ds-template-name" style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <form onSubmit={(e) => { e.preventDefault(); if (naming.trim()) void saveTemplate(naming.trim()); }} style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 420, maxWidth: "92%", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
            <strong style={{ fontSize: 16 }}>Save as template</strong>
            <p style={{ fontSize: 13, color: "#475569", margin: "8px 0 10px" }}>{isCanvas ? "It is kept on your account: Your templates in Canvas Studio lists it for everyone in your business, and it opens as a new design." : studioId === "newsletter" ? "Next time, New issue offers it under Your templates: this layout and these words, with the next issue number." : `It is kept on your account: ${studio.name}'s start screen offers it under Your templates, and it opens as a new copy.`}</p>
            <label style={label}>Template name
              <input autoFocus style={field} value={naming} onChange={(e) => setNaming(e.target.value)} />
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button type="submit" style={{ ...gold, fontSize: 13, padding: "8px 14px" }} disabled={!naming.trim()}>Save template</button>
              <button type="button" style={{ ...smallBtn, fontSize: 13, padding: "8px 14px" }} onClick={() => setNaming(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      {nameAsk && (
        <div role="dialog" aria-modal="true" aria-label={nameAsk.title} data-testid="ds-name-ask" style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <form onSubmit={(e) => { e.preventDefault(); const v = nameAsk.value.trim(); if (!v) return; const go = nameAsk.onOk; setNameAsk(null); go(v); }} style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 420, maxWidth: "92%", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
            <strong style={{ fontSize: 16 }}>{nameAsk.title}</strong>
            {nameAsk.text && <p style={{ fontSize: 13, color: "#475569", margin: "8px 0 10px" }}>{nameAsk.text}</p>}
            <label style={label}>{nameAsk.label}
              <input autoFocus data-testid="ds-name-ask-input" style={field} value={nameAsk.value} onChange={(e) => { const v = e.target.value; setNameAsk((a) => (a ? { ...a, value: v } : a)); }} />
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button type="submit" data-testid="ds-name-ask-ok" style={{ ...gold, fontSize: 13, padding: "8px 14px" }} disabled={!nameAsk.value.trim()}>{nameAsk.ok}</button>
              <button type="button" style={{ ...smallBtn, fontSize: 13, padding: "8px 14px" }} onClick={() => setNameAsk(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      {newPageOpen && (
        <NewPageDialog site={site} kit={kit} pickImage={pickImage}
          templates={webStudioTemplates("page", { name: site.name, menu: siteMenuItems(site, pagePathOf), booking: props.booking ?? null }, site, accountSections)}
          onClose={() => setNewPageOpen(false)}
          onCreate={(r) => { setNewPageOpen(false); commit(r.site); setPage(r.index); setSelected(null); }} />
      )}
      {templatesAt !== null && (
        <TemplatesDialog
          title={isEmail ? (props.studioName === "Newsletter Studio" ? "Newsletter templates" : "Email templates") : isPage ? "Document templates" : "Page templates"}
          templates={[{ id: "sample", name: isEmail ? "Our sample layout" : isPage ? "Our sample document" : "Our sample page", site: props.starter() }, ...(props.templates ?? []),
            ...accountSections.map((t) => ({ id: `acct-${t.id}`, name: t.name, site: t.site })),
            ...savedSections.map((t) => ({ id: t.id, name: `${t.name} (saved in this browser only)`, site: { ...site, header: [], footer: [], pages: [{ ...doc!, id: "template", sections: t.sections }] } }))]}
          canSave={!!saveTemplateFn}
          canSaveLocal={!!localTplKey}
          onRemove={localTplKey ? (id) => {
            if (id.startsWith("acct-")) {
              const tid = id.slice(5);
              removeAccountTemplate(lumen, tid).then(() => setAccountSections((l) => l.filter((t) => t.id !== tid)), (e) => setToast({ text: `The template was not removed: ${(e as Error).message || "try again"}.` }));
            } else setSavedSections(removeSavedSections(localTplKey, id));
          } : undefined}
          removable={new Set([...savedSections.map((t) => t.id), ...accountSections.map((t) => `acct-${t.id}`)])}
          preview={(tsite, sec) => {
            const one = { ...(tsite.pages[0] ?? doc!), theme: site.theme, sections: [sec] };
            try { return isEmail ? compileEmail(one, { kit: kit, businessName: site.name }).html : previewHtml(compilePage(one, { kit: kit, data: props.data, extras: props.extras })); } catch { return ""; }
          }}
          onClose={() => setTemplatesAt(null)}
          onInsert={(sections) => {
            // An email keeps ONE footer: a template's footer section is left out when this email has one.
            const hasFooter = !!doc?.sections.some((s) => s.columns.some((c) => c.widgets.some((x) => x.type === "email-footer")));
            const list = isEmail && hasFooter ? sections.filter((s) => !s.columns.some((c) => c.widgets.some((x) => x.type === "email-footer"))) : sections;
            if (!list.length) { setTemplatesAt(null); setMessage("That template holds only a footer, and this email has one already."); return; }
            const r = insertSections(site, page, list, templatesAt);
            commit(r.site);
            setSelected(r.ids[0] ?? null);
            addAtRef.current = null; pickingRef.current = null;
            setTemplatesAt(null);
          }} />
      )}
      {askOpen && (() => {
        const g = askGates;
        const lockLine = (a: AskAction) => {
          const x = g[a];
          return x.state === "locked" ? `${a === "write" ? "Write words" : "Make a picture"} comes with ${x.needs}.` : x.state === "undecided" ? "Checking your plan…" : null;
        };
        const btnTitle = (a: AskAction, ok: string) => lockLine(a) ?? ok;
        const writeTo = askWords ? `It replaces the words in the selected ${askLabel(askWords)}.` : `It adds a new ${mode === "logo" ? "Text mark" : "Heading (a Text block for longer words)"} ${isCanvas ? "on the design" : selected ? "after what you selected" : "on the page"}.`;
        const pictureTo = askImage ? "It goes into the selected Image." : `It adds a new Image ${isCanvas ? "on the design" : selected ? "after what you selected" : "on the page"}.`;
        return (
          <div role="dialog" aria-modal="true" aria-label="Ask IDA" data-testid="ds-ask" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); closeAsk(); } }}
            style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 480, maxWidth: "92%", boxShadow: "0 12px 40px rgba(0,0,0,.3)", display: "grid", gap: 10, overflow: "hidden" }}>
              {/* IDA's own head: Midnight and the HD node, as the main chat's (walk 11 Nov 2026 step 1.6). */}
              <div data-ida-head style={{ display: "flex", alignItems: "center", gap: 8, background: IDA_DARK, color: "#fff", margin: "-22px -22px 4px", padding: "12px 16px" }}>
                <IdaOrb size={22} />
                <strong style={{ fontSize: 16, flex: 1 }}>Ask IDA</strong>
                <button type="button" aria-label="Close" data-testid="ds-ask-close" style={{ ...ghost, padding: "4px 10px" }} onClick={closeAsk}>Close</button>
              </div>
              <label style={label}>Say what you want, in plain words
                <textarea autoFocus data-testid="ds-ask-prompt" style={{ ...field, minHeight: 74 }} value={askPrompt} onChange={(e) => setAskPrompt(e.target.value)}
                  placeholder={'"A punchy headline for our spring special" or "a golden retriever in a hard hat"'} />
              </label>
              <div style={{ fontSize: 12, color: "#475569", display: "grid", gap: 2 }}>
                <span data-testid="ds-ask-write-to"><strong>Write words:</strong> {writeTo}</span>
                <span data-testid="ds-ask-picture-to"><strong>Make a picture:</strong> {pictureTo}</span>
              </div>
              {mode === "logo" && toolOn(studioId, "trace") && (
                <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}>
                  <input type="checkbox" data-testid="ds-ask-trace" checked={askTrace} onChange={(e) => setAskTrace(e.target.checked)} />Then trace the picture into clean shapes
                </label>
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" data-testid="ds-ask-write" data-tour="ds-ask-write" style={{ ...smallBtn, padding: "8px 14px", fontWeight: 700 }}
                  disabled={!askPrompt.trim() || !!askBusy || g.write.state !== "allowed"} title={btnTitle("write", "Write a few options for the words; uses your AI and agent usage")}
                  onClick={() => { void askWrite(); }}>{askBusy === "write" ? "Writing…" : "Write words"}</button>
                <button type="button" data-testid="ds-ask-picture" data-tour="ds-ask-picture" data-ask-ida-action style={{ ...IDA_ACTION, fontSize: 13, padding: "8px 14px" }}
                  disabled={!askPrompt.trim() || !!askBusy || g.picture.state !== "allowed"} title={btnTitle("picture", "Make one picture from your words; uses your AI and agent usage")}
                  onClick={() => { void askPicture(); }}>{askBusy === "picture" ? "Making it…" : "Make a picture"}</button>
              </div>
              {(["write", "picture"] as AskAction[]).map((a) => { const l = lockLine(a); return l ? <span key={a} data-testid={`ds-ask-${a}-plan`} style={{ fontSize: 12, color: "#92400E" }}>{l}</span> : null; })}
              <span style={{ fontSize: 11, color: "#64748B" }}>Uses your AI and agent usage. Pictures are kept in your library.</span>
              {askError && <div role="alert" data-testid="ds-ask-error" style={{ fontSize: 12, color: "#991B1B", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 6, padding: "6px 8px" }}>{askError}</div>}
              {askOptions.length > 0 && (
                <div data-testid="ds-ask-options" style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>Pick one to use it</span>
                  {askOptions.map((o, i) => (
                    <button key={`${i}-${o}`} type="button" data-testid="ds-ask-option" onClick={() => askUse(o)} title="Use these words"
                      style={{ ...smallBtn, textAlign: "left", padding: "8px 10px", whiteSpace: "pre-wrap", fontWeight: 400 }}>{o}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}
      {saveAll && doc && site && props.onSaveAllToBrandKit && (
        <SaveAllDialog doc={{ ...doc, theme: site.theme }} kit={kit} sets={saveAll} accent={productColor(product)}
          onClose={() => setSaveAll(null)}
          onSave={async (p) => { await props.onSaveAllToBrandKit!(p); setToast({ text: `Saved: ${p.versions.length} versions in your Media Library, and the logo is your business logo${p.patch.colours || p.patch.fonts ? "; your Brand kit has the new colors and fonts" : ""}.` }); }} />
      )}
      {picking && (
        <DesignMediaPicker accent={productColor(product)} current={picking.current} logoUrl={kit.logo_url} site={props.media ?? null}
          onDesign={doc ? imagesOf(doc) : []}
          onPick={(img) => { picking.resolve(img); setPicking(null); }}
          onClose={() => { picking.resolve(null); setPicking(null); }} />
      )}
    </Shell>
  );
}

/**
 * "Add template" (D-BUILDER-ADD-SECTION-ON-CANVAS): the saved templates for
 * this mode, the whole template or one of its sections, put on the page where
 * the button was pressed.
 */
function TemplatesDialog({ title, templates, canSave, canSaveLocal, onRemove, removable, onInsert, onClose, preview }: { title: string; templates: { id: string; name: string; site: DesignSite }[]; canSave: boolean; canSaveLocal?: boolean; onRemove?: (id: string) => void; removable?: Set<string>; onInsert: (sections: Section[]) => void; onClose: () => void; preview?: (site: DesignSite, s: Section) => string }) {
  const [open, setOpen] = useState<string | null>(templates[0]?.id ?? null);
  // Filter by kind of section (item 26, S1): Top of the page, Services, Reviews...
  const [kind, setKind] = useState<SectionKind | "">("");
  const kinds = SECTION_KINDS.filter(([k]) => templates.some((t) => (t.site.pages[0]?.sections ?? []).some((s) => sectionKind(s) === k)));
  return (
    <div role="dialog" aria-modal="true" aria-label={title} data-testid="ds-templates" style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 820, maxWidth: "94%", maxHeight: "86%", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <strong style={{ fontSize: 16, flex: 1 }}>{title}</strong>
          <button type="button" style={smallBtn} onClick={onClose}>Close</button>
        </div>
        {/* Only a mode with Save as template in its top bar says so (1 Nov 2026: the website builder has none, and the words sent Brandon looking for it). */}
        {templates.length <= 1 && <p style={{ fontSize: 13, color: "#475569" }}>{canSave ? 'No saved templates yet. "Save as template" in the top bar keeps this design as one; until then, our sample layout is here.' : canSaveLocal ? "Insert our sample layout whole, or one section at a time. To keep one of your own sections, right-click it on the page and pick Save as template." : "Insert our sample layout whole, or one section at a time."}</p>}
        {kinds.length > 1 && (
          <div role="group" aria-label="Kind of section" data-testid="ds-template-kinds" style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 10 }}>
            {([["", "All"], ...kinds] as [SectionKind | "", string][]).map(([k, t]) => <button key={k || "all"} type="button" aria-pressed={kind === k} style={{ ...smallBtn, background: kind === k ? "#E0F2FE" : "#fff" }} onClick={() => setKind(k)}>{t}</button>)}
          </div>
        )}
        <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
          {templates.map((t) => {
            const all = t.site.pages[0]?.sections ?? [];
            const secs = kind ? all.filter((s) => sectionKind(s) === kind) : all;
            if (kind && !secs.length) return null;
            return (
              <div key={t.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px" }}>
                  <button type="button" onClick={() => setOpen(open === t.id ? null : t.id)} style={{ all: "unset", cursor: "pointer", flex: 1, fontWeight: 700, fontSize: 13 }}>{open === t.id ? "▾" : "▸"} {t.name} <span style={{ fontWeight: 400, color: "#64748B" }}>· {secs.length} section{secs.length === 1 ? "" : "s"}</span></button>
                  <button type="button" style={{ ...smallBtn, background: "#0F1F2A", color: "#fff" }} disabled={!secs.length} onClick={() => onInsert(secs)}>{kind ? "Insert these" : "Insert all"}</button>
                  {onRemove && removable?.has(t.id) && <button type="button" style={{ ...smallBtn, color: "#B91C1C" }} data-testid="ds-template-remove" onClick={() => onRemove(t.id)}>Remove</button>}
                </div>
                {open === t.id && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 10, padding: "0 12px 12px" }}>
                    {secs.map((s, i) => (
                      <div key={s.id} data-testid="ds-template-section" style={{ display: "grid", gap: 6, fontSize: 12, border: "1px solid #E2E8F0", borderRadius: 8, padding: 6 }}>
                        {/* A picture of the section, drawn by the same compiler the page uses (S1: previews). */}
                        {preview && <SectionThumb html={preview(t.site, s)} />}
                        <span>{s.label || `Section ${i + 1}`} <span style={{ color: "#64748B" }}>({s.columns.length} column{s.columns.length === 1 ? "" : "s"}, {s.columns.reduce((a, c) => a + c.widgets.length, 0)} widgets)</span></span>
                        <button type="button" style={{ ...smallBtn, justifySelf: "start" }} onClick={() => onInsert([s])}>Insert this section</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const iconBtn: React.CSSProperties = { ...smallBtn, width: 30, height: 28, padding: 0, display: "inline-grid", placeItems: "center" };
function IconTrash() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>;
}
function IconDup() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></svg>;
}

/** The Containers between a column and a widget, outermost first. */
function boxPath(list: WidgetNode[], id: string): WidgetNode[] | null {
  for (const w of list) {
    if (w.id === id) return [];
    if (w.children) { const deep = boxPath(w.children, id); if (deep) return [w, ...deep]; }
  }
  return null;
}

/** Page > Section > Column > Container > Button: each crumb selects that level (the Navigator, short form). */
function Breadcrumb({ hit, onPick }: { hit: NonNullable<ReturnType<typeof findInSite>>; onPick: (id: string | null) => void }) {
  const crumbs: { id: string | null; label: string }[] = [{ id: null, label: "Page" }, { id: hit.section.id, label: hit.section.label || "Section" }];
  if (hit.column && hit.section.columns.length > 1) crumbs.push({ id: hit.column.id, label: `Column ${hit.columnIndex! + 1}` });
  if (hit.widget && hit.column) {
    for (const b of boxPath(hit.column.widgets, hit.widget.id) ?? []) crumbs.push({ id: b.id, label: "Container" });
    crumbs.push({ id: hit.widget.id, label: hit.widget.type === "group" ? "Container" : WIDGETS[hit.widget.type]?.label ?? hit.widget.type });
  } else if (hit.kind === "column" && hit.section.columns.length <= 1) crumbs.push({ id: hit.column!.id, label: "Column" });
  return (
    <nav aria-label="Where this is" data-testid="ds-breadcrumb" style={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", fontSize: 11, color: "#64748B", margin: "6px 0 0" }}>
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={`${c.id}-${i}`} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
            {last ? <strong style={{ color: "#0F1F2A" }}>{c.label}</strong>
              : <button type="button" onClick={() => onPick(c.id)} style={{ all: "unset", cursor: "pointer", color: "#2563EB", textDecoration: "underline" }}>{c.label}</button>}
            {!last && <span aria-hidden="true">›</span>}
          </span>
        );
      })}
    </nav>
  );
}

/** A small, non-interactive picture of a section (the template gallery). */
function SectionThumb({ html }: { html: string }) {
  const W = 1200, S = 0.19;
  return (
    <div aria-hidden="true" style={{ width: "100%", height: 150, overflow: "hidden", borderRadius: 6, background: "#F1F5F9", position: "relative" }}>
      <iframe title="Section preview" tabIndex={-1} sandbox="" srcDoc={html} loading="lazy"
        style={{ border: 0, width: W, height: 150 / S, transform: `scale(${S})`, transformOrigin: "0 0", pointerEvents: "none", position: "absolute", left: 0, top: 0 }} />
    </div>
  );
}

/** A section's background picture: choose (the one media picker), or remove. */
function ImageSlotLike({ label: l, value, pick, onChange }: { label: string; value: ImageValue | undefined; pick: PickImage; onChange: (v: ImageValue | null) => void }) {
  return (
    <div style={{ ...label }}>
      <span>{l}</span>
      {value?.src && <img src={value.src} alt="" style={{ maxWidth: "100%", maxHeight: 90, objectFit: "cover", borderRadius: 6 }} />}
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" style={smallBtn} onClick={async () => { const got = await pick(value ?? null); if (got) onChange(got); }}>{value?.src ? "Change picture" : "Choose picture"}</button>
        {value && <button type="button" style={smallBtn} onClick={() => onChange(null)}>Remove</button>}
      </div>
    </div>
  );
}

/** The seven page-weight rows (design/effects.ts weightRows). */
function WeightTable({ weight }: { weight: ReturnType<typeof weightReadout> }) {
  return (
    <table data-testid="ds-weight-rows" style={{ fontSize: 12, width: "100%", borderCollapse: "collapse" }}>
      <tbody>
        {weightRows(weight).map(([k, v]) => (
          <tr key={k}><td style={{ padding: "3px 0", color: "#475569" }}>{k}</td><td style={{ padding: "3px 0", textAlign: "right", fontWeight: 600 }}>{v}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function Readouts({ weight, weightTable, costs, findings, unknown, onPick }: {
  weight: ReturnType<typeof weightReadout> | null;
  /** Document Studio keeps "Page weight (as published)" here; a web page has it under Advanced (RR-a1.3). */
  weightTable: boolean;
  costs: ReturnType<typeof effectCosts>;
  findings: ReturnType<typeof brandChecks>;
  unknown: string[];
  onPick: (id: string) => void;
}) {
  if (!weight) return null;
  return (
    <>
      {weightTable && (
        <>
          <h4 style={h4}>Page weight (as published)</h4>
          <WeightTable weight={weight} />
        </>
      )}
      <h4 style={h4}>Effects and their speed cost</h4>
      {costs.length === 0 && <p style={{ fontSize: 12, margin: 0 }}>No effects on this page.</p>}
      {costs.map((c, i) => (
        <button key={i} type="button" onClick={() => onPick(c.id)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, borderBottom: "1px solid #F1F5F9", padding: "6px 0", cursor: "pointer", fontSize: 12, color: "#0F1F2A" }}>
          <strong>{c.what}</strong>{c.lcpMs ? <span style={{ color: "#B45309" }}> · +{c.lcpMs} ms</span> : null}{c.shift ? <span style={{ color: "#B45309" }}> · may shift the page</span> : null}<br /><span style={{ color: "#475569" }}>{c.advice}</span>
        </button>
      ))}
      <h4 style={h4}>Brand checks</h4>
      {findings.length === 0 && <p style={{ fontSize: 12, margin: 0, color: "#166534" }}>Everything uses your Brand kit.</p>}
      {findings.map((f, i) => (
        <button key={i} type="button" onClick={() => onPick(f.id)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, borderBottom: "1px solid #F1F5F9", padding: "6px 0", cursor: "pointer", fontSize: 12, color: "#0F1F2A" }}>
          <strong>{f.message}</strong><br /><span style={{ color: "#475569" }}>{f.fix}</span>
        </button>
      ))}
      {unknown.length > 0 && <p style={{ fontSize: 12, color: "#B91C1C" }}>Widgets this builder does not know yet: {unknown.join(", ")}.</p>}
    </>
  );
}

/**
 * Top left in the builder (D-STUDIO-NAMES-ON-SCREEN, decided 27 Oct 2026):
 * "<Studio> · <design or page name>": Website Studio, Canvas Studio, Media
 * Studio, Document Studio. Email Studio and Newsletter Studio keep their own
 * name. Never "Design Builder".
 */
export function studioTitle(o: { mode: ModeId; studioName?: string; studio?: string; name?: string | null }): string {
  if (o.studioName) return o.studioName;
  const studio = o.studio ?? MODES[o.mode].studio;
  if (MODES[o.mode].page === "email") return studio;
  const n = String(o.name ?? "").trim();
  return `${studio} · ${n || "Untitled"}`;
}

function Shell({ title, toolbar, onClose, backLabel, product, children }: { title: string; toolbar?: React.ReactNode; onClose: () => void; backLabel?: string; product: BuilderProduct; children: React.ReactNode }) {
  // The Ask ARGUS bubble steps aside while a builder owns the screen.
  useEffect(() => openBuilder(), []);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  // A portal to <body>: a door inside a page header (Social Studio, Design Studio)
  // sits in a stacking context the side menu would otherwise cover.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} data-testid="design-builder" data-tour="ds-shell" style={{ position: "fixed", inset: 0, zIndex: DESIGN_BUILDER_Z, display: "flex", flexDirection: "column", background: "#CBD5E1", fontFamily: "Inter, system-ui, sans-serif" }}>
      {/* The bar wears its product's color as the rule under it, as every builder's does (walk 11 Nov 2026 step 1.6). */}
      <div style={{ ...bar, borderBottom: `3px solid ${productColor(product)}` }} data-builder-product={product}>
        <button type="button" style={ghost} onClick={onClose} aria-label={backLabel ?? "Back"} data-tour="ds-back">← {backLabel ?? "Back"}</button>
        <strong style={{ fontSize: 14, marginRight: 8 }}>{title}</strong>
        {toolbar}
      </div>
      <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>{children}</div>
    </div>,
    document.body,
  );
}

/** A new widget's place on a canvas: sized for its kind, the first in the middle, each next one stepped from the one before (design/canvasTools.ts). */
function newFrame(doc: DesignDoc | null, type: string): { x: number; y: number; w: number; h: number } {
  const box = doc ? canvasBoxOf(doc) : { width: 1080, height: 1080 };
  return newCanvasFrame(box, type, doc ? canvasWidgets(doc).flatMap((w) => (w.frame ? [w.frame] : [])) : []);
}

/** A duplicate on a canvas sits a little down and to the right, so it is seen (not hidden under the original). */
function nudgeCopy(site: DesignSite, page: number, id: string): DesignSite {
  const w = findInSite(site, page, id)?.widget;
  return w?.frame ? setFrame(site, page, id, { x: w.frame.x + 20, y: w.frame.y + 20 }) : site;
}

/** Canvas documents keep every widget in their one canvas section. */
function moveIntoCanvas(site: DesignSite, page: number, id: string): DesignSite {
  const doc = site.pages[page];
  if (!doc || doc.sections.length < 2) return site;
  const [first, ...rest] = doc.sections;
  const strays = rest.flatMap((s) => s.columns.flatMap((c) => c.widgets));
  if (!strays.some((w) => w.id === id)) return site;
  const merged = { ...first, columns: [{ ...first.columns[0], widgets: [...first.columns[0].widgets, ...strays] }, ...first.columns.slice(1)] };
  return { ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, sections: [merged] } : p)) };
}

/** Email: the section just above the one holding the footer (null when there is no footer, or it is first). */
function aboveFooter(doc: DesignDoc | null): string | null {
  if (!doc) return null;
  const i = doc.sections.findIndex((s) => s.columns.some((c) => c.widgets.some((w) => w.type === "email-footer")));
  return i > 0 ? doc.sections[i - 1].id : null;
}

/** Every picture already on a design, for "Choose existing". */
function imagesOf(doc: DesignDoc): string[] {
  const out: string[] = [];
  const visit = (v: unknown) => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) { v.forEach(visit); return; }
    const o = v as Record<string, unknown>;
    if (typeof o.src === "string" && o.src) out.push(o.src);
    Object.values(o).forEach(visit);
  };
  for (const s of doc.sections) for (const c of s.columns) visit(c.widgets.map((w) => [w.content, w.children]));
  return [...new Set(out)];
}
