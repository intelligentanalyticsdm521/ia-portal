// test/design-plan-calculator.test.mjs: the Plan calculator widget and the Price table's yearly price
// (Brandon, 15 Nov 2026: "the spark pricing is still not updated correctly with the slider and the leads"
// and "we have an about 10% off when you pay yearly ... so you can see the price differences between the
// monthly price and the annual price per month").
//   - The sums match the approved SPARK table (knowledge-base SCOPE_SPARK_PLANS_SIGNUP_2026-11-12, section 1:
//     the volume slider $19.99 to $399.99, Standard / Pro / Business +$0 / +$49.99 / +$99.99, the price examples).
//   - Yearly is 10% off: every yearly price is 12 x monthly less 10%, shown as its price a month (yearly / 12).
//   - A Leads card adds its own price; none is picked at the start; picking it again takes it off.
//   - The browser's sums (PC_CALC_JS) equal the compiler's (pcCalc) on every choice.
//   - The page: native radios, a range with words for screen readers, a polite total, the first choice drawn
//     by the compiler (nothing moves on load), motion only when the visitor allows it.
//   - A Price table without a yearly price compiles exactly as before; with one, the switch flips it.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { JSDOM } from "jsdom";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { MODES } from "../src/design/modes.ts";
import { PC_CALC_JS, pcCalc, pcData, pcHref, pcMoney, pcPer } from "../src/design/widgets/planCalculator.ts";

/* The approved table (scope section 1), the steps the slider stops at. */
const VOLUME = [
  ["5k", 5000, 1000, 100, 19.99, 215.89], ["10k", 10000, 2500, 150, 29.99, 323.89], ["15k", 15000, 5000, 200, 39.99, 431.89],
  ["25k", 25000, 10000, 300, 59.99, 647.89], ["50k", 50000, 20000, 500, 89.99, 971.89], ["100k", 100000, 40000, 1000, 129.99, 1403.89],
  ["150k", 150000, 60000, 1500, 169.99, 1835.89], ["250k", 250000, 100000, 2500, 229.99, 2483.89], ["350k", 350000, 140000, 3500, 299.99, 3239.89],
  ["500k", 500000, 200000, 5000, 399.99, 4319.89],
];
const TIERS = [["standard", "Standard", 0, 0, false], ["pro", "Pro", 49.99, 539.89, true], ["business", "Business", 99.99, 1079.89, true]];
const LEADS = [["essentials", "Leads Essentials", 49.99, 539.89, "50 leads a month"], ["growth", "Leads Growth", 99.99, 1079.89, "100 leads a month"], ["authority", "Leads Authority", 149.99, 1619.89, "150 leads a month"]];

const SPARK = {
  id: "pc", type: "plan-calculator",
  content: {
    product: "SPARK", showFree: true, freeName: "Free", freePrice: "$0", freePer: "forever, no card",
    freeLines: "500 contacts and 1,000 emails a month\nContacts, lists and import", freeNo: "No inbox and no texts", freeLine: "SPARK Free: 500 contacts, 1,000 emails a month",
    steps: VOLUME.map(([key, a1, a2, a3, monthly, yearly]) => ({ key, label: key, a1, a2, a3, monthly, yearly })),
    plans: TIERS.map(([key, name, monthly, yearly, a3]) => ({ key, name, monthly, yearly, a3, lines: `Everything in ${name}` })),
    startPlan: "pro",
    extrasTitle: "Leads (optional)",
    extras: LEADS.map(([key, name, monthly, yearly, included]) => ({ key, kicker: name.split(" ")[1], name, monthly, yearly, included, lines: "# Lead Generation\nContact enrichment" })),
    addWords: "Add to SPARK", addedWords: "Added to SPARK",
    button: "Start with SPARK {plan}", freeButton: "Start SPARK Free", freeExtraButton: "Continue to sign up",
    link: { href: "https://app.getida.ai/pricing?platform=spark&plan={plan}&volume={step}&leads={extra}&billing={billing}" },
    freeLink: { href: "https://app.getida.ai/pricing?platform=spark&plan=free&leads={extra}&billing={billing}" },
  },
};
const D = pcData(SPARK);
const page = (widgets) => ({ schema: "ia-design", version: 1, mode: "website", id: "pricing", title: "Pricing", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets }] }] });
const site = (widgets) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [], pages: [page(widgets)] });
const build = (widgets) => { const s = site(widgets); return compilePage(s.pages[0], { site: s }); };
const monthOf = (v) => v.sum;
const at = (step, plan, extra = "", year = false, free = false) => pcCalc(D, { free, step: VOLUME.findIndex((r) => r[0] === step), plan, extra, year });

