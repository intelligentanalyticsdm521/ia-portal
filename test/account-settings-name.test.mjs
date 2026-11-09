// Brandon, 9 Nov 2026 walk, decision 4: "Switch to Account Settings". The account menu item and the
// page it opens are both called Account Settings (were "Your account & sign-in" / "Personal Settings").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../src/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|json)$/.test(f) ? [p] : [];
  });
}

test("the menu item and the page heading are Account Settings", () => {
  const menu = readFileSync(join(root, "components/AccountMenu.tsx"), "utf8");
  assert.match(menu, /to="\/app\/account"[^\n]*label="Account Settings"/);
  const page = readFileSync(join(root, "pages/settings/PersonalSettings.tsx"), "utf8");
  assert.match(page, /<h1 className="text-2xl font-semibold">Account Settings<\/h1>/);
});

test("the old names are gone from every screen, help topic, Tour and How To", () => {
  const left = files(root).filter((f) => /Your account & sign-in|>Personal Settings</.test(readFileSync(f, "utf8")));
  assert.deepEqual(left, []);
});
