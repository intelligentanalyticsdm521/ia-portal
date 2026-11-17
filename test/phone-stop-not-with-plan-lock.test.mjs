// test/phone-stop-not-with-plan-lock.test.mjs - D-PHONE-STOP-PLUS-PLAN-LOCK (walk 17 Nov 2026):
// Digital Presence > Creative Studio > Media Studio on a phone, for a business without Media Studio in its
// plan, showed BOTH the phone stop ("Open this on a tablet or computer ... Email me the link") and the
// "NOT IN YOUR PLAN ... View plans" lock. ServiceRouter wraps the page in PhonePageGate and PlanWall draws
// that page greyed under FeatureLocked's card, so both drew.
//
// Fix: FeatureLocked tells the page under it that it is locked (components/featureLockedContext.ts) and
// PhonePageGate stands aside there. Not in the plan: only the plan lock. In the plan: the phone stop, as before.
//
// esbuild bundles the REAL PlanWall, FeatureLocked and PhonePageGate (the ServiceRouter composition:
// PlanWall > PhonePageGate > page); the plan's answer, the breakpoint and the SPARK API are stubbed.
//
// MUTATION-TESTED: PhonePageGate back to `if (!isPhone) return <>{children}</>;` -> red (both show),
// restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app/services/my_brand_assets");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { PlanWall } from "./src/components/PlanWall.tsx";
      import { PhonePageGate } from "./src/components/mobile/PhoneStop.tsx";
      export function mediaStudio() {
        return createElement(MemoryRouter, { initialEntries: ["/app/services/my_brand_assets"] },
          createElement(PlanWall, { serviceKey: "my_brand_assets" },
            createElement(PhonePageGate, { title: "Media Studio", subtitle: "Creative Studio", noun: "design" },
              createElement("div", { "data-media-studio-page": "" }, "MEDIA STUDIO PAGE"))));
      }
    `,
    stubs: {
      "components/navVisibility": "export function planWallLocks() { return globalThis.__LOCKED; } export function requirementLabel() { return 'ARION Pro'; }",
      "hooks/useBreakpoint": "export function useIsPhone() { return globalThis.__PHONE; } export function useBreakpoint() { return { isPhone: globalThis.__PHONE }; }",
    },
    replace: {
      "hooks/useProductAccess": "export function useProductAccess() { return { payload: null, isOff: () => false, isLockedOnRail: () => null, viewingClient: false, ready: true }; } export default useProductAccess;",
      "hooks/useSparkApi": "const api = { ready: true, get: async () => null, post: async () => ({}) }; export function useSparkApi() { return api; }",
    },
  });
});
after(() => { dom.window.close(); });

const STOP_WORDS = /Open this on a tablet or computer/;

test("phone, Media Studio NOT in the plan: only the plan lock, no phone stop", () => {
  globalThis.__PHONE = true; globalThis.__LOCKED = true;
  const v = ui.mountNode(ui.mediaStudio());
  assert.match(v.host.querySelector("[data-feature-locked-heading]")?.textContent || "", /Not in your plan/, "the plan lock shows");
  assert.equal(v.host.querySelector("[data-phone-page-stop]"), null, "no phone stop beside it");
  assert.doesNotMatch(v.host.textContent, STOP_WORDS);
  assert.doesNotMatch(v.host.textContent, /Email me the link/);
  v.unmount();
});

test("phone, Media Studio in the plan: the phone stop, no plan lock (unchanged)", () => {
  globalThis.__PHONE = true; globalThis.__LOCKED = false;
  const v = ui.mountNode(ui.mediaStudio());
  assert.ok(v.host.querySelector("[data-phone-page-stop]"), "the phone stop shows");
  assert.match(v.host.textContent, STOP_WORDS);
  assert.equal(v.host.querySelector("[data-feature-locked-heading]"), null);
  assert.equal(v.host.querySelector("[data-media-studio-page]"), null, "the page itself is not drawn on a phone");
  v.unmount();
});

test("computer, not in the plan: the lock over the real page (unchanged)", () => {
  globalThis.__PHONE = false; globalThis.__LOCKED = true;
  const v = ui.mountNode(ui.mediaStudio());
  assert.ok(v.host.querySelector("[data-feature-locked-heading]"));
  assert.ok(v.host.querySelector("[data-media-studio-page]"), "the real page, greyed under the card");
  assert.equal(v.host.querySelector("[data-phone-page-stop]"), null);
  v.unmount();
});