describe("the sums match the approved SPARK table", () => {
  test("the scope's price examples, monthly and yearly", () => {
    // [choice, monthly, yearly] from SCOPE_SPARK_PLANS_SIGNUP_2026-11-12 section 1 "Price examples".
    for (const [step, plan, m, y] of [["5k", "standard", "$19.99", "$215.89"], ["5k", "pro", "$69.98", "$755.78"], ["25k", "pro", "$109.98", "$1,187.78"], ["50k", "business", "$189.98", "$2,051.78"], ["500k", "business", "$499.98", "$5,399.78"]]) {
      assert.equal(monthOf(at(step, plan)), m, `${step} ${plan} monthly`);
      const yv = at(step, plan, "", true);
      assert.match(yv.sub, new RegExp(`^Billed \\${y} a year\\. Monthly would be \\${m} a month\\.$`), `${step} ${plan} yearly`);
    }
  });
  test("every step and plan: the slider's price plus the plan's flat fee, the amounts from the step", () => {
    for (const [step, e, c, t, m] of VOLUME) for (const [plan, name, tm, , a3] of TIERS) {
      const v = at(step, plan);
      assert.equal(v.lines[0][1], pcMoney(m));
      assert.equal(v.lines[0][0], `Volume ${step}: ${e.toLocaleString("en-US")} emails, ${c.toLocaleString("en-US")} contacts${a3 ? `, ${t.toLocaleString("en-US")} texts` : ""}`, "texts only on Pro and Business");
      assert.deepEqual(v.lines[1], [`Features: ${name}`, `+${pcMoney(tm)}`]);
      assert.equal(v.sum, pcMoney(Math.round((m + tm) * 100) / 100));
    }
  });
  test("Free: $0, no slider line, its own button and link", () => {
    const v = at("5k", "pro", "", false, true);
    assert.deepEqual(v.lines, [["SPARK Free: 500 contacts, 1,000 emails a month", "$0"]]);
    assert.equal(v.sum, "$0");
    assert.equal(v.button, "Start SPARK Free");
    assert.equal(v.href, "https://app.getida.ai/pricing?platform=spark&plan=free&billing=monthly");
  });
});

describe("yearly is 10% off, shown as its price a month", () => {
  test("every yearly price in the table is 12 x monthly less 10%, to the cent below", () => {
    for (const [, , , , m, y] of VOLUME) assert.equal(y, Math.floor(m * 12 * 0.9 * 100) / 100, `${m}`);
    for (const [, , m, y] of [...TIERS, ...LEADS]) assert.equal(y, Math.floor(m * 12 * 0.9 * 100) / 100, `${m}`);
  });
  test("on Yearly each line and the total are the yearly price / 12", () => {
    const v = at("5k", "pro", "", true);
    assert.deepEqual(v.lines.map((l) => l[1]), ["$17.99", "+$44.99"]);
    assert.equal(v.sum, "$62.98");
    assert.equal(v.sumLabel, "Each month, billed yearly");
    assert.equal(pcPer(19.99, 215.89, true), 17.99);
    assert.equal(pcPer(175, 1890, true), 157.5);
    assert.equal(pcMoney(157.5), "$157.50");
    assert.equal(pcMoney(1890), "$1,890");
    assert.equal(pcMoney(0), "$0");
  });
  test("the period goes into the link", () => {
    assert.equal(at("25k", "business", "growth", true).href, "https://app.getida.ai/pricing?platform=spark&plan=business&volume=25k&leads=growth&billing=annual");
    assert.equal(at("25k", "business").href, "https://app.getida.ai/pricing?platform=spark&plan=business&volume=25k&billing=monthly");
    assert.equal(pcHref("/x?a={plan}&b={extra}", { plan: "pro" }), "/x?a=pro");
    assert.equal(pcHref("/x?b={extra}&a={plan}", { plan: "pro" }), "/x?a=pro");
  });
});

