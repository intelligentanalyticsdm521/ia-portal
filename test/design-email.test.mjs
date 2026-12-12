// test/design-email.test.mjs — Email Studio (Design Builder email mode, 22 Oct 2026).
//
// The email compiler (tables, inline styles, 600px, absolute pictures, safe
// fonts, plain text, footer and merge tags, dark-mode safe, the lightest
// output), the deliverability guards, the inbox previews, the newsletter's
// re-format steps both ways, finishing an email for storage, and the screens
// that open it (the composer's three channels, Newsletter Studio, the
// workflow's send-email step) with the Pro gate.
//
// MUTATIONS: node scripts/dev/email-studio-mutation-check.mjs (every line RED).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileEmail, emailFontStack, fontKind, darkSafe, mixHex, stripEmailAnnotations, EMAIL_WIDTH } from "../src/design/email/compileEmail.ts";
import { emailGuards, blockingGuards, sizeMeter, spamPhrasesIn, GMAIL_CLIP_BYTES, SIZE_WARN_BYTES, MAX_IMAGES, MAX_LINKS } from "../src/design/email/guards.ts";
import { inboxPreview, INBOX_VIEWS } from "../src/design/email/inboxPreview.ts";
import { fillPreview, tagsIn } from "../src/design/email/mergeTags.ts";
import { emailStarter, newsletterStarter, blankEmail } from "../src/design/email/samples.ts";
import { emailToWeb, webHtml, htmlToWidgets, postToEmail } from "../src/design/email/webFormat.ts";
import { finishEmail, isStudioDesign, readStudioDesign } from "../src/design/email/finish.ts";
import { UNSUBSCRIBE_TOKEN } from "../src/design/email/widgets.ts";
import { MODES, widgetsForMode, plannedForMode } from "../src/design/modes.ts";
import { compilePage } from "../src/design/compile.ts";
import { normalizeDoc, validateDoc, DESIGN_JSON_SCHEMA } from "../src/design/schema.ts";
import { knownTypes } from "../src/design/widgets/index.ts";
import { hash8 } from "../src/design/html.ts";
import { IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const KIT = { ...IA_SAMPLE_KIT, logo_url: "https://cdn.example.com/logo.png" };
const docOf = (site) => ({ ...site.pages[0], theme: site.theme });

/** A finished-looking email: subject, preview line, a link, a picture with alt. */
function goodSite() {
  const s = emailStarter("Summit Lawn");
  const d = s.pages[0];
  d.email = { kind: "email", subject: "Spring cleanup slots are open", preheader: "Book before April 15" };
  const main = d.sections.find((x) => x.id === "main");
  main.columns[0].widgets.find((w) => w.id === "button-1").content.link = { href: "https://summit.example/book" };
  main.columns[0].widgets.push({ id: "image-1", type: "image", content: { image: { src: "https://cdn.example.com/lawn.jpg", alt: "A freshly cut lawn", width: 1200, height: 800 } } });
  main.columns[0].widgets.find((w) => w.id === "text-1").content.body = "<p>We have a few spring cleanup visits left this month. Each one includes the first mow, edging and clearing the beds, and we haul everything away.</p><p>Book a time that suits you and we will confirm the same day.</p>";
  return s;
}

describe("Email Studio is a mode of the one Design Builder", () => {
  test("its widget set is email-safe: no forms, effects, menus, maps or embeds", () => {
    assert.equal(MODES.email.page, "email");
    assert.equal(MODES.email.label, "Email Studio");
    const types = widgetsForMode("email").map((d) => d.type);
    for (const t of ["heading", "text", "button", "image", "site-logo", "divider", "spacer", "image-box", "testimonial", "social-icons", "video", "email-footer"]) assert.ok(types.includes(t), t);
    for (const t of ["form", "nav-menu", "map", "carousel", "accordion", "tabs", "flip-box", "posts", "shop-grid", "qr-code"]) assert.ok(!types.includes(t), `${t} is not offered in email`);
    // Raw HTML: the older email builder offered it (offer file, newsletter: html), this studio's 22 Oct 2026 list left it out.
    // Gate D (26 Nov 2026): ported, and held behind the offered-widgets switch until Brandon says which stands. Off (production): not offered.
    assert.ok(!widgetsForMode("email", false).map((d) => d.type).includes("html"), "html is not offered in email while the switch is off");
    assert.deepEqual(plannedForMode("email"), []);
  });

  test("Design Hub is Canvas Studio now (label, 1 Nov 2026), the mode key unchanged", () => {
    assert.equal(MODES.designhub.label, "Canvas Studio");
  });

  test("an email document validates and keeps its subject through normalisation", () => {
    const d = docOf(goodSite());
    assert.deepEqual(validateDoc(d, knownTypes()), []);
    const n = normalizeDoc(JSON.parse(JSON.stringify(d)));
    assert.equal(n.mode, "email");
    assert.equal(n.email.subject, "Spring cleanup slots are open");
    assert.ok(DESIGN_JSON_SCHEMA.properties.mode.enum.includes("email"));
  });
});

describe("the email compiler", () => {
  const c = compileEmail(docOf(goodSite()), { kit: KIT, businessName: "Summit Lawn" });

  test("tables for layout, 600px, the Outlook-only fixed table, and no flex, grid or script", () => {
    assert.match(c.html, /^<!doctype html><html lang="en"><head>/);
    assert.match(c.html, /<table role="presentation" class="ec" width="100%"[^>]*style="max-width:600px;/);
    assert.match(c.html, /<!--\[if mso\]><table role="presentation" width="600"/);
    assert.equal(EMAIL_WIDTH, 600);
    assert.doesNotMatch(c.html, /display:\s*(flex|grid)|<script|<link rel="stylesheet"/);
  });

  test("styles are inline: the only <style> holds the dark-mode and phone rules, and only the hooks it needs", () => {
    const styles = c.html.match(/<style>[\s\S]*?<\/style>/g) || [];
    assert.equal(styles.length, 1);
    assert.match(styles[0], /prefers-color-scheme:dark/);
    const classes = new Set([...c.html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(" ")));
    for (const k of classes) assert.ok(["eb", "ec", "et", "em", "ecol"].includes(k), `unexpected class ${k}`);
  });

  test("the lightest output: smaller than the same content compiled as a web page, and a one-column dark email needs no <style> at all", () => {
    const d = docOf(goodSite());
    const web = compilePage({ ...d, mode: "website" }, { kit: KIT });
    assert.ok(c.htmlBytes < web.weight.totalBytes, `${c.htmlBytes} < ${web.weight.totalBytes}`);
    const dark = compileEmail({ ...d, theme: { ...d.theme, scheme: "dark" } }, { kit: KIT });
    assert.doesNotMatch(dark.html, /<style>/);
    assert.ok(c.htmlBytes < 12 * 1024, `the starter email is ${c.htmlBytes} bytes`);
  });

  test("deterministic: the same design is the same bytes (snapshot)", () => {
    const again = compileEmail(docOf(goodSite()), { kit: KIT, businessName: "Summit Lawn" });
    assert.equal(again.html, c.html);
    assert.equal(again.text, c.text);
    // Pinned 22 Oct 2026. A change to the compiler's output changes this on purpose; read the diff, then re-pin.
    assert.equal(hash8(c.html), "883ca156");
    assert.equal(hash8(c.text), "87e58753");
  });

  test("the preview's annotations are the only thing the builder adds", () => {
    const preview = compileEmail(docOf(goodSite()), { kit: KIT, businessName: "Summit Lawn", annotate: true });
    assert.match(preview.html, /data-ds-id="heading-1"/);
    assert.equal(stripEmailAnnotations(preview.html), c.html);
  });

  test("pictures: absolute addresses, width set, alt text, block display", () => {
    assert.match(c.html, /<img src="https:\/\/cdn\.example\.com\/lawn\.jpg" alt="A freshly cut lawn" width="536" height="357" style="display:block;width:100%;max-width:536px;height:auto;border:0;/);
    const rel = compileEmail(docOf(goodSite()), { kit: { ...KIT, logo_url: "/logo.png" }, origin: "https://summit.example" });
    assert.match(rel.html, /<img src="https:\/\/summit\.example\/logo\.png"/);
  });

  test("a library picture is compiled at its lasting address, never its expiring one", () => {
    const s = goodSite();
    s.pages[0].sections[1].columns[0].widgets.push({ id: "image-lib", type: "image", content: { image: { src: "https://acct.blob.core.windows.net/x/a.png?sv=1&se=2026&sig=abc", alt: "Van", assetId: "AAAAAAAA-0000-0000-0000-000000000001" } } });
    const lasting = compileEmail(docOf(s), { kit: KIT, imageUrl: (img) => (img.assetId ? "https://api.example.com/api/v1/email-image/tok" : null) });
    assert.match(lasting.html, /src="https:\/\/api\.example\.com\/api\/v1\/email-image\/tok"/);
    assert.doesNotMatch(lasting.html, /sig=abc/);
    // While building, a library picture is fine (it is finished at its lasting address) ...
    assert.equal(compileEmail(docOf(s), { kit: KIT }).images.find((i) => i.id === "image-lib").expiring, false);
    // ... finished without a lasting address, or a signed address that is no library picture, is a stop.
    assert.equal(compileEmail(docOf(s), { kit: KIT, imageUrl: () => null }).images.find((i) => i.id === "image-lib").expiring, true);
    s.pages[0].sections[1].columns[0].widgets.push({ id: "image-sas", type: "image", content: { image: { src: "https://acct.blob.core.windows.net/x/b.png?se=2026&sig=abc", alt: "B" } } });
    assert.equal(compileEmail(docOf(s), { kit: KIT }).images.find((i) => i.id === "image-sas").expiring, true);
  });

  test("safe font stacks that match the Brand kit; web fonts only when asked", () => {
    assert.equal(emailFontStack(KIT, "heading"), "Arial, Helvetica, sans-serif");
    const serif = { ...KIT, fonts: { heading: "Playfair Display", body: "Georgia", catalog: [{ value: "Playfair Display", label: "Playfair", stack: "'Playfair Display', Georgia, serif", export_safe: true }] } };
    assert.equal(fontKind(serif, "heading"), "serif");
    assert.equal(emailFontStack(serif, "heading"), "Georgia, 'Times New Roman', Times, serif");
    assert.equal(emailFontStack(serif, "body"), "Georgia, 'Times New Roman', Times, serif");
    assert.equal(emailFontStack(KIT, "heading", true), "'Montserrat', Arial, Helvetica, sans-serif");
    assert.doesNotMatch(c.html, /fonts\.googleapis/);
    const d = docOf(goodSite());
    const web = compileEmail({ ...d, email: { ...d.email, webFonts: true } }, { kit: KIT });
    assert.match(web.html, /<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Montserrat:wght@400;700&family=Inter:wght@400;700&display=swap" rel="stylesheet">/);
    assert.match(web.html, /<!--\[if mso\]><style>/);
  });

  test("dark-mode safe: color-scheme declared, never pure black, the other scheme for dark readers", () => {
    assert.match(c.html, /<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">/);
    assert.doesNotMatch(c.html, /#000000|#000;|#000"/i);
    assert.match(c.html, /@media \(prefers-color-scheme:dark\)\{\.eb\{background:#[0-9a-f]{6}!important\}/);
    assert.match(c.html, /\[data-ogsc\] \.et\{color:/);
    assert.equal(darkSafe("#000"), "#111111");
    assert.equal(mixHex("#ffffff", "#000000", 0.5), "#808080");
  });

  test("merge tags stay for the send path, with their fallbacks", () => {
    assert.match(c.html, /Hi \{\{first name\|there\}\}, here is what is new/);
    assert.match(c.text, /Hi \{\{first name\|there\}\}/);
  });

  test("the footer carries the business, the address and the unsubscribe placeholder, in both parts", () => {
    assert.ok(c.hasFooter);
    assert.match(c.html, new RegExp(`<a href="${UNSUBSCRIBE_TOKEN}" style="color:#[0-9a-f]{6};text-decoration:underline">Unsubscribe</a>`));
    assert.match(c.html, /\{\{my business name\}\}/);
    assert.match(c.text, /Unsubscribe: %%unsubscribe_url%%\n$/);
  });

  test("the plain-text part is made from the same document, links spelled out", () => {
    assert.match(c.text, /Book a visit: https:\/\/summit\.example\/book/);
    assert.match(c.text, /We have a few spring cleanup visits left this month\./);
    assert.doesNotMatch(c.text, /<[a-z]/i);
  });

  test("a video is its picture linking to the video; Vimeo is a button", () => {
    const s = blankEmail("X");
    s.pages[0].sections[0].columns[0].widgets.push({ id: "video-1", type: "video", content: { url: "https://youtu.be/dQw4w9WgXcQ", title: "Our story" } });
    s.pages[0].sections[0].columns[0].widgets.push({ id: "video-2", type: "video", content: { url: "https://vimeo.com/12345", title: "Tour" } });
    const v = compileEmail(docOf(s), { kit: KIT });
    assert.match(v.html, /<a href="https:\/\/www\.youtube\.com\/watch\?v=dQw4w9WgXcQ"><img src="https:\/\/i\.ytimg\.com\/vi\/dQw4w9WgXcQ\/hqdefault\.jpg" alt="Play the video: Our story"/);
    assert.match(v.html, /href="https:\/\/vimeo\.com\/12345"[^>]*>&#9654;|>▶ Watch: Tour</);
    assert.doesNotMatch(v.html, /<iframe|<video/);
  });

  test("a widget an inbox cannot show is left out and named", () => {
    const s = blankEmail("X");
    s.pages[0].sections[0].columns[0].widgets.push({ id: "form-1", type: "form", content: {} });
    const out = compileEmail(docOf(s), { kit: KIT });
    assert.deepEqual(out.dropped, [{ id: "form-1", type: "form" }]);
    assert.doesNotMatch(out.html, /<form/);
    assert.ok(emailGuards(out).some((g) => g.id === "dropped" && g.widgetId === "form-1"));
  });

  test("two columns sit side by side and stack on a phone", () => {
    const n = compileEmail(docOf(newsletterStarter("Summit", 4, "Oct 22, 2026")), { kit: KIT });
    assert.ok(n.multiColumn);
    assert.match(n.html, /<td class="ecol" width="276" valign="top"/);
    assert.match(n.html, /@media \(max-width:620px\)\{\.ecol\{display:block!important;width:100%!important/);
  });
});

describe("merge tags in the preview, by the send path's rules", () => {
  test("values, fallbacks, blocks, and the two business names", () => {
    assert.equal(fillPreview("Hi {{first name|there}}"), "Hi Alex");
    assert.equal(fillPreview("Hi {{first name|there}}", { empty: true }), "Hi there");
    assert.equal(fillPreview("Hi {{first name}}", { empty: true }), "Hi ");
    assert.equal(fillPreview("{{business name}} / {{my business name}}", { values: { "my business name": "Summit" } }), "Acme Supply / Summit");
    assert.equal(fillPreview("{{#company}}At {{company}}{{/company}}", { empty: true }), "");
    assert.equal(fillPreview("{{contact.first_name}}"), "Alex");
    assert.equal(fillPreview("{{nonsense}}"), "");
  });
  test("tagsIn reads the friendly name and the fallback", () => {
    assert.deepEqual(tagsIn("{{ First_Name | there }} {{website}}").map((u) => [u.name, u.hasFallback, u.personal]), [["first name", true, true], ["website", false, false]]);
  });
});

describe("the deliverability guards", () => {
  const good = compileEmail(docOf(goodSite()), { kit: KIT, businessName: "Summit Lawn" });
  const ids = (gs, level) => gs.filter((g) => !level || g.level === level).map((g) => g.id);

  test("a finished email has no stops", () => {
    const gs = emailGuards(good);
    assert.deepEqual(blockingGuards(gs), []);
    assert.ok(gs.some((g) => g.id === "size" && g.level === "ok"));
    assert.ok(gs.some((g) => g.id === "plain-text" && g.level === "ok"));
    assert.ok(gs.some((g) => g.id === "footer" && g.level === "ok"));
  });

  test("size: warned from 80 KB, a clipping warning past Gmail's 102 KB (not a stop: it still sends)", () => {
    assert.equal(sizeMeter({ htmlBytes: SIZE_WARN_BYTES - 1 }).level, "ok");
    assert.equal(sizeMeter({ htmlBytes: SIZE_WARN_BYTES }).level, "warn");
    assert.equal(sizeMeter({ htmlBytes: GMAIL_CLIP_BYTES }).level, "stop");
    assert.equal(GMAIL_CLIP_BYTES, 102 * 1024);
    const big = emailGuards({ ...good, htmlBytes: GMAIL_CLIP_BYTES + 10 });
    const size = big.find((g) => g.id === "size");
    assert.equal(size.level, "stop");
    assert.match(size.title, /Gmail will clip this email/);
    assert.deepEqual(blockingGuards(big), [], "clipping is a warning in red, not a block");
    assert.equal(emailGuards({ ...good, htmlBytes: SIZE_WARN_BYTES + 1 }).find((g) => g.id === "size").level, "warn");
  });

  test("pictures: too many, too few words for them, no alt text", () => {
    const img = (i, o = {}) => ({ id: `i${i}`, src: `https://x/${i}.png`, alt: "a", width: 10, height: 10, absolute: true, dataUri: false, expiring: false, svg: false, ...o });
    assert.equal(MAX_IMAGES, 12, "more than 12 pictures is the line");
    const many = emailGuards({ ...good, images: Array.from({ length: 13 }, (_, i) => img(i)), textChars: 99999 });
    assert.ok(ids(many, "warn").includes("images"));
    assert.ok(!ids(emailGuards({ ...good, images: Array.from({ length: 12 }, (_, i) => img(i)), textChars: 99999 }), "warn").includes("images"));
    assert.ok(ids(emailGuards({ ...good, images: [img(1)], textChars: 50 }), "warn").includes("ratio"));
    assert.ok(ids(emailGuards({ ...good, images: [img(1), img(2)], textChars: 300 }), "warn").includes("ratio"));
    assert.ok(!ids(emailGuards({ ...good, images: [img(1), img(2)], textChars: 400 }), "warn").includes("ratio"));
    const noAlt = emailGuards({ ...good, images: [img(1, { alt: " " })], textChars: 999 });
    assert.ok(noAlt.some((g) => g.id === "alt" && g.widgetId === "i1"));
  });

  test("a picture inboxes cannot reach is a stop; an SVG is a warning", () => {
    const at = (o) => emailGuards({ ...good, images: [{ id: "p", src: "x", alt: "a", width: 1, height: 1, absolute: true, dataUri: false, expiring: false, svg: false, ...o }], textChars: 999 });
    assert.deepEqual(ids(blockingGuards(at({ absolute: false }))), ["image-address"]);
    assert.deepEqual(ids(blockingGuards(at({ dataUri: true, absolute: false }))), ["image-address"]);
    assert.deepEqual(ids(blockingGuards(at({ expiring: true }))), ["image-address"]);
    assert.deepEqual(ids(blockingGuards(at({ svg: true }))), []);
    assert.ok(at({ svg: true }).some((g) => g.id === "image-address" && g.level === "warn"));
  });

  test("links: the count, too many, and ones that go nowhere", () => {
    const links = (n) => Array.from({ length: n }, (_, i) => ({ id: "l", href: `https://x/${i}`, text: "x" }));
    assert.equal(MAX_LINKS, 25, "more than 25 links is the line");
    assert.ok(ids(emailGuards({ ...good, links: links(26) }), "warn").includes("links"));
    assert.ok(!ids(emailGuards({ ...good, links: links(25) }), "warn").includes("links"));
    const starter = compileEmail(docOf(emailStarter("X")), { kit: KIT });
    assert.ok(emailGuards(starter).some((g) => g.id === "links" && g.level === "warn" && /goes nowhere/.test(g.title)));
  });

  test("spam words in the subject, preview line or body; shouting subjects", () => {
    assert.deepEqual(spamPhrasesIn("ACT NOW for a free gift", "", ""), ["act now", "free gift"]);
    assert.deepEqual(spamPhrasesIn("Our new hours", "Click here to see them", ""), ["click here"]);
    assert.deepEqual(spamPhrasesIn("Freedom", "", "guaranteedly"), [], "whole words only");
    assert.ok(ids(emailGuards({ ...good, subject: "BIG SPRING SALE TODAY" }), "warn").includes("spam"));
    assert.ok(ids(emailGuards({ ...good, text: `${good.text} Act now!` }), "warn").includes("spam"));
    assert.ok(ids(emailGuards(good), "ok").includes("spam"));
  });

  test("the plain-text part must say something", () => {
    assert.deepEqual(ids(blockingGuards(emailGuards({ ...good, text: `Unsubscribe: ${UNSUBSCRIBE_TOKEN}\n` }))), ["plain-text"]);
  });

  test("a marketing email without the footer is a stop; a non-marketing one is not", () => {
    const noFoot = { ...good, hasFooter: false };
    assert.deepEqual(ids(blockingGuards(emailGuards(noFoot))), ["footer"]);
    assert.deepEqual(ids(blockingGuards(emailGuards(noFoot, { marketing: false }))), []);
  });

  test("merge tags: a personal tag without a fallback, and a tag we do not know", () => {
    const gs = emailGuards({ ...good, html: `${good.html}{{first name}} {{favourite colour}}` });
    assert.ok(gs.some((g) => g.id === "merge-tags" && /\{\{first name\}\} has no fallback/.test(g.title) && /\{\{first name\|there\}\}/.test(g.detail)));
    assert.ok(gs.some((g) => g.id === "merge-tags" && /not a merge tag we know/.test(g.title)));
    assert.ok(!emailGuards(good).some((g) => g.id === "merge-tags"), "{{first name|there}} and the sender's own tags pass");
  });

  test("subject and preview line", () => {
    assert.deepEqual(ids(blockingGuards(emailGuards({ ...good, subject: "" }))), ["subject"]);
    assert.ok(ids(emailGuards({ ...good, subject: "x".repeat(71) }), "warn").includes("subject"));
    assert.ok(ids(emailGuards({ ...good, preheader: "" }), "warn").includes("preheader"));
  });
});

describe("View as: inbox previews by our own rules", () => {
  const c = compileEmail(docOf(newsletterStarter("Summit", 2)), { kit: KIT });
  test("four inboxes, a phone at 375px", () => {
    assert.deepEqual(INBOX_VIEWS.map((v) => v.key), ["gmail", "outlook", "apple", "mobile"]);
    assert.equal(inboxPreview(c.html, "mobile").width, 375);
  });
  test("Outlook: Word's limits (no rounded corners, no max-width, the 600px table, no media queries)", () => {
    const o = inboxPreview(c.html, "outlook");
    assert.doesNotMatch(o.html, /border-radius|max-width|@media \(max-width/);
    assert.match(o.html, /<table role="presentation" width="600"/);
    assert.ok(o.notes.some((n) => /Outlook for Windows/.test(n)));
  });
  test("Gmail: no dark rules, and clipped past 102 KB", () => {
    const g = inboxPreview(c.html, "gmail");
    assert.doesNotMatch(g.html, /prefers-color-scheme/);
    assert.equal(g.clipped, false);
    const huge = c.html.replace("</body>", `<p>${"x".repeat(GMAIL_CLIP_BYTES)}</p></body>`);
    const clipped = inboxPreview(huge, "gmail");
    assert.equal(clipped.clipped, true);
    assert.match(clipped.html, /\[Message clipped\]/);
  });
  test("dark mode: Apple applies the email's own dark rules; Gmail and Outlook flip colors; merge tags show sample values", () => {
    assert.match(inboxPreview(c.html, "apple", { dark: true }).html, /<style>[^<]*\.eb\{background:#0d1117!important\}/);
    assert.doesNotMatch(inboxPreview(c.html, "apple", { dark: true }).html, /prefers-color-scheme/);
    assert.match(inboxPreview(c.html, "gmail", { dark: true }).html, /filter:invert\(1\)/);
    assert.match(inboxPreview(c.html, "apple").html, /Hi Alex,/);
    // Light means light, whatever the computer's own setting (found clicking: the phone preview turned dark in a dark-mode app).
    assert.doesNotMatch(inboxPreview(c.html, "mobile").html, /prefers-color-scheme|\.eb\{background/);
    // Outlook reads the button cell's own padding (mso-padding-alt), so the button keeps its size.
    assert.match(inboxPreview(compileEmail(docOf(goodSite()), { kit: KIT }).html, "outlook").html, /<td bgcolor="#[0-9a-f]{6}" style="background:#[0-9a-f]{6};padding:13px 26px">/);
    assert.doesNotMatch(inboxPreview(c.html, "apple").html, /%%unsubscribe_url%%/);
  });
});

describe("Newsletter Studio: the re-format steps both ways", () => {
  test("to the web: the footer and the logo are left out and said; the stories become headings, figures and links", () => {
    const s = newsletterStarter("Summit", 3);
    // D-NL-STARTER-SEPARATE-WIDGETS: a story is a Container of Image, Heading, Text and Button; the title's link is the Heading's.
    const lead = s.pages[0].sections.find((x) => x.id === "lead").columns[0].widgets[0];
    assert.equal(lead.type, "group");
    assert.deepEqual(lead.children.map((w) => w.type), ["image", "heading", "text", "button"]);
    lead.children[1].content.link = { href: "https://summit.example/a" };
    const v = emailToWeb(docOf(s));
    assert.ok(v.changes.some((c) => /unsubscribe footer is left out/.test(c)));
    assert.ok(v.changes.some((c) => /logo is left out/.test(c)));
    assert.ok(!v.blocks.some((b) => /unsubscribe/i.test(b.html)));
    const html = webHtml(v);
    assert.match(html, /<h2>Summit Newsletter<\/h2>/, "the email's h1 steps down: the post title is the page's h1");
    assert.match(html, /<h3><a href="https:\/\/summit\.example\/a">The main story<\/a><\/h3>/);
    assert.doesNotMatch(html, /<table|style="/);
    const kept = webHtml(v, (id) => id !== v.blocks[0].id);
    assert.ok(!kept.includes(v.blocks[0].html), "a block the author leaves out is not published");
  });

  test("from the web: a post becomes Email Studio widgets with full addresses, a video picture, the read-more button and the footer", () => {
    const out = postToEmail({
      title: "Spring is here",
      url: "https://summit.example/spring/",
      excerpt: "Our first visits of the year",
      content_html: '<div class="wp-block"><h2>Spring is here</h2><p>Hello <a href="/book/">book now</a></p><figure><img src="/wp-content/a.jpg" alt="Lawn" width="1200" height="800"><figcaption>The first mow</figcaption></figure><p>https://www.youtube.com/watch?v=dQw4w9WgXcQ</p><iframe src="https://maps.google.com/x"></iframe><form><input></form><script>x()</script></div>',
    }, "Summit", 7);
    const doc = out.site.pages[0];
    assert.equal(doc.mode, "email");
    assert.equal(doc.email.subject, "Spring is here");
    assert.equal(doc.email.issue, 7);
    const ws = doc.sections.find((s) => s.id === "lead").columns[0].widgets;
    assert.deepEqual(ws.map((w) => w.type), ["heading", "text", "image", "video", "button"]);
    assert.match(ws[1].content.body, /href="https:\/\/summit\.example\/book\/"/);
    assert.equal(ws[2].content.image.src, "https://summit.example/wp-content/a.jpg");
    assert.equal(ws[2].content.caption, "The first mow");
    assert.equal(ws[4].content.link.href, "https://summit.example/spring/");
    assert.ok(doc.sections.some((s) => s.columns.some((c) => c.widgets.some((w) => w.type === "email-footer"))));
    assert.ok(out.changes.some((c) => /map or a player/.test(c)));
    assert.ok(out.changes.some((c) => /form/.test(c)));
    const c = compileEmail(doc, { kit: KIT });
    assert.deepEqual(blockingGuards(emailGuards(c)), [], "a pulled post is ready to save once checked");
  });

  test("the masthead is proposed left out (the post has its own title and date) and the excerpt skips it", () => {
    const v = emailToWeb(docOf(newsletterStarter("Summit", 3, "Oct 22, 2026")));
    const off = v.blocks.filter((b) => b.off).map((b) => b.label);
    assert.deepEqual(off, ["Heading: Summit Newsletter", "Text: Issue #3 · Oct 22, 2026", "Line"]);
    assert.ok(v.changes[0].startsWith("The masthead"));
    assert.match(v.excerpt, /^Hi \{\{first name\|reader\}\}, Here is what happened/);
  });

  test("website titles and excerpts arrive as words (entities decoded)", () => {
    const out = postToEmail({ title: "Summit Lawn &amp; Landscape: we&#8217;re open", content_html: "<p>Hi</p>", excerpt: "It&rsquo;s spring" }, "Summit", 2);
    assert.equal(out.site.pages[0].email.subject, "Summit Lawn & Landscape: we’re open");
    assert.equal(out.site.pages[0].email.preheader, "It's spring");
  });

  test("an older issue's email HTML reads into blocks too (its tables are layout, not words)", () => {
    const { widgets } = htmlToWidgets('<table><tr><td><h1>Monthly update</h1><p>News</p><img src="https://x/y.png" alt="Y"></td></tr></table>');
    assert.deepEqual(widgets.map((w) => w.type), ["heading", "text", "image"]);
  });
});

describe("finishing an email for storage and sending", () => {
  test("pictures resolve to their lasting addresses; the design rides along; studio designs are recognised", async () => {
    const s = goodSite();
    s.pages[0].sections[1].columns[0].widgets.push({ id: "lib", type: "image", content: { image: { src: "https://a.blob.core.windows.net/c/x.png?se=1&sig=2", alt: "X", assetId: "ABCDEF00-0000-0000-0000-000000000001" } } });
    let asked = null;
    const f = await finishEmail(s, KIT, async (ids) => { asked = ids; return { "abcdef00-0000-0000-0000-000000000001": "https://api.example.com/api/v1/email-image/T" }; });
    assert.deepEqual(asked, ["abcdef00-0000-0000-0000-000000000001"]);
    assert.match(f.html, /email-image\/T/);
    assert.doesNotMatch(f.html, /sig=2/);
    assert.equal(f.subject, "Spring cleanup slots are open");
    assert.equal(f.document_json, s);
    assert.deepEqual(blockingGuards(f.guards), []);
    assert.equal(isStudioDesign(s), true);
    assert.equal(isStudioDesign(JSON.stringify(s)), true);
    assert.equal(readStudioDesign({ schema: "builder-v2" }), null);
    assert.equal(isStudioDesign({ schema: "ia-design-site", pages: [{ mode: "website" }] }), false);
  });
});

describe("the screens", () => {
  const composer = read("src/components/spark/SparkCampaignComposerModal.tsx");
  const newsletter = read("src/pages/spark/SparkNewsletterPage.tsx");
  const flow = read("src/components/flows/FlowBuilderModal.tsx");
  const flowStudio = read("src/components/flows/SendEmailStudio.tsx");
  const builder = read("src/design/ui/DesignBuilder.tsx");

  test("the composer offers Email Basic | Email Studio | SMS, in Brandon's words", () => {
    assert.match(composer, /label: "Email Basic",\s+icon: Mail,\s+blurb: "Write quick text-based emails to reach your contacts\." \}/);
    assert.match(composer, /label: "Email Studio", icon: Palette,\s+blurb: "Design custom, branded emails, beautifully and simply, with Email Studio\." \}/);
    assert.match(composer, /label: "SMS",/);
    assert.match(composer, /<div className="grid grid-cols-3 gap-3">/);
  });

  test("Email Studio is the catalog's spark_email_studio; locked shows the plan, never an error", () => {
    assert.match(composer, /const studioLocked = featureGate\.ready && featureGate\.locked\("spark_email_studio"\);/);
    assert.match(composer, /if \(locked\) \{ setStudioUpsell\(true\); return; \}/);
    assert.match(composer, /Email Studio is in \{studioNeeds\}/);
    assert.match(composer, /Write it in Email Basic/);
    assert.match(flowStudio, /gate\.locked\("spark_email_studio"\)/);
    assert.match(flowStudio, /See plans/);
  });

  test("Email Basic is today's editor; a campaign built in the older builder keeps its way back in", () => {
    assert.match(composer, /<SparkBodyEditor/);
    // One Creative Studio (11 Nov 2026): the older email builder is deleted; a
    // campaign built in it opens in Email Studio, converted on the way in
    // (design/email/fromBuilderEmail.ts openStoredEmail).
    assert.doesNotMatch(composer, /<EmailBuilder/);
    assert.match(composer, /if \(t === "email" && \(readStudioDesign\(dj\) \|\| isOldBuilderEmail\(dj\)\)\) setEmailMode\("studio"\);/);
    assert.match(composer, /stored=\{documentJson \? \{ design: documentJson, html: contentHtml, subject \} : null\}/);
  });

  test("a designed campaign stores what Email Studio finished: HTML, text, subject, design", () => {
    assert.match(composer, /onUse=\{\(f\) => \{\s*setDocumentJson\(f\.document_json\);\s*setContentHtml\(f\.html\);\s*setContentText\(f\.text\);\s*if \(f\.subject\.trim\(\)\) setSubject\(f\.subject\.trim\(\)\);/);
    assert.match(composer, /payload\.document_json = documentJson \|\| null;/);
  });

  // 28 Oct 2026 (Brandon's approved scheduler): the row's Publish to site and
  // its re-format window are gone; the website gets the re-format's own
  // version (webVersionOf, the masthead left out) on every save and on the ⋯
  // menu's Post to my website now. The pull (+ Website post) keeps its step.
  test("Newsletter Studio opens Email Studio with the newsletter type; the website gets the re-formatted version, the pull keeps its step", () => {
    assert.match(newsletter, /<EmailStudio\s+kind="newsletter"/);
    assert.doesNotMatch(newsletter, /ReformatForWebModal/);
    assert.match(newsletter, /<PullFromWebsiteModal/);
    assert.match(newsletter, /const v = webVersionOf\(/);
    assert.match(newsletter, /webHtml\(v, \(id\) => !left\.has\(id\)\)/);
    assert.match(newsletter, /newsletters\/\$\{n\.id\}\/publish`, webBodyOf\(n\)\)/);
    assert.match(newsletter, /payload\.wp_post_id = studio\.post\.id;/);
  });

  test("the workflow's send-email step can be designed in Email Studio, and the design hides the raw message box", () => {
    // Found by the catalog's form (the step that writes its own message), never a step key in the builder.
    assert.match(flow, /\{step\.form\.some\(\(f\) => f\.key === "body_html"\) && <div className="mt-3"><SendEmailStudio/);
    assert.match(flow, /\.filter\(\(f\) => !\(node\.config\?\.studio_doc && f\.key === "body_html"\)\)/);
    assert.match(flowStudio, /subject: f\.subject, body_html: f\.html, body_text: f\.text, studio_doc: f\.document_json/);
    assert.match(flowStudio, /delete next\.template_key;\s*delete next\.template_id;/);
  });

  test("the builder: View as, dark mode, the size meter, the checks, Send me a test, and stops block Use", () => {
    for (const id of ["email-view-as", "email-size", "email-checks", "email-guards", "email-send-test", "email-subject", "email-preheader"]) assert.ok(builder.includes(`data-testid="${id}"`), id);
    assert.match(builder, /if \(isEmail && stops\.length\) \{ setMessage\(`Fix this first:/);
    assert.match(builder, /Previews are drawn by our own rules for each inbox, so they are close, not exact\./);
  });
});
