// serverPublishEntry.ts - the pure compiler a Website Studio publish uses, bundled for arion-api so a
// scheduled post (a blog post at its date, a newsletter issue at its website time) goes live with no
// browser (D-NEWSLETTER-STUDIO-POST-WAITS-FOR-PUBLISH + D-SCHEDULED-POSTS-WORDPRESS-ONLY, 20 Nov 2026;
// scope SCOPE_NEWSLETTER_FROM_POST_2026-11-17 question 3 (a), Brandon's decision 20 Nov 2026 via the
// coordinator: "build (a) properly now").
//
// scripts/build-server-publish.mjs bundles THIS file (esbuild, node ESM) into arion-api's
// vendor/portal-site-publish/ with the Portal commit and the hash of every source file it holds, and
// writes the parity fixture arion-api's test/server-publish-parity checks (the bundle's files equal the
// Portal's own compileForPublish for one design, its posts and a kit). test/server-publish-bundle here
// fails when the compiler's source changes and the bundle was not built again.
//
// Same functions the Publish bar calls (sitePublish.compileForPublish + postPages.withPostPages +
// sitePublish.withLocalMedia); nothing else.
export { compileForPublish, withNotFoundDefault, withLocalMedia } from './sitePublish';
export { withPostPages } from './postPages';
export { normalizeSite } from '../../design/schema';
// The shop the Shop, Product, Cart and Donate widgets sell from is a module value the Studio sets (design/shopContext);
// a scheduled publish has no Studio, so arion-api sets it (lib/sitePublish/shopContext.js) before it compiles.
// D-SCHEDULED-PUBLISH-HAS-NO-SHOP, 26 Nov 2026.
export { setShopContext, resetShopContext } from '../../design/shopContext';
// Which widgets a publish leaves empty, and the sentences that say so: a scheduled publish records them the way the
// Publish bar shows them (Gate B follow-up to N-PUBLISH-DROPS-UNKNOWN-WIDGETS-SILENTLY, 26 Nov 2026).
export { unknownWidgets, publishWarningLines } from './unknownWidgets';
