// test/tour-stuck-escape.test.mjs - D-TOUR-NO-ESCAPE-WHEN-STUCK (walk 17 Nov 2026): an interactive Tour or
// Self Guided (InteractiveWalkthroughRunner) waits for atRoute(step.route, ...) before it shows a step, so a
// route that never matched dimmed the page and never showed a card; Escape did nothing and the page was
// unusable until a reload.
//
// Fix: while the runner is dimmed with no card, Escape ends the tour, and after about 4 s (STUCK_CARD_MS)
// a small card says "This step could not be shown" with "End tour". Ending this way does not mark the walk
// done. A step that shows its card keeps today's behavior (Escape does nothing there).
//
// esbuild bundles the REAL InteractiveWalkthroughRunner in a MemoryRouter; atRoute is stubbed to never
// match (the stuck case) or to match (the normal case).
//
// MUTATION-TESTED: the Escape effect taken out -> red ("Escape ends the tour"); the stuck card's
// `{!ready && stuck && (` changed to `{false && (` -> red ("This step could not be shown"); restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { InteractiveWalkthroughRunner, STUCK_CARD_MS, isInteractiveCompleted } from "./src/components/walkthroughs/InteractiveWalkthroughRunner.tsx";
      export { STUCK_CARD_MS, isInteractiveCompleted };
      export function runner(flow, onClose) {
        return createElement(MemoryRouter, { initialEntries: ["/app"] },
          createElement("button", { "data-target-here": "" }, "Target"),
          createElement(InteractiveWalkthroughRunner, { flow, open: true, onClose }));
      }
    `,
    stubs: {
      "lib/routeMatch": "export function atRoute() { return globalThis.__AT_ROUTE !== false; }",
    },
  });
});
after(() => { dom.window.close(); });

const FLOW = (route) => ({
  id: "stuck-test", product: "spark", title: "Contacts tour", oneLiner: "", estimatedMinutes: 1,
  steps: [
    { targetSelector: "[data-target-here]", route, title: "Open your contacts", body: "Click here.", advance: "click", waitForMs: 200 },
    { targetSelector: "[data-target-here]", title: "Second", body: "Two.", advance: "next" },
  ],
});
const wait = (ms) => ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const escape = () => ui.act(async () => { document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });

test("stuck (the step's route never matches): no card, and Escape ends the tour", async () => {
  globalThis.__AT_ROUTE = false;
  let closed = 0;
  const v = ui.mountNode(ui.runner(FLOW("/app/spark/contacts?tab=all"), () => { closed += 1; }));
  await wait(50);
  assert.doesNotMatch(v.host.textContent, /Open your contacts/, "no step card (the stuck state)");
  assert.equal(v.host.querySelector("[data-walk-stuck]"), null, "not yet the could-not-be-shown card");
  await escape();
  assert.equal(closed, 1, "Escape ends the tour");
  assert.equal(ui.isInteractiveCompleted("stuck-test"), false, "ending a stuck tour is not finishing it");
  v.unmount();
});

test("stuck: after about 4 s a small card says the step could not be shown, and End tour ends it", async () => {
  globalThis.__AT_ROUTE = false;
  let closed = 0;
  const v = ui.mountNode(ui.runner(FLOW("/app/spark/contacts?tab=all"), () => { closed += 1; }));
  await wait(ui.STUCK_CARD_MS - 800);
  assert.equal(v.host.querySelector("[data-walk-stuck]"), null, "not before the wait");
  await wait(1200);
  const card = v.host.querySelector("[data-walk-stuck]");
  assert.ok(card, "the card shows");
  assert.match(card.textContent, /This step could not be shown/);
  const end = card.querySelector("[data-walk-end-tour]");
  assert.equal(end?.textContent, "End tour");
  await ui.act(async () => { end.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  assert.equal(closed, 1, "End tour ends the tour");
  assert.equal(ui.isInteractiveCompleted("stuck-test"), false);
  v.unmount();
});

test("a step that shows its card is unchanged: the step card, no stuck card, Escape does nothing", async () => {
  globalThis.__AT_ROUTE = true;
  let closed = 0;
  const v = ui.mountNode(ui.runner(FLOW("/app"), () => { closed += 1; }));
  await wait(100);
  assert.match(v.host.textContent, /Open your contacts/, "the step's card shows");
  assert.equal(v.host.querySelector("[data-walk-stuck]"), null);
  await escape();
  assert.equal(closed, 0, "Escape keeps today's behavior on a shown card");
  v.unmount();
});
