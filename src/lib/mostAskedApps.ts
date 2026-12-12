// mostAskedApps - the IA admin "Most asked apps" card (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16
// section 3.4; mockup note under screen 3: "You see a 'Most asked' list in the IA admin view (count
// per app, newest first); it orders each quarter's work"). Built 25 Nov 2026.
//
// PURE: the words and the rows of the card (src/pages/admin/MostAskedAppsCard.tsx). The list comes
// from oliver-api GET /super/integrations/most-asked (founder only), which answers per app how many
// businesses asked and never which ones; readMostAsked keeps only those six things.
import { shortDate } from "./integrationsHub";

export const MOST_ASKED = Object.freeze({
  title: "Most asked apps",
  intro: "What businesses asked for under Integrations: Ask for an app and Tell me when it's ready. Most asked first. It never shows which business asked.",
  columns: Object.freeze(["App", "Businesses that asked", "Tell me presses", "Newest ask"]),
  loading: "Loading...",
  empty: "No business has asked for an app yet.",
  failed: "The list could not be loaded. Try again in a minute.",
  again: "Try again",
});

export interface MostAskedApp {
  key: string;
  name: string;
  businesses: number;
  tell_me: number;
  newest_ask: string | null;
  notes: string[];
}

const count = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

/** The server's answer, read strictly: the six things the list holds and nothing else, in the server's order. */
export function readMostAsked(body: unknown): MostAskedApp[] {
  const data = (body && typeof body === "object" ? (body as { data?: unknown }).data : null) as { apps?: unknown } | null;
  const apps = data && Array.isArray(data.apps) ? data.apps : [];
  const out: MostAskedApp[] = [];
  for (const raw of apps) {
    if (!raw || typeof raw !== "object") continue;
    const a = raw as Record<string, unknown>;
    const key = String(a.key || "").trim();
    if (!key) continue;
    out.push({
      key,
      name: String(a.name || "").trim() || key,
      businesses: count(a.businesses),
      tell_me: count(a.tell_me),
      newest_ask: a.newest_ask ? String(a.newest_ask) : null,
      notes: Array.isArray(a.notes) ? a.notes.map((n) => String(n ?? "").trim()).filter(Boolean).slice(0, 3) : [],
    });
  }
  return out;
}

export interface MostAskedRow {
  key: string;
  app: string;
  notes: string[];
  businesses: string;
  tellMe: string;
  newest: string;
}

/** The table's rows, as the card prints them. */
export function mostAskedRows(apps: ReadonlyArray<MostAskedApp>): MostAskedRow[] {
  return apps.map((a) => ({ key: a.key, app: a.name, notes: a.notes, businesses: String(a.businesses), tellMe: String(a.tell_me), newest: shortDate(a.newest_ask) }));
}
