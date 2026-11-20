/**
 * design/samples/siteStarts.ts — the starting points Website Studio offers
 * (approved mockup 6 Nov 2026, screens 3 and 8): page templates under the
 * chips Home, About, Services, Contact, Landing / offer, Gallery, Blog list;
 * post templates; header templates under Logo left, menu right / Centered
 * logo / With a top bar (phone, hours) / With a button; footer templates.
 * 15 Nov 2026 (approved mockup MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15): four
 * more footers from sites we run (Call to action with a form, Link columns,
 * Columns with service areas, Logo, address and phone).
 *
 * Every one is built from the business's own details (its name, the
 * website's menu, its booking link) with the builder's own widgets, so it
 * opens in the site's theme, colors and fonts. Words are placeholders the
 * owner replaces. Pure: no DOM.
 */
import type { DesignSite, Section, StyleSet, WidgetNode } from "../schema";
import { DEFAULT_THEME } from "../schema";

export interface StartContext {
  /** The business name. */
  name: string;
  /** The website's menu (design/siteParts.ts siteMenuItems). */
  menu: Record<string, unknown>[];
  /** The booking page and its button words, when the business has one. */
  booking?: { label: string; href: string } | null;
  /** The phone number, when known. */
  phone?: string;
  /** The business's address in one line, when known (lib/businessContact.ts). */
  address?: string | null;
  /** The opening hours in one line ("Mon to Fri, 8am to 5pm"), when known (lib/businessContact.ts). */
  hours?: string | null;
  /**
   * The name of the agency serving the business (lib/agencyName.ts
   * useAgencyName, platform-api GET /consulting/agency), for the "Designed
   * and powered by" line. White label: the agency's own name, never ours.
   * Absent or empty: no agency, and the line is left out.
   */
  agency?: string | null;
  /** The year the small print says (© 2026). Absent: this year, when the start is picked. */
  year?: number;
}

export type StartKind = "page" | "post" | "header" | "footer";

export interface SiteStart {
  id: string;
  kind: StartKind;
  name: string;
  /** The picker's chips this one is under. */
  categories: string[];
  useCase: string;
  bestFor: string;
  sections: (c: StartContext) => Section[];
}

/** The chips, exactly as the mockup shows them. */
export const PAGE_CHIPS = ["Home", "About", "Services", "Contact", "Landing / offer", "Gallery", "Blog list"];
export const HEADER_CHIPS = ["Logo left, menu right", "Centered logo", "With a top bar (phone, hours)", "With a button"];
export const FOOTER_CHIPS: string[] = [];
export const POST_CHIPS: string[] = [];

/* ── small builders (ids are per template; a template is always copied with fresh ids) ── */

function ids(prefix: string) {
  let n = 0;
  return (t: string) => `${prefix}-${t}-${++n}`;
}
const w = (id: string, type: string, content: Record<string, unknown> = {}, options?: Record<string, string | number | boolean>): WidgetNode =>
  ({ id, type, content: content as WidgetNode["content"], ...(options ? { options } : {}) });
const sec = (id: string, columns: WidgetNode[][], extra: Partial<Section> = {}): Section =>
  ({ id, ...extra, columns: columns.map((widgets, i) => ({ id: `${id}-c${i + 1}`, widgets })) });

const bookingButton = (n: (t: string) => string, c: StartContext, fallback = "Get a quote") =>
  w(n("button"), "button", { label: c.booking?.label || fallback, link: { href: c.booking?.href || "/contact/" } });

/**
 * A review section's starting words (20 Nov 2026, D-ARION-STUDIO-TEMPLATE-FAKE-REVIEW): never a
 * made-up review. Brandon, 6 Nov 2026: "we are not going to make up fake reviews." The card asks
 * for a real review in the customer's own words and shows no stars, so a page published before
 * it is filled in shows an instruction, never a quote or a rating nobody gave.
 */
const realReview = (n: (t: string) => string) =>
  w(n("q"), "testimonial", { quote: "Paste a real review here, in your customer's own words.", name: "Your customer's name", role: "Where they left it (Google, Facebook)", stars: 0 });

/* ── pages ─────────────────────────────────────────────────────────────── */

