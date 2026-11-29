// The "Sending domain" card (Settings -> SPARK -> Senders; Brandon 27 Oct 2026,
// SCOPE_LEADGEN_SENDING_DOMAINS_AND_MAILBOXES): the words it shows, and that the
// Senders page carries it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dollars, priceLine, dayLabel, freeEmailLine, statusLabel, mailboxLine, refusalBody, refusalMessage, RAMP_SENTENCE } from "../src/lib/sendingDomain.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("prices: first year and renewal in dollars", () => {
  assert.equal(dollars(1499), "$14.99");
  assert.equal(priceLine({ first_year_cents: 1499, renewal_cents: 1799 }), "$14.99 the first year, then $17.99 a year");
  assert.equal(priceLine({ first_year_cents: 899, renewal_cents: 899 }), "$8.99 a year");
  assert.equal(priceLine(null), "");
});

test("the free email: 100 mailboxes, free until the date as written", () => {
  assert.equal(dayLabel("2028-08-23"), "Aug 23, 2028");
  assert.equal(dayLabel("2028-08-23T18:18:50Z"), "Aug 23, 2028");
  assert.equal(freeEmailLine({ mailboxes: 100, free_until: "2028-08-23" }), "Email is free: up to 100 mailboxes on this domain, free until Aug 23, 2028.");
  assert.equal(freeEmailLine({ mailboxes: 100, free_until: null }), "Email is free: up to 100 mailboxes on this domain.");
});

test("each mailbox's day: warming up, then the plain count", () => {
  assert.equal(mailboxLine({ address: "a@x.net", cap_today: 25, sent_today: 3, sending_day: 2, ramping: true }), "Day 2 of warming up: 3 of 25 sent today");
  assert.equal(mailboxLine({ address: "a@x.net", cap_today: 50, sent_today: 8, sending_day: 9, ramping: false }), "8 of 50 sent today");
  assert.match(RAMP_SENTENCE, /20 cold emails on its first day, then 5 more each day, up to 50/);
});

test("every status has words; none says tenant", () => {
  for (const s of ["active", "payment_pending", "purchased", "dns_set", "needs_mail_order", "failed", "retired"]) {
    assert.ok(statusLabel(s).length > 0, s);
    assert.doesNotMatch(statusLabel(s), /tenant|hostinger|hpanel/i);
  }
});

test("a refusal shows the server's sentence; a pick that changed carries the new pick", () => {
  const e = new Error('SPARK API 409: {"ok":false,"pick_changed":true,"quote":{"domain":"tryacme.net","first_year_cents":1499,"renewal_cents":1799},"message":"tryacme.net is the new pick. Nothing was bought."}');
  assert.equal(refusalBody(e).quote.domain, "tryacme.net");
  assert.equal(refusalMessage(e), "tryacme.net is the new pick. Nothing was bought.");
  assert.match(refusalMessage(new Error("network down")), /Nothing was bought/);
});

test("the Senders page carries the card, and the card says what it buys and never says tenant", () => {
  const page = read("src/pages/spark/SparkSenderDomainsPage.tsx");
  assert.match(page, /import \{ SendingDomainCard \} from "\.\.\/\.\.\/components\/spark\/SendingDomainCard";/);
  // PBP-46 (29 Nov 2026): the card also tells the header what it read.
  assert.match(page, /<SendingDomainCard onState=\{setColdState\} \/>/);
  const card = read("src/components/spark/SendingDomainCard.tsx");
  assert.match(card, /"\/api\/v1\/sending-domain"/);
  assert.match(card, /"\/api\/v1\/sending-domain\/quote"/);
  assert.match(card, /"\/api\/v1\/sending-domain\/confirm", \{ domain: quote\.quote\.domain, \.\.\.namesBody \}/, "OK sets up exactly the domain on screen, with the mailbox names on screen");
  assert.match(card, /"\/api\/v1\/sending-domain\/search"/);
  assert.match(card, /"\/api\/v1\/sending-domain\/choose"/);
  assert.match(card, /Pick your own sending domain/);
  assert.match(card, /OK, set up/);
  // 28 Oct 2026 approved mockup: Cold Emails; no prices; the mailbox names can be changed.
  assert.match(card, /Sending domain for Cold Emails/);
  assert.doesNotMatch(card, /priceLine\(|freeEmailLine\(|first year|19\.99/);
  assert.match(card, /change any of them/);
  assert.doesNotMatch(card.replace(/\/\/.*$/gm, ""), /tenant/i);
});

// 27 Oct 2026, first click on production: the card called "/sending-domain"
// (no /api/v1), LUMEN never answered, and the card said "We couldn't load your
// sending domain just now". Every call goes to LUMEN's /api/v1 mount.
test("no call to the sending-domain routes leaves out /api/v1", () => {
  const card = read("src/components/spark/SendingDomainCard.tsx");
  assert.doesNotMatch(card, /\("\/sending-domain/);
});
