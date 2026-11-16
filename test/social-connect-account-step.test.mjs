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
// 16 Nov 2026 evening (D-SOCIAL-CONNECT-FORCED-SIGNOUT-STEP). Brandon: "The linked
// in it still tried to force my login, I cancelled it but its super annoying."
// Connect and Reconnect now open the sign-in at once; the step is offered only by
// the card's small link "Use a different LinkedIn account" / "Use a different
// Facebook account".
//
// MUTATIONS (each made, red here, restored):
//   M1 openOAuthPopup shows the step again (setAccountStep before the window)  -> "Connect opens the sign-in at once" red
//   M2 the banner back to `Could not connect ${platform}: ${reason}`            -> "banner never shows the code" red
//   M3 the sign-out link without target="_blank"                              -> "sign-out opens a new tab" red
//   M4 the How To LinkedIn steps lose Use a different LinkedIn account         -> "How To" red
//   M5 the card's switch link shown on a connected card                        -> "the link sits under Connect" red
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
  assert.equal(li.title, "Use a different LinkedIn account");
  assert.equal(li.switchLabel, "Use a different LinkedIn account");
  assert.equal(accountStepFor("facebook").switchLabel, "Use a different Facebook account");
  assert.equal(accountStepFor("instagram").switchLabel, "Use a different Facebook account");
  assert.match(li.lines[0], /^LinkedIn signs in with the account you're signed in to in this browser\. To use a different one, press Sign out of LinkedIn/);
  assert.equal(li.signOutLabel, "Sign out of LinkedIn");
  assert.equal(li.signOutUrl, "https://www.linkedin.com/m/logout/");
  const fb = accountStepFor("facebook");
  assert.match(fb.lines[0], /^Facebook signs in with the account you're signed in to in this browser\./);
  assert.equal(fb.signOutLabel, "Open Facebook to sign out");
  assert.equal(fb.signOutUrl, "https://www.facebook.com/");
  const ig = accountStepFor("instagram");
  assert.match(ig.lines[0], /^Instagram connects through Facebook, with the Facebook account/);
  assert.equal(accountStepFor("x"), null, "X has no switch link (hidden network)");
  for (const step of Object.values(ACCOUNT_STEP)) {
    const words = [step.title, step.switchLabel, ...step.lines, step.signOutLabel].join(" ");
    assert.ok(!/[–—]/.test(words), "no em or en dash");
    assert.ok(!/tenant|credits/i.test(words), "banned word");
  }
});

test("Connect opens the sign-in at once; the step only from the switch link; its Connect opens the window, Cancel closes", () => {
  const open = PAGE.slice(PAGE.indexOf("function openOAuthPopup("), PAGE.indexOf("function openAccountSwitch("));
  assert.ok(!/setAccountStep|accountStepFor/.test(open), "Connect stops at the account step again");
  assert.match(open, /launchOAuthPopup\(platform\)/);
  const sw = PAGE.slice(PAGE.indexOf("function openAccountSwitch("), PAGE.indexOf("function launchOAuthPopup("));
  assert.match(sw, /setAccountStep\(\{ platform, step \}\)/);
  const launch = PAGE.slice(PAGE.indexOf("function launchOAuthPopup("));
  assert.match(launch.slice(0, 1500), /window\.open\(/);
  assert.match(PAGE, /onSwitchAccount=\{\(\) => openAccountSwitch\(def\.key\)\}/);
  assert.match(PAGE, /onContinue=\{\(\) => launchOAuthPopup\(accountStep\.platform\)\}/);
  assert.match(PAGE, /onCancel=\{\(\) => setAccountStep\(null\)\}/);
  // The card still calls the same Connect (the page picker branch keeps its line).
  assert.match(PAGE, /onConnect=\{\(\) => openOAuthPopup\(def\.key\)\}/);
});

test("the link sits under Connect / Reconnect, never on a connected card", () => {
  const card = PAGE.slice(PAGE.indexOf("function ChannelCard("), PAGE.indexOf("function AccountStepDialog("));
  assert.match(card, /\{!locked && !comingSoon && state !== "active" && switchLabel && onSwitchAccount && \(/);
  assert.match(card, /data-tour="social-account-switch"/);
  assert.match(card, /\{switchLabel\}/);
});

test("sign-out opens a new tab; the dialog has Connect and Cancel", () => {
  const dlg = PAGE.slice(PAGE.indexOf("function AccountStepDialog("));
  assert.match(dlg, /href=\{step\.signOutUrl\}\s+target="_blank"\s+rel="noopener noreferrer"/);
  assert.match(dlg, /<Plug className="h-3\.5 w-3\.5" \/>\s*Connect\s*</);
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
  assert.match(src, /press Connect\. A LinkedIn window opens straight away/);
  assert.match(src, /press Use a different LinkedIn account under Connect instead/);
  assert.ok(!/Press Continue/.test(src), "the How To still says Continue");
  assert.match(src, /This LinkedIn account does not manage a company page/);
  assert.match(src, /heading: "Steps: connect Facebook or Instagram, with the right account"/);
  assert.match(src, /press Use a different Facebook account under Connect instead\. It offers Open Facebook to sign out/);
  const part = src.split("Steps: connect your LinkedIn company page")[1].split("Steps: write and schedule")[0];
  assert.ok(!/[–—]/.test(part), "no em or en dash in the connect steps");
});

test("Tour: Social Hub tells the Connect step; the help index is current", () => {
  const tour = read("src/journeys/content/arionPages.ts");
  assert.match(tour, /title: "Connecting a channel"/);
  assert.match(tour, /opens the sign-in straight away/);
  assert.match(tour, /press Use a different LinkedIn account \(or Use a different Facebook account\) under Connect/);
  // The stop names no control, so the generated index is unchanged; ask-argus-help-index's --check proves it is current.
});
