// test/agents-phaseC2-fix-portal.test.mjs - the dev clicks of agents phase C
// round 2 (MASTER_DEFECT_REGISTER 2026-10-16 11:45Z-11:58Z) on the Portal side:
//   D-CHAT-DRAFT-MARKDOWN-RAW  the draft card is plain text, so a role's markdown
//                              marks (heading hashes, bold stars) never show raw
//                              (src/lib/askArgus.ts plainOf, applied in toDraft);
//   D-CHAT-NOTNOW-WHERE        after Not now the card says the draft waits in
//                              Needs you, not "Where it's kept: Social Content"
//                              (src/components/argus/AskArgusDraft.tsx waitsAt);
//   D-CHAT-PROJECT-NAME-CUT    a project named from a chat's title is cut at a
//                              word boundary, never mid-word (projectNameFor / cutAtWord).
//
// Mutations (each made once, this file red, restored byte for byte; scripts/dev/argus-team-mutation-check.mjs R15-R17):
//   askArgus.ts toDraft `return { text: plainOf(words), title, where };` -> `return { text: words, title, where };`
//   AskArgusDraft.tsx `const declinedTo = a.state === "declined" ? waitsAt : null;` -> `const declinedTo = null;`
//   askArgus.ts projectNameFor `cutAtWord(...)` -> `.slice(0, 60)`
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";

import { normalizeAnswer, plainOf, cutAtWord, projectNameFor } from "../src/lib/askArgus.ts";

const ROOT = process.cwd();
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { DraftAnswer } from "./src/components/argus/AskArgusDraft.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"' },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const noop = () => {};

const MARKED = "Irrigation Tune-Up: This Week's Most Requested Service\n\n## Why the Irrigation Tune-Up Is Booking Up Fast\n\nAs temperatures rise, **more yards** need water.\n\n- Sprinkler heads adjusted\n- Timers reset\n\n### Book This Week\n\nSpots are going quickly.";
const PLAIN = "Irrigation Tune-Up: This Week's Most Requested Service\n\nWhy the Irrigation Tune-Up Is Booking Up Fast\n\nAs temperatures rise, more yards need water.\n\n- Sprinkler heads adjusted\n- Timers reset\n\nBook This Week\n\nSpots are going quickly.";

test("plainOf: heading hashes and bold or italic marks come off; bullets, line breaks and the words stay", () => {
  assert.equal(plainOf(MARKED), PLAIN);
  assert.equal(plainOf("Plain words stay as they are.\n\n- one\n- two"), "Plain words stay as they are.\n\n- one\n- two");
  assert.equal(plainOf("Book *today* and _save_."), "Book today and save.");
  assert.equal(plainOf("5 * 3 = 15 and snake_case_names stay"), "5 * 3 = 15 and snake_case_names stay");
  assert.equal(plainOf("#hashtag stays, # alone stays"), "#hashtag stays, # alone stays");
});

test("MUTATION guard: the draft card's text is plain: LUMEN's draft with a role's markdown marks is drawn without them", () => {
  const a = normalizeAnswer({
    data: {
      answer: "ARION's Social Media wrote this draft:\n\n" + MARKED,
      message: "ARION's Social Media wrote this draft:",
      work: { kind: "social_post", role_key: "arion.social", agent: "arion" },
      draft: { text: MARKED, title: "Irrigation tune-ups", where: { label: "Social Content", to: "/app/services/my_brand_social_content" } },
      proposed_action: { id: "wa1.x.y", label: "Save to Social Content", words: "Your yes approves the post.", ask: "Save to Social Content?", agent: "arion", role: "arion.social" },
      links: [{ label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" }, { label: "Social Content", to: "/app/services/my_brand_social_content" }],
      sources: [], credits: 8,
    },
  });
  assert.ok(a && a.draft, "a work answer with a draft");
  assert.equal(a.draft.text, PLAIN);
  assert.equal(/##/.test(a.draft.text), false);
  assert.equal(a.text, "ARION's Social Media wrote this draft:", "the answer keeps only its lead line: the draft (with its marks) is drawn once, on the card");
  const html = ui.render(ui.DraftAnswer, { draft: a.draft, action: { ...a.action, state: "asking" }, onConfirm: noop, onDecline: noop });
  assert.equal(/##|\*\*/.test(html), false, "no raw marks on the card");
  assert.match(html, /Why the Irrigation Tune-Up Is Booking Up Fast/);
});

test("MUTATION guard: after Not now the card says the draft waits in Needs you, not where the door would have put it", () => {
  const draft = { text: "Spring is here: book your irrigation tune-up.", title: "Irrigation tune-ups", where: { label: "Social Content", to: "/app/services/my_brand_social_content" } };
  const action = { id: "wa1.x.y", label: "Save to Social Content", words: "Your yes approves the post.", ask: "Save to Social Content?", agent: "arion", role: "arion.social" };
  const needsYou = { label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" };
  const declined = ui.render(ui.DraftAnswer, { draft, action: { ...action, state: "declined" }, waitsAt: needsYou, onConfirm: noop, onDecline: noop });
  assert.match(declined, /You said no, so nothing was posted or sent\./);
  assert.match(declined, /It waits in <a [^>]*href="\/app\/services\/argus_agent_arion\?tab=needs-you&amp;job=arion.social"[^>]*>Needs you \(ARION\)<\/a>/);
  assert.equal(/Where it.s kept/.test(declined), false);
  // Before the decision, and after the yes, the door's place is where it is kept.
  const asking = ui.render(ui.DraftAnswer, { draft, action: { ...action, state: "asking" }, waitsAt: needsYou, onConfirm: noop, onDecline: noop });
  assert.match(asking, /Where it.s kept: <a [^>]*>Social Content<\/a>/);
  const done = ui.render(ui.DraftAnswer, { draft, action: { ...action, state: "done", result: "Saved to Social Content." }, waitsAt: needsYou, onConfirm: noop, onDecline: noop });
  assert.match(done, /Where it.s kept: <a [^>]*>Social Content<\/a>/);
  // No Needs you link known: the card keeps the door's place after Not now rather than saying nothing.
  const bare = ui.render(ui.DraftAnswer, { draft, action: { ...action, state: "declined" }, onConfirm: noop, onDecline: noop });
  assert.match(bare, /Where it.s kept: <a [^>]*>Social Content<\/a>/);
});

test("MUTATION guard: a project named from a chat's title is cut at a word boundary, never mid-word", () => {
  assert.equal(projectNameFor({ title: "Write a social post about our most popular service for this week." }), "Write a social post about our most popular service for this");
  assert.equal(projectNameFor({ title: "Fall clean-ups" }), "Fall clean-ups");
  assert.equal(projectNameFor({ title: "New chat" }), "New project");
  assert.equal(projectNameFor({ title: "Write a social post about our most popular serv…" }), "Write a social post about our most popular serv");
  assert.equal(cutAtWord("Supercalifragilisticexpialidocious words that run long", 10), "Supercalifragilisticexpialidocious");
  assert.equal(cutAtWord("A title, with punctuation at the cut, point here", 37), "A title, with punctuation at the cut");
  assert.equal(cutAtWord("A title, with punctuation at the cut, point here", 36), "A title, with punctuation at the");
  assert.equal(cutAtWord("Short", 60), "Short");
});
