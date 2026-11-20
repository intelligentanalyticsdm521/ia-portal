/**
 * design/landing/fromLanding.ts — a SPARK landing page in Landing Page Studio
 * (the one Design Studio in its Landing config, website widgets), and the
 * page LUMEN serves for it.
 *
 * One Creative Studio (Brandon, 11 Nov 2026): the older landing builder
 * (builder/adapters/landing/LandingBuilder) is deleted, so every page it made
 * opens here. lumen.landing_page.blocks_json holds one of three shapes:
 *
 *   · a Landing Page Studio design: { schema: "ia-design-site", ... } with the
 *     page it publishes as `published` (the HTML LUMEN serves, compiled here
 *     by our own code; LUMEN puts its spam guard and the visit's tracking into
 *     the form when it serves it);
 *   · the older builder's v2 document, or the first editor's flat array of
 *     five kinds: read by the older reader (openLandingDocument), then
 *     converted widget by widget, every original node kept in `ext.source`.
 *
 * NOTHING IS REWRITTEN IN PLACE: a page keeps what it has, and LUMEN keeps
 * serving it as before, until somebody saves it from the studio.
 *
 * Pure: no React, no DOM.
 */
import type { BuilderDocument, Widget as BWidget } from "../../builder/model";
import { openLandingDocument } from "../../builder/adapters/landing/landingRender";
import type { BrandKit } from "../../lib/brandKit";
import { compilePage, stripAnnotations } from "../compile";
import { paragraphToHtml } from "../documents/bridge";
import { DEFAULT_THEME, type Column, type DesignSite, type Section, type SlotValue, type StyleSet, type WidgetNode } from "../schema";

type Json = Record<string, unknown>;
const str = (v: unknown): string => (v == null ? "" : String(v));

/** True for a Landing Page Studio design. */
export function isLandingDesign(v: unknown): v is DesignSite & { published?: { html: string } } {
  const o = (typeof v === "string" ? safeParse(v) : v) as { schema?: unknown; pages?: Array<{ mode?: unknown }> } | null;
  return !!o && o.schema === "ia-design-site" && Array.isArray(o.pages) && o.pages[0]?.mode === "website";
}

function safeParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}

function alignOf(v: unknown): "left" | "center" | "right" | undefined {
  const s = str(v).toLowerCase();
  if (s.startsWith("cent")) return "center";
  if (s === "right") return "right";
  if (s === "left") return "left";
  return undefined;
}

function styleAlign(v: unknown): StyleSet | undefined {
  const a = alignOf(v);
  return a ? { base: { align: a } } : undefined;
}

const FIELD_KIND: Record<string, { label: string; kind: string; required: boolean }> = {
  name: { label: "Name", kind: "text", required: true },
  email: { label: "Email", kind: "email", required: true },
  phone: { label: "Phone", kind: "tel", required: false },
  message: { label: "How can we help?", kind: "textarea", required: false },
  company: { label: "Company", kind: "text", required: false },
  address: { label: "Address", kind: "text", required: false },
};

