/**
 * design/email/webFormat.ts — the RE-FORMAT step between a newsletter and a
 * website post, both ways (Brandon, 22 Oct 2026: "in both directions it opens
 * a re-format step in the target format before publishing or sending, never
 * a silent copy").
 *
 *   emailToWeb      an Email Studio issue → the blocks of a website post
 *                   (semantic HTML: headings, paragraphs, figures, links).
 *                   The parts that mean nothing on a web page are left out
 *                   and SAID: the unsubscribe footer, the logo (the site has
 *                   its own), spacers. Each block can be left out by the author.
 *   htmlToEmailDoc  a website post (or an older newsletter's email HTML) →
 *                   an Email Studio document: headings, text, pictures with
 *                   absolute addresses, a YouTube video as its picture, a
 *                   "Read it on our website" button and the footer. What
 *                   could not come across is listed.
 *
 * Pure (no DOM): the tests run it in node, the Portal in the browser.
 */
import { esc, safeHref, sanitizeRich, textOf } from "../html";
import { asImage } from "../images";
import type { DesignDoc, DesignSite, ImageValue, Section, ThemeRef, WidgetNode } from "../schema";
import { linkOf, youTubeId } from "../widgets/basic";
import { newsletterStarter } from "./samples";

/** Text a website hands over, as words: tags out, entities (named and numeric: &amp;, &#8217;) decoded. */
export function plainText(html: unknown): string {
  return textOf(String(html ?? "").replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_m, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"').replace(/&hellip;/g, "…").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—"));
}

/* ── Email → website post ────────────────────────────────────────────────── */

export interface WebBlock {
  id: string;
  /** What the author sees in the list ("Heading: Spring is here"). */
  label: string;
  html: string;
  /** Proposed left out (the masthead: the post has its own title and date). The author can tick it back. */
  off?: boolean;
}

export interface WebVersion {
  blocks: WebBlock[];
  /** What changed on the way to the web, in plain words. */
  changes: string[];
  title: string;
  excerpt: string;
}

const str = (v: unknown): string => (v === null || v === undefined || typeof v === "object" ? "" : String(v));
const short = (s: string, n = 48) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function figure(img: ImageValue, href?: string): string {
  const tag = `<img src="${esc(img.src)}" alt="${esc(img.alt ?? "")}"${img.width ? ` width="${Math.round(img.width)}"` : ""}${img.height ? ` height="${Math.round(img.height)}"` : ""} loading="lazy">`;
  return `<figure>${href ? `<a href="${esc(href)}">${tag}</a>` : tag}</figure>`;
}

