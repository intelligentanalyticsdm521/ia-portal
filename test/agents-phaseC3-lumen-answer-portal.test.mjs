// test/agents-phaseC3-lumen-answer-portal.test.mjs - the skeptic's cross-repo pin for
// platform agents phase C round 3 (verdict S2, 16 Oct 2026).
//
// LUMEN_REAL is the exact JSON LUMEN's POST /api/v1/argus/research sends (the
// route's { data }, ok removed), produced by running LUMEN 7fa8c33
// src/services/argus/chatWork.js handOff() and confirm() against arion-api
// bfe3ba8's REAL run-role handler (lib/flowActions.js, lib/roles/runRole.js,
// lib/roles/contentRoles.js) with a stubbed database and stubbed doors: a social
// post and a blog post, each drafted in Ask me first and then the owner's yes.
// It carries LUMEN's new draft: { text, title, where } as well as work: { kind }.
//
// What this pins on the Portal (src/lib/askArgus.ts normalizeAnswer, actionCall,
// actionDoneWords; src/components/argus/AskArgusDraft.tsx DraftAnswer): the
// draft card shows the role's words once, the product's door as its one button,
// "Where it's kept" from LUMEN's draft.where, and after the yes the product's
// own sentence with no button.
//
// Mutation (made once, red, restored byte for byte): src/lib/askArgus.ts toDraft
// `words = str(d.text) || str(d.words)` -> `words = str(d.words)` (LUMEN's
// draft.text not read) -> this file RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";

import { normalizeAnswer, actionCall, actionDoneWords, RESEARCH_PATH } from "../src/lib/askArgus.ts";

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

const LUMEN_REAL = {
  "socialDrafted": {
    "data": {
      "tier": "model",
      "tools": [],
      "web": {
        "used": false,
        "provider": null,
        "note": null
      },
      "project_id": null,
      "agent": "ARION",
      "role_name": "Social Media",
      "work": {
        "kind": "social_post",
        "role_key": "arion.social",
        "agent": "arion"
      },
      "answer": "ARION's Social Media wrote this draft:\n\nSpring is here: book your irrigation tune-up.",
      "sources": [
        {
          "id": 1,
          "kind": "business",
          "label": "ARION's Social Media's draft (Needs you)",
          "route": "/app/services/argus_agent_arion?tab=needs-you&job=arion.social"
        }
      ],
      "credits": 8,
      "meter": {
        "research": 1,
        "role": {
          "agent": "arion",
          "role_key": "arion.social",
          "credits": 7
        }
      },
      "links": [
        {
          "label": "Needs you (ARION)",
          "to": "/app/services/argus_agent_arion?tab=needs-you&job=arion.social"
        },
        {
          "label": "Social Content",
          "to": "/app/services/my_brand_social_content"
        }
      ],
      "code": "drafted",
      "message": "ARION's Social Media wrote this draft:",
      "draft_refs": [
        "e0000077-0000-4000-8000-000000000077"
      ],
      "draft": {
        "text": "Spring is here: book your irrigation tune-up.",
        "title": "Irrigation tune-ups",
        "where": {
          "label": "Social Content",
          "to": "/app/services/my_brand_social_content"
        }
      },
      "proposed_action": {
        "id": "wa1.eyJ0IjoiYTAwMDAwNzctMDAwMC00MDAwLTgwMDAtMDAwMDAwMDAwMDc3IiwiciI6ImFyaW9uLnNvY2lhbCIsInJ1biI6ImMwMDAwMDc3LTAwMDAtNDAwMC04MDAwLTAwMDAwMDAwMDA3NyIsInciOiJzb2NpYWxfcG9zdCIsImV4cCI6MTc5Mjc1NDk2ODQ0M30.-47YhSxnURPWw0Oiw_clHevHq06q_9XMwocXtAglQrU",
        "label": "Save to Social Content",
        "words": "Your yes approves the post: ARION puts it in Social Content for its next post time.",
        "ask": "Save to Social Content?",
        "agent": "arion",
        "role": "arion.social"
      }
    }
  },
  "socialYes": {
    "data": {
      "tier": "own",
      "tools": [],
      "web": {
        "used": false,
        "provider": null,
        "note": null
      },
      "project_id": null,
      "credits": 0,
      "agent": "ARION",
      "role_name": "Social Media",
      "work": {
        "kind": "social_post",
        "role_key": "arion.social",
        "agent": "arion"
      },
      "sources": [
        {
          "id": 1,
          "kind": "business",
          "label": "ARION's Social Media's draft (Needs you)",
          "route": "/app/services/argus_agent_arion?tab=needs-you&job=arion.social"
        }
      ],
      "meter": {
        "research": 0,
        "role": {
          "agent": "arion",
          "role_key": "arion.social",
          "credits": 0
        }
      },
      "answer": "Saved to Social Content. Scheduled for Fri 17 Oct, 10:00.",
      "links": [
        {
          "label": "Social Content",
          "to": "/app/services/my_brand_social_content"
        }
      ],
      "code": "scheduled"
    }
  },
  "blogDrafted": {
    "data": {
      "tier": "model",
      "tools": [],
      "web": {
        "used": false,
        "provider": null,
        "note": null
      },
      "project_id": null,
      "agent": "ARION",
      "role_name": "Blog Posts",
      "work": {
        "kind": "blog_post",
        "role_key": "arion.blog",
        "agent": "arion"
      },
      "answer": "ARION's Blog Posts wrote this draft:\n\nSpring is here: book your irrigation tune-up.",
      "sources": [
        {
          "id": 1,
          "kind": "business",
          "label": "ARION's Blog Posts's draft (Needs you)",
          "route": "/app/services/argus_agent_arion?tab=needs-you&job=arion.blog"
        }
      ],
      "credits": 8,
      "meter": {
        "research": 1,
        "role": {
          "agent": "arion",
          "role_key": "arion.blog",
          "credits": 7
        }
      },
      "links": [
        {
          "label": "Needs you (ARION)",
          "to": "/app/services/argus_agent_arion?tab=needs-you&job=arion.blog"
        }
      ],
      "code": "drafted",
      "message": "ARION's Blog Posts wrote this draft:",
      "draft_refs": [
        "e0000077-0000-4000-8000-000000000077"
      ],
      "draft": {
        "text": "Spring is here: book your irrigation tune-up.",
        "title": "Irrigation tune-ups",
        "where": {
          "label": "Needs you (ARION)",
          "to": "/app/services/argus_agent_arion?tab=needs-you&job=arion.blog"
        }
      },
      "proposed_action": {
        "id": "wa1.eyJ0IjoiYTAwMDAwNzctMDAwMC00MDAwLTgwMDAtMDAwMDAwMDAwMDc3IiwiciI6ImFyaW9uLmJsb2ciLCJydW4iOiJjMDAwMDA3Ny0wMDAwLTQwMDAtODAwMC0wMDAwMDAwMDAwNzciLCJ3IjoiYmxvZ19wb3N0IiwiZXhwIjoxNzkyNzU0OTY4NDQ1fQ.zfHqXxowBPlSI3oqxi502vWxheMaFbDUr3gSTz_lLAo",
        "label": "Approve the blog post",
        "words": "Your yes approves the blog post. It goes on your website when you press \"Put it on your website\" in Needs you, or by itself when Blog Posts is set to Automatic.",
        "ask": "Approve the blog post?",
        "agent": "arion",
        "role": "arion.blog"
      }
    }
  },
  "blogYes": {
    "data": {
      "tier": "own",
      "tools": [],
      "web": {
        "used": false,
        "provider": null,
        "note": null
      },
      "project_id": null,
      "credits": 0,
      "agent": "ARION",
      "role_name": "Blog Posts",
      "work": {
        "kind": "blog_post",
        "role_key": "arion.blog",
        "agent": "arion"
      },
      "sources": [
        {
          "id": 1,
          "kind": "business",
          "label": "ARION's Blog Posts's draft (Needs you)",
          "route": "/app/services/argus_agent_arion?tab=needs-you&job=arion.blog"
        }
      ],
      "meter": {
        "research": 0,
        "role": {
          "agent": "arion",
          "role_key": "arion.blog",
          "credits": 0
        }
      },
      "answer": "Approved. It goes on your website when you press \"Put it on your website\".",
      "links": [
        {
          "label": "Needs you (ARION)",
          "to": "/app/services/argus_agent_arion?tab=needs-you&job=arion.blog"
        }
      ],
      "code": "approved"
    }
  }
};

