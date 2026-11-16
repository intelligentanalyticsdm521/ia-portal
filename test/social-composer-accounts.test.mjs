// test/social-composer-accounts.test.mjs: Social Hub > New post chooses the
// account per network (16 Nov 2026, lib/socialAccounts.ts).
//
// Brandon, 16 Nov 2026: "Then I need IDA AI to actually start running all of
// these socials for me". A business with two pages on one network (IA's and
// IDA AI's LinkedIn, say) must post to the page the person meant; the builder
// used to send every ticked network to the FIRST active connection
// (register D-SOCIAL-ONE-ACCOUNT-PER-NETWORK part 2).
//
// Pins:
//   1. one page per network: the same destination as before, nothing to choose;
//   2. two or more: nothing is sent for that network until a page is chosen,
//      and the chosen page is the one sent; a stale choice never counts;
//   3. names: the page name, else the @username;
//   4. the builder: destinations come from resolveDestinations, Post waits for
//      the choice, the question shows only for a network with 2+ pages, and the
//      old first-connection lookup is gone.
//
// MUTATIONS RUN (edit -> this test -> restore), 16 Nov 2026:
//   M1 resolveDestinations: 2+ pages -> the first page (the old silent pick)   -> test 2 RED
//   M2 accountsByNetwork: drop the status === "active" check                   -> test 1 RED
//   M3 SocialComposerModal canSubmit: drop resolved.unchosen.length === 0      -> test 4 RED
//   M4 SocialCalendarPage normalizePost: drop asset_ids                         -> test 5 RED
//   M5 prefillNetworks: ignore per_platform_body                                -> test 5 RED
//
// 5. (a FIX found on the way, D-SOCIAL-EDIT-IN-COMPOSER-DROPS-WORDS-AND-PICTURE):
//    Edit in composer opened a post with its main text only: its words per
//    network and its pictures were dropped (and a Social Hub draft, which has
//    no targets, opened with no network ticked). Now they come with it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  accountsByNetwork, accountName, accountQuestion, accountWord, needsAccountChoice, resolveDestinations, unchosenSentence,
  prefillNetworks,
} from "../src/lib/socialAccounts.ts";

const IA_LI = { connection_id: "11111111-1111-1111-1111-111111111111", platform: "linkedin", status: "active", display_name: "Intelligent Analytics" };
const IDA_LI = { connection_id: "22222222-2222-2222-2222-222222222222", platform: "linkedin", status: "active", display_name: "IDA AI" };
const FB = { connection_id: "33333333-3333-3333-3333-333333333333", platform: "facebook", status: "active", display_name: "IDA AI" };
const IG = { connection_id: "44444444-4444-4444-4444-444444444444", platform: "instagram", status: "active", account_username: "getidaai" };
const OLD_LI = { connection_id: "55555555-5555-5555-5555-555555555555", platform: "linkedin", status: "expired", display_name: "Old page" };

test("1. one page per network: the same destination as before, nothing to choose", () => {
  const conns = [FB, IG, IA_LI, OLD_LI];
  const r = resolveDestinations(["facebook", "instagram", "linkedin"], conns, {});
  assert.deepEqual(r.destinations, [
    { connection_id: FB.connection_id, platform: "facebook" },
    { connection_id: IG.connection_id, platform: "instagram" },
    { connection_id: IA_LI.connection_id, platform: "linkedin" },
  ]);
  assert.deepEqual(r.unchosen, []);
  const by = accountsByNetwork(conns);
  assert.equal(needsAccountChoice("linkedin", by), false, "an expired page is not a second choice");
  // A ticked network with no active page is left out, as before.
  assert.deepEqual(resolveDestinations(["x"], conns, {}).destinations, []);
});

test("2. two pages: nothing goes to that network until one is chosen; the chosen one is sent", () => {
  const conns = [IA_LI, IDA_LI, FB];
  const by = accountsByNetwork(conns);
  assert.equal(needsAccountChoice("linkedin", by), true);
  assert.equal(needsAccountChoice("facebook", by), false);

  const none = resolveDestinations(["linkedin", "facebook"], conns, {});
  assert.deepEqual(none.unchosen, ["linkedin"]);
  assert.deepEqual(none.destinations, [{ connection_id: FB.connection_id, platform: "facebook" }], "never a silent first pick");

  const ida = resolveDestinations(["linkedin", "facebook"], conns, { linkedin: IDA_LI.connection_id });
  assert.deepEqual(ida.unchosen, []);
  assert.deepEqual(ida.destinations[0], { connection_id: IDA_LI.connection_id, platform: "linkedin" });

  // A choice that is no longer an active page of that network does not count.
  const stale = resolveDestinations(["linkedin"], conns, { linkedin: OLD_LI.connection_id });
  assert.deepEqual(stale.unchosen, ["linkedin"]);
  const wrongNetwork = resolveDestinations(["linkedin"], conns, { linkedin: FB.connection_id });
  assert.deepEqual(wrongNetwork.unchosen, ["linkedin"]);
});

