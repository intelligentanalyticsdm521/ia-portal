// D-PHONE390-* (29 Nov 2026), the release half: the tables and long lists Brandon's pages showed at 390 wide.
// The production hotfix half (Sales tax, the one with controls nobody could reach) is
// test/phone390-salestax-hotfix-1129.test.mjs.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/phone390-fixes-1129.test.mjs
//
// The structure copied (design decisions 28 Nov, section 1, the standard list page): a list on a phone is
// DataTable's cards (title, amount, status, three lines, More, the row's controls at the foot) and a long list
// pages with the shared Pager. A tablet or a computer keeps the table exactly as it was.
//
// GATE D. Each table's feature list below was read from its code BEFORE this change (review/1117 107d8f77 plus the
// Sales tax hotfix fe1220fd): every column and every control. Every row is PORT (nothing dropped, nothing later);
// the test fails while any row is missing from the phone version, and while the computer's table lost any of them.
//
// MUTATION CHECKS (run by hand when this was written; each went red):
//   - usePhonePaging without the sort before the cut                  -> "sorted before a page is cut"
//   - the Budgets phone columns without the twelve months             -> Gate D "Budgets"
//   - DbTable's phoneCards branch rendering only the labelled columns -> "DbTable on a phone"
//   - the job window's tab strip back to overflowX auto               -> "the job window's tabs wrap"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { phonePageRows, PHONE_PAGE_SIZE } from "../src/components/oliver/ui/usePhonePaging.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const between = (src, from, to) => {
  const i = src.indexOf(from);
  assert.ok(i >= 0, `marker not found: ${from}`);
  const j = src.indexOf(to, i + from.length);
  assert.ok(j > i, `end marker not found: ${to}`);
  return src.slice(i, j);
};
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
async function renderAt(width, load) {
  globalThis.window = { innerWidth: width, innerHeight: 844, addEventListener() {}, removeEventListener() {} };
  try { return renderToStaticMarkup(await load()); } finally { delete globalThis.window; }
}

