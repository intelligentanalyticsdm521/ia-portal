// test/contacts-phone-search-width.test.mjs - D-CONTACTS-PHONE-SEARCH-OVERFLOW (walk 17 Nov 2026):
// CRM & Marketing > Contacts at phone width: the "Search name, email, phone" box in the filter-chip row was
// w-64 at every width inside a row that never wrapped, and ran 38 px off the right edge.
//
// Fix: on a phone (below Tailwind's sm, 640 px) the box takes the full width of its own line in the row;
// from sm up it is w-64 in the same row as before. jsdom draws no layout, so this reads the classes the
// REAL SparkFilterPills + SparkSearchBox render (the plan banner is not touched).
//
// MUTATION-TESTED: the box back to "w-64" -> red; the row back to "flex items-center justify-between
// gap-3" -> red; restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app/spark/contacts");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { SparkFilterPills } from "./src/components/spark/SparkFilterPills.tsx";
      import { SparkSearchBox } from "./src/components/spark/SparkSearchBox.tsx";
      export function row(width) {
        return createElement(SparkFilterPills, {
          pills: [{ key: "all", label: "All", count: 12 }, { key: "unsubscribed", label: "Unsubscribed", count: 3 }],
          active: "all", onChange: () => {},
          right: createElement(SparkSearchBox, { value: "", onChange: () => {}, placeholder: "Search name, email, phone, company, location…", width }),
        });
      }
    `,
  });
});
after(() => { dom.window.close(); });

const classes = (el) => new Set(String(el?.getAttribute("class") || "").split(/\s+/).filter(Boolean));

test("Contacts' wide search box is full width on a phone and w-64 from sm up", () => {
  const v = ui.mountNode(ui.row("wide"));
  const box = classes(v.host.querySelector('input[type="search"]').parentElement);
  assert.ok(box.has("w-full"), "full width on a phone");
  assert.ok(box.has("min-w-0"), "may shrink below its content");
  assert.ok(box.has("sm:w-64"), "w-64 from 640 px up, as before");
  assert.ok(!box.has("w-64"), "never a fixed 256 px on a phone");
  v.unmount();
});

test("the filter-chip row puts the search on its own full-width line on a phone only", () => {
  const v = ui.mountNode(ui.row("wide"));
  const rowEl = v.host.firstElementChild;
  const r = classes(rowEl);
  assert.ok(r.has("flex-wrap"), "the row wraps on a phone");
  assert.ok(r.has("sm:flex-nowrap"), "one line from 640 px up, as before");
  const slot = classes(rowEl.lastElementChild);
  assert.ok(slot.has("w-full") && slot.has("sm:w-auto"), "the search's slot is the full line on a phone, its own width from sm up");
  assert.ok(slot.has("min-w-0"));
  v.unmount();
});

test("the default-width search box is unchanged (w-48)", () => {
  const v = ui.mountNode(ui.row("default"));
  const box = classes(v.host.querySelector('input[type="search"]').parentElement);
  assert.ok(box.has("w-48"));
  assert.ok(!box.has("w-full"));
  v.unmount();
});