describe("the Leads cards", () => {
  test("none is picked at the start; each adds its own price, monthly and yearly", () => {
    assert.equal(at("5k", "pro").lines.length, 2, "no Leads line at the start");
    for (const [key, name, m, y, inc] of LEADS) {
      const v = at("25k", "pro", key);
      assert.deepEqual(v.lines[2], [`${name}: ${inc}`, `+${pcMoney(m)}`]);
      assert.equal(v.sum, pcMoney(Math.round((59.99 + 49.99 + m) * 100) / 100));
      const vy = at("25k", "pro", key, true);
      assert.equal(vy.lines[2][1], `+${pcMoney(Math.round(y / 12 * 100) / 100)}`);
      assert.match(vy.sub, new RegExp(`Billed \\${pcMoney(Math.round((647.89 + 539.89 + y) * 100) / 100)} a year`));
    }
  });
  test("Leads on Free: the Leads price only, and the button says Continue", () => {
    const v = at("5k", "pro", "authority", false, true);
    assert.equal(v.sum, "$149.99");
    assert.equal(v.button, "Continue to sign up");
    assert.equal(v.href, "https://app.getida.ai/pricing?platform=spark&plan=free&leads=authority&billing=monthly");
  });
});

describe("the browser's sums equal the compiler's", () => {
  test("PC_CALC_JS and pcCalc agree on every choice", () => {
    const js = vm.runInNewContext(`${PC_CALC_JS};({pcCalc:pcCalc})`, {});
    const data = JSON.parse(JSON.stringify(D));
    let n = 0;
    for (let step = 0; step < VOLUME.length; step++) for (const [plan] of TIERS) for (const extra of ["", ...LEADS.map((l) => l[0])]) for (const year of [false, true]) for (const free of [false, true]) {
      const s = { free, step, plan, extra, year };
      assert.deepEqual(JSON.parse(JSON.stringify(js.pcCalc(data, s))), JSON.parse(JSON.stringify(pcCalc(D, s))), JSON.stringify(s));
      n++;
    }
    assert.equal(n, 10 * 3 * 4 * 2 * 2);
  });
});

