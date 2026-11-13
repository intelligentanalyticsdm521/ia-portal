// SPARK > Campaigns shows a draft just saved (video series batch 2, 13 Nov 2026).
//
// Prairie Edge has more than 25 sent campaigns. LUMEN's GET /api/v1/campaigns
// answers 25 unless asked for more, most recently sent first and never-sent
// after, and the page read that one answer: the draft saved on camera was on
// page two and never showed. The journey builder's campaign picker and the A/B
// tests page read the same single page.
//
// MUTATION CHECK (13 Nov 2026): loadAllCampaigns asking for plain
// "/api/v1/campaigns" (one page of 25, the old read) -> "a draft saved after 30
// sent campaigns is on the list" RED; stopping after page 1 -> "it reads every
// page" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadAllCampaigns } from "../src/lib/campaignListRow.ts";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

/** LUMEN's list, as routes/campaigns.js answers it: default 25, max 100, sent first. */
function fakeLumen(rows) {
  const calls = [];
  const get = async (path) => {
    calls.push(path);
    const u = new URL(path, "http://x");
    const limit = Math.min(100, Math.max(1, parseInt(u.searchParams.get("limit")) || 25));
    const page = Math.max(1, parseInt(u.searchParams.get("page")) || 1);
    return { data: rows.slice((page - 1) * limit, page * limit), meta: { total: rows.length, page, per_page: limit } };
  };
  return { get, calls };
}

test("a draft saved after 30 sent campaigns is on the list", async () => {
  const sent = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `Newsletter ${i + 1}`, status: "sent" }));
  const rows = [...sent, { id: 99, name: "Spring cleanup", status: "draft" }];
  const { get } = fakeLumen(rows);
  const all = await loadAllCampaigns(get);
  assert.equal(all.length, 31);
  assert.ok(all.some((c) => c.id === 99), "the new draft is there");
});

test("it reads every page when there are more than 100, and stops when the list ends", async () => {
  const rows = Array.from({ length: 230 }, (_, i) => ({ id: i + 1 }));
  const { get, calls } = fakeLumen(rows);
  const all = await loadAllCampaigns(get);
  assert.equal(all.length, 230);
  assert.equal(calls.length, 3, "three pages of 100");
  assert.match(calls[0], /limit=100&page=1/);
});

test("Campaigns, the journey builder's picker and A/B tests all read every page", () => {
  assert.match(src("pages/spark/SparkCampaignsPage.tsx"), /setCampaigns\(await loadAllCampaigns<Campaign>\(get\)\)/);
  assert.match(src("components/flows/FlowBuilderModal.tsx"), /loadAllCampaigns<Lookups\["campaigns"\]\[number\]>\(spark\.get\)/);
  assert.match(src("pages/spark/SparkAbTestsPage.tsx"), /loadAllCampaigns<Campaign>\(get\)/);
  for (const p of ["pages/spark/SparkCampaignsPage.tsx", "components/flows/FlowBuilderModal.tsx", "pages/spark/SparkAbTestsPage.tsx"]) {
    assert.doesNotMatch(src(p), /get<\{ data: [^}]*\}>\("\/api\/v1\/campaigns"\)/, `${p} reads one page`);
  }
});
