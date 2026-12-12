// flowConnectedApps - outside apps in the workflow builder's picker and on a step
// (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 3.5; mockup screen 7,
// walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html; approved by Brandon
// 19 Nov 2026, built 25 Nov 2026 behind VITE_WORKFLOW_CONNECTED_APPS).
//
// PURE: every word and every decision the screen makes about an outside app is
// here and is tested (test/flow-connected-apps.test.mjs). FlowBuilderModal is
// the layout.
//
// The mockup, row for row:
//   - the picker's chip row: All | IDA products | Connected apps | Custom
//   - under Connected apps, each app is a GROUP ROW (lettermark logo, name, and
//     on the right its state: the connected account's name, "Not set up yet",
//     or "Coming Q2 2027"), then its rows: starts said as "Starts: ...", steps
//     by their name, each tagged start or step
//   - a step that needs a connection shows "Connection: QuickBooks (<company>)
//     · Change", and "Connect QuickBooks" in its place when there is none
//   - "Outputs: QuickBooks customer ID, Found or created" on the step
//
// The apps, their rows, their outputs and their state come from the catalog
// (platform-api GET /me/flows/catalog?apps=1, lib/flows/catalogConnectedApps.js),
// never from a list in this file. The logos are the Integrations hub's
// (lib/integrationsHub.ts), so an app looks the same in both places.
//
// WHAT IS REAL TODAY: IDA's QuickBooks and Gusto apps are not approved, so no
// business can connect. The catalog says so per row (`available` false with the
// reason) and per app (its connection state); this file only puts it in words.
import type { CatalogApp, CatalogConnector, CatalogStep } from "./flowDefinition";
import { APP_PAGE_ROUTE, HUB_ROUTE, APP_PAGES, appByKey } from "./integrationsHub";

export type LibraryChip = "all" | "ida" | "apps" | "custom";

/** The chip row, as the mockup words it. */
export const LIBRARY_CHIPS: ReadonlyArray<{ key: LibraryChip; label: string }> = Object.freeze([
  { key: "all", label: "All" },
  { key: "ida", label: "IDA products" },
  { key: "apps", label: "Connected apps" },
  { key: "custom", label: "Custom" },
]);

/** The catalog's address: with ?apps=1 only for a builder whose switch is on. */
export function catalogPath(apps: boolean | undefined, base = "/me/flows/catalog"): string {
  return apps === true ? `${base}?apps=1` : base;
}

export function isAppConnector(c: Pick<CatalogConnector, "app"> | undefined | null): boolean {
  return !!c && !!c.app;
}

/**
 * The catalog with every outside app taken out: what a builder whose switch is
 * off works with, whatever the server sent. Exactly the catalog as it was.
 */
export function withoutConnectedApps(catalog: CatalogConnector[]): CatalogConnector[] {
  return catalog.some(isAppConnector) ? catalog.filter((c) => !isAppConnector(c)) : catalog;
}

function chipOf(c: CatalogConnector): Exclude<LibraryChip, "all"> {
  if (isAppConnector(c)) return "apps";
  return c.connector_key === "custom" ? "custom" : "ida";
}

/** The connectors a chip shows. IDA products are IDA's own steps (the products' and the ones no product owns). */
export function catalogForChip(catalog: CatalogConnector[], chip: LibraryChip): CatalogConnector[] {
  return chip === "all" ? catalog : catalog.filter((c) => chipOf(c) === chip);
}

/** An app's lettermark: the Integrations hub's, else its first letter on slate. */
export function appLogo(appKey: string): { text: string; bg: string } {
  const hub = appByKey(appKey);
  if (hub?.logo) return { text: hub.logo.text, bg: hub.logo.bg };
  return { text: (String(appKey || "?").trim().charAt(0) || "?").toUpperCase(), bg: "#475569" };
}

/** The state on the right of an app's group row. */
export function appStateWords(app: CatalogApp): string {
  const state = app.connection?.state;
  if (state === "connected") return app.connection.account_name || "Connected";
  if (state === "needs_reconnect") return "Needs reconnect";
  if (state === "not_connected") return "Not connected";
  if (state === "coming") return app.status_words || "Coming";
  if (state === "not_set_up") return "Not set up yet";
  return "Could not check";
}

/** A row under an app: a start reads "Starts: ...", a step its own name. */
export function appRowWords(step: Pick<CatalogStep, "kind" | "display_name">): { words: string; tag: "start" | "step" } {
  return step.kind === "start" ? { words: `Starts: ${step.display_name}`, tag: "start" } : { words: step.display_name, tag: "step" };
}

