// test/get-started-persist.test.mjs - Home's "Get started" stays gone.
//
// Brandon (owner), 13 Nov 2026: "I still have all that get started things. It's
// on prod too even when I've dismissed them or completed them they seem to
// always come back".
//
// The causes, each pinned below:
//   1. Every step's tick was re-guessed from a live probe on each load and a
//      failed probe meant "not done": a cold start un-ticked finished steps.
//      -> a step seen done ONCE is remembered on the server (stepsToRemember)
//         and stays done (applyDoneSteps).
//   2. ARION asked /arion/overview with no siteId, which answers for the OLDEST
//      site only. -> every site is asked; any site that has it counts.
//   3. The list had no way to leave, and the next-step strip's X was a
//      sessionStorage note ("Dismiss for this session"). -> per person per
//      business switches on the server (core.user_preference via platform-api),
//      with a way back in Settings > Tutorials.
//
// MUTATION CHECKS (each turns this file red):
//   - applyDoneSteps ignores doneSteps                 -> "a step finished before stays done"
//   - stepsToRemember never returns a list             -> "a step seen done once is remembered"
//   - getStartedVisible ignores `hidden`               -> "hidden for this business means gone"
//   - arionDoneAcrossSites reads only the first site   -> "any site counts"
//   - the strip goes back to sessionStorage            -> "the strip's X is not a browser note"
//   - the business cache drops the business id         -> "one business's answer never answers another's"
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  applyDoneSteps,
  arionDoneAcrossSites,
  getStartedVisible,
  stepsToRemember,
  withStepDone,
} from "../src/components/command/getStartedModel.ts";
import {
  BUSINESS_PREFERENCE_DEFAULTS,
  BUSINESS_PREFERENCE_KEYS,
  PREFERENCE_KEYS,
  readBusinessPreferenceCache,
  resolveBusinessPreference,
  sanitiseBusinessPreferences,
  writeBusinessPreferenceCache,
} from "../src/lib/userPreferences.ts";

const SRC = path.join(process.cwd(), "src");
const readSrc = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");
const withoutComments = (src) => src
  .replace(/https?:\/\/\S*/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/(^|[^:])\/\/.*$/gm, "$1");

const step = (key, completed) => ({
  key, product: key.startsWith("arion") ? "ARION" : key.startsWith("spark") ? "SPARK" : "OLIVER",
  label: key, description: "", route: "/app", completed,
});

function fakeStore(seed = {}) {
  const map = new Map(Object.entries(seed));
  return { map, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); } };
}

describe("a finished step stays finished", () => {
  test("a step finished before stays done when today's probe fails", () => {
    // The ARION probe failed (cold start): all three come back "not done".
    const probed = [step("arion.ga4", false), step("arion.gsc", false), step("arion.serviceArea", false), step("spark.contacts", true)];
    const shown = applyDoneSteps(probed, ["arion.ga4", "arion.gsc", "arion.serviceArea"]);
    assert.deepEqual(shown.filter((s) => !s.completed).map((s) => s.key), [],
      "the three ARION steps were done before; a failed probe must not bring them back");
  });

  test("a step seen done once is remembered, and only new ones are written", () => {
    const probed = [step("arion.ga4", true), step("arion.gsc", false), step("spark.contacts", true)];
    assert.deepEqual(stepsToRemember(probed, ["spark.contacts"]), ["spark.contacts", "arion.ga4"]);
    assert.equal(stepsToRemember(probed, ["spark.contacts", "arion.ga4"]), null,
      "nothing new seen -> nothing written (no save on every load)");
    assert.equal(stepsToRemember([step("arion.gsc", false)], []), null);
  });

  test("Done on a step adds it once", () => {
    assert.deepEqual(withStepDone(["a"], "b"), ["a", "b"]);
    assert.deepEqual(withStepDone(["a", "b"], "b"), ["a", "b"]);
    assert.deepEqual(withStepDone(undefined, "a"), ["a"]);
  });
});

