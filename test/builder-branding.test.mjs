// test/builder-branding.test.mjs - every builder wears its product's color,
// and every Ask IDA door in a builder wears IDA's own brand.
//
// Brandon, walk 11 Nov 2026 (step 1.6): "In the actual website studio I see ask
// IDA, needs our branding. Also, the Creative Studio branding should be whatever
// platform. The website studio is all yellows which is OLIVER" and, the same
// day: "the branding should be the ARION Blue, then the document Studio should
// be the OLIVER Yellows. anything SPARK opens like Email Studio or whatever
// sections it owns should be the SPARK orange or red".
//
// Before: BuilderShell typed product="oliver" for every builder, the old
// Creative Studio product="spark", the Design Builder (Website, Document, Email,
// Canvas, Media and Social Studio) painted its verbs OLIVER gold, and each Ask
// IDA was a Sparkles icon in a product's color (sky, gold, grey, lime).
//
// Mutation check: put product="oliver" back in BuilderShell, "#FEC82C" back in
// DesignBuilder's verbs, or a <Sparkles> back on any Ask IDA, and this goes red.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { productOfRoute, builderProduct, ADAPTER_HOME, DESIGN_MODE_HOME } from "../src/lib/builderProduct.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8");
const stripComments = (t) =>
  t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^[ \t]*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

describe("the route's product (follows AppShell deriveProduct)", () => {
  const cases = [
    ["/app/services/arion_website_pages", "arion"],
    ["/app/services/arion_website_pages?studio=page&id=home", "arion"],
    ["/app/services/my_brand_templates", "arion"],
    ["/app/oliver/templates", "oliver"],
    ["/app/services/oliver_quotes", "oliver"],
    ["/app/services/spark_deals", "spark"],
    ["/app/services/spark_newsletter", "spark"],
    ["/app/services/lumen_social", "spark"],
    ["/app/services/forge/hestia/clients", "forge"],
    ["/app/services/stella_reports", "stella"],
    // A product's own settings page lights the Settings rail, but a builder there is still the product's.
    ["/app/services/spark_account_profile", "spark"],
    ["/app/overview", null],
    ["/app/admin/consulting/clients", null],
    ["/app/consulting/projects", null],
    ["", null],
    [null, null],
  ];
  for (const [route, want] of cases) {
    test(`${route || String(route)} -> ${want}`, () => assert.equal(productOfRoute(route), want));
  }
});

describe("each builder's product", () => {
  test("Website Studio is ARION wherever it opens from", () => {
    for (const p of ["/app/services/arion_website_pages", "/app/services/spark_deals", "/app/oliver/x", "/app/overview"]) {
      assert.equal(builderProduct({ kind: "website", pathname: p }), "arion", p);
    }
  });
  test("a proposal wears the page it was opened from: SPARK Deals SPARK, OLIVER Quotes & Proposals OLIVER", () => {
    assert.equal(builderProduct({ kind: "proposal", pathname: "/app/services/spark_deals" }), "spark");
    assert.equal(builderProduct({ kind: "proposal", pathname: "/app/services/oliver_quotes" }), "oliver");
    assert.equal(builderProduct({ kind: "document", pathname: "/app/services/spark_deals" }), "spark");
    assert.equal(builderProduct({ kind: "document", pathname: "/app/services/oliver_quotes" }), "oliver");
  });
  test("the route fallback: an address with no product gives the builder's home product", () => {
    const nowhere = "/app/consulting/projects";
    assert.equal(builderProduct({ kind: "proposal", pathname: nowhere }), "oliver");
    assert.equal(builderProduct({ kind: "document", pathname: nowhere }), "oliver");
    assert.equal(builderProduct({ kind: "email", pathname: nowhere }), "spark");
    assert.equal(builderProduct({ kind: "landing", pathname: nowhere }), "spark");
    assert.equal(builderProduct({ kind: "brand", pathname: nowhere }), "arion");
    assert.equal(builderProduct({ kind: "designhub", pathname: nowhere }), "arion");
    assert.equal(builderProduct({ kind: "logo", pathname: null }), "arion");
    assert.equal(builderProduct({ kind: "social", pathname: undefined }), "arion");
  });
  test("Creative Studio wears the product it was opened from", () => {
    assert.equal(builderProduct({ kind: "brand", pathname: "/app/services/my_brand_templates" }), "arion");
    assert.equal(builderProduct({ kind: "brand", pathname: "/app/services/spark_social" }), "spark");
    assert.equal(builderProduct({ kind: "designhub", pathname: "/app/services/my_brand_templates" }), "arion");
    assert.equal(builderProduct({ kind: "designhub", pathname: "/app/services/spark_campaigns" }), "spark");
  });
  test("a product handed in wins", () => {
    assert.equal(builderProduct({ kind: "proposal", pathname: "/app/services/spark_deals", explicit: "oliver" }), "oliver");
  });
  test("the homes are what Brandon named", () => {
    assert.deepEqual(ADAPTER_HOME, { website: "arion", email: "spark", landing: "spark", proposal: "oliver", brand: "arion" });
    assert.equal(DESIGN_MODE_HOME.website, "arion");
    assert.equal(DESIGN_MODE_HOME.document, "oliver");
    assert.equal(DESIGN_MODE_HOME.email, "spark");
  });
});