/** One older landing widget → the studio's widgets. */
export function convertLandingWidget(w: BWidget, seen: Set<string>): WidgetNode[] {
  const p = (w.props ?? {}) as Json;
  let id = String(w.id || "w").replace(/[^A-Za-z0-9_-]/g, "-").replace(/^[^A-Za-z0-9]+/, "") || "w";
  while (seen.has(id)) id = `${id}-x`;
  seen.add(id);
  const ext = { source: w };
  const kids = ((w as unknown as Json).children as BWidget[] | undefined) ?? [];
  switch (w.kind) {
    case "hero": {
      const out: WidgetNode[] = [{ id, type: "heading", content: { text: str(p.headline) }, options: { level: "h1" }, ...(styleAlign(p.align) ? { style: styleAlign(p.align) } : {}), ext }];
      if (str(p.sub).trim()) out.push({ id: `${id}-sub`, type: "text", content: { body: paragraphToHtml(p.sub) }, ...(styleAlign(p.align) ? { style: styleAlign(p.align) } : {}) });
      if (str(p.image).trim()) out.push({ id: `${id}-img`, type: "image", content: { image: { src: str(p.image), alt: str(p.alt) } } });
      return out;
    }
    case "heading": {
      const l = str(p.level).toLowerCase();
      const level = l.includes("page") || p.level === 1 ? "h1" : l.includes("sub") || p.level === 3 ? "h3" : "h2";
      return [{ id, type: "heading", content: { text: str(p.text) }, options: { level }, ...(styleAlign(p.align) ? { style: styleAlign(p.align) } : {}), ext }];
    }
    case "paragraph":
    case "text":
    case "footer_note":
      return [{ id, type: "text", content: { body: paragraphToHtml(p.text ?? p.body) }, ...(w.kind === "footer_note" ? { style: { base: { align: "center", fontSize: 13 } } as StyleSet } : {}), ext }];
    case "list":
    case "bullets": {
      const items = (Array.isArray(p.items) ? p.items : []).map((x) => ({ text: str(typeof x === "object" && x ? (x as Json).text : x), icon: "check" as SlotValue }));
      return [{ id, type: "icon-list", content: { items: items as unknown as SlotValue }, ext }];
    }
    case "testimonial":
      return [{ id, type: "testimonial", content: { quote: str(p.quote), name: str(p.attribution ?? p.name), stars: Number(p.rating) || 0 }, ext }]; // no rating on the page = no stars (20 Nov 2026: this invented five)
    case "form": {
      const names = (Array.isArray(p.fields) ? p.fields : ["name", "email", "phone", "message"]).map((f) => str(typeof f === "object" && f ? (f as Json).name : f)).filter(Boolean);
      const fields = names.map((n) => ({ name: n, ...(FIELD_KIND[n] ?? { label: n.replace(/_/g, " "), kind: "text", required: false }) }));
      const out: WidgetNode[] = [];
      if (str(p.heading).trim()) out.push({ id: `${id}-h`, type: "heading", content: { text: str(p.heading) }, options: { level: "h2" } });
      out.push({ id, type: "form", content: { fields: fields as unknown as SlotValue, submit: str(p.submit_label) || "Send", purpose: "contact" }, ext });
      return out;
    }
    case "social_links": {
      const links = ((Array.isArray(p.links) ? p.links : []) as Json[]).map((l) => ({ network: str(l.network ?? l.platform).toLowerCase() || "website", link: { href: str(l.url ?? l.href) || "#" } }));
      return [{ id, type: "social-icons", content: { links: links as unknown as SlotValue }, ext }];
    }
    case "image":
      return [{ id, type: "image", content: { image: { src: str(p.src), alt: str(p.alt) }, ...(str(p.caption) ? { caption: str(p.caption) } : {}) }, ext }];
    case "button":
    case "cta":
      return [{ id, type: "button", content: { label: str(p.label ?? p.text) || "Get in touch", link: { href: str(p.url ?? p.href) || "#" } }, ...(styleAlign(p.align) ? { style: styleAlign(p.align) } : {}), ext }];
    case "divider":
      return [{ id, type: "divider", content: {}, ext }];
    case "spacer":
      return [{ id, type: "spacer", content: {}, options: { height: Number(p.height) || 24 }, ext }];
    case "container":
      return [{ id, type: "group", content: {}, options: { direction: str(((w as unknown as Json).style as Json | undefined)?.direction) === "row" ? "row" : "column", gap: 16 }, children: kids.flatMap((k) => convertLandingWidget(k, seen)), ext: { source: { ...w, children: null } } }];
    default:
      // A kind a landing page cannot show on its own (a website's post list, a
      // saved template): kept, unseen, in ext.source, so nothing is lost.
      return [{ id, type: "text", content: { body: "" }, ext, label: `Kept from the older builder (${w.kind})` }];
  }
}

