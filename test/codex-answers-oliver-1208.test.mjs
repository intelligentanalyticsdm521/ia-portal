// Brandon's answers, 8 Dec 2026 (Q8, Q5, Q16, Q17). Pure-function and source assertions; no server, no database.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ADD_DOORS, initialAddState, saveProblems, toSaveBody } from "../src/lib/customers/addCustomerModel.ts";
import { conversationRows, requestRows, mergeWaiting, waitingWords, WAITING_ROUTE } from "../src/lib/waitingOnReply.ts";
import { severalShortcut, SEVERAL_LABEL } from "../src/lib/proposalFlow/startModel.ts";
import { putBackAsk, versionLine, outlineOf, versionsPath, restorePath, versionPath } from "../src/lib/templateVersions.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// ── Q8 ──────────────────────────────────────────────────────────────────────
test("Q8: Contacts > + New customer opens on Individual; Companies still opens on Business", () => {
  assert.equal(ADD_DOORS["oliver-customers"].type, "individual");
  assert.equal(initialAddState(ADD_DOORS["oliver-customers"]).type, "individual");
  assert.equal(ADD_DOORS["spark-companies"].type, "business");
});

test("Q8: the Individual form has one Business field that finds or creates a business, and a one-press switch", () => {
  const d = src("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(d, /label="Business \(optional\)"[^>]*allowCreate/);
  assert.match(d, /data-testid="add-switch-business"[\s\S]{0,200}patch\(\{ type: "business" \}\)/);
  assert.match(d, /resolveCompanyChoice\(\{ accountId: null, name: s\.worksAccountName, createNew: true \}, post\)/);
  assert.match(d, /id: "individual"|value: "individual"/);
});

test("Q8: a new business typed on the form is allowed to save; text typed and never picked is not", () => {
  const s = initialAddState(ADD_DOORS["oliver-customers"]);
  s.person.first = "Dana";
  assert.deepEqual(saveProblems(s), []);
  s.worksAccountName = "Northgate"; // typed, not picked
  assert.match(saveProblems(s).join(" "), /Pick the business from the list, or choose Add as a new business/);
  s.works = true; s.worksNew = true; // "Add ... as a new business" pressed
  assert.deepEqual(saveProblems(s), []);
  const body = toSaveBody({ ...s, worksAccountId: 77, worksNew: false }, ADD_DOORS["oliver-customers"]);
  assert.equal(body.works_at.account_id, 77);
});

// ── Q5 ──────────────────────────────────────────────────────────────────────
test("Q5: one list merges Conversations and Service Requests, longest wait first", () => {
  const c = conversationRows([
    { key: "text:1", who: "Pat", preview: "Are you coming Friday?", channel: "text", unread: true, last_activity_at: "2026-12-08T10:00:00Z" },
    { key: "text:2", who: "Read already", preview: null, channel: "text", unread: false, last_activity_at: "2026-12-08T09:00:00Z" },
  ]);
  const r = requestRows([{ id: "j1", customerName: "Lee", service_name: "Mowing", createdAt: "2026-12-07T08:00:00Z" }]);
  assert.equal(c.length, 1, "a conversation already read is not waiting");
  const all = mergeWaiting(c, r);
  assert.deepEqual(all.map((x) => x.from), ["request", "conversation"]);
  assert.equal(all[0].href, "/app/services/oliver_service_requests?request=j1");
  assert.equal(all[1].href, "/app/services/spark_conversations");
});

test("Q5: the Needs you line says how many and where, in plain words", () => {
  const rows = mergeWaiting(
    conversationRows([{ key: "a", who: "A", preview: null, channel: "call", unread: true, last_activity_at: null }]),
    requestRows([{ id: "1" }, { id: "2" }]),
  );
  assert.deepEqual(waitingWords(rows), { title: "3 people are waiting on your reply", words: "1 in Conversations, 2 in Service Requests" });
  assert.equal(waitingWords(rows.slice(0, 1)).title, "1 person is waiting on your reply");
});

test("Q5: Home shows the line beside the other Needs you card, and its route is registered", () => {
  assert.match(src("src/pages/OverviewPage.tsx"), /<WaitingOnReplyNeedsYou \/>\s*\n\s*<TimeOffNeedsYou \/>/);
  assert.match(src("src/App.tsx"), new RegExp(`path="waiting-on-reply"`));
  assert.equal(WAITING_ROUTE, "/app/waiting-on-reply");
  const c = src("src/components/WaitingOnReply.tsx");
  assert.match(c, /WAITING_CONVERSATIONS_PATH/);
  assert.match(c, /WAITING_INQUIRIES_PATH/);
  assert.match(c, /\/jobs\?status=inquiry/);
  assert.match(c, /\/booking\/pending/);
});

// ── Q16 ─────────────────────────────────────────────────────────────────────
test("Q16: the shortcut needs two or more locations and says so otherwise", () => {
  assert.equal(SEVERAL_LABEL, "Proposal for several locations");
  assert.equal(severalShortcut(1).ok, false);
  assert.match(severalShortcut(1).words, /one location/);
  assert.equal(severalShortcut(4).ok, true);
  assert.match(severalShortcut(4).words, /tick the locations \(this customer has 4\), measure each map and review each one/);
});

test("Q16: the template picker carries the shortcut, and it forces the maps and the locations step", () => {
  const s = src("src/components/proposalFlow/ProposalStart.tsx");
  assert.match(s, /data-testid="proposal-several"/);
  assert.match(s, /const needs = several \|\| templateNeedsMaps\(/);
  assert.match(s, /severalShortcut\(steps\.includes\("locations"\) \? locations\.length : 1\)/);
});

// ── Q17 ─────────────────────────────────────────────────────────────────────
test("Q17: version words and paths", () => {
  assert.equal(versionsPath("abc"), "/proposal-templates/abc/versions");
  assert.equal(versionPath("abc", "v1"), "/proposal-templates/abc/versions/v1");
  assert.equal(restorePath("abc", "v1"), "/proposal-templates/abc/versions/v1/restore");
  assert.match(versionLine({ version_number: 3, changed_by: "dana@example.com", changed_at: "2026-12-03T14:10:00Z" }), /^Update 3: dana@example\.com, Dec 3, 2026/);
  assert.match(versionLine({ version_number: 1, changed_by: null, changed_at: null }), /someone, date not recorded/);
});

test("Q17: Put back asks first, in the app's Just checking window", () => {
  const q = putBackAsk("RII Snow Removal", { version_number: 2 });
  assert.equal(q.title, "Put back the version from before update 2?");
  assert.match(q.body, /kept as a new version/);
  assert.equal(q.confirmLabel, "Yes, put it back");
  const p = src("src/design/ui/StudioTemplatePicker.tsx");
  assert.match(p, /setConfirm\(\{\s*\.\.\.q,/);
  assert.match(p, /<ConfirmDialog ask=\{confirm\}/);
  assert.match(src("src/components/ConfirmDialog.tsx"), /ask\.eyebrow \|\| "Just checking"/);
});

test("Q17: View reads a plain outline of the old template", () => {
  const doc = { sections: [{ label: "Service plan", columns: [{ widgets: [{ kind: "heading", props: { text: "Plan" } }, { kind: "paragraph", props: { text: "x" } }] }] }, { columns: [{ widgets: [{ kind: "heading", props: { text: "Terms" } }] }] }] };
  assert.deepEqual(outlineOf(doc), ["Service plan: 2 blocks", "Terms: 1 block"]);
  assert.deepEqual(outlineOf(null), []);
});

test("Q17: Document Studio's start screen wires Versions to the three routes", () => {
  const p = src("src/builder/proposal/ProposalStudio.tsx");
  assert.match(p, /startVersions=\{startVersions\}/);
  assert.match(p, /restorePath\(savedIdOf\(t\.id\) \|\| t\.id, v\.version_id\)/);
  assert.match(src("src/design/ui/DesignBuilder.tsx"), /versions=\{props\.startVersions\}/);
  assert.match(src("src/design/ui/StudioTemplatePicker.tsx"), /studio-template-version-putback/);
});

// ── How Tos (Gate B) ────────────────────────────────────────────────────────
test("How Tos say what an owner now sees, with no dollar figures", () => {
  assert.match(src("src/help/howto/oliver-basics.ts"), /opens on Individual/);
  assert.match(src("src/help/howto/contacts-companies.ts"), /Business \(optional\)/);
  assert.match(src("src/help/howto/find-your-way-around.ts"), /Waiting on your reply/);
  const q = src("src/help/howto/quotes-proposals.ts");
  assert.match(q, /Proposal for several locations/);
  assert.match(q, /Steps: see the versions of a template and put one back/);
  for (const f of ["oliver-basics", "contacts-companies", "find-your-way-around"]) {
    const added = src(`src/help/howto/${f}.ts`);
    assert.doesNotMatch(added.match(/Business \(optional\)[^"]*|Waiting on your reply[^"]*/g)?.join(" ") || "", /\$\d/);
  }
});
