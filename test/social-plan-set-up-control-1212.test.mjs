// D-SOCIAL-PLAN-NEXT-MONTH-DEAD-END (12 Dec 2026): "Set ARION up first" on Social > Plan must come with a control.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planNeedsSetup } from "../src/lib/planNeedsSetup.ts";

test("the no-Playbook answers are recognised, other errors are not", () => {
  assert.equal(planNeedsSetup("ARION couldn't plan the month. Set ARION up first (Set up ARION at the top of this page), so the plan follows your own way of working."), true);
  assert.equal(planNeedsSetup("ARION can't plan December 2026 yet: it isn't set up for Social Media."), true);
  assert.equal(planNeedsSetup("Social Media has no Playbook yet"), true);
  assert.equal(planNeedsSetup("Request timed out"), false);
  assert.equal(planNeedsSetup(null), false);
});

test("the panel shows a Set up control for that error, and the Social tab wires it to the plan chat", () => {
  const panel = readFileSync(new URL("../src/components/argus/knowledge/ContentPlanPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /error && onSetUp && planNeedsSetup\(error\)/);
  assert.match(panel, /data-plan-set-up/);
  const tab = readFileSync(new URL("../src/components/myBrand/SocialPlanTab.tsx", import.meta.url), "utf8");
  assert.match(tab, /onSetUp=\{\(\) => openAskArgus\(\{ newChat: true, message: PLAN_SOCIAL_START \}\)\}/);
});
