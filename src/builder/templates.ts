/**
 * builder/templates.ts — pre-made sections and shipped templates.
 *
 * BUILDER_PLATFORM_SCOPE_2026-09-15 §7, THE TEMPLATE PRINCIPLE, agreed by
 * Brandon 2026-09-15:
 *
 *   "Open with pre-made sections and pre-made templates, NEVER a blank page.
 *    The header is pre-placed and already shows the business's information;
 *    the footer is pre-placed and offers the business's saved footers; totals
 *    and signature are pre-made sections you drop in; a customer is chosen
 *    once and every merge field fills. Templates are guidelines: open one,
 *    adjust it, save as a new template."
 *
 * ── WHERE THE WORDS LIVE ──────────────────────────────────────────────────
 * Structure here; CLAUSE TEXT in the business's own clause library
 * (oliver.clause_library), referenced by key. A template that carried a
 * business's clause bodies inline would be a second copy of them, and the
 * day they edited a clause the templates would still send the old one.
 * `hydrateClauses()` fills the slots from whatever the library holds.
 *
 * Pure: no React, no fetch. The adapter supplies the brand kit and the library.
 */
import {
  makeContainer, makeSection, makeWidget, emptyDocument, walkWidgets,
  type BuilderDocument, type Container, type Node, type Section, type Widget,
} from "./model";
/* One test for "does this node hold children", and it lives in treeOps. */
import { isContainer } from "./treeOps";
import { PRICED_KINDS } from "./totals";
import { templateHistoryLine } from "../lib/templateVersions";
import { upgradeDocument } from "./upgrade";
/* D-167 — the shipped templates place the fields themselves, not a block
   widget the upgrade would unpack a line later. */
import { brandLogo, customFields } from "./proposal/upgradeRecordBlocks";
import { snowAgreementDocument } from "./snowAgreement";
import { snowRemovalStandardDocument, SNOW_REMOVAL_STANDARD } from "./starters/snowRemovalStandard";
import type { WidgetLock } from "./tier";
import { DEFAULT_CONSENT, DOCUMENT_CSS, makeContext, renderDocument } from "./render";
import {
  SAMPLE_MERGE, blankEntry, type TemplateEntry, type TemplatePreview,
} from "./templateLibraryModel";

export interface PremadeSection {
  key: string;
  name: string;
  /** One line, in a business owner's words — the gallery card's subtitle. */
  description: string;
  /** Gallery filter chips. */
  tags: string[];
  /**
   * WHY THIS CLIENT'S PLAN CANNOT HAVE IT — the sentence they read.
   *
   * Handoff request R-D2. Absent means it can. A locked card stays IN the
   * gallery, greyed, with the reason as its line: hiding it would make "not on
   * your plan" indistinguishable from a section that is missing, and greying
   * it without the reason would make it indistinguishable from a bug. The
   * adapter sets it — WHAT is locked is the server's answer, never a tier
   * table in the engine (adapters/website/sitePlan.ts).
   *
   * A `WidgetLock` and not a bare sentence, so the gallery says WHICH of the
   * three states this is — offered, not on this plan, or needs a product this
   * business does not have (catalogue G.4). One bucket for two different
   * refusals is what `reference_nav_visibility_semantics` forbids by name.
   */
  locked?: WidgetLock;
  /**
   * ONE section, always.
   *
   * `buildAll` lived here for the ready-made patterns that are a heading and a
   * ROW under it — two sections, because a section had one set of columns and
   * nothing could hold a row. Containers landed, the patterns are one section
   * with a box in them, and it is deleted: a second way to place a section is
   * a second way for undo to behave.
   */
  build: () => Section;
}

/**
 * A shipped document template, as the library (§11.9, D-146) shows it.
 *
 * `description` is GONE. It said what the template looked like — "dark title
 * band", "light header with an accent rule" — which is the thing D-146 asked
 * us to stop doing: the picture shows what it looks like, and the words say
 * what it is FOR and who it is for.
 */
export interface ShippedTemplate {
  key: string;
  name: string;
  /** The badge: what kind of document this is, in the client's words. */
  purpose: string;
  /**
   * Which SEGMENTS this is for, from templateLibraryModel.BUSINESS_TYPES
   * (D-153: segments, not trades). "Any business" answers every chip; the
   * trade words live in `tags`, where the search reads them.
   */
  businessTypes: string[];
  /** Extra words the search should find — a trade, a synonym, a situation. */
  tags: string[];
  /** Two or three sentences: what it is for and when you would send it. */
  useCase: string;
  /** The trades and situations it suits, as one line. */
  bestFor: string;
  featured?: boolean;
  build: () => BuilderDocument;
}

/* ══════════════════════════════════════════════════════════════════════════
   Pre-made sections — the gallery
   ══════════════════════════════════════════════════════════════════════════ */

const sec = (widgets: Widget[], extra: Partial<Section> = {}) =>
  makeSection({ ...extra, columns: [{ id: `c_${Math.random().toString(36).slice(2, 8)}`, widgets }], layout: 1 });

/* The ready-made sections as they are WRITTEN. A handful of the older ones
   still describe themselves with a composite widget; `PREMADE_SECTIONS` below
   is this list with the D-156 upgrade applied, and that is what leaves this
   module. The raw list stays because the shipped templates build on it and
   then type words into those composites' own props — which has to happen
   BEFORE the pass, not after it, or the words would be written onto a box that
   no longer holds them. */
