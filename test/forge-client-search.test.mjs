// HESTIA Phase 3, stream R — the forge-api client and the Overview's search
// (2026-10-10). Pinned by what the browser sends and what the person reads.
//
//   x-tenant-key   the client sent x-tenant-id; the platform convention, and
//                  what forge-api reads first, is x-tenant-key
//   truncated      the search API says which groups it cut at 25; the client
//                  dropped that, so a partial list looked complete
//   the sentence   when the API explains a refusal, that sentence is shown
//                  instead of "Unable to load … (400)"
//   one call       Mark reviewed is the server's single action, not a note
//                  followed by a patch
//
// MUTATION-TESTED (broken on purpose, the catching test named):
//   · the client back to sending x-tenant-id              -> "every call names the organization with x-tenant-key"
//   · globalSearch dropping the API's truncated list       -> "search keeps the API's truncated groups"
//   · describeError ignoring the API's sentence            -> "a refusal the API explained is shown in its words"
import { test } from "node:test";
import assert from "node:assert/strict";
import { ForgeApiError, globalSearch, listEntity, createEntityRow, markReviewed } from "../src/lib/forgeApi.ts";
import { describeError } from "../src/pages/forge/forgeErrors.ts";
import { searchKindLabel, truncatedSearchNotice } from "../src/pages/forge/forgeSearch.ts";

const P = { baseUrl: "https://forge.example", bearerToken: "tok", tenantId: "a0000001-0000-0000-0000-000000000001" };

/** Replace fetch for one call; record what was sent; answer with `reply`. */
async function withFetch(reply, fn) {
  const sent = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push({ url, init });
    const { status = 200, body = {} } = typeof reply === "function" ? reply(url, init) : reply;
    return {
      ok: status >= 200 && status < 300, status, statusText: `status ${status}`,
      json: async () => body,
    };
  };
  try { return { result: await fn(), sent }; } finally { globalThis.fetch = real; }
}

test("every call names the organization with x-tenant-key", async () => {
  const { sent } = await withFetch({ body: { data: [], total: 0 } }, () => listEntity(P, "clients"));
  const h = sent[0].init.headers;
  assert.equal(h["x-tenant-key"], P.tenantId);
  assert.equal(h["x-tenant-id"], undefined, "the old header is not sent alongside it");
  assert.equal(h.Authorization, "Bearer tok");
});

test("search keeps the API's truncated groups", async () => {
  const hits = [{ entity: "clients", id: 1, label: "Ann Smith", detail: "Ames" }];
  const { result } = await withFetch({ body: { data: hits, truncated: ["clients"] } }, () => globalSearch(P, "smith"));
  assert.deepEqual(result, { hits, truncated: ["clients"] });
  const older = await withFetch({ body: { data: hits } }, () => globalSearch(P, "smith"));
  assert.deepEqual(older.result.truncated, [], "an API that sends no flag is read as nothing cut");
});

test("a refusal the API explained is shown in its words", async () => {
  const refusal = { status: 400, body: { error: "missing_required_field", field: "amount", message: "Fill in the amount, then save again." } };
  const { result } = await withFetch(refusal, () => createEntityRow(P, "donations", { person_id: 1 }).catch((e) => e));
  assert.ok(result instanceof ForgeApiError);
  assert.equal(result.status, 400);
  assert.equal(result.message, "missing_required_field");
  assert.equal(result.userMessage, "Fill in the amount, then save again.");
  assert.equal(result.field, "amount");
  assert.equal(describeError(result, "this donation"), "Fill in the amount, then save again.");

  // Without a sentence, and for server failures, the old wording stands.
  assert.equal(describeError(new ForgeApiError(400, "no_fields_supplied"), "this donation"), "Unable to load this donation (400).");
  assert.equal(describeError(new ForgeApiError(500, "internal_error", { userMessage: "x" }), "this donation"),
    "Unable to load this donation (500).", "a 5xx never passes a message through");
  assert.equal(describeError(new ForgeApiError(403, "read_only"), "this donation"), "You do not have access to this donation.");
});

test("Mark reviewed is one call to the server's own action", async () => {
  const { sent } = await withFetch({ body: { ok: true, note_id: 9 } }, () => markReviewed(P, "people", 42));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://forge.example/forge/people/42/mark-reviewed");
  assert.equal(sent[0].init.method, "POST");
});