/**
 * Can this row be put in a workflow? Only a live app's row that the catalog
 * says is available. A row the catalog says nothing about is not. (A ready
 * step can be added before the app is connected: it shows Connect on the step
 * and the workflow cannot be turned on until it is.)
 */
export function appRowPickable(app: Pick<CatalogApp, "status"> | undefined, step: Pick<CatalogStep, "available">): boolean {
  return app?.status === "live" && step.available === true;
}

export interface AppRow {
  step: CatalogStep;
  words: string;
  tag: "start" | "step";
  pickable: boolean;
  /** Why it cannot be picked, in the catalog's words. */
  why: string | null;
}

export interface AppGroup {
  key: string;
  connectorKey: string;
  name: string;
  logo: { text: string; bg: string };
  /** The words on the right of the group row. */
  state: string;
  /** Why nothing here can be picked (an app that is not live). */
  reason: string | null;
  rows: AppRow[];
}

/**
 * The Connected apps list: one group per app, narrowed by the search box (an
 * app whose name matches keeps all its rows; else the rows that match).
 */
export function appGroups(catalog: CatalogConnector[], query: string): AppGroup[] {
  const needle = String(query || "").trim().toLowerCase();
  const out: AppGroup[] = [];
  for (const c of catalog) {
    const app = c.app;
    if (!app) continue;
    const all: AppRow[] = c.steps.map((step) => {
      const pickable = appRowPickable(app, step);
      return { step, ...appRowWords(step), pickable, why: pickable ? null : (step.unavailable_reason || app.reason || "Not set up yet") };
    });
    const nameHit = !needle || `${c.display_name} ${app.short_name} ${app.key}`.toLowerCase().includes(needle);
    const rows = nameHit ? all : all.filter((r) => `${r.words} ${r.step.description}`.toLowerCase().includes(needle));
    if (!nameHit && rows.length === 0) continue;
    out.push({ key: app.key, connectorKey: c.connector_key, name: c.display_name, logo: appLogo(app.key), state: appStateWords(app), reason: app.status === "live" ? null : app.reason, rows });
  }
  return out;
}

/** Why a workflow with this app's step cannot be turned on yet (the server says the same on Check and Switch on). */
export const TURN_ON_WORDS = (name: string): string => `Connect ${name} before you turn this workflow on.`;

export type ConnectionRow =
  | { kind: "connected"; label: string; words: string; change: string; to: string }
  | { kind: "connect"; button: string; disabled: boolean; to: string; note: string };

/**
 * The Connection row of a step that needs an app: "Connection: QuickBooks
 * (Smith Plumbing LLC) · Change", or the Connect button in its place when there
 * is no connection. The button opens the app's own page (its Connect is
 * there); while IDA has not finished the app's approval it is disabled and
 * says why. null for a step of IDA's own.
 */
export function connectionRow(app: CatalogApp | undefined | null): ConnectionRow | null {
  if (!app) return null;
  const name = app.short_name;
  const to = APP_PAGES[app.key] ? APP_PAGE_ROUTE(app.key) : HUB_ROUTE;
  const state = app.connection?.state;
  if (state === "connected") {
    return { kind: "connected", label: "Connection", words: app.connection.account_name ? `${name} (${app.connection.account_name})` : name, change: "Change", to };
  }
  if (state === "needs_reconnect") {
    return { kind: "connect", button: `Reconnect ${name}`, disabled: false, to, note: `${name} stopped accepting IDA's access. Reconnect ${name} before you turn this workflow on.` };
  }
  if (state === "not_connected") return { kind: "connect", button: `Connect ${name}`, disabled: false, to, note: TURN_ON_WORDS(name) };
  if (state === "not_set_up" || state === "coming") {
    const why = app.reason || appByKey(app.key)?.notSetUpWhy || `${name} can't be connected yet.`;
    return { kind: "connect", button: `Connect ${name}`, disabled: true, to, note: `${why} This workflow cannot be turned on until ${name} is connected.` };
  }
  return { kind: "connect", button: `Connect ${name}`, disabled: false, to, note: `IDA could not check your ${name} connection just now. Open ${name} to see it, then come back.` };
}

/** "Outputs: QuickBooks customer ID, Found or created" (the mockup's line on the step); null when the step produces nothing. */
export function outputsLine(step: Pick<CatalogStep, "outputs"> | undefined | null): string | null {
  const labels = (step?.outputs || []).map((o) => o.label).filter(Boolean);
  return labels.length ? `Outputs: ${labels.join(", ")}` : null;
}
