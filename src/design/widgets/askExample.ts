/**
 * design/widgets/askExample.ts — the Ask IDA example (Website Studio, General; 15 Nov 2026).
 *
 * Brandon approved getida.ai's bold effects on 15 Nov 2026 (knowledge-base walks/
 * MOCKUP_GETIDA_BOLD_EFFECTS_2026-11-15.html, effect 4): under the hero logo, a question types itself, IDA
 * thinks, answers, then shows what it used and waits for the visitor's OK ("shows its work and asks before it
 * acts, in 10 seconds"), and it loops. The numbers are a sample and say so (the "Sample business" chip is always
 * drawn). Its space is held from the start (a hidden copy of each line under the typed one, the Used line and
 * the buttons only fade), so nothing on the page moves while it types.
 *
 * Visitors who ask for less motion, and pages without the script, see the whole example at once.
 * The colors are the theme's; each part has its own Style (the question bubble, the answer, the chips, the buttons).
 */
import { esc } from "../html";
import { asImage, pictureHtml } from "../images";
import { list, opt, slot, str, type WidgetDef } from "./types";

/** The typing, in the approved mockup's timing: start 0.5 s, the question 55 ms a letter, IDA thinks 0.9 s, the answer 24 ms a letter, Used 0.25 s after, the buttons 0.8 s after, then again. */
export const ASK_EXAMPLE_JS = `document.querySelectorAll("[data-ds-ax]").forEach(function(x){
if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var q=x.querySelector("[data-q]"),a=x.querySelector("[data-a]"),u=x.querySelector("[data-u]"),b=x.querySelector("[data-b]");
if(!q||!a)return;
var Q=q.textContent,A=a.textContent,loop=x.getAttribute("data-loop")!=="0",pause=Number(x.getAttribute("data-pause"))||6500,T=[];
var later=function(f,ms){T.push(setTimeout(f,ms));};
var hide=function(on){[u,b].forEach(function(e){if(e)e.classList.toggle("ds-ax-hide",on);});};
var type=function(el,t,sp,done){var i=0;(function s(){el.textContent=t.slice(0,i);var c=document.createElement("span");c.className="ds-ax-caret";el.appendChild(c);if(i++<t.length)later(s,sp);else{el.textContent=t;if(done)done();}})();};
var run=function(){T.forEach(clearTimeout);T=[];q.textContent="";a.textContent="";hide(true);
later(function(){type(q,Q,55,function(){a.innerHTML='<span class="ds-ax-think"><i></i><i></i><i></i></span>';
later(function(){type(a,A,24,function(){later(function(){if(u)u.classList.remove("ds-ax-hide");},250);later(function(){if(b)b.classList.remove("ds-ax-hide");},800);if(loop)later(run,pause);});},900);});},500);};
if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();run();}});io.observe(x);}else run();
});`;

