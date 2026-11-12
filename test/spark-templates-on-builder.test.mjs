// test/spark-templates-on-builder.test.mjs — the SPARK email TEMPLATE on the
// one builder (BUILDER_PLATFORM_SCOPE_2026-09-15 §13.5, §13.8).
//
// §13.8's outstanding item, in its own words: "The template editor
// (SparkTemplateEditorModal) still uses the form-and-TipTap shape. It is the
// third door in §13.5's table and the only one not yet moved; blocks_json
// already accepts the model."
//
// ── WHAT THESE PIN, AND THE MUTATION THAT TURNS EACH RED ──────────────────
// Only #1 was actually run on 2026-09-16. The rest are written down so the
// next person can run them, not claimed as run — a green check proves nothing
// until somebody makes it fail on purpose.
//
//   1. A SAVE WRITES BOTH — the rendered body AND the design, from one render.
//      `body_html` is what `emailSender.renderTemplate` mails and what every
//      automation, welcome worker and POST /email-templates/send goes through;
//      `blocks_json` is what the builder opens next time. A save that wrote
//      only the design would leave a template that opens beautifully and mails
//      nothing.
//        MUTATION RUN 2026-09-16: delete `body_html` from templateDoc's
//        designFields → "a saved template is still mailable by the old send
//        path" RED, and three more with it. Restored.
//
//   2. THE ROUND TRIP — what a save writes, the builder opens again as the
//      same document, with NO "we interpreted this" note.
//        mutation: have templateRowForBuilder return content_html only → the
//        note appears and the widgets come back re-scanned → red.
//
//   3. A LEGACY BODY IS NOT LOST — a template written in the old editor opens
//      with its words, its links and its pictures, and SAYS it was interpreted.
//        mutation: drop openEmailDocument's html branch → red.
//
//   4. CREATE ≠ UPDATE — `is_active` is absent from the create body (the route
//      does not accept it and the column defaults to 1) and `template_key` is
//      absent from the update body (it is the handle automations hold).
//        mutation: spread the same object into both → red.
//
//   5. THERE IS ONE EMAIL EDITOR — the library opens the builder, and the old
//      modal no longer has an email branch to drift from it.
//        mutation: re-add `body_html` to SparkTemplateEditorModal → red.
//
// ONE CREATIVE STUDIO (Brandon, 11 Nov 2026): the template door opens Email
// Studio (design/ui/EmailStudio), the same Design Studio every studio is. The
// email adapter and its templateDoc.ts are deleted; what a template row is
// (open, save, create vs update) lives in components/spark/emailTemplateRow.ts,
// and every stored email opens through design/email/fromBuilderEmail.ts
// openStoredEmail. The promises above stand and are pinned against those.
// The old builder's merge-target table (EmailBuilder MERGE_TARGETS) went with
// the builder; Email Studio's "Insert dynamic tag" is pinned with the studio.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { emptyDocument, makeSection, makeWidget, resetIds } from "../src/builder/model.ts";
import { emailStarter } from "../src/design/email/samples.ts";
import { finishEmail, readStudioDesign } from "../src/design/email/finish.ts";
import { openStoredEmail } from "../src/design/email/fromBuilderEmail.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";
import {
  storedOfTemplate, templateCreateBody, templatePatchBody, templateBlockers,
  slugifyTemplateKey, hasDesign, settingsFromRow, DEFAULT_TEMPLATE_SETTINGS,
} from "../src/components/spark/emailTemplateRow.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8");

/**
 * The CODE, without the prose around it.
 *
 * Every "this is gone" assertion below reads a file for a word that must no
 * longer appear. The header comments explain what was deleted and WHY, and say
 * the deleted things by name — so a raw grep would fail on the explanation and
 * the fix would be to delete the explanation. Same discipline as brand-kit's
 * own grep, and for the same reason.
 */
