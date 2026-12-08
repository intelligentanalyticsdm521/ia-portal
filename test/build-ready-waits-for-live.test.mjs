// test/build-ready-waits-for-live.test.mjs - the website setup says Ready only
// once the website answers at its own address (Brandon, production walk 6 Nov
// 2026: "we need to make sure that we don't skip ahead. If the domain is not
// ready then we should have it be spinning until it is ready").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { siteAnswers, previewDoc } from "../src/arion/build/buildForm.ts";

test("an answer of any kind means the site is there; a failed request (no domain yet, no certificate) means wait", async () => {
  const asked = [];
  assert.equal(await siteAnswers("https://iagamelab.com/", async (u, o) => { asked.push([u, o.mode, o.cache]); return {}; }), true);
  assert.match(asked[0][0], /^https:\/\/iagamelab\.com\/\?ia_live_check=\d+$/);
  assert.equal(asked[0][1], "no-cors");
  assert.equal(asked[0][2], "no-store");
  assert.equal(await siteAnswers("https://iagamelab.com/", async () => { throw new TypeError("Failed to fetch"); }), false);
});

test("only a secure address counts", async () => {
  assert.equal(await siteAnswers("http://iagamelab.com/", async () => ({})), false);
  assert.equal(await siteAnswers("", async () => ({})), false);
});

test("the Ready screen shows the website as built at once, says the domain is going live, and switches to the live address when it answers", () => {
  const src = fs.readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");
  assert.match(src, /siteAnswers\(build\.previewUrl as string\)/);
  assert.match(src, /srcDoc=\{previewHtml\}/);
  assert.match(src, /live && where\s*\? <LiveFrame src=\{where\} \/>/);
  assert.match(src, /<iframe title="Your new website" src=\{src\}/);
  assert.match(src, /build-preview-fallback/);
  assert.match(src, /is going live: your website is on our servers/);
  assert.match(src, /where && live && <a className=\{btn\} href=\{where\}/, "See it full size only once the address answers");
});

test("the preview page carries its own stylesheets and scripts and opens links on the real address", () => {
  const files = {
    "index.html": '<!doctype html><html><head><title>T</title><link rel="stylesheet" href="assets/a.css"></head><body><a href="/about/">About</a><script src="assets/b.js" defer></script></body></html>',
    "assets/a.css": "body{color:red}",
    "assets/b.js": "window.x=1;",
  };
  const doc = previewDoc(files, "https://iagamelab.com/");
  assert.match(doc, /<style>body\{color:red\}<\/style>/);
  assert.match(doc, /<script>window\.x=1;<\/script>/);
  assert.match(doc, /<head><base href="https:\/\/iagamelab\.com\/" target="_blank">/);
  assert.doesNotMatch(doc, /assets\/a\.css|assets\/b\.js/);
  assert.equal(previewDoc({}, null), null);
});