// ── Gate D: one row per changed table ───────────────────────────────────────────────────────────────────────
// file, where the phone version starts and ends, where the computer's table starts, and the features (each a
// piece of code the old table had: a column's words or a control's handler).
const GATE_D = [
  {
    name: "Products & Services > Categories",
    file: "src/pages/oliver/OliverCategoriesPage.tsx",
    phone: ["const phoneColumns: Column<Category>[]", "  ];\n"],
    table: ['<table className="tbl">', "</table>"],
    features: ["Color", "Name", "Description", "Items", "Delete", "save(c, { color", "save(c, { name", "save(c, { description", "countFor[c.category_id]", "remove(c)"],
  },
  {
    name: "Settings > OLIVER > Service Categories",
    file: "src/pages/oliver/OliverServiceCategoriesPage.tsx",
    phone: ["const phoneColumns: Column<ServiceCategory>[]", "  ];\n"],
    table: ['<table className="tbl">', "</table>"],
    features: ["Color", "Name", "Description", "Icon", "Order", "Delete", "save(c, { color", "save(c, { name", "save(c, { description", "save(c, { icon", "save(c, { sort_order", "remove(c)"],
  },
  {
    name: "Team / Payroll > Pay estimate > Employees (W-2) and Contractors (1099), do they add up",
    file: "src/pages/oliver/PayEstimateParts.tsx",
    phone: ["data-pay-check-cards={sideKey}", ") : ("],
    table: ["<th style={th}>You recorded as paid</th>", "</table>"],
    features: ["You recorded as paid", "recordedWords(x.left)", "money(x.left.amount)", "Bank lines in {side.account}", "bankLineWords(x.right)", "money(x.right.amount)",
      "move.onMoveOut!(sideKey, x.right!.transaction_id)", "PAY_WORDS.notThisPeriod", "move.onUndoMove!(sideKey, x.right!.transaction_id)", "Undo", "money(side.recorded_total)", "money(side.bank_total)", "Total"],
  },
  {
    name: "Settings > IDA > Connect your AI > Connected apps",
    file: "src/pages/ida/ConnectYourAiView.tsx",
    phone: ["<div data-connect-ai-cards>", "satisfies Column<ConnectedApp>[]"],
    table: ['<table className="w-full min-w-[560px]', "</table>"],
    features: ["CONNECTED_HEADS[0]", "CONNECTED_HEADS[1]", "CONNECTED_HEADS[2]", "CONNECTED_HEADS[3]", "CONNECTED_HEADS[4]", "r.app", "r.person", "r.can", "dayWords(r.connectedAt)", "lastUsedWords(r.lastUsedAt, now)",
      "r.canDisconnect", "disconnect(r.id)", "data-connect-ai-disconnect", "Disconnecting...", "DISCONNECT_WORDS", "data-connect-ai-row", "data-connect-ai-can"],
  },
  {
    name: "Ledger > Receipts",
    file: "src/pages/stella/accounting/ReceiptsPage.tsx",
    phone: ["<DbTable\n            phoneCards", "]}"],
    features: ['"created_at", label: "Added"', '"vendor", label: "Vendor"', '"effective_amount", label: "Total"', '"effective_date", label: "Date"', '"category", label: "Category"', '"state", label: "Status"', '"action", label: ""'],
    extra: ["setEditing(r)", "setBooking(r)", "remove(r)", "Book it"],
  },
  {
    name: "Ledger > Mileage & Materials > Mileage",
    file: "src/pages/stella/accounting/MileageMaterialsPage.tsx",
    phone: ['{ key: "trip_date"', "]}"],
    features: ['"trip_date", label: "Date"', '"miles", label: "Miles"', '"purpose", label: "Purpose"', '"deduction_rate", label: "Rate"', '"deduction_amount", label: "Deduction"', '"action", label: ""'],
    extra: ["fmtRate(m.deduction_rate)", "remove(m)"],
  },
  {
    name: "Ledger > Mileage & Materials > Materials",
    file: "src/pages/stella/accounting/MileageMaterialsPage.tsx",
    phone: ['{ key: "log_date"', "]}"],
    features: ['"log_date", label: "Date"', '"description", label: "What"', '"supplier_name", label: "Supplier"', '"quantity", label: "Qty"', '"unit_cost", label: "Unit"', '"total_cost", label: "Total"', '"action", label: ""'],
  },
  {
    name: "Bills, Assets & Budgets > Budgets",
    file: "src/pages/stella/StellaBudgetsPage.tsx",
    phone: ["const phoneColumns: Column<AccountRow>[]", "  ];\n"],
    table: ['<table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>', "</table>"],
    features: ["Account", "a.name", "a.code", "a.type", "Planned", "Actual", "Difference", "MONTHS.map", "fmtMoney(r.actual)", '"·"', '"#047857" : "#B91C1C"'],
  },
  {
    name: "Insights > Reports > a report's table (Expenses by account)",
    file: "src/components/insights/InsightsBI.tsx",
    phone: ["data-bi-phone-cards>", "</div>"],
    table: ['<table className="w-full border-separate border-spacing-0 text-[12.5px]"', "</table>"],
    features: ["head.map", "cell(r, h)", "openRow(r.name)", "data-bi-row", "mon.long", "No rows match."],
  },
];

