// test/social-connect-account-step.test.mjs
//
// 16 Nov 2026 (D-SOCIAL-CONNECT-NO-ACCOUNT-CHOICE-RAW-ERROR, MASTER_DEFECT_REGISTER).
// Brandon, production IA Portal, Social Hub > LinkedIn > Connect: "It didn't even
// give me the option to switch it just automatically used what I was signed in
// as." LinkedIn's sign-in has no setting that makes it ask which account, and
// Meta says apps should give people their own way to switch. So Connect on
// LinkedIn, Facebook and Instagram first says which account will be used, with
// a sign-out link (new tab), Continue and Cancel; and the Social Channels banner
// for a refused connect is plain words, never the code.
//
// MUTATIONS (each made, red here, restored):
//   M1 openOAuthPopup opens the window straight away (no accountStepFor)  -> "Connect shows the step first" red
//   M2 the banner back to `Could not connect ${platform}: ${reason}`        -> "banner never shows the code" red
//   M3 the sign-out link without target="_blank"                          -> "sign-out opens a new tab" red
//   M4 the How To LinkedIn steps lose Sign out of LinkedIn                 -> "How To" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ACCOUNT_STEP, accountStepFor, connectRefusedBanner } from "../src/lib/socialConnectAccount.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const PAGE = read("src/pages/myBrand/SocialChannelsPage.tsx");

test("the step's words: which account, how to use another, the network's own sign-out", () => {
  const li = accountStepFor("linkedin");
  assert.equal(li.title, "Connect LinkedIn");
  assert.equal(li.lines[0], "LinkedIn will use the account you're signed in to in this browser. To use a different one, sign out of LinkedIn first.");
  assert.equal(li.signOutLabel, "Sign out of LinkedIn");
  assert.equal(li.signOutUrl, "https://www.linkedin.com/m/logout/");
  const fb = accountStepFor("facebook");
  assert.match(fb.lines[0], /^Facebook will use the account you're signed in to in this browser\./);
  assert.equal(fb.signOutLabel, "Open Facebook to sign out");
  assert.equal(fb.signOutUrl, "https://www.facebook.com/");
  const ig = accountStepFor("instagram");
  assert.match(ig.lines[0], /^Instagram connects through Facebook\./);
  assert.equal(accountStepFor("x"), null, "X opens straight away (hidden network)");
  for (const step of Object.values(ACCOUNT_STEP)) {
    const words = [step.title, ...step.lines, step.signOutLabel].join(" ");
    assert.ok(!/[–—]/.test(words), "no em or en dash");
    assert.ok(!/tenant|credits/i.test(words), "banned word");
  }
});

test("Connect shows the step first; Continue opens the sign-in window, Cancel closes", () => {
  const open = PAGE.slice(PAGE.indexOf("function openOAuthPopup("), PAGE.indexOf("function launchOAuthPopup("));
  assert.match(open, /accountStepFor\(platform\)/);
  assert.match(open, /setAccountStep\(\{ platform, step \}\)/);
  assert.ok(!/window\.open\(/.test(open), "Connect opens the window before the step");
  const launch = PAGE.slice(PAGE.indexOf("function launchOAuthPopup("));
  assert.match(launch.slice(0, 1500), /window\.open\(/);
  assert.match(PAGE, /onContinue=\{\(\) => launchOAuthPopup\(accountStep\.platform\)\}/);
  assert.match(PAGE, /onCancel=\{\(\) => setAccountStep\(null\)\}/);
  // The card still calls the same Connect (the page picker branch keeps its line).
  assert.match(PAGE, /onConnect=\{\(\) => openOAuthPopup\(def\.key\)\}/);
});

test("sign-out opens a new tab; the dialog has Continue and Cancel", () => {
  const dlg = PAGE.slice(PAGE.indexOf("function AccountStepDialog("));
  assert.match(dlg, /href=\{step\.signOutUrl\}\s+target="_blank"\s+rel="noopener noreferrer"/);
  assert.match(dlg, />\s*Continue\s*</);
  assert.match(dlg, />\s*Cancel\s*</);
  assert.match(dlg, /role="dialog"/);
});

test("banner never shows the code: the popup's plain title, and where to look", () => {
  assert.equal(
    connectRefusedBanner({ platform: "linkedin", error: "no_administered_organization", message: "This LinkedIn account does not manage a company page" }),
    "This LinkedIn account does not manage a company page. The LinkedIn window says how to fix it.",
  );
  assert.equal(connectRefusedBanner({ platform: "facebook", error: "callback_failed" }), "Facebook did not connect. The Facebook window says how to fix it.");
  assert.ok(!/_/.test(connectRefusedBanner({ platform: "x_y", error: "no_managed_pages" })));
  assert.match(PAGE, /setError\(connectRefusedBanner\(data\)\)/);
  assert.ok(!/Could not connect \$\{platform\}: \$\{reason\}/.test(PAGE), "the code banner is back");
});

test("How To: connect with the right account, LinkedIn and Facebook", () => {
  const src = read("src/help/howto/creative-studio-posts.ts");
  assert.match(src, /press Sign out of LinkedIn first/);
  assert.match(src, /Press Continue\. A LinkedIn window opens\./);
  assert.match(src, /This LinkedIn account does not manage a company page/);
  assert.match(src, /heading: "Steps: connect Facebook or Instagram, with the right account"/);
  assert.match(src, /press Open Facebook to sign out/);
  const part = src.split("Steps: connect your LinkedIn company page")[1].split("Steps: write and schedule")[0];
  assert.ok(!/[–—]/.test(part), "no em or en dash in the connect steps");
});

test("Tour: Social Hub tells the Connect step; the help index is current", () => {
  const tour = read("src/journeys/content/arionPages.ts");
  assert.match(tour, /title: "Connecting a channel"/);
  assert.match(tour, /Sign out of LinkedIn \(or Open Facebook to sign out\), then Continue/);
  // The stop names no control, so the generated index is unchanged; ask-argus-help-index's --check proves it is current.
});
