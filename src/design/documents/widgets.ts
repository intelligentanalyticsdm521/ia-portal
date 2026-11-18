/**
 * design/documents/widgets.ts — the Documents mode's own widgets: Line items,
 * Totals, Data field, Signature, Page break, and the Proposal block that draws
 * an existing proposal's widget with the proposal renderer.
 *
 * MONEY IS COUNTED IN ONE PLACE. Line items and Totals project the document
 * into the proposal shape (bridge.ts) and ask builder/totals.ts, the same
 * module the proposal builder, the customer's page and (mirrored) oliver-api's
 * PDF use. Comparison cards never sum; a totals widget counts the lines above
 * it; tax on the subtotal, then the discount — all of that is totals.ts's.
 */
import { DOCUMENT_CSS, makeContext, renderWidget, type RenderContext } from "../../builder/render";
import { lineTotals, money, widgetTotals } from "../../builder/totals";
import type { BuilderDocument, Widget as BWidget } from "../../builder/model";
import { esc, minCss, sanitizeRich } from "../html";
import { list, opt, slot, str, type RenderCtx, type WidgetDef } from "../widgets/types";
import { lineItemWidgets, toBuilderDocument } from "./bridge";
import { adapterText, widgetsFor, WIDGETS_BY_KIND } from "../../builder/registry";

const DOC: WidgetDef["modes"] = ["document"];

function projection(ctx: RenderCtx): BuilderDocument {
  const cached = ctx.extras?.projection as BuilderDocument | undefined;
  return cached ?? toBuilderDocument(ctx.doc);
}

function currency(ctx: RenderCtx): string {
  return String(ctx.extras?.currency ?? "USD");
}

export const LINE_ITEMS: WidgetDef = {
  type: "line-items", label: "Line items", group: "Document", modes: DOC, elementor: ["price-list"],
  hint: "What the customer is buying. Counted by the same money rules as every proposal.",
  slots: {
    heading: { type: "text", label: "Heading", default: "" },
    items: {
      type: "list", label: "Lines",
      item: {
        name: { type: "text", label: "What it is" }, description: { type: "text", label: "Detail" },
        quantity: { type: "number", label: "Quantity" }, unit_price: { type: "number", label: "Price each" },
        cadence: { type: "text", label: "Billed (monthly, yearly…)" },
      },
      default: [{ name: "Service", quantity: 1, unit_price: 100 }],
    },
  },
  options: { showQuantity: { label: "Show quantity and price each", type: "bool", default: true } },
  css: ".ds-lines{width:100%;border-collapse:collapse;font-size:.95rem}.ds-lines th{text-align:left;font-size:.75rem;letter-spacing:.06em;text-transform:uppercase;color:var(--ds-muted);border-bottom:2px solid var(--ds-border);padding:.5em .4em}.ds-lines td{border-bottom:1px solid var(--ds-border);padding:.6em .4em;vertical-align:top}.ds-lines .ds-n{text-align:right;white-space:nowrap}.ds-lines small{display:block;color:var(--ds-muted)}.ds-lines-h{font-family:var(--ds-font-heading);font-size:1.1rem;margin:0 0 .5em}",
  render(w, ctx) {
    const rows = list(slot(w, LINE_ITEMS, "items"));
    const priced = lineTotals({ v: 2, settings: { style: "plain" }, sections: [{ id: "x", label: "", numbered: false, layout: 1, width: "contained", background: "", padding: 0, theme: "light", visibility: "customer", columns: [{ id: "c", widgets: lineItemWidgets(w) }] }] } as unknown as BuilderDocument);
    const showQ = opt(w, LINE_ITEMS, "showQuantity") !== false;
    const cur = currency(ctx);
    const body = rows.map((r, i) => {
      const t = priced[i];
      const desc = t?.description ?? str(r.name);
      return `<tr><td>${esc(desc)}${r.description ? `<small>${esc(str(r.description))}</small>` : ""}</td>${showQ ? `<td class="ds-n">${esc(String(t?.quantity ?? r.quantity ?? ""))}</td><td class="ds-n">${esc(money(Number(t?.unit_price ?? r.unit_price ?? 0), cur))}</td>` : ""}<td class="ds-n">${esc(money(Number(t?.line_total ?? 0), cur))}</td></tr>`;
    }).join("");
    const head = str(w.content.heading);
    return `<div${ctx.root("ds-lines-w")}>${head ? `<h3 class="ds-lines-h">${esc(head)}</h3>` : ""}<table class="ds-lines"><thead><tr><th>Item</th>${showQ ? '<th class="ds-n">Qty</th><th class="ds-n">Each</th>' : ""}<th class="ds-n">Amount</th></tr></thead><tbody>${body}</tbody></table></div>`;
  },
};

