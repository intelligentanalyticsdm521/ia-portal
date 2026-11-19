// Lead window > Activity (and Notes): who did it reads as a NAME, never a raw user id, never an em dash.
// N-LEAD-ACTIVITY-ACTOR-GUID (walk pre-flight, WALK_LEAD_SCORE_FIT on review/1117 :5173, 19 Nov 2026):
// "IL corrected" rows printed 3771ffe9-...; system re-score rows read "Intelligent Analytics —".
// Format: memory convention_audit_attribution_format (agency: person; your own people as themselves).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { actorLabel, activityActorLabel } from "../src/lib/leadActivityActor.ts";

test("the name LUMEN read is shown; the raw id never is", () => {
  assert.equal(activityActorLabel({ actor_user_id: "3771ffe9-465f-42cf-868f-ab5f713bebff", actor_name: "Avery Rasmussen" }), "Avery Rasmussen");
  assert.equal(activityActorLabel({ actor_user_id: "3771ffe9-465f-42cf-868f-ab5f713bebff", actor_name: null }), "", "no name read: nothing, not the id");
  assert.equal(activityActorLabel({ actor_user_id: "dev-tester@local.test" }), "dev-tester@local.test", "an email id is readable");
});

test("a consultant reads with the agency's name; a system row with only an agency has no em dash", () => {
  assert.equal(activityActorLabel({ actor_user_id: "b433433e-f36b-1410-8a8e-00c2cdf2fc83", actor_name: "Jordan Reyes", actor_organization: "The Software Company" }), "The Software Company: Jordan Reyes");
  assert.equal(activityActorLabel({ actor_user_id: null, actor_organization: "Intelligent Analytics" }), "Intelligent Analytics");
  assert.equal(actorLabel(null, null), "");
  for (const s of [actorLabel("Intelligent Analytics", null), actorLabel(null, null), activityActorLabel({})]) assert.doesNotMatch(s, /[—–]/);
});

test("the lead window uses the shared label on its Activity rows", () => {
  const src = readFileSync(new URL("../src/components/spark/SparkLeadModal.tsx", import.meta.url), "utf8");
  assert.match(src, /activityActorLabel\(a\)/);
  assert.doesNotMatch(src, /actorLabel\(a\.actor_organization, a\.actor_user_id\)/, "never the raw id");
  assert.doesNotMatch(src, /function actorLabel\(/, "one label, in lib/leadActivityActor.ts");
});
