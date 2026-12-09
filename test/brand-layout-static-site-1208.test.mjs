// D-FREESITE-BRAND-LAYOUT-WONT-READ (8 Dec 2026): Brand & Layout on a Website Studio (static) site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { studioKitView, applyStudioKit, studioIdentity } from '../src/arion/pages/website/staticBrand.ts';

const business = {
  colours: { primary: '#112233', secondary: '#445566', accent: '#778899', text: '#111111', background: '#ffffff' },
  fonts: { heading: 'Inter', body: 'Georgia', catalog: [] },
  logo_url: null, updated_at: null,
};
const site = (brand) => ({ name: 'Game Lab', pages: [], ...(brand ? { settings: { brand } } : {}) });

test('the view is the business kit when the site has no brand of its own', () => {
  const v = studioKitView(business, site());
  assert.deepEqual(v.colors.map((c) => c.color), ['#112233', '#445566', '#778899', '#111111']);
  assert.equal(v.typography[0].fontFamily, 'Inter');
  assert.equal(v.typography[1].fontFamily, 'Georgia');
});

test('the view follows the site brand (what the published pages use)', () => {
  const v = studioKitView(business, site({ primary: '#ff0000', heading: 'Arial' }));
  assert.equal(v.colors[0].color, '#ff0000');
  assert.equal(v.colors[1].color, '#445566');
  assert.equal(v.typography[0].fontFamily, 'Arial');
});

test('saving writes only what changed into settings.brand', () => {
  const next = applyStudioKit(business, site(), { primary: '#00ff00', secondary: '#445566' }, { primary: 'Inter', secondary: 'Arial' });
  assert.deepEqual(next.settings.brand, { primary: '#00ff00', body: 'Arial' });
  assert.equal(applyStudioKit(business, site(), {}, {}).settings, undefined);
});

test('a bad color or font is refused in plain words, not dropped', () => {
  assert.throws(() => applyStudioKit(business, site(), { primary: 'blue-ish' }, {}), /not a color code/);
  assert.throws(() => applyStudioKit(business, site(), {}, { primary: 'x;y{' }), /not a font/);
});

test('identity strip: name, tagline, live address', () => {
  assert.deepEqual(studioIdentity({ designName: 'Game Lab', tagline: 'Play more', domain: 'gamelab.idasites.com' }), { name: 'Game Lab', tagline: 'Play more', address: 'https://gamelab.idasites.com' });
  assert.deepEqual(studioIdentity({ businessName: 'Example Co', freeLabel: 'example' }), { name: 'Example Co', tagline: '--', address: 'https://example.idasites.com' });
  assert.equal(studioIdentity({}).address, '--');
});

test('WebsiteDesign: studio sites skip the plugin kit and save through the design; WordPress keeps its path', () => {
  const src = readFileSync(new URL('../src/arion/pages/website/WebsiteDesign.tsx', import.meta.url), 'utf8');
  assert.match(src, /studioSite = !!selectedSite && !isPluginSite\(selectedSite as any\)/);
  assert.match(src, /if \(studioSite\) \{ setReady\(true\); return; \}\s+try \{\s+\/\/ The kit is refused/);
  assert.match(src, /changeSiteDesign\(ops, browserStore\(\), siteRef/);
  // 9 Dec 2026 (pages draft/publish, M4): colors and fonts publish from this screen (Save draft | Publish colors and fonts).
  assert.match(src, /until you press Publish colors and fonts/);
  assert.match(src, /label="Publish colors and fonts" testId="look-publish"/);
  assert.match(src, /arionApi\.getSiteKit\(activeSiteId\)/);
  assert.match(src, /arionApi\.saveSiteKit\(activeSiteId/);
});
