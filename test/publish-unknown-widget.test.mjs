// test/publish-unknown-widget.test.mjs - N-PUBLISH-DROPS-UNKNOWN-WIDGETS-SILENTLY (26 Nov 2026): a widget type the
// compiler does not know draws nothing on the published page; the publish says which widget on which page.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { compileAndPublishChecked, unknownWidgets, publishWarningLines } from "../src/arion/sites/publishChecked.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";

function siteWithUnknown() {
  const site = structuredClone(iaSampleSite());
  const col = site.pages[0].sections[0].columns[0];
  col.widgets.push({ id: "w-zz", type: "not-a-real-widget", content: {} });
  return site;
}
const ops = (sent) => ({
  postsForPublish: async () => ({ landings: [], posts: [], terms: [] }),
  publishing: async () => ({ targets: [{ env: "production", publicUrl: "https://example.org/" }] }),
  publish: async (...a) => { sent.push(a); return { version: 3, uploaded: 2, unchanged: 0, removed: 0 }; },
});

test("the checked compile names the widget and the page", () => {
  const { warnings } = { warnings: unknownWidgets(siteWithUnknown()) };
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].type, "not-a-real-widget");
  assert.equal(warnings[0].widgetId, "w-zz");
  assert.ok(warnings[0].page);
});

test("a clean site has no warnings and the publish result is untouched", async () => {
  assert.deepEqual(unknownWidgets(iaSampleSite()), []);
  const r = await compileAndPublishChecked(ops([]), { siteId: "S1", env: "production", site: iaSampleSite() });
  assert.equal(r.warnings, undefined);
});

test("compileAndPublish still publishes, and hands the warning back with the result", async () => {
  const sent = [];
  const r = await compileAndPublishChecked(ops(sent), { siteId: "S1", env: "production", site: siteWithUnknown() });
  assert.equal(sent.length, 1);
  assert.equal(r.version, 3);
  assert.equal(r.warnings.length, 1);
  const lines = publishWarningLines(r.warnings);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /"not-a-real-widget" widget this version of Website Studio cannot publish/);
});

test("the Publish bar does not claim a clean success when something was left out", () => {
  const bar = fs.readFileSync(new URL("../src/arion/sites/SitePublishBar.tsx", import.meta.url), "utf8");
  assert.match(bar, /Published with a problem/);
  assert.match(bar, /data-testid="publish-warning"/);
});

test("an unknown widget inside a Box is found too", () => {
  const site = structuredClone(iaSampleSite());
  site.pages[0].sections[0].columns[0].widgets.push({ id: "bx", type: "group", content: {}, children: [{ id: "bx-1", type: "ghost", content: {} }] });
  assert.deepEqual(unknownWidgets(site).map((w) => w.type), ["ghost"]);
});

test("the newsletter publish goes through the checked publish too", () => {
  assert.match(fs.readFileSync(new URL("../src/arion/sites/useNewsletterPost.ts", import.meta.url), "utf8"), /compileAndPublishChecked/);
});