export const PAGE_STARTS: SiteStart[] = [
  {
    id: "page-home", kind: "page", name: "Home page", categories: ["Home"],
    useCase: "An opening with your main offer, three services, what customers say and a way to get in touch.",
    bestFor: "The first page people see.",
    sections: (c) => {
      const n = ids("home");
      return [
        sec(n("s"), [[w(n("h"), "heading", { text: `${c.name}: say what you do, for whom` }, { level: "h1" }), w(n("t"), "text", { body: "<p>One or two sentences on why customers choose you.</p>" }), bookingButton(n, c)]], { label: "Opening" }),
        sec(n("s"), [[w(n("ib"), "icon-box", { icon: "check", title: "First service", body: "<p>What it is and who it is for.</p>" })], [w(n("ib"), "icon-box", { icon: "check", title: "Second service", body: "<p>What it is and who it is for.</p>" })], [w(n("ib"), "icon-box", { icon: "check", title: "Third service", body: "<p>What it is and who it is for.</p>" })]], { label: "Services" }),
        sec(n("s"), [[realReview(n)]], { label: "What customers say" }),
        sec(n("s"), [[w(n("h"), "heading", { text: "Get in touch" }), w(n("f"), "form", {})]], { label: "Contact", anchor: "contact" }),
      ];
    },
  },
  {
    id: "page-about", kind: "page", name: "About us", categories: ["About"],
    useCase: "Your story, the people behind it and where you work.",
    bestFor: "Telling customers who they are dealing with.",
    sections: (c) => {
      const n = ids("about");
      return [
        sec(n("s"), [[w(n("h"), "heading", { text: `About ${c.name}` }, { level: "h1" }), w(n("t"), "text", { body: "<p>How you started, what you care about, and why customers keep coming back.</p>" })]], { label: "Our story" }),
        sec(n("s"), [[w(n("ib"), "icon-box", { icon: "users", title: "Our team", body: "<p>Who does the work.</p>" })], [w(n("ib"), "icon-box", { icon: "pin", title: "Where we work", body: "<p>The towns and areas you serve.</p>" })]], { label: "Team and area" }),
        sec(n("s"), [[w(n("m"), "map", { address: c.address || "Your address" })]], { label: "Map" }),
      ];
    },
  },
  {
    id: "page-services", kind: "page", name: "Services overview", categories: ["Services"],
    useCase: "An opening, three services side by side, what customers say, and a button to book.",
    bestFor: "Showing everything you offer on one page.",
    sections: (c) => {
      const n = ids("services");
      return [
        sec(n("s"), [[w(n("h"), "heading", { text: "Our services" }, { level: "h1" }), w(n("t"), "text", { body: `<p>What ${c.name} does, and how to get started.</p>` })]], { label: "Opening" }),
        sec(n("s"), [1, 2, 3].map((i) => [w(n("ib"), "icon-box", { icon: "check", title: `Service ${i}`, body: "<p>What is included and what it costs.</p>" })]), { label: "Services" }),
        sec(n("s"), [[realReview(n)]], { label: "Reviews" }),
        sec(n("s"), [[w(n("h"), "heading", { text: "Ready when you are" }), bookingButton(n, c, "Book now")]], { label: "Book" }),
      ];
    },
  },
  {
    id: "page-contact", kind: "page", name: "Contact and hours", categories: ["Contact"],
    useCase: "A contact form, your phone and hours, and a map.",
    bestFor: "The page every menu links to.",
    sections: (c) => {
      const n = ids("contact");
      return [
        sec(n("s"), [[w(n("h"), "heading", { text: "Contact us" }, { level: "h1" }), w(n("f"), "form", {})], [w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: c.hours || "Mon to Fri, 8am to 5pm" }), w(n("m"), "map", { address: c.address || "Your address" })]], { label: "Contact", anchor: "contact" }),
      ];
    },
  },
  {
    id: "page-offer", kind: "page", name: "Seasonal offer", categories: ["Landing / offer"],
    useCase: "One offer, a countdown to when it ends, and a form to claim it.",
    bestFor: "A promotion or an ad's landing page.",
    sections: (c) => {
      const n = ids("offer");
      return [
        sec(n("s"), [[w(n("h"), "heading", { text: "Save 10% when you book before the deadline" }, { level: "h1" }), w(n("t"), "text", { body: `<p>${c.name}'s seasonal offer, for a limited time.</p>` }), w(n("cd"), "countdown", {})]], { label: "Offer" }),
        sec(n("s"), [[w(n("h"), "heading", { text: "Claim your spot" }), w(n("f"), "form", {})]], { label: "Form", anchor: "claim" }),
      ];
    },
  },
  {
    id: "page-gallery", kind: "page", name: "Our work", categories: ["Gallery"],
    useCase: "A heading and a gallery of your best work.",
    bestFor: "Showing before and after pictures.",
    sections: () => {
      const n = ids("gallery");
      return [sec(n("s"), [[w(n("h"), "heading", { text: "Our work" }, { level: "h1" }), w(n("g"), "gallery", {})]], { label: "Gallery" })];
    },
  },
  {
    id: "page-blog", kind: "page", name: "Blog list", categories: ["Blog list"],
    useCase: "Your latest posts as cards, newest first.",
    bestFor: "A page that lists your posts.",
    sections: () => {
      const n = ids("blog");
      return [sec(n("s"), [[w(n("h"), "heading", { text: "Latest news" }, { level: "h1" }), w(n("p"), "posts", { posts: [], source: "latest" }, { count: 9, columns: 3 })]], { label: "Posts" })];
    },
  },
];

