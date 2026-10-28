/**
 * design/email/samples.ts — the starting points Email Studio offers:
 *
 *   emailStarter       a campaign: logo, a heading, a few lines, one button,
 *                      the footer.
 *   newsletterStarter  Newsletter Studio's issue, laid out like the IA Posts
 *                      newsletter page (plugin render_newsletter_template: the
 *                      name, "Issue #N · date", a rule, the stories, then the
 *                      ask), in the Archive skin the plugin gives newsletters.
 *                      Each story is a Container of separate widgets (Image,
 *                      Heading, Text, Button), each with its own spacing and
 *                      its own Style tab (D-NL-STARTER-SEPARATE-WIDGETS, 28 Oct
 *                      2026), never one Image box.
 *   blankEmail         a heading, a line and the footer.
 *
 * The words are placeholders in the business's voice; merge tags carry their
 * fallbacks ({{first name|there}}).
 */
import { DEFAULT_THEME, type DesignDoc, type DesignSite, type EmailMeta, type Section, type ThemeRef, type WidgetNode } from "../schema";

function site(name: string, doc: DesignDoc): DesignSite {
  return { schema: "ia-design-site", version: 1, id: "email", name: name || "Your Business", lang: "en-US", theme: doc.theme, header: [], footer: [], pages: [doc] };
}

function footerSection(): Section {
  return {
    id: "footer", label: "Footer",
    columns: [{ id: "footer-c1", widgets: [
      { id: "divider-foot", type: "divider", content: {} },
      { id: "email-footer-1", type: "email-footer", content: {} },
    ] }],
  };
}

function emailDoc(title: string, theme: ThemeRef, email: EmailMeta, sections: Section[]): DesignDoc {
  return { schema: "ia-design", version: 1, mode: "email", id: "email", title, theme, email, sections };
}

export function emailStarter(name: string): DesignSite {
  const theme: ThemeRef = { ...DEFAULT_THEME };
  return site(name, emailDoc("New email", theme, { kind: "email", subject: "", preheader: "" }, [
    {
      id: "top", label: "Logo",
      columns: [{ id: "top-c1", widgets: [{ id: "site-logo-1", type: "site-logo", content: {}, options: { height: 40 } }] }],
    },
    {
      id: "main", label: "Message",
      columns: [{ id: "main-c1", widgets: [
        { id: "heading-1", type: "heading", content: { text: "Hi {{first name|there}}, here is what is new" }, options: { level: "h1" } },
        { id: "text-1", type: "text", content: { body: "<p>Say the one thing you want them to know, in two or three sentences.</p><p>Then tell them what to do next.</p>" } },
        { id: "button-1", type: "button", content: { label: "Book a visit", link: { href: "https://" } } },
      ] }],
    },
    footerSection(),
  ]));
}

export function newsletterStarter(name: string, issue = 1, dateLabel = ""): DesignSite {
  const theme: ThemeRef = { skin: "archive", scheme: "light", preset: "classic", useBrandColors: true };
  const story = (n: number): WidgetNode => ({
    id: `story-${n}`, type: "group", content: {}, options: { direction: "column", gap: 12 },
    children: [
      { id: `story-${n}-image`, type: "image", content: {} },
      { id: `story-${n}-title`, type: "heading", content: { text: n === 1 ? "The main story" : `Story ${n}`, link: { href: "https://" } }, options: { level: "h3", size: "m" } },
      { id: `story-${n}-text`, type: "text", content: { body: "<p>Two or three sentences that make people want the rest.</p>" } },
      { id: `story-${n}-button`, type: "button", content: { label: "Read more", link: { href: "https://" } }, options: { variant: "outline", size: "s" } },
    ],
  });
  return site(name, emailDoc(`Issue ${issue}`, theme, { kind: "newsletter", subject: `${name || "Our"} newsletter: issue ${issue}`, preheader: "", issue }, [
    {
      id: "masthead", label: "Masthead", style: { base: { align: "center" } },
      columns: [{ id: "masthead-c1", widgets: [
        { id: "site-logo-1", type: "site-logo", content: {}, options: { height: 40 }, style: { base: { align: "center" } } },
        { id: "heading-name", type: "heading", content: { text: `${name || "Your Business"} Newsletter` }, options: { level: "h1", size: "l" } },
        { id: "text-issue", type: "text", content: { body: `<p>Issue #${issue}${dateLabel ? ` · ${dateLabel}` : ""}</p>` }, style: { base: { color: "@muted", fontSize: 13 } } },
        { id: "divider-top", type: "divider", content: {} },
      ] }],
    },
    {
      id: "intro", label: "Hello",
      columns: [{ id: "intro-c1", widgets: [
        { id: "text-hello", type: "text", content: { body: "<p>Hi {{first name|reader}},</p><p>Here is what happened this month and what is coming up.</p>" } },
      ] }],
    },
    { id: "lead", label: "Main story", columns: [{ id: "lead-c1", widgets: [story(1)] }] },
    {
      id: "more", label: "More stories",
      columns: [{ id: "more-c1", widgets: [story(2)] }, { id: "more-c2", widgets: [story(3)] }],
    },
    {
      id: "ask", label: "The ask", invert: true, style: { base: { align: "center" } },
      columns: [{ id: "ask-c1", widgets: [
        { id: "heading-ask", type: "heading", content: { text: "Want to talk about your project?" }, options: { level: "h2" } },
        { id: "button-ask", type: "button", content: { label: "Get in touch", link: { href: "https://" } }, style: { base: { align: "center" } } },
      ] }],
    },
    footerSection(),
  ]));
}

export function blankEmail(name: string, kind: "email" | "newsletter" = "email"): DesignSite {
  const theme: ThemeRef = kind === "newsletter" ? { skin: "archive", scheme: "light", preset: "classic", useBrandColors: true } : { ...DEFAULT_THEME };
  return site(name, emailDoc(kind === "newsletter" ? "New issue" : "New email", theme, { kind, subject: "", preheader: "" }, [
    {
      id: "main", label: "Message",
      columns: [{ id: "main-c1", widgets: [
        { id: "heading-1", type: "heading", content: { text: "Your heading" }, options: { level: "h1" } },
        { id: "text-1", type: "text", content: { body: "<p>Write your message.</p>" } },
      ] }],
    },
    footerSection(),
  ]));
}
