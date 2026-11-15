/**
 * design/widgets/planCalculator.ts — the Plan calculator (Website Studio, General).
 *
 * Brandon, 15 Nov 2026: "the spark pricing is still not updated correctly with the slider and the
 * leads" and "we have an about 10% off when you pay yearly ... so you can see the price differences
 * between the monthly price and the annual price per month". Built from the approved SPARK picker
 * (knowledge-base SCOPE_SPARK_PLANS_SIGNUP_2026-11-12, approved 12 Nov 2026: a Free card, the volume
 * slider, Standard / Pro / Business on top, the Leads cards with none picked) and the getida.ai
 * Pricing v5 scope's "Plan calculator" row (projects/SCOPE_GETIDA_PRICING_v5_2026-11-15).
 *
 * Two layouts:
 *   - Calculator: an optional Free card; a slider over the steps (each with up to three amounts and a
 *     monthly and a yearly price); the plans on top (pick one; each a flat monthly and yearly fee);
 *     optional extras (pick one or none); the Monthly / Yearly switch; the running total; a Start
 *     button whose link carries the choice ({plan} {step} {extra} {billing}).
 *   - Switch only: just the Monthly / Yearly switch. It turns every Price table on the page that has
 *     a yearly price (and every other Plan calculator) to the same period, so a page of Price tables
 *     gets the switch without a calculator.
 *
 * Prices are DATA in the design (numbers, never typed into words), so a site's seed can fill them
 * from the IDA catalog; the compiled page carries them and does its sums in the browser: no call
 * from the visitor's browser. Yearly is shown as its price a month (the yearly price / 12) with the
 * yearly amount under it, as Intelligent Analytics' own pricing pages do.
 *
 * Output: static HTML (the starting choice is drawn by the compiler, so the script changes nothing
 * on load: no layout shift), CSS, and one small script (shipped once per page). Native radios,
 * checkboxes and a range input: keyboard and screen readers work as they do with any form; the total
 * is a polite live region. No motion except a border color change, off for reduced motion.
 *
 * The sums live twice, on purpose: pcCalc (TypeScript, the compiler's first drawing) and PC_CALC_JS
 * (the browser's). test/design-plan-calculator.test.mjs runs both on every choice and fails when
 * they differ by one character.
 */
import { esc, safeHref } from "../html";
import { linkAttrs, linkOf } from "./basic";
import { jsonForScript } from "./general";
import { list, opt, slot, str, type WidgetDef } from "./types";
import type { WidgetNode } from "../schema";

/* ── The data the page carries (and the seed fills) ─────────────────────── */

export interface PcStep { key: string; label: string; a: number[]; m: number; y: number }
export interface PcPlan { key: string; name: string; m: number; y: number; lines: string[]; no: string[]; ai: string; a3: boolean; ribbon: string }
export interface PcExtra { key: string; kicker: string; name: string; m: number; y: number; included: string; ribbon: string; sections: { title: string; lines: string[] }[] }
export interface PcData {
  product: string;
  free: { name: string; price: string; per: string; lines: string[]; no: string[]; ai: string; side: string; line: string } | null;
  stepsTitle: string;
  amounts: string[];
  /** The amounts' short words in the total ("emails", "contacts", "texts"). */
  shorts: string[];
  /** The third amount's words on a plan without it ("texts a month, with Pro or Business"); "" = always shown. */
  a3Off: string;
  steps: PcStep[];
  plansTitle: string;
  plans: PcPlan[];
  startPlan: string;
  extrasTitle: string;
  extrasIntro: string;
  extras: PcExtra[];
  extrasNote: string;
  add: string;
  added: string;
  cycle: { month: string; year: string } | null;
  stepLine: string;
  planLine: string;
  button: string;
  link: string;
  freeButton: string;
  freeExtraButton: string;
  freeLink: string;
  note: string;
  freeNote: string;
}

export interface PcState { free: boolean; step: number; plan: string; extra: string; year: boolean }

export interface PcView {
  lines: [string, string][];
  sumLabel: string;
  sum: string;
  sub: string;
  button: string;
  href: string;
  note: string;
}

const lines = (v: unknown): string[] => str(v).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const key = (v: unknown, i: number): string => (str(v).trim().replace(/[^\w-]/g, "") || `k${i}`);