/* ── posts (the body under the post's title, date and picture) ─────────── */

export const POST_STARTS: SiteStart[] = [
  {
    id: "post-article", kind: "post", name: "Article", categories: [],
    useCase: "Paragraphs of words with a heading or two.",
    bestFor: "News, tips and updates.",
    sections: () => {
      const n = ids("article");
      return [sec(n("s"), [[w(n("t"), "text", { body: "<p>Start with the one thing a reader should take away.</p><h2>A heading</h2><p>Then the detail.</p>" })]], { width: "narrow", label: "Words" })];
    },
  },
  {
    id: "post-picture", kind: "post", name: "Article with pictures", categories: [],
    useCase: "Words, a wide picture, then more words.",
    bestFor: "A job you finished, a project story.",
    sections: () => {
      const n = ids("pictures");
      return [
        sec(n("s"), [[w(n("t"), "text", { body: "<p>What the job was and why it mattered.</p>" })]], { width: "narrow", label: "Words" }),
        sec(n("s"), [[w(n("i"), "image", {})]], { label: "Picture" }),
        sec(n("s"), [[w(n("t"), "text", { body: "<p>How it turned out.</p>" })]], { width: "narrow", label: "More words" }),
      ];
    },
  },
  {
    id: "post-steps", kind: "post", name: "How-to steps", categories: [],
    useCase: "Numbered steps with a short line each.",
    bestFor: "Advice customers can follow.",
    sections: () => {
      const n = ids("steps");
      return [sec(n("s"), [[w(n("il"), "icon-list", { items: [{ text: "First, do this." }, { text: "Then this." }, { text: "Finally, this." }] })]], { width: "narrow", label: "Steps" })];
    },
  },
  {
    id: "post-before-after", kind: "post", name: "Before and after", categories: [],
    useCase: "Two pictures side by side and a line on what changed.",
    bestFor: "Showing your work.",
    sections: () => {
      const n = ids("ba");
      return [
        sec(n("s"), [[w(n("i"), "image", { caption: "Before" })], [w(n("i"), "image", { caption: "After" })]], { label: "Before and after" }),
        sec(n("s"), [[w(n("t"), "text", { body: "<p>What we did.</p>" })]], { width: "narrow", label: "Words" }),
      ];
    },
  },
];

/* ── headers ───────────────────────────────────────────────────────────── */

const logo = (n: (t: string) => string) => w(n("logo"), "site-logo", { link: { href: "/" } });
const menu = (n: (t: string) => string, c: StartContext, align = "end") => w(n("menu"), "nav-menu", { items: c.menu }, { align });