test("search results are labeled in words, and a cut list says so", () => {
  assert.equal(searchKindLabel("providers"), "Provider");
  assert.equal(searchKindLabel("volunteers"), "Volunteer");
  assert.equal(searchKindLabel("something_else"), "Record");
  assert.equal(truncatedSearchNotice([]), null);
  assert.equal(truncatedSearchNotice(undefined), null);
  assert.equal(truncatedSearchNotice(["clients"]), "Showing the first 25 clients. Type more of the name to narrow the search.");
  assert.equal(truncatedSearchNotice(["clients", "providers", "volunteers"]),
    "Showing the first 25 clients, providers and volunteers. Type more of the name to narrow the search.");
});


test("the search speaks the organization's own record names", async () => {
  const { searchPlaceholder } = await import("../src/pages/forge/forgeSearch.ts");
  const names = (k) => (k === "clients" ? { singular: "Participant", plural: "Participants" }
    : { singular: k[0].toUpperCase() + k.slice(1, -1), plural: k[0].toUpperCase() + k.slice(1) });
  assert.equal(searchKindLabel("clients", names), "Participant");
  assert.equal(searchKindLabel("something_else", names), "Record", "an unknown group is still a Record");
  assert.equal(truncatedSearchNotice(["clients", "funders"], 25, names),
    "Showing the first 25 participants and funders. Type more of the name to narrow the search.");
  assert.equal(searchPlaceholder(names), "Search participants, providers, funders, volunteers…");
  assert.equal(searchPlaceholder(), "Search clients, providers, funders, volunteers…", "the standard words without names");
});

// Clicked 31 Oct (book Test 30.4): Overview > Find anyone > Ada Fernsby opened
// her volunteer record, and Close left the person on the Volunteers list, the
// search gone. A hit now carries where it was found, and Close goes back there.
// MUTATION-TESTED: the Overview link without state -> red; closeRecord without
// returnToFromState -> red; returnToFromState accepting any string -> red.
test("a record opened from Find anyone closes back to the Overview", async () => {
  const { readFileSync } = await import("node:fs");
  const { returnToFromState } = await import("../src/pages/forge/forgeSearch.ts");
  assert.equal(returnToFromState({ returnTo: "/app/services/forge/hestia" }), "/app/services/forge/hestia");
  assert.equal(returnToFromState(null), null, "opened from its own list: Close stays on the list");
  assert.equal(returnToFromState({ returnTo: "https://elsewhere.example/" }), null, "never a full URL");
  assert.equal(returnToFromState({ returnTo: 42 }), null);
  const overview = readFileSync(new URL("../src/pages/forge/ForgeOverviewPage.tsx", import.meta.url), "utf8");
  assert.match(overview, /<Link to=\{href\} state=\{\{ returnTo: location\.pathname \}\}/);
  const page = readFileSync(new URL("../src/pages/forge/ForgeEntityPage.tsx", import.meta.url), "utf8");
  assert.match(page, /const closeRecord = \(\) => \{[\s\S]{0,200}returnToFromState\(location\.state\)[\s\S]{0,60}navigate\(back\)/);
});

// Clicked 31 Oct (book Test 30.10): Funders > Blackhawk Community Trust >
// Funding applications > Open closed onto the Funding Applications list, not
// back on the funder. A record opened from another (an Open on a tab, a linked
// name on the Overview) carries where it was opened, and Close goes back there.
// MUTATION-TESTED: either Link without state={backHere} -> red.
test("a record opened from another record opens on top of it, on the same page, and closes back to it", async () => {
  /* 31 Oct this navigated to the other record's page and Close came back;
     13 Nov (Brandon, walk B2) it opens as a window on top instead: "We would
     want the modal to pop up but stay on the page they are already on." */
  const { readFileSync } = await import("node:fs");
  const modal = readFileSync(new URL("../src/pages/forge/ForgeRecordModal.tsx", import.meta.url), "utf8");
  assert.match(modal, /const \[peek, setPeek\] = useState<\{ entity: EntityKey; id: string \} \| null>\(null\);/);
  assert.match(modal, /<button type="button" onClick=\{\(\) => setPeek\(href\)\}/, "a linked name on the Overview tab");
  assert.match(modal, /onClick=\{\(\) => setPeek\(\{ entity: def\.entity, id: String\(r\[rcfg\.pk\]\) \}\)\}/, "Open on a related tab");
  assert.match(modal, /\{peek && \(\s*<ForgeRecordModal[\s\S]{0,200}onClose=\{\(\) => setPeek\(null\)\}/, "closing it shows this record again");
  assert.match(modal, /if \(editing \|\| creating \|\| editingChild \|\| merging \|\| peek\) return;/, "one Escape closes only the top window");
  assert.doesNotMatch(modal, /<Link to=/, "nothing in a record leaves the page");
});
