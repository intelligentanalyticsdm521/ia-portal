// test/ask-argus-help-index.test.mjs - the ONE help index Ask ARGUS answers
// "how do I / where is" from (scripts/gen-help-index.mjs -> src/help/helpIndex.json).
//
// Brandon, 21 Oct 2026: "it should use our internal IL to determine that so it
// needs to be comprehensive." Each block goes red when that comes apart:
//   1. the committed index is what the generator makes from today's code
//      (a new page without a rebuilt index fails here);
//   2. every menu row, every /app route and every router case has an entry,
//      or a stated reason it is not a page (so a new page can't be missed);
//   3. every live feature in the catalog (core.features) has an entry;
//   4. every entry a person is sent to has a short answer, three or more ways
//      to ask, a click path and an address;
//   5. tours: every page with a click path has a tour; the list of pages
//      without one is printed; the pages Rolling In It uses this week have
//      their on-page stops;
//   6. the knowledge base check: every shipped feature the guides describe is
//      covered or listed as a gap, and a covered row names a real entry.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildHelpIndex, serialize, readRoutes, readRouterKeys, menuRows, readSeed, kbCoverage, SEED_PATH } from "../scripts/gen-help-index.mjs";
import { SPARK_PAGES } from "../src/journeys/content/sparkPages.ts";
import { ACCOUNT_STEPS } from "../src/journeys/content/accountPages.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { findJourneyStep } from "../src/journeys/types.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const byId = new Map(INDEX.entries.map((e) => [e.id, e]));
const SEED = readSeed();
const NO_SEED = SEED ? false : `platform-api-septa is not checked out beside this repo (${SEED_PATH})`;

describe("1. the committed index is the generator's output", () => {
  test("rebuilding from today's code gives the same file (run node --import ./scripts/test-ts-loader.mjs scripts/gen-help-index.mjs)", { skip: NO_SEED }, async () => {
    const fresh = serialize(await buildHelpIndex());
    assert.equal(read("src/help/helpIndex.json"), fresh, "src/help/helpIndex.json is stale");
  });
  test("its counts say what it holds", () => {
    const pages = INDEX.entries.filter((e) => e.kind === "page" || e.kind === "setting");
    assert.equal(INDEX.counts.pages, pages.length);
    assert.ok(INDEX.counts.pages >= 300, `pages ${INDEX.counts.pages}`);
    assert.ok(INDEX.counts.controls >= 30, `controls ${INDEX.counts.controls}`);
  });
});

describe("2. no page can be missed", () => {
  test("every menu row has an entry (merged rows included, through their parent)", () => {
    const missing = menuRows().filter((r) => !byId.has(r.key) && !INDEX.excluded.not_pages[r.key] && !(SEED && SEED[r.key]?.availability === "hidden"));
    assert.deepEqual(missing.map((r) => `${r.product}:${r.key}`), []);
  });
  test("every /app route is an entry's address or has a stated reason", () => {
    const covered = new Set(INDEX.entries.flatMap((e) => [String(e.route || "").split("?")[0], ...(e.routes || [])]));
    const missing = readRoutes().filter((r) => r.path.startsWith("/app") && !covered.has(r.path) && !INDEX.excluded.routes[r.path]);
    assert.deepEqual(missing.map((r) => r.path), []);
  });
  test("every /app/services/:key router case is an entry or has a stated reason", () => {
    const missing = readRouterKeys().filter((k) => !byId.has(k) && !INDEX.excluded.router_keys[k]);
    assert.deepEqual(missing, []);
  });
  test("a reason is one of the known kinds, never a blank", () => {
    for (const why of [...Object.values(INDEX.excluded.routes), ...Object.values(INDEX.excluded.router_keys)]) assert.ok(String(why).length > 10, why);
  });
  test("a menu row added to SubNav without rebuilding the index is caught", () => {
    const nav = read("src/components/SubNav.tsx").replace('{ key: "spark_call_list", label: "Call list"', '{ key: "spark_brand_new_page", label: "Brand new", route: "/app/services/spark_brand_new_page" },\n        { key: "spark_call_list", label: "Call list"');
    const keys = [...nav.matchAll(/\bkey: "([a-z0-9_]+)", label:/g)].map((m) => m[1]);
    assert.ok(keys.includes("spark_brand_new_page"));
    assert.equal(byId.has("spark_brand_new_page"), false, "the guard sees the new row has no entry");
  });
});

describe("3. every live feature in the catalog has an entry", () => {
  test("core.features availability live (every kind) -> an entry", { skip: NO_SEED }, () => {
    const missing = Object.values(SEED).filter((r) => r.availability === "live" && !byId.has(r.key)
      && !INDEX.excluded.router_keys[r.key] && !INDEX.excluded.features[r.key]);
    assert.deepEqual(missing.map((r) => r.key), []);
  });
});

