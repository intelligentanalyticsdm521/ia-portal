// D-CLIENTS-NO-ONBOARD-BUTTON (7 Dec 2026): Help and the agency tour say Consulting > Clients has
// "Onboard client for a new one", but the page had no such button; the wizard was only reachable from
// Projects. Clients now carries the button, and it goes to the wizard's real route (a sibling of
// clients under the same consulting guard).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("Consulting > Clients shows an Onboard client button that opens the wizard", () => {
  const page = read("src/pages/consulting/ConsultingClientsPage.tsx");
  assert.match(page, /<Link\s+to="\/app\/admin\/consulting\/onboard-client"[\s\S]{0,400}?Onboard client\s*<\/Link>/);
});

test("the wizard route is a sibling of clients, so the same people can open it", () => {
  const app = read("src/App.tsx");
  const clients = app.indexOf('path="clients"');
  const onboard = app.indexOf('path="onboard-client"');
  assert.ok(clients > 0 && onboard > clients, "both routes exist, onboard-client after clients");
  assert.doesNotMatch(app.slice(clients, onboard), /<\/Route>\s*<\/Route>/, "no parent route closes between them");
});

test("Help still promises the button the page now has", () => {
  assert.match(read("src/help/howto/agency-platform.ts"), /with Onboard client for a new one/);
});