describe("when the list is on screen", () => {
  const open = [step("arion.ga4", false), step("spark.contacts", true)];
  test("hidden for this business means gone", () => {
    assert.equal(getStartedVisible({ known: true, hidden: true, steps: open }), false);
    assert.equal(getStartedVisible({ known: true, hidden: false, steps: open }), true);
  });
  test("it waits for this person's answer, so a hidden list never flashes back", () => {
    assert.equal(getStartedVisible({ known: false, hidden: false, steps: open }), false);
  });
  test("nothing left -> nothing shown", () => {
    assert.equal(getStartedVisible({ known: true, hidden: false, steps: applyDoneSteps(open, ["arion.ga4"]) }), false);
    assert.equal(getStartedVisible({ known: true, hidden: false, steps: [] }), false);
  });
});

describe("ARION: any site counts", () => {
  test("GA4 on the second site ticks Connect Google Analytics 4", () => {
    const oldest = { integrations: { googleAnalytics: false, googleSearchConsole: false }, serviceArea: null };
    const current = { integrations: { googleAnalytics: true, googleSearchConsole: true }, serviceArea: { city: "Des Moines" } };
    assert.deepEqual(arionDoneAcrossSites([oldest, current]), { ga4: true, gsc: true, gbp: false, serviceArea: true });
  });
  test("a failed site read is not a site", () => {
    assert.deepEqual(arionDoneAcrossSites([null, undefined]), { ga4: false, gsc: false, gbp: false, serviceArea: false });
    assert.equal(arionDoneAcrossSites([{ serviceArea: { state: "Iowa" } }]).serviceArea, true);
  });
});

