// help/helpDocs.ts - the How To guides: every walkthrough, and every section of one,
// as its own plain step-by-step page to read instead of taking the Tour or the
// Self Guided walk. Help (/app/help) lists them; the header's Help dropdown, Search
// and Ask ARGUS link to them with Read it.
//
// Brandon, 1 Nov 2026: "It was supposed to just have the plain language each it's
// own page so that we could call the step by step walkthrough if they just wanted to
// read it instead of doing the tour or walkthrough."
//
// GENERATED from the journey steps themselves (the tree in help/helpTree.ts), so a
// page can never say something the walkthrough does not:
//   where         the step's route as the menu path ("CRM & Marketing → Leads → Lead Inbox")
//   what it is    the Tour's first stop (explain.body), then the rest it leaves for here (explain.more)
//   steps         "Open <menu path>", then each Tour stop on the page (onPage, with its `more`), in order
//   do it         the Self Guided steps (doIt), in order, when the walkthrough has them
//
// PURE: no React. Addresses: /app/help (the list of every guide; /app/help/docs
// redirects there), /app/help/docs/<group> (a full walkthrough),
// /app/help/docs/<group>/<section> (one section), and /app/help/<topic id> (a Help topic's own
// How To, written by hand in help/howto/<id>.ts; Read it on a topic opens it, 17 Nov 2026).
import { SUB_NAV_CONFIGS } from "../components/SubNav";
import type { JourneyStep } from "../journeys/types";
import { MERGED_TOPICS, howToRoute, topicById } from "./topics";
import { GEAR_LABEL, railGroups, type HelpTreeGroup, type HelpTreeSection } from "./helpTree";

