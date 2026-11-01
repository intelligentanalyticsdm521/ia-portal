// test/helpers/cssSpecificity.mjs — a small CSS reader for the specificity
// guard (parity spec item 7): flattens @media blocks, splits selector lists,
// and scores a selector (ids, classes/attributes/pseudo-classes, elements),
// with :where() scoring zero and :is()/:not() scoring their argument.

/** [{ selector, decls: [prop, ...] }] for every rule, @media and @supports opened up. */
export function rules(css) {
  const out = [];
  let i = 0;
  const s = String(css);
  const walk = (end) => {
    while (i < end) {
      const open = s.indexOf("{", i);
      if (open < 0 || open >= end) return;
      const head = s.slice(i, open).trim();
      // find the matching close
      let depth = 1, j = open + 1;
      while (j < s.length && depth) { if (s[j] === "{") depth++; else if (s[j] === "}") depth--; j++; }
      const close = j - 1;
      if (head.startsWith("@media") || head.startsWith("@supports")) { i = open + 1; walk(close); i = close + 1; continue; }
      if (head.startsWith("@")) { i = close + 1; continue; }
      const body = s.slice(open + 1, close);
      const decls = body.split(";").map((d) => d.split(":")[0].trim()).filter(Boolean);
      for (const sel of splitList(head)) out.push({ selector: sel.trim(), decls });
      i = close + 1;
    }
  };
  walk(s.length);
  return out;
}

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

/** [a, b, c]: ids, classes + attributes + pseudo-classes, elements + pseudo-elements. */
export function specificity(sel) {
  let a = 0, b = 0, c = 0;
  let s = sel;
  // :where(...) is zero; :is/:not/:has take their argument's.
  s = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, "");
  s = s.replace(/:(is|not|has)\(((?:[^()]|\([^()]*\))*)\)/g, (_m, _f, arg) => { const best = splitList(arg).map(specificity).sort(cmp).pop() ?? [0, 0, 0]; a += best[0]; b += best[1]; c += best[2]; return ""; });
  a += (s.match(/#[\w-]+/g) || []).length;
  b += (s.match(/\.[\w-]+/g) || []).length + (s.match(/\[[^\]]*\]/g) || []).length + (s.match(/(^|[^:]):(?!:)[\w-]+/g) || []).length;
  c += (s.match(/::[\w-]+/g) || []).length;
  const noAttr = s.replace(/\[[^\]]*\]/g, "").replace(/[.#:][\w-]+(\([^)]*\))?/g, " ");
  c += (noAttr.match(/(^|[\s>+~])([a-zA-Z][\w-]*)/g) || []).length;
  return [a, b, c];
}

export function cmp(x, y) {
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

/** The last compound selector (what the rule styles). */
export function subject(sel) {
  const parts = sel.trim().split(/\s*[\s>+~]\s*/).filter(Boolean);
  return parts[parts.length - 1] ?? "";
}
