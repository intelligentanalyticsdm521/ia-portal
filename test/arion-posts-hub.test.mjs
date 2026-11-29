// test/arion-posts-hub.test.mjs — Website > Posts on the platform (SCOPE_ARION_REDESIGN
// step 5, piece 5): which list a site gets, a publish that cannot read the posts
// stops (it would take every post page off the website), the editor's picture
// addresses, staging's push carries the posts, and the screens' words.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { postsStep } from "../src/arion/sites/sitePublish.ts";
import { mediaShown, mediaStored } from "../src/arion/sites/postMedia.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("a publish that cannot read the posts stops, in plain words", async () => {
  await assert.rejects(postsStep({ postsForPublish: async () => { throw new Error("503"); } }, "S1"), /Your posts could not be read, so nothing was published/);
  const add = await postsStep({ postsForPublish: async () => ({ landings: [], posts: [], terms: [] }) }, "S1");
  assert.equal(typeof add, "function");
});

test("the Publish bar and staging's Push both compile the posts; Push reads them before it copies", () => {
  // 17 Nov 2026 (Newsletter from a post): the Publish bar and Publish with the newsletter share ONE publish, compileAndPublish.
  const bar = read("src/arion/sites/SitePublishBar.tsx");
  assert.match(bar, /await compileAndPublishChecked\(ops, \{ siteId, env, site: prep\.site/);
  const one = read("src/arion/sites/sitePublish.ts");
  assert.match(one.slice(one.indexOf("export async function compileAndPublish")), /const addPosts = await postsStep\(ops, siteId\);/);
  const push = read("src/arion/sites/StagingControls.tsx");
  const doPush = push.slice(push.indexOf("const doPush"), push.indexOf("const push ="));
  assert.ok(doPush.indexOf("postsStep(ops, siteId)") > -1 && doPush.indexOf("postsStep(ops, siteId)") < doPush.indexOf("ops.stagingPush(siteId)"), "posts are read before staging is copied over production");
});

test("kept pictures show in the editor from the public media route and are stored back as /media/", () => {
  const base = "http://api.example/public/site-media/S1";
  const stored = '<p>x</p><img src="/media/0123456789abcdef.png" alt="A"><img src="https://cdn.example/b.png">';
  const shown = mediaShown(stored, base);
  assert.match(shown, /src="http:\/\/api\.example\/public\/site-media\/S1\/media\/0123456789abcdef\.png"/);
  assert.match(shown, /src="https:\/\/cdn\.example\/b\.png"/);
  assert.equal(mediaStored(shown, base), stored);
});

test("a site built in the Design Builder (or static) gets the posts on the platform; a WordPress site keeps its list", () => {
  const route = read("src/arion/pages/website/WebsitePosts.tsx");
  assert.match(route, /const onPlatform = useOnPlatform\(site, siteId\);/);
  const hook = read("src/arion/sites/useOnPlatform.ts");
  assert.match(hook, /if \(!wp\) \{ setOn\(true\)/);
  // 12 Nov 2026 (Bring your current site over): in Staging, a WordPress website's staging design counts too.
  assert.match(hook, /const ask = async \(\) => !!\(await ops\.getDesign\(siteId, 'production'\)\) \|\| \(env === 'staging' && !!\(await ops\.getDesign\(siteId, 'staging'\)\)\);/);
  assert.match(hook, /ask\(\)\.then\(\(d\) => \{ if \(live\) setOn\(d\); \}\)/);
  assert.match(read("src/arion/pages/website/WebsitePages.tsx"), /useOnPlatform\(selectedSite as any, sid, kind === 'page', siteEnv\)/, "Pages decides the same way (in the environment it shows)");
  assert.match(route, /<PostsHub siteId=\{siteId\}/);
  assert.match(route, /<WebsitePages kind="post" \/>/);
  const router = read("src/pages/ServiceRouter.tsx");
  assert.match(router, /case 'arion_website_posts': arionPage = <WebsitePosts \/>; break;/);
});

test("the Posts page has the scope's parts: Landing pages, Posts, the Categories & tags pop-up, the plan's limit", () => {
  const hub = read("src/arion/sites/PostsHub.tsx");
  assert.match(hub, /<Card title="Landing pages"/);
  assert.match(hub, /<Card title="Posts">/);
  assert.match(hub, /title="Categories & tags"/);
  assert.match(hub, /Landing pages come with ARION Standard and up\./);
  assert.match(hub, /Bring posts over from WordPress/);
  assert.doesNotMatch(hub, /window\.(confirm|prompt|alert)\(/, "the app's own dialogs only");
});

test("the screens never say tenant, never show HTML to type, never a credential", () => {
  for (const f of ["src/arion/sites/PostsHub.tsx", "src/arion/sites/PostBodyEditor.tsx", "src/arion/pages/website/WebsitePosts.tsx"]) {
    const code = read(f).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    const words = [...code.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)].map((m) => m[2]).concat([...code.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]));
    for (const w of words) {
      assert.doesNotMatch(w, /\btenant\b/i, `${f}: ${w}`);
      assert.doesNotMatch(w, /password|secret/i, `${f}: ${w}`);
    }
  }
});

test("Bring posts over from WordPress says how many old addresses now go to their posts, and any link still opening a WordPress file (link audit 15 Nov)", () => {
  const hub = read("src/arion/sites/PostsHub.tsx");
  const modal = hub.slice(hub.indexOf("function ImportModal"), hub.indexOf("/* ── The editor"));
  assert.match(modal, /old WordPress address\$\{r\.redirects === 1 \? ' now goes' : 'es now go'\}/);
  assert.match(modal, /\(SEO, Redirects\)/);
  assert.match(modal, /still open\$\{r\.filesLeft === 1 \? 's' : ''\} a file on the WordPress site/);
  assert.match(read("src/arion/sites/siteOpsApi.ts"), /redirects\?: number; filesLeft\?: number;/);
});

test("the Posts tour and Self Guided show Bring posts over from WordPress, under the header's More (RR-a2.2)", () => {
  const hub = read("src/arion/sites/PostsHub.tsx");
  // RR-a2.2 (28 Nov 2026): the button moved under "More" (kept on every site with a landing page).
  assert.match(hub, /<HeaderMoreMenu tour="posts-more"[\s\S]{0,200}\{ key: 'import', label: 'Bring posts over from WordPress', tour: 'posts-import', onClick: \(\) => setImportOpen\(true\) \}/);
  const tours = read("src/journeys/content/arionPages.ts");
  const posts = tours.slice(tours.indexOf("arion_website_posts: {"), tours.indexOf("arion_website_menus: {"));
  const doIt = posts.slice(posts.indexOf("doIt: ["));
  assert.ok(posts.slice(0, posts.indexOf("doIt: [")).includes(`targetSelector: '[data-tour="posts-more"]'`), "a Tour stop on More");
  assert.ok(doIt.includes(`targetSelector: '[data-tour="posts-more"]'`) && /advance: "click"/.test(doIt), "Self Guided opens More first");
  assert.ok(doIt.includes(`targetSelector: '[data-tour="posts-import"]'`), "a Self Guided stop");
  assert.match(doIt, /This practice doesn't press it/);
});
