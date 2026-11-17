/**
 * The script every Website Studio form needs on a published page (form.ds-form): it fills the time
 * field (_t), takes the submit with fetch (Accept: application/json, so arion-api /public/forms answers
 * { ok } instead of a redirect), shows the form's own thank-you words (data-thanks) or goes to its
 * data-redirect, and never leaves the page on its own.
 *
 * One script for every widget with a ds-form: the Form widget (widgets/site.ts FORM.js) and the Posts
 * block's Subscribe bar (widgets/posts.ts, extraJs "formjs", D-SUBSCRIBE-REDIRECT-API-HOST 17 Nov 2026:
 * a page with a Subscribe bar and no Form widget had no script, so the browser posted the form plainly and
 * left the website). The compiler keeps scripts by id, so a page with both carries it once.
 */
import type { ScriptPart } from "./types";

export const FORM_JS: ScriptPart = {
  id: "form",
  code: `document.querySelectorAll("form.ds-form").forEach(function(f){
var t=f.querySelector("input[name=_t]");if(t)t.value=String(Date.now());
f.addEventListener("submit",function(e){
if(!window.fetch||!window.FormData)return;
e.preventDefault();
var b=f.querySelector("button[type=submit]"),m=f.querySelector(".ds-msg");if(b)b.disabled=true;
fetch(f.action,{method:"POST",body:new FormData(f),headers:{Accept:"application/json"}}).then(function(r){return r.ok?r.json().catch(function(){return{}}):Promise.reject(r.status);}).then(function(j){
var to=f.getAttribute("data-redirect");if(to){location.href=to;return;}
if(m){m.textContent=f.getAttribute("data-thanks")||"Thanks!";m.hidden=false;}f.reset();
}).catch(function(){if(m){m.textContent="That did not send. Please try again, or call us.";m.hidden=false;}}).then(function(){if(b)b.disabled=false;});
});
});`,
};
