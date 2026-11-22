// test/scheduled-posts-switch.test.mjs - D-SCHEDULED-POSTS-OFF-NO-OWNER-SWITCH (22 Nov 2026).
// Brandon, 20 Nov 2026: "The posts and everything should be able to be scheduled, right? Do we not have a scheduler for
// posts?" ... "write all my blog posts for the month of december and then schedule them to be published."
//   - Website > Overview has a plain on/off line "Scheduled posts go live on their own: On" with one sentence.
//   - The post editor's words follow the switch: "Goes live on Tue 1 Dec at 9:00 AM" when it is on.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { goesLiveWords, goesLiveAt, scheduledLine, SCHEDULED_SENTENCE } from "../src/arion/sites/scheduledWords.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("goesLiveAt: weekday, day, month and the time", () => {
  assert.equal(goesLiveAt("2026-12-01T09:00:00-06:00", "America/Chicago"), "Tue 1 Dec at 9:00 AM");
  assert.equal(goesLiveAt("2026-12-24T17:05:00-06:00", "America/Chicago"), "Thu 24 Dec at 5:05 PM");
  assert.equal(goesLiveAt("2026-12-01T12:00:00-06:00", "America/Chicago"), "Tue 1 Dec at 12:00 PM");
  assert.equal(goesLiveAt(null), "");
});

test("a later post: on says when it goes live; off says what to press and where the switch is", () => {
  const on = goesLiveWords({ scheduled: true, live: false, publishedAt: "2026-12-01T09:00:00-06:00", timeZone: "America/Chicago" });
  assert.equal(on, "Goes live on Tue 1 Dec at 9:00 AM.");
  const off = goesLiveWords({ scheduled: false, live: false, publishedAt: "2026-12-01T09:00:00-06:00", timeZone: "America/Chicago" });
  assert.match(off, /Scheduled posts is off for this website/);
  assert.match(off, /the next time you publish/);
  assert.match(off, /Website > Overview/);
  assert.doesNotMatch(off, /Goes live on/);
});

test("a post that is already due: by itself in a minute or two with the switch on", () => {
  assert.match(goesLiveWords({ scheduled: true, live: true, publishedAt: null }), /by itself in a minute or two/);
  assert.match(goesLiveWords({ scheduled: false, live: true, publishedAt: null }), /the next time you publish \(the Publish bar above\)/);
});

test("the Overview line", () => {
  assert.equal(scheduledLine(true), "Scheduled posts go live on their own: On");
  assert.equal(scheduledLine(false), "Scheduled posts go live on their own: Off");
  assert.match(SCHEDULED_SENTENCE, /date/i);
  assert.ok(SCHEDULED_SENTENCE.split(". ").length <= 2, "one sentence of what it does");
  assert.doesNotMatch(`${scheduledLine(true)} ${SCHEDULED_SENTENCE}`, /—|–/);
});

test("Website > Overview shows the line and a switch that saves it; the editor uses the new words", () => {
  const ov = read("src/arion/sites/StaticSiteOverview.tsx");
  assert.match(ov, /scheduledLine\(/);
  assert.match(ov, /data-testid="overview-scheduled"/);
  assert.match(ov, /role="switch"/);
  assert.match(ov, /setScheduledPublish\(/);
  const api = read("src/arion/sites/siteOpsApi.ts");
  assert.match(api, /publishing\/scheduled/);
  assert.match(api, /scheduledPublish\??: boolean/);
  const posts = read("src/arion/sites/PostsHub.tsx");
  assert.match(posts, /goesLiveWords\(\{ scheduled: state\.scheduledPublish === true/);
});

test("a WordPress website keeps the old words: no switch to send its owner to", () => {
  const w = goesLiveWords({ scheduled: false, live: false, publishedAt: "2026-12-01T09:00:00-06:00", studio: false });
  assert.match(w, /the next time you publish/);
  assert.doesNotMatch(w, /Overview|off for this website/);
});
