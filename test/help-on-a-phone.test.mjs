// test/help-on-a-phone.test.mjs - PBP-37 (page-by-page pre-walk item 37; decided 28 Nov 2026 from the
// phone Menu sheet): "A phone has no Help." The top bar at 390 wide has Search and the account menu only
// (the ? is hidden below tablet width), yet Account menu > Tutorials says "press Help (the ? at the top of
// every page)", so no Tour or Self Guided could be started on a phone.
//
// Decision: a Help row in the phone Menu opens the same Help.
//
//   1. the bus: openHelpMenu() calls the newest mounted Help menu, says false when none is there, and an
//      unmounted one stops answering
//   2. the phone Menu sheet has the row, it closes the sheet and opens Help, and it is a 48px tap target
//   3. the header's Help menu listens, and opens on the next tick (so the tap is not a click outside)
//   4. the two screens that say where Help is, and the How To, say where it is on a phone
//
// MUTATION-TESTED 28 Nov 2026: the onOpenHelpMenu effect taken out of GuidedTourLauncher -> 3 red; the row's
// onClick without openHelpMenu() -> 2 red; openHelpMenu() calling listeners[0] -> 1 red. Restored, green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onOpenHelpMenu, openHelpMenu, PHONE_HELP_ROW } from "../src/components/walkthroughs/helpMenuBus.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1. the bus: the newest Help menu opens; none mounted says false; unmounting stops it", () => {
  assert.equal(openHelpMenu(), false, "nothing mounted: nothing to open");
  const calls = [];
  const offA = onOpenHelpMenu(() => calls.push("a"));
  const offB = onOpenHelpMenu(() => calls.push("b"));
  assert.equal(openHelpMenu(), true);
  assert.deepEqual(calls, ["b"], "the newest mounted menu answers");
  offB();
  openHelpMenu();
  assert.deepEqual(calls, ["b", "a"]);
  offA();
  assert.equal(openHelpMenu(), false);
});

test("2. the phone Menu sheet has a Help row that closes the sheet and opens Help", () => {
  const shell = read("src/components/AppShell.tsx");
  const sheet = shell.slice(shell.indexOf("data-menu-sheet"), shell.indexOf('data-subnav-host="sheet"'));
  assert.ok(sheet.length > 0, "the phone Menu sheet is where it was");
  assert.match(sheet, /data-menu-help/, "the row is inside the phone Menu sheet");
  assert.match(sheet, /onClick=\{\(\) => \{ closeNav\(\); openHelpMenu\(\); \}\}/, "it closes the sheet and opens Help");
  assert.match(sheet, /min-h-\[48px\]/, "a 48px tap target (taps are at least 44)");
  assert.match(sheet, /PHONE_HELP_ROW\.label/);
  assert.equal(PHONE_HELP_ROW.label, "Help");
  assert.doesNotMatch(PHONE_HELP_ROW.hint, /—/);
});

test("3. the header's Help menu listens for it and opens on the next tick", () => {
  const launcher = read("src/components/GuidedTourLauncher.tsx");
  assert.match(launcher, /useEffect\(\(\) => onOpenHelpMenu\(\(\) => \{ window\.setTimeout\(\(\) => setOpen\(true\), 0\); \}\), \[\]\);/);
  // The panel is drawn whenever `open` is set, whatever the width: only the ? button is hidden on a phone.
  assert.match(launcher, /\{open && <HelpMenuDates /);
  assert.match(launcher, /className="hidden md:inline-flex/);
});

test("4. Tutorials, the Help page and the How To say where Help is on a phone", () => {
  for (const p of ["src/pages/settings/SettingsTutorialsPage.tsx", "src/pages/help/HelpPage.tsx"]) {
    assert.match(read(p), /press Help \(the \? at the top of every page; on a phone, Menu, then Help\)\./, p);
  }
  assert.match(read("src/help/howto/find-your-way-around.ts"), /On a phone the top bar has no \?: press Menu at the bottom, then Help at the top of the menu\. It opens the same Help\./);
});
