import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const stella = readFileSync("src/pages/stella/StellaShell.tsx", "utf8");
const win = readFileSync("src/components/spark/SparkCampaignWindow.tsx", "utf8");

test("D-STELLA-RECORD-MENU-OFF-SCREEN: Record menu anchors left on a phone, right otherwise", () => {
  const fn = stella.slice(stella.indexOf("function RecordSplitButton"));
  assert.match(fn, /const \{ isPhone \} = useBreakpoint\(\);/);
  assert.match(fn, /\.\.\.\(isPhone \? \{ left: 0 \} : \{ right: 0 \}\)/);
  assert.doesNotMatch(fn, /^\s*right: 0,\s*$/m);
});

test("D-CAMPAIGN-WINDOW-NO-PADDING: campaign window body is wrapped in a padded div", () => {
  assert.match(win, /<div className="p-4 sm:p-5" data-campaign-window-body>/);
  const open = win.indexOf("data-campaign-window-body");
  const close = win.indexOf("</IadmModal>");
  assert.ok(open > 0 && close > open);
  assert.match(win.slice(open, close), /<\/div>\s*$/);
  assert.ok(win.slice(open, close).includes("{error && "), "error note sits inside the padded body");
});
