// test/oliver-crew-only-members-screens.test.mjs - crew-only members, $4.99 (Brandon, 11 Dec 2026: "Automatic:
// no business login"). A crew member whose email has no business login is crew app only ($4.99 past the plan's
// included users); with a business login they are a full user ($15). The screens say so and set nothing by hand.
//
// What is pinned: Your apps shows the crew-member line once its price is decided (and priceWords shows a decided
// price, never a pending one); the Workers list has a Plan seat column that shows the API's words; there is NO
// setting for it (no switch, no new route); the plan words name $4.99 beside the $15; the add-on sits next to
// Extra user on Plan & Pricing; a crew-only way up is the main button like the extra user.
// MUTATIONS (made, red, restored): the `!member.pending` test removed -> "Your apps shows the line"; the Plan seat
// column removed -> "Workers list"; the /crew/ in addonButton's regex removed -> "crew-only way up".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { priceWords } from "../src/lib/appVersions.ts";
import { wayUpButtons } from "../src/lib/planLimit.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => readFileSync(path.join(ROOT, f), "utf8");

test("a decided crew-only price is shown, a pending one never", () => {
  assert.deepEqual(priceWords({ amount: 4.99, per: "month", pending: false, note: "n" }), { amount: "$4.99 /mo", note: "n" });
  assert.equal(priceWords({ amount: 4.99, per: "month", pending: true, note: "n" }), null);
});

test("Your apps shows the crew-member line when the price is decided, in the rule's words", () => {
  const page = src("src/pages/oliver/OliverAppVersionsPage.tsx");
  assert.match(page, /member && !member\.pending/);
  assert.match(page, /Crew members with no business login: \$\{member\.amount\.toFixed\(2\)\} a month each, only past your plan's included users/);
  assert.match(page, /With a business login they are full users \(\$15 a month each past the included users\)/);
});

test("Workers list: a Plan seat column with the API's words, and no setting for it", () => {
  const page = src("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(page, /key: "seat", header: "Plan seat"/);
  assert.match(page, /seat_words/);
  assert.match(page, /seat_note/);
  const col = page.slice(page.indexOf('key: "seat"'), page.indexOf('key: "locations"'));
  assert.doesNotMatch(col, /onClick|checkbox|<input|patch\(|put\(|post\(/i, "worked out from the email, never set by hand");
  assert.doesNotMatch(page, /crew_only["']?\s*[:=]\s*(true|false)/, "no crew-only field is written");
});

test("the plan words name the crew-only member beside the extra user", () => {
  const u = src("src/pages/oliver/OliverUsagePage.tsx");
  for (const n of ["1 user", "5 users", "10 users"]) assert.ok(u.includes(`"${n} ($15 each extra user, $4.99 each crew-only member)"`), n);
  assert.ok(u.includes("$4.99 each crew-only member\", lite"));
});

test("Plan & Pricing sells Crew-only member right after Extra user", () => {
  const o = src("src/lib/addonOffers.ts");
  assert.match(o, /"oliver_additional_seats", "oliver_crew_members", "oliver_booking_pages_addon"/);
});

test("a crew-only way up is the main button, like the extra user", () => {
  const ctx = { tier: "pro", prices: { plans: { business: 279.99 } } };
  const cap = { setting: "CAP_USERS_ENFORCE", limit: 5, used: 5, unit: "users", wayUp: { kind: "addon", label: "Add a crew-only member", priceMonthly: 4.99 }, sentence: "s" };
  const [first] = wayUpButtons(cap, ctx);
  assert.equal(first.label, "Add a crew-only member");
  assert.equal(first.detail, "$4.99 a month");
  assert.equal(first.addon, false, "solid, not the dashed add-on button");
  const user = wayUpButtons({ ...cap, wayUp: { kind: "addon", label: "Add an extra user", priceMonthly: 15 } }, ctx)[0];
  assert.equal(user.addon, false);
});

test("Team Access says crew app only is automatic: no switch, no role", () => {
  const page = src("src/pages/oliver/OliverTeamAccessPage.tsx");
  assert.match(page, /data-team-access-crew-only/);
  assert.match(page, /Crew app only<\/strong>: an active crew member who is not on this list has no business login\. Past your plan's included users they cost \$4\.99 a month/);
  assert.match(page, /const VALID_ROLES|role: "admin" \| "accountant"/, "the roles stay admin and accountant");
  assert.doesNotMatch(page, /crew_only|"crew"/, "no crew role is added");
});
