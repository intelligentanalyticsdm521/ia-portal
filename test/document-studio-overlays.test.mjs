// test/document-studio-overlays.test.mjs: D-PROPERTY-MAPS-TILE-WONT-DROP
// (17 Nov 2026). Brandon, in Rolling In It's Document Studio on production,
// editing a proposal from the "Commercial Snow & Ice Management Agreement"
// template: "It actually won't let me drop the property maps widget in."
//
// RII is on SPARK Pro (the plan answer for spark_sales_property_measure is
// allowed: true), so the drop reached pickWidget and opened Property Maps. But
// since proposals open in Document Studio (11 Nov 2026) the studio is a fixed
// layer at z-index 1200, and the Property Maps box was drawn at 70: it opened
// UNDER the studio, so the drop looked refused. "Have IDA write a section" had
// the same fault. Every box Document Studio's host opens over the studio must
// stack above it (the catalogue and clause pickers already did, at 1300).
//
//   1. The studio's layer and the layer above it are one pair of numbers
//      (design/ui/layers.ts), and the studio's shell uses the first.
//   2. The Property Maps box (allowed and locked) and the Ask IDA box draw
//      above the studio; so do the catalogue and clause pickers.
//   3. Mutation checks: the box back at 70, and the host passing 70, are caught.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DESIGN_BUILDER_Z, OVER_DESIGN_BUILDER_Z } from "../src/design/ui/layers.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const LAYERS = { DESIGN_BUILDER_Z, OVER_DESIGN_BUILDER_Z };

/** The number a `z={...}` expression stands for: a literal or a layers.ts name. */
function zValue(expr, own = {}) {
  const e = String(expr).trim();
  if (/^\d+$/.test(e)) return Number(e);
  if (e in LAYERS) return LAYERS[e];
  if (e in own) return own[e];
  throw new Error(`unknown z expression: ${e}`);
}

/** Every `<Tag ... >` opening element in `src` (up to its first unnested `>`), as text. */
function openings(src, tag) {
  const out = [];
  let i = src.indexOf(`<${tag}`);
  while (i >= 0) {
    let depth = 0; let j = i + tag.length + 1;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    out.push(src.slice(i, j + 1));
    i = src.indexOf(`<${tag}`, j);
  }
  return out;
}

/** The z an opening element is drawn at: its `z={...}` prop, else `fallback`. */
function zOf(opening, fallback, own) {
  const m = opening.match(/\bz=\{([^}]+)\}/);
  return m ? zValue(m[1], own) : fallback;
}

/** What z the Property Maps box draws at when its host passes none, from its source. */
function dialogDefaultZ(src) {
  const m = src.match(/export function MeasurePropertyDialog\(\{[^)]*?\bz = ([A-Z_0-9]+|\d+)/s);
  return m ? zValue(m[1]) : null;
}

/** The z every box of the Property Maps dialog is drawn at (both its frames), given what the host passes. */
function dialogZs(src, passed) {
  const def = dialogDefaultZ(src);
  const own = { z: passed ?? def };
  return openings(src, "IadmModal").map((o) => zOf(o, 70, own));
}

function studioShellZ(db) {
  const m = db.match(/data-testid="design-builder"[^>]*?zIndex: ([A-Z_0-9]+|\d+)/);
  assert.ok(m, "the studio shell's zIndex is found");
  return zValue(m[1]);
}

function holds(files) {
  const shell = studioShellZ(files.db);
  assert.equal(shell, DESIGN_BUILDER_Z, "the studio shell sits at DESIGN_BUILDER_Z");
  assert.ok(OVER_DESIGN_BUILDER_Z > DESIGN_BUILDER_Z, "the layer over the studio is above it");

  // The Property Maps box, as Document Studio's host opens it.
  const hosts = openings(files.ps, "MeasurePropertyDialog");
  assert.equal(hosts.length, 1, "Document Studio opens Property Maps once");
  const passedMatch = hosts[0].match(/\bz=\{([^}]+)\}/);
  const passed = passedMatch ? zValue(passedMatch[1]) : undefined;
  const zs = dialogZs(files.dlg, passed);
  assert.equal(zs.length, 2, "the Property Maps box has two frames: the plan card and the tool");
  for (const z of zs) assert.ok(z > shell, `the Property Maps box draws above Document Studio (${z} > ${shell})`);

  // Every box the host opens from the studio: the catalogue and clause pickers and Ask IDA.
  const boxes = openings(files.ps, "IadmModal");
  assert.ok(boxes.length >= 3, "the host's boxes are found");
  for (const b of boxes) assert.ok(zOf(b, 70) > shell, `a box Document Studio's host opens draws above the studio: ${b.slice(0, 90)}`);
}

const FILES = () => ({
  db: read("src/design/ui/DesignBuilder.tsx"),
  ps: read("src/builder/proposal/ProposalStudio.tsx"),
  dlg: read("src/components/propertyMeasure/MeasurePropertyDialog.tsx"),
});

describe("D-PROPERTY-MAPS-TILE-WONT-DROP: what Document Studio opens draws above it", () => {
  test("the Property Maps box (allowed and locked) and every box the host opens stack above the studio", () => {
    holds(FILES());
  });

  test("the plan answer that opens the box is unchanged: SPARK Pro allowed opens it, no SPARK Pro keeps the padlock with the sentence", async () => {
    const { propertyMapsTileLock } = await import("../src/builder/proposal/propertyMapsTile.ts");
    assert.equal(propertyMapsTileLock({ allowed: true, needs: null }), null, "RII on SPARK Pro: the tile is open and drops");
    const lock = propertyMapsTileLock({ allowed: false, needs: "SPARK Pro" });
    assert.ok(lock, "without SPARK Pro: the padlock");
    assert.match(lock.sentence, /^Not on your plan\. Property Maps comes with SPARK Pro and above/);
  });

  test("mutation: the Property Maps box back at 70 is caught", () => {
    const f = FILES();
    const mutated = { ...f, dlg: f.dlg.replace(/z=\{z\}/g, "z={70}") };
    assert.notEqual(mutated.dlg, f.dlg, "the mutation applies");
    assert.throws(() => holds(mutated));
  });

  test("mutation: the host passing 70 is caught", () => {
    const f = FILES();
    const mutated = { ...f, ps: f.ps.replace("<MeasurePropertyDialog", "<MeasurePropertyDialog z={70}") };
    assert.throws(() => holds(mutated));
  });

  test("mutation: Ask IDA back at 70 is caught", () => {
    const f = FILES();
    const mutated = { ...f, ps: f.ps.replace('eyebrow="Ask IDA" z={OVER_DESIGN_BUILDER_Z}', 'eyebrow="Ask IDA" z={70}') };
    assert.notEqual(mutated.ps, f.ps, "the mutation applies");
    assert.throws(() => holds(mutated));
  });
});
