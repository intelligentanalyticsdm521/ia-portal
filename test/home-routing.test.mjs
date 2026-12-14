// Home build step 3 (HOME_TEAM): what an Ask IDA chat MADE opens in Home > Work / Plan (lib/idaRouting homeRouting);
// look-ups, failed and declined steps keep their product page. Codex build plan section 6; mockup approved 12 Dec 2026.
import test from "node:test";
import assert from "node:assert/strict";
import { homeHopHref, homeRouting } from "../src/lib/idaRouting.ts";

const hop = (over) => ({ product: "arion", what: "10 social posts", status: "waiting", href: "/app/services/arion_social?x=1", lookup: false, ...over });

test("waiting and asking items open Home > Work > Needs your OK", () => {
  assert.equal(homeHopHref(hop({ status: "waiting" })), "/app/overview?home=work&chip=needs");
  assert.equal(homeHopHref(hop({ status: "asking" })), "/app/overview?home=work&chip=needs");
});

test("allowed items open Scheduled, done items open Done", () => {
  assert.equal(homeHopHref(hop({ status: "allowed" })), "/app/overview?home=work&chip=scheduled");
  assert.equal(homeHopHref(hop({ status: "done" })), "/app/overview?home=work&chip=done");
});

test("look-ups, failed and declined keep their product page", () => {
  assert.equal(homeHopHref(hop({ status: "done", lookup: true })), null);
  assert.equal(homeHopHref(hop({ status: "failed" })), null);
  assert.equal(homeHopHref(hop({ status: "declined" })), null);
});

test("the Strategic Business Plan opens Home > Plan, even as a look-up", () => {
  assert.equal(homeHopHref(hop({ href: "/app/services/argus_chat?view=plan", lookup: true })), "/app/overview?home=plan");
  assert.equal(homeHopHref(hop({ href: "/app/services/argus_chat?x=1&view=plan&piece=arion" })), "/app/overview?home=plan");
  assert.equal(homeHopHref(hop({ href: "/app/services/argus_chat?view=planner", status: "failed" })), null);
});

test("homeRouting keeps the product page as record and leaves the rest alone", () => {
  assert.equal(homeRouting(null), null);
  const r = homeRouting({ idaLine: "Read the request: 2 things to do", hops: [hop({}), hop({ what: "Who owes", lookup: true, status: "done", href: "/app/services/oliver_invoices" })] });
  assert.equal(r.idaLine, "Read the request: 2 things to do");
  assert.equal(r.hops[0].href, "/app/overview?home=work&chip=needs");
  assert.equal(r.hops[0].record, "/app/services/arion_social?x=1");
  assert.equal(r.hops[1].href, "/app/services/oliver_invoices");
  assert.equal("record" in r.hops[1], false);
});
