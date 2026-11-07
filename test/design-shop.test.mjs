// test/design-shop.test.mjs — the Shop and Donate widgets (SCOPE_ARION_REDESIGN
// step 6): registered in Website mode, compiled to plain HTML that names the
// business's OLIVER shop, one shared script, and no price that the server uses.
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";

import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { widgetsForMode, plannedForMode } from "../src/design/modes.ts";
import { setShopContext, resetShopContext } from "../src/design/shopContext.ts";

const KEY = "shp_0123456789abcdef0123";
const doc = (widgets) => normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "Shop", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s1", columns: [{ id: "c1", widgets }] }] });
const PRODUCTS = [
  { id: "o1", name: "Mug <b>", slug: "mug", category: "Cups", image: "https://cdn.example/mug.png", variants: [{ price_id: "p1", price_cents: 1250, currency: "USD", in_stock: true }, { price_id: "p2", price_cents: 1500, currency: "USD", in_stock: false }] },
  { id: "o2", name: "Hat", slug: "hat", category: "Clothes", variants: [{ price_id: "p3", price_cents: 2000, currency: "USD", in_stock: true }] },
];

afterEach(() => resetShopContext());

describe("the Shop widgets", () => {
  test("are Website widgets, registered once, all built", () => {
    for (const t of ["shop-grid", "shop-product", "shop-cart", "donate"]) {
      assert.ok(WIDGETS[t], t);
      assert.equal(WIDGETS[t].group, "Shop");
      assert.ok(widgetsForMode("website").some((d) => d.type === t), `${t} in the Website panel`);
    }
    assert.deepEqual(plannedForMode("website"), []);
  });

  test("not connected to a shop: the owner gets the note, a visitor never sees an instruction meant for the owner, never a broken checkout", () => {
    const p = compilePage(doc([{ id: "g", type: "shop-grid", content: {} }, { id: "c", type: "shop-cart", content: {} }]));
    assert.match(p.html, /Our shop is opening soon\. Get in touch to order\./);
    assert.doesNotMatch(p.html, /not connected|Open Website, then Shop/, "owner instructions on the public page (dev click 6 Nov 2026)");
    assert.doesNotMatch(p.html, /class="[^"]*ds-cart-btn/, "no cart without a shop");
    assert.ok(!/data-shop=/.test(p.html));
    assert.ok(p.notes.some((n) => n.kind === "shop" && /Open Website, then Shop/.test(n.text || n.message || JSON.stringify(n))));
  });

  test("connected: the page names the shop and oliver-api, and ships one shared script", () => {
    setShopContext({ shopKey: KEY, apiBase: "https://api.example.com/" });
    const p = compilePage(doc([
      { id: "g", type: "shop-grid", content: { category: "Cups" } },
      { id: "pr", type: "shop-product", content: {} },
      { id: "c", type: "shop-cart", content: {} },
      { id: "d", type: "donate", content: {} },
    ]));
    assert.equal((p.html.match(new RegExp(`data-shop="${KEY}"`, "g")) || []).length, 4);
    assert.match(p.html, /data-api="https:\/\/api\.example\.com"/);
    assert.match(p.html, /data-category="Cups"/);
    assert.equal((p.js.match(/\.ds-cart-btn\[data-shop\]/g) || []).length, 1, "the script once for four widgets");
    assert.ok(p.js.length < 12000, `script ${p.js.length} bytes`);
    assert.doesNotThrow(() => new Function(p.js), "the script parses");
    // Donor pays the fees is ticked by default.
    assert.match(p.html, /<input type="checkbox" name="cover" checked>/);
  });

  test("the widget's own shop slot wins; a malformed key is refused", () => {
    setShopContext({ shopKey: KEY, apiBase: "https://api.example.com" });
    const own = "shp_ffffffffffffffffffff";
    assert.match(compilePage(doc([{ id: "c", type: "shop-cart", content: { shop: own } }])).html, new RegExp(`data-shop="${own}"`));
    assert.match(compilePage(doc([{ id: "c", type: "shop-cart", content: { shop: "nope\"><script>" } }])).html, new RegExp(`data-shop="${KEY}"`));
  });

  test("known products are drawn into the page (escaped), filtered by category, for visitors without the script", () => {
    setShopContext({ shopKey: KEY, apiBase: "https://api.example.com", products: PRODUCTS });
    const p = compilePage(doc([{ id: "g", type: "shop-grid", content: { category: "cups" } }]));
    assert.match(p.html, /Mug &lt;b&gt;/);
    assert.ok(!/Hat/.test(p.html));
    assert.match(p.html, /\$12\.50/, "the in-stock variant's price");
    assert.match(p.html, /href="\/product\/\?p=mug"/);
  });

  test("the cart sends only price ids and quantities to checkout (the server prices it)", () => {
    setShopContext({ shopKey: KEY, apiBase: "https://api.example.com" });
    const js = compilePage(doc([{ id: "c", type: "shop-cart", content: {} }])).js;
    assert.match(js, /items:load\(key\)\.map\(function\(i\)\{return\{price_id:i\.p,qty:i\.q\}\}\)/);
    assert.match(js, /"Content-Type":"text\/plain"/, "a simple request: no CORS preflight from any website");
  });

  test("same input, same bytes", () => {
    setShopContext({ shopKey: KEY, apiBase: "https://api.example.com", products: PRODUCTS });
    const d = doc([{ id: "g", type: "shop-grid", content: {} }, { id: "d", type: "donate", content: {} }]);
    assert.equal(compilePage(d).html, compilePage(d).html);
  });
});
