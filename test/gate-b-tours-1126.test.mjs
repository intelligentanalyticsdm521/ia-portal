// test/gate-b-tours-1126.test.mjs: Gate B (WORK_PROCESS) for the four builds of 26 Nov 2026 that updated
// How To only: the Studio's offered widgets, the old-widget port, the Integrations "later" items and the
// publish warning. Each now has its Tour stops and Self Guided steps, shown only when the build has the
// screen (the same switches the screens use), pointing only at places that are drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { studioWidgetSteps, STUDIO_WIDGETS_FIRST_STEP, STUDIO_WIDGET_STEPS } from "../src/journeys/content/studioWidgets.ts";
import { integrationsLaterSteps, INTEGRATIONS_LATER_STEPS, HUB_HEALTH_STOP } from "../src/journeys/content/integrationsLater.ts";
import { ARION_JOURNEY } from "../src/journeys/arionJourney.ts";
import { ARGUS_JOURNEY } from "../src/journeys/argusJourney.ts";
import { SPARK_JOURNEY } from "../src/journeys/sparkJourney.ts";
import { WEBSITE_TOUR_STEPS } from "../src/journeys/content/websiteBuild.ts";
import { journeyToTour, journeyToInteractive } from "../src/journeys/types.ts";
import { OFFERED_TILE_TYPES } from "../src/design/offeredSwitch.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { LIBRARY_CHIPS } from "../src/lib/flowConnectedApps.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

