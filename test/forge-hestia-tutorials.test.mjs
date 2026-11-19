// HESTIA's tutorials (Gate B, 13 Nov 2026): the Tour, the Self Guided and the
// How To for the screens as they stand today, and the words Ask ARGUS answers.
//
// WHAT IS PINNED
//   anchors     every place a HESTIA Tour or Self Guided step points at is a
//               data-tour anchor a screen really draws (the same reading of
//               the source as scripts/check-tour-hooks.mjs), so a later screen
//               change cannot silently leave a tour pointing at nothing
//   the keys    a form field a step points at is a field of that form; a tab,
//               a Setup section, a Setup save button or a Reports tab is one
//               the screen has
//   coverage    every HESTIA page in the menu has its Tour copy, and the copy
//               is registered in the FORGE journey with the software picker
//   How To      every "Section → Page" path written in a How To is a real
//               HESTIA menu path; every tour / selfGuided id is a journey step
//               (selfGuided ones have practice steps)
//   words       no "tenant", no "IA" / "Intelligent Analytics"; gifts and
//               pledges are never created as practice (they end on Cancel)
//
// MUTATION-TESTED (13 Nov 2026): data-tour="forge-list-new" removed from
// ForgeEntityPage -> "every anchor ... is drawn"; Fund step pointed at
// forge-field-designation -> "a field a step points at"; a How To step saying
// "Fundraising → Gifts" -> "every menu path".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HESTIA_PAGES, HESTIA_PICKER_STEP, HESTIA_KEYWORDS, hestiaKey } from "../src/journeys/content/hestiaPages.ts";
import { HESTIA_HOWTO } from "../src/help/howto/hestia.ts";
import { FORGE_SOFTWARE } from "../src/pages/forge/forgeSoftware.ts";
import { FORGE_ENTITIES } from "../src/pages/forge/forgeConfig.ts";
import { SETUP_SECTION_IDS } from "../src/pages/forge/forgeSetupSections.ts";
import { REPORT_TABS } from "../src/pages/forge/forgeReportsRules.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const hestia = FORGE_SOFTWARE.find((sw) => sw.slug === "hestia");
const menuScreens = hestia.screens.filter((sc) => !sc.hidden);

