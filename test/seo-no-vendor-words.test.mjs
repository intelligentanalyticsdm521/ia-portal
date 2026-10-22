// No data vendor's name or score on an SEO screen (scope
// SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md section 3 row "Copy";
// Brandon, 11 Oct 2026: our score, our link strength and our visibility are
// labelled ours, the authority name is "Link strength").
//
// WHAT IS SCANNED: every SEO page and SEO component under src/arion, and every
// other file whose on-screen words used to name the old rank tracker (the
// 38-file list from scope section 3, as runs 1 to 3 left it): the onboarding
// wizard and client onboarding, the overview and usage pages, the insight
// rules, the tours and walkthroughs, the service catalog and the Insights
// dashboard catalog. LUMEN's copy of the dashboard catalog is scanned by LUMEN's
// own test (test/insights-dashboard-copy-ours.test.mjs).
//
// WHAT COUNTS: a name in a code comment stays (a maintainer needs it, a client
// never sees it), so comments are taken out first, as pass 3b's scan does.
// Identifiers and machine keys (seRankingProject, 'seranking' as a busy key,
// the insight id search.gap.seranking_not_connected) are not words on a screen
// and are not matched: the forbidden list is the spelling a person reads.
//
// MUTATION (run by hand 2026-10-16; RED, restored, GREEN):
//   src/arion/pages/website/WebsiteOverview.tsx label="SEO tracking" -> label="SEO (SE Ranking)"
//     -> "no vendor name or vendor score" RED
//   src/analytics/arionDashboards.ts label: "Link Strength" -> "Domain Authority"
//     -> "no vendor name or vendor score" RED, "the words that replaced them" RED
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const read = (p) => fs.readFileSync(path.join(SRC, p), 'utf8');
const stripComments = (src) => src
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/([^:'"`\\])\/\/[^'"`\n]*$/gm, '$1');

export const FORBIDDEN = [
  /\bSE[ -]?Ranking\b/, /\bSERanking\b/, /seranking\.com/i,
  /DataForSEO/i, /Domain Trust/i, /Domain Authority/i,
  /\bMoz\b/, /\bAhrefs\b/i, /\bSemrush\b/i, /\bMajestic\b/i,
];

const SEO_DIRS = ['arion/pages/seo'];
const SEO_COMPONENTS = ['arion/components/SeoUi.tsx', 'arion/components/SeoDiagnosticPanel.tsx', 'arion/components/RankChecksSwitch.tsx'];
const OTHER_FILES = [
  'arion/pages/website/WebsiteOverview.tsx',
  'components/consulting/OnboardingWizardModal.tsx',
  'pages/consulting/ConsultingOnboardClientPageV2.tsx',
  'pages/arion/ArionOverviewPage.tsx',
  'pages/arion/ArionUsagePage.tsx',
  'components/derivedTours.ts',
  'components/iainsights/arionPresenceRules.ts',
  'components/iainsights/arionSearchRules.ts',
  'components/iainsights/arionContentRules.ts',
  'components/walkthroughs/interactiveFlows.ts',
  'components/walkthroughs/walkthroughRegistry.ts',
  'journeys/content/arionPages.ts',
  'config/serviceCatalog.ts',
  'analytics/arionDashboards.ts',
  'pages/settings/SeoDataCostCard.tsx',
  'arion/utils/linkStrength.ts',
  'arion/utils/engineLabel.ts',
  'pages/signup/SignupPage.tsx',
];

// Brandon, 11 Oct 2026: rank and AI checks weekly at most (monthly on Starter
// and Essentials), backlinks quarterly on Growth and monthly on Authority,
// Claude an AI engine and Perplexity never. A screen that promises a faster
// check, or names Perplexity as one we ask, says something the code never does.
export const CADENCE_FORBIDDEN = [
  /\bdaily ranks?\b/i, /\bdaily rank checks?\b/i, /\bdaily backlink/i, /\bPerplexity\b/,
];

function files() {
  const out = [];
  for (const d of SEO_DIRS) {
    for (const f of fs.readdirSync(path.join(SRC, d))) if (/\.(tsx?|jsx?)$/.test(f)) out.push(`${d}/${f}`);
  }
  return [...out, ...SEO_COMPONENTS, ...OTHER_FILES];
}

test('every file on the list exists (a guard that skips what it cannot find fails open)', () => {
  const list = files();
  assert.ok(list.length >= 30, `the scan covers ${list.length} files`);
  for (const f of list) assert.ok(fs.existsSync(path.join(SRC, f)), `${f} is on the list but missing`);
  assert.ok(list.includes('arion/pages/seo/SeoReports.tsx'));
});

test('no vendor name or vendor score in the words of any SEO screen', () => {
  const hits = [];
  for (const f of files()) {
    const lines = stripComments(read(f)).split('\n');
    lines.forEach((line, i) => {
      for (const re of FORBIDDEN) if (re.test(line)) hits.push(`${f}:${i + 1} ${re} ${line.trim().slice(0, 140)}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('(skeptic) no SEO screen promises a check faster than the plan runs it, or names Perplexity as an engine', () => {
  const hits = [];
  for (const f of files()) {
    const lines = stripComments(read(f)).split('\n');
    lines.forEach((line, i) => {
      for (const re of CADENCE_FORBIDDEN) if (re.test(line)) hits.push(`${f}:${i + 1} ${re} ${line.trim().slice(0, 140)}`);
    });
  }
  assert.deepEqual(hits, []);
  // Presence: the plan words say what the code does.
  const usage = read('pages/arion/ArionUsagePage.tsx');
  assert.match(usage, /"25 tracked keywords · 3 competitors", "Monthly rank checks/);
  assert.match(usage, /"60 tracked keywords · 5 competitors", "Weekly rank checks[^"]*", "Site audit every 14 days", "Link checks every quarter/);
  assert.match(usage, /"Link checks every month, with our link strength", "Weekly AI search checks — AI Overviews \+ AI Mode \+ ChatGPT \+ Gemini \+ Claude/);
  const signup = read('pages/signup/SignupPage.tsx');
  assert.match(signup, /growth: '60 keywords · weekly ranks · quarterly link checks/);
  assert.match(signup, /essentials: '25 keywords · 3 competitors · monthly ranks'/);
  assert.match(read('components/consulting/OnboardingWizardModal.tsx'), /growth: +"\+ weekly ranks, quarterly link checks/);
});

test('the words that replaced them are actually there (absence alone passes on an empty file)', () => {
  assert.match(read('arion/pages/website/WebsiteOverview.tsx'), /label="SEO tracking"/);
  assert.match(read('analytics/arionDashboards.ts'), /key: "domain_authority", label: "Link Strength"/);
  assert.match(read('components/consulting/OnboardingWizardModal.tsx'), /label="SEO tracking \(we manage this\)"/);
  assert.match(read('components/iainsights/arionSearchRules.ts'), /SEO tracking is not set up\./);
  assert.match(read('arion/pages/seo/SeoMarketMonitor.tsx'), /once each watched page has been checked on at least 2 days/);
  assert.match(read('arion/pages/seo/SeoReports.tsx'), /Keep this report/);
  assert.match(read('config/serviceCatalog.ts'), /SEO summary — What to do next \(3 to 5 actions from your own data\), our visibility score/);
});
