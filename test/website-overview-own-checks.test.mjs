// test/website-overview-own-checks.test.mjs - Website > Overview says only what
// was checked (22 Oct 2026, found clicking ARION sites piece 4): no fixed
// "Daily backup Enabled" or "SSL Active", no "Health 100" from a site that never
// reported its updates, and the spam line counts again after a mark.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const overview = read('src/arion/pages/website/WebsiteOverview.tsx');
const inquiries = read('src/arion/pages/website/WebsiteInquiries.tsx');
const line = read('src/arion/sites/SpamStoppedLine.tsx');

test('no fixed backup or certificate words on Website > Overview', () => {
  assert.doesNotMatch(overview, /label="Daily backup" value="Enabled"/);
  assert.doesNotMatch(overview, /sslStatus \|\| 'Active'/);
  assert.match(overview, /siteOps\.hostingHealth\(siteId\)/, 'the cards read our own hosting checks');
  assert.match(overview, /checks\?\.certificate\.daysLeft/);
  assert.match(overview, /checks\?\.uptimeMonth\.percent/);
});

test('the updates part of the health score counts only when the site reported its updates', () => {
  assert.match(overview, /const updateScore = !updates \? null :/);
});

test('a mark on the inquiries card makes the spam line count again', () => {
  assert.match(inquiries, /dispatchEvent\(new CustomEvent\('ia:spam-marked', \{ detail: \{ siteId \} \}\)\)/);
  assert.match(line, /addEventListener\('ia:spam-marked'/);
  assert.match(line, /removeEventListener\('ia:spam-marked'/);
  assert.match(line, /detail\?\.siteId === siteId/, 'only for this site');
});

test('the pending updates tile says a dash, not 0, when the site never reported its updates', () => {
  assert.match(overview, /label="Pending updates" value=\{upL \? '…' : updates \? totalUpdates : '—'\}/);
});

test('Hosting > Backups never claims a backup it has not seen', () => {
  const backups = read('src/arion/pages/hosting/HostingBackups.tsx');
  assert.doesNotMatch(backups, /value="Enabled"/);
  assert.doesNotMatch(backups, /value="Daily/);
  assert.doesNotMatch(backups, /backups are active/);
  assert.match(backups, /lastBackup \? longDate\(lastBackup\) : 'Not confirmed'/);
  assert.match(backups, /ops\.history\(activeSiteId, 'production'\)/, 'a published site counts its kept versions');
});

test('the staging banner offers nothing until it knows whether staging exists', () => {
  const controls = read('src/arion/sites/StagingControls.tsx');
  assert.match(controls, /status == null && statusError == null \? null/);
});

test('a static website gets its own overview (what is live, its pages and posts, hosting), never the plugin tiles', () => {
  assert.match(overview, /if \(activeSiteId && selectedSite && !isWordPressSite\(selectedSite as any\)\) \{/);
  assert.match(overview, /<StaticSiteOverview siteId=\{activeSiteId\} \/>/);
  // 6 Nov 2026: Update my whole site with AI (its card) sits above both overviews.
  assert.match(overview, /return <>\{aiCard\}<WordPressSiteOverview \/><\/>;/);
  const own = read('src/arion/sites/StaticSiteOverview.tsx');
  for (const id of ['overview-live', 'overview-pages', 'overview-posts', 'overview-hosting']) assert.match(own, new RegExp(`data-testid="${id}"`));
  assert.doesNotMatch(own.replace(/\/\*[\s\S]*?\*\//g, ''), /Plugin not reachable|plugin_version/);
});
