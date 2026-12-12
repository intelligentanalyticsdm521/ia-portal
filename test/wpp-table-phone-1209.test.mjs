// 9 Dec 2026: on a phone the WordPress-style Posts/Pages table must scroll inside its own box (main clips x).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("phone: the wpp table scrolls sideways in its own box", () => {
  const css = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 640px\) \{ \.arion-page \.wpp-table \{ display: block; max-width: 100%; overflow-x: auto; \}/);
});

// Same click: New post on a phone was 393 px wide in a 309 px column (the Site picker's long option text set the
// grid column's min-content width), cutting off Site, Title and Save. Grid columns must be minmax(0, 1fr).
test("phone: New post form columns cannot grow past the screen", () => {
  const hub = readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
  const pick = readFileSync(new URL("../src/arion/sites/PostsSitePicker.tsx", import.meta.url), "utf8");
  assert.match(hub, /display: 'grid', gridTemplateColumns: 'minmax\(0, 1fr\)', gap: 12, maxWidth: 640/);
  assert.match(hub, /data-testid="post-setup-site" style=\{\{[^}]*gridTemplateColumns: 'minmax\(0, 1fr\)', minWidth: 0/);
  assert.match(pick, /gridTemplateColumns: 'minmax\(0, 1fr\)', minWidth: 0/);
  assert.match(pick, /width: '100%', minWidth: 0, maxWidth: '100%'/);
});
