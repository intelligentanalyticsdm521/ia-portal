// socialConnect.ts - Ask IDA's answer to "how do I connect my LinkedIn page"
// (D-ASKIDA-CANNED-HELP-MISSES-QUESTION, Brandon 16 Nov 2026: "she didn't explain
// how to get linked in connected ... I'm selling this as a smart AI and it can't
// even help me get this stuff connected properly").
//
//   the question  connectIntentOf: a connect / link / hook up / sync / set up
//                 question about a social network (LinkedIn, Facebook, Instagram,
//                 TikTok, YouTube, X, Google Business) or "my social accounts".
//   the answer    connectAnswer: the network's live state for this business (read
//                 from platform-api GET /api/v1/social-oauth/connections, the list
//                 Social Channels draws), the plan line when the plan lacks it, and
//                 the steps on the real screens: Social Hub > + New post >
//                 Destinations > the Connect link beside the network, or Social Channels
//                 > the network's card > Connect > sign in > Allow. The card's
//                 button opens Social Channels, named for the step ("Connect LinkedIn").
//
// Words read 16 Nov 2026 from src/pages/myBrand/SocialChannelsPage.tsx (the cards:
// Facebook, Instagram, LinkedIn; X hidden; Connect, Reconnect, Not connected,
// Connected), src/components/myBrand/SocialComposerModal.tsx (Destinations,
// "Connect ->" beside a network that is not connected), src/pages/myBrand/
// SocialCalendarPage.tsx (Connect a channel, on an empty Social Hub) and
// src/lib/socialConnectAccount.ts (Connect opens the sign-in at once; the small link "Use a
// different LinkedIn account" / "Use a different Facebook account" offers the sign-out), and
// platform-api lib/socialOAuth/providers.js (LinkedIn: the company pages the person
// is an ADMINISTRATOR of; Instagram: the business account linked to the Facebook
// Page, through the Facebook sign-in). Google Business Profile is answered by
// lib/googleBusinessConnect.ts (16 Nov 2026): its own screen, and an agency's client
// is connected by its agency.
//
// PURE: no React, no fetch, no import.meta (test/ask-ida-connect-channel.test.mjs).

import type { FeatureAnswerLike, HelpCard } from "./helpAnswer";
import { ACCOUNT_STEP, type AccountStepNetwork } from "./socialConnectAccount";
import { googleBusinessAnswer, type GoogleBusinessState } from "./googleBusinessConnect";

export type Network = "facebook" | "instagram" | "linkedin" | "x" | "tiktok" | "youtube" | "google";

export const NETWORK_NAMES: Readonly<Record<Network, string>> = Object.freeze({
  facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", x: "X", tiktok: "TikTok", youtube: "YouTube", google: "Google Business Profile",
});

/** The networks Social Channels connects today (its cards; X is hidden there). */
export const CONNECTABLE: ReadonlyArray<Network> = Object.freeze(["facebook", "instagram", "linkedin"]);

/** Where the connect step is: Social Channels (the composer's Connect -> and Social Hub's Connect a channel open it). */
export const SOCIAL_CHANNELS_ROUTE = "/app/services/my_brand_social_channels";
/** The way there on the menu, as the How To writes it. */
export const CONNECT_PATH_WORDS = "Digital Presence → Creative Studio → Social Hub";

const NETWORK_WORDS: ReadonlyArray<[Network, RegExp]> = [
  ["linkedin", /\blinked ?in\b/i],
  ["facebook", /\b(facebook|fb)\b/i],
  ["instagram", /\b(instagram|insta|ig)\b/i],
  ["tiktok", /\btik ?tok\b/i],
  ["youtube", /\byou ?tube\b/i],
  ["google", /\b(google (business|my business|maps|listing|profile)|gbp)\b/i],
  ["x", /\b(twitter|x\.com)\b/i],
];

/** The networks a question names, in the order they are listed here. */
export function networksIn(text: string): Network[] {
  return NETWORK_WORDS.filter(([, re]) => re.test(text)).map(([n]) => n);
}

/** "a link", "the link": the noun, never the verb. */
const LINK_NOUN = /\b(a|an|the|this|that|your|my|our) links?\b/gi;
/** Connecting (and its sisters). "Disconnect" is not connecting. */
const CONNECT_VERB = /\b(re-?connect\w*|connect\w*|hook\w* (up|in)|integrat\w*|sync\w*|authori[sz]\w*|link(ed|ing|s)?)\b/i;
/** "Add my LinkedIn page", "set up Facebook": only with an account word. */
const ADD_VERB = /\b(add|adding|set ?up|setting up|setup)\b/i;
const ACCOUNT_WORD = /\b(accounts?|pages?|profiles?|channels?|business page|company page)\b/i;
/** "My social accounts", "a channel": the networks in general. */
const CHANNELS_WORD = /\b(social (media )?(accounts?|channels?|pages?|profiles?|networks?)|social media|channels?)\b/i;

