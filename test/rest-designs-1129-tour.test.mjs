// test/rest-designs-1129-tour.test.mjs - PBP-38 (design decisions 28 Nov 2026, Wave 7): the Tour's "This stop
// could not be shown" card offers Next as well as End tour. The pattern of test/tour-dimmed-no-card.test.mjs:
// esbuild bundles the REAL GuidedTour in a MemoryRouter; atRoute is stubbed so a stop on "/never" is never
// reached (stuck) and a stop on "/app" is.
//
// MUTATION-TESTED: `{stepIdx + 1 < tour.steps.length && (` changed to `{false && (` -> test 1 red; restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { GuidedTour, TOUR_STUCK_MS } from "./src/components/GuidedTour.tsx";
      export { TOUR_STUCK_MS };
      export function runner(tour, onClose) {
        return createElement(MemoryRouter, { initialEntries: ["/app"] },
          createElement("button", { "data-target-here": "" }, "Target"),
          createElement(GuidedTour, { tour, open: true, onClose }));
      }
    `,
    stubs: {
      "lib/routeMatch": "export function atRoute(route) { return route !== '/never'; }",
      "hooks/useSparkApi": "export function useSparkApi() { return { ready: false }; }",
    },
  });
});
after(() => { dom.window.close(); });

const wait = (ms) => ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); });

test("Next on the could-not-be-shown card shows the next stop's card; the tour goes on", async () => {
  const closed = [];
  const tour = { id: "tour-stuck-next", title: "Consulting: Tour", steps: [
    { targetSelector: "[data-target-here]", route: "/never", title: "First stop", body: "Never reached." },
    { targetSelector: "[data-target-here]", route: "/app", title: "Second stop", body: "Here." },
  ] };
  const v = ui.mountNode(ui.runner(tour, (how) => closed.push(how)));
  await wait(ui.TOUR_STUCK_MS + 400);
  const card = v.host.querySelector("[data-tour-stuck]");
  assert.ok(card, "stuck on stop 1");
  const next = card.querySelector("[data-tour-stuck-next]");
  assert.equal(next?.textContent, "Next");
  assert.ok(card.querySelector("[data-tour-end]"), "End tour is still there");
  await ui.act(async () => { next.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  await wait(900);
  assert.equal(v.host.querySelector("[data-tour-stuck]"), null, "the stuck card is gone");
  assert.match(v.host.textContent, /Second stop/, "stop 2 shows its card");
  assert.deepEqual(closed, [], "nothing ended");
  v.unmount();
});

test("the last stop's could-not-be-shown card has End tour only", async () => {
  const tour = { id: "tour-stuck-last", title: "Consulting: Tour", steps: [{ targetSelector: "[data-target-here]", route: "/never", title: "Only stop", body: "x" }] };
  const v = ui.mountNode(ui.runner(tour, () => {}));
  await wait(ui.TOUR_STUCK_MS + 400);
  const card = v.host.querySelector("[data-tour-stuck]");
  assert.ok(card);
  assert.equal(card.querySelector("[data-tour-stuck-next]"), null);
  assert.ok(card.querySelector("[data-tour-end]"));
  v.unmount();
});
