// test/arion-landing-list.test.mjs - Website > Posts: the Landing pages card follows a save at once
// (16 Nov 2026, seen on production: after New landing page > Save the card kept "0 of 5 used" and
// "Bring posts over from WordPress" stayed hidden until the page was reloaded).
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/arion-landing-list.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyLandingChange, reconcileReload } from "../src/arion/sites/landingList.ts";

const state = (landings) => ({ landings, posts: [], terms: [], landingLimit: 5 });
const insights = { landingId: "AAAA-1", name: "Insights", slug: "insights", kind: "blog", intro: null, look: null, posts: 0 };
const used = (s) => `${s.landings.length} of ${s.landingLimit} used`;

test("a new landing page counts on the card at once", () => {
  const s = applyLandingChange(state([]), { saved: insights });
  assert.equal(used(s), "1 of 5 used");
  assert.equal(s.landings[0].slug, "insights");
});

test("a reload that was made before the save was visible does not take the page back off the card", () => {
  const s = reconcileReload(state([]), { saved: insights });
  assert.equal(used(s), "1 of 5 used");
});

test("a reload that already has the page does not list it twice (ids compare without case)", () => {
  const s = reconcileReload(state([{ ...insights, landingId: "aaaa-1", posts: 3 }]), { saved: insights });
  assert.equal(used(s), "1 of 5 used");
  assert.equal(s.landings[0].posts, 3, "the server's post count wins");
});

test("an edit changes the row and keeps its post count; a delete takes the row off", () => {
  const edited = applyLandingChange(state([{ ...insights, posts: 4 }]), { saved: { ...insights, name: "News", slug: "news" } });
  assert.equal(edited.landings.length, 1);
  assert.deepEqual([edited.landings[0].name, edited.landings[0].posts], ["News", 4]);
  assert.equal(used(applyLandingChange(edited, { deleted: "aaaa-1" })), "0 of 5 used");
  assert.equal(used(reconcileReload(state([{ ...insights }]), { deleted: "AAAA-1" })), "0 of 5 used", "a stale reload does not bring a deleted page back");
});

test("no change, or no state yet, is left alone", () => {
  const s = state([insights]);
  assert.equal(applyLandingChange(s, null), s);
  assert.equal(applyLandingChange(null, { saved: insights }), null);
});

test("the hub applies the save's answer before it reloads, and the reload reconciles", () => {
  const hub = fs.readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
  assert.match(hub, /setData\(\(d\) => applyLandingChange\(d, change\)\)/);
  assert.match(hub, /setData\(reconcileReload\(await ops\.postsState\(siteId\), keep\)\)/);
  assert.match(hub, /onClose=\{\(msg, change\) => \{ setLandingModal\(null\); if \(msg\) setNote\(msg\); landingChanged\(change \?\? null\); \}\}/);
  assert.match(hub, /\{ deleted: landing\.landingId \}/);
});