/**
 * A question about connecting a social network, or null. `network`: the one it
 * names (the first, when it names several); null when it asks about the
 * channels in general ("how do I connect my social accounts").
 */
export function connectIntentOf(text: string): { network: Network | null } | null {
  const t = String(text || "").replace(LINK_NOUN, " ");
  if (!t.trim() || /\b(disconnect\w*|unlink\w*)\b/i.test(t)) return null;
  const nets = networksIn(t);
  // "Linked in" is the network, never the verb "linked" (16 Nov 2026: "I'm having problems getting my
  // linked in posts to work" was read as a connect question and answered "LinkedIn is connected").
  const connect = CONNECT_VERB.test(t.replace(/\blinked ?in\b/gi, " "));
  if (nets.length && (connect || (ADD_VERB.test(t) && ACCOUNT_WORD.test(t)))) return { network: nets[0] };
  if (!nets.length && connect && CHANNELS_WORD.test(t)) return { network: null };
  return null;
}

/** One connection, as platform-api lists it (core.tenant_social_connection). */
export interface SocialConnectionLike {
  platform: string;
  status: string;
  display_name?: string | null;
  account_username?: string | null;
}

/** Connected, needs reconnecting, or not connected (null: we couldn't read it). */
export type ConnectState = { kind: "connected"; name: string | null } | { kind: "expired"; name: string | null } | { kind: "none" };

/** The network's state from the business's connections: an active one wins, else an expired or revoked one. */
export function stateOf(network: Network, conns: SocialConnectionLike[] | null): ConnectState | null {
  if (!conns) return null;
  const mine = conns.filter((c) => String(c.platform).toLowerCase() === network);
  const active = mine.find((c) => c.status === "active");
  if (active) return { kind: "connected", name: active.display_name || (active.account_username ? `@${active.account_username}` : null) };
  const old = mine.find((c) => c.status === "expired" || c.status === "revoked");
  if (old) return { kind: "expired", name: old.display_name || null };
  return { kind: "none" };
}

/** The steps on the real screens for one network (the How To's "Steps: connect a social channel" says the same). */
export function connectSteps(network: Network): string[] {
  const name = NETWORK_NAMES[network];
  // The account step Connect opens first (lib/socialConnectAccount.ts, Social Channels' Connect <network> box).
  const step = ACCOUNT_STEP[network as AccountStepNetwork];
  const who = network === "linkedin" ? "the LinkedIn account that is an admin of your company page"
    : network === "instagram" ? "the Facebook account that manages the Page your Instagram business account is linked to"
      : "the Facebook account that manages your Facebook Page";
  const signIn = network === "linkedin"
    ? "A LinkedIn window opens. Sign in as an admin of your company page if it asks, then press Allow."
    : network === "instagram"
      ? "A Facebook window opens. Choose the Page your Instagram business account is linked to, then allow it."
      : "A Facebook window opens. Choose your Page, then allow it.";
  const after = network === "linkedin"
    ? "The window closes and the LinkedIn card says Connected. Posts go out as your company page, not as you. (If you manage more than one LinkedIn page, Choose LinkedIn pages opens first: tick the page this business posts to, then press Save.)"
    : network === "instagram"
      ? "The window closes and the Instagram card says Connected."
      : "The window closes and the Facebook card says Connected. Posts go out as your Facebook Page.";
  return [
    `Press Connect ${name} below. Or open ${CONNECT_PATH_WORDS}, press + New post, and under Destinations press the Connect link beside ${name} (it says Not connected). Social Channels opens.`,
    `On the ${name} card, press Connect. ${step ? `It uses the ${network === "linkedin" ? "LinkedIn" : "Facebook"} account signed in to in this browser. If that isn't ${who}, press ${step.switchLabel} under Connect instead: ${step.signOutLabel} opens in a new tab, then come back and press Connect.` : ""}`.trim(),
    signIn,
    after,
  ];
}

/** What must be true on the network's side, said once under the steps. */
export function connectNeeds(network: Network): string {
  if (network === "linkedin") return "You have to be an admin of the company page on LinkedIn: a personal profile can't be connected. LinkedIn posts are feed posts (text, a picture or a video), no Stories or Reels.";
  if (network === "instagram") return "Your Instagram has to be a business or creator account linked to your Facebook Page.";
  return "You have to manage the Facebook Page (an admin or editor of it).";
}

