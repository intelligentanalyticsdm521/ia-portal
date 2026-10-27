// The chat changes a role's Playbook (Brandon, 27 Oct 2026). LUMEN answers
// with what changes (Was / Now) and ONE action of kind "playbook"; the yes
// approves that version on platform-api, Not now rejects it, and "Open the
// Playbook" opens the role's Playbook, whose History shows each version's
// date, who made and approved it, the reason and every Was / Now.
// The pure readers are driven; the screens are source checks (the repo's way).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  normalizeAnswer, isPlaybookAction, playbookUpdatedWords, PLAYBOOK_NOT_NOW_WORDS, PLAYBOOK_OPEN_LABEL, actionCall,
} from "../src/lib/askArgus.ts";
import { normalizeKnowledge, historyDate, changesOf, KNOWLEDGE_PATHS } from "../src/lib/agentKnowledge.ts";

const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const page = read("pages/argus/AskArgusPage.tsx");
const modal = read("components/argus/knowledge/RoleKnowledgeModal.tsx");

const DOC = "e5555555-5555-4555-8555-555555555555";
const LUMEN_ANSWER = {
  data: {
    ok: true,
    answer: "ARION's Blog Posts read your Playbook. You want: Brandon's Take 3 times a month, always on a Thursday morning.\n\nWhat changes:\n\nWas: Brandon's Take: 2 times a month.\nNow: Brandon's Take: 3 times a month, on Thursday mornings.",
    message: "ARION's Blog Posts read your Playbook. You want: Brandon's Take 3 times a month, always on a Thursday morning.",
    code: "playbook_proposed", agent: "ARION", role_name: "Blog Posts",
    work: { kind: "playbook_change", role_key: "arion.blog", agent: "arion" },
    links: [{ label: "ARION's Blog Posts' Playbook", to: "/app/services/argus_agent_arion?tab=know&job=arion.blog" }],
    proposed_action: {
      id: `playbook:${DOC}`, kind: "playbook", label: "Update the Playbook",
      words: "Your yes makes this the Playbook ARION follows from now on. The old version stays in its history.",
      ask: "Update the Playbook?", agent: "arion", role: "arion.blog", document_id: DOC,
    },
  },
};