const PREMADE_RAW: PremadeSection[] = [
  {
    key: "title_dark",
    name: "Title page: dark band",
    description: "Your logo on a dark strip, with the customer and the property already filled in.",
    tags: ["Title pages"],
    /* REBUILT on the standard set (D-165). Was one `doc_header` and one
       `key_facts`, neither of which has an Elementor name; it is a row
       Container holding the logo and the title, then the four short answers as
       lines of text. Every part is selectable and deletable. */
    build: () => sec([
      makeContainer({ direction: "row", gap: 16, alignItems: "center" }, [
        brandLogo(),
        makeContainer(undefined, [
          makeWidget("heading", { text: "Commercial Service Agreement", level: 1 }),
          makeWidget("paragraph", {
            text: "A clear, dependable plan for winter weather. Prepared for signature and electronic acceptance.",
          }),
          makeWidget("paragraph", { text: "Service term {{contract.start_date}} – {{contract.end_date}}" }),
        ]),
      ]),
      makeWidget("heading", { text: "Prepared for", level: 3 }),
      ...customFields("customer"),
      makeContainer({ direction: "row", gap: 16 }, [
        
        makeWidget("paragraph", { text: "**Property** {{property.name}}" }),
        makeWidget("paragraph", { text: "**Service address** {{property.address}}" }),
        makeWidget("paragraph", { text: "**Prepared by** {{business.name}} · {{business.email}}" }),
      
      ]),
    ], { padding: 24 }),
  },
  {
    key: "title_light",
    name: "Title page: light with accent rule",
    description: "A slim header, a big title and one accent line under it.",
    tags: ["Title pages"],
    build: () => sec([
      makeContainer({ direction: "row", gap: 16, alignItems: "center" }, [
        brandLogo(),
        makeContainer(undefined, [
          makeWidget("heading", { text: "{{business.name}} Proposal", level: 1 }),
          makeWidget("paragraph", { text: "Prepared for {{customer.name}}" }),
        ]),
      ]),
      makeWidget("divider", { style: "line" }),
      makeWidget("paragraph", { text: "{{contract.valid_until}}" }),
    ], { padding: 24 }),
  },
  {
    key: "at_a_glance",
    name: "Agreement at a glance",
    description: "The short answers up front, trigger, billing, site contact, beside one paragraph of context.",
    tags: ["Terms"],
    // D-37 — this section used to arrive as ONE EMPTY PARAGRAPH and FOUR BLANK
    // ROWS, on a template sold as "the shape of the agreement, already
    // written". Four of the five rows are merge fields that fill themselves
    // from the customer pick and the Details group, so the section arrives
    // saying something true about THIS job the moment a customer is chosen.
    build: () => sec([
      makeWidget("paragraph", {
        text: "This page is the short version. It says who the work is for, where it happens, when the term runs and what triggers a visit. Everything below it is the detail.",
      }),
      makeContainer({ direction: "row", gap: 16 }, [
        
        makeWidget("paragraph", { text: "**Prepared for** {{customer.name}}" }),
        makeWidget("paragraph", { text: "**Service address** {{property.address}}" }),
        makeWidget("paragraph", { text: "**Service term** {{contract.start_date}} to {{contract.end_date}}" }),
        makeWidget("paragraph", { text: "**We start plowing at** {{snow_trigger}}" }),
        makeWidget("paragraph", { text: "**Billing** Per visit, invoiced monthly in arrears" }),
      
      ]),
    ], { numbered: true, label: "Agreement at a glance" }),
  },
  {
    key: "terms",
    name: "Terms & conditions",
    description: "Numbered clauses from your saved library: billing, severe weather, property responsibilities.",
    tags: ["Terms"],
    build: () => sec([
      makeWidget("clauses", { heading: "", items: [{ title: "", body: "" }] }),
    ], { numbered: true, label: "Terms & conditions" }),
  },
  {
    key: "pricing",
    name: "Pricing schedule",
    description: "A pricing table from your services with a storm example beside it.",
    tags: ["Pricing"],
    build: () => sec([
      makeWidget("heading", { text: "Pricing schedule", level: 2 }),
      makeWidget("paragraph", {
        text: "This page is the single source of truth for the commercial terms of this agreement.",
      }),
      /* WAS a `pricing_table` and a two-panel `callout`. The rate card is priced
         lines now (Product Line Items drops them from the catalogue), and a
         tinted panel is Elementor's Alert. An Alert with a title and no body is
         a heading pretending to be an explanation, so both say something. */
      makeWidget("price_line", { name: "", quantity: 1, unit_price: 0, description: "", bullets: [], cadence: null }),
      makeContainer({ direction: "row", gap: 16 }, [
        makeWidget("alert", {
          alert_type: "info",
          alert_title: "Storm example",
          alert_description: "A six-inch storm that falls over two days is two visits, not one: we clear at the trigger depth and again as it keeps falling. Each visit is charged at the rate for the depth cleared on that visit.",
        }),
        makeWidget("alert", {
          alert_type: "warning",
          alert_title: "Severe events",
          alert_description: "Snowfall above {{severe_event_threshold}}, declared emergencies and anything needing extra equipment are quoted before the work starts. Nothing above that line is charged without your say-so.",
        }),
      ]),
    ], { numbered: true, label: "Pricing schedule" }),
  },
  {
    key: "acceptance",
    name: "Acceptance & e-signature",
    description: "Customer types their name to sign; you countersign. Required before they can accept.",
    tags: ["Acceptance"],
    build: () => sec([
      makeWidget("signature", {
        heading: "Acceptance",
        body: "By signing below, the Customer acknowledges that it has reviewed the service scope, pricing schedule, billing terms and general conditions of this document and authorizes the work described.",
        customerLabel: "Customer / authorized representative",
        businessLabel: "",
        consent: DEFAULT_CONSENT,
        required: true,
      }),
    ], { numbered: true, label: "Acceptance" }),
  },
  {
    key: "property_plan",
    name: "Property service plan",
    description: "This location's plowing areas, snow storage, sidewalks and obstacles. The crew sees it too.",
    tags: ["Property"],
    build: () => sec([
      // D-37 — this printed as a bare heading and came out as an empty page 5
      // of the signed PDF. The rows are the crew's own sheet: choosing the
      // location in the panel fills whatever the property already has on
      // record, and whatever it does not is a box to type in rather than a
      // question nobody knew to ask.
      /* WAS one `property_plan`. §11.13.3: "property plan (-> Service Location
         + Text Editor rows)". The location fills itself in from the customer's
         record; the six rows are the crew's own sheet, each a line to type. */
      makeWidget("heading", { text: "Property service plan", level: 2 }),
      ...customFields("service_location"),
      makeWidget("paragraph", { text: "**Areas we plow** " }),
      makeWidget("paragraph", { text: "**Where the snow goes** " }),
      makeWidget("paragraph", { text: "**Sidewalks and entries** " }),
      makeWidget("paragraph", { text: "**Where we salt** " }),
      makeWidget("paragraph", { text: "**Things to avoid** " }),
      makeWidget("paragraph", { text: "**Anything else the crew should know** " }),
    ], { numbered: true, label: "Property service plan" }),
  },
  {
    key: "totals",
    name: "Totals",
    description: "Every priced line added up once: per property where there is more than one.",
    tags: ["Pricing"],
    build: () => sec([makeWidget("totals", { heading: "Your total" })], { label: "Total" }),
  },
  {
    key: "billing",
    name: "Billing & payment",
    description: "Invoicing, payment terms, disputed charges and past-due accounts, as numbered clauses.",
    tags: ["Terms"],
    build: () => sec([
      makeWidget("clauses", { heading: "", items: [{ title: "", body: "" }] }),
    ], { numbered: true, label: "Billing & payment" }),
  },
  {
    key: "footer_notes",
    name: "Small print",
    description: "Small print at the bottom: a legal note, a validity date, your contact line.",
    tags: ["Terms"],
    /* WAS `footer_note`. §11.13.3: "footer note (-> Text Editor)". */
    build: () => sec([makeWidget("paragraph", { text: "" })], { padding: 12 }),
  },
];

/* ══════════════════════════════════════════════════════════════════════════
   D-156's ready-made sections — container trees, not composite widgets
   ══════════════════════════════════════════════════════════════════════════

   §11.12: *"the Ready-made section tab offers CONTAINER TREES, not
   widgets"*. Each of these is the pattern a composite
   widget used to be, built out of atomic widgets that can each be selected,
   dragged, tagged and deleted:

     Choose your plan      heading + paragraph, then a row of product cards
     This property         heading + service address + rate card + a total
     Agreement at a glance four key facts, two across

   Nothing here is a special kind. Place one and then take a card out of it,
   or drop a picture between two cards — which is the whole of what Brandon
   asked for and the whole of what the composites could not do. */

/** A row of things, as a BOX — the one shape a set of anything takes. */
const rowOf = (children: Widget[]) => makeContainer({ direction: "row", gap: 16 }, children);

/**
 * ONE PROPERTY, as a box (D-156).
 *
 * The same four things `property_block` held, each now a widget of its own:
 * the property's name, its address, a priced line per item, and the subtotal
 * for it. `totals.ts` reads "which property is this line for?" off the box the
 * address block sits in, so the money is unchanged.
 */
