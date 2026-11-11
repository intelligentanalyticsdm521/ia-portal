/**
 * design/email/fromBuilderEmail.ts — an email made in the OLD email builder
 * (builder/adapters/email, retired 11 Nov 2026 for the one Creative Studio)
 * opened in Email Studio and Newsletter Studio.
 *
 * Brandon, 11 Nov 2026: "The idea is to have one Creative Studio so all the
 * different studios look and function the exact same, just with the
 * appropriate widgets." The old builder is deleted, so every email it made
 * opens HERE. Three shapes reach this file:
 *
 *   · an Email Studio design (ia-design-site, email mode): opened as it is;
 *   · a v2 builder document ({ v: 2, settings, sections }), the old builder's
 *     own: converted widget by widget (below), every original node kept in
 *     the widget's `ext.source`, so nothing it held is lost;
 *   · anything else (the server's old block tree, plain HTML written in the
 *     composer, a template that only has body_html): the HTML the row already
 *     sends is read into widgets by htmlToWidgets (design/email/webFormat.ts).
 *
 * NOTHING IS REWRITTEN IN PLACE. The row keeps what it has until somebody
 * saves it from the studio; only then does it hold the new design (and the
 * HTML compiled from it, which is what is sent). Code converts, never a model
 * (feedback_ai_writes_content_code_converts).
 *
 * Pure: no React, no DOM.
 */
import type { BuilderDocument, Section as BSection, Widget as BWidget } from "../../builder/model";
import { paragraphToHtml } from "../documents/bridge";
import { esc } from "../html";
import { iconName } from "../icons";
import { DEFAULT_THEME, type Column, type DesignSite, type Section, type SlotValue, type StyleSet, type ThemeRef, type WidgetNode } from "../schema";
import { readStudioDesign } from "./finish";
import { emailDesignFromDraft } from "./fromDraft";

type Json = Record<string, unknown>;

/** A stored email: whatever the row holds. */
export interface StoredEmail {
  /** lumen.campaign.document_json, lumen.newsletter_issue.document_json, lumen.message_template.blocks_json. */
  design?: unknown;
  /** The HTML the row sends today (content_html / body_html). */
  html?: string | null;
  subject?: string | null;
  preheader?: string | null;
}

const parse = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return null; }
};

/** True for the old builder's own document. */
export function isOldBuilderEmail(v: unknown): v is BuilderDocument {
  const o = parse(v) as Json | null;
  return !!o && typeof o === "object" && !Array.isArray(o) && Number(o.v) === 2 && Array.isArray(o.sections);
}

/** How a stored email opens in the studio: "studio" (as it is), "converted" (the old builder's), "html" (read from its HTML), "empty". */
export type OpenedFrom = "studio" | "converted" | "html" | "empty";

/**
 * THE ONE DOOR a stored email comes through on its way into Email Studio or
 * Newsletter Studio. Answers the design and where it came from.
 */
export function openStoredEmail(row: StoredEmail, o: { businessName: string; kind: "email" | "newsletter" }): { site: DesignSite; from: OpenedFrom } {
  const own = readStudioDesign(row.design);
  if (own) return { site: own, from: "studio" };
  const parsed = parse(row.design);
  if (isOldBuilderEmail(parsed)) {
    return { site: fromBuilderEmail(parsed, { name: o.businessName, kind: o.kind, subject: row.subject ?? "", preheader: row.preheader ?? "" }), from: "converted" };
  }
  const html = String(row.html ?? "").trim();
  const site = emailDesignFromDraft({ bodyHtml: html, subject: row.subject, preheader: row.preheader }, o.businessName);
  const withKind: DesignSite = { ...site, pages: site.pages.map((p, i) => (i === 0 ? { ...p, email: { ...p.email, kind: o.kind } } : p)) };
  return { site: withKind, from: html ? "html" : "empty" };
}

/* ── the old builder's document, widget by widget ──────────────────────── */