test("3. the words: page name, else @username; page or account; the question and the reminder", () => {
  assert.equal(accountName(IDA_LI), "IDA AI");
  assert.equal(accountName(IG), "@getidaai");
  assert.equal(accountName({ ...IG, account_username: "@getidaai" }), "@getidaai");
  assert.equal(accountName({ connection_id: "x", platform: "linkedin", status: "active" }), "Unnamed account");
  assert.equal(accountWord("linkedin"), "page");
  assert.equal(accountWord("facebook"), "page");
  assert.equal(accountWord("instagram"), "account");
  assert.equal(accountQuestion("linkedin", "LinkedIn"), "Post to which LinkedIn page?");
  assert.equal(accountQuestion("instagram", "Instagram"), "Post to which Instagram account?");
  const name = (p) => ({ linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram" })[p];
  assert.equal(unchosenSentence([], name), null);
  assert.equal(unchosenSentence(["linkedin"], name), "Choose which LinkedIn page this goes to.");
  assert.equal(unchosenSentence(["linkedin", "facebook", "instagram"], name), "Choose which LinkedIn page, Facebook page and Instagram account this goes to.");
  for (const s of [accountQuestion("linkedin", "LinkedIn"), unchosenSentence(["linkedin", "instagram"], name)]) {
    assert.ok(!/[—–]|tenant|credits/i.test(s), `screen words rule: ${s}`);
  }
});

test("4. the builder: destinations from resolveDestinations, Post waits for the choice, the question only for 2+ pages", () => {
  const src = fs.readFileSync(new URL("../src/components/myBrand/SocialComposerModal.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(src, /const destinationPayload = resolved\.destinations;/, "the payload is the resolved destinations");
  assert.ok(!/connections\.find\(\(c\) => c\.platform === p && c\.status === "active"\)/.test(src), "the old first-connection pick is gone");
  assert.match(src, /resolveDestinations\(destinations, connections, accountChoice\)/);
  const canSubmit = /const canSubmit = draft[\s\S]*?;\n/.exec(src)?.[0] || "";
  assert.match(canSubmit, /resolved\.unchosen\.length === 0/, "Post waits until every two-page network has its page");
  assert.match(src, /destinations\.has\(def\.key\) && needsAccountChoice\(def\.key, accountsOf\)/, "the question shows only for a ticked network with 2+ pages");
  assert.match(src, /data-account-choice=\{def\.key\}/);
  assert.match(src, /<option value="">Choose a \{accountWord\(def\.key\)\}<\/option>/, "no page is chosen for the person");
  assert.match(src, /unchosenSentence\(resolved\.unchosen, platformName\)/, "the reminder under the builder");
});

test("5. Edit in composer opens the post as it is: its words per network, its pictures, its networks", () => {
  // A Social Hub draft has no targets: its networks are the ones it has words for.
  assert.deepEqual(prefillNetworks({ platforms: [], per_platform_body: { linkedin: "Long", instagram: "Short", tiktok: "" } }), ["linkedin", "instagram"]);
  assert.deepEqual(prefillNetworks({ platforms: ["facebook"], per_platform_body: { linkedin: "Long" } }), ["facebook"], "a scheduled post keeps its own targets");
  assert.deepEqual(prefillNetworks(null), []);

  const cal = fs.readFileSync(new URL("../src/pages/myBrand/SocialCalendarPage.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const norm = /function normalizePost[\s\S]*?\n}\n/.exec(cal)?.[0] || "";
  assert.match(norm, /per_platform_body:/, "the calendar keeps the words per network");
  assert.match(norm, /asset_ids:/, "and the pictures");

  const src = fs.readFileSync(new URL("../src/components/myBrand/SocialComposerModal.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(src, /per_platform_body\?: Record<string, string> \| null;\n  asset_ids\?: string\[\];/, "the prefill carries both");
  assert.match(src, /prefillNetworks\(initialPost\)/, "the networks are ticked from the post");
  assert.match(src, /const own = draft\?\.captions \|\| initialPost\?\.per_platform_body \|\| \{\};/, "the words per network open in Customize per platform");
  assert.match(src, /\.\.\.\(initialPost\?\.asset_ids \|\| \[\]\)/, "the pictures are attached");
});