function propertyBox(
  heading: string,
  items: Array<{ description: string; quantity: number; unit_price: number }>,
) {
  return makeContainer(undefined, [
    makeWidget("heading", { text: heading, level: 3 }),
    makeWidget("heading", { text: "Service address", level: 3 }),
    ...customFields("service_location"),
    ...items.map((it) => makeWidget("price_line", {
      name: it.description, quantity: it.quantity, unit_price: it.unit_price,
      description: "", bullets: [], cadence: null,
    })),
    makeWidget("totals", { heading: "Subtotal for this property" }),
  ]);
}

/**
 * *Choose your plan* — Brandon's sentence, as ONE ready-made section.
 *
 * "Header, drag that into this box and it's now its own section inside the
 * box, then a text field under it with Pick One, then cards". That is a
 * heading, a paragraph and a ROW OF CARDS in one section, which is what a
 * container makes possible — before it, this had to be two sections and an
 * adapter that knew to place both. Both halves of that are gone.
 */
export function chooseYourPlanSections(): Section[] {
  return [
    sec([
      makeWidget("heading", { text: "Choose your plan", level: "Section title" }),
      makeWidget("paragraph", { text: "Pick one. Everything below is included in the price you choose." }),
      rowOf([
        makeWidget("catalog_card", {}),
        makeWidget("catalog_card", {}),
        makeWidget("catalog_card", {}),
      ]),
    ], { label: "Choose your plan", padding: 24 }),
  ];
}

/** *This property* — what `property_block` was, as four separate widgets. */
export function propertySections(): Section[] {
  return [
    sec([
      makeWidget("heading", { text: "This property", level: "Section title" }),
      makeWidget("heading", { text: "Service address", level: 3 }),
      ...customFields("service_location"),
      /* WAS a `pricing_table` — a rate card, which never fed a total. D-165
         replaces it with the priced lines the Product Line Items tile drops, so
         what is on the page and what is in the total are the same list. The
         section arrives with one empty line to type into. */
      makeWidget("price_line", { name: "", quantity: 1, unit_price: 0, description: "", bullets: [], cadence: null }),
      makeWidget("totals", { heading: "This property" }),
    ], { label: "This property", padding: 24 }),
  ];
}

/** *Agreement at a glance* — four key facts across, each its own widget. */
export function atAGlanceSections(): Section[] {
  /* WAS four `key_fact` widgets. That kind has no Elementor name and is not on
     the IA list, so D-165 deletes it: a key fact is a line of text with its
     label in bold, which is a Text Editor. Four of them in a row Container is
     the same four boxes across the top of the agreement. */
  const fact = (label: string, value: string) =>
    makeWidget("paragraph", { text: `**${label}** ${value}` });
  return [
    sec([
      rowOf([
        fact("Customer", "{{customer.name}}"),
        fact("Service term", "{{contract.start_date}} – {{contract.end_date}}"),
        fact("Property", "{{property.address}}"),
        fact("Prepared by", "{{business.name}}"),
      ]),
    ], { label: "At a glance", padding: 24 }),
  ];
}

/**
 * *Document header* — what `doc_header` became (§11.13.3).
 *
 * "document header (-> a Container with Image + Heading, shipped as a saved
 * header template)". A row: the logo on the left, the title and the line under
 * it on the right. Every part of it can be selected, restyled, moved or
 * deleted, which is the whole of why the composite went.
 *
 * The Image arrives EMPTY rather than pointing at the brand logo, because the
 * brand logo is `ctx.business.logoUrl` and a copy of it stored on a widget is a
 * copy that stops following Brand Identity the day somebody changes it there.
 * The author picks a picture, or leaves it and the band is words.
 */
export function documentHeaderSections(): Section[] {
  return [
    sec([
      makeContainer({ direction: "row", gap: 16, alignItems: "center" }, [
        brandLogo(),
        makeContainer(undefined, [
          makeWidget("heading", { text: "Commercial Service Agreement", level: 1 }),
          makeWidget("paragraph", { text: "Prepared for {{customer.name}}" }),
        ]),
      ]),
    ], { label: "Document header", padding: 24 }),
  ];
}

PREMADE_RAW.push(
  {
    key: "document_header",
    name: "Document header",
    description: "Your logo beside the document's title and who it is for. Every part of it is editable.",
    tags: ["Title pages"],
    build: () => documentHeaderSections()[0],
  },
  {
    key: "choose_your_plan",
    name: "Choose your plan",
    description: "A heading, a line of copy and three cards loaded from your products and services.",
    tags: ["Pricing"],
    build: () => chooseYourPlanSections()[0],
  },
  {
    key: "this_property",
    name: "This property",
    description: "One site: its address, what you charge there and a total for it.",
    tags: ["Property", "Pricing"],
    build: () => propertySections()[0],
  },
  {
    key: "at_a_glance_facts",
    name: "Agreement at a glance",
    description: "Four short answers across the top: who, where, how long, who prepared it.",
    tags: ["Terms"],
    build: () => atAGlanceSections()[0],
  },
);

/**
 * ONE SECTION, AS A TREE (D-156, integration).
 *
 * A document built in memory never passes through `deserialise`, so the
 * upgrade on the read path would never see the library — and the library would
 * be the last place in the platform handing out lumps. The same pass runs
 * here, so there is still exactly ONE table saying what a composite becomes.
 */
function asTree(p: PremadeSection): PremadeSection {
  return {
    ...p,
    build: () => upgradeDocument({ ...emptyDocument(), sections: [p.build()] }).sections[0],
  };
}

/** Every ready-made section the gallery offers, each one a tree. */
export const PREMADE_SECTIONS: PremadeSection[] = PREMADE_RAW.map(asTree);

/** The raw one, for the shipped templates that type into a composite's props. */
function rawPremade(key: string): PremadeSection | undefined {
  return PREMADE_RAW.find((p) => p.key === key);
}

export function premadeByKey(key: string): PremadeSection | undefined {
  return PREMADE_SECTIONS.find((p) => p.key === key);
}

/**
 * The gallery's search, over whichever catalogue the builder handed it.
 *
 * Pure, and taking the list as an argument, so the email and landing adapters
 * search their own sections through the same code rather than growing a second
 * gallery apiece.
 */
export function searchSections(list: PremadeSection[], query: string, tag = "All"): PremadeSection[] {
  const q = query.trim().toLowerCase();
  return list.filter((p) => {
    if (tag !== "All" && !p.tags.includes(tag)) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.tags.join(" ").toLowerCase().includes(q);
  });
}

/** The document builder's own sections. Kept so its callers read the same. */
export function searchPremade(query: string, tag = "All"): PremadeSection[] {
  return searchSections(PREMADE_SECTIONS, query, tag);
}

export const PREMADE_TAGS = ["All", "Title pages", "Terms", "Pricing", "Acceptance", "Property"];

/* ══════════════════════════════════════════════════════════════════════════
   Shipped templates — never a blank page
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * A SET OF PLANS, as a section: a heading, a line of copy and a row of cards.
 *
 * Written as the composite and run through the ONE conversion in `upgrade.ts`,
 * rather than assembled by hand here. A second place that knew a plan's `name`
 * becomes a card's `title` is a second place for it to be wrong.
 */
function plansSection(
  heading: string,
  intro: string,
  cards: Array<Record<string, unknown>>,
  extra: Partial<Section> = {},
): Section {
  const built = sec([makeWidget("comparison_cards", { heading, intro, cards })], extra);
  return upgradeDocument({ ...emptyDocument(), sections: [built] }).sections[0];
}