export interface ConnectAnswer {
  text: string;
  pages: HelpCard[];
  suggestions?: string[];
  tone?: "warn";
}

/** The card under the answer: its button opens Social Channels, named for the step. */
export function connectCard(network: Network | null, state: ConnectState | null, needs: string | null): HelpCard {
  const name = network ? NETWORK_NAMES[network] : null;
  const open = !name || state?.kind === "connected" ? "Open Social Channels" : state?.kind === "expired" ? `Reconnect ${name}` : `Connect ${name}`;
  return { id: "my_brand_social_channels", name: "Social Channels", answer: "", path: "", route: SOCIAL_CHANNELS_ROUTE, stepId: null, needs, open };
}

const numbered = (steps: string[]) => steps.map((s, i) => `${i + 1}. ${s}`).join("\n");
const whose = (business: string | null | undefined) => (business ? ` for ${business}` : "");

/** The catalog row that holds how many networks a plan connects (platform-api lib/socialOAuth/networkCap.js). */
export const NETWORK_CAP_FEATURE = "my_brand_social_networks";
/** Plan & Pricing, where the way up is. */
const PLAN_PRICING_ROUTE = "/app/settings/plan-pricing";
export const PLAN_PRICING_CARD: HelpCard = { id: "settings_plan_pricing", name: "Plan & Pricing", answer: "", path: "", route: PLAN_PRICING_ROUTE, stepId: null, needs: null, open: "Open Plan & Pricing" };

/**
 * The plan's network number is in use and this network is not one of them (17 Nov 2026 walk, step 1:
 * "why can't I connect instagram" on ARION Free with Facebook connected was told "press Connect",
 * which only shows the red box). Null when the network is connected or expired (reconnecting is
 * always allowed), when the plan has no number, or when nothing can be read: the answer then stays
 * the usual one. PURE.
 */
export function networkCapReached(network: Network, conns: SocialConnectionLike[] | null, features: Record<string, FeatureAnswerLike> | null | undefined): { limit: number; using: string[] } | null {
  if (!conns || !features) return null;
  const e = features[NETWORK_CAP_FEATURE] as (FeatureAnswerLike & { limit?: unknown }) | undefined;
  if (!e || e.allowed !== true) return null;
  const limit = Number(e.limit);
  if (e.limit == null || !Number.isInteger(limit) || limit < 1) return null;
  if (stateOf(network, conns)?.kind !== "none") return null;
  const using = [...new Set(conns.filter((c) => c.status === "active").map((c) => String(c.platform).toLowerCase()))];
  if (using.length < limit) return null;
  return { limit, using: using.map((p) => NETWORK_NAMES[p as Network] || p) };
}

/** "Instagram isn't connected for X. Your plan connects 1 social network, and Facebook is using it. ..." */
export function networkCapWords(network: Network, cap: { limit: number; using: string[] }, business?: string | null): string {
  const name = NETWORK_NAMES[network];
  const n = cap.limit;
  const list = cap.using.length <= 1 ? cap.using.join("") : `${cap.using.slice(0, -1).join(", ")} and ${cap.using[cap.using.length - 1]}`;
  return `${name} isn't connected${whose(business)}. Your plan connects ${n} social network${n === 1 ? "" : "s"}, and ${list} ${cap.using.length === 1 ? "is" : "are"} using ${n === 1 ? "it" : "them"}. To connect ${name}, disconnect ${cap.using.length === 1 ? cap.using[0] : "one of them"} on Social Channels, or move up to a plan that connects more on Plan & Pricing.`;
}

/**
 * The answer to a connect question, from the business's own connections.
 * `conns` null: the list could not be read (the steps are still given).
 * `features`: the plan answer; a network the plan lacks says which plan has it.
 */
