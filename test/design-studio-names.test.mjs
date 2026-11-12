// test/design-studio-names.test.mjs — D-STUDIO-NAMES-ON-SCREEN (decided 27 Oct
// 2026; Brandon's 2 Nov walk): no "Design Builder" anywhere on screen. The
// builder's top left is "<Studio> · <design or page name>" (Website Studio,
// Canvas Studio, Media Studio, Document Studio; Email Studio and Newsletter
// Studio keep theirs), and Website > Pages says Website Studio / Open Website
// Studio. Design Studio is the family name, on no screen.
//
// The sweep reads every string and every piece of JSX text in src with the
// TypeScript parser (comments are not on screen and are not read), plus the
// generated help index, so a new "Design Builder" anywhere a person can read
// it turns this red.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · DesignBuilderDoor's button back to "Open the Design Builder"  → the sweep and the door pin fail
//   · studioTitle returning the old "Design Builder · <mode>"        → "the top left names the studio and the design" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

import { MODES } from "../src/design/modes.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/** Every .ts and .tsx file under src. */
function sources(dir = path.join(ROOT, "src")) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...sources(p));
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) out.push(p);
  }
  return out;
}

/** The words a file can put on screen: string literals, template text and JSX text (never comments). */
function screenWords(file) {
  const text = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const visit = (n) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      out.push({ text: n.text, line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1 });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/** Not on any screen: the JSON schema's own title for a stored document (read by tools, never shown). */
const NOT_ON_SCREEN = new Set(["src/design/schema.ts:IA Design Builder document"]);
/**
 * Owned by the Proposals to Document Studio branch (another worktree, 2 Nov
 * 2026), which rewrites src/design/documents/* and renames this line there;
 * this branch keeps its hands off so the two merge cleanly. Listed by its exact
 * words, so any OTHER "Design Builder" in that folder still fails.
 */
const DOCUMENT_STUDIO_BRANCH = new Set(["src/design/documents/ProposalPreview.tsx:The customer's copy, as the Design Builder draws it."]);

describe("no Design Builder on screen", () => {
  test("no string or JSX text in src says Design Builder", () => {
    const hits = [];
    for (const f of sources()) {
      const rel = path.relative(ROOT, f).replace(/\\/g, "/");
      for (const w of screenWords(f)) {
        if (/Design Builder/i.test(w.text) && !NOT_ON_SCREEN.has(`${rel}:${w.text}`) && !DOCUMENT_STUDIO_BRANCH.has(`${rel}:${w.text}`)) hits.push(`${rel}:${w.line}: ${w.text.slice(0, 90)}`);
      }
    }
    assert.deepEqual(hits, []);
  });

  test("the help index Ask ARGUS answers from says it nowhere either", () => {
    assert.doesNotMatch(read("src/help/helpIndex.json"), /Design Builder/i);
  });
});

describe("each mode is its own studio", () => {
  test("the modes carry their studio's name; Media Studio is plain Media Studio", async () => {
    assert.equal(MODES.website.studio, "Website Studio");
    assert.equal(MODES.designhub.studio, "Canvas Studio");
    assert.equal(MODES.logo.studio, "Media Studio");
    assert.equal(MODES.logo.label, "Media Studio");
    assert.equal(MODES.document.studio, "Document Studio");
    assert.equal(MODES.email.studio, "Email Studio");
  });

  test("the top left names the studio and the design or page", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    // studioTitle is in the component file (React); its rule is pinned here and drawn on the dev copy.
    // One Creative Studio (11 Nov 2026): a studio config (studios.ts) names the studio over the mode's own name.
    assert.match(b, /export function studioTitle\(o: \{ mode: ModeId; studioName\?: string; studio\?: string; name\?: string \| null \}\): string \{\n  if \(o\.studioName\) return o\.studioName;\n  const studio = o\.studio \?\? MODES\[o\.mode\]\.studio;\n  if \(MODES\[o\.mode\]\.page === "email"\) return studio;\n  const n = String\(o\.name \?\? ""\)\.trim\(\);\n  return `\$\{studio\} · \$\{n \|\| "Untitled"\}`;/);
    // 6 Nov 2026: a header's or footer's Studio says which ("Website Studio · Header: Landing header").
    // DEFECT 11 Nov 2026: a canvas keeps the design's name on every page (accountStore barName), never "Page 2".
    assert.match(b, /: studioTitle\(\{ mode, studioName: props\.studioName, studio: props\.studio \? studio\.name : undefined, name: barName\(site, page, isCanvas\) \}\)\}/);
    assert.doesNotMatch(b, /`Design Builder · /);
  });

  test("Website > Pages: + New page and Edit open Website Studio (the Open Website Studio card is gone, 6 Nov 2026 mockup screen 1)", () => {
    const door = read("src/design/ui/DesignBuilderDoor.tsx");
    assert.doesNotMatch(door, /data-tour="design-builder-open"/, "the card is gone");
    assert.doesNotMatch(door, /\n\s*Open Website Studio\n\s*<\/button>/);
    const pages = read("src/arion/pages/website/WebsitePages.tsx");
    assert.match(pages, /\n\s*\+ New page\n\s*<\/button>/);
    assert.match(read("src/arion/sites/PlatformPages.tsx"), /data-testid="platform-page-edit"[\s\S]{0,400}?>Edit<\/button>/);
  });
});
