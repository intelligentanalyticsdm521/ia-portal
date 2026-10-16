#!/usr/bin/env node
/**
 * seo-rank-pages-mutation-check.mjs - break each guard the SEO run 2 Portal
 * changes carry (the Rankings "Rank checks: off / on" switch and its data bill
 * line, the Rankings label for our readings, Competitors on our readings) and
 * prove test/seo-rank-pages-render.test.mjs goes RED for every one (memory:
 * feedback_mutation_test_your_guards).
 *
 *   node scripts/dev/seo-rank-pages-mutation-check.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEST = path.join(ROOT, 'test', 'seo-rank-pages-render.test.mjs');
const SWITCH = 'src/arion/components/RankChecksSwitch.tsx';
const RANK = 'src/arion/pages/seo/SeoRankings.tsx';
const COMP = 'src/arion/pages/seo/SeoCompetitors.tsx';

function passes() {
  try {
    execFileSync(process.execPath, ['--import', './scripts/test-ts-loader.mjs', '--test', TEST], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 240000 });
    return true;
  } catch {
    return false;
  }
}

const M = [
  { name: 'Switch: the agency has no button', file: SWITCH, from: '      {state.canSwitch && (\n        <button', to: '      {false && (\n        <button' },
  { name: 'Switch: the button writes the state it already has', file: SWITCH, from: 'arionApi.setSeoFeedSwitch(siteId, !state.on)', to: 'arionApi.setSeoFeedSwitch(siteId, state.on)' },
  { name: "Switch: the bill shown to a client's own team", file: SWITCH, from: "  if (typeof s.monthCostUsd !== 'number') return null;", to: '' },
  { name: 'Switch: a refused switch is swallowed', file: SWITCH, from: "      setError(e?.message || 'The rank check switch could not be changed.');", to: '      setError(null);' },
  { name: "Switch: the sentence that switching on buys data at the add-on's price is missing", file: SWITCH, from: '        {state.canSwitch && <div style={{ marginTop: 4 }}>{buysDataSentence(state)}</div>}\n', to: '' },
  { name: 'Rankings: the switch is not on the page', file: RANK, from: '      <RankChecksSwitch siteId={activeSiteId ?? null} />\n', to: '' },
  { name: 'Rankings: readings from the old tracker labelled as ours', file: RANK, from: "  const fromOurChecks = (r as any)?.dataSource === 'ours';", to: '  const fromOurChecks = true;' },
  { name: 'Competitors: the share of page one from our readings is ignored', file: COMP, from: '  const shareOfTop10: ShareOfTop10 = ((compData as any)?.shareOfTop10 as ShareOfTop10) ?? null;', to: '  const shareOfTop10: ShareOfTop10 = null;' },
  { name: "Competitors: a competitor's positions beside yours are not shown", file: COMP, from: '          {positions.length > 0 && (', to: '          {false && (' },
  // Skeptic pass (16 Oct): visibility is ours, labelled, formula published (the old tracker's visibility never shown: seo-skeptic-mutation-check.mjs).
  { name: 'Competitors: their visibility no longer compared with yours', file: COMP, from: "...(ourVis != null && theirVis != null ? [{ metric: 'Visibility (ours)',", to: "...(false ? [{ metric: 'Visibility (ours)'," },
  { name: 'Rankings: the visibility card not labelled ours', file: RANK, from: 'label="Search visibility (ours)"', to: 'label="Search Visibility"' },
  { name: 'Glossary: our visibility formula taken off the page', file: 'src/arion/components/Glossary.tsx', from: ' Our formula: each keyword counts', to: ' Each keyword counts' },
  { name: "Overview: the competitor widget reads the old vendor score again", file: 'src/arion/pages/seo/SeoOverview.tsx', from: "{linkStrengthOf(c) ?? '—'}", to: "{c.domainTrust ?? '—'}" },
];

let caught = 0;
const notCaught = [];
for (const m of M) {
  const file = path.join(ROOT, m.file);
  const before = fs.readFileSync(file, 'utf8');
  const count = before.split(m.from).length - 1;
  if (count !== 1) { console.log(`  SKIP   ${m.name} (found ${count} times)`); notCaught.push(m.name); continue; }
  fs.writeFileSync(file, before.replace(m.from, m.to));
  let red;
  try { red = !passes(); } finally { fs.writeFileSync(file, before); }
  if (red) { caught += 1; console.log(`  RED    ${m.name}`); }
  else { notCaught.push(m.name); console.log(`  GREEN  ${m.name}  <- NOT CAUGHT`); }
}
console.log(`\n${caught} of ${M.length} mutations caught.`);
if (notCaught.length) { console.log('Not caught:\n  ' + notCaught.join('\n  ')); process.exitCode = 1; }
