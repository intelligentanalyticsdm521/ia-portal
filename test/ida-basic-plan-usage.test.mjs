// test/ida-basic-plan-usage.test.mjs - IDA Basic answers the business's plan, usage and limits from its OWN data
// (D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, Brandon 16 Nov 2026 on Cold Start Test Co; finished 19 Nov 2026):
//   "how many social media accounts can I connect on my account?"  listed what was connected, never the plan's number
//   "Do I have a limit on how many of these I can have connected at 1 time?"  "these" was missed
//   "what are my plans and usage that I'm signed up for"  got the "Buy a product and pick its plan" steps
//
//   1. the answer: one limit (the plan's number, what is used, the way up with its price) and the whole account
//      (each plan with monthly or yearly and its renewal, add-ons, the usage meter, every limit used of allowed)
//   2. the guards: a how-do-I, a where-is, a command, "what happens when", a named plan, the shared email service's
//      sending limits and the Strategic Business Plan stay with their How To (the 16 Nov draft took 43 bank questions)
//   3. the readers: GETs on our own APIs, never a model; the per-plan table is the catalog's (gen-plan-limits.mjs)
//   (Brandon's three questions, routed, are section 15 of test/ida-basic-checker.test.mjs.)
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { answerData, dataIntentOf } from "../src/lib/askArgusData.ts";
import { basicRoute } from "../src/lib/idaBasic/route.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const DEPS = { index: INDEX, features: null, flowNames: [], business: "Cold Start Test Co" };

// Any network call from the answer path throws (the readers are handed in).
const realFetch = globalThis.fetch;
before(() => { globalThis.fetch = () => { throw new Error("NETWORK CALL FROM IDA BASIC"); }; });
after(() => { globalThis.fetch = realFetch; });

/** Cold Start Test Co: ARION Standard (monthly), SPARK Free, OLIVER Pro (yearly), one network connected. */
function sources(over = {}) {
  const paths = [];
  const src = {
    lumenGet: async (p) => { paths.push(`lumen ${p}`); throw new Error(`no fake for ${p}`); },
    flows: null,
    usage: { balance: async () => { paths.push("oliver /argus/credits/balance"); return { granted: 1, used: 1, remaining: 1, plan: null, renewal_date: null, used_percent: 37, plan_credits: 100, carry_credits: 0 }; } },
    features: {
      my_brand_social_networks: { allowed: true, limit: 2 },
      oliver_included_users: { allowed: true, limit: 5 },
      flows_active_limit: { allowed: true, limit: 10 },
      spark_contacts_included: { allowed: true, limit: 500 },
      spark_emails_month: { allowed: true, limit: 1000 },
      spark_texts_month: { allowed: false, needs: "SPARK Standard" },
    },
    products: { arion: { owned: true, tier: "standard" }, spark: { owned: true, tier: "lite" }, oliver: { owned: true, tier: "pro" }, my_brand: { owned: true, tier: "standard" } },
    usagePlan: null,
    business: "Cold Start Test Co",
    subscriptions: async () => {
      paths.push("oliver /billing/subscriptions");
      return [
        { product: "arion", tier: "standard", status: "active", current_period_end: "2026-12-01T00:00:00Z", items: [{ name: "ARION Standard", interval: "month" }, { name: "ARION SEO Essentials", interval: "month" }] },
        { product: "oliver", tier: "pro", status: "active", current_period_end: "2027-01-15T00:00:00Z", items: [{ name: "OLIVER Pro", interval: "year" }] },
      ];
    },
    catalog: async (product) => {
      paths.push(`catalog ${product}`);
      if (product === "arion") return [{ key: "standard", pricing: { monthly_usd: 49 } }, { key: "pro", pricing: { monthly_usd: 99, annual_usd: 990 } }];
      if (product === "oliver") return [{ key: "business", pricing: { monthly_usd: 199 } }];
      if (product === "spark") return [{ key: "standard-5k", volume: "5k", contacts: 5000, emails: 10000, texts: 500, pricing: { monthly_usd: 39 } }];
      return [];
    },
    used: {
      my_brand_social_networks: async () => { paths.push("platform /social-oauth/connections"); return { used: 1, names: ["LinkedIn"] }; },
      oliver_included_users: async () => { paths.push("oliver /tier-limits/usage"); return { used: 5 }; },
      spark_contacts_included: async () => { paths.push("lumen /api/v1/usage"); return { used: 120, limit: 500 }; },
      spark_emails_month: async () => { paths.push("lumen /api/v1/usage"); return { used: 40, limit: 1000 }; },
      flows_active_limit: async () => { paths.push("platform /me/flows"); return { used: 2 }; },
    },
    now: Date.parse("2026-11-19T18:00:00Z"),
    ...over,
  };
  return { src, paths };
}
const MODEL = /argus\/research|argus\/do|anthropic|openai|claude|chatgpt|\/v1\/messages|completions/i;

