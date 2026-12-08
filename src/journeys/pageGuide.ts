// pageGuide.ts — page-by-page walkthrough, GENERATED from the live nav.
//
// Brandon 2026-07-28: "Each navigation page does something specific on each
// platform. The walkthrough should go page by page — if you click on Digital
// Presence you go to your dashboard, here's what is important on this page,
// next let's click on Websites, here are the key pieces for websites, and
// then go in whatever order makes sense but probably top to bottom."
//
// WHY GENERATE INSTEAD OF HAND-LISTING
// The first cut hand-picked ~12 "curriculum" pages per product, which meant
// most of the nav was never explained and the list silently drifted whenever
// nav changed. Walking SUB_NAV_CONFIGS guarantees COMPLETE, IN-ORDER
// coverage of every page a user can actually click, forever — while the
// teaching copy stays hand-written per page (the whole point; a generic
// "Opens the X page" blurb is what made the old derived tours useless).
//
// Anything without authored copy is reported by missingPageContent() rather
// than quietly shipping filler.
import { SUB_NAV_CONFIGS } from "../components/SubNav";
import type { InteractiveStep } from "../components/walkthroughs/InteractiveWalkthroughRunner";
import type { JourneyProduct, JourneyStep, StopNeeds } from "./types";

/** Hand-written teaching content for ONE nav page. */
export interface PageContent {
  /** What this page is and why it exists. 1-2 sentences — the tour is a walk,
   *  not a manual. */
  body: string;
  /** The rest of what there is to say, for the How To only: the Tour's card shows `body` (PBP-5, 28 Nov 2026). */
  more?: string;
  /** Optional headline override; defaults to the nav label. */
  title?: string;
  /** The screen this row opens when it is not the row's own address (a row that opens another screen with a pick made:
   *  Insights > <X> Strategy opens Ask IDA > Strategic Business Plan with that plan picked, 7 Dec 2026), and the part
   *  of that screen the page's stop lights (the row's own menu link is not on that screen). */
  route?: string;
  target?: string;
  /** Extra stops ON this page — the specific things worth pointing at (JourneyStep.onPage: more, route, whenMissing, keepClear, needs). */
  onPage?: JourneyStep["onPage"];
  /** The whole page's step is only for a business that has this (JourneyStep.needs). */
  needs?: StopNeeds;
  /** Things the menu stop's card must not sit on (a CSS selector list): the part of the page its words describe. */
  keepClear?: string;
  /** Said plainly on the page's menu stop while its menu row is not there (a row shown only where a switch is on). */
  whenMissing?: string;
  /** No stop of its own in the group's Tour: a stop before it speaks for it (JourneyStep.foldInTour). */
  foldInTour?: boolean;
  /** Its practice stops a section's Self Guided (JourneyStep.practiceEndsSection). */
  practiceEndsSection?: boolean;
  /** Hands-on sub-steps for the interactive walkthrough. */
  doIt?: InteractiveStep[];
  /**
   * Skip this page in the INTERACTIVE walkthrough even if doIt exists.
   * Brandon 2026-07-28 on OLIVER: "we need to be a little more careful there
   * since that's actual payment data" — we never walk a user into creating,
   * refunding or deleting anything financial as a practice exercise.
   */
  readOnly?: boolean;
  /** Why it's read-only, shown in the tour so the caution is explicit. */
  readOnlyNote?: string;
}

export type PageContentMap = Record<string, PageContent>;

/** A product's menu; Getting started ("platform") has none. */
function menuFor(product: JourneyProduct) {
  return product === "platform" ? null : SUB_NAV_CONFIGS[product];
}

/**
 * Build the page-by-page steps for a product, in nav order, top to bottom.
 * Group headers become the section label, so the tooltip always says which
 * part of the nav you're in.
 */
export function buildPageSteps(
  product: JourneyProduct,
  content: PageContentMap,
): JourneyStep[] {
  const config = menuFor(product);
  if (!config) return [];
  const steps: JourneyStep[] = [];

  for (const group of config.groups) {
    const sectionLabel = group.label || "Overview";
    for (const item of group.items) {
      // Never teach a page the user can't see.
      //
      // The tour is generated from the nav so coverage can't drift — but that
      // cuts both ways: once the SPARK feature wall hid ~20 surfaces, the tour
      // would happily walk someone to Contact 360 or Social Scheduler and then
      // stall, because the nav link it wants to highlight isn't rendered.
      //
      // `merged` is a static fact (no menu row), so it is filtered here.
      // Whether a page is cut from the product or in the business's plan is
      // the feature catalog's answer, which this module-load list cannot
      // know: the launcher drops cut pages at run time (navVisibility stepsShown), and a
      // plan-locked page still has its (locked) menu row, so its step stays
      // and the page shows "Not in your plan".
      // A merged row with `openFrom` (an agent's job, 12 Nov 2026) keeps its stop: it starts on the
      // page that opens it (Settings > IDA > Agents) and points at the link there.
      if (item.merged && !item.openFrom) continue;
      // A row with its own name (ARGUS's role and chat rows share a feature
      // key) may have its own copy; otherwise its key's copy is its copy.
      const c = (item.id && content[item.id]) || content[item.key];
      if (!c) continue; // unauthored pages are reported, never filled with noise
      steps.push({
        // A row that shares its feature key with others (ARGUS's role rows) is its own step.
        id: `${product}.${item.id || item.key}`,
        label: item.label,
        sectionLabel,
        route: c.route || item.route,
        keywords: [item.label.toLowerCase()],
        explain: {
          title: c.title || item.label,
          body: c.body,
          ...(c.more ? { more: c.more } : {}),
          ...(c.whenMissing ? { whenMissing: c.whenMissing } : {}),
          ...(c.keepClear ? { keepClear: c.keepClear } : {}),
          // Spotlight the nav link itself — that's what teaches people WHERE
          // this page lives, which is the thing they actually forget. A page with
          // no menu row of its own: the link that opens it, on the page it opens from.
          targetSelector: item.openFrom ? item.openFrom.selector : c.target || `a[href='${item.route}']`,
          placement: item.openFrom || c.target ? "bottom" : "right",
          ...(item.openFrom ? { route: item.openFrom.route } : c.route ? { route: c.route } : {}),
        },
        onPage: c.onPage,
        doIt: c.readOnly ? undefined : c.doIt,
        // PBP-34: a stop in one FORGE software's group needs that group in the business's menu.
        ...(c.needs || group.softwareKey ? { needs: { ...(c.needs || {}), ...(group.softwareKey ? { software: group.softwareKey } : {}) } } : {}),
        ...(c.foldInTour ? { foldInTour: true } : {}),
        ...(c.practiceEndsSection ? { practiceEndsSection: true } : {}),
      });
    }
  }
  return steps;
}

/** Nav pages with no authored copy yet — the honest to-do list. */
export function missingPageContent(
  product: JourneyProduct,
  content: PageContentMap,
): Array<{ key: string; label: string; section: string }> {
  const config = menuFor(product);
  if (!config) return [];
  const out: Array<{ key: string; label: string; section: string }> = [];
  for (const group of config.groups) {
    for (const item of group.items) {
      if (!content[item.key]) {
        out.push({ key: item.key, label: item.label, section: group.label || "—" });
      }
    }
  }
  return out;
}

/** Coverage summary — used by the dev audit script. */
export function pageCoverage(product: JourneyProduct, content: PageContentMap) {
  const config = menuFor(product);
  const total = config ? config.groups.reduce((n, g) => n + g.items.length, 0) : 0;
  const missing = missingPageContent(product, content).length;
  return { total, authored: total - missing, missing };
}
