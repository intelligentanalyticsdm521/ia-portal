// test/arion-staging-one-click.test.mjs - Website > Staging > Create staging does
// it all in one click for a static website (12 Nov 2026): the copy, the
// address, the host and HTTPS (arion-api answers each step), then the first
// staging publish, then the address with Preview and Copy link. A failed step
// says so and Retry carries on. A Website Studio website that publishes to
// WordPress gets the same static staging; one built inside WordPress gets none.
//
//   EXECUTED (pure, stubbed API): src/arion/sites/stagingSetup.ts.
//   DRAWN (react-dom/server, bundled with esbuild): StagingSteps, StagingAddress.
//   SOURCE-PINNED: WebsiteStaging.tsx runs the setup with the real calls.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { runStagingSetup, publishStep, startingSteps, SETUP_LABELS } from "../src/arion/sites/stagingSetup.ts";
import { SiteOpsError } from "../src/arion/sites/siteOpsApi.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const HOST = { kind: "static", ready: true, address: "staging.acme.com", url: "https://staging.acme.com/", note: null };
const serverSteps = (https = "done") => [
  { key: "copy", label: "Copy your website into staging", status: "done", text: "Your website was copied into staging." },
  { key: "address", label: "Make the staging address", status: "done", text: "Made staging.acme.com on your hosting." },
  { key: "host", label: "Connect staging to your hosting", status: "done", text: "Staging publishes to its own folder." },
  { key: "https", label: "Turn on HTTPS", status: https, text: https === "done" ? "HTTPS is on." : "HTTPS is not on yet: An installation is already running. Press Retry." },
];
const created = (o = {}) => ({ exists: true, createdAt: "2026-11-12T10:00:00Z", production: null, staging: null, outOfSync: false, same: true, host: HOST, steps: serverSteps(), retry: false, ...o });
const PUBLISHED = { releaseId: "R1", version: 1, env: "staging", kind: "sftp", status: "live", files: 4, bytes: 100, uploaded: 4, removed: 0, unchanged: 0, url: "https://staging.acme.com/" };

test("one click: every step done, the first staging version published, the address to share", async () => {
  const seen = [];
  let published = 0;
  const out = await runStagingSetup({ create: async () => created(), publish: async () => { published += 1; return PUBLISHED; }, onSteps: (s) => seen.push(s) });
  assert.equal(out.ok, true);
  assert.equal(published, 1);
  assert.deepEqual(out.steps.map((s) => [s.key, s.status]), [["copy", "done"], ["address", "done"], ["host", "done"], ["https", "done"], ["publish", "done"], ["share", "done"]]);
  assert.equal(out.url, "https://staging.acme.com/");
  assert.equal(out.address, "staging.acme.com");
  assert.equal(out.retry, null);
  assert.match(out.steps.find((s) => s.key === "publish").text, /Version 1 is on staging/);
  assert.match(out.steps.find((s) => s.key === "publish").text, /Search engines are told not to list it/);
  // Progress: the first view has the copy working and the rest waiting; publish showed working before done.
  assert.deepEqual(seen[0].map((s) => s.status), ["working", "waiting", "waiting", "waiting", "waiting", "waiting"]);
  assert.ok(seen.some((v) => v.find((s) => s.key === "publish").status === "working"));
});

test("the address cannot be made: the server's steps and words are shown, nothing is published, Retry runs the setup again", async () => {
  let published = 0;
  const body = { error: { code: "SUBDOMAIN_NOT_MADE", message: "Hostinger did not make staging.acme.com: The subdomain limit of this plan is reached. Nothing was made.", steps: [
    { key: "copy", label: "Copy", status: "done", text: "Your website was copied into staging. It becomes your staging once its address is made." },
    { key: "address", label: "Address", status: "failed", text: "Hostinger did not make staging.acme.com: The subdomain limit of this plan is reached. Nothing was made." },
    { key: "host", label: "Host", status: "not_started", text: "" },
    { key: "https", label: "HTTPS", status: "not_started", text: "" },
  ], made: [] } };
  const out = await runStagingSetup({ create: async () => { throw new SiteOpsError(body.error.message, 502, "SUBDOMAIN_NOT_MADE", body); }, publish: async () => { published += 1; return PUBLISHED; } });
  assert.equal(out.ok, false);
  assert.equal(published, 0);
  assert.equal(out.retry, "create");
  assert.match(out.error, /subdomain limit/);
  assert.deepEqual(out.steps.map((s) => [s.key, s.status]), [["copy", "done"], ["address", "failed"], ["host", "not_started"], ["https", "not_started"], ["publish", "not_started"], ["share", "not_started"]]);
  assert.equal(out.steps[0].label, SETUP_LABELS.copy, "our labels, the server's words");
});