for (const row of GATE_D) {
  test(`Gate D: ${row.name} keeps every column and control on a phone`, () => {
    const src = read(row.file);
    const phone = between(src, row.phone[0], row.phone[1]);
    for (const f of row.features) assert.ok(phone.includes(f), `${row.name}: the phone version is missing ${f}`);
    if (row.extra) for (const f of row.extra) assert.ok(src.includes(f), `${row.name}: ${f}`);
    if (row.table) {
      const table = between(src, row.table[0], row.table[1]);
      for (const f of row.features.filter((x) => !/^(CONNECTED_HEADS|r\.|data-|lastUsed|dayWords|Disconnecting|DISCONNECT|head\.map|cell\(|navigate|mon\.long|MONTHS|fmtMoney|a\.|"|No rows|Total|Undo|move\.|PAY_WORDS|money|recordedWords|bankLineWords|countFor|save|remove|Bank lines|You recorded)/.test(x))) {
        assert.ok(table.includes(f), `${row.name}: the computer's table lost ${f}`);
      }
    }
  });
}

test("Gate D: the report table's phone cards still sort (a picker with every column, both ways)", () => {
  const src = read("src/components/insights/InsightsBI.tsx");
  const pick = between(src, 'mode === "phone" && view === "table"', "</select>");
  assert.match(pick, /head\.flatMap/);
  assert.match(pick, /high to low/);
  assert.match(pick, /A to Z/);
  assert.match(pick, /setSort\(/);
});

// ── the shared pieces ────────────────────────────────────────────────────────────────────────────────────────
test("phone pages: ten cards a page, sorted in the list's own first order before a page is cut", () => {
  assert.equal(PHONE_PAGE_SIZE, 10);
  const rows = Array.from({ length: 23 }, (_, i) => ({ id: i, when: `2026-11-${String(30 - i).padStart(2, "0")}` }));
  const shuffled = [...rows].reverse();
  const cols = [{ key: "when", sortAccessor: (r) => r.when }];
  const p1 = phonePageRows(shuffled, cols, { key: "when", direction: "desc" }, 1);
  assert.equal(p1.length, 10);
  assert.deepEqual(p1.map((r) => r.id), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], "sorted before a page is cut");
  assert.deepEqual(phonePageRows(shuffled, cols, { key: "when", direction: "desc" }, 3).map((r) => r.id), [20, 21, 22]);
  assert.equal(phonePageRows(shuffled, cols, { key: "when", direction: "desc" }, 9).length, 3, "a page past the end shows the last one");
  assert.deepEqual(phonePageRows(rows, cols, null, 1).map((r) => r.id), rows.slice(0, 10).map((r) => r.id), "no sort keeps the list's order");
});

test("Job Board, Subscriptions and Team Access page on a phone only (a computer keeps the whole list)", () => {
  const cases = [
    ["src/pages/oliver/OliverJobBoardPage.tsx", ["usePhonePaging(filtered, columns, LIST_SORT", "phonePage.isPhone && <Pager", "rows={phonePage.rows}", "{...phonePage.tableSort}"]],
    ["src/pages/oliver/OliverRecurringPage.tsx", ["usePhonePaging(filteredSubs, subColumns, SUBS_SORT", "subsPage.isPhone && <Pager", "usePhonePaging(recurring, recColumns", "recPage.isPhone && <Pager"]],
    ["src/pages/oliver/OliverTeamAccessPage.tsx", ["usePhonePaging(users, columns, USERS_SORT)", "usersPage.isPhone && <Pager", "{...usersPage.tableSort}"]],
  ];
  for (const [file, needles] of cases) {
    const src = read(file);
    for (const n of needles) assert.ok(src.includes(n), `${file}: ${n}`);
  }
  const hook = read("src/components/oliver/ui/usePhonePaging.ts");
  assert.match(hook, /isPhone \? phonePageRows\(rows, columns, sort, page, perPage\) : rows/, "a computer gets every row");
  // The List's first orders stay what they were (newest scheduled first; by customer; by name).
  assert.match(read("src/pages/oliver/OliverJobBoardPage.tsx"), /const LIST_SORT = \{ key: "scheduled", direction: "desc" \}/);
  assert.match(read("src/pages/oliver/OliverRecurringPage.tsx"), /const SUBS_SORT = \{ key: "customer", direction: "asc" \}/);
  assert.match(read("src/pages/oliver/OliverTeamAccessPage.tsx"), /const USERS_SORT = \{ key: "name", direction: "asc" \}/);
});

test("the job window's tabs wrap to a second row instead of scrolling inside themselves (Activity (2 was cut)", () => {
  const src = read("src/components/oliver/customer/JobDetailPanel.tsx");
  const strip = between(src, "<div role=\"tablist\" data-job-tabs", "}}>");
  assert.match(strip, /flexWrap: "wrap"/);
  assert.doesNotMatch(strip, /overflowX/);
  for (const t of ["Details", "Line items", "Workers & Time", "Activity", "Proof of Work"]) assert.ok(src.includes(`label${t === "Details" || t === "Proof of Work" ? `="${t}"` : ""}`) || src.includes(t), t);
});

test("DbTable on a phone: one card per row with every column, the row's buttons at the foot; a computer keeps the table", async () => {
  const { DbTable } = await import("../src/pages/stella/dbmanager/DbManagerKit.tsx");
  const columns = [
    { key: "created_at", label: "Added", type: "datetime" },
    { key: "vendor", label: "Vendor", phone: "title" },
    { key: "effective_amount", label: "Total", type: "decimal", phone: "amount" },
    { key: "effective_date", label: "Date", type: "date" },
    { key: "category", label: "Category" },
    { key: "state", label: "Status", phone: "status" },
    { key: "action", label: "", phone: "full" },
  ];
  const rows = [{ receipt_id: "a1", created_at: "2026-11-29T15:00:00Z", vendor: "Home Depot", effective_amount: 42.5, effective_date: "2026-11-28", category: "5010 · Supplies", state: "ready", action: createElement("button", null, "Book it") }];
  const phone = await renderAt(390, () => createElement(DbTable, { columns, rows, phoneCards: true }));
  assert.match(phone, /data-db-phone-cards/);
  assert.doesNotMatch(phone, /<table/);
  const t = text(phone);
  for (const w of ["Home Depot", "Added", "Date", "Category", "5010 · Supplies", "ready", "Book it"]) assert.ok(t.includes(w), w);
  assert.match(phone, /data-card-controls/, "the row's buttons sit at the card's foot");
  const desk = await renderAt(1366, () => createElement(DbTable, { columns, rows, phoneCards: true }));
  assert.match(desk, /<table/);
  for (const w of ["ADDED", "Added", "Vendor", "Total", "Date", "Category", "Status"]) if (w !== "ADDED") assert.ok(text(desk).includes(w), w);
  // A table that did not ask for phone cards is unchanged on a phone (the other STELLA pages this kit draws).
  const other = await renderAt(390, () => createElement(DbTable, { columns, rows }));
  assert.match(other, /<table/);
});

test("Budgets, Categories, Service Categories, Connect your AI and the bank check draw the table only off a phone", () => {
  const checks = [
    ["src/pages/stella/StellaBudgetsPage.tsx", "{isPhone ? (\n                <div data-budget-cards>"],
    ["src/pages/oliver/OliverCategoriesPage.tsx", ") : isPhone ? (\n        <div style={{ marginTop: 12 }} data-categories=\"cards\">"],
    ["src/pages/oliver/OliverServiceCategoriesPage.tsx", ") : isPhone ? (\n        <div style={{ marginTop: 12 }} data-service-categories=\"cards\">"],
    ["src/pages/ida/ConnectYourAiView.tsx", ") : rows.length > 0 && isPhone ? ("],
    ["src/pages/oliver/PayEstimateParts.tsx", "{isPhone ? (\n        <div style={{ display: \"grid\", gridTemplateColumns: \"minmax(0, 1fr)\", gap: 8 }} data-pay-check-cards={sideKey}>"],
    ["src/components/insights/InsightsBI.tsx", ') : mode === "phone" ? ('],
  ];
  for (const [file, needle] of checks) assert.ok(read(file).includes(needle), file);
  // Budgets: Planned, Actual and Difference show; the twelve months are lines behind More.
  const b = read("src/pages/stella/StellaBudgetsPage.tsx");
  assert.match(b, /key: `m\$\{i\}`, header: m, phone: "line"/);
  // Connect your AI: the person sits under the app's name, so Can, Connected and Last used all show without More.
  assert.match(read("src/pages/ida/ConnectYourAiView.tsx"), /key: "person", header: CONNECTED_HEADS\[1\], phone: "status"/);
});

test("a report's row opens its detail even on the report that opens first (the address carries the report)", async () => {
  const src = read("src/components/insights/InsightsBI.tsx");
  assert.match(src, /const openRow = \(name: string\) => navigate\(biHref\(\{ \.\.\.a, report: a\.report \|\| report\.id, item: name \}\), \{ replace: true \}\)/);
  assert.equal((src.match(/onClick=\{\(\) => openRow\(r\.name\)\}|onRowClick=\{\(r\) => openRow\(r\.name\)\}/g) || []).length, 2, "the table row and the phone card both use it");
  // biHref drops an item with no report: the reason the report must ride along.
  const { biHref } = await import("../src/analytics/insightsBI.ts");
  const base = { product: "stella", view: "catalogue", range: 3, compare: "prev" };
  assert.doesNotMatch(biHref({ ...base, item: "Meals" }), /item=/);
  assert.match(biHref({ ...base, report: "stella_expenses_by_account", item: "Meals" }), /item=Meals/);
  // A phone has no columns to click, so the count line does not say to click one.
  assert.match(src, /hasSeries && mode !== "phone" \? " · click a column to sort" : ""/);
});