export const HEADER_STARTS: SiteStart[] = [
  {
    id: "header-classic", kind: "header", name: "Classic with a button", categories: ["Logo left, menu right", "With a button"],
    useCase: "Your logo on the left, the menu and a Book now button on the right.",
    bestFor: "Most websites.",
    sections: (c) => {
      const n = ids("hclassic");
      return [sec(n("s"), [[logo(n)], [menu(n, c)], [bookingButton(n, c, "Book now")]], { tag: "header", style: { base: { alignItems: "center" } }, flex: { direction: "row", align: "center", justify: "between", gap: 24 } })];
    },
  },
  {
    id: "header-simple", kind: "header", name: "Logo and menu", categories: ["Logo left, menu right"],
    useCase: "Your logo on the left and the menu on the right. Nothing else.",
    bestFor: "A clean, quiet top of the page.",
    sections: (c) => {
      const n = ids("hsimple");
      const s = sec(n("s"), [[logo(n)], [menu(n, c)]], { tag: "header", style: { base: { alignItems: "center" } } });
      s.columns[0].span = 1;
      s.columns[1].span = 2;
      return [s];
    },
  },
  {
    id: "header-topbar", kind: "header", name: "Top bar and menu", categories: ["With a top bar (phone, hours)", "Logo left, menu right"],
    useCase: "A thin bar with your phone and hours over your logo and menu.",
    bestFor: "Businesses people call.",
    sections: (c) => {
      const n = ids("htop");
      return [
        sec(n("s"), [[w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: c.hours || "Mon to Fri, 8am to 5pm" })]], { tag: "header", invert: true, style: { base: { padding: { top: 6, bottom: 6 } } } }),
        sec(n("s"), [[logo(n)], [menu(n, c)]], { tag: "header", style: { base: { alignItems: "center" } } }),
      ];
    },
  },
  {
    id: "header-centered", kind: "header", name: "Centered logo", categories: ["Centered logo"],
    useCase: "Your logo in the middle with the menu centered under it.",
    bestFor: "A shop, a restaurant, a studio.",
    sections: (c) => {
      const n = ids("hcenter");
      return [sec(n("s"), [[{ ...logo(n), style: { base: { align: "center" } } }, menu(n, c, "center")]], { tag: "header", style: { base: { align: "center" } } })];
    },
  },
];

/* ── footers ───────────────────────────────────────────────────────────── */