/**
 * WRITE A TEMPLATE'S OWN TITLE INTO ITS HEADER SECTION (D-165).
 *
 * The five shipped templates that open with a title page used to do this:
 *
 *     (doc.sections[0].columns[0].widgets[0].props as any) = { title, subtitle … }
 *
 * — which worked while widgets[0] was a `doc_header`, a composite holding the
 * logo, the title and the line under it. §11.13.3 deletes that widget: a
 * document header is a row Container with an Image and a Heading in it, so the
 * words go into the WIDGETS, not onto the box. One helper, because five copies
 * of "the heading is the first child of the second child" is five places to be
 * wrong the next time the section changes shape.
 *
 * Tolerant on purpose: it writes into whatever Heading and Text Editors it
 * finds, in order, and adds nothing. A template whose header somebody has
 * rearranged still gets its title.
 */
function writeHeader(
  doc: BuilderDocument,
  { title, subtitle, note }: { title: string; subtitle?: string; note?: string },
): BuilderDocument {
  const texts: Widget[] = [];
  let heading: Widget | undefined;
  const visit = (nodes: Node[]) => {
    for (const n of nodes) {
      if (isContainer(n)) { visit((n as Container).children); continue; }
      const w = n as Widget;
      if (!heading && w.kind === "heading") heading = w;
      else if (w.kind === "paragraph") texts.push(w);
    }
  };
  visit(doc.sections[0].columns[0].widgets as Node[]);
  if (heading) (heading.props as any).text = title;
  const lines = [subtitle, note].filter((x) => x != null) as string[];
  lines.forEach((line, i) => { if (texts[i]) (texts[i].props as any).text = line; });
  return doc;
}

function fromKeys(keys: string[], settings: Partial<BuilderDocument["settings"]> = {}): BuilderDocument {
  const doc = emptyDocument(settings);
  doc.sections = keys.map((k) => rawPremade(k)!.build()).filter(Boolean);
  return doc;
}

/* `AGREEMENT_CLAUSE_SLOTS` LIVED HERE and is DELETED (D-164).
 *
 * It was the list of `oliver.clause_library` keys the seasonal agreement's six
 * terms sections asked for, and the agreement is the only thing that ever used
 * it. That template now SHIPS its clauses as words — see `snowAgreement.ts` for
 * why — so the map described a document that no longer exists. `hydrateClauses`
 * stays: a stored document, a saved template and the "Terms & conditions"
 * ready-made section can all still carry `libraryKeys`, and a business that has
 * written its own clause library still gets its own words in them. */

/* As WRITTEN — a few of these still describe a page with a composite widget.
   `SHIPPED_TEMPLATES` below is this list with the D-156 upgrade applied, which
   is what a caller gets; the raw one exists because a template types words
   into a composite's own props while it builds, and that has to happen before
   the pass rather than after it. */
