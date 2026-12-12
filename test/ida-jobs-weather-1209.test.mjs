// IDA jobs + weather, 9 Dec 2026 (Brandon: "Build it with the approval card", "Add the free forecast"). What this file
// holds the Portal to:
//   card      moving jobs is a Move these card: Move these / Change something / No, never an Always, whatever the server sent
//   words     what the card says after the press (Move these, or no: nothing moved and nobody told)
//   routing   the move plan, the card and the forecast are OLIVER's in How IDA did this
//   settings  What IDA may do lists moving jobs as live, Ask first, no Always
//   routes    "Move the Hendricks job to Friday" and "Will the rain hit Thursday's jobs?" go to IDA's server, never the help index
//   help      the How To section, its Tour stop, the bank questions, and IDA Basic answering how it works from that section
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOVE_JOBS_KIND, answeredWords, doRoute, permissionButtons } from "../src/lib/argusDo.ts";
import { KIND_PRODUCT, TOOL_PRODUCT } from "../src/lib/idaRouting.ts";
import { registryLines } from "../src/lib/idaSettings.ts";
import { TOPIC as ASK_IDA } from "../src/help/howto/ask-ida.ts";
import { ARGUS_DO_STEPS } from "../src/journeys/argusDoJourney.ts";
import { idaBasic } from "../src/lib/idaBasic/engine.ts";

const SECTION = "Steps: move jobs to another day, and the weather at a day's jobs";
const SECTION_ID = "ask-ida#steps-move-jobs-to-another-day-and-the-weather-at-a-day-s-jobs";
const INDEX = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const deps = () => ({ matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] } });

test("the move card reads Move these / Change something / No, with no Always even when the server sends one", () => {
  assert.equal(MOVE_JOBS_KIND, "oliver.job_schedule");
  assert.deepEqual(permissionButtons({ kind: MOVE_JOBS_KIND, alwaysLabel: null }).map((b) => [b.key, b.label]), [["allow_once", "Move these"], ["change", "Change something"], ["no", "No"]]);
  assert.deepEqual(permissionButtons({ kind: MOVE_JOBS_KIND, alwaysLabel: "Always allow moving jobs" }).map((b) => b.key), ["allow_once", "change", "no"]);
  // Every other card is unchanged.
  assert.deepEqual(permissionButtons({ kind: "send.invoice", alwaysLabel: null }).map((b) => b.label), ["Allow once", "Change something", "No"]);
});

test("after the press the card says Move these, or that nothing moved and nobody was told", () => {
  assert.equal(answeredWords("allow_once", null, null, false, MOVE_JOBS_KIND), "You pressed Move these.");
  assert.equal(answeredWords("no", null, null, false, MOVE_JOBS_KIND), "You said no. Nothing was moved and nobody was told.");
  assert.equal(answeredWords("no", "Thursday instead", null, false, MOVE_JOBS_KIND), "You asked for a change: Thursday instead");
  assert.equal(answeredWords("allow_once", null, null), "You allowed it once.");
  assert.equal(answeredWords("no", null, null), "You said no. Nothing was done.");
});

test("the move plan, the card and the forecast are OLIVER's", () => {
  for (const t of ["plan_job_moves", "move_jobs", "jobs_weather"]) assert.equal(TOOL_PRODUCT[t], "oliver", t);
  assert.equal(KIND_PRODUCT[MOVE_JOBS_KIND], "oliver");
});

test("What IDA may do lists moving jobs as live, Ask first, with no Always (mirrors LUMEN's registry)", () => {
  const line = registryLines().find((l) => l.kind === MOVE_JOBS_KIND);
  assert.ok(line, "the line is there");
  assert.equal(line.live, true);
  assert.equal(line.default, "ask");
  assert.equal(line.noAlways, true);
  assert.equal(line.product, "oliver");
  assert.match(line.label, /Move jobs to another day/);
});

test("asks to move jobs and the rain question go to IDA's server, never the help index", () => {
  for (const q of ["Move the Hendricks job to Friday", "Push everything next week back two days", "Move everything tomorrow to Thursday", "Will the rain hit Thursday's jobs?"]) {
    assert.deepEqual(doRoute(q, "/app/overview", deps()), { kind: "do" }, q);
  }
});

test("the How To section says each piece: the card, Move these every time, jobs listed apart, which one, the link, the forecast and its limits", () => {
  const s = ASK_IDA.sections.find((x) => x.heading === SECTION);
  assert.ok(s, "the section is there");
  const words = s.steps.join(" ");
  for (const w of ["Move these", "There is no Always", "listed apart", "asks which one", "Open Thu Dec 17 on the Schedule", "Your appointment has moved", "api.weather.gov", "chance of rain", "never guesses a place", "Outside the US"]) assert.ok(words.includes(w), w);
  assert.equal(s.open.route, "/app/services/oliver_schedule");
  assert.ok(s.asks.includes("will the rain hit thursday's jobs"));
});

test("the Tour has a stop for moving jobs and the weather", () => {
  const step = ARGUS_DO_STEPS.find((x) => x.id === "argusdo.ask");
  const stop = step.onPage.find((x) => x.title === "Move jobs, with your press");
  assert.ok(stop);
  assert.match(stop.body, /Move these, every time/);
  assert.match(stop.body, /Will the rain hit Thursday's jobs\?/);
});

test("the bank holds the how-it-works questions, and IDA Basic answers them from the new section", () => {
  const bank = JSON.parse(readFileSync(new URL("./fixtures/ida-basic-bank/account-ida-argus.json", import.meta.url), "utf8"));
  const mine = bank.questions.filter((q) => q.expect === SECTION_ID);
  assert.ok(mine.length >= 12, `${mine.length} questions`);
  for (const q of ["who gets emailed when ida moves a job", "can ida move jobs without asking me", "how do i see the weather forecast for my jobs"]) {
    const r = idaBasic(q);
    const ids = r.kind === "answer" ? [r.doc.id, r.also?.id] : r.kind === "choose" ? r.options.map((o) => o.id) : [];
    assert.ok(ids.includes(SECTION_ID), `${q}: ${r.kind} ${ids.join(", ")}`);
  }
});

test("the How To says where the point comes from: the free US Census geocoder, once, up to 25 a question; never guessed", () => {
  const s = ASK_IDA.sections.find((x) => x.heading === SECTION);
  const words = s.steps.join(" ");
  for (const w of ["free US Census geocoder", "saves it on the address", "up to 25 addresses a question", "can't find says no forecast", "never guesses a place"]) assert.ok(words.includes(w), w);
});