export function emailToWeb(doc: DesignDoc): WebVersion {
  const blocks: WebBlock[] = [];
  const left = new Set<string>();
  const visit = (w: WidgetNode) => {
    const c = w.content ?? {};
    const link = linkOf(c.link);
    const href = link && safeHref(link.href) !== "#" && !/^https?:\/\/$/.test(link.href) ? safeHref(link.href) : "";
    switch (w.type) {
      case "heading": {
        const t = str(c.text);
        // The post's title is the page's one h1; email headings step down one.
        const level = String(w.options?.level ?? "h2");
        const tag = level === "h1" || level === "h2" ? "h2" : "h3";
        if (t) blocks.push({ id: w.id, label: `Heading: ${short(t)}`, html: `<${tag}>${href ? `<a href="${esc(href)}">${esc(t)}</a>` : esc(t)}</${tag}>` });
        return;
      }
      case "group": {
        // A Container (a story: picture, title, text, button) reads as its widgets in order.
        const kids = [...(w.children ?? [])];
        if (w.options?.reverse === true) kids.reverse();
        kids.forEach(visit);
        return;
      }
      case "text": {
        const h = sanitizeRich(str(c.body));
        if (textOf(h)) blocks.push({ id: w.id, label: `Text: ${short(textOf(h))}`, html: /^<(p|ul|ol|h\d|blockquote)/.test(h.trim()) ? h : `<p>${h}</p>` });
        return;
      }
      case "button": {
        const label = str(c.label) || "Learn more";
        if (href) blocks.push({ id: w.id, label: `Button: ${short(label)}`, html: `<p><a class="ia-button" href="${esc(href)}">${esc(label)}</a></p>` });
        else left.add("A button with no address is left out.");
        return;
      }
      case "buttons": {
        const items = Array.isArray(c.items) ? (c.items as Record<string, unknown>[]) : [];
        const links = items.map((r) => ({ l: str(r.label), h: linkOf(r.link)?.href ?? "" })).filter((x) => x.l && x.h && x.h !== "#");
        if (links.length) blocks.push({ id: w.id, label: `Buttons: ${short(links.map((x) => x.l).join(", "))}`, html: `<p>${links.map((x) => `<a class="ia-button" href="${esc(safeHref(x.h))}">${esc(x.l)}</a>`).join(" ")}</p>` });
        return;
      }
      case "image": {
        const img = asImage(c.image);
        if (img) blocks.push({ id: w.id, label: `Picture: ${short(img.alt || "no description")}`, html: figure(img, href) + (str(c.caption) ? "" : "") });
        return;
      }
      case "image-box": {
        const img = asImage(c.image);
        const title = str(c.title);
        const more = str(c.linkLabel) || "Read more";
        const html = `${title ? `<h3>${href ? `<a href="${esc(href)}">${esc(title)}</a>` : esc(title)}</h3>` : ""}${img ? figure(img, href) : ""}${sanitizeRich(str(c.body))}${href ? `<p><a href="${esc(href)}">${esc(more)}</a></p>` : ""}`;
        blocks.push({ id: w.id, label: `Story: ${short(title || "untitled")}`, html });
        return;
      }
      case "testimonial": {
        const q = str(c.quote);
        if (q) blocks.push({ id: w.id, label: `Quote: ${short(q)}`, html: `<blockquote><p>${esc(q)}</p><cite>${esc([str(c.name), str(c.role)].filter(Boolean).join(", "))}</cite></blockquote>` });
        return;
      }
      case "video": {
        const url = str(c.url);
        const yt = youTubeId(url);
        // A video address on its own line: WordPress and our pages embed it.
        if (yt || /vimeo\.com\/\d+/.test(url)) blocks.push({ id: w.id, label: `Video: ${short(str(c.title) || url)}`, html: `<p>${esc(yt ? `https://www.youtube.com/watch?v=${yt}` : url)}</p>` });
        return;
      }
      case "social-icons": {
        const rows = Array.isArray(c.links) ? (c.links as Record<string, unknown>[]) : [];
        const links = rows.map((r) => linkOf(r.link)?.href ?? "").filter((h) => h && h !== "#");
        if (links.length) blocks.push({ id: w.id, label: "Social links", html: `<p>${links.map((h) => `<a href="${esc(safeHref(h))}">${esc(h.replace(/^https?:\/\/(www\.)?/, "").split("/")[0])}</a>`).join(" · ")}</p>` });
        return;
      }
      case "divider": blocks.push({ id: w.id, label: "Line", html: "<hr>" }); return;
      case "email-footer": left.add("The unsubscribe footer is left out: it only means something in an email."); return;
      case "site-logo": left.add("The logo is left out: your website shows its own."); return;
      case "spacer": return;
      default: left.add(`A ${w.type} block is left out.`);
    }
  };
  let masthead = false;
  for (const s of doc.sections) {
    if (s.audience === "internal") continue;
    const before = blocks.length;
    for (const col of s.columns) for (const w of col.widgets) visit(w);
    if (s.id === "masthead" || /masthead/i.test(s.label ?? "")) {
      for (const b of blocks.slice(before)) b.off = true;
      if (blocks.length > before) masthead = true;
    }
  }
  const changes = [
    ...(masthead ? ["The masthead (the newsletter's name and issue number) is left out: the post has its own title and date. Tick it to keep it."] : []),
    ...left,
    "Side-by-side columns become one column, the way a post reads.",
    "Merge tags are filled for a website reader: a person's name reads \"there\" and your business name is filled in.",
    "Colors and fonts come from your website's theme, not the email's.",
  ];
  // The excerpt: the preview line, else the first real paragraph (not the masthead's issue line).
  const firstText = blocks.find((b) => !b.off && b.label.startsWith("Text:") && textOf(b.html).length >= 40) ?? blocks.find((b) => !b.off && b.label.startsWith("Text:"));
  return { blocks, changes, title: doc.email?.subject || doc.title, excerpt: doc.email?.preheader || (firstText ? textOf(firstText.html).slice(0, 200) : "") };
}

/** The post body from the blocks the author kept. */
export function webHtml(v: WebVersion, keep: (id: string) => boolean = () => true): string {
  return v.blocks.filter((b) => keep(b.id)).map((b) => b.html).join("\n");
}

/* ── Website post (or older email HTML) → Email Studio ───────────────────── */

export interface PostIn {
  title: string;
  content_html: string;
  url?: string | null;
  excerpt?: string | null;
  featured_image?: string | null;
}

export interface EmailFromWeb {
  site: DesignSite;
  /** What changed on the way into the email, in plain words. */
  changes: string[];
}

function absolute(src: string, base?: string | null): string {
  const s = String(src || "").trim().replace(/&amp;/g, "&");
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return `https:${s}`;
  if (!base) return s;
  try { return new URL(s, base).toString(); } catch { return s; }
}

function attr(tag: string, name: string): string {
  const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4] ?? "") : "";
}