/** The widget's content as the data its page carries. PURE. */
export function pcData(w: WidgetNode): PcData {
  const s = (k: string) => str(slot(w, PLAN_CALCULATOR, k));
  const amounts = [s("amount1"), s("amount2"), s("amount3")];
  const shorts = [s("short1"), s("short2"), s("short3")];
  const plans = list(slot(w, PLAN_CALCULATOR, "plans")).map((p, i): PcPlan => ({
    key: key(p.key, i), name: str(p.name), m: n(p.monthly), y: n(p.yearly), lines: lines(p.lines), no: lines(p.no), ai: str(p.ai), a3: p.a3 === true, ribbon: str(p.ribbon),
  }));
  const startPlan = s("startPlan").trim();
  return {
    product: s("product"),
    free: slot(w, PLAN_CALCULATOR, "showFree") === true
      ? { name: s("freeName"), price: s("freePrice"), per: s("freePer"), lines: lines(slot(w, PLAN_CALCULATOR, "freeLines")), no: lines(slot(w, PLAN_CALCULATOR, "freeNo")), ai: s("freeAi"), side: s("freeSide"), line: s("freeLine") }
      : null,
    stepsTitle: s("stepsTitle"),
    amounts, shorts,
    a3Off: s("amount3Off"),
    steps: list(slot(w, PLAN_CALCULATOR, "steps")).map((r, i): PcStep => ({ key: key(r.key, i), label: str(r.label) || key(r.key, i), a: [n(r.a1), n(r.a2), n(r.a3)], m: n(r.monthly), y: n(r.yearly) })),
    plansTitle: s("plansTitle"),
    plans,
    startPlan: plans.some((p) => p.key === startPlan) ? startPlan : (plans[0]?.key ?? ""),
    extrasTitle: s("extrasTitle"),
    extrasIntro: s("extrasIntro"),
    extras: list(slot(w, PLAN_CALCULATOR, "extras")).map((x, i): PcExtra => {
      const sections: { title: string; lines: string[] }[] = [];
      for (const l of lines(x.lines)) {
        if (l.startsWith("# ")) sections.push({ title: l.slice(2).trim(), lines: [] });
        else { if (!sections.length) sections.push({ title: "", lines: [] }); sections[sections.length - 1].lines.push(l); }
      }
      return { key: key(x.key, i), kicker: str(x.kicker), name: str(x.name), m: n(x.monthly), y: n(x.yearly), included: str(x.included), ribbon: str(x.ribbon), sections };
    }),
    extrasNote: s("extrasNote"),
    add: s("addWords"),
    added: s("addedWords"),
    cycle: slot(w, PLAN_CALCULATOR, "showCycle") === true ? { month: s("monthWords"), year: s("yearWords") } : null,
    stepLine: s("stepLine"),
    planLine: s("planLine"),
    button: s("button"),
    link: safeHref(linkOf(slot(w, PLAN_CALCULATOR, "link"))?.href ?? ""),
    freeButton: s("freeButton"),
    freeExtraButton: s("freeExtraButton"),
    freeLink: safeHref(linkOf(slot(w, PLAN_CALCULATOR, "freeLink"))?.href ?? ""),
    note: s("note"),
    freeNote: s("freeNote"),
  };
}

/* ── The sums (TypeScript; PC_CALC_JS is the same, for the browser) ─────── */

