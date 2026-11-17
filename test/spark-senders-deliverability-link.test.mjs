// D-SPARK-DELIVERABILITY-NO-LINK-FROM-SENDERS (17 Nov 2026): Deliverability has
// no menu entry (it is merged into Senders) and its help term says "It opens
// from Senders", but the Senders page had no link to it. The Senders page must
// carry a link to the Deliverability route, and that route must render a page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const senders = read("src/pages/spark/SparkSenderDomainsPage.tsx");
const router = read("src/pages/ServiceRouter.tsx");
const catalog = read("src/config/serviceCatalog.ts");

const ROUTE = "/app/services/spark_deliverability";

/** The addresses a page links to with a router <Link to="..."> . */
function linkTargets(source) {
  return [...source.matchAll(/<Link\b[^>]*\bto="([^"]+)"/g)].map((m) => m[1]);
}

/** Why a service key is not a page that renders, or null when it is one. */
function deadReason(key) {
  if (!new RegExp(`\\{ key: '${key}',[^\\n]*route: '/app/services/${key}'`).test(catalog)) return `${key} is not in the service catalog`;
  const c = new RegExp(`case '${key}':([^\\n]*)`).exec(router);
  if (!c) return `ServiceRouter has no case for ${key}`;
  if (/Navigate /.test(c[1])) return `ServiceRouter redirects ${key} elsewhere`;
  return null;
}

test("the Senders page is what Settings > SPARK > Senders renders", () => {
  assert.match(router, /case 'spark_senders': sparkPage = <SparkSenderDomainsPage \/>/);
});

test("the Senders page links to Deliverability", () => {
  assert.ok(linkTargets(senders).includes(ROUTE), `Senders has a <Link to="${ROUTE}">`);
  assert.match(senders, /import \{[^}]*\bLink\b[^}]*\} from "react-router-dom"/);
});

test("the link says where it goes, in plain words, and sits in the page header beside Add sender", () => {
  const link = /<Link\b[^>]*\bto="\/app\/services\/spark_deliverability"[^>]*>([\s\S]*?)<\/Link>/.exec(senders);
  assert.ok(link, "the link is there");
  assert.match(link[1], /Check deliverability/);
  const actions = senders.slice(senders.indexOf("actions={"), senders.indexOf("loading={loading}"));
  assert.match(actions, /spark_deliverability/);
  assert.match(actions, /data-tour="sender-add"/);
});

test("Deliverability is a live page: in the catalog, rendered by ServiceRouter, still merged into Senders in the menu", () => {
  assert.equal(deadReason("spark_deliverability"), null);
  assert.match(router, /case 'spark_deliverability': sparkPage = <SparkDeliverabilityPage \/>/);
  assert.match(read("src/components/SubNav.tsx"), /key: "spark_deliverability"[^\n]*merged: true/);
});

test("mutation check: a page without the link, a wrong address and a made-up key all fail", () => {
  const without = senders.replace(/<Link\b[^>]*\bto="\/app\/services\/spark_deliverability"[\s\S]*?<\/Link>/, "");
  assert.equal(linkTargets(without).includes(ROUTE), false);
  assert.equal(linkTargets('<Link to="/app/services/spark_deliverabilty">x</Link>').includes(ROUTE), false);
  assert.match(deadReason("spark_made_up_page"), /not in the service catalog/);
  assert.match(deadReason("spark_attribution"), /not in the service catalog|no case|redirects/);
});