export const TOTALS: WidgetDef = {
  type: "totals", label: "Totals", group: "Document", modes: DOC, elementor: [],
  hint: "Adds up the lines above it: subtotal, tax, discount, total.",
  slots: {},
  options: {
    taxRatePercent: { label: "Tax rate (%)", type: "number", default: "", min: 0, max: 30 },
    discountPercent: { label: "Discount (%)", type: "number", default: 0, min: 0, max: 100 },
  },
  css: ".ds-totals{margin-left:auto;min-width:16em;max-width:22em;display:grid;gap:.3em;font-size:.95rem}.ds-totals div{display:flex;justify-content:space-between;gap:2em}.ds-totals .ds-grand{border-top:2px solid var(--ds-text);padding-top:.4em;font-weight:800;font-size:1.15rem}",
  render(w, ctx) {
    const bd = projection(ctx);
    const props: Record<string, unknown> = {};
    const tax = w.options?.taxRatePercent;
    if (tax !== undefined && tax !== "") { props.tax_mode = "document"; props.tax_rate = Number(tax); }
    if (Number(w.options?.discountPercent)) props.discountPercent = Number(w.options!.discountPercent);
    const t = widgetTotals(bd, w.id, props);
    const cur = currency(ctx);
    const row = (label: string, v: number, cls = "") => `<div${cls ? ` class="${cls}"` : ""}><span>${esc(label)}</span><span>${esc(money(v, cur))}</span></div>`;
    const subtotal = Number(t.subtotal ?? 0);
    const taxAmt = Number(t.tax ?? 0);
    const disc = Number(t.discount ?? 0);
    // Never one sum across billing bases: a total per basis (D-SNOW-TEMPLATE-NEVER-TOTALS).
    if (t.groups) return `<div${ctx.root("ds-totals")}>${t.groups.map((g) => row(g.label, g.amount, "ds-grand")).join("")}</div>`;
    return `<div${ctx.root("ds-totals")}>${row("Subtotal", subtotal)}${taxAmt ? row(`Tax${t.settings.taxRatePercent != null ? ` (${t.settings.taxRatePercent}%)` : ""}`, taxAmt) : ""}${disc ? row("Discount", -disc) : ""}${row("Total", Number(t.total ?? 0), "ds-grand")}</div>`;
  },
};

export const DATA_FIELD: WidgetDef = {
  type: "data-field", label: "Data field", group: "Document", modes: DOC, elementor: ["theme-post-custom-field"],
  hint: "A fact filled from the deal or the client: {{customer.name}}, {{property.address}}, {{contract.start_date}}.",
  slots: { label: { type: "text", label: "Label", default: "Customer" }, text: { type: "text", label: "Value (Insert field below picks one)", default: "{{customer.name}}" } },
  css: ".ds-field{margin:0;display:flex;gap:.6em}.ds-field b{min-width:9em;color:var(--ds-muted);font-weight:600}",
  render(w, ctx) {
    const label = str(w.content.label);
    return `<p${ctx.root("ds-field")}>${label ? `<b>${esc(label)}</b>` : ""}<span>${esc(str(slot(w, DATA_FIELD, "text")))}</span></p>`;
  },
};

export const SIGNATURE: WidgetDef = {
  type: "signature", label: "Signature", group: "Document", modes: DOC, elementor: [],
  slots: {
    heading: { type: "text", label: "Heading", default: "Agreement" },
    body: { type: "richtext", label: "Words above the lines", default: "<p>By signing, both parties agree to the terms above.</p>", multiline: true },
    leftLabel: { type: "text", label: "First signer", default: "For the business" },
    rightLabel: { type: "text", label: "Second signer", default: "Customer" },
    signedName: { type: "text", label: "Signed by (filled when signed)" },
    signedOn: { type: "text", label: "Signed on (filled when signed)" },
  },
  css: ".ds-sign{display:grid;gap:1em;break-inside:avoid}.ds-sign h3{margin:0;font-family:var(--ds-font-heading)}.ds-sign-rows{display:grid;grid-template-columns:1fr 1fr;gap:2.5em}.ds-sign-line{border-bottom:1.5px solid var(--ds-text);min-height:2.6em;display:flex;align-items:flex-end;font-family:'Brush Script MT',cursive;font-size:1.5rem}.ds-sign-l{font-size:.8rem;color:var(--ds-muted);margin-top:.3em}@media (max-width:767px){.ds-sign-rows{grid-template-columns:1fr}}",
  render(w, ctx) {
    const signed = str(w.content.signedName);
    const on = str(w.content.signedOn);
    const line = (label: string, value: string) => `<div><div class="ds-sign-line">${esc(value)}</div><div class="ds-sign-l">${esc(label)} · Signature</div><div class="ds-sign-line" style="font-family:inherit;font-size:1rem">${value && on ? esc(on) : ""}</div><div class="ds-sign-l">Date</div></div>`;
    return `<div${ctx.root("ds-sign")}><h3>${esc(str(slot(w, SIGNATURE, "heading")))}</h3><div class="ds-t">${sanitizeRich(str(slot(w, SIGNATURE, "body")))}</div><div class="ds-sign-rows">${line(str(slot(w, SIGNATURE, "leftLabel")), "")}${line(str(slot(w, SIGNATURE, "rightLabel")), signed)}</div></div>`;
  },
};

