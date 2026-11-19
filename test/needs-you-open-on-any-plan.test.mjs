// D-IDA-OWNER-CARD-BEHIND-PLAN-WALL (found clicking "IDA works in a client business", Request 1, 19 Nov 2026, on
// :5194 as Harbor Point Coffee's owner, a Lite plan): Ask IDA > Needs you > the consultant's card > Review opened
// /app/services/argus_chat?view=needs, and the plan wall answered "Not in your plan: Ask IDA, a Pro plan". The
// owner could press the bubble's quick Approve but could not read the whole card, Decline it, approve without the
// invite, or ask the consultant a question. The approved scope (section 4, Request 1 step 4; build difference 10):
// a business whose own Ask IDA is not on still reads and answers the cards sent to its owner. So the full page's
// Needs you view is never behind the plan wall; every other view of the page still is.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planWallSkipsView } from "../src/lib/productAccess.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");

test("only Ask IDA's Needs you view is open on any plan", () => {
  assert.equal(planWallSkipsView("argus_chat", "?view=needs"), true);
  assert.equal(planWallSkipsView("argus_chat", "?view=needs&x=1"), true);
  for (const s of ["", "?view=new", "?view=chats", "?view=projects", "?view=plan"]) assert.equal(planWallSkipsView("argus_chat", s), false, s);
  assert.equal(planWallSkipsView("spark_leadgen_new", "?view=needs"), false, "another page with the same words stays walled");
});

test("PlanWall asks it before showing the lock card", () => {
  const src = fs.readFileSync(path.join(SRC, "components", "PlanWall.tsx"), "utf8");
  assert.match(src, /if \(!locked \|\| !service \|\| planWallSkipsView\(serviceKey, search\)\) return <>\{children\}<\/>;/);
});
