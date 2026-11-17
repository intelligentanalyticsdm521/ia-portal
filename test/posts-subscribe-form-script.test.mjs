// test/posts-subscribe-form-script.test.mjs - D-SUBSCRIBE-REDIRECT-API-HOST (17 Nov 2026), the Portal half.
//
// Brandon signed up on https://intelligentanalyticsdm.com/articles/ with the Posts block's Subscribe bar
// and left the website for the API's {"error":"not_found"}. The bar is a form.ds-form, but the script that
// takes a ds-form's submit (fetch, Accept: application/json, the bar's own thank-you words) was only put on
// a page that also had a Form widget; /articles/ had none, so the browser posted plainly. A page with a
// Subscribe bar now carries that script (once, with or without a Form widget); a page without one does not.
import test from "node:test";
import assert from "node:assert/strict";
import { compilePage } from "../src/design/compile.ts";
import { newPostsOptions } from "../src/design/widgets/posts.ts";
import { FORM_JS } from "../src/design/widgets/formScript.ts";

const POSTS_LIST = [{ title: "Spring cleanup", excerpt: "Rake", link: { href: "/blog/spring/" }, category: "Tips", categories: ["Tips"], date: "April 2, 2026", iso: "2026-04-02", author: "Ana", readTime: "1 min read", views: 3, tags: [] }];

function pageWith(widgets) {
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "Articles", theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, sections: [{ id: "s1", columns: [{ id: "c1", widgets }] }] };
  return compilePage(doc, { pagePath: "/articles/" });
}
const posts = (options) => ({ id: "posts-4066", type: "posts", content: { posts: POSTS_LIST, today: "2026-11-17" }, options: { ...newPostsOptions(), post_skin: "archive", ...options } });
const formWidget = { id: "w-contact", type: "form", content: {}, options: {} };
const handlers = (js) => (String(js || "").match(/querySelectorAll\("form\.ds-form"\)\.forEach/g) || []).length;

test("a page with only a Posts Subscribe bar carries the form script: fetch, JSON answer, its own thank-you words", () => {
  const c = pageWith([posts({ show_subscribe: true, subscribe_spark_tag: "Newsletter", subscribe_success_msg: "You're on the list." })]);
  assert.match(c.html, /<form class="ia-subscribe-form ds-form"/);
  assert.match(c.html, /data-thanks="You&#39;re on the list\."|data-thanks="You're on the list\."/);
  assert.match(c.html, /<input type="hidden" name="_purpose" value="newsletter">/);
  assert.match(c.html, /<input type="hidden" name="Tag" value="Newsletter">/, "the block's SPARK list rides with the sign-up");
  assert.equal(handlers(c.js), 1, "the submit handler is on the page");
  assert.match(c.js, /Accept:"application\/json"/, "the API answers { ok } instead of sending the visitor away");
  assert.match(c.js, /data-thanks/);
  assert.match(c.js, /preventDefault/);
});

test("Subscribe bar and a Form widget on one page: the script once", () => {
  const c = pageWith([posts({ show_subscribe: true }), formWidget]);
  assert.equal(handlers(c.js), 1);
});

test("no Subscribe bar and no Form: no form script", () => {
  const c = pageWith([posts({ show_subscribe: false })]);
  assert.equal(handlers(c.js), 0);
});

test("the Form widget and the Subscribe bar use the one shared script", () => {
  assert.equal(FORM_JS.id, "form");
  assert.match(FORM_JS.code, /fetch\(f\.action/);
});
