// test/push-topics.test.mjs - Runs itself (approved 9 Nov 2026): what reaches my phone.
//
// The approved mockup (knowledge-base/walks/MOCKUP_RUNS_ITSELF_NOTIFICATIONS_2026-11-09.html,
// third phone) is the spec for these words: five switches with exact labels, two of
// them off until the person turns them on, and a "Send a test notification" button.
//
//   1. src/lib/pushTopics.ts is driven directly: labels, order, defaults, the merge
//      with the server's answer, and every line the screen says after a save or a test.
//   2. The Notifications tab (src/pages/settings/PersonalSettings.tsx) is read as
//      SOURCE for the shapes that matter and that a later edit could quietly break:
//      the switches come from the one list, each press saves through
//      PUT /me/push/topics, a failed save puts the switch back, and the this-device
//      switch is still there.
//
// MUTATION CHECKS (run by hand when this was written): flip a default, rename a label,
// drop the revert in toggleTopic, or point Send a test notification at another route;
// each turns a test here red.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PUSH_TOPIC_ROWS,
  defaultTopics,
  deviceWord,
  mergeTopics,
  savedMessage,
  testResultMessage,
} from "../src/lib/pushTopics.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/* ------------------------------------------------------------------ */
/*  1. The list                                                        */
/* ------------------------------------------------------------------ */

test("the five switches carry the mockup's labels, in its order", () => {
  assert.deepEqual(
    PUSH_TOPIC_ROWS.map((r) => r.label),
    [
      "Posts ready for my OK",
      "Expenses that need a category",
      "My weekly report (Monday 6:00 am)",
      "New Google reviews",
      "Anything else that waits for me",
    ],
  );
});

test("the topic keys and defaults equal platform-api's (lib/pushTopics.js TOPIC_DEFAULTS)", () => {
  // The same literal is pinned in platform-api test/push-topics.test.js. A key that
  // differs between the two is a switch that saves to nothing.
  assert.deepEqual(defaultTopics(), {
    posts: true,
    expenses: true,
    weekly_report: true,
    google_reviews: false,
    other: false,
  });
  assert.deepEqual(
    PUSH_TOPIC_ROWS.map((r) => r.key),
    ["posts", "expenses", "weekly_report", "google_reviews", "other"],
  );
});

test("mergeTopics lays the server's answer over the defaults and ignores anything else", () => {
  assert.deepEqual(mergeTopics(null), defaultTopics(), "no answer: every switch at its default");
  const t = mergeTopics({ posts: false, google_reviews: true, retired: true, expenses: "yes" });
  assert.equal(t.posts, false);
  assert.equal(t.google_reviews, true);
  assert.equal(t.expenses, true, "a value that is not true/false leaves the default");
  assert.equal("retired" in t, false);
});

test("a save says so, in plain words", () => {
  assert.equal(savedMessage("posts", false), "Saved. Posts ready for my OK is off.");
  assert.equal(savedMessage("google_reviews", true), "Saved. New Google reviews is on.");
});

test("the mockup's 'This phone' on a phone; a computer is a device", () => {
  assert.equal(deviceWord(true), "phone");
  assert.equal(deviceWord(false), "device");
});

test("Send a test notification: every answer has a plain line, and only a delivery is a success", () => {
  assert.deepEqual(testResultMessage({ sent: 1, removed: 0, failed: 0, total: 1 }), {
    ok: true,
    text: "Test notification sent to 1 device. It should appear in a few seconds.",
  });
  assert.equal(testResultMessage({ sent: 2, removed: 0, failed: 0, total: 2 }).text,
    "Test notification sent to 2 devices. It should appear in a few seconds.");
  const none = testResultMessage({ sent: 0, removed: 0, failed: 0, total: 0 });
  assert.equal(none.ok, false, "nothing was sent: never shown as a success");
  assert.match(none.text, /No device of yours is set up for notifications yet/);
  const dead = testResultMessage({ sent: 0, removed: 1, failed: 0, total: 1 });
  assert.equal(dead.ok, false);
  assert.match(dead.text, /could not reach your device/);
});