describe("the page", () => {
  const p = build([SPARK]);
  test("a website widget in Website Studio's General group", () => {
    assert.equal(WIDGETS["plan-calculator"].group, "General");
    assert.ok(MODES.website.widgets.includes("plan-calculator"));
  });
  test("native radios and checkboxes, a range with words, a polite total, a script", () => {
    assert.equal((p.html.match(/type="radio" name="pc-plan"/g) || []).length, 4, "Free, Standard, Pro, Business: one group");
    assert.equal((p.html.match(/type="checkbox"/g) || []).length, 3, "three Leads cards");
    assert.doesNotMatch(p.html, /type="checkbox"[^>]*checked/, "no Leads card picked at the start");
    assert.match(p.html, /id="pc-p-pro" aria-describedby="pc-p-pro-f" checked>/, "Pro picked at the start");
    assert.match(p.html, /<label for="pc-range" class="ds-pc-step">/);
    assert.match(p.html, /type="range" id="pc-range"[^>]*min="0" max="9"[^>]*aria-valuetext="5k: 5,000 emails, 1,000 contacts, \$19.99 a month"/);
    assert.match(p.html, /class="ds-pc-total" aria-live="polite"><div class="ds-pc-ln"><span>Volume 5k: 5,000 emails, 1,000 contacts, 100 texts<\/span><b>\$19.99<\/b>/, "the total is drawn by the compiler (nothing moves on load)");
    assert.match(p.html, /<a class="ds-btn" href="https:\/\/app.getida.ai\/pricing\?platform=spark&amp;plan=pro&amp;volume=5k&amp;billing=monthly">Start with SPARK Pro<\/a>/);
    assert.match(p.html, /role="group" aria-label="Billing period"><button type="button" data-cy="month" aria-pressed="true">/);
    assert.ok(p.js.includes("pcCalc"), "the page carries its script");
  });
  test("motion only when the visitor allows it", () => {
    const css = p.criticalCss + p.css;
    assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{\.ds-pc-card\{transition:border-color \.15s\}\}/);
    assert.doesNotMatch(css.replace(/@media \(prefers-reduced-motion:no-preference\)\{[^}]*\}\}/, ""), /\.ds-pc[^{]*\{[^}]*(transition|animation)/);
  });
  test("both prices hold one spot: Monthly and Yearly stack, the hidden one is out of the reading order", () => {
    const css = p.criticalCss + p.css;
    assert.match(css, /\.ds-pc-amt>span\{grid-area:1\/1\}\.ds-pc-py\{visibility:hidden\}/);
    assert.match(css, /html\[data-ds-cycle=year\] \.ds-pc-pm\{visibility:hidden\}/);
  });
});

describe("the Price table's yearly price", () => {
  const CARD = { id: "pt", type: "price-table", content: { name: "Standard", price: "$49.99", period: "a month", features: [{ text: "x" }], button: "Choose Standard", link: { href: "/pricing?plan=standard&billing=monthly" } } };
  test("without one, the card compiles exactly as before", () => {
    const p = build([CARD]);
    assert.match(p.html, /<div class="ds-amt">\$49.99<small>a month<\/small><\/div>/);
    assert.doesNotMatch(p.html + p.css + p.criticalCss, /ds-cy|data-ds-yhref|data-ds-cycle/);
  });
  test("with one, both prices are drawn and the button knows its yearly link", () => {
    const p = build([{ ...CARD, content: { ...CARD.content, yearPrice: "$44.99", yearPeriod: "a month, billed $539.89 a year", yearLink: { href: "/pricing?plan=standard&billing=annual" } } }]);
    assert.match(p.html, /<div class="ds-amt ds-cy"><span class="ds-pm">\$49.99<small>a month<\/small><\/span><span class="ds-py">\$44.99<small>a month, billed \$539.89 a year<\/small><\/span><\/div>/);
    assert.match(p.html, /href="\/pricing\?plan=standard&amp;billing=monthly" data-ds-yhref="\/pricing\?plan=standard&amp;billing=annual"/);
  });
  test("Switch only: just the switch", () => {
    const p = build([{ id: "sw", type: "plan-calculator", content: {}, options: { layout: "switch" } }]);
    assert.match(p.html, /<div class="ds-pc ds-pc-only"><div class="ds-pc-cyc" role="group" aria-label="Billing period">/);
    assert.doesNotMatch(p.html.slice(p.html.indexOf("<body")), /ds-pc-total|type="range"/);
  });
});

