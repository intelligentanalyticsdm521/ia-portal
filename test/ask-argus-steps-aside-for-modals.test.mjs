// The Ask ARGUS bubble steps aside while a modal is open (dev click 9 Nov 2026: in Finish setup the
// bubble sat on Save & Continue, and clicking Save opened Ask ARGUS). And the wizard header never
// shows an owner "Client Onboarding" or their business's raw id.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openModal, modalIsOpen, subscribeModalOpen } from "../src/lib/modalOpen.ts";

test("open, close: the signal follows, and listeners are told each time", () => {
  let told = 0;
  const off = subscribeModalOpen(() => { told += 1; });
  assert.equal(modalIsOpen(), false);
  const close = openModal();
  assert.equal(modalIsOpen(), true);
  close();
  assert.equal(modalIsOpen(), false);
  assert.equal(told, 2);
  off();
});

test("two overlapping modals: the first one's close does not bring the bubble back over the second", () => {
  const a = openModal();
  const b = openModal();
  a();
  a(); // a second close of the same modal is a no-op
  assert.equal(modalIsOpen(), true);
  b();
  assert.equal(modalIsOpen(), false);
});

test("IadmModal publishes while open; the bubble hides while a modal is open", () => {
  const modal = readFileSync(new URL("../src/components/IadmModal.tsx", import.meta.url), "utf8");
  assert.match(modal, /useEffect\(\(\) => \(open \? openModal\(\) : undefined\), \[open\]\);/);
  const bubble = readFileSync(new URL("../src/components/argus/ArgusChatbot.tsx", import.meta.url), "utf8");
  assert.match(bubble, /useSyncExternalStore\(subscribeModalOpen, modalIsOpen, modalIsOpenOnServer\)/);
  // Ask IDA (11 Nov 2026): the bubble shows while closed (or under the small chat), never while a modal is open.
  assert.match(bubble, /const showBubble = \(size === "closed" \|\| \(size === "small" && !isPhone\)\) && !modalOpen && !onChatPage;/);
  // 11 Nov 2026 (IDA apps): on a phone the tab bar's Ask opens the chat, so the bubble is not drawn there either.
  assert.match(bubble, /\{showBubble && !phoneBar && \(/);
});

test("the setup wizard header: Finish setup for an owner, Client Onboarding for the founder, never the id", () => {
  const src = readFileSync(new URL("../src/components/consulting/OnboardingWizardModal.tsx", import.meta.url), "utf8");
  assert.match(src, /eyebrow=\{`\$\{isFounder \? "Client Onboarding" : "Finish setup"\} · \$\{tenantName \|\| state\.profile\?\.business_name \|\| "your business"\}`\}/);
  assert.doesNotMatch(src, /eyebrow=\{`Client Onboarding · \$\{tenantName \|\| tenantId\}`\}/);
});