export const FOOTER_STARTS: SiteStart[] = [
  {
    id: "footer-simple", kind: "footer", name: "Simple footer", categories: [],
    useCase: "One line: your name and the year, on your dark color.",
    bestFor: "A small website.",
    sections: (c) => {
      const n = ids("fsimple");
      return [sec(n("s"), [[w(n("t"), "text", { body: `<p>© ${c.name}</p>` })]], { tag: "footer", invert: true })];
    },
  },
  {
    id: "footer-columns", kind: "footer", name: "Contact and links", categories: [],
    useCase: "Three columns: who you are, your pages, how to reach you, then the small print.",
    bestFor: "Most websites.",
    sections: (c) => {
      const n = ids("fcols");
      return [
        sec(n("s"), [
          [logo(n), w(n("t"), "text", { body: `<p>${c.name}. A line on what you do.</p>` })],
          [w(n("h"), "heading", { text: "Pages" }, { level: "h4" }), w(n("menu"), "nav-menu", { items: c.menu, label: "Footer" }, { align: "start", breakpoint: "never" })],
          [w(n("h"), "heading", { text: "Get in touch" }, { level: "h4" }), w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: c.hours || "Mon to Fri, 8am to 5pm" }), w(n("so"), "social-icons", {})],
        ], { tag: "footer", invert: true }),
        sec(n("s"), [[w(n("t"), "text", { body: `<p><small>© ${c.name}. All rights reserved.</small></p>` })]], { tag: "footer", invert: true }),
      ];
    },
  },
  {
    id: "footer-social", kind: "footer", name: "Social and small print", categories: [],
    useCase: "Your social icons centered over the small print.",
    bestFor: "A business that lives on social media.",
    sections: (c) => {
      const n = ids("fsocial");
      return [sec(n("s"), [[w(n("so"), "social-icons", {}), w(n("t"), "text", { body: `<p><small>© ${c.name}</small></p>` })]], { tag: "footer", style: { base: { align: "center" } } })];
    },
  },
  // The four from sites we run (approved mockup MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15): only
  // ordinary widgets, so each is changed in Website Studio like a page.
  {
    id: "footer-cta-form", kind: "footer", name: "Call to action with a form", categories: [],
    useCase: "A big ask and a message form, then phone, address, hours and social in a row. The form keeps texting consent when it asks for a phone number.",
    bestFor: "Ending every page with a way to reach you.",
    sections: (c) => {
      const n = ids("fcta");
      return [
        sec(n("s"), [
          [w(n("h"), "heading", { text: "Ready to get started?" }, { level: "h2" }), w(n("t"), "text", { body: "<p>A line on why people choose you. Call us or send a message.</p>" }), w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: "" })],
          [w(n("f"), "form", contactForm())],
        ], { tag: "footer", invert: true, label: "Call to action" }),
        sec(n("s"), [
          [w(n("h"), "heading", { text: "Phone" }, { level: "h4" }), w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: "" })],
          [w(n("h"), "heading", { text: "Address" }, { level: "h4" }), w(n("t"), "text", { body: `<p>${addressOf(c)}</p>` })],
          [w(n("h"), "heading", { text: "Hours" }, { level: "h4" }), w(n("t"), "text", { body: `<p>${hoursOf(c)}</p>` })],
          [w(n("h"), "heading", { text: "Follow us" }, { level: "h4" }), w(n("so"), "social-icons", {})],
        ], { tag: "footer", invert: true, label: "Phone, address, hours, social" }),
        sec(n("s"), [[w(n("t"), "text", { body: `<p><small>${escText(c.name)} · ${addressOf(c)} · ${c.phone ? escText(c.phone) : "Your phone"}</small></p>` })]], { tag: "footer", invert: true, label: "Small print" }),
      ];
    },
  },
  {
    id: "footer-link-columns", kind: "footer", name: "Link columns", categories: [],
    useCase: "Logo and promise, up to four link columns, a contact column with your button, an optional line, then legal links and social.",
    bestFor: "A business with many pages or services.",
    sections: (c) => {
      const n = ids("flinks");
      const top = sec(n("s"), [
        [logo(n), w(n("t"), "text", { body: "<p>Your one-line promise.</p>" })],
        [w(n("h"), "heading", { text: "Services" }, { level: "h4" }), links(n, [{ label: "First service", link: { href: "/services/" } }, { label: "Second service", link: { href: "/services/" } }])],
        [w(n("h"), "heading", { text: "Company" }, { level: "h4" }), links(n, c.menu)],
        [w(n("h"), "heading", { text: "Resources" }, { level: "h4" }), links(n, [{ label: "A helpful link", link: { href: "#" } }])],
        [w(n("h"), "heading", { text: "Talk to us" }, { level: "h4" }), w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: c.hours || HOURS }), bookingButton(n, c, "Book a call")],
      ], { tag: "footer", invert: true, label: "Logo and link columns" });
      top.columns[0].span = 2;
      const small = sec(n("s"), [
        [w(n("t"), "text", { body: `<p><small>© ${yearOf(c)} ${escText(c.name)}</small></p>` })],
        [{ ...w(n("t"), "text", { body: '<p><small><a href="/sign-in/">Sign in</a> · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a></small></p>' }), style: RIGHT }, { ...w(n("so"), "social-icons", {}), style: RIGHT }],
      ], { tag: "footer", invert: true, label: "Small print", style: { base: { alignItems: "center" } } });
      return [
        top,
        sec(n("s"), [[w(n("t"), "text", { body: '<p><small>A line about a partner or sister company · <a href="#">Their website</a></small></p>' })]], { tag: "footer", invert: true, label: "Optional line" }),
        small,
      ];
    },
  },
  {
    id: "footer-service-areas", kind: "footer", name: "Columns with service areas", categories: [],
    useCase: "Who you are, contact, the towns you serve, quick links to your services.",
    bestFor: "A business that goes out to the towns it serves.",
    sections: (c) => {
      const n = ids("fareas");
      return [
        sec(n("s"), [
          [w(n("h"), "heading", { text: c.name }, { level: "h4" }), w(n("t"), "text", { body: "<p>What you do and where.</p>" })],
          [w(n("h"), "heading", { text: "Contact" }, { level: "h4" }), w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: "", email: "" })],
          [w(n("h"), "heading", { text: "Service areas" }, { level: "h4" }), w(n("t"), "text", { body: "<p>Your town · A nearby town<br>Another town · One more town</p>" })],
          [w(n("h"), "heading", { text: "Quick links" }, { level: "h4" }), links(n, c.menu)],
        ], { tag: "footer", invert: true, label: "Columns" }),
        sec(n("s"), [[w(n("t"), "text", { body: `<p><small>© ${yearOf(c)} ${escText(c.name)} · Your city · Your tagline</small></p>` })]], { tag: "footer", invert: true, label: "Small print" }),
      ];
    },
  },
  {
    id: "footer-logo-address", kind: "footer", name: "Logo, address and phone", categories: [],
    useCase: "Centered and short: your logo, address, phone and a Privacy link. The \"Designed and powered by\" line shows your agency's name, when you have one.",
    bestFor: "A small business that wants a short footer.",
    sections: (c) => {
      const n = ids("flogo");
      const out = [
        sec(n("s"), [[
          { ...logo(n), style: CENTER },
          w(n("t"), "text", { body: `<p>${addressOf(c)}</p>` }),
          w(n("t"), "text", { body: `<p>${phoneLine(c.phone)}</p>` }),
          w(n("t"), "text", { body: '<p><a href="/privacy/">Privacy Policy</a></p>' }),
        ]], { tag: "footer", style: CENTER, label: "Logo, address and phone" }),
      ];
      const credit = agencyCredit(c.agency);
      if (credit) out.push(sec(n("s"), [[w(n("t"), "text", { body: `<p><small>${credit}</small></p>` })]], { tag: "footer", style: CENTER, label: "Designed and powered by" }));
      return out;
    },
  },
];