describe("the switches: per person, per business, on the server", () => {
  test("the business keys, apart from the person-wide ones", () => {
    assert.deepEqual([...BUSINESS_PREFERENCE_KEYS].sort(),
      ["home.getStarted.doneSteps", "home.getStarted.hidden", "home.nextStepStrip.hidden", "notifications.insightsUpdates"]);
    for (const k of BUSINESS_PREFERENCE_KEYS) assert.ok(!PREFERENCE_KEYS.includes(k));
    assert.equal(BUSINESS_PREFERENCE_DEFAULTS["home.getStarted.hidden"], false, "shown until the person hides it");
  });

  test("the server's answer wins; the cache stands in; then the default", () => {
    assert.equal(resolveBusinessPreference("home.getStarted.hidden", { "home.getStarted.hidden": false }, { "home.getStarted.hidden": true }), false);
    assert.equal(resolveBusinessPreference("home.getStarted.hidden", {}, { "home.getStarted.hidden": true }), true);
    assert.equal(resolveBusinessPreference("home.getStarted.hidden", null, null), false);
    assert.deepEqual(resolveBusinessPreference("home.getStarted.doneSteps", null, null), []);
  });

  test("rubbish from the server or the cache is dropped", () => {
    assert.deepEqual(sanitiseBusinessPreferences({
      "home.getStarted.hidden": "yes",
      "home.getStarted.doneSteps": ["arion.ga4", 7, "<x>", "arion.ga4"],
      "home.unknown": true,
    }), { "home.getStarted.doneSteps": ["arion.ga4"] });
  });

  test("one business's answer never answers another's", () => {
    const store = fakeStore();
    writeBusinessPreferenceCache("AAAA-1", { "home.getStarted.hidden": true }, store);
    assert.deepEqual(readBusinessPreferenceCache("aaaa-1", store), { "home.getStarted.hidden": true });
    assert.deepEqual(readBusinessPreferenceCache("bbbb-2", store), {},
      "hiding Get started for one business must not hide it for the next");
    assert.deepEqual(readBusinessPreferenceCache(null, store), {});
  });

  test("the save goes to /me/preferences with the business as x-tenant-key, and a refusal throws", () => {
    const lib = withoutComments(readSrc("lib/userPreferences.ts"));
    assert.match(lib, /export async function putBusinessPreference/);
    assert.match(lib, /\/me\/preferences\/\$\{encodeURIComponent\(params\.key\)\}/);
    assert.match(lib, /"x-tenant-key": tenantId/);
    assert.match(lib, /if \(!res\.ok\) \{[\s\S]{0,300}throw new Error\(message\)/);
  });
});

describe("the screens use them", () => {
  test("Get started reads both keys from the server and remembers what it saw done", () => {
    const card = withoutComments(readSrc("components/command/GetStartedCard.tsx"));
    assert.match(card, /useBusinessPreference\("home\.getStarted\.hidden"\)/);
    assert.match(card, /useBusinessPreference\("home\.getStarted\.doneSteps"\)/);
    assert.match(card, /applyDoneSteps\(probed, doneSteps\)/);
    assert.match(card, /stepsToRemember\(probed, doneSteps\)/);
    assert.match(card, /getStartedVisible\(/);
    assert.match(card, /hiddenPref\.set\(true\)/, "the X hides the list for this business");
    assert.match(card, /donePref\.set\(withStepDone\(doneSteps, key\)\)/, "Done ticks one step");
    assert.ok(!/localStorage|sessionStorage/.test(card), "no browser note decides what is shown");
  });

  test("every step has a stable key, and ARION asks every site", () => {
    const card = withoutComments(readSrc("components/command/GetStartedCard.tsx"));
    const pushes = card.match(/next\.push\(\{[^\n]*/g) || [];
    assert.ok(pushes.length >= 11);
    for (const p of pushes) assert.match(p, /next\.push\(\{ key: "[a-z]+\.[A-Za-z0-9]+", product:/, p.slice(0, 80));
    assert.match(card, /listArionSites\(call\)/);
    assert.match(card, /arionDoneAcrossSites\(overviews\)/);
    assert.ok(!/\/arion\/overview`/.test(card), "not the oldest-site-only overview");
  });

  test("the strip's X is not a browser note", () => {
    const panel = withoutComments(readSrc("components/walkthroughs/WalkthroughPanel.tsx"));
    assert.ok(!/sessionStorage/.test(panel), "a sessionStorage note is gone with the tab - that is the bug");
    assert.match(panel, /useBusinessPreference\("home\.nextStepStrip\.hidden"\)/);
    assert.match(panel, /stripPref\.set\(true\)/);
    assert.match(panel, /!stripPref\.known \|\| stripPref\.value/);
    assert.ok(!/Dismiss for this session/.test(panel));
  });

  test("Settings > Tutorials brings each back", () => {
    const page = withoutComments(readSrc("pages/settings/SettingsTutorialsPage.tsx"));
    assert.match(page, /prefKey="home\.getStarted\.hidden"/);
    assert.match(page, /prefKey="home\.nextStepStrip\.hidden"/);
    assert.match(page, /useBusinessPreference\(prefKey\)/);
    assert.match(page, /await set\(shown\)/, "ON means shown: turning it on writes hidden=false");
  });

  test("the How To says how", () => {
    const howto = readSrc("help/howto/find-your-way-around.ts");
    assert.match(howto, /Press Done beside a step/);
    assert.match(howto, /turn on Get started on Home/);
  });
});

describe("the Portal and platform-api agree on the business keys", () => {
  test("same keys, same defaults", () => {
    const candidates = ["gs2-platform", "ic-platform", "platform-api"]
      .map((d) => path.join(process.cwd(), "..", d, "lib", "userPreferences.js"))
      .filter((f) => existsSync(f))
      .map((f) => ({ f, src: readFileSync(f, "utf8") }))
      .filter(({ src }) => /BUSINESS_PREFERENCE_DEFAULTS/.test(src));
    if (!candidates.length) return; // asserted by platform-api's own suite
    const { src } = candidates[0];
    for (const key of BUSINESS_PREFERENCE_KEYS) {
      assert.ok(src.includes(`"${key}"`), `platform-api does not know ${key}: the save would be refused`);
    }
  });
});
