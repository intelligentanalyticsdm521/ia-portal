// 15 Nov 2026, clicked as Summit Lawn & Landscape: a footer start said "Add your phone number" and
// "Your address" while the business profile had both. The starts now take the profile's phone,
// address and hours (src/lib/businessContact.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { hoursLine, clockWords, contactFromBasics } from "../src/lib/businessContact.ts";
import { startsFor } from "../src/design/samples/siteStarts.ts";

test("clock words", () => {
  assert.equal(clockWords("08:00"), "8am");
  assert.equal(clockWords("17:30"), "5:30pm");
  assert.equal(clockWords("12:00"), "12pm");
  assert.equal(clockWords("00:00"), "12am");
  assert.equal(clockWords("nope"), null);
});

test("hours in one line, same times grouped, closed days left out", () => {
  const wk = { open: "08:00", close: "17:00", closed: false };
  assert.equal(hoursLine({ mon: wk, tue: wk, wed: wk, thu: wk, fri: wk, sat: { open: "09:00", close: "12:00", closed: false }, sun: { open: null, close: null, closed: true } }), "Mon to Fri, 8am to 5pm; Sat, 9am to 12pm");
  assert.equal(hoursLine({ mon: wk, tue: { open: "07:30", close: "16:30", closed: false }, wed: wk }), "Mon, 8am to 5pm; Tue, 7:30am to 4:30pm; Wed, 8am to 5pm");
  assert.equal(hoursLine({ mon: wk, wed: wk }), "Mon, 8am to 5pm; Wed, 8am to 5pm", "a gap day breaks the run");
  assert.equal(hoursLine(null), null);
  assert.equal(hoursLine({ sun: { open: null, close: null, closed: true } }), null);
});

test("contact from the profile basics", () => {
  const c = contactFromBasics({ primaryContactPhone: "(515) 555-0142", addressLine1: "245 West Broadway", city: "Council Bluffs", stateProvince: "IA", postalCode: "51503", businessHours: { mon: { open: "08:00", close: "17:00", closed: false } } });
  assert.deepEqual(c, { phone: "(515) 555-0142", address: "245 West Broadway, Council Bluffs, IA 51503", hours: "Mon, 8am to 5pm" });
  assert.deepEqual(contactFromBasics(null), { phone: null, address: null, hours: null });
});

test("every footer start uses the business's phone, address and hours when it has them, and its neutral words when not", () => {
  const known = { name: "Summit Lawn & Landscape", menu: [], phone: "(515) 555-0142", address: "1 Main St, Ankeny, IA 50023", hours: "Mon to Fri, 7am to 6pm" };
  const blank = { name: "Summit Lawn & Landscape", menu: [] };
  for (const s of startsFor("footer")) {
    const k = JSON.stringify(s.sections(known));
    const b = JSON.stringify(s.sections(blank));
    assert.ok(!/Your address/.test(k), `${s.id}: no "Your address" when the address is known`);
    assert.ok(!/Mon to Fri, 8am to 5pm/.test(k), `${s.id}: no stand-in hours when the hours are known`);
    if (/Your address/.test(b)) assert.match(k, /1 Main St, Ankeny, IA 50023/, `${s.id}: the real address`);
    if (/Mon to Fri, 8am to 5pm/.test(b)) assert.match(k, /Mon to Fri, 7am to 6pm/, `${s.id}: the real hours`);
  }
  const cta = JSON.stringify(startsFor("footer").find((s) => s.id === "footer-cta-form").sections(known));
  assert.match(cta, /\(515\) 555-0142/);
});
