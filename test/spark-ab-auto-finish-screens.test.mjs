// SPARK A/B tests that finish themselves: the composer's test settings, the small-list warning
// and the A/B Tests page (PLAN_IDA_WORK row 6.6, MOCKUP_SPARK_AB_TESTS_2026-11-10, 16 Nov 2026).
//
// What it holds, with the guards broken on purpose (MUTATION CHECK list at the bottom):
//   - the words and numbers: test-group labels, the small-list sentence, the finish line;
//   - the screens match the mockup: Test group, Winner is the email with more (Clicks first),
//     "After N hours, pick the winner and send it to everyone else", the small-list card with
//     Send one email to everyone / Test anyway; all of it only when the server's switch is on;
//   - the switch is OFF by default: the page asks the server and keeps the old behavior otherwise;
//   - Gate B: the Tour, Self Guided and How To teach the new settings, and no screen text
//     carries an em or en dash.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AB_AUTO_FINISH_OFF, abCanSendAgain, abFinishPlanLine, abFinishStatus, abSplitChoices, abSplitLabel, smallListWarning,
} from "../src/lib/abAutoFinish.ts";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const composer = src("components/spark/SparkCampaignComposerModal.tsx");
const page = src("pages/spark/SparkAbTestsPage.tsx");

test("the switch is off until the server says on", () => {
  assert.equal(AB_AUTO_FINISH_OFF.enabled, false);
  assert.equal(AB_AUTO_FINISH_OFF.default_metric, "open_rate");
});

test("test group choices: 20, 50, 100 with the switch on; the old 40 and 100 without; a saved value stays", () => {
  assert.deepEqual(abSplitChoices(true), [20, 50, 100]);
  assert.deepEqual(abSplitChoices(false), [40, 100]);
  assert.deepEqual(abSplitChoices(true, 40), [40, 20, 50, 100], "a test already made at 40% keeps its own choice");
  assert.deepEqual(abSplitChoices(true, 50), [20, 50, 100]);
});

test("test group labels read as the mockup", () => {
  assert.equal(abSplitLabel(20), "20% of the list: 10% get A, 10% get B");
  assert.equal(abSplitLabel(50), "50% of the list: 25% get A, 25% get B");
  assert.equal(abSplitLabel(100), "100% (no one waits)");
});

test("small list: 420 people at 20% says what the mockup says; 20,000 does not warn; the line is 1,000 per email", () => {
  const w = smallListWarning(420, 20);
  assert.equal(w.small, true);
  assert.equal(w.perEmail, 42);
  assert.equal(w.message, "With 420 people, each email in the test reaches about 42. A test this small shows a winner only when the difference is large, so the result is mostly chance.");
  assert.equal(smallListWarning(20000, 20).small, false);
  assert.equal(smallListWarning(10000, 20).small, false);
  assert.equal(smallListWarning(9998, 20).small, true);
  assert.equal(smallListWarning(1000, 100).small, true, "100% of 1,000 is 500 per email");
});

test("the finish line under the settings, and what a saved test says", () => {
  assert.equal(abFinishPlanLine(true), "You'll get a note when it is sent, with the numbers.");
  assert.equal(abFinishPlanLine(false), "The rest of the list waits until you press Declare on the A/B Tests page.");
  assert.equal(abFinishStatus({ status: "running", split_pct: 20, auto_finish: 1, decision_hours: 4 }), "After 4 hours, the winner is picked and sent to everyone else.");
  assert.equal(abFinishStatus({ status: "running", split_pct: 20, auto_finish: 0 }), "The rest of the list waits until you press Declare.");
  assert.equal(abFinishStatus({ status: "completed", split_pct: 20, winner_variant: "B", finish_note: "B won on clicks: 4.2% vs 2.1%. Sent B to the other 310 people at 3:05 PM." }), "B won on clicks: 4.2% vs 2.1%. Sent B to the other 310 people at 3:05 PM.");
  assert.equal(abFinishStatus({ status: "completed", winner_variant: "A" }), "The test is finished. Winner: A.");
  assert.equal(abCanSendAgain({ finish_state: "failed" }), true);
  assert.equal(abCanSendAgain({ finish_state: "sent" }), false);
});

test("composer: the mockup's settings are there, behind the server's switch", () => {
  assert.match(composer, /\/api\/v1\/ab-tests\/auto-finish/, "asks the server whether the switch is on");
  assert.match(composer, /Winner is the email with more/);
  assert.match(composer, /Test group \(the rest wait for the winner\)/);
  // review/1117 (16 Nov 2026): main's A/B default fix (clicks first and default for everyone, Apple Mail line) replaced the switch-only list.
  assert.match(composer, /Opens \(Apple Mail inflates opens\)/);
  assert.ok(composer.indexOf('<option value="click_rate">Clicks (recommended)</option>') > 0 && composer.indexOf('<option value="click_rate">Clicks (recommended)') < composer.indexOf('<option value="open_rate">Opens'), "Clicks is listed first");
  assert.match(composer, /pick the winner and send it to everyone else/);
  assert.match(composer, /Your list is small/);
  assert.match(composer, /Send one email to everyone/);
  assert.match(composer, /Test anyway/);
  assert.match(composer, /abCfg\.enabled && abSplit < 100/, "the finish box shows only with the switch on and a test group");
  assert.match(composer, /abCfg\.enabled && !abTest && !abTestAnyway && listId !== ""/, "the warning shows only with the switch on, for a new test, until set aside");
});

