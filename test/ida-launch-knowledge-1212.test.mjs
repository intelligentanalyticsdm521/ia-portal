// test/ida-launch-knowledge-1212.test.mjs - what IDA says about the launch as it really is (Brandon 12 Dec 2026:
// "make sure IDA herself and the knowledge base know the launch as it really is" before Tue 15 Dec).
//   1. IDA Basic lands each launch question on the right How To section (writing voice, SEO from our own data, booking and
//      shop, customer and crew apps, Plan with IDA, pay links, IDA Basic/Advanced/Ultra, the sign-in page, the bank window's
//      name, IDA AI and its sister company on a receipt).
//   2. The guard: IDA's words never promise what is not live: no one-time leads price, no Brand kit price, no crew-only
//      member price figure in How To words (on sale from 15 Dec; the screen shows it), no outside rank service, no date for IDA AI's separation, no dollar figures.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { grade } from "../scripts/ida-basic-eval.mjs";
import { HELP_TOPICS } from "../src/help/topics.ts";

const CASES = [
  // writing voice
  ["how do I make IDA write like me", "ida-voice#what-ida-s-writing-is-like-and-what-to-do-when-a-draft-is-off"],
  ["why does my blog post sound like a robot", "ida-voice#what-ida-s-writing-is-like-and-what-to-do-when-a-draft-is-off"],
  ["I'm having problems with my drafts not sounding like me", "trouble:learning"],
  // SEO from our own data
  ["where does my SEO data come from", "seo-basics#where-your-seo-numbers-come-from-and-how-often-they-update"],
  ["how often are my rankings checked", "seo-basics#where-your-seo-numbers-come-from-and-how-often-they-update"],
  ["does IDA use SE Ranking", "seo-basics#where-your-seo-numbers-come-from-and-how-often-they-update"],
  // booking, shop, apps
  ["how do my customers book online", "booking-customer-portal#make-a-booking-page"],
  ["how do I take bookings on my website", "booking-customer-portal#make-a-booking-page"],
  ["how do customers pay in my shop", "arion-basics#steps-set-up-the-shop-on-your-website"],
  ["how do I install the customer app", "booking-customer-portal#steps-hand-out-your-customer-app-crew-app-and-booking-links-your-apps"],
  ["how do my customers get the customer app", "booking-customer-portal#steps-hand-out-your-customer-app-crew-app-and-booking-links-your-apps"],
  // crew-only members (on sale from 15 Dec): the section answers with the rule
  ["how much does a crew member cost", "oliver-app-versions#add-another-crew-app-version-and-the-crew-member-price"],
  ["how do I add a crew only member", "oliver-app-versions#add-another-crew-app-version-and-the-crew-member-price"],
  // Plan with IDA, pay links
  ["what does plan with IDA do", "plan-your-social-media#what-it-is"],
  ["why is there no pay link on my invoice", "invoices-getting-paid#troubleshooting-invoices-and-payments"],
  // IDA levels
  ["what does IDA Advanced cost", "ask-argus-do-it#ida-levels-which-plans-ida-does-the-work-on"],
  ["what does IDA Ultra cost", "ask-argus-do-it#ida-levels-which-plans-ida-does-the-work-on"],
  ["which plan includes IDA Ultra", "ask-argus-do-it#ida-levels-which-plans-ida-does-the-work-on"],
  ["how do I upgrade to IDA Advanced", "ask-argus-do-it#ida-levels-which-plans-ida-does-the-work-on"],
  // brand kit and one-time leads: not on sale
  ["how much is the brand kit", "ai-website-build#the-brand-kit-card"],
  ["how much are one-time leads", "first-lead-run#steps-get-more-leads-a-leads-package-or-one-time-leads"],
  // sign-in, bank window, receipt
  ["why does the sign in page say Intelligent Analytics", "find-your-way-around#which-is-which-the-sign-in-page-and-who-runs-it"],
  ["why does Plaid say Intelligent Analytics", "bank-inbox#which-is-which-the-name-on-your-bank-s-sign-in-window"],
  ["why does my receipt say Intelligent Analytics", "choose-your-plans#which-is-which-ida-ai-and-its-sister-company-on-your-receipt-or-card-statement"],
];

describe("IDA Basic answers the launch questions", () => {
  for (const [q, expect] of CASES) {
    test(q, () => {
      const r = grade({ q, intent: "howto", expect });
      assert.equal(r.ok, true, `${q}: expected ${expect}, got ${r.got}`);
    });
  }
});

const everyWord = () => HELP_TOPICS.flatMap((t) => [t.title, t.short, t.answer, ...(t.asks || []), ...t.sections.flatMap((s) => [s.heading, ...(s.asks || []), ...(s.text || []), ...(s.steps || [])])].filter(Boolean).map((w) => [t.id, w]));

describe("IDA's words never promise what is not live", () => {
  const words = everyWord();
  const find = (re) => words.filter(([, w]) => re.test(w)).map(([id, w]) => `${id}: ${w.slice(0, 90)}`);
  test("no crew-only member price figure in the How To words (the screen shows it)", () => assert.deepEqual(find(/4\.99|crew[- ]only[^.]{0,40}\$/i), []));
  test("no one-time leads price ($1.50)", () => assert.deepEqual(find(/1\.50/), []));
  test("no Brand kit price", () => assert.deepEqual(find(/brand kit[^.]{0,60}\$\s?\d|\$\s?9\.99[^.]{0,40}brand kit/i), []));
  test("no outside rank service named", () => assert.deepEqual(find(/se ?ranking/i).filter((x) => !/does ida use se ranking|how do i switch off se ranking/i.test(x)), []));
  test("no dollar figure in the How To words", () => assert.deepEqual(words.filter(([, w]) => /\$\s?\d/.test(w)).map(([id, w]) => `${id}: ${w.slice(0, 90)}`).filter((x) => !/^stella-payroll:/.test(x)), []));
  test("no date for IDA AI's separation, and no promise of it", () => assert.deepEqual(find(/separat\w*[^.]{0,80}(dec|jan|feb|q1|2027)|(dec|jan|feb|q1|2027)[^.]{0,80}separat/i), []));
  // 13 Dec 2026: crew-only members are ON SALE from the 15 Dec release (Brandon: "Get it added and done"). The How To
  // states the rule and leaves the figure to the screen (no dollar figure in How To words, above).
  test("the crew version gives the crew-only rule (active, no business login = crew app only; has a business login = full user)", () => {
    const sec = HELP_TOPICS.find((t) => t.id === "oliver-app-versions").sections.find((s) => /crew-member price/.test(s.heading));
    const text = (sec.text || []).join(" ");
    assert.doesNotMatch(text, /no separate crew-member price/);
    assert.match(text, /only past the users your plan includes/);
    assert.match(text, /An active crew member counts as crew app only while their email has no business login/);
    assert.match(text, /Once they have a business login[^.]*\), they count as a full user, billed as an extra user past the included users/);
    assert.doesNotMatch(text, /invite them to the business side and they become/, "an invitation alone does not make a full user");
  });
  test("one-time leads are said to be not for sale", () => {
    const sec = HELP_TOPICS.find((t) => t.id === "first-lead-run").sections.find((s) => /one-time leads/.test(s.heading));
    assert.match((sec.steps || []).join(" "), /not on sale yet/);
  });
});