export const PAGE_BREAK: WidgetDef = {
  type: "page-break", label: "Page break", group: "Document", modes: DOC, elementor: [],
  slots: {},
  css: ".ds-pb{break-after:page;height:0}@media screen{.ds-pb{border-top:1px dashed var(--ds-border);margin:1em 0;position:relative}.ds-pb::after{content:'New page';position:absolute;right:0;top:-.7em;font-size:.7rem;background:var(--ds-bg);color:var(--ds-muted);padding:0 .4em}}",
  render(_w, ctx) {
    return `<div${ctx.root("ds-pb")} aria-hidden="true"></div>`;
  },
};

/**
 * A widget from an existing proposal the engine does not draw itself yet,
 * drawn by the proposal renderer with the proposal's own context, so its
 * words, money and signature read exactly as they do in the proposal builder.
 */
export const PROPOSAL_BLOCK: WidgetDef = {
  type: "proposal-block", label: "Proposal part", group: "Document", modes: DOC, elementor: [],
  hint: "A part of an existing proposal, shown as the proposal builder draws it.",
  slots: { kind: { type: "data", label: "Kind" } },
  // One class, written after DOCUMENT_CSS's .bx-doc and before the widget's own .d-ID rule: the
  // Style tab's background, color and size win (18 Nov 2026; two classes here beat them all).
  css: minCss(DOCUMENT_CSS) + ".ds-legacy{background:transparent;color:inherit;font-size:inherit}",
  render(w, ctx) {
    const source = (w.ext?.source ?? null) as BWidget | null;
    if (!source) return "";
    const rc = (ctx.extras?.proposalCtx as RenderContext | undefined) ?? makeContext(projection(ctx), { mode: "view", merge: (ctx.data ?? {}) as Record<string, string> });
    return `<div${ctx.root("ds-legacy bx-doc")}>${renderWidget(source, rc)}</div>`;
  },
};

/* ── DOCUMENT STUDIO'S PROPOSAL PARTS (one Creative Studio, 11 Nov 2026) ──
   Brandon: "Document Studio is the Design Studio but for documents like
   proposals. This is where we allow property maps, product pulls, etc."
   Every proposal widget the proposal pipeline prices, stores and prints
   (Products & services, priced lines, Totals, Signature, Property Maps,
   Custom field, the Pro and General parts) is in the ONE registry here,
   tagged for Documents: the panel offers it like any other widget, and what
   it puts on the page is that proposal widget kept whole (a Proposal part,
   drawn by the proposal renderer, saved and printed by oliver-api exactly as
   before). Its settings are the proposal widget's own controls, which
   Document Studio's host draws in the panel (builder/proposal/ProposalStudio).
   The kinds the engine draws itself (Heading, Text, Image, Button, Divider,
   Spacer, Icon list, Page break, Container) are the engine's own widgets. */

/** The proposal kinds the engine's own widgets already are (bridge.ts forward). */
const ENGINE_KINDS = new Set(["container", "grid", "heading", "paragraph", "image", "button", "divider", "spacer", "list", "page_break"]);

/** A panel type for one proposal kind. */
export const PROPOSAL_PART = "proposal:";
export const proposalPartType = (kind: string) => `${PROPOSAL_PART}${kind}`;
export const kindOfPart = (type: string): string | null => (type.startsWith(PROPOSAL_PART) ? type.slice(PROPOSAL_PART.length) : null);

/** Terms from the business's clause library: a door only (the studio opens the clause picker). */
export const TERMS_DOOR = "proposal-terms";

const cloneJson = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? {}));

function partGroup(category: string): WidgetDef["group"] {
  if (category === "Basic") return "Basic";
  if (category === "General" || category === "Pro") return "General";
  return "Document";
}

export const PROPOSAL_PARTS: WidgetDef[] = [
  ...widgetsFor("proposal").filter((d) => !ENGINE_KINDS.has(d.kind) && !d.hidden).map((d): WidgetDef => ({
    type: proposalPartType(d.kind), label: d.label, group: partGroup(d.category), modes: DOC, elementor: [], slots: {}, css: "",
    hint: adapterText(d.description, "proposal"),
    make: (id) => ({ id, type: "proposal-block", content: { kind: d.kind }, ext: { source: { id, kind: d.kind, props: cloneJson(d.defaults) } } }),
    // Never on a page as itself: what it makes is a Proposal part.
    render: () => "",
  })),
  {
    type: TERMS_DOOR, label: "Terms", group: "Document", modes: DOC, elementor: [], slots: {}, css: "",
    hint: "Your saved terms, picked from your library. They land as ordinary text you can change.",
    make: (id) => ({ id, type: "heading", content: { text: "Terms" }, options: { level: "h2" } }),
    render: () => "",
  },
];

/** The settings panel's name for a placed Proposal part: the proposal widget's own name. */
PROPOSAL_BLOCK.titleOf = (w) => {
  const kind = String((w.ext?.source as { kind?: string } | undefined)?.kind ?? w.content?.kind ?? "");
  return WIDGETS_BY_KIND[kind]?.label ?? "Proposal part";
};

export const DOCUMENT_WIDGETS: WidgetDef[] = [LINE_ITEMS, TOTALS, DATA_FIELD, SIGNATURE, PAGE_BREAK, PROPOSAL_BLOCK, ...PROPOSAL_PARTS];
