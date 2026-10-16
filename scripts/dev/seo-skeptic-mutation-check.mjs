#!/usr/bin/env node
/**
 * seo-skeptic-mutation-check.mjs — break each guard the SEO skeptic pass of
 * 16 Oct 2026 added to the Site Audit, Competitors and Overview pages, and
 * prove test/seo-skeptic-pages-render.test.mjs goes RED for every one
 * (memory: feedback_mutation_test_your_guards).
 *
 * Each mutation swaps one exact string in one file, runs the render test,
 * requires it to FAIL, then puts the file back exactly as it was.
 *
 *   node scripts/dev/seo-skeptic-mutation-check.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEST = path.join(ROOT, 'test', 'seo-skeptic-pages-render.test.mjs');
const AUDIT = 'src/arion/pages/seo/SeoSiteAudit.tsx';
const COMP = 'src/arion/pages/seo/SeoCompetitors.tsx';
const OVER = 'src/arion/pages/seo/SeoOverview.tsx';
const INSIGHTS = 'src/arion/pages/analytics/IAInsightsReports.tsx';
const PERF = 'src/arion/pages/website/PerformanceCache.tsx';
const MM = 'src/arion/pages/seo/SeoMarketMonitor.tsx';

function passes() {
  try {
    execFileSync(process.execPath, ['--import', './scripts/test-ts-loader.mjs', '--test', TEST], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 240000 });
    return true;
  } catch {
    return false;
  }
}

const M = [
  { name: 'Site Audit: our score labelled as an unofficial computed score again', file: AUDIT, from: "{source === 'ours' ? (scoreLabel || 'Our score') : 'Score from the earlier audit'}", to: "{source === 'se_ranking_official' ? 'SE Ranking score' : 'Computed (awaiting next audit for official score)'}" },
  { name: "Site Audit: the server's sentence replaced by a fixed vendor line", file: AUDIT, from: "{a?.message || 'The site audit could not be read just now. Reload the page to try again.'}", to: "{'Audit data unavailable. SE Ranking may be catching up on this project.'}" },
  { name: 'Site Audit: the Recheck button the sentence names is missing', file: AUDIT, from: "            {activeSiteId && <RecheckButton siteId={activeSiteId} running={!!a?.recheck?.running} onQueued={refetch} />}\n", to: '' },
  { name: 'Site Audit: a queued recheck does not reload the audit', file: AUDIT, from: '      setNote(r.message);\n      onQueued();\n', to: '      setNote(r.message);\n' },
  { name: 'Site Audit: a refused recheck is swallowed', file: AUDIT, from: "      setNote(e?.message || 'The site audit could not be started just now. Try again in a minute.');", to: '      setNote(null);' },
  { name: 'Site Audit: a second recheck offered while one runs', file: AUDIT, from: '        disabled={busy || running}', to: '        disabled={busy}' },
  { name: 'Site Audit: a vendor name back in an empty-state line', file: AUDIT, from: '"The indexability breakdown shows here after the next site audit finishes."', to: "\"Indexability breakdown populates once SE Ranking's next full audit completes.\"" },
  { name: 'Competitors: the Link strength tab compares you at 0 again', file: COMP, from: '  if (ourTrust == null) return <TrustListOnly competitors={competitors} ourDomain={ourDomain} />;\n  const ours = Number(ourTrust);\n', to: '  const ours = Number(ourTrust) || 0;\n' },
  { name: 'Competitors: Share of page one shows 0% for a share not counted', file: COMP, from: "{measured ? `${share!.you}%` : '—'}", to: "{measured ? `${share!.you}%` : '0.0%'}" },
  { name: 'Competitors: the leaderboard draws your site as a bar at 0', file: COMP, from: '    ...(ourTrust != null ? [{ name: ourDomain, dt: Number(ourTrust), isYou: true }] : []),\n', to: '    { name: ourDomain, dt: Number(ourTrust) || 0, isYou: true },\n' },
  { name: 'Competitors: the head-to-head draws your link strength at 0', file: COMP, from: "    ...(ourTrust != null && theirDT != null ? [{ metric: 'Link strength', you: Number(ourTrust), them: theirDT }] : []),\n", to: "    { metric: 'Link strength', you: Number(ourTrust) || 0, them: theirDT ?? 0 },\n" },
  // Skeptic pass (16 Oct)
  { name: "Competitors: the old tracker's visibility shown for a competitor", file: COMP, from: "competitor.source === 'ours' && typeof competitor.visibility_score === 'number'", to: "typeof competitor.visibility_score === 'number'" },
  { name: 'Competitors: the old vendor score shown as link strength', file: 'src/arion/utils/linkStrength.ts', from: "export const linkStrengthOf = (c: any): number | null => (typeof c?.linkStrength === 'number' ? c.linkStrength : null);", to: "export const linkStrengthOf = (c: any): number | null => (typeof c?.linkStrength === 'number' ? c.linkStrength : (typeof c?.domainTrust === 'number' ? c.domainTrust : null));" },
  { name: "Overview: no audit rated 'At Risk' again", file: OVER, from: "  if (score == null) return { value: 0, color: '#94A3B8', label: 'No audit yet' };\n", to: '' },
  { name: 'Overview: the audit score card not labelled ours', file: OVER, from: '          Our audit score <GlossaryIcon termKey="health_score" size={11} />\n', to: '          Audit Health <GlossaryIcon termKey="health_score" size={11} />\n' },
  { name: 'IA Insights Reports: the rank component credits the vendor again', file: INSIGHTS, from: "source: 'Rank tracking', connected: seRankingScore != null", to: "source: 'SE Ranking', connected: seRankingScore != null" },
  { name: 'Website > Performance: a lab number shown as a real-visitor one', file: PERF, from: "{r && m?.from === 'lab' && d.source !== 'lab' ? ' · from the lab test' : ''}", to: "{''}" },
  { name: 'Market Monitor: an unmeasured change bucketed as under 10 %', file: MM, from: '    if (pc.changeMagnitude == null) continue;', to: '' },
  { name: 'Market Monitor: an unmeasured change shown as 0 %', file: MM, from: "{p.changeMagnitude == null ? '—' : `${Math.round(p.changeMagnitude * 100)}%`}", to: '{Math.round(p.changeMagnitude * 100)}%' },
];

let caught = 0;
const notCaught = [];
for (const m of M) {
  const file = path.join(ROOT, m.file);
  const before = fs.readFileSync(file, 'utf8');
  const count = before.split(m.from).length - 1;
  if (count !== 1) {
    console.log(`  SKIP   ${m.name} (the string to break was found ${count} times)`);
    notCaught.push(m.name);
    continue;
  }
  fs.writeFileSync(file, before.replace(m.from, m.to));
  let red;
  try {
    red = !passes();
  } finally {
    fs.writeFileSync(file, before);
  }
  if (red) { caught += 1; console.log(`  RED    ${m.name}`); }
  else { notCaught.push(m.name); console.log(`  GREEN  ${m.name}  <- NOT CAUGHT`); }
}
console.log(`\n${caught} of ${M.length} mutations caught.`);
if (notCaught.length) { console.log('Not caught:\n  ' + notCaught.join('\n  ')); process.exitCode = 1; }