describe("1. the answer, from the business's own data", () => {
  test("\"how many social media accounts can I connect\": the plan's number, what is connected, and the way up with its price", async () => {
    const { src, paths } = sources();
    const q = "how many social media accounts can I connect on my account?";
    const r = basicRoute(q, [], DEPS);
    assert.equal(r.kind, "data");
    assert.equal(r.limit, "my_brand_social_networks");
    const a = await answerData("plan", q, src, INDEX, undefined, r.limit);
    assert.match(a.text, /^Your Standard plan connects up to 2 social networks at a time\.$/m);
    assert.match(a.text, /^You have 1 connected right now \(LinkedIn\), so 1 more fits\.$/m);
    assert.match(a.text, /^For more: a Pro plan \(ARION Pro, \$99\.00 a month, or \$990\.00 a year\) has no limit on social networks\. Change it under Plan & Pricing\.$/m);
    assert.equal(a.basic.limit, "my_brand_social_networks", "the answer carries what it was about, for the next question");
    assert.deepEqual(a.pages.map((p) => p.id), ["my_brand_social_channels", "settings_plan_pricing"]);
    assert.equal(a.pages[0].open, "Open Social Channels");
    assert.ok(!paths.some((p) => MODEL.test(p)), paths.join(", "));
  });
  test("a limit at its number says so and names the bigger plan (OLIVER users 5 of 5 on Pro: Business, $199.00 a month)", async () => {
    const { src } = sources();
    const a = await answerData("plan", "how many users can I have", src, INDEX, undefined, "oliver_included_users");
    assert.match(a.text, /^Your OLIVER Pro plan includes 5 users\.$/m);
    assert.match(a.text, /You have 5 active users: that's your plan's full number\./);
    assert.match(a.text, /^For more: OLIVER Business \(\$199\.00 a month\) includes 10 users\. Change it under Plan & Pricing\.$/m);
  });
  test("a limit the plan does not include says which plan has it, and reads nothing", async () => {
    const { src, paths } = sources();
    const a = await answerData("plan", "how many texts can I send a month", src, INDEX, undefined, "spark_texts_month");
    assert.match(a.text, /^Texts aren't part of your plan yet\. They come with SPARK Standard; add it under Plan & Pricing\.$/);
    assert.ok(!paths.some((p) => p.startsWith("lumen")), paths.join(", "));
  });
  test("\"what are my plans and usage that I'm signed up for\": each plan with how it is billed, add-ons, usage, every limit", async () => {
    const { src, paths } = sources();
    const q = "what are my plans and usage that I'm signed up for";
    const r = basicRoute(q, [], DEPS);
    assert.equal(r.kind, "data");
    assert.equal(r.intent, "plan");
    const a = await answerData("plan", q, src, INDEX, undefined, r.limit ?? null);
    assert.match(a.text, /^Here's what Cold Start Test Co is signed up for:$/m);
    assert.match(a.text, /^- Digital Presence \(ARION\): Standard, billed monthly, renews December 1, 2026$/m);
    assert.match(a.text, /^- Invoicing & Administration \(OLIVER\): Pro, billed yearly, renews January 15, 2027$/m);
    assert.match(a.text, /^- CRM & Marketing \(SPARK\): Free$/m);
    assert.match(a.text, /^Add-ons: ARION SEO Essentials\.$/m);
    assert.match(a.text, /^AI and agent usage: 37% used this month\.$/m);
    assert.match(a.text, /^Your plan limits:$/m);
    assert.match(a.text, /^- Social networks connected: 1 of 2$/m);
    assert.match(a.text, /^- Users \(OLIVER\): 5 of 5$/m);
    assert.match(a.text, /^- Contacts \(SPARK\): 120 of 500$/m);
    assert.match(a.text, /^Users \(OLIVER\) is at your plan's number\. For more: OLIVER Business \(\$199\.00 a month\) includes 10 users\./m);
    assert.ok(!/credit/i.test(a.text), "a percentage, never credits");
    assert.ok(!paths.some((p) => MODEL.test(p)), paths.join(", "));
  });
  test("over the number says over, not at (Summit on :5173: \"Websites (ARION): 12 of 3 ... is at your plan's number\")", async () => {
    const { src } = sources({ features: { arion_websites: { allowed: true, limit: 3 } }, used: { arion_websites: async () => ({ used: 12 }) } });
    const a = await answerData("plan", "what am I signed up for", src, INDEX);
    assert.match(a.text, /^- Websites \(ARION\): 12 of 3$/m);
    assert.match(a.text, /^Websites \(ARION\) is over your plan's number\./m);
    const one = await answerData("plan", "how many websites can I have", src, INDEX, undefined, "arion_websites");
    assert.match(one.text, /You have 12 websites: that's more than your plan's number\./);
  });
  test("a reader that fails is left out, never guessed (the plan's number still shows)", async () => {
    const { src } = sources({ used: { my_brand_social_networks: async () => { throw new Error("down"); } } });
    const a = await answerData("plan", "how many social accounts can I connect", src, INDEX, undefined, "my_brand_social_networks");
    assert.match(a.text, /^Your Standard plan connects up to 2 social networks at a time\.$/m);
    assert.ok(!/connected right now/.test(a.text));
  });
  test("a business with no products read says so plainly", async () => {
    const { src } = sources({ products: null, subscriptions: null });
    const a = await answerData("plan", "what am I signed up for", src, INDEX);
    assert.match(a.text, /^I couldn't read your plans just now\. Plan & Pricing shows them\.$/m);
  });
});

describe("2. the guards: How To questions stay How To questions", () => {
  const notPlan = [
    "how do I change my plan",
    "upgrade my plan",
    "where are my sending limits",
    "where do i see my usage",
    "what's my plan for 2027",
    "whats my plan for next year",
    "limit how far in advance customers can book",
    "how many contacts can i import at once",
    "what happens when i hit my contact limit",
    "how many cold emails can I send today",
    "how many workflows can i switch on with standard",
    "is there a cap on processing fees",
    "how many pages can one design hold",
    "download my receipt for my subscription to you",
    "which plan has the crew app",
  ];
  for (const q of notPlan) {
    test(`"${q}" is not the plan reader`, () => {
      const d = dataIntentOf(q);
      const r = basicRoute(q, [], DEPS);
      assert.ok(!(r.kind === "data" && r.intent === "plan"), `${q}: ${JSON.stringify(d)}`);
    });
  }
  test("the plan reader's own questions still are (the old ones and the new ones)", () => {
    for (const [q, limit] of [["what plan am I on", null], ["what am I signed up for", null], ["what are my limits", null], ["when does my subscription renew", null], ["am I billed monthly or yearly", null], ["how many users can I have", "oliver_included_users"], ["am I near my contact limit", "spark_contacts_included"], ["how many websites can I have", "arion_websites"], ["is there a limit on social posts a month", "my_brand_social_posts_month"], ["can I connect more than 2 social accounts", "my_brand_social_networks"]]) {
      const r = basicRoute(q, [], DEPS);
      assert.equal(r.kind, "data", q);
      assert.equal(r.intent, "plan", q);
      assert.equal(r.limit ?? null, limit, q);
    }
  });
});

describe("3. the per-plan numbers are the catalog's", () => {
  test("src/help/planLimits.json is what scripts/gen-plan-limits.mjs writes from the feature catalog", async () => {
    const { planLimitsFrom } = await import("../scripts/gen-plan-limits.mjs");
    const seed = [
      { key: "my_brand_social_networks", name: "Social networks", product: "my_brand", kind: "limit", limit_by_tier: { lite: 1, standard: 2, pro: null } },
      { key: "spark_campaigns", name: "Campaigns", product: "spark", kind: "page" },
      { key: "old_limit", name: "Old", product: "spark", kind: "limit", is_active: false, limit_by_tier: { lite: 1 } },
    ];
    assert.deepEqual(Object.keys(planLimitsFrom(seed).limits), ["my_brand_social_networks"]);
    const file = JSON.parse(read("src/help/planLimits.json"));
    assert.deepEqual(file.limits.my_brand_social_networks.by_tier, { lite: 1, standard: 2, pro: null });
    assert.deepEqual(file.limits.oliver_included_users.by_tier, { lite: 1, standard: 1, pro: 5, business: 10 });
  });
  test("the readers are GETs on our own APIs (no model, no outside service)", () => {
    const hook = read("src/hooks/useFreeAnswers.ts");
    for (const p of ["/api/v1/usage", "/tier-limits/usage", "/tier-limits/storage", "/api/v1/my-brand/social/posts?from="]) assert.ok(hook.includes(p), p);
    assert.ok(!MODEL.test(hook.slice(hook.indexOf("D-ASKIDA-BASIC-PLAN-USAGE-LIMITS"))), "no model path in the readers");
  });
});