test("a plain failure with no steps (the network): the copy step says it, Retry runs the setup again", async () => {
  const out = await runStagingSetup({ create: async () => { throw new SiteOpsError("ARION could not be reached. Try again.", 0, "network", null); }, publish: async () => PUBLISHED });
  assert.equal(out.steps[0].status, "failed");
  assert.match(out.steps[0].text, /could not be reached/);
  assert.equal(out.retry, "create");
});

test("the first publish fails: staging is set up, the error says where, Retry publishes only", async () => {
  const out = await runStagingSetup({ create: async () => created(), publish: async () => { throw new Error("The website could not be published: connection refused"); } });
  assert.equal(out.ok, false);
  assert.equal(out.retry, "publish");
  assert.match(out.error, /Staging is set up at staging\.acme\.com, but its first version did not publish: The website could not be published/);
  assert.deepEqual(out.steps.slice(4).map((s) => [s.key, s.status]), [["publish", "failed"], ["share", "not_started"]]);
  // Retry: only the publish runs; the setup is not asked again.
  let asked = 0;
  const again = await publishStep(out.steps, out.created, { create: async () => { asked += 1; return created(); }, publish: async () => PUBLISHED });
  assert.equal(asked, 0);
  assert.equal(again.ok, true);
  assert.equal(again.steps.find((s) => s.key === "share").status, "done");
});

test("HTTPS did not turn on: the address still works, so it is published; Retry asks for HTTPS again", async () => {
  let published = 0;
  const out = await runStagingSetup({ create: async () => created({ steps: serverSteps("failed"), retry: true }), publish: async () => { published += 1; return PUBLISHED; } });
  assert.equal(published, 1);
  assert.equal(out.ok, true);
  assert.equal(out.httpsPending, true);
  assert.equal(out.retry, "create");
  assert.equal(out.steps.find((s) => s.key === "https").status, "failed");
});

test("a Website Studio website that publishes to WordPress: the same six steps, its staging published as a static preview", async () => {
  let published = 0;
  const out = await runStagingSetup({
    create: async () => created({ host: { ...HOST, kind: "wordpress" } }),
    publish: async () => { published += 1; return { ...PUBLISHED, kind: "sftp" }; },
  });
  assert.equal(published, 1);
  assert.equal(out.ok, true);
  assert.equal(out.url, "https://staging.acme.com/");
  assert.deepEqual(out.steps.map((s) => s.status), ["done", "done", "done", "done", "done", "done"]);
});

test("a website built inside WordPress (not in Website Studio): arion-api's words on the copy step, nothing else runs", async () => {
  const words = "Staging is for websites built in Website Studio. This website is not built there yet, so it has no staging. Build or save it in Website Studio first (Website, Pages); staging starts as a copy of it.";
  let published = 0;
  const out = await runStagingSetup({ create: async () => { throw new SiteOpsError(words, 409, "NO_PRODUCTION_DESIGN", { error: { code: "NO_PRODUCTION_DESIGN", message: words } }); }, publish: async () => { published += 1; return PUBLISHED; } });
  assert.equal(published, 0);
  assert.equal(out.steps[0].status, "failed");
  assert.equal(out.steps[0].text, words);
});

test("the six steps, in order, in plain words", () => {
  assert.deepEqual(startingSteps().map((s) => s.label), [
    "Copy your website into staging", "Make the staging address", "Connect staging to your hosting",
    "Turn on HTTPS", "Publish the first staging version", "Preview it and share the link",
  ]);
});

