// test/phone-menu-closes-same-path.test.mjs — D-PHONE-MENU-STAYS-OPEN-SAME-PATH (29 Nov 2026).
//
// At 390 wide: Menu > Ledger & Reporting > Month end > Reconcile, picked while Month end > Close the month
// was open, changed the page under the sheet and left the Menu open over it. The sheet closed only when the
// PATH changed; Month end's two rows (and Settings > IDA's rows) share one path and differ after the "?".
//
// MUTATION CHECK: the search effect removed -> this test RED.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const shell = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the phone Menu closes when the address changes after the '?', as it does on a path change", () => {
  assert.match(shell, /useEffect\(\(\) => \{ (if \(!menuForTour\.current\) )?setMobileNavOpen\(false\); \}, \[location\.search\]\);/); // 29 Nov 2026: unless a Tour stop opened it (tablet menu row)
  assert.match(shell, /setMobileNavOpen\(false\);\n    setQuickAddOpen\(false\);\n    setReportsOpen\(false\);/, "the path rule is unchanged");
});