describe("in a browser: slide, switch, pick", () => {
  const CARD = { id: "pt", type: "price-table", content: { name: "Standard", price: "$49.99", period: "a month", features: [{ text: "x" }], button: "Choose Standard", link: { href: "/p?billing=monthly" }, yearPrice: "$44.99", yearPeriod: "a month, billed $539.89 a year", yearLink: { href: "/p?billing=annual" } } };
  const p = build([SPARK, { id: "sw", type: "plan-calculator", content: {}, options: { layout: "switch" } }, CARD]);
  const dom = new JSDOM(p.html, { runScripts: "outside-only" });
  const { window } = dom;
  window.eval(p.js);
  const doc = window.document;
  const $ = (s) => doc.querySelector(s);
  const total = () => $(".ds-pc-total").textContent;
  const fire = (el, type) => el.dispatchEvent(new window.Event(type, { bubbles: true }));
  test("the script changes nothing on load", () => {
    assert.equal(total(), "Volume 5k: 5,000 emails, 1,000 contacts, 100 textsFeatures: Pro+$49.99Each month$69.98".replace("textsFeatures", "texts$19.99Features"));
  });
  test("move the slider to 25k: the amounts, the price, the total and the link follow", () => {
    const r = $(".ds-pc-range"); r.value = "3"; fire(r, "input");
    assert.equal($("[data-pc=a0]").textContent, "25,000");
    assert.equal($("[data-pc=a1]").textContent, "10,000");
    assert.match(total(), /Each month\$109\.98$/);
    assert.equal($(".ds-pc-go .ds-btn").getAttribute("href"), "https://app.getida.ai/pricing?platform=spark&plan=pro&volume=25k&billing=monthly");
    assert.equal(r.getAttribute("aria-valuetext"), "25k: 25,000 emails, 10,000 contacts, $59.99 a month");
  });
  test("pick Leads Growth, then switch to Yearly with the other switch: every switch and the Price table follow", () => {
    const g = $("#pc-x-growth"); g.checked = true; fire(g, "change");
    assert.match(total(), /Leads Growth: 100 leads a month\+\$99\.99Each month\$209\.97$/);
    assert.match($("#pc-x-growth").parentNode.querySelector(".ds-pc-add").textContent, /Added to SPARK/);
    doc.querySelector(".ds-pc-only [data-cy=year]").click();
    assert.equal(doc.documentElement.getAttribute("data-ds-cycle"), "year");
    assert.deepEqual([...doc.querySelectorAll(".ds-pc-cyc [data-cy=year]")].map((b) => b.getAttribute("aria-pressed")), ["true", "true"]);
    assert.equal(total(), "Volume 25k: 25,000 emails, 10,000 contacts, 300 texts$53.99Features: Pro+$44.99Leads Growth: 100 leads a month+$89.99Each month, billed yearly$188.97Billed $2,267.67 a year. Monthly would be $209.97 a month.");
    assert.equal($("[data-pc=vp] .ds-pc-py").textContent, "$53.99 a month, billed $647.89 a year");
    assert.match($(".ds-pc-go .ds-btn").getAttribute("href"), /leads=growth&billing=annual$/);
    assert.equal($("#pt .ds-btn, .ds-price .ds-btn").getAttribute("href"), "/p?billing=annual");
  });
  test("pick Growth again: it comes off; back to Monthly; Free", () => {
    const g = $("#pc-x-growth"); g.checked = false; fire(g, "change");
    assert.doesNotMatch(total(), /Leads/);
    doc.querySelector(".ds-pc-cyc [data-cy=month]").click();
    assert.equal(doc.documentElement.hasAttribute("data-ds-cycle"), false);
    assert.equal(doc.querySelector(".ds-price .ds-btn").getAttribute("href"), "/p?billing=monthly");
    const f = $("#pc-free"); f.checked = true; fire(f, "change");
    assert.equal(total(), "SPARK Free: 500 contacts, 1,000 emails a month$0Each month$0");
    assert.equal($(".ds-pc-go .ds-btn").textContent, "Start SPARK Free");
    const r = $(".ds-pc-range"); r.value = "0"; fire(r, "input");
    assert.equal($("#pc-p-pro").checked, true, "moving the slider leaves Free for the plan picked before");
  });
});