const cents = (x: number) => Math.round(x * 100) / 100;
/** "$19.99", "$1,079.89", "$0", "$1,890" (whole dollars without cents). PURE. */
export function pcMoney(x: number): string {
  const c = Math.round(Math.abs(x) * 100);
  const s = (c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (x < 0 ? "-" : "") + "$" + s;
}
/** 5000 -> "5,000". PURE. */
export function pcNum(x: number): string {
  return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
/** The price a month for the period: monthly as it is; yearly = the yearly price / 12, to the cent. PURE. */
export function pcPer(m: number, y: number, year: boolean): number {
  return year ? cents(y / 12) : m;
}
/** A link pattern with {plan} {step} {extra} {billing} filled; a parameter left empty is dropped. PURE. */
export function pcHref(pattern: string, v: Record<string, string>): string {
  const u = pattern.replace(/\{(plan|step|extra|billing)\}/g, (_m, k: string) => encodeURIComponent(v[k] || ""));
  return u.replace(/([?&])[\w-]+=(?=&|#|$)/g, "$1").replace(/&&+/g, "&").replace(/\?&/, "?").replace(/[?&](?=#|$)/, "");
}

/** What the total box, the button and its line say for a choice. PURE. */
export function pcCalc(d: PcData, s: PcState): PcView {
  const y = !!s.year;
  const plan = d.plans.find((p) => p.key === s.plan) ?? d.plans[0] ?? null;
  const extra = d.extras.find((x) => x.key === s.extra) ?? null;
  const free = !!(s.free && d.free);
  const out: [string, string][] = [];
  let mAll = 0;
  let yAll = 0;
  let step: PcStep | null = null;
  if (free) {
    out.push([d.free!.line, "$0"]);
  } else {
    step = d.steps[s.step] ?? d.steps[0] ?? null;
    if (step) {
      const parts: string[] = [];
      for (let j = 0; j < 3; j++) if (d.shorts[j] && (j < 2 || !d.a3Off || (plan && plan.a3))) parts.push(`${pcNum(step.a[j])} ${d.shorts[j]}`);
      out.push([d.stepLine.replace("{step}", step.label) + (parts.length ? ": " + parts.join(", ") : ""), pcMoney(pcPer(step.m, step.y, y))]);
      mAll += step.m; yAll += step.y;
    }
    if (plan) {
      out.push([d.planLine.replace("{plan}", plan.name), "+" + pcMoney(pcPer(plan.m, plan.y, y))]);
      mAll += plan.m; yAll += plan.y;
    }
  }
  if (extra) {
    out.push([extra.name + (extra.included ? ": " + extra.included : ""), "+" + pcMoney(pcPer(extra.m, extra.y, y))]);
    mAll += extra.m; yAll += extra.y;
  }
  mAll = cents(mAll); yAll = cents(yAll);
  const sum = y ? cents(yAll / 12) : mAll;
  const sub = y && (mAll || yAll) ? `Billed ${pcMoney(yAll)} a year. Monthly would be ${pcMoney(mAll)} a month.` : "";
  const v = { plan: free ? "free" : (plan?.key ?? ""), step: step?.key ?? "", extra: extra?.key ?? "", billing: y ? "annual" : "monthly" };
  const button = free ? (extra ? d.freeExtraButton : d.freeButton) : d.button.replace("{plan}", plan?.name ?? "").replace("{product}", d.product);
  return {
    lines: out,
    sumLabel: y ? "Each month, billed yearly" : "Each month",
    sum: pcMoney(sum),
    sub,
    button: button.replace("{product}", d.product),
    href: pcHref(free ? d.freeLink : d.link, v),
    note: free && !extra ? d.freeNote : d.note,
  };
}

/**
 * The same sums for the browser (ES5, one copy per page). Kept line for line with pcMoney, pcNum,
 * pcPer, pcHref and pcCalc above; the parity test runs both.
 */
export const PC_CALC_JS = `var pcCents=function(x){return Math.round(x*100)/100;};
var pcMoney=function(x){var c=Math.round(Math.abs(x)*100);var s=(c%100===0?String(c/100):(c/100).toFixed(2)).replace(/\\B(?=(\\d{3})+(?!\\d))/g,",");return(x<0?"-":"")+"$"+s;};
var pcNum=function(x){return String(Math.round(x)).replace(/\\B(?=(\\d{3})+(?!\\d))/g,",");};
var pcPer=function(m,y,yr){return yr?pcCents(y/12):m;};
var pcHref=function(p,v){var u=p.replace(/\\{(plan|step|extra|billing)\\}/g,function(_m,k){return encodeURIComponent(v[k]||"");});return u.replace(/([?&])[\\w-]+=(?=&|#|$)/g,"$1").replace(/&&+/g,"&").replace(/\\?&/,"?").replace(/[?&](?=#|$)/,"");};
var pcCalc=function(d,s){var y=!!s.year,i,j,plan=null,extra=null,step=null,out=[],mAll=0,yAll=0;
for(i=0;i<d.plans.length;i++)if(d.plans[i].key===s.plan)plan=d.plans[i];if(!plan)plan=d.plans[0]||null;
for(i=0;i<d.extras.length;i++)if(d.extras[i].key===s.extra)extra=d.extras[i];
var free=!!(s.free&&d.free);
if(free){out.push([d.free.line,"$0"]);}else{step=d.steps[s.step]||d.steps[0]||null;
if(step){var parts=[];for(j=0;j<3;j++)if(d.shorts[j]&&(j<2||!d.a3Off||(plan&&plan.a3)))parts.push(pcNum(step.a[j])+" "+d.shorts[j]);
out.push([d.stepLine.replace("{step}",step.label)+(parts.length?": "+parts.join(", "):""),pcMoney(pcPer(step.m,step.y,y))]);mAll+=step.m;yAll+=step.y;}
if(plan){out.push([d.planLine.replace("{plan}",plan.name),"+"+pcMoney(pcPer(plan.m,plan.y,y))]);mAll+=plan.m;yAll+=plan.y;}}
if(extra){out.push([extra.name+(extra.included?": "+extra.included:""),"+"+pcMoney(pcPer(extra.m,extra.y,y))]);mAll+=extra.m;yAll+=extra.y;}
mAll=pcCents(mAll);yAll=pcCents(yAll);var sum=y?pcCents(yAll/12):mAll;
var sub=y&&(mAll||yAll)?"Billed "+pcMoney(yAll)+" a year. Monthly would be "+pcMoney(mAll)+" a month.":"";
var v={plan:free?"free":(plan?plan.key:""),step:step?step.key:"",extra:extra?extra.key:"",billing:y?"annual":"monthly"};
var button=free?(extra?d.freeExtraButton:d.freeButton):d.button.replace("{plan}",plan?plan.name:"").replace("{product}",d.product);
return{lines:out,sumLabel:y?"Each month, billed yearly":"Each month",sum:pcMoney(sum),sub:sub,button:button.replace("{product}",d.product),href:pcHref(free?d.freeLink:d.link,v),note:free&&!extra?d.freeNote:d.note};};`;

/* ── Drawing ────────────────────────────────────────────────────────────── */

/** A price for a card: "$19.99 a month", or on Yearly "$17.99 a month" with "billed $215.89 a year". */
function priceHtml(m: number, y: number, plus: boolean, zeroWords: string): string {
  const p = plus ? "+" : "";
  if (!m && !y) return `<span>${p}$0<small>${esc(zeroWords)}</small></span>`;
  return `<span class="ds-pc-pm">${p}${pcMoney(m)}<small> a month</small></span><span class="ds-pc-py">${p}${pcMoney(pcPer(m, y, true))}<small> a month, billed ${pcMoney(y)} a year</small></span>`;
}
const totalHtml = (v: PcView) =>
  v.lines.map(([l, a]) => `<div class="ds-pc-ln"><span>${esc(l)}</span><b>${esc(a)}</b></div>`).join("")
  + `<div class="ds-pc-sum"><span>${esc(v.sumLabel)}</span><b>${esc(v.sum)}</b></div>`
  + `<p class="ds-pc-sub"${v.sub ? "" : " hidden"}>${esc(v.sub)}</p>`;
const featList = (ls: string[], no: string[], ai: string) =>
  `<ul class="ds-pc-feat">${ls.map((x) => `<li>${esc(x)}</li>`).join("")}${no.map((x) => `<li class="ds-pc-no">${esc(x)}</li>`).join("")}${ai ? `<li class="ds-pc-ai">${esc(ai)}</li>` : ""}</ul>`;
const switchHtml = (c: { month: string; year: string }) =>
  `<div class="ds-pc-cyc" role="group" aria-label="Billing period"><button type="button" data-cy="month" aria-pressed="true">${esc(c.month)}</button><button type="button" data-cy="year" aria-pressed="false">${esc(c.year)}</button></div>`;

function calculatorHtml(w: WidgetNode, d: PcData): string {
  const id = w.id;
  const start: PcState = { free: false, step: 0, plan: d.startPlan, extra: "", year: false };
  const v = pcCalc(d, start);
  const name = `${id}-plan`;
  const plan0 = d.plans.find((p) => p.key === d.startPlan);
  let h = `<script type="application/json" class="ds-pc-data">${jsonForScript(d)}</script>`;
  if (d.cycle) h += `<div class="ds-pc-top">${switchHtml(d.cycle)}</div>`;
  if (d.free) {
    const f = d.free;
    h += `<div class="ds-pc-card ds-pc-free"><input class="ds-pc-in" type="radio" name="${name}" value="free" id="${id}-free" aria-describedby="${id}-free-f"><div class="ds-pc-fh"><label for="${id}-free"><span class="ds-pc-pn">${esc(f.name)}</span> <span class="ds-pc-amt"><span>${esc(f.price)}<small> ${esc(f.per)}</small></span></span></label>${f.side ? `<p class="ds-pc-side">${esc(f.side)}</p>` : ""}</div><div id="${id}-free-f">${featList(f.lines, f.no, f.ai)}</div></div>`;
    h += `<div class="ds-pc-or">or pick a paid plan</div>`;
  }
  h += `<div class="ds-pc-paid">`;
  if (d.steps.length) {
    const s0 = d.steps[0];
    const a3on = !d.a3Off || !!plan0?.a3;
    h += `<div class="ds-pc-vol"><div class="ds-pc-vh"><label for="${id}-range" class="ds-pc-step">${esc(d.stepsTitle)}</label><span class="ds-pc-vp ds-pc-amt" data-pc="vp">${priceHtml(s0.m, s0.y, false, "")}</span></div>`
      + `<input type="range" id="${id}-range" class="ds-pc-range" min="0" max="${d.steps.length - 1}" step="1" value="0" aria-valuetext="${esc(stepWords(d, 0))}">`
      + `<div class="ds-pc-stops" aria-hidden="true">${d.steps.map((s, i) => `<span${i === 0 ? ' class="ds-pc-on"' : ""}>${esc(s.label)}</span>`).join("")}</div>`
      + `<div class="ds-pc-amounts">${d.amounts.map((a, j) => (a ? `<div${j === 2 && !a3on ? ' class="ds-pc-dim"' : ""}><b data-pc="a${j}">${pcNum(s0.a[j])}</b><span data-pc="l${j}">${esc(j === 2 && !a3on ? d.a3Off : a)}</span></div>` : "")).join("")}</div></div>`;
  }
  if (d.plans.length) {
    if (d.plansTitle) h += `<div class="ds-pc-step" id="${id}-pt">${esc(d.plansTitle)}</div>`;
    h += `<div class="ds-pc-plans" role="radiogroup"${d.plansTitle ? ` aria-labelledby="${id}-pt"` : ""}>`;
    for (const p of d.plans) {
      const pid = `${id}-p-${p.key}`;
      h += `<div class="ds-pc-card"><input class="ds-pc-in" type="radio" name="${name}" value="${esc(p.key)}" id="${pid}" aria-describedby="${pid}-f"${p.key === d.startPlan ? " checked" : ""}><label for="${pid}"><span class="ds-pc-pn">${esc(p.name)}${p.ribbon ? ` <span class="ds-pc-rib">${esc(p.ribbon)}</span>` : ""}</span><span class="ds-pc-amt">${priceHtml(p.m, p.y, true, " included")}</span></label><div id="${pid}-f">${featList(p.lines, p.no, p.ai)}</div></div>`;
    }
    h += `</div>`;
  }
  h += `</div>`;
  if (d.extras.length) {
    h += `<div class="ds-pc-extras"><div class="ds-pc-xh"><div><div class="ds-pc-step" id="${id}-xt">${esc(d.extrasTitle)}</div>${d.extrasIntro ? `<p class="ds-pc-intro">${esc(d.extrasIntro)}</p>` : ""}</div><button type="button" class="ds-pc-rem" hidden>Remove</button></div><div class="ds-pc-xgrid" role="group" aria-labelledby="${id}-xt">`;
    for (const x of d.extras) {
      const xid = `${id}-x-${x.key}`;
      h += `<div class="ds-pc-card ds-pc-x"><input class="ds-pc-in" type="checkbox" value="${esc(x.key)}" id="${xid}" aria-describedby="${xid}-f"><label for="${xid}"><span class="ds-pc-xk">${esc(x.kicker)}</span><span class="ds-pc-xn">${esc(x.name)}${x.ribbon ? ` <span class="ds-pc-rib">${esc(x.ribbon)}</span>` : ""}</span><span class="ds-pc-amt">${priceHtml(x.m, x.y, true, "")}</span></label>${x.included ? `<span class="ds-pc-inc">${esc(x.included)}</span>` : ""}<span class="ds-pc-add" aria-hidden="true">${esc(d.add)}</span><div id="${xid}-f">${x.sections.map((s) => `${s.title ? `<span class="ds-pc-xs">${esc(s.title)}</span>` : ""}<ul class="ds-pc-feat">${s.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`).join("")}</div></div>`;
    }
    h += `</div>${d.extrasNote ? `<p class="ds-pc-xnote">${esc(d.extrasNote)}</p>` : ""}</div>`;
  }
  h += `<div class="ds-pc-total" aria-live="polite">${totalHtml(v)}</div>`;
  h += `<div class="ds-pc-go"><a class="ds-btn"${linkAttrs({ href: v.href })}>${esc(v.button)}</a>${v.note || d.note || d.freeNote ? `<span class="ds-pc-note">${esc(v.note)}</span>` : ""}</div>`;
  return h;
}

/** What the slider says to a screen reader at a step: "5k: 5,000 emails, 1,000 contacts, $19.99 a month". */
function stepWords(d: PcData, i: number): string {
  const s = d.steps[i];
  const parts = [0, 1].filter((j) => d.shorts[j]).map((j) => `${pcNum(s.a[j])} ${d.shorts[j]}`);
  return `${s.label}: ${parts.join(", ")}, ${pcMoney(s.m)} a month`;
}

/* ── The widget ─────────────────────────────────────────────────────────── */

const DEFAULT_STEPS = [
  { key: "5k", label: "5k", a1: 5000, a2: 1000, a3: 100, monthly: 19.99, yearly: 215.89 },
  { key: "25k", label: "25k", a1: 25000, a2: 10000, a3: 300, monthly: 59.99, yearly: 647.89 },
  { key: "100k", label: "100k", a1: 100000, a2: 40000, a3: 1000, monthly: 129.99, yearly: 1403.89 },
];
const DEFAULT_PLANS = [
  { key: "standard", name: "Standard", monthly: 0, yearly: 0, lines: "Everything you need to start", no: "", ai: "", a3: false, ribbon: "" },
  { key: "pro", name: "Pro", monthly: 49.99, yearly: 539.89, lines: "Everything in Standard\nMore features", no: "", ai: "", a3: true, ribbon: "" },
];

export const PLAN_CALCULATOR: WidgetDef = {
  type: "plan-calculator", label: "Plan calculator", group: "General", modes: ["website"], elementor: [],
  hint: "A price that adds up as the visitor picks: how much they use on a slider, a plan on top, optional extras, Monthly or Yearly, and a Start button that carries the choice. Switch only draws just the Monthly/Yearly switch for the Price tables on the page.",
  slots: {
    product: { type: "text", label: "Product name", default: "SPARK", help: "Used in the button words ({product}) and the total." },
    showCycle: { type: "bool", label: "Show the Monthly/Yearly switch", default: true, heading: "Monthly or yearly" },
    monthWords: { type: "text", label: "Monthly words", default: "Monthly" },
    yearWords: { type: "text", label: "Yearly words", default: "Yearly, save 10%" },
    showFree: { type: "bool", label: "Show a free card first", default: true, heading: "Free card" },
    freeName: { type: "text", label: "Free card name", default: "Free" },
    freePrice: { type: "text", label: "Free card price", default: "$0" },
    freePer: { type: "text", label: "Words after the price", default: "forever, no card" },
    freeLines: { type: "text", label: "What Free includes (one per line)", multiline: true, default: "500 contacts and 1,000 emails a month" },
    freeNo: { type: "text", label: "What Free leaves out (one per line)", multiline: true, default: "" },
    freeAi: { type: "text", label: "AI line", default: "" },
    freeSide: { type: "text", label: "Line beside the Free card", default: "" },
    freeLine: { type: "text", label: "Free in the total", default: "Free" },
    stepsTitle: { type: "text", label: "Slider title", default: "1. How much you send", heading: "The slider" },
    amount1: { type: "text", label: "First amount", default: "emails a month" },
    short1: { type: "text", label: "First amount in the total", default: "emails" },
    amount2: { type: "text", label: "Second amount", default: "contacts" },
    short2: { type: "text", label: "Second amount in the total", default: "contacts" },
    amount3: { type: "text", label: "Third amount", default: "texts a month" },
    short3: { type: "text", label: "Third amount in the total", default: "texts" },
    amount3Off: { type: "text", label: "Third amount on a plan without it", default: "texts a month, with Pro or Business", help: "Leave empty when every plan has the third amount." },
    steps: {
      type: "list", label: "Steps", addLabel: "+ Add a step",
      item: {
        key: { type: "text", label: "Key in the link ({step})" }, label: { type: "text", label: "Words under the slider" },
        a1: { type: "number", label: "First amount" }, a2: { type: "number", label: "Second amount" }, a3: { type: "number", label: "Third amount" },
        monthly: { type: "number", label: "Price a month" }, yearly: { type: "number", label: "Price a year" },
      },
      default: DEFAULT_STEPS,
    },
    stepLine: { type: "text", label: "The step in the total", default: "Volume {step}" },
    plansTitle: { type: "text", label: "Plans title", default: "2. Which features", heading: "Plans on top" },
    plans: {
      type: "list", label: "Plans", addLabel: "+ Add a plan",
      item: {
        key: { type: "text", label: "Key in the link ({plan})" }, name: { type: "text", label: "Name" },
        monthly: { type: "number", label: "Added a month (0 = included)" }, yearly: { type: "number", label: "Added a year" },
        lines: { type: "text", label: "What it includes (one per line)", multiline: true }, no: { type: "text", label: "What it leaves out (one per line)", multiline: true },
        ai: { type: "text", label: "AI line" }, a3: { type: "bool", label: "Includes the third amount" }, ribbon: { type: "text", label: "Ribbon" },
      },
      default: DEFAULT_PLANS,
    },
    startPlan: { type: "text", label: "Plan picked at the start (its key)", default: "pro" },
    planLine: { type: "text", label: "The plan in the total", default: "Features: {plan}" },
    extrasTitle: { type: "text", label: "Extras title", default: "Extras (optional)", heading: "Extras: pick one or none" },
    extrasIntro: { type: "text", label: "Line under the title", default: "", multiline: true },
    extras: {
      type: "list", label: "Extras", addLabel: "+ Add an extra",
      item: {
        key: { type: "text", label: "Key in the link ({extra})" }, kicker: { type: "text", label: "Small word above the name" }, name: { type: "text", label: "Name" },
        monthly: { type: "number", label: "Price a month" }, yearly: { type: "number", label: "Price a year" }, included: { type: "text", label: "What it includes, in one line" },
        lines: { type: "text", label: "Details (one per line; start a line with # for a small heading)", multiline: true }, ribbon: { type: "text", label: "Ribbon" },
      },
      default: [],
    },
    addWords: { type: "text", label: "Words on an extra not picked", default: "Add" },
    addedWords: { type: "text", label: "Words on the picked extra", default: "Added" },
    extrasNote: { type: "text", label: "Line under the extras", default: "", multiline: true },
    button: { type: "text", label: "Button words", default: "Start with {product} {plan}", heading: "Start button" },
    link: { type: "link", label: "Button link", default: { href: "/start?plan={plan}&step={step}&extra={extra}&billing={billing}" }, help: "{plan}, {step} and {extra} are the picked keys; {billing} is monthly or annual. A part left empty is dropped." },
    freeButton: { type: "text", label: "Button words on Free", default: "Start free" },
    freeExtraButton: { type: "text", label: "Button words on Free with an extra", default: "Continue to sign up" },
    freeLink: { type: "link", label: "Button link on Free", default: { href: "/start?plan=free&extra={extra}&billing={billing}" } },
    note: { type: "text", label: "Line under the button", default: "You'll see the full price on the payment page before anything is charged." },
    freeNote: { type: "text", label: "Line under the button on Free", default: "No card needed." },
    source: { type: "text", label: "Where these prices come from (not shown on the page)", default: "", help: "A site seed that fills the prices from the IDA catalog writes the date it read them here." },
  },
  options: {
    layout: { label: "Layout", type: "select", default: "calculator", choices: [{ value: "calculator", label: "Calculator" }, { value: "switch", label: "Switch only (the Monthly/Yearly switch for the Price tables on this page)" }] },
    accent: { label: "Highlight color (picked card, slider, checks)", type: "color", default: "" },
  },
  parts: {
    switch: { label: "Monthly/Yearly switch", selector: ".ds-pc-cyc", kind: "box" },
    switchOn: { label: "Switch (picked)", selector: ".ds-pc-cyc [aria-pressed=true]", kind: "box" },
    card: { label: "Cards", selector: ".ds-pc-card", kind: "box" },
    cardPicked: { label: "Card (picked)", selector: ".ds-pc-card:has(>.ds-pc-in:checked)", kind: "box" },
    name: { label: "Plan names", selector: ".ds-pc-pn", kind: "text" },
    price: { label: "Prices", selector: ".ds-pc-amt", kind: "text" },
    features: { label: "What is included", selector: ".ds-pc-feat", kind: "text" },
    ai: { label: "AI line", selector: ".ds-pc-feat .ds-pc-ai", kind: "text" },
    step: { label: "Titles", selector: ".ds-pc-step", kind: "text" },
    slider: { label: "Slider box", selector: ".ds-pc-vol", kind: "box" },
    amounts: { label: "Amounts", selector: ".ds-pc-amounts>div", kind: "box" },
    ribbon: { label: "Ribbon", selector: ".ds-pc-rib", kind: "box" },
    add: { label: "Add line on an extra", selector: ".ds-pc-add", kind: "box" },
    addPicked: { label: "Add line (picked)", selector: ".ds-pc-card:has(>.ds-pc-in:checked) .ds-pc-add", kind: "box" },
    total: { label: "Total box", selector: ".ds-pc-total", kind: "box" },
    button: { label: "Button", selector: ".ds-btn", kind: "box" },
    buttonHover: { label: "Button (pointer over it)", selector: ".ds-btn:hover", kind: "box" },
  },
  cssNeeds: ["button"],
  css: [
    ".ds-pc{--ds-pc-a:var(--ds-pc-accent,var(--ds-action));display:flex;flex-direction:column;gap:1em;min-width:0}",
    ".ds-pc-top{display:flex;justify-content:flex-end}",
    // Switch only: as wide as its two words, like a Button, in a row Container (whose children otherwise share the row).
    ".ds-pc-only{flex-direction:row;justify-content:flex-end}.ds-pc-cyc{flex:none}.ds-box.ds-row>.ds-pc-only{flex:0 1 auto;min-width:0}",
    ".ds-pc-cyc{display:inline-flex;border:1px solid var(--ds-border);border-radius:999px;overflow:hidden;background:var(--ds-surface)}",
    ".ds-pc-cyc button{border:0;background:none;font:inherit;font-size:.85rem;font-weight:600;color:var(--ds-muted);padding:.4em 1em;cursor:pointer}",
    ".ds-pc-cyc [aria-pressed=true]{background:var(--ds-text);color:var(--ds-bg)}",
    ".ds-pc-cyc button:focus-visible{outline:2px solid var(--ds-pc-a);outline-offset:-2px}",
    ".ds-pc-card{position:relative;display:flex;flex-direction:column;gap:.5em;min-width:0;padding:1em;border:2px solid var(--ds-border);border-radius:var(--ds-radius-lg);background:var(--ds-surface)}",
    ".ds-pc-card:has(>.ds-pc-in:checked){border-color:var(--ds-pc-a)}",
    ".ds-pc-card:has(>.ds-pc-in:focus-visible){outline:2px solid var(--ds-pc-a);outline-offset:2px}",
    ".ds-pc-in{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}",
    ".ds-pc-card label{display:flex;flex-direction:column;gap:.35em;cursor:pointer}",
    ".ds-pc-card label::after{content:\"\";position:absolute;inset:0;border-radius:inherit}",
    ".ds-pc-pn{font-size:.75rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ds-muted);display:flex;gap:.5em;align-items:center;flex-wrap:wrap}",
    ".ds-pc-amt{display:grid;font-family:var(--ds-font-heading);font-size:1.6rem;font-weight:800;line-height:1.15;color:var(--ds-text)}",
    ".ds-pc-amt small{font-family:var(--ds-font-body);font-size:.8rem;font-weight:500;color:var(--ds-muted)}",
    ".ds-pc-amt>span{grid-area:1/1}.ds-pc-py{visibility:hidden}",
    "html[data-ds-cycle=year] .ds-pc-pm{visibility:hidden}html[data-ds-cycle=year] .ds-pc-py{visibility:visible}",
    ".ds-pc-feat{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.25em;font-size:.875rem}",
    ".ds-pc-feat li{display:flex;gap:.45em}.ds-pc-feat li::before{content:\"\\2713\";color:var(--ds-pc-a);font-weight:700;flex:none}",
    ".ds-pc-feat li.ds-pc-no::before{content:\"\\2013\";color:var(--ds-muted)}",
    ".ds-pc-feat li.ds-pc-ai{font-weight:600}",
    ".ds-pc-free{display:grid;grid-template-columns:minmax(0,1fr);gap:.6em}",
    ".ds-pc-fh{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.6em;align-items:baseline}",
    ".ds-pc-fh label{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:.6em}",
    ".ds-pc-side{margin:0;font-size:.8rem;color:var(--ds-muted);max-width:28ch}",
    ".ds-pc-free .ds-pc-feat{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,14rem),1fr));gap:.25em 1em}",
    ".ds-pc-or{display:flex;align-items:center;gap:.6em;color:var(--ds-muted);font-size:.8rem;font-weight:600}",
    ".ds-pc-or::before,.ds-pc-or::after{content:\"\";flex:1;border-top:1px solid var(--ds-border)}",
    ".ds-pc-paid{display:flex;flex-direction:column;gap:.9em}",
    ".ds-pc:has(.ds-pc-free>.ds-pc-in:checked) .ds-pc-paid{opacity:.55}",
    ".ds-pc-step{font-family:var(--ds-font-heading);font-weight:700;color:var(--ds-text)}",
    ".ds-pc-vol{display:flex;flex-direction:column;gap:.6em;padding:1em 1.1em;border:2px solid var(--ds-pc-a);border-radius:var(--ds-radius-lg);background:var(--ds-surface)}",
    ".ds-pc:has(.ds-pc-free>.ds-pc-in:checked) .ds-pc-vol{border-color:var(--ds-border)}",
    ".ds-pc-vh{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.6em;align-items:baseline}",
    ".ds-pc-vp{font-size:1.35rem}",
    ".ds-pc-range{width:100%;accent-color:var(--ds-pc-a);margin:0}",
    ".ds-pc-range:focus-visible{outline:2px solid var(--ds-pc-a);outline-offset:4px}",
    ".ds-pc-stops{display:flex;justify-content:space-between;font-size:.72rem;color:var(--ds-muted);font-variant-numeric:tabular-nums}",
    ".ds-pc-stops .ds-pc-on{color:var(--ds-pc-a);font-weight:700}",
    ".ds-pc-amounts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.5em}",
    ".ds-pc-amounts>div{display:flex;flex-direction:column;min-width:0;padding:.5em .65em;border-radius:var(--ds-radius);background:var(--ds-bg)}",
    ".ds-pc-amounts b{font-family:var(--ds-font-heading);font-size:1.1rem;font-weight:800;font-variant-numeric:tabular-nums}",
    ".ds-pc-amounts span{font-size:.8rem;color:var(--ds-muted)}.ds-pc-amounts .ds-pc-dim b{opacity:.45}",
    ".ds-pc-plans,.ds-pc-xgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.75em}",
    "@media (max-width:900px){.ds-pc-plans,.ds-pc-xgrid{grid-template-columns:minmax(0,1fr)}}",
    ".ds-pc-rib{font-size:.65rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;background:var(--ds-pc-a);color:#fff;border-radius:999px;padding:.1em .6em}",
    ".ds-pc-extras{display:flex;flex-direction:column;gap:.6em}",
    ".ds-pc-xh{display:flex;justify-content:space-between;gap:.6em;flex-wrap:wrap;align-items:baseline}",
    ".ds-pc-intro,.ds-pc-xnote{margin:0;font-size:.85rem;color:var(--ds-muted)}",
    ".ds-pc-rem{border:0;background:none;padding:.3em 0;font:inherit;font-size:.85rem;color:var(--ds-pc-a);text-decoration:underline;cursor:pointer;position:relative;z-index:1}",
    ".ds-pc-xk{font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ds-pc-a)}",
    ".ds-pc-xn{font-family:var(--ds-font-heading);font-weight:700;display:flex;gap:.5em;justify-content:space-between;flex-wrap:wrap;align-items:flex-start}",
    ".ds-pc-x .ds-pc-amt{font-size:1.35rem}",
    ".ds-pc-inc{font-size:.8rem;font-weight:600;color:var(--ds-pc-a)}",
    ".ds-pc-add{border:1px solid var(--ds-border);border-radius:var(--ds-radius);padding:.35em;text-align:center;font-size:.8rem;font-weight:600}",
    ".ds-pc-card:has(>.ds-pc-in:checked) .ds-pc-add{background:var(--ds-pc-a);border-color:var(--ds-pc-a);color:#fff}",
    ".ds-pc-xs{font-size:.65rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ds-pc-a);margin-top:.25em}",
    ".ds-pc-x .ds-pc-feat{font-size:.8rem}",
    ".ds-pc-total{display:flex;flex-direction:column;gap:.3em;padding:1em 1.1em;border-radius:var(--ds-radius-lg);background:var(--ds-text);color:var(--ds-bg)}",
    ".ds-pc-ln{display:flex;justify-content:space-between;gap:.75em;flex-wrap:wrap;font-size:.875rem;opacity:.85}",
    ".ds-pc-ln b,.ds-pc-sum b{font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".ds-pc-sum{display:flex;justify-content:space-between;gap:.75em;flex-wrap:wrap;align-items:baseline;border-top:1px solid currentColor;padding-top:.5em;margin-top:.2em}",
    ".ds-pc-sum b{font-family:var(--ds-font-heading);font-size:1.6rem;font-weight:800}",
    ".ds-pc-sub{margin:0;font-size:.8rem;opacity:.85}.ds-pc-sub[hidden]{display:none}",
    ".ds-pc-go{display:flex;flex-direction:column;align-items:center;gap:.4em;text-align:center}",
    ".ds-pc-note{font-size:.8rem;color:var(--ds-muted)}",
    "@media (prefers-reduced-motion:no-preference){.ds-pc-card{transition:border-color .15s}}",
  ].join(""),
  js: {
    id: "plan-calculator",
    code: `${PC_CALC_JS}
var pcRoot=document.documentElement;
var pcBoxes=[].map.call(document.querySelectorAll(".ds-pc[data-ds-pc]"),function(el){
var dj=el.querySelector(".ds-pc-data");if(!dj)return null;var d;try{d=JSON.parse(dj.textContent);}catch(e){return null;}
var st={free:false,step:0,plan:d.startPlan,extra:"",year:false};
var q=function(s){return el.querySelector(s);},qa=function(s){return [].slice.call(el.querySelectorAll(s));};
var range=q(".ds-pc-range"),radios=qa(".ds-pc-card>input[type=radio]"),boxes=qa(".ds-pc-x>input[type=checkbox]"),rem=q(".ds-pc-rem");
var price=function(m,y,plus,zero){var p=plus?"+":"";if(!m&&!y)return "<span>"+p+"$0<small>"+zero+"</small></span>";return '<span class="ds-pc-pm">'+p+pcMoney(m)+'<small> a month</small></span><span class="ds-pc-py">'+p+pcMoney(pcPer(m,y,true))+'<small> a month, billed '+pcMoney(y)+' a year</small></span>';};
var esc=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");};
var plan=function(){for(var i=0;i<d.plans.length;i++)if(d.plans[i].key===st.plan)return d.plans[i];return d.plans[0]||null;};
var render=function(){
var v=pcCalc(d,st),s=d.steps[st.step],p=plan(),a3=!d.a3Off||(p&&p.a3);
if(s){var vp=q("[data-pc=vp]");if(vp)vp.innerHTML=price(s.m,s.y,false,"");
for(var j=0;j<3;j++){var b=q("[data-pc=a"+j+"]");if(b)b.textContent=pcNum(s.a[j]);}
var l2=q("[data-pc=l2]");if(l2){l2.textContent=a3?d.amounts[2]:d.a3Off;l2.parentNode.classList.toggle("ds-pc-dim",!a3);}
qa(".ds-pc-stops span").forEach(function(x,i){x.classList.toggle("ds-pc-on",i===st.step);});
if(range)range.setAttribute("aria-valuetext",s.label+": "+[0,1].filter(function(j){return d.shorts[j];}).map(function(j){return pcNum(s.a[j])+" "+d.shorts[j];}).join(", ")+", "+pcMoney(pcPer(s.m,s.y,st.year))+" a month");}
boxes.forEach(function(b){var on=b.value===st.extra;b.checked=on;var a=b.parentNode.querySelector(".ds-pc-add");if(a)a.textContent=on?"\\u2713 "+d.added:d.add;});
if(rem)rem.hidden=!st.extra;
var t=q(".ds-pc-total");if(t)t.innerHTML=v.lines.map(function(x){return '<div class="ds-pc-ln"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></div>';}).join("")+'<div class="ds-pc-sum"><span>'+esc(v.sumLabel)+'</span><b>'+esc(v.sum)+'</b></div><p class="ds-pc-sub"'+(v.sub?"":" hidden")+'>'+esc(v.sub)+'</p>';
var go=q(".ds-pc-go .ds-btn");if(go){go.textContent=v.button;if(!/^(javascript|data|vbscript):/i.test(v.href))go.setAttribute("href",v.href);}
var nt=q(".ds-pc-note");if(nt)nt.textContent=v.note;};
radios.forEach(function(r){r.addEventListener("change",function(){if(!r.checked)return;if(r.value==="free")st.free=true;else{st.free=false;st.plan=r.value;}render();});});
var toPaid=function(){if(!st.free)return;st.free=false;radios.forEach(function(r){r.checked=r.value===st.plan;});};
if(range){range.addEventListener("input",function(){st.step=+range.value||0;toPaid();render();});
var vol=q(".ds-pc-vol");if(vol)vol.addEventListener("click",function(){if(st.free){toPaid();render();}});}
boxes.forEach(function(b){b.addEventListener("change",function(){st.extra=b.checked?b.value:(st.extra===b.value?"":st.extra);render();});});
if(rem)rem.addEventListener("click",function(){st.extra="";render();});
return{st:st,render:render};}).filter(Boolean);
var pcLinks=function(y){[].forEach.call(document.querySelectorAll("a[data-ds-yhref]"),function(a){if(!a.hasAttribute("data-ds-mhref"))a.setAttribute("data-ds-mhref",a.getAttribute("href")||"");a.setAttribute("href",a.getAttribute(y?"data-ds-yhref":"data-ds-mhref"));});};
var pcCycle=function(y){if(y)pcRoot.setAttribute("data-ds-cycle","year");else pcRoot.removeAttribute("data-ds-cycle");
[].forEach.call(document.querySelectorAll(".ds-pc-cyc [data-cy]"),function(b){b.setAttribute("aria-pressed",String((b.getAttribute("data-cy")==="year")===y));});
pcLinks(y);pcBoxes.forEach(function(c){c.st.year=y;c.render();});};
document.addEventListener("click",function(e){var b=e.target&&e.target.closest?e.target.closest(".ds-pc-cyc [data-cy]"):null;if(b)pcCycle(b.getAttribute("data-cy")==="year");});`,
  },
  render(w, ctx) {
    const d = pcData(w);
    const accent = String(opt(w, PLAN_CALCULATOR, "accent") || "").trim();
    if (/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|var\(--[\w-]+\))$/i.test(accent)) ctx.rule(`--ds-pc-accent:${accent}`);
    if (opt(w, PLAN_CALCULATOR, "layout") === "switch") {
      return `<div${ctx.root("ds-pc ds-pc-only")}>${switchHtml(d.cycle ?? { month: "Monthly", year: "Yearly" })}</div>`;
    }
    return `<div${ctx.root("ds-pc")} data-ds-pc>${calculatorHtml(w, d)}</div>`;
  },
};
