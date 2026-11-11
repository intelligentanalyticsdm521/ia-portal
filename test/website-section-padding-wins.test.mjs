// test/website-section-padding-wins.test.mjs - DEFECT 11 Nov 2026 (getida.ai prep).
//
// A header or footer SECTION's own padding (Style > padding) was ignored on
// every published site. The base rule `header.ds-s,footer.ds-s,nav.ds-s`
// (specificity 0,1,1) beat the section's own `.d-<id>` rule (0,1,0), so a
// footer set to 88 px published at 16 px. The base rule now uses
// :where(header,footer,nav).ds-s (0,1,0): it still beats the plain .ds-s
// default (it comes after it), and the section's own rule, which comes after
// both, wins.
//
// The test plays the cascade for the one element: every rule in the compiled
// CSS whose selector matches the footer section and sets a padding side, then
// highest specificity, then last in the file.
import { test } from "node:test";
import assert from "node:assert/strict";

import { compileSite, compilePage } from "../src/design/compile.ts";
import { blankSite } from "../src/design/samples/blank.ts";

/** Top-level rules (and rules inside @media at this width or none) as [selector, body]. */
function rules(css) {
  const out = [];
  let i = 0;
  const walk = (src) => {
    let j = 0;
    while (j < src.length) {
      const open = src.indexOf("{", j);
      if (open < 0) break;
      const head = src.slice(j, open).trim();
      // find the matching close brace
      let depth = 1, k = open + 1;
      while (k < src.length && depth) { if (src[k] === "{") depth++; else if (src[k] === "}") depth--; k++; }
      const body = src.slice(open + 1, k - 1);
      if (head.startsWith("@media")) { if (!/max-width/.test(head)) walk(body); }
      else if (!head.startsWith("@")) out.push([head, body, i++]);
      j = k;
    }
  };
  walk(css);
  return out;
}

/** Split a selector list on the commas that are not inside parentheses. */
function splitSelectors(head) {
  const out = []; let depth = 0, cur = "";
  for (const ch of head) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out;
}

function specificity(sel) {
  const s = sel.replace(/:where\([^)]*\)/g, "");
  const ids = (s.match(/#[\w-]+/g) || []).length;
  const cls = (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) || []).length;
  const types = (s.replace(/\.[\w-]+|\[[^\]]*\]|:[\w-]+(\([^)]*\))?|#[\w-]+/g, " ").match(/[a-z][\w-]*/gi) || []).length;
  return [ids, cls, types];
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Does a simple compound selector match <tag class="classes...">? */
function matches(sel, tag, classes) {
  const s = sel.trim();
  if (/[\s>+~]/.test(s.replace(/:where\([^)]*\)/g, ""))) return false; // compound only
  const where = /:where\(([^)]*)\)/.exec(s);
  if (where && !where[1].split(",").map((x) => x.trim()).includes(tag)) return false;
  const rest = s.replace(/:where\([^)]*\)/g, "");
  if (/:/.test(rest)) return false;
  const t = /^[a-z][\w-]*/i.exec(rest);
  if (t && t[0] !== tag) return false;
  const need = rest.match(/\.[\w-]+/g) || [];
  return need.every((c) => classes.includes(c.slice(1)));
}

function winningPadding(css, tag, classes, side) {
  const prop = new RegExp(`(?:^|;)\s*(padding-${side}|padding)\s*:\s*([^;]+)`, "g");
  let best = null;
  for (const [head, body, order] of rules(css)) {
    for (const sel of splitSelectors(head)) {
      if (!matches(sel, tag, classes)) continue;
      let m; prop.lastIndex = 0;
      while ((m = prop.exec(body))) {
        const spec = specificity(sel);
        if (!best || cmp(spec, best.spec) > 0 || (cmp(spec, best.spec) === 0 && order >= best.order)) {
          best = { spec, order, sel, decl: `${m[1]}:${m[2]}` };
        }
      }
    }
  }
  return best;
}

/** The page's CSS in document order: the inline <style> in the head, then the linked file at the end of the body. */
function pageCss(out, html) {
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("");
  const linked = [...html.matchAll(/<link rel="stylesheet" href="(?:\.\.\/)*([^"]+\.css)">/g)].map((m) => out.files[m[1]] || "").join("");
  return inline + linked;
}

function siteWithPaddedParts() {
  const s = blankSite("Summit Lawn & Landscape");
  const sec = (id, padding) => ({ id, style: { base: { padding } }, columns: [{ id: `${id}-c`, widgets: [{ id: `${id}-t`, type: "text", content: { body: "<p>words</p>" } }] }] });
  s.header = [sec("hdr", { top: 40, bottom: 40 })];
  s.footer = [sec("ftr", { top: 88, bottom: 88 })];
  return s;
}

test("a footer section's own padding wins on the published page", () => {
  const site = siteWithPaddedParts();
  const out = compileSite(site, {});
  const html = out.files["index.html"];
  const css = pageCss(out, html);
  const footer = /<footer class="([^"]+)"/.exec(html);
  assert.ok(footer, "the page has a footer section");
  const classes = footer[1].split(/\s+/);
  assert.ok(classes.includes("d-ftr"), "the footer section carries its own class");
  for (const side of ["top", "bottom"]) {
    const w = winningPadding(css, "footer", classes, side);
    assert.ok(w, `some rule pads the footer's ${side}`);
    assert.equal(w.sel.trim(), ".d-ftr", `footer padding-${side} is decided by "${w.sel}" (${w.decl}), not the section's own rule`);
  }
  const header = /<header class="([^"]+)"/.exec(html);
  const hc = header[1].split(/\s+/);
  for (const side of ["top", "bottom"]) {
    const w = winningPadding(css, "header", hc, side);
    assert.equal(w.sel.trim(), ".d-hdr", `header padding-${side} is decided by "${w.sel}" (${w.decl})`);
  }
});

test("a header or footer with no padding of its own still gets the 1rem band, not the page-section default", () => {
  const s = blankSite("Summit Lawn & Landscape");
  s.footer = [{ id: "plain", columns: [{ id: "plain-c", widgets: [{ id: "plain-t", type: "text", content: { body: "<p>x</p>" } }] }] }];
  const out = compileSite(s, {});
  const html = out.files["index.html"];
  const css = pageCss(out, html);
  const classes = /<footer class="([^"]+)"/.exec(html)[1].split(/\s+/);
  const w = winningPadding(css, "footer", classes, "top");
  assert.match(w.decl, /padding-top:1rem/, `a plain footer is padded by "${w.sel}" (${w.decl})`);
});
