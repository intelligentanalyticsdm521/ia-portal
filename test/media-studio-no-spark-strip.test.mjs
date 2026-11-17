// test/media-studio-no-spark-strip.test.mjs - D-MEDIA-STUDIO-SPARK-STRIP-WITHOUT-SPARK (walk 17 Nov 2026):
// Digital Presence > Creative Studio > Media Studio on an ARION-only business (the rail says "SPARK is not
// part of your plan") showed the SPARK usage strip at the top: EMAILS 0/5,000, SMS 0/0, CONTACTS 0/1,000,
// LEAD INBOX 0/250. Media Studio draws SparkPageShell, whose header draws UsageChip on every page.
//
// Fix: UsageChip draws nothing when the rail's own answer (useProductAccess().isLockedOnRail("spark")) says
// SPARK is not part of the plan. Undecided (null) and a business with SPARK keep the strip.
//
// esbuild bundles the REAL UsageChip; the SPARK API, the breakpoint and the product answer are stubbed.
//
// MUTATION-TESTED: `if (!usage || noSpark) return null;` back to `if (!usage) return null;` -> red
// ("no SPARK strip"), restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app/services/my_brand_assets");
const USAGE = {
  data: {
    tier: "lite",
    usage: { emails_sent: 0, sms_sent: 0, contacts_count: 0, leads_issued: 0 },
    limits: { emails_per_month: 5000, sms_per_month: 0, contacts_max: 1000 },
    lead_inbox: { count: 0, cap: 250, unlimited: false },
  },
};

let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { UsageChip } from "./src/components/spark/UsageChip.tsx";
      export function chip() { return createElement(MemoryRouter, { initialEntries: ["/app/services/my_brand_assets"] }, createElement(UsageChip)); }
    `,
    replace: {
      "hooks/useSparkApi": `
        const api = { ready: true, get: async (p) => { globalThis.__CALLS = (globalThis.__CALLS || 0) + 1; return globalThis.__USAGE; } };
        export function useSparkApi() { return api; }`,
      "hooks/useBreakpoint": "export function useBreakpoint() { return { isPhone: false, isTablet: false, isDesktop: true }; } export function useIsPhone() { return false; }",
      "hooks/useProductAccess": `
        export function useProductAccess() {
          return { isLockedOnRail: (p) => (p === "spark" ? globalThis.__SPARK_LOCKED : false), isOff: () => false, viewingClient: false, payload: null, ready: true };
        }
        export default useProductAccess;`,
    },
  });
});
after(() => { dom.window.close(); });

const settle = async () => { for (let i = 0; i < 6; i += 1) await ui.act(async () => { await new Promise((r) => setTimeout(r, 5)); }); };

test("an ARION-only business (SPARK not part of the plan): Media Studio shows no SPARK strip", async () => {
  globalThis.__USAGE = USAGE; globalThis.__SPARK_LOCKED = true;
  const v = ui.mountNode(ui.chip());
  await settle();
  assert.equal(v.host.querySelector("[data-usage-strip]"), null, "no SPARK strip");
  assert.doesNotMatch(v.host.textContent, /Emails|Contacts|Lead Inbox/i);
  v.unmount();
});

test("a business with SPARK keeps the strip (Emails, SMS, Contacts, Lead Inbox)", async () => {
  globalThis.__USAGE = USAGE; globalThis.__SPARK_LOCKED = false;
  const v = ui.mountNode(ui.chip());
  await settle();
  const strip = v.host.querySelector("[data-usage-strip]");
  assert.ok(strip, "the strip shows");
  assert.match(strip.textContent, /Emails/);
  assert.match(strip.textContent, /Contacts/);
  assert.ok(strip.querySelector('[data-usage-meter="lead_inbox"]'));
  v.unmount();
});

test("undecided (no answer yet) keeps the strip: never a lock on 'we don't know'", async () => {
  globalThis.__USAGE = USAGE; globalThis.__SPARK_LOCKED = null;
  const v = ui.mountNode(ui.chip());
  await settle();
  assert.ok(v.host.querySelector("[data-usage-strip]"));
  v.unmount();
});
