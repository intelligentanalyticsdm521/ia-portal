// D-NEWSLETTER-TO-STUDIO-SITE (17 Nov 2026): Newsletter Studio says where an issue goes
// on a website built in Website Studio (its Newsletters page, shown at the next Publish),
// in the screen, the Tour, the How To and IDA Basic's troubleshooting.
// MUTATION-TESTED (each broken on purpose, red, restored):
//   the web-draft note shown as "did not save"       -> "a draft that went with a note is never 'did not save'"
//   Post to my website now ignores wp_warning        -> "Post to my website now says what the website said"
//   AREAS.newsletter removed                         -> "I'm having problems with my newsletter starts at the website step"
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOPIC } from "../src/help/howto/newsletter-studio.ts";
import { idaBasic } from "../src/lib/idaBasic/engine.ts";
import { AREAS } from "../src/lib/idaBasic/areas.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const page = read("src/pages/spark/SparkNewsletterPage.tsx");

test("a draft that went with a note is never 'did not save': the note rides on the saved message", () => {
  assert.match(page, /if \(\(r as any\)\?\.warning\) setActionError\(`Saved\. The website draft did not save:/);
  assert.match(page, /else if \(\(r as any\)\?\.note\) webNote\.current = String\(\(r as any\)\.note\);/);
  assert.match(page, /is saved as a draft\.\$\{webNote\.current \? ` \$\{webNote\.current\}` : ""\}/);
  assert.match(page, /is published\.` : "Published\."\}\$\{webNote\.current/);
});

test("Post to my website now says what the website said (a Website Studio site: at the next Publish)", () => {
  assert.match(page, /const note = \(r\?\.data \?\? r\)\?\.wp_warning; return note \? `Issue #\$\{n\.issue_number\} is posted to your website\. \$\{note\}`/);
  assert.match(page, /It is posted on your website now \(a website built in Website Studio shows it at its next Publish\)/);
});

test("the How To says where it goes, with the real path and words, and the Tour stop says it too", () => {
  const s = TOPIC.sections.find((x) => x.heading === "Steps: where your newsletter goes on your website");
  assert.ok(s, "the section exists");
  const all = s.steps.join("\n");
  assert.match(all, /Newsletters page/);
  assert.match(all, /Digital Presence → Website → Posts/);
  assert.match(all, /Publish now/);
  assert.match(all, /WordPress website: the issue is a post on your WordPress site, as before/);
  assert.equal(TOPIC.updated, "2026-11-17");
  assert.ok(TOPIC.sections.some((x) => x.heading === "Troubleshooting: your newsletter"));
  assert.match(read("src/journeys/content/sparkPages.ts"), /each issue is a post on your Newsletters page \(Website → Posts\) and shows at your next Publish/);
});

test("I'm having problems with my newsletter starts at the website step, in its own area", () => {
  assert.equal(AREAS.newsletter.section, "newsletter-studio#troubleshooting-your-newsletter");
  const r = idaBasic("I'm having problems with my newsletter not showing on my website", []);
  assert.equal(r.kind, "trouble");
  assert.equal(r.area, "newsletter");
  assert.match(r.text, /Where it goes is Website only or Both/);
  assert.match(r.text, /press Publish now/);
});
