// test/server-publish-bundle.test.mjs - arion-api publishes a Website Studio site by itself when a scheduled
// post's time comes (D-NEWSLETTER-STUDIO-POST-WAITS-FOR-PUBLISH + D-SCHEDULED-POSTS-WORDPRESS-ONLY, 20 Nov 2026)
// with THIS compiler, bundled into its vendor/portal-site-publish (scripts/build-server-publish.mjs).
//   1. the compiler's source has not changed since the bundle was built (the lock): a change to the compiler
//      means building the bundle again, or scheduled publishes would make other pages than Publish now;
//   2. a live publish keeps its snapshot (the pages as published, the kit, the icon, the address), so the
//      server never publishes pages the owner is still changing; a caller's own extra pages: no snapshot;
//   3. the Posts page says when a post goes live, with Scheduled posts on and off.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildServerPublish, sourceHash } from "../scripts/server-publish-build.mjs";
import { compileAndPublish, publishSnapshot } from "../src/arion/sites/sitePublish.ts";
import { iaSampleSite, IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the compiler arion-api runs is this one: the source hash equals the lock (else run scripts/build-server-publish.mjs)", async () => {
  const lock = JSON.parse(fs.readFileSync(path.join(root, "scripts", "server-publish.lock.json"), "utf8"));
  const built = await buildServerPublish(root);
  assert.ok(built.inputs.includes("src/design/compile.ts"), "the bundle holds the compiler");
  assert.ok(built.inputs.includes("src/arion/sites/postPages.ts"), "and the post pages");
  assert.equal(sourceHash(root, built.inputs), lock.sourceHash,
    "The Website Studio compiler changed since arion-api's copy was built. Run: node --import ./scripts/test-ts-loader.mjs scripts/build-server-publish.mjs --arion <arion-api checkout>, then commit the lock here and arion's vendor/portal-site-publish together.");
});

test("a live publish sends its snapshot; staging and a caller's own pages do not", async () => {
  const sent = [];
  const ops = {
    postsForPublish: async () => ({ landings: [], posts: [], terms: [] }),
    publishing: async () => ({ targets: [{ env: "production", publicUrl: "https://example.org/" }] }),
    publish: async (...args) => { sent.push(args); return { version: 1 }; },
  };
  const site = iaSampleSite();
  const icon = { src: "data:image/png;base64,iVBORw0KGgo=", png: {} };
  await compileAndPublish(ops, { siteId: "S1", env: "production", site, kit: IA_SAMPLE_KIT, brandIcon: icon });
  const snap = sent[0][4];
  assert.equal(snap.v, 1);
  assert.equal(snap.site, site, "the design as compiled");
  assert.equal(snap.kit, IA_SAMPLE_KIT);
  assert.equal(snap.brandIcon, icon);
  assert.equal(snap.origin, "https://example.org", "the address the pages were made for");
  assert.equal(snap.formAction, null);
  await compileAndPublish(ops, { siteId: "S1", env: "staging", site, kit: IA_SAMPLE_KIT });
  assert.equal(sent[1][4], undefined, "staging keeps none");
  assert.equal(publishSnapshot({ env: "production", site, extraPages: (s) => s }, null), undefined, "own pages: none");
});

test("the publish call carries the snapshot to arion-api", () => {
  const src = fs.readFileSync(path.join(root, "src/arion/sites/siteOpsApi.ts"), "utf8");
  assert.match(src, /body: \{ env, files, note, \.\.\.\(snapshot \? \{ snapshot \} : \{\}\) \}/);
});

test("the Posts page says when a saved post goes live: by itself with Scheduled posts on, else at the next publish", async () => {
  const src = fs.readFileSync(path.join(root, "src/arion/sites/PostsHub.tsx"), "utf8");
  assert.match(src, /goesLiveWords\(state\.scheduledPublish === true, live\)/);
  const fn = src.slice(src.indexOf("export function goesLiveWords"), src.indexOf("function PostEditor("));
  assert.match(fn, /by itself at that time \(within a minute or two\)/);
  assert.match(fn, /by itself in a minute or two/);
  assert.match(fn, /the next time you publish \(the Publish bar above\)/);
});