/** "Create your cold email sender" -> "create-your-cold-email-sender". */
export function sectionSlug(label: string): string {
  return label.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** The list of every How To: the Help page. */
export const DOCS_ROUTE = "/app/help";
/** Where each guide lives under it. */
export const DOC_BASE = "/app/help/docs";

/** The documentation page of a walkthrough, or of one of its sections. */
export function docRoute(groupKey: string, sectionLabel?: string): string {
  return sectionLabel ? `${DOC_BASE}/${groupKey}/${sectionSlug(sectionLabel)}` : `${DOC_BASE}/${groupKey}`;
}

/** Plain words: the copy's long dashes read as a colon in a heading and a comma in a sentence. */
export function plainTitle(s: string): string {
  return s.replace(/\s*—\s*/g, ": ");
}
export function plainText(s: string): string {
  return s.replace(/\s*—\s*/g, ", ");
}

/**
 * The menu path of an address, rail first: ["CRM & Marketing", "Leads", "Lead Inbox"].
 * A page with no row of its own that a row stands for (`activeRoutes`: Deals for its
 * Full report, 2 Nov 2026) takes that row's path. Null when no menu row has it.
 */
export function menuPathForRoute(route: string | undefined): string[] | null {
  if (!route) return null;
  const roots = railGroups();
  const find = (match: (i: { route: string; merged?: boolean; activeRoutes?: string[] }) => boolean): string[] | null => {
    for (const [key, config] of Object.entries(SUB_NAV_CONFIGS)) {
      if (!config) continue;
      const root = key === "settings" ? GEAR_LABEL : roots.find((r) => r.key === key)?.label;
      if (!root) continue;
      for (const g of config.groups) {
        const item = g.items.find((i) => !i.merged && match(i));
        if (item) return g.label ? [root, g.label, item.label] : [root, item.label];
      }
    }
    return null;
  };
  return find((i) => i.route === route) || find((i) => (i.activeRoutes || []).includes(route));
}

export interface DocPage {
  stepId: string;
  /** The page's menu label. */
  heading: string;
  path: string[] | null;
  /** What it is (the Tour's first stop). */
  about: string;
  /** Numbered: open it, then what the Tour shows on it. */
  steps: string[];
  /** Numbered: what the Self Guided walk has you do. Empty when it has none. */
  doIt: string[];
}

/**
 * A stop's words for reading: what the Tour's card says, then the rest (`more`). A Tour stop is two or
 * three sentences; everything else there is to say lives here (PBP-5, PBP-17, PBP-40, 28 Nov 2026).
 */
export function fullWords(stop: { body: string; more?: string }): string {
  return stop.more ? `${stop.body} ${stop.more}` : stop.body;
}

/** One journey step as a page of the guide. */
export function docPage(step: JourneyStep): DocPage {
  const path = menuPathForRoute(step.route);
  const steps: string[] = [];
  if (path) steps.push(`Open ${path.join(" → ")}.`);
  for (const o of step.onPage || []) steps.push(`${plainTitle(o.title)}: ${plainText(fullWords(o))}`);
  const doIt = (step.doIt || []).map((d) => `${plainTitle(d.title)}: ${plainText(d.body)}`);
  return { stepId: step.id, heading: step.label, path, about: plainText(fullWords(step.explain)), steps, doIt };
}

export interface SectionDoc {
  group: HelpTreeGroup;
  section: HelpTreeSection;
  pages: DocPage[];
}

/** A section's documentation: each of its pages, in the walkthrough's order. */
export function sectionDoc(group: HelpTreeGroup, section: HelpTreeSection): SectionDoc {
  const steps = section.stepIds.map((id) => group.journey.steps.find((s) => s.id === id)).filter((s): s is JourneyStep => !!s);
  return { group, section, pages: steps.map(docPage) };
}

/** A walkthrough's documentation: every section's. */
export function groupDoc(group: HelpTreeGroup): SectionDoc[] {
  return group.sections.map((s) => sectionDoc(group, s));
}

/** The group and section a documentation address names (null section: the whole walkthrough). */
export function findDoc(tree: HelpTreeGroup[], groupKey: string | undefined, slug: string | undefined): { group: HelpTreeGroup; section: HelpTreeSection | null } | null {
  const group = tree.find((g) => g.key === groupKey);
  if (!group) return null;
  if (!slug) return { group, section: null };
  const section = group.sections.find((s) => sectionSlug(s.label) === slug);
  return section ? { group, section } : null;
}

/** Where an old How To address (/app/help/<topic id>) goes now: the documentation of the section it sits in. */
export function docRouteForTopic(tree: HelpTreeGroup[], topicId: string): string | null {
  // A topic folded into another (cold-email-setup, lead-journey, call-list) opens its own section.
  const merged = MERGED_TOPICS[topicId];
  if (merged) {
    for (const g of tree) for (const s of g.sections) if (s.stepIds.includes(merged.step)) return docRoute(g.key, s.label);
  }
  const id = merged ? merged.topic : topicId;
  for (const g of tree) for (const s of g.sections) if (s.howTos.some((t) => t.id === id)) return docRoute(g.key, s.label);
  return null;
}

/**
 * The How To page Read it opens for a Help topic: the topic's OWN How To (its `sections`, drawn by
 * pages/help/TopicHowTo.tsx at /app/help/<topic id>), never the generated page of the section it sits in.
 * D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN (17 Nov 2026): Read it on "When you reach a plan limit" opened
 * Invoicing & Administration > Team, so the topic's own How To (the approved plan limits mockup's "a How To
 * 'When you reach a plan limit'") was shown nowhere. A folded id (MERGED_TOPICS) reads its new topic. An id
 * that is no topic opens the list of every How To.
 */
export function readRouteForTopic(topicId: string): string {
  const topic = topicById(topicId);
  return topic ? howToRoute(topic.id) : DOCS_ROUTE;
}

/** Where a topic's How To sits in the walkthroughs: its group, its section and that section's guide. PURE. */
export function topicWalk(tree: HelpTreeGroup[], topicId: string): { group: HelpTreeGroup; section: HelpTreeSection; route: string } | null {
  for (const group of tree) {
    for (const section of group.sections) {
      if (section.howTos.some((t) => t.id === topicId)) return { group, section, route: docRoute(group.key, section.label) };
    }
  }
  return null;
}