describe("no builder types a product of its own", () => {
  test("BuilderShell hands BuilderFrame the resolved product, never OLIVER for all", () => {
    const shell = stripComments(read("builder/BuilderShell.tsx"));
    assert.doesNotMatch(shell, /product="oliver"/);
    assert.match(shell, /builderProduct\(\{\s*kind:\s*p\.adapter/);
    assert.match(shell, /<BuilderFrame[\s\S]*?product=\{product\}/);
  });
  test("Website Studio (the WordPress page editor) passes ARION", () => {
    assert.match(stripComments(read("builder/adapters/website/WebsiteBuilder.tsx")), /adapter="website"\s*product="arion"/);
  });
  test("the old Creative Studio follows the route, not SPARK", () => {
    const studio = stripComments(read("builder/adapters/mybrand/StudioBuilder.tsx"));
    assert.match(studio, /builderProduct\(\{\s*kind:\s*"brand"/);
    assert.match(studio, /<BuilderFrame[\s\S]*?product=\{product\}/);
    assert.doesNotMatch(studio, /<BuilderFrame[^>]*?product="spark"/);
  });
  test("the Design Builder's verbs are the product's color, never OLIVER gold", () => {
    const db = stripComments(read("design/ui/DesignBuilder.tsx"));
    assert.match(db, /builderProduct\(\{\s*kind:\s*mode/);
    assert.doesNotMatch(db, /#FEC82C/i, "a gold value is left in the Design Builder");
    assert.match(db, /borderBottom: `3px solid \$\{productColor\(product\)\}`/, "the bar wears the product's rule");
    for (const rel of ["design/ui/DesignMediaPicker.tsx", "design/ui/CanvasParts.tsx", "design/ui/EditorMenus.tsx", "builder/proposal/ProposalStudio.tsx"]) {
      assert.doesNotMatch(stripComments(read(rel)), /#FEC82C/i, `${rel} still paints OLIVER gold`);
    }
  });
  test("a builder's bar draws its product's color", () => {
    const modal = stripComments(read("components/IadmModal.tsx"));
    assert.match(modal, /chrome \? \{ borderBottom: `3px solid \$\{accent\}` \}/);
  });
});

describe("every Ask IDA door in a builder wears IDA's own brand", () => {
  const DOORS = [
    "builder/adapters/website/WebsiteBuilder.tsx",
    "builder/adapters/mybrand/StudioBuilder.tsx",
    "builder/Navigator.tsx",
    "design/ui/DesignBuilder.tsx",
  ];
  for (const rel of DOORS) {
    test(`${rel}: the Ask IDA button is AskIdaButton (the IDA node), no Sparkles`, () => {
      const code = stripComments(read(rel));
      assert.match(code, /<AskIdaButton\b/, `${rel} draws its own Ask IDA`);
      assert.doesNotMatch(code, /<Sparkles\b/, `${rel} still draws a Sparkles icon`);
      assert.doesNotMatch(code, /<button\b[^>]*?(title|aria-label)="Ask IDA/, `${rel} has a hand-made Ask IDA button`);
    });
  }
  test("Document Studio's Ask IDA door is the Design Studio's: no Sparkles, no hand-made Ask IDA button", () => {
    const code = stripComments(read("builder/proposal/ProposalStudio.tsx"));
    assert.match(code, /<DesignBuilder\b/, "a proposal opens in the Design Studio, whose top bar carries Ask IDA");
    assert.doesNotMatch(code, /<Sparkles\b/, "the proposal still draws a Sparkles icon");
    assert.doesNotMatch(code, /<button\b[^>]*?(title|aria-label)="Ask IDA/, "the proposal has a hand-made Ask IDA door");
  });
  test("the add area's Build with IDA is the IDA node on IDA Midnight", () => {
    const add = stripComments(read("builder/AddSection.tsx"));
    assert.match(add, /data-builder-add="ai"[\s\S]{0,200}<IdaOrb/);
    assert.doesNotMatch(add, /<Sparkles\b/);
    assert.match(add, /\.bxc-addarea-ai \{ background: \$\{IDA_DARK\}/);
    assert.doesNotMatch(add, /\.bxc-addarea-ai \{ background: #84CC16/);
  });
  test("AskIdaButton is IdaOrb on IDA's colors: no product color, no IA orange", () => {
    const btn = stripComments(read("builder/AskIdaButton.tsx"));
    assert.match(btn, /import \{[^}]*IdaOrb[^}]*\} from "\.\.\/components\/ida\/IdaParts"/);
    assert.match(btn, /<IdaOrb\b/);
    assert.match(btn, /IDA_DARK/);
    assert.match(btn, /IDA_ACCENT/);
    assert.doesNotMatch(btn, /productColor|PRODUCT_ACCENT|brandColor|#EF6C33|#FEC82C|#38BDF8|#E64A28|Sparkles/i);
  });
  test("the Ask IDA panels have IDA's head", () => {
    assert.match(read("builder/adapters/website/WebsiteBuilder.tsx"), /brand="ida"[\s\S]{0,80}title="Ask IDA to change this page"/);
    const prop = read("builder/proposal/ProposalStudio.tsx");
    assert.match(prop, /product="argus" brand="ida" eyebrow="Ask IDA"/);
    const panel = prop.slice(prop.indexOf("function AskArgusModal"));
    assert.doesNotMatch(panel.slice(0, panel.indexOf("</IadmModal>")), /orangeBtn|goldBtn/, "IA orange on an Ask IDA button");
    const studio = read("builder/adapters/mybrand/StudioBuilder.tsx");
    assert.match(studio, /brand="ida" eyebrow="Ask IDA"\s*title="Ask IDA"/);
    const db = read("design/ui/DesignBuilder.tsx");
    assert.match(db, /data-ida-head style=\{\{[^}]*background: IDA_DARK/);
    assert.match(db, /data-testid="ds-ask-picture"[^>]*style=\{\{ \.\.\.IDA_ACTION/);
    const modal = read("components/IadmModal.tsx");
    assert.match(modal, /background: ida \? IDA_DARK/);
    assert.match(modal, /\{ida && <IdaOrb/);
  });
  test("the panel's own Ask IDA verb is IDA Ultraviolet, not ARION's sky", () => {
    const box = stripComments(read("arion/components/AskArgus.tsx"));
    assert.doesNotMatch(box, /abtn-sky/);
    assert.match(box, /\.\.\.IDA_ACTION/);
  });
});

describe("found on the same walk: the Structure window's grip", () => {
  test("the resize grip draws the dots, not the six characters of its escape", () => {
    // JSX text does not read escapes: a bare backslash-u22EF between tags drew "\u22EF" as text.
    const nav = read("builder/Navigator.tsx");
    const escape = "\\" + "u22EF";
    assert.ok(!nav.includes(">" + escape + "</div>"), "the grip still draws its escape as text");
    assert.ok(nav.includes('>{"' + escape + '"}</div>'), "the grip reads the escape as a string");
  });
});
