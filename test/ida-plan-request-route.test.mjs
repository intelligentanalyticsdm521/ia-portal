// D-IDA-PLAN-REQUEST-GOT-DRAFT-PICKER (20 Nov 2026). Brandon, Ask IDA, Content project: "We need to plan my
// December posts ..." In a chat where IDA does work, IDA Basic's model read his message as trouble (p 0.99) and
// answered with Ask IDA's own How To; in his older chat Research answered with a picker of November drafts
// (LUMEN half). A request to plan a month goes to IDA (LUMEN plans it with ARION), and the yes on LUMEN's
// "Plan December 2026?" offer is sent back to Research as that offer's yes, with the chat's project.
import { test } from "node:test";
import assert from "node:assert/strict";
import { doRoute, asksToPlanMonth } from "../src/lib/argusDo.ts";
import { routeLocally, normalizeAnswer, actionCall, isPlaybookAction, RESEARCH_PATH } from "../src/lib/askArgus.ts";
import { matchIntent } from "../src/components/argus/argusIntents.ts";
import { searchJourneySteps } from "../src/journeys/index.ts";
import { HELP_INDEX } from "../src/hooks/useFreeAnswers.ts";
import { productOfTool } from "../src/lib/idaRouting.ts";
import { rulesFollowed } from "../src/lib/idaWork.ts";

const deps = { matchIntent, searchSteps: searchJourneySteps, help: { index: HELP_INDEX, features: null, flowNames: [] } };
// His message, word for word.
const HIS = "We need to plan my December posts. This should cover How - to videos and now that you're up and running with Ask IDA real video content on getida.ai we should be shaping our SEO & GEO series our website help, our CRM help, etc. around videos on getida.ai. Then we need to still provide the huge value in the articles themselves with the format we are still doing on the intelligentanalyticsdm.com articles pages but now saying check out these demo videos of how our clients do this with our in-house IDA AI. Then the social media posts I would like more styled infographic style posts and even short form videos still infographic style think like TLDR social media posts, other tech and AI area posts where it's a very sleek infographic card with like a slide show almost or cool animations.";

test("his message, in a chat where IDA does work, goes to IDA, never IDA Basic's canned How To", () => {
  assert.deepEqual(doRoute(HIS, "/app/argus", deps), { kind: "do" });
  assert.deepEqual(doRoute(HIS, "/app/argus", { ...deps, turns: [{ from: "ida", text: "Ask IDA is this chat", basic: { trouble: { area: "ida" } } }] }), { kind: "do" }, "even after an IDA Basic answer");
  for (const q of ["Plan my December blog and social posts", "plan next month's content", "Can you plan my blog posts for January?"]) {
    assert.equal(asksToPlanMonth(q), true, q);
    assert.deepEqual(doRoute(q, "/app/argus", deps), { kind: "do" }, q);
  }
  for (const q of ["What is planned for December?", "Plan my social media", "Talk through my Strategic Business Plan", "We may plan posts later", "Plan my digital presence"]) {
    assert.equal(asksToPlanMonth(q), false, q);
  }
  // How-to questions still get the free help.
  assert.equal(doRoute("How do I connect my LinkedIn page", "/app/argus", deps).kind, "free");
});

test("his older chat sends it to Research, and the yes on Plan December 2026? goes back as that offer's yes with the project", () => {
  assert.deepEqual(routeLocally(HIS, false, deps), { kind: "research" });
  const a = normalizeAnswer({ data: {
    ok: true, tier: "own", agent: "ARION", role_name: "Blog Posts and Social Media", code: "plan_offered",
    answer: "I'll plan December 2026 for ARION's Blog Posts and Social Media, with your words as the month's direction.",
    links: [{ label: "Blog Posts plan", to: "/app/services/argus_agent_arion?role=arion.blog&tab=plan" }],
    proposed_action: { id: "plan.abc.def", kind: "content_plan", label: "Plan December", words: "ARION plans December 2026 for Blog Posts and Social Media with your direction.", ask: "Plan December 2026?", agent: "arion", role: "arion.blog" },
  } });
  assert.ok(a);
  assert.equal(a.draft, null, "an offer, not a draft card");
  assert.equal(a.action.ask, "Plan December 2026?");
  assert.equal(a.action.label, "Plan December");
  assert.equal(isPlaybookAction(a.action), false);
  assert.equal(a.by, "ARION, Blog Posts and Social Media");
  assert.deepEqual(actionCall(a.action, true, { question: HIS, projectId: "proj-content" }), {
    path: RESEARCH_PATH, body: { confirm_action_id: "plan.abc.def", question: HIS, project_id: "proj-content" },
  });
  assert.equal(actionCall(a.action, false), null, "no call without the yes");
});

test("the plan card is ARION's, and Rules IDA followed names it in words (live click 20 Nov: ARGUS and content.plan_month)", () => {
  assert.equal(productOfTool("plan_content_month", "content.plan_month"), "arion");
  assert.equal(productOfTool("someday_tool", "content.plan_month"), "arion");
  assert.deepEqual(rulesFollowed(["content.plan_month"], null).map((r) => r.words), ["Plan a month of posts: Ask first"]);
});
