// help/howto/types.ts - the shape of one Help topic (scope
// SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31, approved by Brandon 31 Oct 2026).
//
// Every topic has three ways in, all from the same place:
//   Tour         the journey steps in `tour` (their highlight boxes say what each thing is)
//   Self Guided  the same steps' practice parts (`selfGuided`): it pauses while you fill it in
//   How To       `sections`: the full walkthrough as a plain document, also the video script
// and Ask ARGUS answers it at a high level: `answer` (what it is, where it lives,
// what the page holds), then offers Tour | Self Guided | How To | Open <page>.
//
// RULES (test/help-topics.test.mjs):
//   - `path` and every "A → B → C" menu path written in a How To step must exist
//     in the live menu (src/components/SubNav.tsx, the account menu, the gear).
//   - every id in `tour` is a journey step; every id in `selfGuided` is a journey
//     step with practice steps (doIt), so the three ways in always open something.
//   - no step touches anything outside the Portal (no scripts, databases or back end);
//     where real money moves (charging a card, paying out, refunds) the How To and the
//     Self Guided explain the button and stop before it.
//   - plain words, American spelling, never the word "tenant".

/** The Help page's groups, in the order they show. */
// "ida" (11 Nov 2026): Ask IDA, its own entry at the top of the left rail (approved Ask IDA mockup).
// "forge" (13 Nov 2026, rel/hestia-1119): HESTIA, the FORGE software for non-profits (help/howto/hestia.ts).
export type HelpGroup = "start" | "ida" | "spark" | "oliver" | "stella" | "arion" | "forge" | "argus" | "insights";

export interface HowToSection {
  /** "What a campaign is", "Steps", "After it goes". */
  heading: string;
  /** Plain paragraphs. */
  text?: string[];
  /** Numbered steps. A menu path is written "CRM & Marketing → Outreach → Campaigns". */
  steps?: string[];
  /**
   * How an owner asks for exactly this job, in their own words ("how do I get rid of old leads").
   * IDA Basic reads them as part of the section's heading (lib/idaBasic/corpus.ts), so a section
   * whose heading says it one way still answers the other ways. Plain words, no punctuation tricks.
   */
  asks?: string[];
  /**
   * The page this section's steps START on, when it is not the topic's own Open page (17 Nov 2026,
   * D-IDA-BASIC-OPEN-BUTTON-WRONG-PAGE: "how do I update my profile" gave the Account Settings steps under
   * a button that said Open Home). IDA Basic's answer puts this on its Open button (lib/idaBasic/route.ts).
   * `route` is a real /app page (test/ida-basic-section-open.test.mjs); `label` is "Open <page name>".
   */
  open?: { label: string; route: string };
}

export interface HelpTopic {
  /** Stable id, used in the address (/app/help/<id>): "email-campaign". */
  id: string;
  group: HelpGroup;
  /** The How To's title: "Create and send an email campaign". */
  title: string;
  /** The Help page's short name for the row: "Email campaigns". */
  short: string;
  /**
   * Ask ARGUS's high-level answer: what it is, where it lives ({path} is
   * replaced by the menu path), what the page holds. Example: "Email campaigns
   * are your general outreach tool. They live in {path}. That page lists all
   * your campaigns and is where you create a new one."
   */
  answer: string;
  /** The line before the three buttons. Default "To learn how:". */
  learn?: string;
  /** The live menu path, rail first: ["CRM & Marketing", "Outreach", "Campaigns"]. */
  path: string[];
  /**
   * The Help section it sits under when that is a walkthrough's own section, not the
   * menu section its path names: "Sales in SPARK Pro and Business" (help/helpTree.ts placeHowTo).
   * Read it then opens that section's How To.
   */
  section?: string;
  /** The page Open goes to. */
  open: { label: string; route: string };
  /** Tour: journey step ids, in order. */
  tour: string[];
  /** Self Guided: journey step ids whose practice steps (doIt) run, in order. */
  selfGuided: string[];
  /** How business owners ask for it (Ask ARGUS matches these). */
  asks: string[];
  /** "About N minutes". */
  minutes: number;
  /** "Updated <date>", ISO day: "2026-10-31". */
  updated: string;
  /** The How To document. */
  sections: HowToSection[];
}