/* ── the footers' small parts ─────────────────────────────────────────── */

/** Placeholders the owner replaces (the same words the other starts use). Never a made-up fact. */
const ADDRESS = "Your address";
/** The business's own address and hours when the start knows them (escaped), else the neutral words. */
const addressOf = (c: StartContext) => (c.address ? escText(c.address) : ADDRESS);
const hoursOf = (c: StartContext) => (c.hours ? escText(c.hours) : HOURS);
const HOURS = "Mon to Fri, 8am to 5pm";
const RIGHT: StyleSet = { base: { align: "right" } };
const CENTER: StyleSet = { base: { align: "center" } };

function yearOf(c: StartContext): number {
  return c.year ?? new Date().getFullYear();
}

function escText(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** The phone as a tap-to-call link, or the placeholder. */
function phoneLine(phone: string | undefined): string {
  const p = String(phone ?? "").trim();
  const digits = p.replace(/[^0-9+]/g, "");
  return p && digits ? `<a href="tel:${digits}">${escText(p)}</a>` : "Your phone number";
}

/**
 * "Designed and powered by <agency>": the agency serving the business, by its
 * own name (white label), or null when there is no agency (the line is left out).
 */
export function agencyCredit(agency: string | null | undefined): string | null {
  const name = String(agency ?? "").trim();
  return name ? `Designed and powered by ${escText(name)}` : null;
}

/** A column of links (the menu's top links, or placeholders) as an Icon list, the way the IA site's footer is built. */
function links(n: (t: string) => string, items: Record<string, unknown>[]): WidgetNode {
  return w(n("links"), "icon-list", { items: items.map((it) => ({ text: String(it.label ?? ""), link: it.link ?? { href: "#" }, icon: "dot" })) });
}

/**
 * The message form: name, phone, email, message. It asks for a phone, so it
 * keeps the form widget's own consent: an "I agree" box for texts (never
 * required, never ticked for them) and the Consent line under the button.
 */
export const TEXTING_CONSENT_BOX = "Yes, you may text me about my request.";
export const TEXTING_CONSENT_LINE = "We only text you if you tick the box. Message and data rates may apply. Reply STOP to stop.";
function contactForm(): Record<string, unknown> {
  return {
    fields: [
      { label: "Name", name: "name", kind: "text", required: true },
      { label: "Phone", name: "phone", kind: "tel", required: false },
      { label: "Email", name: "email", kind: "email", required: true },
      { label: "How can we help?", name: "message", kind: "textarea", required: false },
      { label: TEXTING_CONSENT_BOX, name: "text_consent", kind: "acceptance", required: false },
    ],
    submit: "Send message",
    consent: TEXTING_CONSENT_LINE,
    purpose: "contact",
  };
}

export function startsFor(kind: StartKind): SiteStart[] {
  return kind === "page" ? PAGE_STARTS : kind === "post" ? POST_STARTS : kind === "header" ? HEADER_STARTS : FOOTER_STARTS;
}

export function chipsFor(kind: StartKind): string[] {
  return kind === "page" ? PAGE_CHIPS : kind === "header" ? HEADER_CHIPS : kind === "footer" ? FOOTER_CHIPS : POST_CHIPS;
}

/** A start as a one-page site (what the picker draws and a business template is kept as). */
export function startSite(base: Pick<DesignSite, "theme" | "name"> | null, s: SiteStart, c: StartContext): DesignSite {
  const theme = base?.theme ?? { ...DEFAULT_THEME };
  return {
    schema: "ia-design-site", version: 1, id: "template", name: base?.name ?? c.name, theme, header: [], footer: [],
    pages: [{ schema: "ia-design", version: 1, mode: "website", id: "template", title: s.name, theme, sections: s.sections(c), ext: { templateFor: s.kind } }],
  };
}