/** The older builder's landing document → a Landing Page Studio design (one page). */
export function fromLandingDocument(bd: BuilderDocument, o: { name: string; title: string }): DesignSite {
  const seen = new Set<string>();
  const theme = { ...DEFAULT_THEME };
  const sections: Section[] = (bd.sections ?? []).map((s, si) => {
    const sid = String(s.id || `s${si}`).replace(/[^A-Za-z0-9_-]/g, "-") || `s${si}`;
    const columns: Column[] = (s.columns ?? []).map((c, ci) => ({ id: String(c.id || `${sid}-c${ci}`).replace(/[^A-Za-z0-9_-]/g, "-"), widgets: (c.widgets ?? []).flatMap((w) => convertLandingWidget(w, seen)) }));
    return { id: sid, ...(s.label ? { label: s.label } : {}), ...((s as unknown as Json).theme === "dark" ? { invert: true } : {}), columns: columns.length ? columns : [{ id: `${sid}-c0`, widgets: [] }], ext: { source: { ...s, columns: undefined } } };
  });
  return {
    schema: "ia-design-site", version: 1, id: "landing", name: o.name || "Your Business", lang: "en-US", theme, header: [], footer: [],
    pages: [{ schema: "ia-design", version: 1, mode: "website", id: "landing", title: o.title || "Landing page", theme, sections, ext: { convertedFrom: "landing-v2", settings: bd.settings } }],
  };
}

/** How a stored landing page opens in the studio: as it is, converted, or nothing (the start screen). */
export function openStoredLanding(row: { blocks_json?: unknown; name?: string | null; title?: string | null }, businessName: string): { site: DesignSite | null; from: "studio" | "converted" | "empty" } {
  const raw = typeof row.blocks_json === "string" ? safeParse(row.blocks_json) : row.blocks_json;
  if (isLandingDesign(raw)) {
    const { published: _p, ...site } = raw as DesignSite & { published?: unknown };
    void _p;
    return { site: site as DesignSite, from: "studio" };
  }
  const empty = raw == null || (Array.isArray(raw) && raw.length === 0);
  if (empty) return { site: null, from: "empty" };
  const bd = openLandingDocument(raw);
  if (!bd.sections?.length) return { site: null, from: "empty" };
  return { site: fromLandingDocument(bd, { name: businessName, title: str(row.title) || str(row.name) }), from: "converted" };
}

/** The address LUMEN takes this page's form at. */
export function landingFormAction(tenantId: string, slug: string): string {
  return `/api/v1/landing/${encodeURIComponent(tenantId)}/${encodeURIComponent(slug)}/submit`;
}

/**
 * The page LUMEN serves: compiled by our code (design/compile.ts), one file
 * (its CSS and its few scripts inline), the form posting to LUMEN.
 */
export function publishedLandingHtml(site: DesignSite, o: { kit?: BrandKit; formAction: string }): string {
  const doc = site.pages[0];
  const c = compilePage({ ...doc, theme: site.theme ?? doc.theme }, { kit: o.kit, site: { ...site, header: [], footer: [], parts: [] }, formAction: o.formAction });
  let html = c.html;
  if (c.cssFile) html = html.replace(/<link rel="stylesheet" href="[^"]*">/, `<style>${c.css}</style>`);
  if (c.jsFile) html = html.replace(/<script src="[^"]*" defer><\/script>/, c.js ? `<script>${c.js.replace(/<\/script/gi, "<\\/script")}</script>` : "");
  return stripAnnotations(html);
}

/** What blocks_json holds for a page saved from the studio: the design and the page it publishes. */
export function landingBlocks(site: DesignSite, html: string): DesignSite & { published: { html: string; at: string } } {
  return { ...site, published: { html, at: new Date().toISOString() } };
}