const SHIPPED_RAW: ShippedTemplate[] = [
  {
    /* THE KEY STAYS `service_agreement` (D-164). This template REPLACES the
       "Seasonal service agreement" that shipped before it — see the head of
       `snowAgreement.ts` for why the two were near-duplicates — and a saved
       draft, a saved template or a stored row that names the old key still
       opens on the new document rather than on nothing. */
    key: "service_agreement",
    name: "Commercial snow & ice agreement",
    purpose: "Recurring service agreement",
    businessTypes: ["Service industry"],
    tags: ["snow", "ice", "commercial", "seasonal", "contract", "plowing",
      "salting", "deicing", "per push", "rate card", "signature",
      "snow & ice", "lawn & landscape", "cleaning", "property manager"],
    useCase: "The agreement a commercial property signs before winter. Ten numbered sections say what brings you out, what a push is, what happens in a bad storm and who looks after what: with a per-event pricing schedule the customer can check a storm invoice against, and an electronic signature.",
    bestFor: "Snow and ice contractors quoting a car park, a retail site, a dock or an office park: anywhere the work is charged per visit rather than in a lump.",
    featured: true,
    build: snowAgreementDocument,
  },
  {
    /* THE GENERIC "Snow removal (standard)" STARTER (proposal flow, approved
       17 Nov 2026, design 10.2). One block that repeats for each location.
       Its document is ONE FILE, byte-identical in oliver-api
       (lib/starterTemplates/snow-removal-standard.json), because the server
       fills it. No business's words, prices or data are in it. */
    key: SNOW_REMOVAL_STANDARD.key,
    name: SNOW_REMOVAL_STANDARD.name,
    purpose: "Proposal for several locations",
    businessTypes: ["Service industry"],
    tags: ["snow", "snow removal", "plowing", "sidewalks", "salting", "ice melt", "stakes",
      "locations", "multi-location", "bid", "property maps", "per push", "commercial"],
    useCase: "A snow removal proposal for a customer with one or several locations. One block repeats for each location: its address, its Property Maps sizes, plowing, sidewalks, add-ons and its totals. The lines use your own services and prices by name.",
    bestFor: "Snow contractors bidding several properties for one customer: pick the customer, tick the locations and the proposal fills itself.",
    build: snowRemovalStandardDocument,
  },
  {
    key: "platform_proposal",
    name: "Software platform proposal",
    purpose: "Tiered plans",
    businessTypes: ["Agencies & software", "Professional services"],
    tags: ["tiers", "plans", "recommended", "subscription", "software"],
    useCase: "For selling a product or a service in tiers, where the customer picks one. Three plans sit side by side with one marked Recommended, and only what they choose is added to the total.",
    bestFor: "Agencies, software and anyone quoting good / better / best rather than one number.",
    featured: true,
    build: () => {
      const doc = fromKeys(["title_light"], { style: "light" });
      const path = sec([
        makeWidget("heading", { text: "Your recommended path", level: 2 }),
        makeWidget("paragraph", {
          text: "Here is what we would start with, and what we would leave until later. Every plan below can be moved up or down at any time: nothing here locks you in for a year.",
        }),
      ], { numbered: true, label: "Your recommended path" });
      doc.sections.push(path);
      const cards = plansSection(
        "Choose your plan",
        "Pick one. The total below counts only the plan you choose.",
        [
          {
            name: "Essentials", pitch: "Everything you need to get going", price: "$249.00", per: "per month",
            features: ["One workspace, up to five people", "Email support, next business day", "Monthly summary of what happened"],
          },
          {
            name: "Growth", pitch: "For a team that is already busy", price: "$549.00", per: "per month",
            features: ["Everything in Essentials", "Up to twenty people", "Priority support, same business day", "A quarterly review with us"],
            recommended: true,
          },
          {
            name: "Full service", pitch: "We run it with you", price: "$1,150.00", per: "per month",
            features: ["Everything in Growth", "Unlimited people", "A named contact who knows your account", "We do the setup and the changes for you"],
          },
        ],
        { label: "Choose your plan" },
      );
      doc.sections.push(cards);
      doc.sections.push(rawPremade("totals")!.build());
      doc.sections.push(rawPremade("acceptance")!.build());
      doc.sections.push(rawPremade("footer_notes")!.build());
      return doc;
    },
  },
  {
    key: "simple_proposal",
    name: "Simple proposal",
    purpose: "Simple quote",
    businessTypes: ["Any business"],
    tags: ["quote", "short", "one page", "fast"],
    useCase: "A title, what you will do, what it costs and a signature. Four sections and nothing else, for the job you could have quoted in an email but want signed for.",
    bestFor: "Any trade, any one-off job small enough to describe in a paragraph.",
    featured: true,
    build: () => {
      const doc = fromKeys(["title_light"]);
      doc.sections.push(sec([
        makeWidget("heading", { text: "What we will do", level: 2 }),
        makeWidget("paragraph", { text: "" }),
      ], { numbered: true, label: "What we will do" }));
      doc.sections.push(sec([
        makeWidget("priced_line", { name: "", description: "", features: [], quantity: 1, unit_price: 0 }),
      ], { numbered: true, label: "What it costs" }));
      doc.sections.push(rawPremade("totals")!.build());
      doc.sections.push(rawPremade("acceptance")!.build());
      return doc;
    },
  },
  {
    key: "project_proposal",
    name: "One-off project proposal",
    purpose: "One-off project",
    businessTypes: ["Service industry"],
    tags: ["project", "install", "timeline", "one-off", "deposit",
      "lawn & landscape", "home services", "hvac & plumbing"],
    useCase: "For a job with a start and an end: what is being built, what happens in what order, what it costs and when you need paying. The timeline table is the part that stops the phone calls asking how long it will take.",
    bestFor: "A landscaping install, a remodel, a replacement or any quoted project measured in days rather than months.",
    build: () => {
      const doc = fromKeys(["title_light"]);
      writeHeader(doc, { title: "Project Proposal", subtitle: "Prepared for {{customer.name}} · {{property.address}}", note: "Valid until {{contract.valid_until}}" });
      doc.sections.push(sec([
        makeWidget("key_facts", {
          rows: [
            { label: "Site", value: "{{property.name}}" },
            { label: "Prepared by", value: "{{business.name}}" },
            { label: "Questions to", value: "{{business.email}} · {{business.phone}}" },
            { label: "Price holds until", value: "{{contract.valid_until}}" },
          ],
        }),
      ], { padding: 12 }));
      doc.sections.push(sec([
        makeWidget("heading", { text: "What we will build", level: 2 }),
        makeWidget("paragraph", {
          text: "Everything below is included in the price. If something is found once we open the ground up, a buried line, a failed base, water where it should not be, we stop, photograph it and price the extra work before we carry on. Nothing is added to your bill without a yes from you first.",
        }),
        makeWidget("list", {
          items: [
            "Site protection, and the lawn and drive made good when we leave",
            "Excavation, base preparation and removal of everything we take out",
            "Supply and installation of the materials listed in the pricing below",
            "A final walk round with you before we load up",
          ],
        }),
      ], { numbered: true, label: "What we will build" }));
      doc.sections.push(sec([
        makeWidget("heading", { text: "How the work will run", level: 2 }),
        makeWidget("data_table", {
          columns: ["Stage", "What happens", "How long"],
          rows: [
            ["1 · Before we start", "We confirm the date, mark out the area with you and arrange access", "1 day"],
            ["2 · Groundwork", "Excavation, spoil taken away, base laid and compacted", "2 days"],
            ["3 · Installation", "The work itself, built to the drawing you signed off", "3 days"],
            ["4 · Finishing", "Clean down, photographs, and your walk round", "1 day"],
          ],
        }),
      ], { numbered: true, label: "How the work will run" }));
      doc.sections.push(sec([
        makeWidget("priced_line", {
          name: "Groundwork and base preparation",
          description: "Excavation to depth, spoil removed from site, compacted sub-base laid and leveled.",
          features: ["Skip and disposal included", "Ground left level and clean"],
          quantity: 1, unit_price: 2850,
        }),
        makeWidget("priced_line", {
          name: "Supply and installation",
          description: "All materials, labor and plant hire for the installation described above.",
          features: ["Materials guaranteed for ten years", "Workmanship guaranteed for two"],
          quantity: 1, unit_price: 6400,
        }),
      ], { numbered: true, label: "What it costs" }));
      doc.sections.push(rawPremade("totals")!.build());
      doc.sections.push(sec([
        /* D-165 — WAS a two-panel `callout`. Elementor's name for a tinted box
           is Alert, and two of them in a row Container is the same two panels —
           each one now selectable, movable and deletable on its own. */
        makeContainer({ direction: "row", gap: 16 }, [
          makeWidget("alert", { alert_type: "info", alert_title: "Payment", alert_description: "A third on the day we start, a third at the end of the groundwork, and the balance within seven days of your walk round." }),
          makeWidget("alert", { alert_type: "warning", alert_title: "Weather", alert_description: "Heavy rain or frozen ground can move a stage by a day or two. We will tell you the same day it happens, not afterwards." }),
        ]),
      ], { label: "Payment and weather" }));
      doc.sections.push(rawPremade("acceptance")!.build());
      doc.sections.push(rawPremade("footer_notes")!.build());
      return doc;
    },
  },
  {
    key: "consulting_engagement",
    name: "Consulting engagement",
    purpose: "Consulting engagement",
    businessTypes: ["Professional services", "Agencies & software"],
    tags: ["consulting", "milestones", "goals", "retainer", "scope"],
    useCase: "For selling thinking rather than materials. It opens on what the client is trying to achieve, sets out how you will work with them, then puts the milestones and the fees where they can be read together.",
    bestFor: "Consultants, accountants, agencies and anyone billing for an engagement with stages rather than a product.",
    build: () => {
      const doc = fromKeys(["title_light"]);
      writeHeader(doc, { title: "Consulting Engagement", subtitle: "Prepared for {{customer.name}}", note: "Valid until {{contract.valid_until}}" });
      doc.sections.push(sec([
        makeWidget("heading", { text: "What you are trying to achieve", level: 2 }),
        makeWidget("paragraph", {
          text: "This is what we heard when we spoke. If any of it is wrong, tell us before you sign: the plan below is built on it and it is much cheaper to change here than halfway through.",
        }),
        makeWidget("list", {
          items: [
            "A clear picture of where the time and the money are going today",
            "One way of working that the whole team can follow",
            "Something that keeps running after we leave",
          ],
        }),
      ], { numbered: true, label: "What you are trying to achieve" }));
      doc.sections.push(sec([
        makeWidget("heading", { text: "How we will work", level: 2 }),
        makeWidget("paragraph", {
          text: "We work in short stages with something to look at after each one. You get a named person, not a rota, and a standing half hour each week to ask anything. Everything we produce is yours, in a format you can open without us.",
        }),
      ], { numbered: true, label: "How we will work" }));
      doc.sections.push(sec([
        makeWidget("heading", { text: "Milestones", level: 2 }),
        makeWidget("data_table", {
          columns: ["Milestone", "What you get", "By"],
          rows: [
            ["Discovery", "Interviews, a look at your numbers, and a written summary of what we found", "End of week 2"],
            ["Recommendations", "A short document with the options, the cost of each and what we would do", "End of week 4"],
            ["Implementation support", "We work alongside your team while the change beds in", "Weeks 5 to 10"],
            ["Handover", "Written guidance, a session with the team, and thirty days of questions answered", "End of week 12"],
          ],
        }),
      ], { numbered: true, label: "Milestones" }));
      doc.sections.push(sec([
        makeWidget("priced_line", {
          name: "Discovery and recommendations",
          description: "Weeks one to four, fixed price. Paid on delivery of the written recommendations.",
          features: ["Interviews and review", "Written findings", "Options with costs"],
          quantity: 1, unit_price: 6500,
        }),
        makeWidget("priced_line", {
          name: "Implementation support",
          description: "Weeks five to twelve, two days a week.",
          features: ["A named consultant", "Weekly working session", "Handover materials"],
          quantity: 8, unit_price: 1600,
        }),
      ], { numbered: true, label: "Fees" }));
      doc.sections.push(rawPremade("totals")!.build());
      doc.sections.push(rawPremade("acceptance")!.build());
      return doc;
    },
  },
  {
    key: "maintenance_plan",
    name: "Maintenance plan",
    purpose: "Maintenance plan",
    businessTypes: ["Service industry"],
    tags: ["maintenance", "subscription", "monthly", "visits", "priority",
      "hvac & plumbing", "cleaning", "lawn & landscape", "snow & ice", "home services"],
    useCase: "For the plan a customer pays for every month whether they call you or not. It says what is included, when you will visit, what it costs a month and what still gets charged separately.",
    bestFor: "Heating and plumbing cover, cleaning contracts, grounds maintenance, gutter and roof rounds: any agreement billed monthly.",
    build: () => {
      const doc = fromKeys(["title_light"]);
      writeHeader(doc, { title: "Maintenance Plan", subtitle: "Prepared for {{customer.name}} · {{property.name}}", note: "Starts {{contract.start_date}}" });
      doc.sections.push(sec([
        makeWidget("key_facts", {
          rows: [
            { label: "Property", value: "{{property.address}}" },
            { label: "Plan starts", value: "{{contract.start_date}}" },
            { label: "Billed", value: "Monthly, in advance" },
            { label: "Cancel", value: "Any time, with 30 days' notice" },
          ],
        }),
      ], { padding: 12 }));
      doc.sections.push(sec([
        makeWidget("heading", { text: "What is included", level: 2 }),
        makeWidget("list", {
          items: [
            "Two full service visits a year, booked in with you a fortnight ahead",
            "A written check of everything we look at, sent the same day",
            "Priority booking: plan customers go to the front of the queue",
            "No call-out charge during working hours",
            "Ten percent off any parts or extra work we quote",
          ],
        }),
      ], { numbered: true, label: "What is included" }));
      doc.sections.push(sec([
        makeWidget("heading", { text: "Your visit schedule", level: 2 }),
        makeWidget("data_table", {
          columns: ["When", "Visit", "What we do"],
          rows: [
            ["Spring", "Full service", "Everything checked, cleaned and tested, with a written report"],
            ["Autumn", "Pre-season check", "The check that stops a breakdown in the first cold week"],
            ["Any time", "Priority call-out", "Same or next working day, no call-out charge in hours"],
          ],
        }),
      ], { numbered: true, label: "Your visit schedule" }));
      doc.sections.push(sec([
        makeWidget("priced_line", {
          name: "Maintenance plan",
          description: "Billed monthly in advance. Cancel with thirty days' notice; nothing to pay after that.",
          features: ["Two service visits a year", "Priority booking", "No call-out charge in hours"],
          quantity: 12, unit_price: 39,
          cadence: "per year",
        }),
      ], { numbered: true, label: "What it costs" }));
      doc.sections.push(rawPremade("totals")!.build());
      doc.sections.push(sec([
        makeContainer({ direction: "row", gap: 16 }, [
          makeWidget("alert", { alert_type: "warning", alert_title: "Not included", alert_description: "Parts, and any repair we quote separately. Work outside working hours is charged at the out-of-hours rate, less your plan discount." }),
          makeWidget("alert", { alert_type: "info", alert_title: "If you move", alert_description: "Tell us and the plan moves with you, or stops at the end of the month you move: whichever you prefer." }),
        ]),
      ], { label: "The small print" }));
      doc.sections.push(rawPremade("acceptance")!.build());
      return doc;
    },
  },
  {
    key: "commercial_bid",
    name: "Commercial services bid",
    purpose: "Recurring service agreement",
    businessTypes: ["Service industry"],
    tags: ["multi-site", "bid", "tender", "per site", "commercial",
      "snow & ice", "cleaning", "lawn & landscape"],
    useCase: "For bidding on more than one property at once. Each site gets its own block with its own line items and its own subtotal, and the document ends with one total for the lot.",
    bestFor: "Property managers, retail groups, housing associations and anyone asking you to price a portfolio rather than a building.",
    build: () => {
      const doc = fromKeys(["title_dark"]);
      writeHeader(doc, { title: "Commercial Services Bid", subtitle: "Prepared for {{customer.name}}. Pricing below is per site and holds for the full term.", note: "Term {{contract.start_date}} – {{contract.end_date}}" });
      doc.sections.push(sec([
        makeWidget("heading", { text: "Scope of work", level: 2 }),
        makeWidget("paragraph", {
          text: "One crew, one schedule and one invoice across every site listed below. Each property is priced on its own so you can add or drop a site without re-pricing the rest.",
        }),
        makeWidget("list", {
          items: [
            "A named supervisor for the account, reachable directly",
            "Photographs of every completed visit, filed by site and date",
            "One monthly invoice with a per-site breakdown",
            "Cover arranged by us when someone is off: never a missed visit",
          ],
        }),
      ], { numbered: true, label: "Scope of work" }));
      // A PROPERTY IS A BOX (D-156): its heading, its address, its priced
      // lines and its own subtotal, each of them a widget the author can move
      // or delete. It was one `property_block` composite with all four locked
      // inside it, and `totals.ts` reads the property off the box the address
      // is in, so the per-site subtotals are the same numbers they were.
      doc.sections.push(sec([propertyBox("Site 1: Main building", [
        { description: "Scheduled service visit", quantity: 24, unit_price: 185 },
        { description: "Entrances, walkways and steps", quantity: 24, unit_price: 65 },
      ])], { label: "Site 1" }));
      doc.sections.push(sec([propertyBox("Site 2: Car park and service yard", [
        { description: "Scheduled service visit", quantity: 24, unit_price: 240 },
        { description: "Materials applied as needed", quantity: 12, unit_price: 110 },
      ])], { label: "Site 2" }));
      doc.sections.push(rawPremade("totals")!.build());
      doc.sections.push(sec([
        makeWidget("clauses", {
          heading: "Terms",
          items: [
            { title: "Term and renewal", body: "The term runs from the start date to the end date above and renews only if both of us agree in writing. Either of us may end it with sixty days' notice." },
            { title: "Adding or removing a site", body: "A site can be added or dropped with thirty days' notice. The price for every other site is unchanged." },
            { title: "Invoicing", body: "One invoice a month, in arrears, with a per-site breakdown and the visit photographs attached. Payment is due thirty days from the invoice date." },
            { title: "Insurance", body: "We carry public liability and employer's liability cover and will send certificates before the first visit and at every renewal." },
          ],
        }),
      ], { numbered: true, label: "Terms" }));
      doc.sections.push(rawPremade("acceptance")!.build());
      doc.sections.push(rawPremade("footer_notes")!.build());
      return doc;
    },
  },
  {
    key: "partnership_proposal",
    name: "Community partnership proposal",
    purpose: "Sponsorship & partnership",
    businessTypes: ["Non-profit"],
    tags: ["sponsorship", "partnership", "donation", "community", "charity"],
    useCase: "For asking a business to support your work. It opens on what you do and who it reaches, then offers two or three levels of support side by side so the reader chooses rather than decides whether.",
    bestFor: "Charities, churches, clubs and community groups approaching a local business or a returning supporter.",
    build: () => {
      const doc = fromKeys(["title_light"]);
      writeHeader(doc, { title: "Community Partnership", subtitle: "An invitation to {{customer.name}} from {{business.name}}", note: "For the coming year" });
      doc.sections.push(sec([
        makeWidget("heading", { text: "Why we are writing", level: 2 }),
        makeWidget("paragraph", {
          text: "We run programs that people in this town rely on every week, and we do it on a budget that only works because local businesses stand behind it. We are asking you to be one of them for the coming year.",
        }),
        makeWidget("key_facts", {
          rows: [
            { label: "People we reached last year", value: "1,240" },
            { label: "Volunteers giving their time", value: "86" },
            { label: "Of every pound given, spent on the work", value: "92p" },
            { label: "Years we have been here", value: "17" },
          ],
        }),
      ], { numbered: true, label: "Why we are writing" }));
      const levels = plansSection(
        "How you could help",
        "Choose the level that suits you. Every one of them is acknowledged, and none of them commits you beyond the year.",
        [
          {
            name: "Supporter", pitch: "Keeps the lights on", price: "$500", per: "for the year",
            features: ["Your name on our supporters page", "A thank you in our annual report", "An invitation to the summer open day"],
          },
          {
            name: "Partner", pitch: "Funds a program for a term", price: "$2,500", per: "for the year",
            features: ["Everything in Supporter", "Your logo at the program itself", "A short piece about you in our newsletter", "Two places at the annual dinner"],
            recommended: true,
          },
          {
            name: "Principal partner", pitch: "Puts your name beside the work", price: "$7,500", per: "for the year",
            features: ["Everything in Partner", "Named on the program for the full year", "A team volunteering day arranged for you", "A visit and a photograph for your own channels"],
          },
        ],
        { label: "How you could help" },
      );
      doc.sections.push(levels);
      doc.sections.push(sec([
        makeWidget("heading", { text: "What your support pays for", level: 2 }),
        makeWidget("list", {
          items: [
            "$500 runs a week of after-school sessions for twenty children",
            "$2,500 keeps the food program stocked for a full term",
            "$7,500 funds a part-time coordinator for the year",
          ],
        }),
      ], { numbered: true, label: "What your support pays for" }));
      doc.sections.push(sec([
        makeWidget("paragraph", {
          text: "If none of these is quite right, say so and we will find something that is. A partnership that works for you is worth far more to us than a number on a page.",
        }),
      ], { label: "One more thing", padding: 16 }));
      doc.sections.push(rawPremade("acceptance")!.build());
      doc.sections.push(rawPremade("footer_notes")!.build());
      return doc;
    },
  },
];

