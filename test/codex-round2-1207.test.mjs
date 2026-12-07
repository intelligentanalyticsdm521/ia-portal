// Codex re-run round 2 (7 Dec 2026): Invoices Unpaid pill, the business's own website as the main website,
// Check speed now. One check per fix, worded as what the owner sees.
// MUTATION CHECK (7 Dec 2026): primarySiteId ignoring ownWebsite -> "the website typed on the Business Profile" RED;
// the Unpaid pill removed -> "Invoices has an Unpaid pill" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("Invoices has an Unpaid pill (everything owed) beside Sent, Draft and Paid", async () => {
  const { UNPAID_PILL_STATUS, invoicePillCounts, normalizeInvoiceSummary } = await import("../src/lib/invoiceList.ts");
  assert.equal(UNPAID_PILL_STATUS, "owed");
  const page = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(page, /\{ key: UNPAID_PILL_STATUS, label: "Unpaid" \}/);
  for (const k of ['label: "All"', 'label: "Draft"', 'label: "Sent"', 'label: "Paid"', 'label: "Refunded"', 'label: "Void"']) assert.ok(page.includes(k), `${k} stays`);
  const c = invoicePillCounts(normalizeInvoiceSummary({ total: 196, counts: { sent: 13, past_due: 12 }, outstanding_count: 25 }));
  assert.equal(c.owed, 25, "Unpaid counts sent + past due");
  assert.equal(c.sent, 13, "Sent counts only what is marked sent");
});

test("the website typed on the Business Profile is the main website when it matches a connected site", async () => {
  const { primarySiteId, defaultSite } = await import("../src/arion/siteLabel.ts");
  const mk = (siteId, primaryDomain, o = {}) => ({ siteId, primaryDomain, wpUrl: o.wpUrl === undefined ? "" : o.wpUrl, createdAt: o.createdAt || "2026-01-01T00:00:00Z", status: o.status || "active", platform: o.platform || "wordpress" });
  const sites = [mk("OLD", "example.org", { platform: "static" }), mk("OWN", "summitlawnco.example.com", { platform: "static", createdAt: "2026-07-22T00:00:00Z" })];
  assert.equal(primarySiteId(sites), "OLD", "no profile website: the old rule");
  assert.equal(primarySiteId(sites, "https://summitlawnco.example.com"), "OWN");
  assert.equal(primarySiteId(sites, "https://www.SummitLawnCo.example.com/about"), "OWN", "www, case and path do not matter");
  assert.equal(primarySiteId(sites, "https://nobody.com"), "OLD", "no match: the old rule");
  const unconnected = [mk("OLD", "example.org", { platform: "static" }), mk("OWN", "summitlawnco.example.com", { platform: null })];
  assert.equal(primarySiteId(unconnected, "summitlawnco.example.com"), "OLD", "a match that is not connected does not win");
  assert.equal(defaultSite(sites, "summitlawnco.example.com").siteId, "OWN");
  const ctx = read("src/arion/useArionContext.ts");
  assert.match(ctx, /useBusinessWebsite\(\)/);
  assert.match(ctx, /defaultSite\(sites, ownWebsite\)/, "Site speed and Posts open on it");
  assert.match(ctx, /mainSiteId: primarySiteId\(sites, ownWebsite\)/, "the picker marks the same one");
  assert.match(read("src/arion/components/ArionPageHeader.tsx"), /mainSiteId/);
});

test("Site speed with no results yet has a Check speed now button that runs the existing check", () => {
  const src = read("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(src, /pageState === 'pending' && \(/);
  assert.match(src, /Check speed now/);
  assert.match(src, /arionApi\.runPageSpeed\(activeSiteId\)/);
  assert.match(src, /refetchPagespeed\(\)/);
});
