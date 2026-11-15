// "Add a website" has a way in from the app (SCOPE_ARION_REDESIGN step 1
// defect, 22 Oct 2026): beside the site picker on every ARION page, and on
// Website, Overview when there is no website; the help index path says so.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ADD_WEBSITE_PATH, ADD_WEBSITE_LABEL } from "../src/arion/components/AddWebsiteLink.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("the link goes to the Add a website flow, which is a real route", () => {
  assert.equal(ADD_WEBSITE_PATH, "/app/sites/new");
  assert.equal(ADD_WEBSITE_LABEL, "Add a website");
  // Add a website (MOCKUP_ADD_A_WEBSITE_2026-11-11, approved 15 Nov 2026): the new flow; the old wizard at /classic (Gate D).
  assert.match(read("src/App.tsx"), /<Route path="sites\/new" element=\{<AddWebsiteFlow \/>\} \/>/);
});

test("every ARION page header carries it beside the site picker; Website, Overview offers it with no website", () => {
  const header = read("src/arion/components/ArionPageHeader.tsx");
  assert.match(header, /import \{ AddWebsiteLink \} from '\.\/AddWebsiteLink';/);
  assert.match(header, /\{!showLoading && <span style=\{\{ marginLeft: 8 \}\}><AddWebsiteLink compact \/><\/span>\}/);
  assert.doesNotMatch(header, /No ARION site connected/);
  const overview = read("src/arion/pages/website/WebsiteOverview.tsx");
  assert.match(overview, /if \(!selectedSite\) return <NoWebsitePanel \/>;/);
});

test("the help index names the path that exists: Digital Presence > Website > Overview > Add a website", () => {
  const terms = read("src/help/helpTerms.ts");
  assert.match(terms, /id: "sites_new"[^\n]*path: \["Digital Presence", "Website", "Overview", "Add a website"\]/);
  const idx = JSON.parse(read("src/help/helpIndex.json"));
  const list = Array.isArray(idx) ? idx : Object.values(idx).find(Array.isArray);
  const e = list.find((x) => x.id === "sites_new");
  assert.deepEqual(e.path, ["Digital Presence", "Website", "Overview", "Add a website"]);
  assert.equal(e.section, "Website");
  const ov = list.find((x) => x.id === "arion_website_overview");
  assert.deepEqual(ov.path, ["Digital Presence", "Website", "Overview"], "the path really leads through Website, Overview");
});
