/**
 * design/samples/siteStarts.ts — the starting points Website Studio offers
 * (approved mockup 6 Nov 2026, screens 3 and 8): page templates under the
 * chips Home, About, Services, Contact, Landing / offer, Gallery, Blog list;
 * post templates; header templates under Logo left, menu right / Centered
 * logo / With a top bar (phone, hours) / With a button; footer templates.
 *
 * Every one is built from the business's own details (its name, the
 * website's menu, its booking link) with the builder's own widgets, so it
 * opens in the site's theme, colors and fonts. Words are placeholders the
 * owner replaces. Pure: no DOM.
 */
import type { DesignSite, Section, WidgetNode } from "../schema";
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
        sec(n("s"), [[w(n("q"), "testimonial", { quote: "They did exactly what they said, on time.", name: "A happy customer", role: "Your town" })]], { label: "What customers say" }),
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
        sec(n("s"), [[w(n("m"), "map", { address: "Your address" })]], { label: "Map" }),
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
        sec(n("s"), [1, 2, 3].map((i) => [w(n("ib"), "icon-box", { icon: "check", title: `Service ${i}`, text: "<p>What is included and what it costs.</p>" })]), { label: "Services" }),
        sec(n("s"), [[w(n("q"), "testimonial", { quote: "Quick, careful and fairly priced.", name: "A happy customer", role: "Your town" })]], { label: "Reviews" }),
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
        sec(n("s"), [[w(n("h"), "heading", { text: "Contact us" }, { level: "h1" }), w(n("f"), "form", {})], [w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: "Mon to Fri, 8am to 5pm" }), w(n("m"), "map", { address: "Your address" })]], { label: "Contact", anchor: "contact" }),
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
        sec(n("s"), [[w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: "Mon to Fri, 8am to 5pm" })]], { tag: "header", invert: true, style: { base: { padding: { top: 6, bottom: 6 } } } }),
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
          [w(n("h"), "heading", { text: "Get in touch" }, { level: "h4" }), w(n("ph"), "phone-hours", { phone: c.phone ?? "", hours: "Mon to Fri, 8am to 5pm" }), w(n("so"), "social-icons", {})],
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
];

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
