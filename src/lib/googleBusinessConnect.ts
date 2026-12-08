// googleBusinessConnect.ts - Ask IDA's answer to "how do I connect my Google Business
// Profile" (16 Nov 2026, D-ASKIDA-GBP-SAYS-NOT-OPEN).
//
// Brandon, 16 Nov 2026: "GBP - Intelligent Analytics I'll connect it for them. IDA AI
// will not, IDA Basic can help them get connected and the onboarding and whatnot should
// be pretty good now that I believe most everything is IDA Assisted anyway, but that's
// what the agencies are for."
//
//   an agency's client  (arion-api GET /arion/agency/identity agencyClient true): the
//                       agency connects it; Talk to someone opens the request form.
//   everyone else       the steps on the real screen: Digital Presence > Google Business Profile
//                       > Overview (src/arion/pages/business/BusinessOverview.tsx
//                       GbpConnectChooser): "I already have a Google Business Profile" >
//                       Connect Google > Google's account list > Allow > the listing is
//                       picked when there is one, else "Choose your business listing" >
//                       Use this listing; "I need one created" > Get started > Connect
//                       Google & Create > verify with Google on the same page.
//
// Words read 16 Nov 2026 from BusinessOverview.tsx (card titles and buttons above),
// arion-api routes/oauth.js (the Google email must match the person who pressed
// Connect; one listing or one listing on the website's address is picked for you)
// and routes/arion.js POST /arion/integrations/google/connect (prompt select_account:
// Google always shows its list of accounts).
//
// PURE: no React, no fetch, no import.meta (test/ask-ida-google-business.test.mjs).

import type { FeatureAnswerLike, HelpCard } from "./helpAnswer";

/** What Ask IDA knows about this business's Google Business Profile; null fields = could not read. */
export interface GoogleBusinessState {
  /** A Google Business Profile is connected on one of the business's websites (arion /arion/setup-signals). */
  connected: boolean | null;
  /** An agency serves this business, so it connects Google Business Profile for it. */
  agencyClient: boolean | null;
  /** The agency's name ("Intelligent Analytics"), or null. */
  agencyName: string | null;
}

export const BUSINESS_PROFILE_ROUTE = "/app/services/arion_business_overview";
export const BUSINESS_PROFILE_PATH_WORDS = "Digital Presence → Google Business Profile → Overview";
/** The plan line Ask IDA reads (the Business Profile page's own gate). */
export const BUSINESS_PROFILE_GATE = "arion_business_overview";

/** The steps on the real screen, for a business that connects its own. */
export function googleBusinessSteps(): string[] {
  return [
    `Press Connect Google Business Profile below, or open ${BUSINESS_PROFILE_PATH_WORDS}.`,
    "Under I already have a Google Business Profile, press Connect Google. Google shows its list of accounts: choose the one that manages your business listing, then press Allow.",
    "You come back here. If that Google account manages one listing (or one on your website's address), it's chosen for you. If it manages more, pick yours under Choose your business listing and press Use this listing.",
    "Not on Google yet? Under I need one created, press Get started, fill in your business, then press Connect Google & Create. The listing is yours, and Google's verification (a call, text, email or postcard) is done on the same page.",
  ];
}

/** What must be true, said once under the steps. */
export const GOOGLE_BUSINESS_NEEDS =
  "Use the Google account that is an owner or manager of your listing, and it can have a different email than the one you sign in here with: Google then shows which account you chose and asks you to confirm it before anything is connected. Your reviews, calls and direction requests then show on Business Profile, and your Google posts in Social Hub → Google Business posts.";

function card(open: string, needs: string | null): HelpCard {
  return { id: "arion_business_overview", name: "Google Business Profile", answer: "", path: "", route: BUSINESS_PROFILE_ROUTE, stepId: null, needs, open };
}

const numbered = (steps: string[]) => steps.map((s, i) => `${i + 1}. ${s}`).join("\n");

export interface GoogleBusinessAnswer {
  text: string;
  pages: HelpCard[];
  suggestions?: string[];
  tone?: "warn";
}

/**
 * The answer. `state` null: nothing could be read (the self-serve steps are given).
 * `features`: the plan answer; a plan without the Business Profile page says which has it.
 */
export function googleBusinessAnswer(
  state: GoogleBusinessState | null,
  opts: { business?: string | null; features?: Record<string, FeatureAnswerLike> | null } = {},
): GoogleBusinessAnswer {
  const who = opts.business ? ` for ${opts.business}` : "";
  const agencyLabel = String(state?.agencyName || "").trim() || "Your service provider";
  if (state?.agencyClient === true) {
    if (state.connected === true) {
      return {
        text: `Google Business Profile is connected${who}. ${agencyLabel} looks after the connection for you. Your listing, reviews and performance are on ${BUSINESS_PROFILE_PATH_WORDS}.`,
        pages: [card("Open Google Business Profile", null)],
      };
    }
    return {
      text: `${agencyLabel} connects your Google Business Profile for you. Press Talk to someone and they'll set it up with you. Once it's connected, your reviews, calls and direction requests show on ${BUSINESS_PROFILE_PATH_WORDS}, and your Google posts in Social Hub → Google Business posts.`,
      pages: [],
      suggestions: ["Talk to someone"],
    };
  }
  const gate = opts.features?.[BUSINESS_PROFILE_GATE];
  const needs = gate && gate.allowed === false ? (gate.needs || "a bigger plan") : null;
  if (!needs && state?.connected === true) {
    return {
      text: `Google Business Profile is connected${who}. Your listing, reviews and performance are on ${BUSINESS_PROFILE_PATH_WORDS}. To pick a different listing, open Account menu (top right) → Business settings → Connected Accounts and press Select Business on the Google Business Profile card.`,
      pages: [card("Open Google Business Profile", null)],
    };
  }
  const lead = needs
    ? `Your plan doesn't include Google Business Profile yet. It comes with ${needs}; change it under Plan & Pricing. Once it does:`
    : state?.connected === false
      ? `Google Business Profile isn't connected yet${who}. To connect it:`
      : "I couldn't check whether Google Business Profile is connected just now. To connect it:";
  return {
    text: `${lead}\n${numbered(googleBusinessSteps())}\n\n${GOOGLE_BUSINESS_NEEDS}`,
    pages: [card("Connect Google Business Profile", needs)],
    ...(needs ? { tone: "warn" as const } : {}),
  };
}
