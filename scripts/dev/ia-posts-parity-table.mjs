/**
 * scripts/dev/ia-posts-parity-table.mjs — writes Gate D's parity table for the
 * Website Studio Posts widget FROM THE CODE (WORK_PROCESS section 9, rule 3:
 * "The list Brandon sees is generated from the code, never typed from memory").
 *
 *   node --import ./scripts/test-ts-loader.mjs scripts/dev/ia-posts-parity-table.mjs <out.md>
 *
 * Rows: every control of the old IA Posts widget (test/fixtures/ia-posts-plugin-panel.json),
 * each with where it is on the new widget (design/widgets/posts.ts) and port / later.
 */
import fs from "node:fs";
import { POSTS, POSTS_OPTIONS, POSTS_LATER } from "../../src/design/widgets/posts.ts";

const out = process.argv[2];
if (!out) { console.error("usage: ... ia-posts-parity-table.mjs <out.md>"); process.exit(2); }
const OLD = JSON.parse(fs.readFileSync(new URL("../../test/fixtures/ia-posts-plugin-panel.json", import.meta.url), "utf8"));
const panelName = Object.fromEntries(OLD.panels.map((p) => [p.key, p.label]));
const twin = (k) => /_(tablet|mobile)$/.test(k);
const cell = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\n/g, " ");
let ported = 0, later = 0;
const rows = OLD.controls.map((c) => {
  const base = c.key.replace(/_(tablet|mobile)$/, "");
  let where = "";
  let mark = "port";
  if (twin(c.key)) where = `${POSTS_OPTIONS[base]?.section} > ${POSTS_OPTIONS[base]?.label}, its own ${c.key.endsWith("_tablet") ? "tablet" : "phone"} value`;
  else if (c.type === "heading") { const o = Object.entries(POSTS_OPTIONS).find(([, x]) => x.heading === c.label); where = `${o?.[1].section} > the "${c.label}" heading`; }
  else if (c.type === "media") where = `Content > ${POSTS.slots[c.key]?.label}`;
  else where = `${POSTS_OPTIONS[c.key]?.section} > ${POSTS_OPTIONS[c.key]?.label}`;
  if (POSTS_LATER[base]) { mark = `later: ${POSTS_LATER[base]}`; later++; } else ported++;
  if (/undefined/.test(where)) { mark = "MISSING"; }
  return `| ${cell(panelName[c.panel] ?? c.panel)} | \`${c.key}\` | ${cell(c.label)} | ${cell(c.type)} | ${cell(where)} | ${cell(mark)} |`;
});
const md = `# Gate D parity: IA Posts widget -> Website Studio Posts widget (12 Nov 2026)

Generated from the code by \`scripts/dev/ia-posts-parity-table.mjs\` (Portal branch \`feat/blog-page-flow-1112\`). Do not edit by hand: regenerate.

- **Old screen:** the plugin's IA Posts widget (\`ia_posts\`), ${OLD.panels.length} panels and ${OLD.controls.length} controls, read from its code (the 2026-09-17 scrape of the real install, \`test/fixtures/ia-posts-plugin-panel.json\`, made by \`scripts/gen-ia-posts-panel.mjs\`).
- **New screen:** Website Studio, the Posts widget (\`src/design/widgets/posts.ts\`), right panel > All settings. Each control keeps the plugin's own key; the plugin's tablet and phone twins are the Studio's own tablet and phone values.
- **Brandon's condition (12 Nov 2026):** "as long as those [widget options: hero, subscriber stats, estimated read time, ...] are still available under the new design flow then yeah this flow ... works for me".
- **Result: ${ported} port, ${later} later, 0 drop.** Nothing is dropped; a drop needs Brandon's own yes.
- **The parity test:** \`test/posts-widget-parity.test.mjs\` fails while any row is missing, while a choice the old widget offered is missing, while a conditional control is unconditional, and while any control on the panel changes nothing on the published page. It blocks switching to the new widget and retiring the old one. Retiring the old widget needs Brandon's Pass after walking both.

| Old panel | Key | Old label | Old type | Where it is now (panel > control) | Port / later |
|---|---|---|---|---|---|
${rows.join("\n")}
`;
fs.writeFileSync(out, md);
console.log(`${OLD.controls.length} rows: ${ported} port, ${later} later -> ${out}`);