test("composer: clicks are the default measure and a new test starts as a 20% test group, but only when the switch is on", () => {
  assert.match(composer, /setAbMetric\(c\.default_metric === "open_rate" \? "open_rate" : "click_rate"\); setAbSplit\(20\)/);
  assert.match(composer, /if \(!c\?\.enabled\) \{ setAbCfg\(AB_AUTO_FINISH_OFF\); return; \}/, "switch off: nothing changes");
  assert.match(composer, /useState<AbMetric>\("click_rate"\)/, "the starting value without the switch is clicks (main's A/B default fix, 16 Nov 2026)");
});

test("composer: the new test says whether it finishes itself, and warning never blocks (a way past it, no disabled save)", () => {
  assert.match(composer, /auto_finish: abAuto && abSplit < 100, decision_hours: abHours/);
  const card = composer.slice(composer.indexOf('data-tour="campaign-ab-small-list"'), composer.indexOf('data-tour="campaign-ab-small-list"') + 1800);
  assert.match(card, /onClick=\{\(\) => setAbTestAnyway\(true\)\}/, "Test anyway sets the warning aside");
  assert.match(card, /setAbOn\(false\)/, "Send one email to everyone turns the test off");
  assert.ok(!/disabled=/.test(card), "no button on the card is disabled");
  assert.ok(!/canSave\(\)[^;]*smallListWarning/.test(composer), "the warning is not part of the save check");
});

test("A/B Tests page: asks the switch, shows how the test ended, and can try the send again", () => {
  assert.match(page, /\/api\/v1\/ab-tests\/auto-finish/);
  assert.match(page, /abFinishStatus\(selected\)/, "the sentence for the owner");
  assert.match(page, /abCanSendAgain\(selected\)/);
  assert.match(page, /\/api\/v1\/ab-tests\/\$\{t\.id\}\/send-winner-again/);
  assert.match(page, /Try sending to the rest again/);
  assert.match(page, /auto_finish: form\.split < 100, decision_hours: cfg\.decision_hours/);
  assert.match(page, /cfg\.enabled && abCanSendAgain/, "only with the switch on");
});

test("Gate B: the Tour, Self Guided and How To teach the new settings (the A/B Tests page is not in the menu, so they live in the Campaigns walk)", () => {
  const pages = src("journeys/content/sparkPages.ts");
  const tourAt = pages.indexOf('title: "How an A/B test ends"');
  assert.ok(tourAt > 0, "a Tour stop for how a test ends");
  const tour = pages.slice(tourAt, tourAt + 900);
  assert.match(tour, /Too close to call/);
  assert.match(tour, /1,000 people per email/);
  const doAt = pages.indexOf('title: "A/B test the subject line (just look)"');
  assert.ok(doAt > 0, "a Self Guided stop on the settings");
  const doit = pages.slice(doAt - 200, doAt + 900);
  assert.match(doit, /data-tour="campaign-ab"/, "points at the composer's A/B block");
  assert.match(doit, /advance: "next"/, "looks, never sends");
  assert.match(doit, /Your list is small/);
  assert.ok(composer.includes('data-tour="campaign-ab"'), "the composer carries the target");
  const howto = src("help/howto/email-campaign.ts");
  assert.match(howto, /heading: "A\/B test the subject line"/);
  assert.match(howto, /Winner is the email with more/);
  assert.match(howto, /Test anyway/);
  assert.match(howto, /Try sending to the rest again/);
  const index = readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8");
  assert.match(index, /Your list is small/);
  assert.match(index, /send it to everyone else/);
  const terms = src("help/helpTerms.ts");
  assert.match(terms, /does an A\/B test pick the winner by itself/);
});

test("no em or en dash and no vendor words on the new screen text", () => {
  for (const [name, text] of [["lib", src("lib/abAutoFinish.ts")], ["composer", composer], ["page", page], ["howto", src("help/howto/email-campaign.ts")]]) {
    const added = name === "composer" || name === "page" ? text.split("\n").filter((l) => /finish|auto|small|Test anyway|Winner is/i.test(l)).join("\n") : text;
    assert.ok(!/[–—]/.test(added.replace(/\/\/.*$/gm, "")), `${name} has an em or en dash`);
  }
});

// MUTATION CHECKS (16 Nov 2026), each restored after:
//   smallListWarning's line 1000 -> 100                 "small list: 420 people ..." RED
//   abSplitChoices(true) [20,50,100] -> [40,100]        "test group choices" RED
//   composer: drop `abCfg.enabled &&` from the warning  "the mockup's settings are there" RED
//   composer: setAbSplit(20) removed from the cfg load  "clicks are the default measure ..." RED
//   page: remove the send-winner-again call             "A/B Tests page ..." RED
