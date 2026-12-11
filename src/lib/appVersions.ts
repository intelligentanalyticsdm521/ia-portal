// lib/appVersions.ts - Settings > OLIVER > Your apps (OLIVER app versions phase 1, approved by
// Brandon 19 Nov 2026; walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html screen 1). The shapes
// oliver-api GET /app-versions answers (routes/appVersions.js, lib/appVersions.js) and the pure
// rules the page shows. The app is DATA (screens, modules, order, words): the page reads it and shows
// it; the IDA Apps builder that will edit it is not built ("Change it in IDA Apps (coming)").

export type TemplateStatus = "ready" | "coming_next" | "coming";

export interface AppWords {
  work: string; work_plural: string; served: string; served_plural: string; team: string; where: string;
}

export interface AppTemplate {
  key: string; name: string; status: TemplateStatus; wave: number;
  description: string; fits: string | null; words: AppWords | null; customer_template: string | null;
}

export interface AppScreen { key: string; label: string; route?: string; needs?: string | null }
export interface AppModule { key: string; label: string; on: boolean; built?: boolean; wanted?: boolean }

export interface AppDefinition {
  format: number; app: "crew" | "customer"; template: string;
  words: AppWords; screens: AppScreen[]; modules: AppModule[];
}

export interface PriceLine { amount: number; per: string; pending: boolean; note: string }

export interface AppVersions {
  crew: {
    allowed: boolean; needs: string | null; templates: AppTemplate[]; definition: AppDefinition;
    picked: boolean; updated_at: string | null; updated_by_name: string | null;
  };
  customer: {
    allowed: boolean; needs: string | null; templates: AppTemplate[];
    modules: { key: string; standard: string; built: boolean; on_look: boolean }[];
    definition: AppDefinition; picked: boolean; updated_at: string | null; updated_by_name: string | null;
  };
  plan: { tier: string | null; limits: { crew_versions_included: number; builder_extra_screens: number; builder_custom_modules: number } };
  prices: { extra_crew_version: PriceLine; crew_only_member: PriceLine };
}

export const APP_WORDS = Object.freeze({
  title: "Your apps",
  subtitle: "What your crew app and your customers' app are for. The words and screens follow what you pick.",
  crewQ: "What is your crew app for?",
  crewHelp: "Your team's app. Pick one; it is included with OLIVER Pro and Business. You can change it later, nothing you entered is lost.",
  crewLocked: "The crew app comes with OLIVER Pro and Business. Upgrade to pick what it is for.",
  wordsTitle: "The words your apps and screens will use",
  wordsFoot: "Every word can still be changed in Wording.",
  custQ: "What can your customers do in their app?",
  custHelp: "Your customers' app, in your business's name, colors and address. Pick where it starts; the version you picked above suggests one. Then switch on what fits.",
  custTemplate: "Start from",
  addTitle: "Add another crew app version",
  addHelp: "For example, your crew does On-site work and your showroom runs a Front Desk tablet. Each extra version is an IDA App.",
  addButton: "Add a version",
  addComing: "Coming with IDA Apps",
  onApp: "What's on your app",
  onAppHelp: "Your app is stored as screens, modules and words. This is what your team and customers see now.",
  changeIn: "Change it in IDA Apps (coming)",
  saved: (name: string) => `Saved. Your crew app is now ${name}.`,
  savedCustomer: "Saved. Your customers' app is updated.",
  buildOwn: "Build your own with IDA Apps",
  buildOwnBody: "Start from a template (inspection checklist, equipment checkout, intake) or a blank app in App Studio.",
});

/** The pill a template card wears. Only a ready template can be picked. PURE. */
export function statusPill(t: Pick<AppTemplate, "status" | "wave">): string | null {
  if (t.status === "ready") return null;
  if (t.status === "coming_next") return "Coming next";
  return t.wave === 2 ? "Coming Q1 2027" : "Coming";
}

export const canPick = (t: Pick<AppTemplate, "status">) => t.status === "ready";

/** The four word boxes under the cards, in the mockup's order. PURE. */
export function wordBoxes(w: AppWords | null | undefined): { label: string; value: string }[] {
  if (!w) return [];
  return [
    { label: "A piece of work", value: w.work },
    { label: "The people you serve", value: w.served },
    { label: "Your team", value: w.team },
    { label: "Where", value: w.where },
  ];
}

/** "$29.99 /mo" with its pending note. PURE. */
export function priceWords(p: PriceLine | null | undefined): { amount: string; note: string } | null {
  if (!p) return null;
  const amount = `$${p.amount.toFixed(2)} /${p.per === "month" ? "mo" : p.per}`;
  // A price still waiting on IA's decision is never shown to a business (11 Dec 2026: the
  // internal "pending Brandon's decision" note was on the live Your apps page).
  if (p.pending) return null;
  return { amount, note: p.note };
}

/** The customer modules that are switched on, as the line under the words. PURE. */
export function modulesOnLine(def: AppDefinition | null | undefined): string {
  const on = (def?.modules || []).filter((m) => m.on).map((m) => m.label.toLowerCase());
  return on.length ? `Your customers' app turns on: ${on.join(", ")}.` : "Your customers' app has nothing switched on.";
}
