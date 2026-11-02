/**
 * design/samples/blank.ts — a new website: the business's logo and a menu in
 * the header, one opening section, a footer. Words are placeholders the author
 * replaces; the look is the theme's.
 */
import type { DesignSite } from "../schema";
import { DEFAULT_THEME } from "../schema";

export function blankSite(name: string): DesignSite {
  const theme = { ...DEFAULT_THEME };
  return {
    schema: "ia-design-site", version: 1, id: "site", name: name || "My website", lang: "en-US", theme,
    header: [{
      id: "site-header", tag: "header", style: { base: { alignItems: "center" } },
      columns: [
        { id: "site-header-c1", span: 1, widgets: [{ id: "site-logo-1", type: "site-logo", content: { link: { href: "/" } } }] },
        { id: "site-header-c2", span: 2, widgets: [{ id: "nav-menu-1", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }, { label: "Contact", link: { href: "/#contact" } }] } }] },
      ],
    }],
    footer: [{
      id: "site-footer", tag: "footer", invert: true,
      columns: [{ id: "site-footer-c1", widgets: [{ id: "text-footer", type: "text", content: { body: `<p>© ${name || "My business"}</p>` } }] }],
    }],
    pages: [{
      schema: "ia-design", version: 1, mode: "website", id: "home", title: name || "Home", theme,
      sections: [
        {
          id: "hero", label: "Opening",
          columns: [{ id: "hero-c1", widgets: [
            { id: "heading-1", type: "heading", content: { text: "Say what you do, for whom" }, options: { level: "h1" } },
            { id: "text-1", type: "text", content: { body: "<p>One or two sentences on why customers choose you.</p>" } },
            { id: "button-1", type: "button", content: { label: "Get a quote", link: { href: "#contact" } } },
          ] }],
        },
        {
          id: "contact", label: "Contact", anchor: "contact",
          columns: [{ id: "contact-c1", widgets: [
            { id: "heading-2", type: "heading", content: { text: "Get in touch" } },
            { id: "form-1", type: "form", content: {} },
          ] }],
        },
      ],
    }],
  };
}

/**
 * Start your website > Blank (2 Nov 2026, approved mockup screen 6): the
 * business's header and footer around an EMPTY first page, named as asked
 * ("Home" unless the New page screen says otherwise). Nothing to delete first.
 */
export function emptySite(name: string, pageName = "Home"): DesignSite {
  const s = blankSite(name);
  return { ...s, pages: [{ ...s.pages[0], title: pageName.trim() || "Home", sections: [] }] };
}