test("LUMEN's Playbook answer reads as its own card: the action names the version, no draft card", () => {
  const a = normalizeAnswer(LUMEN_ANSWER);
  assert.ok(a);
  assert.equal(a.draft, null, "a Playbook change is not a draft");
  assert.match(a.text, /^ARION's Blog Posts read your Playbook\. You want: /);
  assert.match(a.text, /Was: Brandon's Take: 2 times a month\.\nNow: Brandon's Take: 3 times a month, on Thursday mornings\./);
  assert.equal(a.action.kind, "playbook");
  assert.equal(a.action.documentId, DOC);
  assert.equal(a.action.role, "arion.blog");
  assert.equal(a.action.label, "Update the Playbook");
  assert.equal(a.action.words, "Your yes makes this the Playbook ARION follows from now on. The old version stays in its history.");
  assert.equal(isPlaybookAction(a.action), true);
  assert.equal(isPlaybookAction({ ...a.action, documentId: null }), false);
  assert.equal(isPlaybookAction({ ...a.action, kind: null }), false);
});

test("the yes's words come from platform-api's approve answer", () => {
  assert.equal(playbookUpdatedWords({ approved: { document_id: DOC, kind: "playbook", version: 4 } }), "Updated. Version 4 is now the Playbook.");
  assert.equal(playbookUpdatedWords({ data: { playbook: { active: { version: 7 } } } }), "Updated. Version 7 is now the Playbook.");
  assert.equal(playbookUpdatedWords(null), "Updated. The new version is now the Playbook.");
  assert.equal(PLAYBOOK_NOT_NOW_WORDS, "Not now: the Playbook stays as it was.");
  assert.equal(PLAYBOOK_OPEN_LABEL, "Open the Playbook");
  assert.equal(KNOWLEDGE_PATHS.decide("arion.blog", DOC, "approve"), `/me/team/arion.blog/knowledge/${DOC}/approve`);
});

test("THE GUARD: the chat's yes on a Playbook goes to platform-api's approve, Not now to reject, and never through Research", () => {
  assert.match(page, /if \(isPlaybookAction\(m\.action\)\) \{ await decidePlaybook\(chatId, m, "approve"\); return; \}/);
  assert.match(page, /if \(isPlaybookAction\(m\.action\)\) \{ void decidePlaybook\(chatId, m, "reject"\); return; \}/);
  assert.match(page, /const out = await knowledgeApi\.decide\(a\.role!, a\.documentId!, which\);/);
  assert.match(page, /result: which === "approve" \? playbookUpdatedWords\(out\) : PLAYBOOK_NOT_NOW_WORDS/);
  // The yes is only made from the confirm path (actionCall still guards every other action).
  assert.equal(actionCall({ id: "x", path: null, body: null, done: false }, false), null);
});

test("the card: Not now instead of No, and Open the Playbook after the yes opens the role's Playbook", () => {
  assert.match(page, /\{isPlaybookAction\(a\) \? "Not now" : "No"\}/);
  assert.match(page, /onClick=\{\(\) => onOpenPlaybook\(a\.role!\)\}[^>]*data-open-playbook>\{PLAYBOOK_OPEN_LABEL\}/);
  assert.match(page, /<RoleKnowledgeModal role=\{playbookOpen\} roleName=\{knowledgeRoleName\(playbookOpen\)\} initialTab="playbook"/);
});

test("History rows carry the version, the date, who made and approved it, the reason and each Was / Now", () => {
  const k = normalizeKnowledge({
    playbook: { active: { document_id: DOC, version: 4, status: "active", body_md: "# Blog" }, proposed: [] },
    learnings: { active: null, proposed: [] },
    history: [
      {
        document_id: DOC, kind: "playbook", version: 4, status: "active", source: "agent",
        created_at: "2026-10-27T15:00:00Z", created_by: "ARION",
        reason: "You want Brandon's Take 3 times a month, always on a Thursday morning.",
        changes: [{ was: " Brandon's Take: 2 times a month. ", now: "Brandon's Take: 3 times a month, on Thursday mornings." }, { was: "", now: "" }, "junk"],
        decided_by: "Brandon Sheriff", decided_at: "2026-10-27T15:05:00Z",
      },
      { document_id: "x", kind: "playbook", version: 3, status: "superseded", source: "owner", created_at: "2026-10-20T15:00:00Z", created_by: "Brandon Sheriff", reason: null },
    ],
  });
  const [now, old] = k.history;
  assert.equal(now.version, 4);
  assert.equal(now.decided_by, "Brandon Sheriff");
  assert.equal(now.decided_at, "2026-10-27T15:05:00Z");
  assert.deepEqual(now.changes, [{ was: "Brandon's Take: 2 times a month.", now: "Brandon's Take: 3 times a month, on Thursday mornings." }]);
  assert.deepEqual(old.changes, []);
  assert.equal(old.decided_by, null);
  assert.equal(historyDate("2026-10-27T15:00:00Z"), "Oct 27, 2026");
  assert.equal(historyDate("nope"), "");
  assert.deepEqual(changesOf(null), []);
});

test("the modal's History shows the date, who, the reason and each Was / Now", () => {
  assert.match(modal, />History</);
  assert.match(modal, /data-history-date>\{historyDate\(h\.created_at\)\}/);
  assert.match(modal, /Made by \$\{h\.created_by\}/);
  assert.match(modal, /approved by \$\{h\.decided_by\}/);
  assert.match(modal, /data-history-reason>\{h\.reason\}/);
  assert.match(modal, /<span className="font-semibold">Was:<\/span> \{c\.was \|\| "\(not in the Playbook\)"\}/);
  assert.match(modal, /<span className="font-semibold">Now:<\/span> \{c\.now \|\| "\(taken out\)"\}/);
});