/* -- the draw ----------------------------------------------------------------------- */

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      export { StagingSteps, StagingAddress } from "./src/arion/sites/StagingSetupView.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(C, props));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
});
const mod = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString("base64")}`);

test("drawn: each step with its progress and words; a failed step in red", async () => {
  const out = await runStagingSetup({ create: async () => created({ steps: serverSteps("failed") }), publish: async () => PUBLISHED });
  const html = mod.render(mod.StagingSteps, { steps: out.steps });
  for (const label of Object.values(SETUP_LABELS)) assert.ok(html.includes(label), label);
  assert.match(html, /data-testid="staging-step-https" data-status="failed"/);
  assert.match(html, /Did not work/);
  assert.match(html, /An installation is already running/);
  assert.match(html, /data-testid="staging-step-share" data-status="done"/);
});

test("drawn: the staging address with Preview (a new tab) and Copy link", () => {
  const html = mod.render(mod.StagingAddress, { address: "staging.acme.com", url: "https://staging.acme.com/" });
  assert.match(html, /staging\.acme\.com/);
  assert.match(html, /<a[^>]*data-testid="staging-preview"[^>]*href="https:\/\/staging\.acme\.com\/"[^>]*target="_blank"[^>]*rel="noreferrer"[^>]*>Preview<\/a>/);
  assert.match(html, /data-testid="staging-copy-link"[^>]*>Copy link<\/button>/);
  assert.match(html, /search engines are told not to list it/);
  assert.doesNotMatch(html, /HTTPS is not on yet/);
  assert.match(mod.render(mod.StagingAddress, { address: "staging.acme.com", url: "https://staging.acme.com/", httpsPending: true }), /HTTPS is not on yet/);
});

/* -- the page --------------------------------------------------------------------- */

test("Website > Staging runs the one click with the real calls, and offers it to any staging that has no address", () => {
  const page = read("src/arion/pages/website/WebsiteStaging.tsx");
  assert.match(page, /runStagingSetup\(\{ create: \(\) => ops\.stagingCreate\(activeSiteId\), publish: publishStaging/);
  assert.match(page, /ops\.publish\(activeSiteId, 'staging', await withLocalMedia\(files\), 'First staging version'\)/);
  assert.match(page, /accountDesign\(ops, business, activeSiteId, 'staging'\)/, "staging's own copy on the account is published");
  assert.match(page, /originFor\(ops, activeSiteId, 'staging'\)/);
  assert.match(page, /status\.host && !status\.host\.ready \?[\s\S]*data-testid="setup-staging-address"[\s\S]*onClick=\{create\}/, "static and WordPress alike");
  assert.match(page, /!status\.exists && !status\.production \?[\s\S]*data-testid="staging-studio-only"[\s\S]*Staging is for websites built in Website Studio/, "no Create staging for a website not built in Website Studio");
  assert.doesNotMatch(page, /wordpressNote|staging-wordpress-note/);
  assert.match(page, /<StagingAddress address=\{status\.host\.address\} url=\{status\.host\.url\}/);
  assert.match(page, /outcome\.retry === 'publish' \? retryPublish : create/);
  const api = read("src/arion/sites/siteOpsApi.ts");
  assert.match(api, /staging\/create`, \{ method: 'POST', timeoutMs: 120_000 \}/, "the one click waits for Hostinger");
});

test("the words a person reads: no em dash, never tenant or credits, American spelling", () => {
  for (const f of ["src/arion/sites/stagingSetup.ts", "src/arion/sites/StagingSetupView.tsx", "src/arion/pages/website/WebsiteStaging.tsx"]) {
    const src = read(f);
    const code = src.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    assert.doesNotMatch(src, /—/, `${f}: no em dash`);
    assert.doesNotMatch(code, /\btenant\b|\bcredits?\b/i, `${f}: words`);
    assert.doesNotMatch(code, /colour|favourite|organis|licence|cancelled/i, `${f}: American spelling`);
  }
});
