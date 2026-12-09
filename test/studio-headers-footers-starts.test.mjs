// test/studio-headers-footers-starts.test.mjs — Brandon's approved mockup, 15 Nov 2026
// (knowledge-base/projects/MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15.html): four new footer
// starts in Website Studio, and the walkthrough (Gate B: a Tour stop, the Self Guided
// "Build your header and footer" and the How To "Headers and footers").
//
//   1. Each new footer start builds, uses only registered widgets (never the html widget),
//      and compiles through the real compiler (design/compile.ts), alone and as the
//      website's footer.
//   2. The "Designed and powered by" line names the agency from data (white label) and is
//      left out when there is no agency.
//   3. The form footer asks for a phone, so it keeps the form widget's own texting consent.
//   4. The help: the Tour stop, the seven Self Guided steps, the How To, the help index.
//
// Mutations run by hand on 15 Nov 2026 (each turned this file red, then was restored):
//   · the form footer's widget "form" -> "html"                      → 1 (no html, compiles) and 3 fail
//   · agencyCredit always a line, "Intelligent Analytics" fallback  → 2 (left out, never hard-coded) fails
//   · the texting consent box dropped from the form                 → 3 fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { FOOTER_STARTS, HEADER_STARTS, FOOTER_CHIPS, agencyCredit, startSite, TEXTING_CONSENT_BOX, TEXTING_CONSENT_LINE } from "../src/design/samples/siteStarts.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { compilePage } from "../src/design/compile.ts";
import { webStudioTemplates } from "../src/design/studioTemplates.ts";
import { addPart, regionsFor } from "../src/design/siteParts.ts";
import { copySection } from "../src/design/editOps.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { HELP_TOPICS, topicById } from "../src/help/topics.ts";
import { buildHelpTree } from "../src/help/helpTree.ts";
import { resolveSteps, topicSelfGuided, topicTour } from "../src/journeys/helpTopics.ts";
import { unsafeHits } from "../scripts/help-safety.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const NEW_IDS = ["footer-cta-form", "footer-link-columns", "footer-service-areas", "footer-logo-address"];
const ctx = {
  name: "Prairie Edge Lawn & Snow",
  menu: [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/services/" } }, { label: "Contact", link: { href: "/contact/" } }],
  booking: { label: "Book a visit", href: "https://book.example/prairie" },
  phone: "(515) 555-0100",
  agency: "Lakeside Web Partners",
  year: 2026,
};
const start = (id) => FOOTER_STARTS.find((s) => s.id === id);
const widgetsOf = (sections) => {
  const out = [];
  const walk = (list) => list.forEach((w) => { out.push(w); if (w.children) walk(w.children); });
  for (const s of sections) for (const c of s.columns) walk(c.widgets);
  return out;
};
/** A start compiled as a page (the picker's preview, studioTemplates.webStudioTemplates). */
function compileStart(id, c = ctx) {
  const t = webStudioTemplates("footer", c, null).find((x) => x.id === id);
  const site = t.site();
  return compilePage(site.pages[0], { site });
}
/** A start made the website's footer, as Headers & footers + New does it (HeadersFooters.tsx make), then a page compiled. */
function compileAsFooter(id, c = ctx) {
  const base = blankSite(c.name);
  const from = startSite(base, start(id), c);
  const taken = new Set();
  const sections = from.pages[0].sections.map((s) => copySection(base, s, taken));
  const { site, id: partId } = addPart(base, { kind: "footer", name: "Main footer", rules: [{ show: true, place: "site" }], sections }, "2026-11-15T12:00:00Z");
  const page = site.pages[0];
  return { partId, regions: regionsFor(site, page), compiled: compilePage(page, { site }) };
}

describe("1. the four new footer starts (the mockup's cards)", () => {
  test("all four are footer starts, in the mockup's order after the three of today, with the mockup's names", () => {
    assert.deepEqual(FOOTER_STARTS.map((s) => s.id), ["footer-simple", "footer-columns", "footer-social", ...NEW_IDS]);
    assert.deepEqual(NEW_IDS.map((id) => start(id).name), ["Call to action with a form", "Link columns", "Columns with service areas", "Logo, address and phone"]);
    for (const id of NEW_IDS) {
      const s = start(id);
      assert.equal(s.kind, "footer", id);
      assert.deepEqual(s.categories, [], `${id}: footers have no chips (FOOTER_CHIPS is empty)`);
      assert.ok(s.useCase && s.bestFor, id);
    }
    assert.deepEqual(FOOTER_CHIPS, []);
    // Not this branch: the two mega menu headers wait for feat/studio-mega-menu-1115.
    assert.deepEqual(HEADER_STARTS.map((s) => s.id), ["header-classic", "header-simple", "header-topbar", "header-centered"]);
  });

  test("each one builds: footer sections with columns and widgets, ids unique", () => {
    for (const id of NEW_IDS) {
      const sections = start(id).sections(ctx);
      assert.ok(sections.length >= 1, id);
      for (const s of sections) {
        assert.equal(s.tag, "footer", `${id} ${s.id} is a footer band`);
        assert.ok(s.columns.length >= 1 && s.columns.every((c) => c.widgets.length >= 1), `${id} ${s.id}`);
      }
      const all = [...sections.map((s) => s.id), ...sections.flatMap((s) => s.columns.map((c) => c.id)), ...widgetsOf(sections).map((w) => w.id)];
      assert.equal(new Set(all).size, all.length, `${id}: every id once`);
    }
  });

  test("each one uses only registered Website Studio widgets, never the html widget", () => {
    for (const id of NEW_IDS) {
      for (const c of [ctx, { name: "X", menu: [] }]) {
        for (const w of widgetsOf(start(id).sections(c))) {
          assert.ok(WIDGETS[w.type], `${id}: ${w.type} is a registered widget`);
          assert.notEqual(w.type, "html", `${id}: no html widget`);
          assert.ok(WIDGETS[w.type].modes.includes("website"), `${id}: ${w.type} is a website widget`);
        }
      }
    }
  });

  test("each one compiles through the real compiler with no unknown widget and no note", () => {
    for (const id of NEW_IDS) {
      const p = compileStart(id);
      assert.ok(p.html.startsWith("<!doctype html>"), id);
      assert.deepEqual(p.unknown, [], id);
      assert.deepEqual(p.notes, [], id);
    }
  });

  test("each one, made the website's footer, is the footer every page gets and compiles there", () => {
    for (const id of NEW_IDS) {
      const { partId, regions, compiled } = compileAsFooter(id);
      assert.equal(regions.footer?.id, partId, id);
      assert.deepEqual(compiled.unknown, [], id);
      assert.deepEqual(compiled.notes, [], id);
      assert.match(compiled.html, /<footer/, `${id} is drawn as the page's footer`);
    }
    assert.match(compileAsFooter("footer-cta-form").compiled.html, /Ready to get started\?/);
  });

  test("the context fills them (name, phone, menu, booking, year); no fact is made up when it is missing", () => {
    const cta = compileStart("footer-cta-form").html;
    assert.match(cta, /Ready to get started\?/);
    assert.match(cta, /href="tel:5155550100"/);
    assert.match(cta, /Prairie Edge Lawn &amp; Snow · Your address · \(515\) 555-0100/);
    for (const h of ["Phone", "Address", "Hours", "Follow us"]) assert.match(cta, new RegExp(`>${h}</h4>`), h);

    const cols = compileStart("footer-link-columns").html;
    for (const h of ["Services", "Company", "Resources", "Talk to us"]) assert.match(cols, new RegExp(`>${h}</h4>`), h);
    assert.match(cols, /href="https:\/\/book\.example\/prairie"[^>]*>Book a visit/, "the header's booking button");
    assert.match(cols, /© 2026 Prairie Edge Lawn &amp; Snow/);
    for (const l of ["Sign in", "Privacy", "Terms"]) assert.match(cols, new RegExp(`>${l}</a>`), l);
    assert.match(cols, /A line about a partner or sister company/, "the optional line");
    assert.match(cols, /href="\/services\/"[^>]*>Services<\/a>/, "the Company column is the website's menu");

    const areas = compileStart("footer-service-areas").html;
    for (const h of ["Contact", "Service areas", "Quick links"]) assert.match(areas, new RegExp(`>${h}</h4>`), h);
    assert.match(areas, /© 2026 Prairie Edge Lawn &amp; Snow · Your city · Your tagline/);

    const logo = compileStart("footer-logo-address").html;
    assert.match(logo, /href="tel:5155550100">\(515\) 555-0100</);
    assert.match(logo, /href="\/privacy\/">Privacy Policy</);

    // No phone, no booking, no menu: placeholders, never an invented number.
    const bare = { name: "Prairie Edge", menu: [], year: 2026 };
    const b1 = widgetsOf(start("footer-cta-form").sections(bare));
    assert.ok(b1.filter((w) => w.type === "phone-hours").every((w) => w.content.phone === ""), "an empty phone shows the widget's own Add your phone number");
    assert.match(compileStart("footer-cta-form", bare).html, /Add your phone number/);
    assert.match(compileStart("footer-logo-address", bare).html, /Your phone number/);
    assert.match(compileStart("footer-link-columns", bare).html, /href="\/contact\/"[^>]*>Book a call/, "no booking page: the mockup's Book a call to Contact");
    const starts = read("src/design/samples/siteStarts.ts");
    assert.doesNotMatch(starts, /555-0\d{3}/, "no made-up phone number in the starts");
  });

  test("the year: the context's, else this year when the start is picked", () => {
    const y = new Date().getFullYear();
    const html = compileStart("footer-service-areas", { name: "Prairie Edge", menu: [] }).html;
    assert.match(html, new RegExp(`© ${y} Prairie Edge`));
  });
});

describe("2. Designed and powered by: the agency's own name, from data", () => {
  test("with an agency the line names it; with none the line is left out", () => {
    assert.equal(agencyCredit("Lakeside Web Partners"), "Designed and powered by Lakeside Web Partners");
    assert.equal(agencyCredit("  Lakeside Web Partners "), "Designed and powered by Lakeside Web Partners");
    assert.equal(agencyCredit("A & B <Web>"), "Designed and powered by A &amp; B &lt;Web&gt;");
    for (const none of [null, undefined, "", "   "]) assert.equal(agencyCredit(none), null, JSON.stringify(none));

    const withAgency = start("footer-logo-address").sections(ctx);
    assert.equal(withAgency.length, 2);
    assert.match(compileStart("footer-logo-address").html, /Designed and powered by Lakeside Web Partners/);
    for (const none of [null, undefined, "", "  "]) {
      const c = { ...ctx, agency: none };
      const secs = start("footer-logo-address").sections(c);
      assert.equal(secs.length, 1, `no agency (${JSON.stringify(none)}): one band`);
      assert.doesNotMatch(compileStart("footer-logo-address", c).html, /Designed and powered by/);
    }
  });

  test("never a hard-coded agency: the name comes from lib/agencyName.ts useAgencyName on Headers & footers", () => {
    const starts = read("src/design/samples/siteStarts.ts");
    assert.doesNotMatch(starts.replace(/^\s*(\/\/|\*|\/\*).*$/gm, ""), /Intelligent Analytics|Briarwood|Rolling In It|Midwest Ag/, "no agency or client name in on-screen words");
    const h = read("src/arion/sites/HeadersFooters.tsx");
    assert.match(h, /import \{ useAgencyName \} from '\.\.\/\.\.\/lib\/agencyName';/);
    assert.match(h, /const agency = useAgencyName\(\);/);
    assert.match(h, /webStudioTemplates\(step\.draft\.kind, \{ name: site\.name \|\| name, menu: siteMenuItems\(site, pagePathOf\), booking: booking \?\? null, agency, /);
  });
});

describe("3. the form footer keeps texting consent (it asks for a phone)", () => {
  test("name, phone, email, message; an unticked, optional I agree box for texts; the Consent line", () => {
    const form = widgetsOf(start("footer-cta-form").sections(ctx)).find((w) => w.type === "form");
    assert.ok(form);
    const fields = form.content.fields;
    assert.deepEqual(fields.slice(0, 4).map((f) => [f.name, f.kind]), [["name", "text"], ["phone", "tel"], ["email", "email"], ["message", "textarea"]]);
    const box = fields.find((f) => f.kind === "acceptance");
    assert.ok(box, "the form widget's I agree box");
    assert.equal(box.label, TEXTING_CONSENT_BOX);
    assert.equal(box.required, false, "texting consent is never a condition of sending");
    assert.equal(form.content.consent, TEXTING_CONSENT_LINE);
    const html = compileStart("footer-cta-form").html;
    assert.match(html, /<input type="checkbox" id="[^"]+-text_consent" name="text_consent" value="yes">/, "not required, not ticked");
    assert.match(html, /<p class="ds-small">We only text you if you tick the box\./);
    assert.match(html, /<input type="tel"/);
  });
});

describe("4. the walkthrough: Tour, Self Guided, How To (Gate B)", () => {
  const topic = topicById("headers-footers");
  test("the How To exists, is in the Help list and in Digital Presence's Build your header and footer section", () => {
    assert.ok(topic);
    assert.ok(HELP_TOPICS.includes(topic));
    assert.equal(topic.title, "Headers and footers");
    assert.deepEqual(topic.path, ["Digital Presence", "Website", "Brand & Layout"]);
    const arion = buildHelpTree().find((g) => g.key === "arion");
    const section = arion.sections.find((s) => s.label === "Build your header and footer");
    assert.ok(section, "the walkthrough's own section");
    assert.ok(section.howTos.some((t) => t.id === "headers-footers"));
  });

  test("the Tour stop is on Brand & Layout > Headers & footers, in the mockup's words", () => {
    const tour = topicTour(topic);
    assert.equal(tour.steps.length, 1);
    assert.equal(tour.steps[0].body, "Your header and footer show on every page. Make one, pick where it shows, change it in Website Studio.");
    assert.equal(tour.steps[0].targetSelector, '[data-tour="tab-header-footer"]');
    assert.equal(tour.steps[0].route, "/app/services/arion_website_design");
  });

  test("the Self Guided has the mockup's seven steps, each a real click; the mega menu step is Menu > a link > Opens", () => {
    const [{ step }] = resolveSteps(["arion.parts_build"]);
    assert.equal(step.sectionLabel, "Build your header and footer");
    const flow = topicSelfGuided(topic);
    const titles = flow.steps.map((s) => s.title);
    for (const [n, words] of [["1.", "+ New header"], ["2.", "logo"], ["3.", "mega menu"], ["4.", "Phone view"], ["5.", "+ New footer"], ["6.", "Where it shows"], ["7.", "Publish headers and footers"]]) {
      const i = titles.findIndex((t) => t.startsWith(`${n} `));
      assert.ok(i >= 0 && titles[i].toLowerCase().includes(words.toLowerCase()), `step ${n} ${words}`);
    }
    const order = ["1.", "2.", "3.", "4.", "5.", "6.", "7."].map((n) => titles.findIndex((t) => t.startsWith(`${n} `)));
    assert.deepEqual([...order].sort((a, b) => a - b), order, "in the mockup's order");
    const mega = flow.steps.find((s) => s.title.startsWith("3. "));
    assert.match(mega.body, /set Opens to a mega menu: two panels/);
    const sel = flow.steps.map((s) => s.targetSelector);
    for (const hook of ["parts-new", "part-kind-header", "part-kind-footer", "part-name", "part-setup-next", "template-library-load", "ds-settings", "ds-device-phone", "parts-where", "part-rules-save", "parts-publish"]) {
      assert.ok(sel.includes(`[data-tour="${hook}"]`), hook);
    }
    // 9 Dec 2026 (pages draft/publish, M4): headers and footers publish from their own screen; the Pages bar is gone.
    assert.ok(read("src/arion/sites/HeadersFooters.tsx").includes('testId="parts-publish"'), "Publish headers and footers is on the Headers & footers tab");
  });

  test("the screens carry the hooks the Self Guided clicks", () => {
    const h = read("src/arion/sites/HeadersFooters.tsx");
    for (const hook of ["data-tour={`part-kind-${k}`}", 'data-tour="part-kind-next"', 'data-tour="part-name"', 'data-tour="part-setup-next"', 'data-tour="part-rules-save"', 'data-tour="parts-new"', 'data-tour="parts-where"']) assert.ok(h.includes(hook), hook);
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.ok(b.includes("data-tour={`ds-device-${d.key}`}"));
    assert.ok(b.includes('data-tour="ds-settings"'));
    assert.ok(read("src/builder/TemplateLibrary.tsx").includes('data-tour="template-library-load"'));
  });

  test("the How To: every start, where it shows, sticky headers, the phone menu, mega menus, one header for every page", () => {
    const text = topic.sections.flatMap((s) => [s.heading, ...(s.text ?? []), ...(s.steps ?? [])]).join("\n");
    for (const s of [...HEADER_STARTS, ...FOOTER_STARTS]) assert.ok(text.includes(`${s.name}:`), `the How To says what ${s.name} is for`);
    assert.match(text, /a page's own choice \(New page, Header and Footer\) beats every rule/);
    assert.match(text, /a Not on rule takes it off/i);
    assert.match(text, /a chosen page or post beats All pages, All posts or Blog list, which beat Entire site/);
    assert.match(text, /the one changed last wins/);
    assert.match(text, /Stick to the top when scrolling/);
    assert.match(text, /Fold into a button on/);
    assert.match(text, /On a phone \(in a header\)/);
    assert.match(text, /set Opens to a mega menu/);
    assert.match(text, /Change it once in Website Studio and every one of those pages changes/);
  });

  test("plain words: no em dash, no tenant, American spelling (the help safety check)", () => {
    const words = [topic.title, topic.short, topic.answer, ...topic.asks, ...topic.sections.flatMap((s) => [s.heading, ...(s.text ?? []), ...(s.steps ?? [])])];
    const [{ step }] = resolveSteps(["arion.parts_build"]);
    words.push(step.explain.title, step.explain.body, ...(step.doIt ?? []).flatMap((d) => [d.title, d.body, d.whenMissing ?? ""]));
    for (const s of FOOTER_STARTS) words.push(s.name, s.useCase, s.bestFor);
    for (const wd of words) {
      assert.ok(!wd.includes("—"), `no em dash: ${wd}`);
      assert.ok(!/tenant/i.test(wd), `no tenant: ${wd}`);
      assert.deepEqual(unsafeHits(wd), [], wd);
    }
  });

  test("the help index has the How To (rebuilt with scripts/gen-help-index.mjs)", () => {
    const index = JSON.parse(read("src/help/helpIndex.json"));
    const e = index.entries.find((x) => x.id === "topic:headers-footers");
    assert.ok(e);
    assert.equal(e.kind, "topic");
    assert.equal(e.route, "/app/services/arion_website_design?tab=header-footer");
    assert.equal(index.counts.topics, HELP_TOPICS.length);
  });
});
