/**
 * design/widgets/shop.ts — the Shop and the donate button as Website widgets
 * (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, work step 6).
 *
 *   Shop          the shop page, or a category page (a category named)
 *   Product       the product page template (the product from ?p=<slug>, or named)
 *   Cart button   the cart in the header; opens the cart and sends the buyer to checkout
 *   Donate        one-time and monthly gifts; "Add $X so 100% goes to <org>" ticked by default
 *
 * Every purchase goes through OLIVER (Brandon, 21-22 Oct 2026). The site holds
 * NO database and no prices of its own: the widgets read the business's shop
 * from oliver-api (GET /public/shop/:key), the cart lives in the visitor's own
 * browser, and Checkout is Stripe's hosted page on the business's own Stripe
 * account (POST /public/shop/:key/checkout answers its address). The server
 * prices everything; the cart only names price ids and quantities.
 *
 * One small script (id "shop", ~5 KB) serves all four. Without it a page still
 * shows the products it was published with (when the shop was known at
 * publish), and the buttons say the shop needs JavaScript.
 */
import { esc, safeHref } from "../html";
import { getShopContext, type ShopProductSnapshot } from "../shopContext";
import { linkOf } from "./basic";
import { opt, slot, str, type RenderCtx, type WidgetDef } from "./types";
import type { WidgetNode } from "../schema";

/** oliver-api lib/shopStore.js SHOP_KEY_RE. */
const SHOP_KEY = /^shp_[a-f0-9]{20}$/;

interface ShopRef { key: string; api: string; products: ShopProductSnapshot[] | null; orgName: string | null }