/** A post's HTML as Email Studio widgets, in order, with the notes of what did not come across. */
export function htmlToWidgets(html: string, base?: string | null): { widgets: WidgetNode[]; changes: Set<string> } {
  const changes = new Set<string>();
  let s = String(html || "")
    .replace(/<(script|style|noscript|template|form|svg)\b[\s\S]*?<\/\1\s*>/gi, (_m, t: string) => { if (t.toLowerCase() === "form") changes.add("A form on the post is left out: forms do not work in email."); return ""; })
    .replace(/<!--[\s\S]*?-->/g, "");
  // Layout wrappers (WordPress blocks, Elementor, an older email's tables) carry no words of their own.
  s = s.replace(/<\/?(div|section|article|main|header|footer|span|center|font|table|tbody|thead|tr|td|th|figure|picture|source)\b[^>]*>/gi, "\n");
  const widgets: WidgetNode[] = [];
  let n = 0;
  const id = (p: string) => `${p}-${++n}`;
  let textRun: string[] = [];
  const flushText = () => {
    // A link that only works on the website gets its full address.
    const body = sanitizeRich(textRun.join("")).trim().replace(/<a href="([^"]*)"/g, (_m, h: string) => `<a href="${esc(absolute(h, base))}"`);
    if (textOf(body)) widgets.push({ id: id("text"), type: "text", content: { body } });
    textRun = [];
  };
  const pushImg = (tag: string) => {
    const src = absolute(attr(tag, "src") || attr(tag, "data-src"), base);
    if (!src || /^data:/i.test(src)) { if (src) changes.add("An embedded picture is left out: upload it to use it in email."); return; }
    const w = Number(attr(tag, "width")) || undefined;
    const h = Number(attr(tag, "height")) || undefined;
    widgets.push({ id: id("image"), type: "image", content: { image: { src, alt: attr(tag, "alt"), ...(w ? { width: w } : {}), ...(h ? { height: h } : {}), origin: "url" } } });
  };
  const re = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1\s*>|<(p|ul|ol|blockquote)\b[^>]*>([\s\S]*?)<\/\3\s*>|<img\b[^>]*>|<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>|<hr\b[^>]*>|<figcaption\b[^>]*>([\s\S]*?)<\/figcaption\s*>/gi;
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const loose = s.slice(last, m.index);
    if (textOf(loose)) textRun.push(`<p>${loose.trim()}</p>`);
    last = m.index + m[0].length;
    const whole = m[0];
    if (m[1]) {
      flushText();
      const t = plainText(m[2]);
      if (t) widgets.push({ id: id("heading"), type: "heading", content: { text: t }, options: { level: m[1].toLowerCase() === "h1" ? "h1" : m[1].toLowerCase() === "h2" ? "h2" : "h3" } });
    } else if (m[3]) {
      const inner = m[4];
      if (/<img\b/i.test(inner)) {
        flushText();
        for (const t of inner.match(/<img\b[^>]*>/gi) ?? []) pushImg(t);
        const rest = inner.replace(/<img\b[^>]*>/gi, "");
        if (textOf(rest)) textRun.push(`<p>${rest}</p>`);
      } else {
        // A bare video address on its own line (WordPress embeds it on the site).
        const bare = textOf(inner);
        if (m[3].toLowerCase() === "p" && youTubeId(bare) && /^https?:\/\/\S+$/.test(bare)) {
          flushText();
          widgets.push({ id: id("video"), type: "video", content: { url: bare, title: "Video" } });
        } else {
          textRun.push(`<${m[3].toLowerCase()}>${inner}</${m[3].toLowerCase()}>`);
        }
      }
    } else if (/^<img/i.test(whole)) {
      flushText();
      pushImg(whole);
    } else if (/^<iframe/i.test(whole)) {
      flushText();
      const src = attr(whole, "src");
      const yt = youTubeId(src);
      if (yt) widgets.push({ id: id("video"), type: "video", content: { url: `https://www.youtube.com/watch?v=${yt}`, title: attr(whole, "title") || "Video" } });
      else changes.add("An embedded item (a map or a player) is left out: inboxes do not show embeds.");
    } else if (/^<hr/i.test(whole)) {
      flushText();
      widgets.push({ id: id("divider"), type: "divider", content: {} });
    } else if (m[5] !== undefined) {
      const cap = textOf(m[5]);
      const prev = widgets[widgets.length - 1];
      if (cap && prev?.type === "image") prev.content.caption = cap;
    }
  }
  const tail = s.slice(last);
  if (textOf(tail)) textRun.push(`<p>${tail.trim()}</p>`);
  flushText();
  return { widgets, changes };
}