/** Every data-tour hook and data attribute the app draws, from the source of the screens a step points at. */
function drawn(files) {
  const out = new Set();
  for (const f of files) {
    const s = read(f);
    for (const m of s.matchAll(/data-(tour|hub-tab|library-chip|library-group|flow-row|hub-connected-row)="([^"]+)"/g)) out.add(`[data-${m[1]}="${m[2]}"]`);
    for (const m of s.matchAll(/data-(flow-row|hub-tab|ds-tile)=\{/g)) out.add(`[data-${m[1]}]`);
    // data-tour={cond ? 'x' : undefined}
    for (const m of s.matchAll(/data-tour=\{([^}]*)\}/g)) for (const q of m[1].matchAll(/'([a-z0-9-]+)'/g)) out.add(`[data-tour="${q[1]}"]`);
    // The hub's tabs are drawn from a list: data-hub-tab={t} over browse, connected, requests.
    if (/data-hub-tab=\{t\}/.test(s)) for (const t of ["browse", "connected", "requests"]) out.add(`[data-hub-tab="${t}"]`);
  }
  return out;
}
const selectorsOf = (steps) => steps.flatMap((s) => [s.explain.targetSelector, ...(s.onPage || []).map((o) => o.targetSelector), ...(s.doIt || []).map((d) => d.targetSelector)].filter(Boolean));
/** `a, b` and `x a` selectors: the part that names a hook. */
const hooks = (sel) => [...sel.matchAll(/\[data-[a-z-]+(?:="[^"]+")?\]/g)].map((m) => m[0]);

test("Studio widgets: nothing is taught while the switch is off; with it on, three steps in one section, in the right place", () => {
  assert.deepEqual(studioWidgetSteps(false), []);
  const on = studioWidgetSteps(true);
  assert.deepEqual(on.map((s) => s.id), [STUDIO_WIDGETS_FIRST_STEP, "arion.studiowidgets_ported", "arion.studiowidgets_elsewhere"]);
  assert.equal(new Set(on.map((s) => s.sectionLabel)).size, 1);
  // The tests run with the switch on (no production env): the journey holds them, before the Website Tour so it still plays only its own stops.
  assert.deepEqual(STUDIO_WIDGET_STEPS.map((s) => s.id), on.map((s) => s.id));
  const ids = ARION_JOURNEY.steps.map((s) => s.id);
  assert.ok(ids.indexOf(STUDIO_WIDGETS_FIRST_STEP) > ids.indexOf("arion.megamenu_header"));
  assert.deepEqual(ids.slice(-WEBSITE_TOUR_STEPS.length), WEBSITE_TOUR_STEPS.map((s) => s.id), "the Website Tour is still last");
  assert.ok(ids.indexOf("arion.studiowidgets_elsewhere") < ids.indexOf(WEBSITE_TOUR_STEPS[0].id));
  const src = read("src/journeys/content/studioWidgets.ts");
  assert.match(src, /import \{ STUDIO_OFFERED_WIDGETS \} from "..\/..\/design\/offeredSwitch";/);
  assert.match(src, /studioWidgetSteps\(STUDIO_OFFERED_WIDGETS\)/);
});

test("Studio widgets: the Tour names every tile the offer and the port added; every tile a step points at is a real held tile", () => {
  const said = JSON.stringify(studioWidgetSteps(true));
  for (const w of ["Off-canvas", "Posts carousel", "Product cards", "Product line items", "Custom field", "Login", "Each slide holds",
    "Book now", "OLIVER invoice", "Pay button", "Text path", "Table of contents", "Facebook page", "Facebook embed", "Hotspot", "Price list", "Sitemap", "Author box", "Post navigation",
    "Landing Page Studio", "Newsletter Studio", "Icon box", "Price table", "Raw HTML"]) assert.ok(said.includes(w), `the Tour says ${w}`);
  const tiles = selectorsOf(studioWidgetSteps(true)).flatMap((s) => [...s.matchAll(/data-ds-tile="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual(tiles.sort(), ["custom-field", "table-of-contents"]);
  for (const t of tiles) {
    assert.ok(OFFERED_TILE_TYPES.has(t), `${t} is a tile the switch holds back`);
    assert.ok(WIDGETS[t], `${t} is a registered widget`);
  }
  // The words of the walk's offered-widget list are all on the tour's list of what was added.
  for (const t of OFFERED_TILE_TYPES) assert.ok(WIDGETS[t] || t === "email-posts", `${t} registered`);
});

test("Studio widgets: every place a step points at is drawn (Pages list, the Studio's widget list, its search, a tile, Back)", () => {
  const have = drawn(["src/arion/pages/website/WebsitePages.tsx", "src/design/ui/DesignBuilder.tsx", "src/design/ui/WidgetPanel.tsx"]);
  const missing = [];
  for (const sel of selectorsOf(studioWidgetSteps(true))) for (const h of hooks(sel)) {
    if (/data-ds-tile=/.test(h)) continue; // a generated family, checked against the registry above
    if (!have.has(h)) missing.push(h);
  }
  assert.deepEqual(missing, []);
  assert.match(read("src/design/ui/WidgetPanel.tsx"), /data-ds-tile=\{d\.type\}/);
});

test("Studio widgets Self Guided: it only looks. No step clicks a widget tile, and it ends by leaving the Studio with Back", () => {
  for (const s of studioWidgetSteps(true)) {
    for (const d of s.doIt || []) {
      if (/data-ds-tile/.test(d.targetSelector)) assert.equal(d.advance, "next", `${s.id}: a tile is pointed at, never clicked`);
      assert.doesNotMatch(d.body, /\bpress Publish now\b|Save draft/i);
    }
    if (s.doIt) assert.equal(s.doIt.at(-1).targetSelector, '[data-tour="ds-back"]');
  }
  const tour = journeyToTour(ARION_JOURNEY, STUDIO_WIDGETS_FIRST_STEP, "section");
  // 29 Nov 2026 (D-TOUR-DP-WIDGET-STOPS-NO-RING): the section's Tour lights Edit, where the widgets live; each widget's
  // words moved to the How To (howToOnly), so no stop is a centred card on a page that does not show it.
  assert.ok(tour.steps.length >= 2, `${tour.steps.length} Tour stops in the section`);
  for (const s of tour.steps) assert.equal(s.targetSelector, '[data-tour="pages-row-edit"]', s.title);
  const walk = journeyToInteractive(ARION_JOURNEY, STUDIO_WIDGETS_FIRST_STEP, "section");
  assert.equal(walk.steps.length, 9);
  assert.ok(walk.steps.every((s) => s.sectionLabel === "New widgets in Website Studio"));
});

test("Landing Page Studio and Newsletter Studio: the Tour and the Self Guided mention the new widgets only with the switch on", () => {
  const src = read("src/journeys/content/sparkPages.ts");
  assert.match(src, /import \{ STUDIO_OFFERED_WIDGETS \} from "..\/..\/design\/offeredSwitch";/);
  assert.equal((src.match(/\.\.\.\(STUDIO_OFFERED_WIDGETS \? \[\{/g) || []).length, 2, "an on-page stop in each");
  assert.equal((src.match(/\(STUDIO_OFFERED_WIDGETS \? " (In the studio|Once an issue is open)/g) || []).length, 2, "a line on each Self Guided's last step");
  const steps = Object.fromEntries(SPARK_JOURNEY.steps.map((s) => [s.id, s]));
  const landing = steps["spark.spark_landing_pages"], news = steps["spark.spark_newsletter"];
  assert.ok(landing.onPage.some((o) => o.title === "More widgets in Landing Page Studio" && /Off-canvas.*Posts carousel.*Product cards.*Custom field.*Login/s.test(o.body) && /Table of contents/.test(o.body)));
  assert.ok(news.onPage.some((o) => o.title === "More widgets in Newsletter Studio" && /Product cards.*Custom field.*Icon box.*Price table.*Raw HTML/s.test(o.body)));
  assert.match(landing.doIt.at(-1).body, /Search widgets finds Off-canvas, Posts, Product cards, Custom field and Login/);
  assert.match(news.doIt.at(-1).body, /Search widgets finds Custom field, Product cards, Posts, Book now/);
});

test("Publish warning: the Website Tour's Publish stop, the Pages stop and the Self Guided say 'Published with a problem'", () => {
  const publish = WEBSITE_TOUR_STEPS.find((s) => s.id === "arion.newsite_publish");
  assert.match(publish.explain.body, /Published with a problem, naming the page and the widget/);
  assert.match(publish.doIt[0].body, /Published with a problem and which widget on which page was left out/);
  const pages = JSON.stringify(ARION_JOURNEY.steps.find((s) => s.id === "arion.arion_website_pages"));
  assert.match(pages, /Published with a problem, naming the page and the widget/);
  // The words match what the Publish bar says.
  assert.match(read("src/arion/sites/SitePublishBar.tsx"), /Published with a problem\. /);
});

test("Integrations: with both switches off nothing is added; each switch adds only its own section", () => {
  assert.deepEqual(integrationsLaterSteps(false, false), []);
  assert.deepEqual(integrationsLaterSteps(true, false).map((s) => s.id), ["argus.integrations_app_page", "argus.integrations_quickbooks"]);
  assert.deepEqual(integrationsLaterSteps(false, true).map((s) => s.id), ["argus.integrations_workflow_apps"]);
  assert.deepEqual(INTEGRATIONS_LATER_STEPS.map((s) => s.id), integrationsLaterSteps(true, true).map((s) => s.id), "the tests run with both on");
  const src = read("src/journeys/content/integrationsLater.ts");
  assert.match(src, /integrationsLaterSteps\(INTEGRATIONS_APP_PAGES, WORKFLOW_CONNECTED_APPS\)/);
  assert.match(src, /if \(appPages\) \{/);
  assert.match(src, /if \(connectedApps\) \{/);
  const ids = ARGUS_JOURNEY.steps.map((s) => s.id);
  assert.deepEqual(ids.slice(-3), integrationsLaterSteps(true, true).map((s) => s.id));
  // Hub health: a stop in the existing Integrations tour, with the app pages on only.
  const hub = ARGUS_JOURNEY.steps.find((s) => s.id === "argus.forge_integrations");
  assert.ok(hub.onPage.some((o) => o.title === HUB_HEALTH_STOP.title));
  assert.match(read("src/journeys/content/argusPages.ts"), /\.\.\.\(INTEGRATIONS_APP_PAGES \? \[HUB_HEALTH_STOP\] : \[\]\),/);
});

test("Integrations: the Tour says the words of the screens, and every place a step points at is drawn", () => {
  const said = JSON.stringify(integrationsLaterSteps(true, true)) + JSON.stringify(HUB_HEALTH_STOP);
  for (const w of ["What IDA reads", "Used by", "Your plan", "Your connection", "Needs attention", "Activity", "How do you use QuickBooks?", "QuickBooks keeps my books", "I'm moving my books to STELLA", "Continue to QuickBooks", "Mode", "Move from QuickBooks", "Tell me when it's ready",
    "Connected apps", "IDA products", "Not set up yet", "Connection row", "Outputs", "Check and Switch on", "when IDA last checked", "Use a different account"]) assert.ok(said.includes(w), `says ${w}`);
  const have = drawn(["src/pages/argus/ConnectorPage.tsx", "src/pages/argus/IntegrationsHubPage.tsx", "src/pages/argus/IntegrationAppPage.tsx", "src/components/flows/FlowBuilderModal.tsx", "src/components/flows/FlowsList.tsx", "src/components/IadmModal.tsx"]);
  const missing = [];
  for (const sel of [...selectorsOf(integrationsLaterSteps(true, true)), HUB_HEALTH_STOP.targetSelector]) for (const h of hooks(sel)) {
    if (/data-library-chip="apps"/.test(h)) continue; // a generated family: checked against the chip list below
    if (/data-hub-connected-row="quickbooks"/.test(h)) continue; // generated per app: checked below
    if (!have.has(h)) missing.push(h);
  }
  assert.deepEqual(missing, []);
  assert.ok(LIBRARY_CHIPS.some((c) => c.key === "apps" && c.label === "Connected apps"));
  assert.match(read("src/pages/argus/IntegrationsHubPage.tsx"), /data-hub-connected-row=\{r\.app\.key\}/);
  assert.match(read("src/lib/integrationsHub.ts"), /\{ key: "quickbooks", name: "QuickBooks Online"/);
  assert.match(read("src/App.tsx"), /path="services\/argus\/integrations\/:app"/);
});

test("Integrations Self Guided: it opens and looks, then leaves. No step presses Connect, a workflow row's step or a save", () => {
  for (const s of integrationsLaterSteps(true, true)) {
    for (const d of s.doIt || []) {
      assert.doesNotMatch(d.targetSelector, /library-app|data-app-connect|data-app-mode-continue|flow-apply/);
      if (/integration-app-connect|library-group/.test(d.targetSelector)) assert.equal(d.advance, "next");
    }
  }
  const flow = integrationsLaterSteps(false, true)[0].doIt;
  assert.equal(flow.at(-1).targetSelector, '[data-tour="modal-close"]', "the workflow is closed, not saved");
  assert.match(flow.at(-1).body, /Nothing was added or saved/);
  const app = integrationsLaterSteps(true, false)[0].doIt;
  assert.equal(app.at(-1).targetSelector, '[data-tour="integration-app-back"]');
  const walk = journeyToInteractive(ARGUS_JOURNEY, "argus.integrations_app_page", "section");
  assert.equal(walk.steps.length, 6, "the app page's Self Guided and QuickBooks's");
  const flowWalk = journeyToInteractive(ARGUS_JOURNEY, "argus.integrations_workflow_apps", "section");
  assert.equal(flowWalk.steps.length, 4);
});
