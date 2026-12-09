// Codex rel-nov r2 -> nov r3 (9 Dec 2026): five goals. Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { templateHistoryLine } from "../src/lib/templateVersions.ts";
import { savedTemplateEntries } from "../src/builder/templates.ts";
import { startPanelWords, studioEntries } from "../src/design/studioTemplates.ts";
import { totalsTiles, zeroCaption, OPENS_NOT_TRACKED_NOTE } from "../src/lib/campaignWindow.ts";
import { tickedKinds, QBO_CONNECT_OFF } from "../src/pages/stella/accounting/moveQboWords.ts";
import { fitLeadType } from "../src/lib/leadFit.ts";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("n3-1. Document Studio's own dialog is not empty, and each of Your templates names its history", () => {
  const w = startPanelWords([{ source: "ia" }, { source: "ia" }, { source: "yours" }]);
  assert.match(w.lines[0], /2 ready-made templates and 1 of your own/);
  assert.match(w.lines[0], /Your templates/);
  assert.match(w.lines[1], /Versions/);
  const s = rd("src/design/ui/DesignBuilder.tsx");
  assert.match(s, /data-testid="studio-start-panel"[\s\S]*?startPanelWords\(list\)/, "the studio shell carries the start panel");
  assert.equal(templateHistoryLine("2026-12-03T15:00:00Z").startsWith("Edited Dec 3 · earlier wording kept, see versions") || templateHistoryLine("2026-12-03T15:00:00Z").startsWith("Edited Dec 2 · earlier wording kept, see versions"), true);
  assert.equal(templateHistoryLine(null), "Earlier wording kept, see versions");
  const entries = savedTemplateEntries([{ id: "1", name: "Snow", updatedAt: "2026-12-03T15:00:00Z" }], () => ({}), {});
  assert.match(entries[0].note, /earlier wording kept, see versions/);
  const out = studioEntries([{ id: "saved:1", name: "Snow", source: "yours", categories: [], useCase: "u", bestFor: "b", note: "Edited Dec 3", site: () => ({ pages: [], theme: {} }) }], "document");
  assert.equal(out.find((e) => e.id === "saved:1").note, "Edited Dec 3", "the note reaches the card");
  assert.match(rd("src/builder/TemplateLibrary.tsx"), /entry\.note && <span className="tl-one" data-testid="tl-note">/);
  assert.match(rd("src/builder/proposal/ProposalStudio.tsx"), /updatedAt: t\.updated_at \?\? null/);
});

test("n3-2. a zero Opened or Clicked with no delivery report says why", () => {
  const base = { people: 10, sent: 10, delivered: 0, bounced: 0, opened: 0, clicked: 0, unsubscribed: 0, tracked: 10, open_rate: 0, click_rate: 0 };
  assert.match(zeroCaption(base, 0), /no delivery report/);
  assert.equal(zeroCaption({ ...base, delivered: 10 }, 0), null, "a delivery report exists: no caption");
  assert.equal(zeroCaption(base, 3), null, "a count above zero needs none");
  assert.match(zeroCaption({ ...base, tracked: 0 }, 0), /Not tracked for this send method/);
  const tiles = totalsTiles(base);
  assert.ok(tiles.find((t) => t.label === "Opened").caption);
  assert.ok(tiles.find((t) => t.label === "Clicked").caption);
  assert.equal(tiles.find((t) => t.label === "Sent").caption, undefined);
  assert.match(OPENS_NOT_TRACKED_NOTE, /^Opens and clicks aren't tracked for this send method/);
  const s = rd("src/components/spark/SparkCampaignWindow.tsx");
  assert.match(s, /data-zero-caption>\{tile\.caption\}/);
  assert.match(s, /\{OPENS_NOT_TRACKED_NOTE\}/);
});

test("n3-3. Move from QuickBooks shows both ways up top and a two-column checklist with ticks", () => {
  const s = rd("src/pages/stella/accounting/MoveFromQuickBooks.tsx");
  const top = s.indexOf("{ways ? <WaysCard");
  assert.ok(top > 0 && top < s.indexOf('title="When do your books start in IDA?"'), "the two ways come before the start date");
  assert.match(s, /<WaysOff scope=\{scope\} \/>/);
  assert.match(s, /data-way="connect" aria-disabled="true"/);
  assert.match(s, /data-checklist-grid style=\{\{[^}]*gridTemplateColumns: "repeat\(auto-fit, minmax\(min\(100%, 340px\), 1fr\)\)"/);
  assert.match(s, /data-ticked=\{got \? "yes" : "no"\}/);
  assert.match(QBO_CONNECT_OFF, /Upload the files below/);
  const t = tickedKinds(["Account_List.xlsx", "Trial Balance 2026.csv", "Open Invoices.xlsx"]);
  assert.deepEqual([...t].sort(), ["accounts", "open_invoices", "trial_balance"]);
  assert.equal(tickedKinds(["Invoice List.xlsx"]).has("open_invoices"), false);
  assert.equal(tickedKinds(["Invoice List.xlsx"]).has("invoice_list"), true);
});

test("n3-4. Document Studio has an Add another location control and says each gets its own map", () => {
  const s = rd("src/builder/proposal/ProposalStudio.tsx");
  assert.match(s, /\+ Add another location/);
  assert.match(s, /\{contact && <AddAnotherLocation onAdd=\{onAddLocation\} \/>\}/);
  assert.match(s, /EACH_LOCATION_LINE = "Each location gets its own map and its own measurements/);
  assert.match(s, /data-add-location-line="1">\{EACH_LOCATION_LINE\}/);
  assert.match(s, /\/api\/v1\/customers\/\$\{d\.kind\}\/\$\{d\.lumen_id\}\/locations/);
  assert.match(s, /onAddLocation=\{addLocation\}|onAddLocation=\{addLocation\}/);
});

test("n3-5. the lead's type shows beside Is it a fit?, with why there is no verdict", () => {
  const h = fitLeadType({ kind: "person", domain: "" });
  assert.equal(h.type, "Homeowner");
  assert.match(h.why, /Homeowner gets no verdict/);
  const b = fitLeadType({ kind: "business", domain: "" });
  assert.equal(b.type, "Business");
  assert.match(b.why, /no website on file/);
  assert.deepEqual(fitLeadType({ kind: "business", domain: "x.com" }), { type: "Business", why: null });
  const s = rd("src/components/spark/LeadFitPanel.tsx");
  assert.match(s, /data-testid="lead-fit-type"[^>]*>\{leadType\.type\}/);
  assert.match(s, /\{leadType\.why \?\? FIT_NOT_FOR_THIS_LEAD\}/);
});