/** Every shipped template, each one a tree (D-156). See `asTree`. */
export const SHIPPED_TEMPLATES: ShippedTemplate[] = SHIPPED_RAW.map((t) => ({
  ...t,
  build: () => upgradeDocument(t.build()),
}));

export function templateByKey(key: string): ShippedTemplate | undefined {
  return SHIPPED_TEMPLATES.find((t) => t.key === key);
}

/**
 * CAN THIS DOCUMENT'S PRICED LINES BE ADDED UP AT ALL? (D-164)
 *
 * A total is a promise that the number under it is what the customer will pay.
 * A snow agreement's pricing schedule is six lines charged on six different
 * bases — $216 per push, $168 per application, $90 per visit, $95 per event,
 * $200 per month — and adding those gives a number that is true of no invoice
 * that will ever be raised. Printing it above a signature is exactly the D-07
 * defect the rule below exists to prevent, wearing the opposite clothes: a
 * figure on the paper that the customer is not agreeing to pay.
 *
 * So the test is arithmetic, not a flag on the document: amounts charged on
 * DIFFERENT bases cannot be summed. Every priced line carrying the same
 * cadence — all of them per month, or all of them with no cadence at all,
 * which is what a one-off job's lines look like — totals honestly and gets its
 * total. A mixture does not and gets none.
 *
 * `cadence` is read off the widget the author can see and change, so there is
 * no second place that says whether this document totals.
 */