/** The shop a widget sells from: its own slot, else what the caller handed the compiler, else the Shop page's context. */
function shopOf(w: WidgetNode, ctx: RenderCtx): ShopRef | null {
  const extra = (ctx.extras?.shop ?? null) as Partial<{ key: string; apiBase: string; products: ShopProductSnapshot[]; orgName: string }> | null;
  const c = getShopContext();
  const own = str(w.content.shop).trim();
  const key = SHOP_KEY.test(own) ? own : (extra?.key || c.shopKey || "");
  const api = (extra?.apiBase || c.apiBase || "").replace(/\/+$/, "");
  if (!/^shp_[a-f0-9]{20}$/.test(key) || !/^https?:\/\//.test(api)) return null;
  return { key, api, products: extra?.products ?? c.products ?? null, orgName: extra?.orgName ?? c.orgName ?? null };
}

/**
 * No shop connected yet. The owner is told in Website Studio's checks (the
 * note: "not connected to a shop yet; open Website, then Shop"); a visitor
 * never sees an instruction meant for the owner (dev click 6 Nov 2026: the
 * header cart printed "Open Website, then Shop, to set it up" on every page).
 * The cart shows nothing; a shop, product or donate block says it is opening
 * soon and how to order or give meanwhile.
 */
function missing(ctx: RenderCtx, cls: string, what: string): string {
  ctx.note("shop", `${what}: not connected to a shop yet. Open Website, then Shop, to set it up.`);
  if (cls === "ds-cart-btn") return "";
  const words = cls === "ds-donate"
    ? "Online giving opens soon. Get in touch to give today."
    : "Our shop is opening soon. Get in touch to order.";
  return `<div${ctx.root(`${cls} ds-shop-missing`)}><p>${words} <a href="/contact/">Contact us</a></p></div>`;
}

function money(cents: number, currency = "USD"): string {
  const v = (Math.round(cents) / 100).toFixed(2);
  return currency.toUpperCase() === "USD" ? `$${v}` : `${v} ${esc(currency.toUpperCase())}`;
}

function priceText(p: ShopProductSnapshot): string {
  const live = p.variants.filter((v) => v.in_stock);
  const list = live.length ? live : p.variants;
  if (!list.length) return "";
  const lo = Math.min(...list.map((v) => v.price_cents));
  const hi = Math.max(...list.map((v) => v.price_cents));
  return lo === hi ? money(lo, list[0].currency) : `From ${money(lo, list[0].currency)}`;
}

function staticCards(products: ShopProductSnapshot[], category: string, productPath: string): string {
  const list = products.filter((p) => !category || String(p.category || "").toLowerCase() === category.toLowerCase());
  return list.map((p) => {
    const href = `${productPath}?p=${encodeURIComponent(p.slug || p.id)}`;
    const img = p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="600" height="600">` : "";
    return `<article class="ds-shop-card">${img ? `<a class="ds-shop-pic" href="${esc(href)}">${img}</a>` : ""}<h3><a href="${esc(href)}">${esc(p.name)}</a></h3><p class="ds-shop-price">${priceText(p)}</p></article>`;
  }).join("");
}

const SHOP_CSS = ".ds-shop{display:grid;gap:1.25em}.ds-shop-grid{display:grid;grid-template-columns:repeat(var(--ds-shop-cols,3),minmax(0,1fr));gap:1.25em}"
  + "@media (max-width:1024px){.ds-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:640px){.ds-shop-grid{grid-template-columns:1fr}}"
  + ".ds-shop-card{display:grid;gap:.5em;align-content:start;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius);padding:.9em}"
  + ".ds-shop-card h3{font-size:1.05rem;margin:0}.ds-shop-card a{color:inherit;text-decoration:none}.ds-shop-pic{display:block;aspect-ratio:1/1;overflow:hidden;border-radius:calc(var(--ds-radius) * .7);background:var(--ds-bg)}.ds-shop-pic[hidden]{display:none}"
  + ".ds-shop-pic img{width:100%;height:100%;object-fit:cover;display:block}.ds-shop-price{font-weight:700;margin:0}"
  + ".ds-shop select,.ds-shop input[type=number],.ds-product select,.ds-product input[type=number],.ds-donate input[type=number]{font:inherit;padding:.55em .7em;border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-bg);color:var(--ds-text);max-width:100%}"
  + ".ds-shop-btn{font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:var(--ds-radius);background:var(--ds-action);color:var(--ds-on-action,#fff);padding:.7em 1.1em;min-height:44px}"
  + ".ds-shop-btn:where([disabled]){opacity:.55;cursor:not-allowed}.ds-shop-btn:where(.ds-ghost){background:transparent;color:inherit;border:1px solid var(--ds-border)}"
  + ".ds-shop-msg{font-weight:600;margin:0}.ds-shop-missing{border:1px dashed var(--ds-border);border-radius:var(--ds-radius);padding:1em;color:var(--ds-muted)}"
  + ".ds-product{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:2em;align-items:start}@media (max-width:768px){.ds-product{grid-template-columns:1fr}}"
  + ".ds-product-pic img{width:100%;height:auto;border-radius:var(--ds-radius);display:block}.ds-product-info{display:grid;gap:.9em}.ds-product-info h1,.ds-product-info h2{margin:0}"
  + ".ds-cart-btn{position:relative;align-self:flex-start}.ds-cart-count{display:inline-block;min-width:1.5em;margin-left:.4em;padding:0 .4em;border-radius:999px;background:var(--ds-bg);color:var(--ds-text);font-size:.8em;line-height:1.5em;text-align:center}"
  + ".ds-cart-panel{position:fixed;inset:0 0 0 auto;width:min(420px,100vw);background:var(--ds-surface,#fff);color:var(--ds-text,#111);box-shadow:-10px 0 40px rgba(0,0,0,.2);z-index:1000;display:flex;flex-direction:column;padding:1.25em;gap:1em;overflow:auto}"
  + ".ds-cart-panel[hidden]{display:none}.ds-cart-row{display:grid;grid-template-columns:1fr auto;gap:.3em .8em;border-bottom:1px solid var(--ds-border);padding-bottom:.7em}.ds-cart-row small{color:var(--ds-muted)}"
  + ".ds-cart-q{display:flex;gap:.4em;align-items:center}.ds-cart-q button{font:inherit;min-width:36px;min-height:36px;border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:transparent;color:inherit;cursor:pointer}"
  + ".ds-donate{display:grid;gap:1em;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius);padding:1.25em}.ds-donate h2,.ds-donate h3{margin:0}"
  + ".ds-donate-amts{display:flex;flex-wrap:wrap;gap:.5em}.ds-donate-amts button{font:inherit;font-weight:700;min-height:44px;padding:.5em 1em;border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-bg);color:var(--ds-text);cursor:pointer}"
  + ".ds-donate-amts button[aria-pressed=true]{background:var(--ds-action);color:var(--ds-on-action,#fff);border-color:var(--ds-action)}.ds-donate-freq{display:flex;gap:1em;flex-wrap:wrap}.ds-donate label{display:flex;gap:.5em;align-items:center}";

/* The one script. ES5, no libraries. Reads the shop from oliver-api, keeps the
   cart in this browser (localStorage), and sends the buyer to Stripe's Checkout
   address the server answers. Prices on screen are for reading; the server
   prices the order again from OLIVER's catalog. */
const SHOP_JS = `(function(){
var shops={},CK="ds-cart:";
function $(s,r){return (r||document).querySelectorAll(s)}
function money(c,cur){var v=(Math.round(c)/100).toFixed(2);return (!cur||cur==="USD")?"$"+v:v+" "+cur}
function get(api,key){if(!shops[key]){shops[key]=fetch(api+"/public/shop/"+key).then(function(r){return r.json()}).then(function(j){if(!j||!j.data)throw new Error((j&&j.message)||"shop");return j.data})}return shops[key]}
function post(url,body){return fetch(url,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.message)||"That did not work. Please try again.");return j.data})})}
function load(key){try{return JSON.parse(localStorage.getItem(CK+key)||"[]")||[]}catch(e){return[]}}
function save(key,c){try{localStorage.setItem(CK+key,JSON.stringify(c))}catch(e){}paint(key)}
function count(key){var n=0;load(key).forEach(function(i){n+=i.q});return n}
function add(key,api,v,name,q){var c=load(key),f=null;c.forEach(function(i){if(i.p===v.price_id)f=i});if(f)f.q=Math.min(99,f.q+q);else c.push({p:v.price_id,q:q,n:name,v:v.label||"",c:v.price_cents,u:v.currency});save(key,c);open(key,api)}
function label(v){var o=v.options||{},a=[];for(var k in o)a.push(o[k]);return a.length?a.join(" / "):(v.label||"")}
function paint(key){$(".ds-cart-btn[data-shop='"+key+"'] .ds-cart-count").forEach(function(e){e.textContent=String(count(key))});var p=document.getElementById("ds-cart-"+key);if(p&&!p.hidden)fill(p,key)}
function panel(key,api){var p=document.getElementById("ds-cart-"+key);if(p)return p;p=document.createElement("aside");p.id="ds-cart-"+key;p.className="ds-cart-panel";p.setAttribute("role","dialog");p.setAttribute("aria-label","Your cart");p.hidden=true;p.setAttribute("data-api",api);document.body.appendChild(p);return p}
function fill(p,key){var c=load(key),api=p.getAttribute("data-api"),h="<div style='display:flex;justify-content:space-between;align-items:center'><h2 style='margin:0;font-size:1.25rem'>Your cart</h2><button type='button' class='ds-shop-btn ds-ghost' data-x>Close</button></div>",t=0,cur="USD";
if(!c.length)h+="<p>Your cart is empty.</p>";
c.forEach(function(i,n){t+=i.c*i.q;cur=i.u||cur;h+="<div class='ds-cart-row'><div><strong></strong><br><small></small></div><div>"+money(i.c*i.q,i.u)+"</div><div class='ds-cart-q'><button type='button' aria-label='One fewer' data-d='"+n+"'>&minus;</button><span>"+i.q+"</span><button type='button' aria-label='One more' data-i='"+n+"'>+</button></div><div><button type='button' class='ds-shop-btn ds-ghost' data-r='"+n+"'>Remove</button></div></div>"});
if(c.length)h+="<p><strong>Subtotal "+money(t,cur)+"</strong><br><small>Shipping, tax and any discount code are added at checkout.</small></p><button type='button' class='ds-shop-btn' data-go>Check out</button><p class='ds-shop-msg' role='status' hidden></p>";
p.innerHTML=h;var rows=p.querySelectorAll(".ds-cart-row");c.forEach(function(i,n){rows[n].querySelector("strong").textContent=i.n;rows[n].querySelector("small").textContent=i.v});
p.querySelector("[data-x]").onclick=function(){p.hidden=true};
$("[data-d]",p).forEach(function(b){b.onclick=function(){var c=load(key),n=+b.getAttribute("data-d");c[n].q--;if(c[n].q<1)c.splice(n,1);save(key,c)}});
$("[data-i]",p).forEach(function(b){b.onclick=function(){var c=load(key),n=+b.getAttribute("data-i");c[n].q=Math.min(99,c[n].q+1);save(key,c)}});
$("[data-r]",p).forEach(function(b){b.onclick=function(){var c=load(key);c.splice(+b.getAttribute("data-r"),1);save(key,c)}});
var go=p.querySelector("[data-go]");if(go)go.onclick=function(){var m=p.querySelector(".ds-shop-msg");go.disabled=true;post(api+"/public/shop/"+key+"/checkout",{items:load(key).map(function(i){return{price_id:i.p,qty:i.q}}),return_url:location.href.split("#")[0]}).then(function(d){location.href=d.url}).catch(function(e){m.textContent=e.message;m.hidden=false;go.disabled=false})}}
function open(key,api){var p=panel(key,api);fill(p,key);p.hidden=false}
function buyBox(el,key,api,prod,shop){var live=prod.variants,box=document.createElement("div");box.style.display="grid";box.style.gap=".6em";
var sel=null;if(live.length>1){sel=document.createElement("select");sel.setAttribute("aria-label","Choose");live.forEach(function(v,n){var o=document.createElement("option");o.value=String(n);o.textContent=label(v)+" \\u2014 "+money(v.price_cents,v.currency)+(v.in_stock?"":" (sold out)");o.disabled=!v.in_stock;sel.appendChild(o)});box.appendChild(sel)}
var b=document.createElement("button");b.type="button";b.className="ds-shop-btn";var any=live.some(function(v){return v.in_stock});b.textContent=!shop.open?"Not for sale right now":any?"Add to cart":"Sold out";b.disabled=!any||!shop.open;
if(sel){for(var n=0;n<live.length;n++)if(live[n].in_stock){sel.value=String(n);break}}
b.onclick=function(){var v=live[sel?+sel.value:0];if(v&&v.in_stock)add(key,api,v,prod.name,1)};box.appendChild(b);el.appendChild(box)}
function card(prod,key,api,shop,path){var a=document.createElement("article");a.className="ds-shop-card";var href=path+"?p="+encodeURIComponent(prod.slug||prod.id);
a.innerHTML="<a class='ds-shop-pic'></a><h3><a></a></h3><p class='ds-shop-price'></p>";var links=a.querySelectorAll("a");links[0].href=href;links[1].href=href;links[1].textContent=prod.name;
if(prod.image){var im=document.createElement("img");im.src=prod.image;im.alt=prod.name;im.loading="lazy";links[0].appendChild(im)}else links[0].hidden=true;
var ps=prod.variants.map(function(v){return v.price_cents}),lo=Math.min.apply(null,ps),hi=Math.max.apply(null,ps);a.querySelector(".ds-shop-price").textContent=ps.length?(lo===hi?"":"From ")+money(lo,prod.variants[0].currency):"";buyBox(a,key,api,prod,shop);return a}
$(".ds-shop[data-shop]").forEach(function(el){var key=el.getAttribute("data-shop"),api=el.getAttribute("data-api"),cat=(el.getAttribute("data-category")||"").toLowerCase(),path=el.getAttribute("data-product-path")||"/product/",g=el.querySelector(".ds-shop-grid");
get(api,key).then(function(s){var list=s.products.filter(function(p){return !cat||String(p.category||"").toLowerCase()===cat});g.innerHTML="";if(!s.open||!list.length){g.innerHTML="<p></p>";g.firstChild.textContent=s.open?(el.getAttribute("data-empty")||"Nothing here yet."):"The shop is closed right now.";return}list.forEach(function(p){g.appendChild(card(p,key,api,s,path))})}).catch(function(){})});
$(".ds-product[data-shop]").forEach(function(el){var key=el.getAttribute("data-shop"),api=el.getAttribute("data-api"),want=el.getAttribute("data-slug")||(new URLSearchParams(location.search)).get("p")||"";
get(api,key).then(function(s){var p=null;s.products.forEach(function(x){if(x.slug===want||x.id===want)p=x});var info=el.querySelector(".ds-product-info"),pic=el.querySelector(".ds-product-pic");
if(!p){info.innerHTML="<p>That product was not found.</p>";return}info.innerHTML="<h1></h1><p class='ds-shop-price'></p><div class='ds-product-desc'></div>";info.querySelector("h1").textContent=p.name;
var ps=p.variants.map(function(v){return v.price_cents});info.querySelector(".ds-shop-price").textContent=ps.length?money(Math.min.apply(null,ps),p.variants[0].currency):"";info.querySelector(".ds-product-desc").textContent=p.description||"";
pic.innerHTML="";if(p.image){var im=document.createElement("img");im.src=p.image;im.alt=p.name;pic.appendChild(im)}buyBox(info,key,api,p,s);document.title=p.name+" \\u00b7 "+(s.name||document.title)}).catch(function(){})});
$(".ds-cart-btn[data-shop]").forEach(function(b){var key=b.getAttribute("data-shop"),api=b.getAttribute("data-api");panel(key,api);b.addEventListener("click",function(){open(key,api)});paint(key)});
var sid=/[?&]session_id=(cs_[A-Za-z0-9_]+)/.exec(location.search);
if(/[?&]order=thanks/.test(location.search)&&sid){$("[data-shop]").forEach(function(e){var k=e.getAttribute("data-shop"),ap=e.getAttribute("data-api");if(!k||!ap||e.__thx)return;e.__thx=1;fetch(ap+"/public/shop/"+k+"/order-status?session_id="+sid[1]).then(function(r){return r.json()}).then(function(j){var st=j&&j.data&&j.data.status;if(st!=="paid"&&st!=="pending")return;save(k,[]);$(".ds-shop .ds-shop-thanks").forEach(function(m){if(st==="pending")m.textContent="Thank you! We are confirming your payment. A receipt will be emailed as soon as it clears.";m.hidden=false})}).catch(function(){})})}
if(/[?&]gift=thanks/.test(location.search)){$(".ds-donate .ds-shop-thanks").forEach(function(e){e.hidden=false})}
$(".ds-donate[data-shop]").forEach(function(el){var key=el.getAttribute("data-shop"),api=el.getAttribute("data-api"),amt=0,qt=0,form=el.querySelector("form"),msg=el.querySelector(".ds-shop-msg"),cov=el.querySelector("input[name=cover]"),covl=el.querySelector(".ds-donate-cover-line"),other=el.querySelector("input[name=other]");
function q(){var a=amt;if(!(a>=100)){covl.textContent="Add a little so 100% goes to the cause";return}clearTimeout(qt);qt=setTimeout(function(){fetch(api+"/public/shop/"+key+"/donate/quote?amount_cents="+a).then(function(r){return r.json()}).then(function(j){if(j&&j.data)covl.textContent=j.data.line}).catch(function(){})},250)}
$(".ds-donate-amts button",el).forEach(function(b){b.onclick=function(){$(".ds-donate-amts button",el).forEach(function(x){x.setAttribute("aria-pressed","false")});b.setAttribute("aria-pressed","true");amt=+b.getAttribute("data-c");if(other)other.value="";q()}});
if(other)other.oninput=function(){$(".ds-donate-amts button",el).forEach(function(x){x.setAttribute("aria-pressed","false")});amt=Math.round(parseFloat(other.value||"0")*100)||0;q()};
get(api,key).then(function(s){if(!s.donations){el.querySelector(".ds-donate-body").innerHTML="<p>Gifts are not taken here right now.</p>";return}var box=el.querySelector(".ds-donate-amts");box.innerHTML="";(s.donations.amounts||[]).forEach(function(c,n){var b=document.createElement("button");b.type="button";b.setAttribute("data-c",String(c));b.setAttribute("aria-pressed",n===1?"true":"false");b.textContent=money(c).replace(".00","");box.appendChild(b);b.onclick=function(){$(".ds-donate-amts button",el).forEach(function(x){x.setAttribute("aria-pressed","false")});b.setAttribute("aria-pressed","true");amt=c;if(other)other.value="";q()};if(n===1)amt=c});
if(!amt&&s.donations.amounts&&s.donations.amounts[0])amt=s.donations.amounts[0];cov.checked=!!s.donations.cover_default;if(!s.donations.monthly){var m=el.querySelector(".ds-donate-freq");if(m)m.hidden=true}q()}).catch(function(){});
form.addEventListener("submit",function(e){e.preventDefault();var b=form.querySelector("button[type=submit]");if(!(amt>=100)){msg.textContent="Choose an amount of at least $1.";msg.hidden=false;return}b.disabled=true;var f=form.querySelector("input[name=freq]:checked");
post(api+"/public/shop/"+key+"/donate",{amount_cents:amt,frequency:f?f.value:"once",cover_fees:!!cov.checked,return_url:location.href.split("#")[0]}).then(function(d){location.href=d.url}).catch(function(err){msg.textContent=err.message;msg.hidden=false;b.disabled=false})})});
})();`;

const SHOP_SCRIPT = { id: "shop", code: SHOP_JS };

const shopSlot = { type: "text" as const, label: "Shop (empty = this business's shop)", default: "" };

export const SHOP_GRID: WidgetDef = {
  type: "shop-grid", label: "Shop", group: "Shop", modes: ["website"], elementor: ["woocommerce-products", "wc-archive-products", "woocommerce-product-category"],
  hint: "Your products from OLIVER. Name a category to make a category page; leave it empty for the whole shop.",
  slots: {
    heading: { type: "text", label: "Heading", default: "Shop" },
    category: { type: "text", label: "Category (empty = every product)", default: "" },
    product_page: { type: "link", label: "Product page", default: { href: "/product/" } },
    empty: { type: "text", label: "When there is nothing to show", default: "Nothing here yet. Check back soon." },
    shop: shopSlot,
  },
  options: { columns: { label: "Columns", type: "number", default: 3, min: 1, max: 4 } },
  css: SHOP_CSS,
  js: SHOP_SCRIPT,
  render(w, ctx) {
    const shop = shopOf(w, ctx);
    if (!shop) return missing(ctx, "ds-shop", "Shop");
    const cols = Math.max(1, Math.min(4, Number(opt(w, SHOP_GRID, "columns")) || 3));
    if (cols !== 3) ctx.rule(`--ds-shop-cols:${cols}`);
    const heading = str(slot(w, SHOP_GRID, "heading"));
    const category = str(slot(w, SHOP_GRID, "category")).trim();
    const productPath = safeHref(linkOf(slot(w, SHOP_GRID, "product_page"))?.href || "/product/");
    const cards = shop.products ? staticCards(shop.products, category, productPath) : "";
    return `<section${ctx.root("ds-shop")} data-shop="${esc(shop.key)}" data-api="${esc(shop.api)}"${category ? ` data-category="${esc(category)}"` : ""} data-product-path="${esc(productPath)}" data-empty="${esc(str(slot(w, SHOP_GRID, "empty")))}">`
      + `${heading ? `<h2>${esc(heading)}</h2>` : ""}<p class="ds-shop-msg ds-shop-thanks" hidden>Thank you! Your order is in, and a receipt is on its way to your email.</p>`
      + `<div class="ds-shop-grid">${cards}</div><noscript><p>Turn on JavaScript to shop here.</p></noscript></section>`;
  },
};

export const SHOP_PRODUCT: WidgetDef = {
  type: "shop-product", label: "Product", group: "Shop", modes: ["website"], elementor: ["woocommerce-product-add-to-cart", "wc-single-elements", "woocommerce-product-images"],
  hint: "The product page. It shows the product named in the address (?p=…), so one page serves every product.",
  slots: {
    product: { type: "text", label: "Product (empty = from the page address)", default: "" },
    shop: shopSlot,
  },
  css: SHOP_CSS,
  js: SHOP_SCRIPT,
  render(w, ctx) {
    const shop = shopOf(w, ctx);
    if (!shop) return missing(ctx, "ds-product", "Product");
    const slug = str(slot(w, SHOP_PRODUCT, "product")).trim();
    const p = slug && shop.products ? shop.products.find((x) => x.slug === slug || x.id === slug) : null;
    const pic = p?.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" width="800" height="800">` : "";
    const info = p ? `<h1>${esc(p.name)}</h1><p class="ds-shop-price">${priceText(p)}</p><div class="ds-product-desc">${esc(p.description || "")}</div>` : `<p>Loading the product…</p>`;
    return `<section${ctx.root("ds-product")} data-shop="${esc(shop.key)}" data-api="${esc(shop.api)}"${slug ? ` data-slug="${esc(slug)}"` : ""}>`
      + `<div class="ds-product-pic">${pic}</div><div class="ds-product-info">${info}</div><noscript><p>Turn on JavaScript to buy here.</p></noscript></section>`;
  },
};