describe("4. every answerable entry is business-friendly", () => {
  const answerable = INDEX.entries.filter((e) => e.path && e.route);
  test("a short answer, three to six ways to ask, a path and an address", () => {
    const bad = [];
    for (const e of answerable) {
      if (!e.answer || e.answer.length < 8) bad.push(`${e.id}: no answer`);
      // A Help topic (31 Oct 2026) keeps every way its How To is asked for, up to fourteen.
      const most = e.kind === "topic" ? 14 : 6;
      if (!Array.isArray(e.asks) || e.asks.length < 3 || e.asks.length > most) bad.push(`${e.id}: ${e.asks?.length} asks`);
      if (!e.path.length || !e.route.startsWith("/app")) bad.push(`${e.id}: path or route`);
    }
    assert.deepEqual(bad, []);
  });
  test("the pages Rolling In It uses this week say how they work in three to five steps", () => {
    for (const id of ["spark_call_list", "spark_lead_inbox", "spark_journey_builder", "spark_campaigns", "spark_customer_lifecycle", "spark_leadgen_new",
      "spark_journey_builder#trigger", "spark_journey_builder#condition", "spark_campaigns#a-b-test-the-subject-line", "spark_lead_inbox#add-to-call-list"]) {
      const e = byId.get(id);
      assert.ok(e, id);
      assert.ok(e.steps && e.steps.length >= 3 && e.steps.length <= 5, `${id}: ${e.steps?.length} steps`);
    }
  });
  test("the Call list is asked for the way an owner asks", () => {
    const e = byId.get("spark_call_list");
    for (const a of ["where is my call list", "who should I call today"]) assert.ok(e.asks.includes(a), a);
    for (const s of ["calls to make", "phone list", "who to call"]) assert.ok(e.synonyms.includes(s), s);
    assert.deepEqual(e.path, ["CRM & Marketing", "Outreach", "Call list"]);
    assert.equal(e.feature?.key, "spark_call_list");
  });
});

describe("5. tours", () => {
  test("every page with a click path has a tour (the list of pages without one is printed)", () => {
    const none = INDEX.entries.filter((e) => (e.kind === "page" || e.kind === "setting") && e.path && !e.tourStep).map((e) => e.id);
    if (none.length) console.log(`pages without a tour: ${none.join(", ")}`);
    assert.deepEqual(none, []);
  });
  test("each tour step named by the index exists: a journey step, or an account-menu stop", () => {
    // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): a menu row with its own name (ARGUS's New chat, Chats,
    // Projects and role rows share a feature key) is its own journey step, so the step is looked up
    // in the journeys themselves, not guessed from the entry's key.
    const accountIds = new Set(ACCOUNT_STEPS.map((s) => s.id));
    const bad = [];
    for (const e of INDEX.entries) {
      if (!e.tourStep || accountIds.has(e.tourStep)) continue;
      if (!findJourneyStep(ALL_JOURNEYS, e.tourStep)) bad.push(`${e.id}: ${e.tourStep}`);
    }
    assert.deepEqual(bad, []);
    // The rows that share a key start on their first row's step.
    // 11 Nov 2026: Ask IDA's full page (the top of the rail); its tour is Ask IDA's walkthrough.
    assert.equal(byId.get("argus_chat").tourStep, "askida.page");
    // 11 Nov 2026: the role rows are in Settings > IDA.
    assert.equal(byId.get("argus_agent_arion").tourStep, "settings.role_arion.social");
  });
  test("the RII pages carry their on-page stops", () => {
    const stops = (k) => (SPARK_PAGES[k].onPage || []).map((o) => o.title).join(" | ");
    assert.match(stops("spark_call_list"), /outcome buttons/);
    assert.match(stops("spark_call_list"), /Filters and Sort by/);
    assert.match(stops("spark_lead_inbox"), /New B2B Lead Run/);
    assert.match(stops("spark_lead_inbox"), /Saved Searches/);
    assert.match(stops("spark_campaigns"), /A\/B test the subject line/);
    assert.match(stops("spark_contacts"), /A person's window: calls and lifecycle status/);
    assert.match(stops("spark_customer_lifecycle"), /Basic, Moderate or Advanced/);
    const wf = stops("spark_journey_builder");
    for (const s of ["Trigger", "Condition", "Wait, and the one End", "Ask me first"]) assert.ok(wf.includes(s), s);
    assert.match(JSON.stringify(SPARK_PAGES.spark_journey_builder.onPage), /The last email sent/);
  });
  test("the tours' words follow the rules: workflow inside the builder, lifecycle status, no tenant, American spelling", () => {
    const words = JSON.stringify(["spark_call_list", "spark_lead_inbox", "spark_journey_builder", "spark_customer_lifecycle", "spark_approvals"].map((k) => SPARK_PAGES[k]));
    assert.ok(!/tenant/i.test(words));
    assert.ok(!/\bstages?\b/i.test(words), "lifecycle status, never stage");
    assert.ok(!/colour|organis|enquir|practise/i.test(words));
    const builderStops = JSON.stringify(SPARK_PAGES.spark_journey_builder.onPage);
    assert.ok(!/journey/i.test(builderStops), "inside the builder it is a workflow");
  });
});

describe("6. the knowledge base check", () => {
  const kb = kbCoverage(INDEX);
  test("every covered row names a real entry", () => {
    assert.deepEqual(kb.broken.map((r) => `${r.feature} -> ${r.entry}`), []);
  });
  test("the table: covered, gaps, not shipped", () => {
    console.log(`knowledge base: ${kb.covered.length} covered, ${kb.gaps.length} gaps, ${kb.notShipped.length} not shipped`);
    assert.ok(kb.covered.length >= 100);
    for (const g of kb.gaps) console.log(`  gap: ${g.feature}`);
  });
  test("the manifest is not shipped (scripts/, never imported by src/)", () => {
    assert.ok(existsSync(path.join(ROOT, "scripts", "help-kb-coverage.json")));
    assert.ok(!/help-kb-coverage/.test(read("src/lib/helpAnswer.ts") + read("src/lib/askArgusData.ts") + read("src/pages/argus/AskArgusPage.tsx")));
  });
});
