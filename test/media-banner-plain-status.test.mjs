// test/media-banner-plain-status.test.mjs - Website > Media's yellow banner never shows a raw status
// ("not_installed", "token_invalid"): every status gets one plain sentence (what it means, what to do).
// MUTATION-TESTED: put the raw status back in the banner -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pluginStatusWords } from "../src/arion/pluginStatusWords.ts";

const page = readFileSync(new URL("../src/arion/pages/website/PerformanceImages.tsx", import.meta.url), "utf8");

test("every status reads as plain words with a next step", () => {
  for (const s of ["not_installed", "disconnected", "token_invalid", "unreachable", "timeout", "error", "unknown", undefined, ""]) {
    const w = pluginStatusWords(s);
    assert.ok(!/[a-z]+_[a-z]+/.test(w), `${s}: no raw status in "${w}"`);
    assert.ok(/tell us|try again/i.test(w), `${s}: says what to do`);
  }
  assert.match(pluginStatusWords("not_installed"), /not on your website yet/);
});

test("the Media banner uses the words, not the raw status", () => {
  assert.ok(page.includes("pluginStatusWords(pluginStatus)"));
  assert.ok(!/Status: <code>/.test(page), "no 'Status: <code>' raw line");
});
