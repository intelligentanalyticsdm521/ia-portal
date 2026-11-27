// test/tour-dimmed-no-card.test.mjs - D-TOUR-DIMMED-NO-CARD (page-by-page pre-walk, fourth pass, 27 Nov 2026):
// Help > Consulting > Tour dimmed the screen and never showed a stop card; Escape did nothing and only a
// reload got out. The first stop's page sends the person on to another page, so the Tour (GuidedTour) never
// "arrives", goes back, and so on. Self Guided got its way out on 17 Nov (tour-stuck-escape.test.mjs); the
// Tour had none.
//
// Fix: while a Tour stop shows no card, Escape ends the tour; after TOUR_STUCK_MS a small card says
// "This stop could not be shown" with End tour, and the tour stops sending the page back. Ending this way
// is not finishing (the tour is not marked done). A stop that shows its card is unchanged.
//
// esbuild bundles the REAL GuidedTour in a MemoryRouter; atRoute is stubbed to never match (stuck) or match.
//
// MUTATION-TESTED: the Escape effect taken out -> test 1 red; `{!ready && stuck && (` changed to
// `{false && (` -> test 2 red; restored -> green. NOT PROVEN HERE: the `stuck` guard on the navigate effect
// (taking it out stays green: a MemoryRouter does not send the page on the way the real Consulting address
// does); that part is checked by the click on the review host.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter, useLocation } from "react-router-dom";
      import { GuidedTour, TOUR_STUCK_MS, hasCompletedTour } from "./src/components/GuidedTour.tsx";
      export { TOUR_STUCK_MS, hasCompletedTour };
      function Where() { const l = useLocation(); globalThis.__NAVS = (globalThis.__NAVS || 0) + 1; return createElement("i", { "data-where": l.pathname }); }
      export function runner(tour, onClose) {
        return createElement(MemoryRouter, { initialEntries: ["/app"] },
          createElement("button", { "data-target-here": "" }, "Target"),
          createElement(Where),
          createElement(GuidedTour, { tour, open: true, onClose }));
      }
    `,
    stubs: {
      "lib/routeMatch": "export function atRoute() { return globalThis.__AT_ROUTE !== false; }",
      "hooks/useSparkApi": "export function useSparkApi() { return { ready: false }; }",
    },
  });
});
after(() => { dom.window.close(); });

const TOUR = (route) => ({
  id: "tour-stuck-test", title: "Consulting: Tour",
  steps: [
    { targetSelector: "[data-target-here]", route, title: "The work we're doing for you", body: "One place." },
    { targetSelector: "[data-target-here]", title: "Second", body: "Two." },
  ],
});
const wait = (ms) => ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const escape = () => ui.act(async () => { document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });

test("stuck (the stop's page is never reached): no card, and Escape ends the tour without marking it done", async () => {
  globalThis.__AT_ROUTE = false;
  const closed = [];
  const v = ui.mountNode(ui.runner(TOUR("/app/services/consulting_overview"), (how) => { closed.push(how); }));
  await wait(60);
  assert.doesNotMatch(v.host.textContent, /The work we're doing for you/, "no stop card (the stuck state)");
  assert.equal(v.host.querySelector("[data-tour-stuck]"), null, "not yet the could-not-be-shown card");
  await escape();
  assert.deepEqual(closed, ["skip"], "Escape ends the tour");
  assert.equal(ui.hasCompletedTour("tour-stuck-test"), false, "ending a stuck tour is not finishing it");
  v.unmount();
});

test("stuck: after the wait a small card says the stop could not be shown, End tour ends it, and the page is left alone", async () => {
  globalThis.__AT_ROUTE = false;
  const closed = [];
  const v = ui.mountNode(ui.runner(TOUR("/app/services/consulting_overview"), (how) => { closed.push(how); }));
  await wait(ui.TOUR_STUCK_MS - 1000);
  assert.equal(v.host.querySelector("[data-tour-stuck]"), null, "not before the wait");
  await wait(1400);
  const card = v.host.querySelector("[data-tour-stuck]");
  assert.ok(card, "the card shows");
  assert.match(card.textContent, /This stop could not be shown/);
  assert.match(card.textContent, /1 of 2/);
  const end = card.querySelector("[data-tour-end]");
  assert.equal(end?.textContent, "End tour");
  // Once stuck, a change of page is not answered by sending the page back.
  const before = globalThis.__NAVS;
  await wait(300);
  assert.equal(globalThis.__NAVS, before, "no more navigation once the card shows");
  await ui.act(async () => { end.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  assert.deepEqual(closed, ["skip"], "End tour ends the tour");
  assert.equal(ui.hasCompletedTour("tour-stuck-test"), false);
  v.unmount();
});

test("a stop that shows its card is unchanged: the stop card, no stuck card, Escape does nothing", async () => {
  globalThis.__AT_ROUTE = true;
  const closed = [];
  const v = ui.mountNode(ui.runner(TOUR("/app"), (how) => { closed.push(how); }));
  await wait(700);
  assert.match(v.host.textContent, /The work we're doing for you/, "the stop's card shows");
  assert.equal(v.host.querySelector("[data-tour-stuck]"), null);
  await escape();
  assert.equal(closed.length, 0, "Escape keeps today's behavior on a shown card");
  await wait(ui.TOUR_STUCK_MS);
  assert.equal(v.host.querySelector("[data-tour-stuck]"), null, "a shown stop never turns into the stuck card");
  v.unmount();
});
