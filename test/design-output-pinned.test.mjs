// test/design-output-pinned.test.mjs: designs made before a style feature lands compile to the
// same bytes after it (15 Nov 2026, pinned before Ambient effects were added). Every sample site,
// every page, post, header and footer start, and a doc that uses every Motion and look setting
// that existed then (entrance effects on load and on scroll, hover animations, gradients, glows,
// text gradients, shadows, borders, per-screen styles) are compiled, and each file's SHA-256 is
// pinned in test/fixtures/design/output-pins.json.
//
// A change on purpose: UPDATE_SNAPSHOTS=1 rewrites the pins (say why in the commit).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { iaSampleSite, IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { PAGE_STARTS, POST_STARTS, HEADER_STARTS, FOOTER_STARTS, startSite } from "../src/design/samples/siteStarts.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(HERE, "fixtures", "design", "output-pins.json");
const sha = (s) => createHash("sha256").update(s).digest("hex");

const CTX = { name: "Briarwood Plumbing", menu: [{ label: "Home", href: "/" }, { label: "Services", href: "/services/" }], booking: { label: "Book now", href: "/book/" }, phone: "555 0100", address: "1 Main St", hours: "Mon to Fri, 8am to 5pm", agency: "Example Agency", year: 2026 };

const ENTRANCES = ["fade", "rise", "zoom", "slide-left", "slide-right", "fall", "zoom-out", "bounce", "flip", "turn"];
const HOVERS = ["grow", "shrink", "pulse", "push", "bob", "hang", "skew", "rotate", "float"];

/** A doc that uses every Motion and look setting there was before Ambient effects. */
function everySettingDoc() {
  const widgets = [];
  ENTRANCES.forEach((name, i) => {
    widgets.push({ id: `h${i}`, type: "heading", content: { text: `Heading ${name}` }, style: { base: { color: "@primary", textGradient: i % 2 ? { from: "#22C3D6", to: "#8B3DFF", angle: 90 } : undefined }, animation: { name, trigger: i % 2 ? "scroll" : "load", duration: [300, 600, 1000][i % 3], delay: i * 100 } } });
  });
  HOVERS.forEach((a, i) => {
    widgets.push({ id: `b${i}`, type: "button", content: { label: `Go ${a}`, href: "/x/" }, style: { base: { background: "@accent", radius: 10, border: { width: 1, color: "#8B3DFF" }, boxShadow: { x: 0, y: 6, blur: 22, color: "rgba(139,61,255,.45)" } }, hover: { background: "@primary" }, hoverAnimation: a, transition: 200 + i * 10 } });
  });
  widgets.push({ id: "t1", type: "text", content: { html: "<p>Plain words.</p>" }, style: { base: { gradient: { from: "#0F1630", to: "#0B1020", angle: 135, via: "#1A2350" }, glows: [{ color: "#8B3DFF", x: 82, y: 18, width: 900, height: 460, strength: 34 }, { color: "#22C3D6", x: 10, y: 95, width: 700 }] }, tablet: { padding: { top: 12 } }, phone: { hidden: false, fontSize: 14 }, animation: { name: "rise" } } });
  widgets.push({ id: "t2", type: "text", content: { html: "<p>Radial.</p>" }, style: { base: { gradient: { from: "#fff", to: "#000", type: "radial", at: { x: 30, y: 40 } }, transform: { rotate: 3, scale: 1.05, x: 4 } }, hideOn: { phone: true } } });
  return normalizeDoc({
    schema: "ia-design", version: 1, mode: "website", id: "every", title: "Every setting", theme: { skin: "signal", scheme: "dark", preset: "simple" },
    sections: [
      { id: "s1", style: { base: { padding: { top: 48, bottom: 48 } }, animation: { name: "fade", trigger: "load" } }, columns: [{ id: "c1", style: { animation: { name: "zoom", trigger: "scroll" } }, widgets: widgets.slice(0, 12) }, { id: "c2", widgets: widgets.slice(12) }] },
      { id: "s2", style: { base: { glows: [{ color: "@primary", x: 50, y: 50, width: 600 }] } }, columns: [{ id: "c3", widgets: [{ id: "h99", type: "heading", content: { text: "Below the fold" }, style: { animation: { name: "bounce", trigger: "load", duration: 900 } } }] }] },
    ],
  });
}

function outputs() {
  const out = {};
  const put = (prefix, files) => { for (const [k, v] of Object.entries(files)) out[`${prefix}:${k}`] = sha(v); };
  put("ia-sample", compileSite(iaSampleSite(), { kit: IA_SAMPLE_KIT }).files);
  put("blank", compileSite(blankSite("Briarwood")).files);
  for (const s of [...PAGE_STARTS, ...POST_STARTS, ...HEADER_STARTS, ...FOOTER_STARTS]) put(`start-${s.kind}-${s.id}`, compileSite(startSite(null, s, CTX)).files);
  const every = everySettingDoc();
  const pub = compilePage(every, { pagePath: "/" });
  const pre = compilePage(every, { pagePath: "/", annotate: true });
  out["every:html"] = sha(pub.html); out["every:css"] = sha(pub.css); out["every:critical"] = sha(pub.criticalCss);
  out["every-preview:html"] = sha(pre.html); out["every-preview:css"] = sha(pre.css);
  return out;
}

describe("existing designs compile byte for byte the same", () => {
  test("every pinned file has the bytes it had", () => {
    const now = outputs();
    if (!existsSync(FILE) || process.env.UPDATE_SNAPSHOTS === "1") {
      mkdirSync(path.dirname(FILE), { recursive: true });
      writeFileSync(FILE, JSON.stringify(now, null, 2) + "\n");
    }
    const pinned = JSON.parse(readFileSync(FILE, "utf8"));
    assert.ok(Object.keys(pinned).length > 20, "the pins cover the samples, the starts and the every-setting doc");
    assert.deepEqual(Object.keys(now).sort(), Object.keys(pinned).sort(), "the same files are made");
    for (const k of Object.keys(pinned)) assert.equal(now[k], pinned[k], `${k} changed; if on purpose, run with UPDATE_SNAPSHOTS=1`);
  });

  test("the every-setting doc really uses entrance and hover animation (the pins mean something)", () => {
    const p = compilePage(everySettingDoc(), { pagePath: "/" });
    const css = p.criticalCss + p.css;
    assert.match(css, /@keyframes ds-bounce/);
    assert.match(css, /animation-timeline:view\(\)/);
    assert.match(css, /ds-h-pulse/);
    assert.match(css, /background-clip:text/);
  });
});