const str = (v: unknown): string => (v == null ? "" : String(v));

function alignOf(v: unknown): "left" | "center" | "right" | undefined {
  const s = str(v).toLowerCase();
  if (s.startsWith("cent")) return "center";
  if (s === "right") return "right";
  if (s === "left") return "left";
  return undefined;
}

function headingLevel(p: Json): string {
  const hs = str(p.header_size).toLowerCase();
  if (/^h[1-6]$/.test(hs)) return hs;
  const l = p.level;
  if (typeof l === "number" && l >= 1 && l <= 6) return `h${l}`;
  const s = str(l).toLowerCase();
  if (/^h[1-6]$/.test(s)) return s;
  if (/^[1-6]$/.test(s)) return `h${s}`;
  if (s.includes("page")) return "h1";
  if (s.includes("sub") || s.includes("small")) return "h3";
  return "h2";
}

function iconOf(raw: unknown): string {
  const n = iconName(raw);
  if (n !== "dot") return n;
  const s = str(raw).trim();
  return s ? iconName(`fas fa-${s.replace(/^fa-/, "")}`) : "dot";
}

function moneyText(p: Json): string {
  const sym = str(p.currency_symbol);
  const s = sym === "dollar" ? "$" : sym === "euro" ? "€" : sym === "pound" ? "£" : sym.length === 1 ? sym : "";
  const price = str(p.price).trim();
  return price ? `${s}${price}` : "";
}