export function pricedOnOneBasis(doc: BuilderDocument): boolean {
  const bases = new Set<string>();
  for (const { widget } of walkWidgets(doc)) {
    if (!PRICED_KINDS.includes(widget.kind as (typeof PRICED_KINDS)[number])) continue;
    bases.add(String((widget.props as any)?.cadence ?? "").trim());
  }
  return bases.size <= 1;
}

/**
 * THE MARKER, so the SAME rule serves all three surfaces (D-164 follow-up).
 *
 * `pricedOnOneBasis` kept the total off the paper and nothing else knew: the
 * builder's own running "Total" in the top-left pane and the Quotes & Proposals
 * row went on adding per-push to per-application to per-month and printing the
 * answer. Three places, one rule, so the rule now produces a WORD that all
 * three read — the pane prints `PER_EVENT_SENTENCE`, oliver-api stamps
 * `pricing_basis: "per_event"` on the stored document and sends no total, and
 * the list prints "Per event" in the amount column.
 *
 * `null` means "this one totals normally", which is every other template.
 * Mirrored in oliver-api `lib/documentModel.js` and pinned by the shared
 * fixture `test/fixtures/pricing-basis-cases.json`.
 */
export const PER_EVENT_BASIS = "per_event";

/** What the builder's pane says in place of a figure it must not print. */
export const PER_EVENT_SENTENCE = "Priced per event: no single total";

/** What the Quotes & Proposals row says in the amount column. */
export const PER_EVENT_AMOUNT = "Per event";

export function pricingBasisOf(doc: BuilderDocument): string | null {
  return pricedOnOneBasis(doc) ? null : PER_EVENT_BASIS;
}

/**
 * THE TOTAL GOES ABOVE THE SIGNATURE (D-07).
 *
 * The 2026-09-16 tester signed a $1,875 agreement whose customer copy and
 * whose five-page PDF carried three per-site subtotals and no grand total
 * anywhere. The customer put their name to a figure that was not on the paper.
 *
 * `totals` is the platform's ONE place money is added up (totals.ts
 * PRICED_KINDS), and it is a widget, so putting one immediately above the
 * signature means the canvas, the customer's own page and the PDF all print
 * the same number — three painters, one decision.
 *
 * Applied once, to every shipped template, and only when the document does not
 * already carry a totals widget: the tiered-plans template has "Your total" as
 * a section of its own and must not grow a second one. A document assembled
 * from blank sections still has no total above its signature until the
 * renderer itself grows the rule — B-A-2 in REBUILD_HANDOFF_2026-09-16.md.
 *
 * Lines charged on different bases (a snow agreement: per push, per visit,
 * per month) used to get NO total here (`pricedOnOneBasis`), and the agreement
 * printed "no single total" forever (D-SNOW-TEMPLATE-NEVER-TOTALS). The totals
 * widget now totals within each basis and never across them (totals.ts
 * `basisGroups`), so every shipped template gets its total.
 */