test("no em dashes and never 'tenant' or 'credits' in anything this list says", () => {
  const words = [
    ...PUSH_TOPIC_ROWS.map((r) => r.label),
    savedMessage("posts", true),
    testResultMessage({ sent: 1, removed: 0, failed: 0, total: 1 }).text,
    testResultMessage({ sent: 0, removed: 0, failed: 0, total: 0 }).text,
    testResultMessage({ sent: 0, removed: 0, failed: 1, total: 1 }).text,
  ].join(" ");
  assert.equal(words.includes("—"), false);
  assert.doesNotMatch(words, /tenant|credits/i);
});

/* ------------------------------------------------------------------ */
/*  2. The Notifications tab, read as source                           */
/* ------------------------------------------------------------------ */

const TAB = "src/pages/settings/PersonalSettings.tsx";
const tabSrc = () => {
  const s = read(TAB);
  const start = s.indexOf("function NotificationsTab()");
  const end = s.indexOf("function SignInTab()");
  assert.ok(start > 0 && end > start, "NotificationsTab is still in PersonalSettings.tsx");
  return s.slice(start, end);
};

test("the switches are drawn from the one list, each a real switch named by its label", () => {
  const src = tabSrc();
  assert.match(src, /PUSH_TOPIC_ROWS\.map\(\(row\) =>/);
  assert.match(src, /role="switch"\s+aria-checked=\{on\}\s+aria-label=\{row\.label\}/);
  assert.match(src, /onClick=\{\(\) => void toggleTopic\(row\.key\)\}/);
});

test("a press saves at once through PUT /me/push/topics and says so; a failed save puts the switch back", () => {
  const src = tabSrc();
  const fn = src.slice(src.indexOf("const toggleTopic"), src.indexOf("const sendTest"));
  assert.match(fn, /await setPushTopic\(\{ \.\.\.p, topic: key, on: next \}\)/);
  assert.match(fn, /setToast\(savedMessage\(key, out\.on\)\)/);
  assert.match(fn, /catch \(e\) \{\s+setTopics\(\(t\) => \(\{ \.\.\.t, \[key\]: !next \}\)\);/, "the switch goes back on a failed save");
  assert.match(fn, /setErrMsg\('Not saved: '/);

  const api = read("src/lib/platformApi.ts");
  assert.match(api, /`\/me\/push\/topics\/\$\{encodeURIComponent\(params\.topic\)\}`,\s+\{ method: 'PUT', body: \{ on: params\.on \} \}/);
  assert.match(api, /'\/me\/push\/topics'\)/);
});

test("the switches are read from the platform on load, never remembered in the browser", () => {
  const src = tabSrc();
  assert.match(src, /getPushTopics\(p\)/);
  assert.match(src, /setTopics\(mergeTopics\(chosen\.topics\)\)/);
  assert.doesNotMatch(src, /localStorage/);
});

test("Send a test notification is the mockup's button and calls POST /me/push/test", () => {
  const src = tabSrc();
  assert.match(src, /'Send a test notification'/);
  assert.match(src, /onClick=\{\(\) => void sendTest\(\)\}/);
  assert.match(src, /const summary = await sendTestPush\(p\);\s+setTestNote\(testResultMessage\(summary\)\);/);
  assert.match(read("src/lib/platformApi.ts"), /'\/me\/push\/test',\s+\{ method: 'POST', body: \{\} \}/);
});

test("the this-device switch is kept, and the card is 'This phone' on a phone", () => {
  const src = tabSrc();
  assert.match(src, /aria-checked=\{enabled\}/);
  assert.match(src, /enabled \? void turnOff\(\) : void turnOn\(\)/);
  assert.match(src, /\{isPhone \? 'This phone' : 'This device'\}/);
  assert.match(src, /Notifications are on for this \$\{thing\}\./);
  assert.match(src, /useBreakpoint\(\)/, "the phone layout uses the shared breakpoint hook");
});

test("the tab's own words have no em dash and never say tenant or credits", () => {
  // Only string literals and JSX text: comments may explain the code however they like.
  const code = tabSrc()
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  const words = (code.match(/'[^'\n]*'|`[^`]*`|>[^<>{}]+</g) || []).join("\n");
  assert.match(words, /Send a test notification/, "the words were found at all");
  assert.equal(words.includes("—"), false);
  assert.doesNotMatch(words, /\btenant\b|\bcredits\b/i);
});

/* ------------------------------------------------------------------ */
/*  3. Gate B: the How To "What reaches your phone", its Tour and      */
/*     Self Guided                                                      */
/* ------------------------------------------------------------------ */

import { topicById } from "../src/help/topics.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { NOTIFICATIONS_STEP } from "../src/journeys/content/accountPages.ts";

test("the How To is a Help topic whose Tour and Self Guided open the Notifications tab", () => {
  const t = topicById("what-reaches-your-phone");
  assert.ok(t, "the topic is in Help");
  assert.equal(t.group, "start");
  assert.equal(t.open.route, "/app/account?tab=notifications");
  assert.equal(t.tour[0], "settings.settings_notifications");
  assert.deepEqual(t.selfGuided, ["settings.settings_notifications"]);
  const settings = ALL_JOURNEYS.find((j) => j.product === "settings");
  const s = settings.steps.find((x) => x.id === "settings.settings_notifications");
  assert.ok(s, "the Settings walkthrough carries the step");
  assert.equal(s.route, "/app/account?tab=notifications");
  assert.ok(s.onPage.length >= 3 && s.doIt.length >= 3);
  const idx = JSON.parse(read("src/help/helpIndex.json"));
  assert.ok(idx.entries.some((e) => e.id === "topic:what-reaches-your-phone"), "the help index was rebuilt with the topic");
});

test("?tab=notifications opens the Notifications tab (the address the Tour and Open use)", () => {
  const page = read(TAB);
  assert.match(page, /const fromUrl = tabFromParam\(params\.get\('tab'\)\);/);
  assert.match(page, /useState<Tab>\(fromUrl \?\? 'Profile'\)/);
  assert.match(page, /return TABS\.find\(\(t\) => t\.toLowerCase\(\) === want\) \?\? null;/);
});

test("every hook the Tour and Self Guided point at is drawn by the Notifications tab", () => {
  const page = read(TAB);
  const missing = [];
  for (const stop of [...NOTIFICATIONS_STEP.onPage, ...NOTIFICATIONS_STEP.doIt]) {
    for (const m of stop.targetSelector.matchAll(/\[data-tour="([^"]+)"\]/g)) {
      if (!page.includes(`data-tour="${m[1]}"`)) missing.push(`${stop.title}: ${m[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("the practice only shows: every Self Guided step is Next, nothing is switched or sent", () => {
  assert.deepEqual(NOTIFICATIONS_STEP.doIt.map((d) => d.advance), ["next", "next", "next"]);
});

test("the How To says the screen's own words: the five labels, the test button, the test's words", () => {
  const t = topicById("what-reaches-your-phone");
  const text = t.sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
  for (const r of PUSH_TOPIC_ROWS) assert.ok(text.includes(r.label), `the How To names "${r.label}"`);
  assert.match(text, /Send a test notification/);
  assert.match(text, /Test notification/);
  assert.match(text, /Notifications are working on this device\./);
  assert.match(text, /Add to Home Screen/);
  assert.match(text, /Ledger & Reporting → Ledger → Inbox/);
  // 11 Nov 2026 (approved Settings > IDA): the role rows are in Settings > IDA.
  assert.match(text, /Settings \(the gear\) → IDA/);
});
