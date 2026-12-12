// 11 Nov 2026 (Brandon, production walk): "consulting always opens to clients
// instead of overview". The left-rail Consulting click lands the agency side
// on Consulting Overview; clients keep their own projects page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/components/AppShell.tsx', import.meta.url), 'utf8');
const fn = src.slice(src.indexOf('function defaultRouteFor'), src.indexOf('export function AppShell'));

test('Consulting rail click: agency side opens Overview, not the Clients board', () => {
  const block = fn.slice(fn.indexOf('if (key === "consulting")'), fn.indexOf('return railRouteFor'));
  assert.match(block, /isFounder\s*\?\s*"\/app\/services\/consulting_overview"/);
  assert.doesNotMatch(block, /\/app\/admin\/consulting\/clients/);
});

// 17 Nov 2026 (approved client mockup, question C1): with the client redesign
// switched on a client lands on Consulting Home; off, on their projects page.
test('Consulting rail click: clients land on Home with the redesign on, their projects page with it off', async () => {
  assert.match(fn, /:\s*clientConsultingLanding\(CONSULTING_CLIENT_V2\)/);
  const { clientConsultingLanding } = await import('../src/lib/consultingClient.ts');
  assert.equal(clientConsultingLanding(true), '/app/consulting/home');
  assert.equal(clientConsultingLanding(false), '/app/consulting/projects');
});

test('Overview is the first item of the Consulting menu it opens', () => {
  const nav = fs.readFileSync(new URL('../src/components/SubNav.tsx', import.meta.url), 'utf8');
  const i = nav.indexOf('key: "consulting_overview"');
  const j = nav.indexOf('key: "consulting_workspace"');
  assert.ok(i > 0 && j > i, 'Overview is listed before Clients');
});