/** The style a node keeps: its alignment and its color. */
function styleOf(p: Json): StyleSet | undefined {
  const align = alignOf(p.align);
  const color = str(p.colour ?? p.color).trim();
  const base: Json = {};
  if (align) base.align = align;
  if (/^#[0-9a-f]{3,8}$/i.test(color)) base.color = color;
  return Object.keys(base).length ? ({ base } as StyleSet) : undefined;
}

function node(id: string, type: string, content: Record<string, SlotValue>, source: BWidget, extra: Partial<WidgetNode> = {}): WidgetNode {
  const style = styleOf((source.props ?? {}) as Json);
  return { id, type, content, ...(style ? { style } : {}), ...extra, ext: { ...(extra.ext ?? {}), source } };
}

const link = (href: unknown) => ({ href: str(href).trim() || "#" });

/** One old widget → the studio's widgets (one, or a Box of several). */
export function convertWidget(w: BWidget, seen: Set<string>): WidgetNode[] {
  const p = (w.props ?? {}) as Json;
  // Ids are unique in a design; the old builder sometimes repeated one (a pasted block).
  let id = String(w.id || "w").replace(/[^A-Za-z0-9_-]/g, "-").replace(/^[^A-Za-z0-9]+/, "") || "w";
  while (seen.has(id)) id = `${id}-x`;
  seen.add(id);
  const wj = w as unknown as Json;
  const kids = (Array.isArray(wj.children) ? wj.children : Array.isArray(p.children) ? p.children : []) as BWidget[];
  switch (w.kind) {
    case "heading":
      return [node(id, "heading", { text: str(p.text), ...(str(p.link).trim() ? { link: link(p.link) } : {}) }, w, { options: { level: headingLevel(p) } })];
    case "paragraph":
      return [node(id, "text", { body: paragraphToHtml(p.text) }, w)];
    case "html":
      // The email set has no raw HTML block: the words keep their markup inside a text block.
      return [node(id, "text", { body: str(p.html) }, w)];
    case "button": {
      const style = str(p.style).toLowerCase();
      return [node(id, "button", { label: str(p.label) || "Read more", link: link(p.url) }, w, { options: { variant: style.includes("outline") ? "outline" : style.includes("text") || style.includes("link") ? "ghost" : "primary" } })];
    }
    case "image":
      return [node(id, "image", { image: { src: str(p.src), alt: str(p.alt) }, ...(str(p.caption) ? { caption: str(p.caption) } : {}), ...(str(p.url ?? p.link).trim() ? { link: link(p.url ?? p.link) } : {}) }, w)];
    case "divider":
      return [node(id, "divider", {}, w)];
    case "spacer":
      return [node(id, "spacer", {}, w, { options: { height: Number(p.height) || 24 } })];
    case "alert": {
      const t = str(p.type).toLowerCase();
      return [node(id, "alert", { title: str(p.title), body: paragraphToHtml(p.text) }, w, { options: { kind: ["success", "warning", "danger"].includes(t) ? t : t === "error" ? "danger" : "info" } })];
    }
    case "star_rating":
      return [node(id, "rating", { value: Math.max(0, Math.min(5, Number(p.rating) / (Number(p.scale) || 5) * 5)) || 0, label: str(p.title) }, w)];
    case "personal_note": {
      const body = [str(p.greeting), str(p.text), str(p.signoff)].filter((x) => x.trim()).map((x) => paragraphToHtml(x)).join("");
      return [node(id, "text", { body }, w)];
    }
    case "icon_box":
      return [{
        id, type: "group", content: {}, options: { direction: "column", gap: 6 }, ext: { source: w },
        children: [
          { id: `${id}-icon`, type: "icon-list", content: { items: [{ text: str(p.title), icon: iconOf(p.icon) }] } },
          { id: `${id}-text`, type: "text", content: { body: paragraphToHtml(p.description) } },
        ],
      }];
    case "card": {
      const feats = (Array.isArray(p.features_list) ? p.features_list : []) as Json[];
      const price = moneyText(p);
      const children: WidgetNode[] = [];
      if (p.show_ribbon && str(p.ribbon_title)) children.push({ id: `${id}-ribbon`, type: "text", content: { body: `<p><strong>${esc(str(p.ribbon_title))}</strong></p>` } });
      children.push({ id: `${id}-title`, type: "heading", content: { text: str(p.heading) }, options: { level: "h3" } });
      if (price) children.push({ id: `${id}-price`, type: "text", content: { body: `<p><strong>${esc(price)}</strong>${str(p.period) ? ` ${esc(str(p.period))}` : ""}</p>` } });
      if (str(p.description)) children.push({ id: `${id}-desc`, type: "text", content: { body: paragraphToHtml(p.description) } });
      if (feats.length) children.push({ id: `${id}-feats`, type: "icon-list", content: { items: feats.map((f) => ({ text: str(f.item_text ?? f.text), icon: "check" })) } });
      return [{ id, type: "group", content: {}, options: { direction: "column", gap: 8 }, ext: { source: w }, children }];
    }
    case "article_card":
    case "product_card": {
      const items = ((Array.isArray(p.items) ? p.items : []) as Json[]).filter((it) => Object.values(it).some((v) => str(v).trim()));
      const boxes: WidgetNode[] = items.map((it, i) => {
        const title = str(it.title ?? it.name);
        const words = str(it.excerpt ?? it.blurb);
        const price = str(it.price).trim();
        const body = `${paragraphToHtml(words)}${price ? `<p><strong>${esc(price)}</strong>${str(it.cadence) ? ` ${esc(str(it.cadence))}` : ""}</p>` : ""}`;
        const label = str(it.linkLabel ?? it.ctaLabel).trim();
        return {
          id: `${id}-${i + 1}`, type: "image-box",
          content: { image: { src: str(it.image), alt: str(it.alt) }, title, body, ...(str(it.url).trim() ? { link: link(it.url) } : {}), ...(label ? { linkLabel: label } : {}) },
        };
      });
      return [{ id, type: "group", content: {}, options: { direction: p.layout === "cards" ? "row" : "column", gap: 16 }, ext: { source: w }, children: boxes }];
    }
    case "social_links": {
      const links = ((Array.isArray(p.links) ? p.links : []) as Json[]).map((l) => ({ network: str(l.network ?? l.platform).toLowerCase() || "website", link: link(l.url ?? l.href) }));
      return [node(id, "social-icons", { links }, w)];
    }
    case "email_footer":
      return [node(id, "email-footer", {
        ...(str(p.businessName).trim() ? { business: str(p.businessName) } : {}),
        ...(str(p.address).trim() ? { address: str(p.address) } : {}),
        ...(str(p.note).trim() ? { why: str(p.note) } : {}),
        ...(str(p.unsubscribeLabel).trim() ? { unsubscribe: str(p.unsubscribeLabel) } : {}),
      }, w)];
    case "container": {
      const children = kids.flatMap((k) => convertWidget(k, seen));
      const st = (wj.style ?? {}) as Json;
      const row = str(st.direction) === "row";
      return [{ id, type: "group", content: {}, options: { direction: row ? "row" : "column", gap: Number(st.gap) || 12 }, ext: { source: w }, children }];
    }
    default: {
      // A kind the email set has no widget for: its words, kept, in a text block (the original rides in ext.source).
      const words = Object.values(p).filter((v) => typeof v === "string" && v.trim() && !/^(#|https?:|\d+$)/.test(v)).map((v) => paragraphToHtml(v)).join("");
      return [node(id, "text", { body: words }, w)];
    }
  }
}

function hasFooter(sections: Section[]): boolean {
  const walk = (ws: WidgetNode[]): boolean => ws.some((w) => w.type === "email-footer" || (!!w.children && walk(w.children)));
  return sections.some((s) => s.columns.some((c) => walk(c.widgets)));
}

/**
 * The old builder's email → an Email Studio design. Every section, column and
 * widget keeps its id where it can; the original node is in `ext.source`.
 * A marketing email always ends on the footer (an old one without it gets it).
 */
export function fromBuilderEmail(bd: BuilderDocument, o: { name: string; kind: "email" | "newsletter"; subject?: string; preheader?: string }): DesignSite {
  const seen = new Set<string>();
  const theme: ThemeRef = o.kind === "newsletter" ? { skin: "archive", scheme: "light", preset: "classic", useBrandColors: true } : { ...DEFAULT_THEME };
  const sections: Section[] = (bd.sections ?? []).map((s: BSection, si) => {
    const sid = (String(s.id || `s${si}`).replace(/[^A-Za-z0-9_-]/g, "-") || `s${si}`);
    const columns: Column[] = (s.columns ?? []).map((c, ci) => ({
      id: String(c.id || `${sid}-c${ci}`).replace(/[^A-Za-z0-9_-]/g, "-"),
      widgets: (c.widgets ?? []).flatMap((w) => convertWidget(w, seen)),
    }));
    const bg = str((s as unknown as Json).background).trim();
    return {
      id: sid, ...(s.label ? { label: s.label } : {}),
      ...((s as unknown as Json).theme === "dark" ? { invert: true } : {}),
      ...(/^#[0-9a-f]{3,8}$/i.test(bg) ? { style: { base: { background: bg } } as StyleSet } : {}),
      columns: columns.length ? columns : [{ id: `${sid}-c0`, widgets: [] }],
      ext: { source: { ...s, columns: undefined } },
    };
  });
  if (!hasFooter(sections)) {
    sections.push({ id: "footer", label: "Footer", columns: [{ id: "footer-c1", widgets: [{ id: "divider-foot", type: "divider", content: {} }, { id: "email-footer-1", type: "email-footer", content: {} }] }] });
  }
  const subject = str(o.subject).trim();
  return {
    schema: "ia-design-site", version: 1, id: "email", name: o.name || "Your Business", lang: "en-US", theme, header: [], footer: [],
    pages: [{
      schema: "ia-design", version: 1, mode: "email", id: "email", title: subject || (o.kind === "newsletter" ? "Issue" : "Email"), theme,
      email: { kind: o.kind, subject, preheader: str(o.preheader) },
      sections,
      ext: { convertedFrom: "builder-v2", settings: bd.settings },
    }],
  };
}