export function withTotalBeforeSignature(doc: BuilderDocument): BuilderDocument {
  const has = (kind: string) =>
    doc.sections.some((s) => s.columns.some((c) => c.widgets.some((w) => w.kind === kind)));
  if (has("totals") || !has("signature")) return doc;
  return {
    ...doc,
    sections: doc.sections.map((s) => ({
      ...s,
      columns: s.columns.map((c) => {
        const at = c.widgets.findIndex((w) => w.kind === "signature");
        if (at < 0) return c;
        const widgets = [...c.widgets];
        widgets.splice(at, 0, makeWidget("totals", { heading: "What you are agreeing to" }));
        return { ...c, widgets };
      }),
    })),
  };
}

/* ══════════════════════════════════════════════════════════════════════════
   Hydration
   ══════════════════════════════════════════════════════════════════════════ */

export interface ClauseRow { clause_key: string; title: string; body: string }

/**
 * Fill every clause slot from the business's library.
 *
 * A key with no clause in the library is DROPPED, not left as an empty
 * numbered paragraph: an agreement that goes out with "4. " and nothing after
 * it is worse than one clause short.
 */
export function hydrateClauses(doc: BuilderDocument, library: ClauseRow[]): BuilderDocument {
  const byKey = new Map(library.map((c) => [c.clause_key, c]));
  return {
    ...doc,
    sections: doc.sections.map((s) => ({
      ...s,
      columns: s.columns.map((c) => ({
        ...c,
        widgets: c.widgets.map((w) => {
          const keys = (w.props as any)?.libraryKeys;
          if (w.kind !== "clauses" || !Array.isArray(keys)) return w;
          const items = keys.map((k: string) => byKey.get(k)).filter(Boolean)
            .map((c2: any) => ({ title: c2.title, body: c2.body, clause_key: c2.clause_key }));
          if (!items.length) return w;
          return { ...w, props: { ...w.props, items } };
        }),
      })),
    })),
  };
}

/**
 * Put the business's information on the document the moment it opens — §7's
 * "the header is pre-placed and already shows the business's information".
 * Only fields the author has not typed over are touched.
 */
export function applyBrandDefaults(
  doc: BuilderDocument,
  kit: { accent?: string; headingFont?: string; bodyFont?: string },
): BuilderDocument {
  return {
    ...doc,
    settings: {
      ...doc.settings,
      accent: doc.settings.accent || kit.accent,
      headingFont: doc.settings.headingFont || kit.headingFont,
      bodyFont: doc.settings.bodyFont || kit.bodyFont,
    },
  };
}

/* ══════════════════════════════════════════════════════════════════════════
   The library (§11.9, D-146)
   ══════════════════════════════════════════════════════════════════════════ */

/** What the gallery needs to draw a real picture of a proposal template. */
export interface ProposalLibraryOptions {
  /** The business's own clause library, so the agreement's terms show filled. */
  clauses?: ClauseRow[];
  accent?: string;
  headingFont?: string;
  bodyFont?: string;
  business?: { name: string; tagline?: string; logoUrl?: string | null; contactLine?: string };
}

/** The page width a document preview is rendered at, before it is scaled. */
export const PROPOSAL_PREVIEW_WIDTH = 760;

/**
 * One template's picture: the REAL document through THE renderer.
 *
 * Rendered in "view" mode with `SAMPLE_MERGE`, so the card reads like a
 * finished proposal instead of a page of `__________` where merge fields go.
 * Nothing here ever reaches a customer: the adapter builds the template again,
 * unfilled, when the author picks it.
 */
export function proposalPreview(doc: BuilderDocument, o: ProposalLibraryOptions = {}): TemplatePreview {
  const ctx = makeContext(doc, {
    mode: "view",
    merge: SAMPLE_MERGE,
    accent: o.accent || doc.settings.accent,
    headingFont: o.headingFont,
    bodyFont: o.bodyFont,
    business: o.business || {
      name: SAMPLE_MERGE["business.name"],
      contactLine: `${SAMPLE_MERGE["business.email"]} · ${SAMPLE_MERGE["business.phone"]}`,
    },
  });
  return { html: renderDocument(doc, ctx), css: DOCUMENT_CSS, width: PROPOSAL_PREVIEW_WIDTH };
}

/**
 * Every proposal template as a library entry, with the empty page FIRST (D-153).
 *
 * The adapter passes its clause library and brand kit; it gets back a list it
 * hands straight to `TemplateLibrary` and a key it hands straight back to
 * `templateByKey`. No adapter draws a grid of its own any more.
 */
export function proposalLibrary(o: ProposalLibraryOptions = {}): TemplateEntry[] {
  const entries: TemplateEntry[] = SHIPPED_TEMPLATES.map((t) => ({
    id: t.key,
    title: t.name,
    purpose: t.purpose,
    businessTypes: t.businessTypes,
    tags: t.tags,
    useCase: t.useCase,
    bestFor: t.bestFor,
    featured: t.featured,
    preview: () => proposalPreview(hydrateClauses(t.build(), o.clauses || []), o),
  }));
  return [...entries, blankEntry()];
}

/**
 * A business's OWN saved templates, in the same library.
 *
 * "Save as template" browsing is not a second screen: a saved row is an entry
 * like any other, badged so it is obvious whose it is, with a picture rendered
 * from the document that was actually saved.
 */
export interface SavedTemplateRow {
  id: string;
  name: string;
  description?: string | null;
  document?: unknown;
  /** When it was last saved (the row's updated_at). */
  updatedAt?: string | null;
}

export const SAVED_PURPOSE = "Your templates";

/**
 * WHERE A SAVED BLOCK IS FILED (M-23).
 *
 * A block and a template are the same stored thing — sections the author kept
 * — and they are stored the same way, because a second store for "one section
 * instead of several" would be a second thing to list, search and delete. What
 * separates them is what you DO with one: a template is where a document
 * starts, and a block is dropped into a document that already exists. So they
 * are two purposes over one row, and the row's own shape decides which:
 * exactly ONE section is a block.
 */
export const BLOCK_PURPOSE = "Your own blocks";

/** Is this saved row one the author kept as a block rather than a template? */
export function isSavedBlock(row: { document?: unknown }): boolean {
  const sections = (row?.document as { sections?: unknown[] } | undefined)?.sections;
  return Array.isArray(sections) && sections.length === 1;
}

export function savedTemplateEntries(
  rows: SavedTemplateRow[],
  open: (row: SavedTemplateRow) => BuilderDocument,
  o: ProposalLibraryOptions = {},
): TemplateEntry[] {
  return rows.map((r) => {
    const block = isSavedBlock(r);
    return {
      id: `saved:${r.id}`,
      title: r.name,
      purpose: block ? BLOCK_PURPOSE : SAVED_PURPOSE,
      businessTypes: ["Any business"],
      tags: block ? ["saved", "mine", "my blocks", "block"] : ["saved", "mine", "my templates"],
      useCase: r.description?.trim()
        ? r.description.trim()
        : block
          ? "One of your own saved blocks. Drop it into any document and change anything on it."
          : "One of your own saved templates. It opens exactly as you saved it, and anything on it can still be changed.",
      note: block ? undefined : templateHistoryLine(r.updatedAt),
      bestFor: block
        ? "The part you write the same way every time."
        : "Whatever you saved it for: your own wording, your own order, already agreed.",
      preview: () => proposalPreview(open(r), o),
    };
  });
}

/** The id a saved entry carries, back to the row it came from. */
export function savedIdOf(entryId: string): string | null {
  return entryId.startsWith("saved:") ? entryId.slice("saved:".length) : null;
}