/** A website post as a newsletter issue in Email Studio, laid out like the newsletter starter. */
export function postToEmail(post: PostIn, businessName: string, issue = 1, theme?: ThemeRef): EmailFromWeb {
  const base = newsletterStarter(businessName, issue);
  const doc = base.pages[0];
  const { widgets, changes } = htmlToWidgets(post.content_html, post.url);
  // The post's own title is the email's headline; a first heading repeating it is dropped.
  const body = widgets.filter((w, i) => !(i === 0 && w.type === "heading" && plainText(w.content.text) === plainText(post.title)));
  const pictureCount = body.filter((w) => w.type === "image").length;
  if (post.featured_image && !body.some((w) => w.type === "image" && asImage(w.content.image)?.src === post.featured_image)) {
    body.unshift({ id: "image-featured", type: "image", content: { image: { src: absolute(post.featured_image, post.url), alt: post.title, origin: "url" } } });
  }
  const story: Section = {
    id: "lead", label: "The post",
    columns: [{ id: "lead-c1", widgets: [
      { id: "heading-title", type: "heading", content: { text: plainText(post.title) || "From our website" }, options: { level: "h2" } },
      ...body,
      ...(post.url ? [{ id: "button-read", type: "button", content: { label: "Read it on our website", link: { href: post.url } } }] : []),
    ] }],
  };
  const keep = doc.sections.filter((s) => s.id === "masthead" || s.id === "footer");
  const sections = [keep[0], story, keep[1]].filter(Boolean) as Section[];
  const next: DesignDoc = {
    ...doc,
    title: plainText(post.title) || doc.title,
    ...(theme ? { theme } : {}),
    email: { ...doc.email, kind: "newsletter", subject: plainText(post.title), preheader: plainText(post.excerpt ?? "").slice(0, 140), issue },
    sections,
  };
  const out = [
    "Laid out for email: one 600px column, your logo on top and the unsubscribe footer at the bottom.",
    ...(pictureCount ? [`${pictureCount} picture${pictureCount === 1 ? "" : "s"} kept, at full address so inboxes can load them.`] : []),
    ...(post.url ? ["A \"Read it on our website\" button links back to the post."] : []),
    ...changes,
  ];
  return { site: { ...base, theme: next.theme, pages: [next] }, changes: out };
}