export function connectAnswer(network: Network | null, conns: SocialConnectionLike[] | null, opts: { business?: string | null; features?: Record<string, FeatureAnswerLike> | null; google?: GoogleBusinessState | null } = {}): ConnectAnswer {
  const who = whose(opts.business);
  if (network === "google") {
    // Google Business Profile is connected on Business Profile, not Social Channels; an
    // agency's client is connected by its agency (lib/googleBusinessConnect.ts, 16 Nov 2026).
    return googleBusinessAnswer(opts.google ?? null, { business: opts.business, features: opts.features });
  }
  if (network && !CONNECTABLE.includes(network)) {
    const name = NETWORK_NAMES[network];
    if (network === "x") {
      return { text: "X isn't offered. Social Channels connects Facebook, Instagram and LinkedIn.", pages: [connectCard(null, null, null)] };
    }
    return {
      text: `${name} can't be connected yet. Social Channels connects Facebook, Instagram and LinkedIn today.`,
      pages: [connectCard(null, null, null)],
    };
  }
  if (!network) {
    const lines = CONNECTABLE.map((n) => {
      const s = stateOf(n, conns);
      return `${NETWORK_NAMES[n]}: ${!s ? "couldn't check just now" : s.kind === "connected" ? `connected${s.name ? ` (${s.name})` : ""}` : s.kind === "expired" ? "needs to be reconnected" : "not connected"}`;
    });
    return {
      text: [
        `Social Channels connects Facebook, Instagram and LinkedIn.${conns ? ` Right now${who}:` : ""}`,
        ...(conns ? [lines.join("\n")] : []),
        `To connect one: open ${CONNECT_PATH_WORDS}, press + New post, and under Destinations press the Connect link beside the network (or press Open Social Channels below). On its card press Connect, sign in, and allow the access it asks for. The card then says Connected.`,
      ].join("\n\n"),
      pages: [connectCard(null, null, null)],
      suggestions: CONNECTABLE.filter((n) => stateOf(n, conns)?.kind !== "connected").map((n) => `How do I connect ${NETWORK_NAMES[n]}?`).slice(0, 3),
    };
  }
  const name = NETWORK_NAMES[network];
  const gate = opts.features?.[`my_brand_social_connect_${network}`];
  const needs = gate && gate.allowed === false ? (gate.needs || "a bigger plan") : null;
  const state = stateOf(network, conns);
  if (state?.kind === "connected") {
    return {
      text: `${name} is connected${who}${state.name ? ` as ${state.name}` : ""}. To post there, open ${CONNECT_PATH_WORDS}, press + New post and tick ${name} under Destinations.`,
      pages: [connectCard(network, state, null)],
    };
  }
  const cap = needs ? null : networkCapReached(network, conns, opts.features);
  if (cap) {
    return {
      text: networkCapWords(network, cap, opts.business),
      pages: [connectCard(null, null, null), PLAN_PRICING_CARD],
      tone: "warn",
    };
  }
  const lead = needs
    ? `Your plan doesn't include connecting ${name} yet. It comes with ${needs}; change it under Plan & Pricing. Once it does:`
    : state?.kind === "expired"
      ? `${name} was connected${who}, but it needs to be reconnected. On Social Channels, press Reconnect on the ${name} card, then:`
      : state?.kind === "none"
        ? `${name} isn't connected yet${who}. To connect it:`
        : `I couldn't check whether ${name} is connected just now. To connect it:`;
  const steps = connectSteps(network);
  // Reconnect opens the sign-in the same way as Connect, so the steps after "press Connect" follow it.
  const shown = state?.kind === "expired" ? steps.slice(1).map((x, i) => (i === 0 ? x.replace(/^On the .+? card, press Connect\. /, "") : x)) : steps;
  return {
    text: `${lead}\n${numbered(shown)}\n\n${connectNeeds(network)}`,
    pages: [connectCard(network, state, needs)],
    ...(needs ? { tone: "warn" as const } : {}),
  };
}

/**
 * Where a social network's sign-in window goes (D-PLATFORM-SOCIAL-START-OPEN, 10 Dec 2026): platform-api's
 * /start no longer takes a bare ?tenantId=, so the address comes from the signed-in, membership-checked
 * POST /social-oauth/<network>/start-link. Social Channels and Automations & Integrations > Connections
 * (Reconnect) both open the window through this one helper (13 Dec 2026: the Reconnect button still opened
 * the bare address, which platform-api refuses). Deploy order: a platform-api from before the start link
 * answers 404 and its /start still takes the business id. Throws an Error whose message is the owner's words.
 */
export async function socialStartAddress(
  platformHost: string,
  network: string,
  tenantId: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const base = `${platformHost}/api/v1`;
  const res = await fetchImpl(`${base}/social-oauth/${network}/start-link`, { method: "POST", headers });
  if (res.status === 404) return `${base}/social-oauth/${network}/start?tenantId=${encodeURIComponent(tenantId || "")}`;
  const body = await res.json().catch(() => ({}));
  const startPath = typeof body?.data?.path === "string" ? body.data.path : "";
  if (!res.ok || !startPath.startsWith("/api/v1/social-oauth/")) {
    throw new Error(res.status === 403 ? "You are not a member of this business, so you cannot connect its accounts." : "Connect could not start. Please try again in a minute.");
  }
  return `${platformHost}${startPath}`;
}