test("LUMEN's real social post answer (7fa8c33 + arion bfe3ba8) draws the draft card: the words once, Save to Social Content, Where it's kept: Social Content; the yes says what ARION did, with no button", () => {
  const a = normalizeAnswer(LUMEN_REAL.socialDrafted);
  assert.ok(a.draft, "the draft card shows");
  assert.equal(a.draft.text, "Spring is here: book your irrigation tune-up.");
  assert.equal(a.draft.title, "Irrigation tune-ups");
  assert.deepEqual(a.draft.where, { label: "Social Content", to: "/app/services/my_brand_social_content" });
  assert.equal(a.text, "ARION's Social Media wrote this draft:", "the draft is not shown twice");
  assert.equal(a.action.label, "Save to Social Content");
  assert.deepEqual(a.links.map((l) => l.label), ["Needs you (ARION)"], "Social Content is under the card, not twice");
  const call = actionCall(a.action, true, {});
  assert.equal(call.path, RESEARCH_PATH);
  assert.equal(call.body.confirm_action_id, LUMEN_REAL.socialDrafted.data.proposed_action.id);
  const asking = ui.render(ui.DraftAnswer, { draft: a.draft, action: { ...a.action, state: "asking" }, onConfirm: noop, onDecline: noop });
  assert.equal((asking.match(/<button/g) || []).length, 2, "the door and Not now");
  assert.match(asking, />Save to Social Content</);
  assert.match(asking, /href="\/app\/services\/my_brand_social_content"/);
  const done = actionDoneWords(LUMEN_REAL.socialYes, a.action);
  // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the answer also carries contentPlan (null: this action made no month plan).
  assert.deepEqual(done, { ok: true, words: "Saved to Social Content. Scheduled for Fri 17 Oct, 10:00.", contentPlan: null, links: [{ label: "Social Content", to: "/app/services/my_brand_social_content" }] });
  const after = ui.render(ui.DraftAnswer, { draft: a.draft, action: { ...a.action, state: "done", result: done.words, resultLinks: done.links }, onConfirm: noop, onDecline: noop });
  assert.match(after, /Saved to Social Content\. Scheduled for Fri 17 Oct, 10:00\./);
  assert.equal(/<button/.test(after), false, "no button after the yes");
});

test("LUMEN's real blog post answer draws the draft card with Approve the blog post and Needs you as where it's kept; the yes says it waits for Put it on your website", () => {
  const a = normalizeAnswer(LUMEN_REAL.blogDrafted);
  assert.ok(a.draft);
  assert.equal(a.text, "ARION's Blog Posts wrote this draft:");
  assert.equal(a.action.label, "Approve the blog post");
  assert.deepEqual(a.draft.where, { label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.blog" });
  const done = actionDoneWords(LUMEN_REAL.blogYes, a.action);
  assert.equal(done.ok, true);
  assert.equal(done.words, "Approved. It goes on your website when you press \"Put it on your website\".");
});