// -- what the screens draw (as scripts/check-tour-hooks.mjs reads it) --------
const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = path.join(dir, entry);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(entry)) files.push(p);
  }
})(SRC);
const literal = new Set();
const templates = [];
const HOOK = /(.?)data-?[Tt]our=(?:"([^"]+)"|\{((?:[^{}]|\$\{[^}]*\})*)\})/g;
for (const f of files) {
  if (f.includes(`${path.sep}journeys${path.sep}`) || f.includes("walkthroughs")) continue;
  for (const m of readFileSync(f, "utf8").matchAll(HOOK)) {
    if (m[1] === "[") continue;
    if (m[2]) { literal.add(m[2]); continue; }
    for (const s of m[3].matchAll(/"([^"]+)"/g)) literal.add(s[1]);
    for (const s of m[3].matchAll(/`([^`]+)`/g)) templates.push(s[1]);
  }
}
const families = templates.map((t) => new RegExp("^" + t.replace(/\$\{[^}]+\}/g, "[A-Za-z0-9_-]+") + "$"));
const drawn = (a) => literal.has(a) || families.some((r) => r.test(a));

// -- what the tutorials point at ----------------------------------------------
const anchorsOf = (sel) => [...String(sel ?? "").matchAll(/data-tour="([^"]+)"/g)].map((m) => m[1]);
/** [{ page, where, anchor }] for every stop and every practice step. */
function targets() {
  const out = [];
  const add = (page, where, sel) => {
    const a = anchorsOf(sel);
    assert.ok(!sel || a.length, `${page} ${where}: a selector with no data-tour anchor (${sel})`);
    for (const anchor of a) out.push({ page, where, anchor });
  };
  add("picker", "explain", HESTIA_PICKER_STEP.explain.targetSelector);
  for (const [page, c] of Object.entries(HESTIA_PAGES)) {
    (c.onPage ?? []).forEach((o, i) => add(page, `onPage ${i + 1} (${o.title})`, o.targetSelector));
    (c.doIt ?? []).forEach((d, i) => add(page, `doIt ${i + 1} (${d.title})`, d.targetSelector));
  }
  return out;
}

test("every anchor a HESTIA Tour or Self Guided step points at is drawn by a screen", () => {
  const all = targets();
  assert.ok(all.length > 40, `only ${all.length} anchors`);
  const missing = all.filter((t) => !drawn(t.anchor)).map((t) => `${t.page} ${t.where}: ${t.anchor}`);
  assert.deepEqual(missing, []);
});

/* An entity's fields as forgeConfig.ts declares them, released or not: in
   node the Phase 2/3 switch is off and FORGE_ENTITIES leaves out the fields
   it holds back (Total units), which the release turns on. */
const CONFIG = read("src/pages/forge/forgeConfig.ts");
function blockOf(entity) {
  const start = CONFIG.indexOf(`\n  ${entity}: {\n`);
  if (start < 0) return "";
  const rest = CONFIG.slice(start + 1);
  const next = rest.slice(1).search(/\n  [a-z_]+: \{\n/);
  return next < 0 ? rest : rest.slice(0, next + 1);
}
function declared(entity, key) {
  const line = blockOf(entity).split("\n").find((l) => l.includes(`f('${key}',`));
  return Boolean(line) && !line.includes("inForm: false");
}

test("a field a step points at is a field of that form; tabs, sections and buttons exist", () => {
  const screenOf = (page) => hestia.screens.find((sc) => hestiaKey(sc.path) === page);
  for (const { page, where, anchor } of targets()) {
    let m;
    if ((m = /^forge-field-(.+)$/.exec(anchor))) {
      const sc = screenOf(page);
      const own = FORGE_ENTITIES[sc.entity];
      // A related list's Add (a pledge's Add a gift) opens that entity's form.
      const forms = [own, ...(own.related ?? []).map((r) => FORGE_ENTITIES[r.entity])];
      const ok = forms.some((cfg) => cfg.fields.some((f) => f.key === m[1] && f.inForm !== false) || declared(cfg.key, m[1]));
      assert.ok(ok, `${page} ${where}: no form field "${m[1]}"`);
    } else if ((m = /^forge-value-(.+)$/.exec(anchor))) {
      const cfg = FORGE_ENTITIES[screenOf(page).entity];
      assert.ok(cfg.fields.some((f) => f.key === m[1] && f.inRecord !== false), `${page} ${where}: the record shows no "${m[1]}"`);
    } else if ((m = /^forge-record-tab-(.+)$/.exec(anchor))) {
      const cfg = FORGE_ENTITIES[screenOf(page).entity];
      const tabs = ["overview", "designations", "documents", "notes", "history", ...(cfg.related ?? []).map((r) => r.entity)];
      assert.ok(tabs.includes(m[1]) || blockOf(cfg.key).includes(`entity: '${m[1]}', foreignKey`), `${page} ${where}: the record has no "${m[1]}" tab`);
    } else if ((m = /^forge-setup-(?:row|save)-(.+)$/.exec(anchor))) {
      assert.ok(SETUP_SECTION_IDS.includes(m[1]), `${page} ${where}: no Setup section "${m[1]}"`);
    } else if ((m = /^forge-reports-tab-(.+)$/.exec(anchor))) {
      assert.ok(REPORT_TABS.some((t) => t.key === m[1]), `${page} ${where}: no Reports tab "${m[1]}"`);
    }
  }
});

test("every HESTIA page in the menu has its Tour, registered in the FORGE journey", () => {
  // + Settings' last row, Plan & Pricing (FORGE Plan & Pricing on HESTIA, 19 Nov 2026; forgeSoftware.ts plansSection).
  assert.equal(hestia.plansSection, "Settings");
  const keys = [...menuScreens.map((sc) => hestiaKey(sc.path)), hestiaKey("plans")];
  assert.equal(keys.length, 22);
  assert.deepEqual(keys.filter((k) => !HESTIA_PAGES[k]), [], "a page with no Tour copy");
  assert.deepEqual(Object.keys(HESTIA_PAGES).filter((k) => !keys.includes(k)), [], "Tour copy for a page not in the menu");
  for (const k of keys) assert.ok(HESTIA_KEYWORDS[k]?.length, `${k} has no Ask ARGUS words`);
  const journey = read("src/journeys/forgeJourney.ts");
  assert.match(journey, /HESTIA_PICKER_STEP/);
  assert.match(journey, /\.\.\.HESTIA_PAGES/);
  assert.match(journey, /withHestiaKeywords\(/);
  // The FORGE line's own tour words stay in forgePages.ts (merged from the release line).
  assert.ok(!/forge_hestia_/.test(read("src/journeys/content/forgePages.ts")));
});

test("gifts and pledges are never created as practice: their Self Guided ends on Cancel", () => {
  for (const p of ["donations", "pledges", "services"]) {
    const steps = HESTIA_PAGES[hestiaKey(p)].doIt;
    assert.ok(steps?.length, `${p} has no Self Guided`);
    assert.equal(anchorsOf(steps.at(-1).targetSelector)[0], "forge-form-cancel", `${p} must end on Cancel`);
    assert.ok(!steps.some((s) => anchorsOf(s.targetSelector).includes("forge-form-save")), `${p} presses Create`);
  }
});

test("How To: every menu path is real, every Tour and Self Guided id is a journey step", () => {
  const sections = new Map(hestia.sections.map((s) => [s, [...menuScreens.filter((sc) => sc.section === s).map((sc) => sc.label), ...(hestia.plansSection === s ? ["Plan & Pricing"] : [])]]));
  const stepIds = new Set([HESTIA_PICKER_STEP.id, ...Object.keys(HESTIA_PAGES).map((k) => `forge.${k}`)]);
  for (const t of HESTIA_HOWTO) {
    assert.equal(t.group, "forge");
    assert.equal(t.path[0], "HESTIA");
    assert.ok(sections.get(t.path[1])?.includes(t.path[2]), `${t.id}: path ${t.path.join(" > ")}`);
    assert.ok(t.answer.includes("{path}"), `${t.id}: the answer says where it lives`);
    for (const id of t.tour) assert.ok(stepIds.has(id), `${t.id}: tour ${id} is not a journey step`);
    for (const id of t.selfGuided) {
      assert.ok(stepIds.has(id), `${t.id}: selfGuided ${id} is not a journey step`);
      assert.ok(HESTIA_PAGES[id.replace(/^forge\./, "")]?.doIt?.length, `${t.id}: ${id} has no practice steps`);
    }
    const words = t.sections.flatMap((s) => [...(s.text ?? []), ...(s.steps ?? [])]).join("\n");
    for (const [sec, pages] of sections) {
      for (const m of words.matchAll(new RegExp(`\\b${sec} → `, "g"))) {
        const after = words.slice(m.index + m[0].length);
        assert.ok(pages.some((p) => after.startsWith(p)), `${t.id}: "${sec} → ${after.slice(0, 30)}" is not a ${sec} page`);
      }
    }
  }
  assert.ok(HESTIA_HOWTO.length >= 7);
});

test("plain words: never tenant, never the agency's name", () => {
  for (const rel of ["src/journeys/content/hestiaPages.ts", "src/help/howto/hestia.ts"]) {
    const text = read(rel).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.ok(!/tenant/i.test(text), `${rel} says tenant`);
    assert.ok(!/\bIA\b|Intelligent Analytics/.test(text), `${rel} names the agency`);
  }
});