const stripComments = (t) =>
  t.replace(/\/\*[\s\S]*?\*\//g, "")
   .replace(/^[ \t]*\/\/.*$/gm, "")
   .replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
const code = (rel) => stripComments(read(rel));

const META = { subject: "You're booked, {{first name}}", preheader: "See you soon" };
const SETTINGS = { ...DEFAULT_TEMPLATE_SETTINGS, name: "Appointment confirmed", category: "transactional", from_email: "hello@example.test" };
const open = (row) => openStoredEmail(storedOfTemplate(row), { businessName: "Rolling In It", kind: "email" });

/** A small template design (Email Studio's own starter), with its subject and preview line. */
function templateDesign() {
  const s = emailStarter("Rolling In It");
  return { ...s, pages: [{ ...s.pages[0], email: { ...s.pages[0].email, ...META } }, ...s.pages.slice(1)] };
}

/** What Email Studio hands the door when the author saves. */
const finished = () => finishEmail(templateDesign(), NEUTRAL_BRAND_KIT);

/* ══════════════════════════════════════════════════════════════════════════
   1. A save writes BOTH, from one render
   ══════════════════════════════════════════════════════════════════════════ */

describe("a template saved from the studio keeps working for every existing sender", () => {
  test("a saved template is still mailable by the old send path — MUTATION 1", async () => {
    const f = await finished();
    const body = templateCreateBody(f, SETTINGS);
    // renderTemplate reads body_html and NOTHING else. This is the assertion
    // that the design did not replace the thing that actually gets mailed.
    assert.equal(typeof body.body_html, "string");
    assert.ok(body.body_html.length > 0, "body_html must carry the rendered email");
    assert.match(body.body_html, /Then tell them what to do next\./);
    assert.match(body.body_html, /<table/i, "the mailed body is table-based");
    assert.equal(typeof body.body_text, "string");
    assert.match(body.body_text, /Then tell them what to do next\./);
    assert.equal(body.subject, META.subject);
    assert.equal(body.preheader, META.preheader);
  });

  test("the design goes to blocks_json — the column that already held it", async () => {
    const f = await finished();
    const body = templateCreateBody(f, SETTINGS);
    assert.equal(body.blocks_json, f.document_json, "the design itself, not a copy of it");
    assert.ok(readStudioDesign(body.blocks_json), "an Email Studio design");
  });

  test("the body and the design are produced from ONE render, so they cannot disagree", async () => {
    const f = await finished();
    const body = templateCreateBody(f, SETTINGS);
    // Finish the stored design again and get the same string back.
    const again = await finishEmail(body.blocks_json, NEUTRAL_BRAND_KIT);
    assert.equal(again.html, body.body_html);
  });

  test("the merge tags are stored AS WRITTEN — a template is not previewed into every recipient", async () => {
    const body = templateCreateBody(await finished(), SETTINGS);
    assert.match(body.body_html, /\{\{first name\|there\}\}/);
    assert.doesNotMatch(body.body_html, /Alex/, "the preview's sample contact never reaches the stored body");
  });

  test("the unsubscribe footer is on the body a template stores", async () => {
    const body = templateCreateBody(await finished(), SETTINGS);
    assert.match(body.body_html, /[Uu]nsubscribe/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   2. The round trip
   ══════════════════════════════════════════════════════════════════════════ */

describe("what a save writes, the studio opens again", () => {
  test("a designed row comes back as the SAME design, uninterpreted — MUTATION 2", async () => {
    const saved = templateCreateBody(await finished(), SETTINGS);
    // The row as LUMEN would hand it back.
    const row = {
      id: 7, name: saved.name, subject: saved.subject, preheader: saved.preheader,
      body_html: saved.body_html, body_text: saved.body_text, blocks_json: saved.blocks_json,
    };
    const opened = open(row);
    assert.equal(opened.from, "studio", "nothing was guessed");
    assert.deepEqual(opened.site, saved.blocks_json);
  });

  test("it survives the JSON round trip SQL actually performs", async () => {
    const saved = templateCreateBody(await finished(), SETTINGS);
    // NVARCHAR(MAX) in, string out — the driver hands back text, not an object.
    const opened = open({ blocks_json: JSON.stringify(saved.blocks_json), body_html: saved.body_html });
    assert.equal(opened.from, "studio");
    assert.deepEqual(opened.site, JSON.parse(JSON.stringify(saved.blocks_json)));
  });

  test("the design wins over the body, when a row carries both", async () => {
    const saved = templateCreateBody(await finished(), SETTINGS);
    const opened = open({ blocks_json: saved.blocks_json, body_html: "<p>a stale body nobody should see</p>" });
    const text = JSON.stringify(opened.site);
    assert.doesNotMatch(text, /stale body/);
    assert.match(text, /Then tell them what to do next/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   3. A legacy template loses nothing
   ══════════════════════════════════════════════════════════════════════════ */

describe("a template written in the old editor opens in the studio", () => {
  const LEGACY = {
    id: 3,
    name: "Welcome",
    subject: "Welcome to {{business name}}",
    body_html: [
      "<h2>Welcome aboard</h2>",
      "<p>Hi {{first name}}, thanks for joining <strong>us</strong>.</p>",
      '<p>Your <a href="https://example.test/setup">setup link</a> is ready.</p>',
      '<img src="https://cdn.example.test/hero.png" alt="Our team" />',
      "<ul><li>One</li><li>Two</li></ul>",
    ].join("\n"),
    blocks_json: null,
  };

  test("the words, the pictures and the links all arrive — MUTATION 3", () => {
    const opened = open(LEGACY);
    assert.equal(opened.from, "html", "read from the body it already sends");
    const text = JSON.stringify(opened.site);
    assert.match(text, /Welcome aboard/);
    assert.match(text, /https:\/\/example\.test\/setup/, "the link is still a link");
    assert.match(text, /<strong>us<\/strong>/, "the bold survived");
    assert.match(text, /hero\.png/, "the picture survived");
    assert.match(text, /\{\{first name\}\}/, "the merge tag was not resolved on the way in");
  });

  test("a template designed in the older builder is converted, and the studio SAYS so", () => {
    resetIds();
    const doc = emptyDocument({ style: "newsletter", accent: "#0C4A60" });
    doc.sections = [makeSection({
      label: "Body", layout: 1,
      columns: [{ id: "c1", widgets: [
        makeWidget("heading", { text: "Your appointment is confirmed" }),
        makeWidget("paragraph", { text: 'Questions? <a href="https://rollinginit.example.test">Get in touch</a>.' }),
      ] }],
    })];
    const opened = open({ blocks_json: JSON.stringify(doc), body_html: "<p>old body</p>", subject: "Booked" });
    assert.equal(opened.from, "converted");
    const text = JSON.stringify(opened.site);
    assert.match(text, /Your appointment is confirmed/);
    assert.match(text, /rollinginit\.example\.test/);
    assert.doesNotMatch(text, /old body/, "the design wins over the body");
    assert.match(read("design/ui/EmailStudio.tsx"), /opened\?\.from === "converted"\s*\?\s*"This was made in the older email builder\./);
  });

  test("saving it then writes BOTH, so the next open is not a re-scan", async () => {
    const opened = open(LEGACY);
    const f = await finishEmail(opened.site, NEUTRAL_BRAND_KIT);
    const body = templatePatchBody(f, { ...SETTINGS, name: "Welcome" });
    assert.ok(body.body_html.length > 0);
    assert.ok(readStudioDesign(body.blocks_json));
    assert.equal(open({ blocks_json: body.blocks_json, body_html: body.body_html }).from, "studio", "the second open interprets nothing");
  });

  test("an empty template opens on an empty email, not on a broken page", () => {
    const opened = open({ body_html: "", blocks_json: null });
    assert.equal(opened.from, "empty");
    assert.equal(opened.site.pages.length, 1);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   4. Create is not update
   ══════════════════════════════════════════════════════════════════════════ */

describe("the two payloads say only what their route accepts", () => {
  test("create never sends is_active — the route drops it and the column defaults to 1 — MUTATION 4", async () => {
    const body = templateCreateBody(await finished(), SETTINGS);
    assert.ok(!("is_active" in body), "sending a field the route ignores reads as 'I set this'");
  });

  test("create derives the stable key from the name", async () => {
    const body = templateCreateBody(await finished(), SETTINGS);
    assert.equal(body.template_key, "appointment_confirmed");
  });

  test("update never sends template_key — a rename must not repoint an automation", async () => {
    const body = templatePatchBody(await finished(), { ...SETTINGS, name: "Renamed entirely" });
    assert.ok(!("template_key" in body));
    assert.equal(body.name, "Renamed entirely");
  });

  test("update does carry is_active, which is the only place it can be set", async () => {
    const f = await finished();
    assert.equal(templatePatchBody(f, { ...SETTINGS, is_active: false }).is_active, false);
    assert.equal(templatePatchBody(f, { ...SETTINGS, is_active: true }).is_active, true);
  });

  test("the template-only settings ride along, and blank means null rather than empty string", async () => {
    const body = templateCreateBody(await finished(), { ...DEFAULT_TEMPLATE_SETTINGS, name: "X", category: "marketing" });
    assert.equal(body.category, "marketing");
    assert.equal(body.description, null);
    assert.equal(body.from_email, null);
    assert.equal(body.reply_to, null);
  });

  test("a preview line left blank is null, not the empty string", async () => {
    const f = await finished();
    assert.equal(templateCreateBody({ ...f, preheader: "" }, SETTINGS).preheader, null);
  });

  test("what is still missing is said in words, before the route answers 400", () => {
    assert.deepEqual(templateBlockers({ subject: "" }, { name: "" }), ["a name (This template, on the right)", "a subject line"]);
    assert.deepEqual(templateBlockers({ subject: "" }, { name: "Named" }), ["a subject line"]);
    assert.deepEqual(templateBlockers({ subject: META.subject }, { name: "Named" }), []);
  });

  test("the key is a slug, and the SMS editor spells it the same way", () => {
    assert.equal(slugifyTemplateKey("Welcome — new customer!"), "welcome_new_customer");
    assert.equal(slugifyTemplateKey("  "), "");
    assert.match(read("components/spark/SparkTemplateEditorModal.tsx"), /import \{ slugifyTemplateKey \} from "\.\/emailTemplateRow";/,
      "one spelling of a template key, imported rather than copied");
  });

  test("settingsFromRow reads a row without inventing anything", () => {
    assert.deepEqual(settingsFromRow(null), DEFAULT_TEMPLATE_SETTINGS);
    const s = settingsFromRow({ name: "N1", category: "system", description: "d", from_name: "N", from_email: "e@x.test", reply_to: "r@x.test", is_active: false });
    assert.equal(s.name, "N1");
    assert.equal(s.category, "system");
    assert.equal(s.is_active, false);
    // A row that predates the column is ACTIVE, not inactive — an absent flag
    // must never switch a working template off.
    assert.equal(settingsFromRow({}).is_active, true);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   5. The library, and the editor that is gone
   ══════════════════════════════════════════════════════════════════════════ */

describe("there is ONE email editor", () => {
  const PAGE = code("pages/spark/SparkTemplatesPage.tsx");
  const OLD = code("components/spark/SparkTemplateEditorModal.tsx");
  const NEW = code("components/spark/SparkTemplateBuilderModal.tsx");

  test("the old modal has no email branch left to drift — MUTATION 5", () => {
    for (const gone of ["body_html", "SparkBodyEditor", "CTAEditorBlock", "preheader", "email-templates"]) {
      assert.ok(!OLD.includes(gone), `SparkTemplateEditorModal still carries ${gone} — two editors over one column`);
    }
  });

  test("it is SMS, and it still is", () => {
    assert.match(OLD, /sms-templates/);
    assert.match(OLD, /segment\(s\)/, "the one thing an SMS writer needs to see");
  });

  test("the library opens an email template in Email Studio", () => {
    assert.match(PAGE, /SparkTemplateBuilderModal/);
    assert.match(NEW, /<EmailStudio\s+kind="email"/);
    assert.match(NEW, /stored=\{row \? storedOfTemplate\(row\) : null\}/, "the row opens through the one door");
    assert.doesNotMatch(NEW, /EmailBuilder/);
  });

  test("the dead 'advanced editor' link is gone — it routed back to this page", () => {
    assert.ok(!PAGE.includes("spark_email_templates"), "the link pointed at a page that redirects here");
    assert.ok(!OLD.includes("spark_email_templates"));
  });

  test("the template door does not render its own canvas, subject box or widget pane", () => {
    for (const engine of ["BuilderShell", "BuilderFrame", "Canvas", "renderEmailSection", "SectionGallery", "DesignBuilder"]) {
      assert.ok(!NEW.includes(engine), `SparkTemplateBuilderModal reaches past EmailStudio for ${engine}`);
    }
  });

  test("it follows the clone a system template turns into, instead of cloning again", () => {
    // PATCH on a platform-tenant system row returns a NEW tenant-owned row.
    assert.match(NEW, /savingToId/);
    assert.match(NEW, /saved\.id !== savingToId/);
  });
});

describe("the library can say which rows were designed", () => {
  test("hasDesign is true for an Email Studio design and for the older builder's document", async () => {
    const f = await finished();
    assert.equal(hasDesign({ blocks_json: f.document_json }), true);
    assert.equal(hasDesign({ blocks_json: JSON.stringify(f.document_json) }), true);
    assert.equal(hasDesign({ blocks_json: emptyDocument({ style: "newsletter" }) }), true);
  });

  test("and false for a row that has none — including the shapes SQL hands back", () => {
    assert.equal(hasDesign(null), false);
    assert.equal(hasDesign({}), false);
    assert.equal(hasDesign({ blocks_json: null }), false);
    assert.equal(hasDesign({ blocks_json: "" }), false);
    assert.equal(hasDesign({ blocks_json: "not json at all" }), false);
  });

  test("the chip is drawn from PRESENCE, never from an absent field", () => {
    const PAGE = code("pages/spark/SparkTemplatesPage.tsx");
    // An older API that does not send has_design must label a row NEITHER —
    // `=== true` and `=== false`, never a truthiness test that would put
    // "Old editor" on every template the day the Portal ships first.
    assert.match(PAGE, /has_design === true/);
    assert.match(PAGE, /has_design === false/);
  });
});
