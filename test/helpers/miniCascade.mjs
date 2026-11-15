// test/helpers/miniCascade.mjs: a small CSS cascade for jsdom (which has no
// layout and reads no @media). It reads a page's CSS with its @media
// conditions, and answers "what is this element's <property> at this screen
// width?" by the real rules: the matching selectors (jsdom's own matcher,
// :has, :is and :where included), then specificity, then order. Rules on
// pseudo-elements and on :hover or :focus states never match an element.
// Used by the phone menu styles test to see what shows on a phone.
import { specificity, cmp } from "./cssSpecificity.mjs";

function splitList(sel) {
  const out = []; let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && !depth) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/** Does an @media head hold at this width? (max-width, min-width, prefers-reduced-motion; anything else: no.) */
function mediaHolds(head, env) {
  const q = head.replace(/^@media\s*/, "");
  return q.split(",").some((alt) => alt.split(/\band\b/).every((part) => {
    const m = /\(\s*([\w-]+)\s*:\s*([^)]+)\)/.exec(part);
    if (!m) return /^\s*(screen|all)\s*$/.test(part);
    const [, k, v] = m;
    if (k === "max-width") return env.width <= parseFloat(v);
    if (k === "min-width") return env.width >= parseFloat(v);
    if (k === "prefers-reduced-motion") return v.trim() === "reduce" ? !!env.reducedMotion : !env.reducedMotion;
    return false;
  }));
}

/** Every rule that applies at this width, in order: { selector, specificity, decls: Map(prop -> value), order }. */
export function cascadeRules(css, env) {
  const out = [];
  const s = String(css);
  let i = 0, order = 0;
  const walk = (end, on) => {
    while (i < end) {
      const open = s.indexOf("{", i);
      if (open < 0 || open >= end) { i = end; return; }
      const head = s.slice(i, open).trim();
      let depth = 1, j = open + 1;
      while (j < s.length && depth) { if (s[j] === "{") depth++; else if (s[j] === "}") depth--; j++; }
      const close = j - 1;
      if (head.startsWith("@media")) { i = open + 1; walk(close, on && mediaHolds(head, env)); i = close + 1; continue; }
      if (head.startsWith("@supports")) { i = open + 1; walk(close, on); i = close + 1; continue; }
      if (head.startsWith("@")) { i = close + 1; continue; }
      if (on) {
        const decls = new Map();
        for (const d of s.slice(open + 1, close).split(";")) {
          const k = d.indexOf(":");
          if (k > 0) decls.set(d.slice(0, k).trim(), d.slice(k + 1).trim());
        }
        for (const sel of splitList(head)) out.push({ selector: sel.trim(), specificity: specificity(sel.trim()), decls, order: order++ });
      }
      i = close + 1;
    }
  };
  walk(s.length, true);
  return out;
}

const STATEFUL = /::|:hover|:focus|:active|:visited|:checked|:target/;

/** The winning value of `prop` on `el` (undefined: no rule sets it). */
export function valueOf(rulesList, el, prop) {
  let best = null;
  for (const r of rulesList) {
    if (!r.decls.has(prop) || STATEFUL.test(r.selector)) continue;
    let hit = false;
    try { hit = el.matches(r.selector); } catch { hit = false; }
    if (!hit) continue;
    if (!best || cmp(r.specificity, best.specificity) > 0 || (cmp(r.specificity, best.specificity) === 0 && r.order > best.order)) best = r;
  }
  return best ? best.decls.get(prop) : undefined;
}

/** Shown: neither it nor any element around it is display:none (and it is not [hidden]). */
export function shown(rulesList, el) {
  for (let e = el; e && e.nodeType === 1 && e.tagName !== "HTML"; e = e.parentElement) {
    if (e.hasAttribute("hidden")) return false;
    if (valueOf(rulesList, e, "display") === "none") return false;
  }
  return true;
}
