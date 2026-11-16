// D-INSIGHTS-CONTENT-RULES-UNSOURCED-CLAIMS: the Content insight rules say only what Google's own
// documentation says; our own thresholds are called "IDA's guideline", never a fact. Run with
// node --test-force-exit --import ./scripts/test-ts-loader.mjs --test test/arion-content-rules-sourced.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONTENT_RULES } from "../src/components/iainsights/arionContentRules.ts";

const SRC = readFileSync(new URL("../src/components/iainsights/arionContentRules.ts", import.meta.url), "utf8");
const BANNED = [
  /most search engines treat as/i, /800-1500/, /30-50%/, /within 60 days/i, /current-year date/i, /compounds for E-E-A-T/i,
  /\b10x\b/, /~3x/, /3x higher/i, /publish-date refresh/i, /search algorithms reward/i, /Strong for E-E-A-T/i,
  /performs best/i, /proven range/i, /single biggest content-freshness/i, /measurable headwind/i, /deprioritizes orphaned/i,
  /Recovery typically takes/i, /typically lifts/i, /lifts rankings/i, /signals to Google that the site may be neglected/i,
];

test("no unsourced or contradicted claim is left in the rule text", () => {
  for (const re of BANNED) assert.doesNotMatch(SRC, re, String(re));
});

const ctx = {
  ga4: { summary: { totalSessions: 400 }, topPages: [
    { path: "/", views: 500, bounceRate: 0.4 }, { path: "/contact", views: 5 }, { path: "/services", views: 20 },
    ...Array.from({ length: 12 }, (_, i) => ({ path: `/p${i}`, views: 10 })), { path: "/x", title: "Page not found", views: 3 },
  ] },
  plugin: {
    wordCount: { avg_words: 250, posts_counted: 10, buckets: { thin: { count: 6 } } },
    age: { fresh: { count: 0 }, current: { count: 1 }, aging: { count: 2 }, stale: { count: 9 } },
    pace: { posts_per_month: 0.4 }, seoAgg: { seo: { avg_seo_score: 45, posts: 0, pages: 4 } },
    seoDetail: { posts: [{ seo_score: 30 }] }, risk: { orphan_pages: ["/a"] },
  },
  seo: { connected: true }, seoDecay: { decaying: [{ url: "/p1", priorPosition: 3, currentPosition: 9, change: 6 }] },
};

test("every rule still renders text, and the guideline numbers are named as IDA's guideline", () => {
  const out = [];
  for (const r of CONTENT_RULES) {
    if (!r.appliesWhen(ctx)) continue;
    const kinds = [].concat(r.kind);
    if (kinds.includes("observation")) { const t = r.observation(ctx); assert.ok(typeof t === "string" && t.length > 0, r.id); out.push(t); }
    if (kinds.includes("action")) { const t = r.action(ctx); assert.ok(t.length > 0, r.id); out.push(t); }
  }
  const all = out.join("\n");
  assert.match(all, /Google has no preferred word count/);
  assert.match(all, /IDA's short-post line/);
  assert.match(all, /IDA's guideline is about one useful post a month/);
  assert.doesNotMatch(all, /—|–/, "no em or en dashes on screen");
  assert.ok(out.length >= 10);
});

test("the freshness advice never tells the owner to change a date or an address to look fresh", () => {
  const stale = CONTENT_RULES.find((r) => r.id === "content.freshness.stale_ratio");
  const text = stale.observation(ctx) + stale.action(ctx);
  assert.match(text, /only when you really changed/);
  assert.match(text, /redirect/);
  assert.doesNotMatch(text, /date in the URL/i);
});
