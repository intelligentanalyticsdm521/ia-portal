// test/social-channels-reconnect-post-numbers.test.mjs
//
// 16 Nov 2026, Meta App Review decision A4 (knowledge base sales-and-marketing/
// meta-app-review-2026-11-16/meta-review-answers.md). Facebook post numbers need
// Meta's read_insights, which the Facebook connect asks only from platform-api
// e8bfb4e. A Facebook connection made before that publishes fine but its post
// numbers stay empty, so the Social Channels Facebook card says "Reconnect to get
// Facebook post numbers" with a Reconnect button, ONLY when the stored grant
// (core.tenant_social_connection.scopes_granted) lacks read_insights.
//
// MUTATIONS (each made, red here, restored):
//   M1 needsPostNumbersReconnect always false             -> "old Facebook grant" + "card: old grant" red
//   M2 the platform check dropped (any network)           -> "only Facebook" + "card: ... Instagram card" red
//   M3 the card's Reconnect button calls onDisconnect     -> "card: old grant" red
//   M4 the How To section removed                         -> "How To" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { needsPostNumbersReconnect } from "../src/pages/myBrand/socialGrant.ts";
import { ChannelCard } from "../src/pages/myBrand/SocialChannelsPage.tsx";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

const OLD_FB = "pages_show_list,pages_manage_posts,pages_read_engagement,pages_manage_metadata,pages_read_user_content,business_management";
const NEW_FB = "pages_show_list,pages_manage_posts,pages_read_engagement,read_insights,pages_read_user_content,business_management,public_profile";

test("old Facebook grant (no read_insights) asks for a reconnect; a grant with it does not", () => {
  assert.equal(needsPostNumbersReconnect({ platform: "facebook", status: "active", scopes_granted: OLD_FB }), true);
  assert.equal(needsPostNumbersReconnect({ platform: "facebook", status: "active", scopes_granted: null }), true, "nothing stored: numbers cannot be read");
  assert.equal(needsPostNumbersReconnect({ platform: "facebook", status: "active", scopes_granted: NEW_FB }), false);
  assert.equal(needsPostNumbersReconnect({ platform: "facebook", status: "active", scopes_granted: "read_insights pages_show_list" }), false, "space-separated too");
  assert.equal(needsPostNumbersReconnect({ platform: "facebook", status: "active", scopes_granted: "read_insights_x" }), true, "a whole name, not a prefix");
});

test("only Facebook, and only an active connection", () => {
  for (const platform of ["instagram", "linkedin", "x"]) {
    assert.equal(needsPostNumbersReconnect({ platform, status: "active", scopes_granted: OLD_FB }), false, platform);
  }
  assert.equal(needsPostNumbersReconnect({ platform: "facebook", status: "expired", scopes_granted: OLD_FB }), false, "expired already says reconnect");
  assert.equal(needsPostNumbersReconnect(null), false);
});

const FB_DEF = { key: "facebook", name: "Facebook", brand: "#1877F2", initials: "f" };
function conn(scopes, platform = "facebook") {
  return {
    connection_id: "c1", platform, external_account_id: "123", page_id: "123", display_name: "Cold Start Test Co",
    account_username: null, expires_at: null, scopes_granted: scopes, status: "active",
    connected_at: "2026-11-01T10:00:00Z", last_refreshed_at: null, last_refresh_error: null,
  };
}
function card(connection, def = FB_DEF) {
  const calls = [];
  const el = ChannelCard({
    def, connection, busy: false, disconnectBusy: false,
    onConnect: () => calls.push("connect"), onDisconnect: () => calls.push("disconnect"),
  });
  return { html: renderToStaticMarkup(el), el, calls };
}
function buttons(el, out = []) {
  if (!el || typeof el !== "object") return out;
  if (Array.isArray(el)) { for (const c of el) buttons(c, out); return out; }
  if (el.type === "button") out.push(el);
  buttons(el.props?.children, out);
  return out;
}
const textOf = (el) => (el == null || typeof el === "boolean" ? "" : typeof el !== "object" ? String(el) : Array.isArray(el) ? el.map(textOf).join("") : textOf(el.props?.children));

test("card: old grant shows the words, a Reconnect that opens the connect, and keeps Disconnect", () => {
  const { html, el, calls } = card(conn(OLD_FB));
  assert.match(html, /Reconnect to get Facebook post numbers/);
  assert.match(html, /Connected as @Cold Start Test Co/);
  const bs = buttons(el);
  const reconnect = bs.find((b) => /Reconnect/.test(textOf(b)));
  assert.ok(reconnect, "a Reconnect button");
  reconnect.props.onClick();
  assert.deepEqual(calls, ["connect"], "Reconnect opens the Facebook connect");
  assert.ok(bs.some((b) => /Disconnect/.test(textOf(b))), "Disconnect stays");
  assert.ok(!/[–—]/.test("Reconnect to get Facebook post numbers"));
});

test("card: a grant with read_insights, and the Instagram card, show neither", () => {
  for (const [c, def] of [[conn(NEW_FB), FB_DEF], [conn(OLD_FB, "instagram"), { key: "instagram", name: "Instagram", brand: "#E4405F", initials: "IG" }]]) {
    const { html, el } = card(c, def);
    assert.ok(!/post numbers/.test(html), `${def.key}: no reconnect line`);
    assert.ok(!buttons(el).some((b) => /Reconnect/.test(textOf(b))), `${def.key}: no Reconnect button`);
  }
});

test("How To: Social Hub help says how to get Facebook post numbers, in screen words", () => {
  const src = read("src/help/howto/creative-studio-posts.ts");
  assert.match(src, /heading: "Steps: get your Facebook post numbers"/);
  assert.match(src, /If the Facebook card says Reconnect to get Facebook post numbers, press Reconnect on that card\./);
  const section = src.split("Steps: get your Facebook post numbers")[1].split("Steps: write and schedule")[0];
  assert.ok(!/[–—]/.test(section), "no em or en dash in the new steps");
});