export const ASK_EXAMPLE: WidgetDef = {
  type: "ask-example", label: "Ask IDA example", group: "General", modes: ["website"], elementor: [],
  hint: "A question and IDA's answer typed in turn, with what it used and its buttons. Marked as a sample.",
  slots: {
    title: { type: "text", label: "Title", default: "Ask IDA" },
    icon: { type: "image", label: "Icon beside the title (optional)" },
    level: { type: "text", label: "Level chip", default: "IDA Basic" },
    sample: { type: "text", label: "Sample chip (always shown: the numbers are a sample)", default: "Sample business" },
    question: { type: "text", label: "Question", default: "Who owes me money?" },
    answer: { type: "text", label: "Answer", default: "Three customers owe you $4,180. The oldest is Billy Joe, 34 days late. Want me to send him a reminder?", multiline: true },
    used: { type: "list", label: "Used (what the answer came from)", addLabel: "+ Add a source", item: { words: { type: "text", label: "Source", placeholder: "Invoices > Unpaid" } },
      default: [{ words: "Invoices › Unpaid" }, { words: "Customers › Billy Joe" }] },
    buttons: { type: "list", label: "Buttons (the first is the filled one)", addLabel: "+ Add a button", item: { label: { type: "text", label: "Words" } },
      default: [{ label: "Allow once" }, { label: "Change something" }, { label: "No" }] },
  },
  options: {
    loop: { label: "Play it again after a pause", type: "bool", default: true },
    pause: { label: "Pause before it plays again (s)", type: "number", default: 6.5, min: 2, max: 60, when: { key: "loop", is: [true] } },
  },
  parts: {
    header: { label: "Title line", selector: ".ds-ax-hd", kind: "text" },
    level: { label: "Level chip", selector: ".ds-ax-lvl", kind: "box" },
    sample: { label: "Sample chip", selector: ".ds-ax-smp", kind: "box" },
    question: { label: "Question bubble", selector: ".ds-ax-me", kind: "box" },
    answer: { label: "Answer", selector: ".ds-ax-ans", kind: "box" },
    used: { label: "Used line", selector: ".ds-ax-src", kind: "text" },
    button: { label: "Buttons", selector: ".ds-ax-allow span", kind: "box" },
    first: { label: "The filled button", selector: ".ds-ax-allow .ds-ax-k", kind: "box" },
  },
  css: ".ds-ax{display:flex;flex-direction:column;gap:8px;width:min(440px,100%);background:var(--ds-surface);color:var(--ds-text);border-radius:16px;padding:12px;font-size:13.5px;line-height:1.55}"
    + ".ds-ax-hd{display:flex;align-items:center;gap:8px;font:700 13px var(--ds-font-heading)}.ds-ax-hd img{width:22px;height:22px;flex:none;object-fit:contain;display:block;border-radius:0}.ds-ax-hd picture{display:contents}.ds-ax-sp{flex:1}"
    + ".ds-ax-chip{display:inline-flex;align-items:center;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:999px;padding:1px 8px;font:600 11.5px var(--ds-font-body);white-space:nowrap}.ds-ax-smp{border-style:dashed;color:var(--ds-muted)}"
    + ".ds-ax-typ{display:grid}.ds-ax-typ>*{grid-area:1/1}.ds-ax-ghost{visibility:hidden}"
    + ".ds-ax-me{justify-self:end;background:var(--ds-action);color:var(--ds-on-action);border-radius:14px 14px 4px 14px;padding:8px 12px;max-width:88%}"
    + ".ds-ax-ans{background:color-mix(in srgb,var(--ds-text) 6%,var(--ds-surface));border-radius:14px 14px 14px 4px;padding:9px 12px;display:flex;flex-direction:column;gap:7px}"
    + ".ds-ax-src{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:12px;color:var(--ds-muted);border-top:1px dashed var(--ds-border);padding-top:6px;transition:opacity .4s}.ds-ax-src b{font-weight:600;color:var(--ds-text)}"
    + ".ds-ax-allow{display:flex;gap:6px;flex-wrap:wrap;transition:opacity .4s}.ds-ax-allow span{border:1px solid var(--ds-border);border-radius:8px;padding:4px 10px;font-size:12px;font-weight:600;background:var(--ds-surface)}.ds-ax-allow .ds-ax-k{background:var(--ds-action);border-color:var(--ds-action);color:var(--ds-on-action)}"
    + ".ds-ax-hide{opacity:0}.ds-ax-caret{display:inline-block;width:2px;height:1em;background:currentColor;vertical-align:-2px;margin-left:1px}"
    + ".ds-ax-think{display:inline-flex;gap:4px;align-items:center;height:1.2em}.ds-ax-think i{width:6px;height:6px;border-radius:50%;background:var(--ds-action);opacity:.5}"
    + ".ds-ax-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"
    + "@media (prefers-reduced-motion:no-preference){.ds-ax-caret{animation:ds-ax-blink 1s steps(2) infinite}.ds-ax-think i{animation:ds-ax-th 1s ease-in-out infinite}.ds-ax-think i:nth-child(2){animation-delay:.15s}.ds-ax-think i:nth-child(3){animation-delay:.3s}@keyframes ds-ax-blink{50%{opacity:0}}@keyframes ds-ax-th{50%{opacity:1;transform:translateY(-3px)}}}",
  js: { id: "ask-example", code: ASK_EXAMPLE_JS },
  render(w, ctx) {
    const t = (k: string) => str(slot(w, ASK_EXAMPLE, k)).trim();
    const q = t("question"), a = t("answer");
    // The numbers are a sample: the chip is drawn even when its words are cleared.
    const sample = t("sample") || "Sample";
    const img = asImage(w.content.icon);
    const icon = img ? pictureHtml({ ...img, alt: "" }, ctx, { maxPx: 44, noLcp: true }) : "";
    const used = list(slot(w, ASK_EXAMPLE, "used")).map((u) => str(u.words).trim()).filter(Boolean);
    const buttons = list(slot(w, ASK_EXAMPLE, "buttons")).map((b) => str(b.label).trim()).filter(Boolean);
    const loop = opt(w, ASK_EXAMPLE, "loop") !== false;
    const pause = Math.max(2, Math.min(60, Number(opt(w, ASK_EXAMPLE, "pause")) || 6.5));
    const level = t("level");
    const head = `<div class="ds-ax-hd">${icon}${esc(t("title"))}<span class="ds-ax-sp"></span>${level ? `<span class="ds-ax-chip ds-ax-lvl">${esc(level)}</span>` : ""}<span class="ds-ax-chip ds-ax-smp">${esc(sample)}</span></div>`;
    // Screen readers get the example once, whole; the typed copies are hidden from them.
    const sr = `<span class="ds-ax-sr">Example. Question: ${esc(q)} Answer: ${esc(a)}</span>`;
    const ask = `<div class="ds-ax-typ" aria-hidden="true"><div class="ds-ax-me ds-ax-ghost">${esc(q)}</div><div class="ds-ax-me" data-q>${esc(q)}</div></div>`;
    const src = used.length ? `<div class="ds-ax-src" data-u aria-hidden="true"><b>Used:</b>${used.map((u, i) => `${i ? "<span>&middot;</span>" : ""}<span>${esc(u)}</span>`).join("")}</div>` : "";
    const btns = buttons.length ? `<div class="ds-ax-allow" data-b aria-hidden="true">${buttons.map((b, i) => `<span${i ? "" : ' class="ds-ax-k"'}>${esc(b)}</span>`).join("")}</div>` : "";
    const ans = `<div class="ds-ax-ans"><div class="ds-ax-typ" aria-hidden="true"><span class="ds-ax-ghost">${esc(a)}</span><span data-a>${esc(a)}</span></div>${src}${btns}</div>`;
    const data = ` data-ds-ax${loop ? "" : ' data-loop="0"'}${loop && pause !== 6.5 ? ` data-pause="${Math.round(pause * 1000)}"` : ""}`;
    return `<div${ctx.root("ds-ax", `${data} role="group" aria-label="${esc(t("title") || "Ask IDA")} example"`)}>${head}${sr}${ask}${ans}</div>`;
  },
};