export const SHOP_CART: WidgetDef = {
  type: "shop-cart", label: "Cart button", group: "Shop", modes: ["website"], elementor: ["woocommerce-menu-cart"],
  hint: "Put it in the header. It shows how many things are in the cart and opens the cart.",
  slots: { label: { type: "text", label: "Words", default: "Cart" }, shop: shopSlot },
  css: SHOP_CSS,
  js: SHOP_SCRIPT,
  render(w, ctx) {
    const shop = shopOf(w, ctx);
    if (!shop) return missing(ctx, "ds-cart-btn", "Cart button");
    return `<button type="button"${ctx.root("ds-shop-btn ds-cart-btn")} data-shop="${esc(shop.key)}" data-api="${esc(shop.api)}">${esc(str(slot(w, SHOP_CART, "label")) || "Cart")}<span class="ds-cart-count" aria-label="items in the cart">0</span></button>`;
  },
};

export const DONATE: WidgetDef = {
  type: "donate", label: "Donate", group: "Shop", modes: ["website"], elementor: ["give-form", "paypal-button"],
  hint: "One-time and monthly gifts on OLIVER Payments. \"Donor pays the fees\" is ticked unless the donor unticks it.",
  slots: {
    heading: { type: "text", label: "Heading", default: "Give today" },
    intro: { type: "text", label: "A line under it", default: "", multiline: true },
    button: { type: "text", label: "Button words", default: "Give" },
    shop: shopSlot,
  },
  css: SHOP_CSS,
  js: SHOP_SCRIPT,
  render(w, ctx) {
    const shop = shopOf(w, ctx);
    if (!shop) return missing(ctx, "ds-donate", "Donate");
    const heading = str(slot(w, DONATE, "heading"));
    const intro = str(slot(w, DONATE, "intro"));
    const org = shop.orgName ? esc(shop.orgName) : "the cause";
    const id = `${w.id}-don`;
    return `<section${ctx.root("ds-donate")} data-shop="${esc(shop.key)}" data-api="${esc(shop.api)}">`
      + `${heading ? `<h2>${esc(heading)}</h2>` : ""}${intro ? `<p>${esc(intro)}</p>` : ""}`
      + `<p class="ds-shop-msg ds-shop-thanks" hidden>Thank you for your gift! A receipt is on its way to your email.</p>`
      + `<div class="ds-donate-body"><form novalidate>`
      + `<div class="ds-donate-amts" role="group" aria-label="Amount"></div>`
      + `<label for="${id}-other">Other amount ($) <input id="${id}-other" name="other" type="number" min="1" step="1" inputmode="decimal"></label>`
      + `<div class="ds-donate-freq" role="radiogroup" aria-label="How often"><label><input type="radio" name="freq" value="once" checked> One time</label><label><input type="radio" name="freq" value="month"> Monthly</label></div>`
      + `<label><input type="checkbox" name="cover" checked> <span class="ds-donate-cover-line">Add a little so 100% goes to ${org}</span></label>`
      + `<button type="submit" class="ds-shop-btn">${esc(str(slot(w, DONATE, "button")) || "Give")}</button>`
      + `<p class="ds-shop-msg" role="status" hidden></p></form></div><noscript><p>Turn on JavaScript to give here.</p></noscript></section>`;
  },
};

export const SHOP_WIDGETS: WidgetDef[] = [SHOP_GRID, SHOP_PRODUCT, SHOP_CART, DONATE];
