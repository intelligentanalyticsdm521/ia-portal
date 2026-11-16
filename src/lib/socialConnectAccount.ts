// socialConnectAccount.ts - the step before a social sign-in opens (Social Channels).
//
// 16 Nov 2026 (D-SOCIAL-CONNECT-NO-ACCOUNT-CHOICE-RAW-ERROR, Brandon: "It didn't
// even give me the option to switch it just automatically used what I was signed
// in as"). LinkedIn's sign-in takes no setting that makes it ask which account
// (learn.microsoft.com/linkedin, authorization code flow: only response_type,
// client_id, redirect_uri, state, scope), and when the browser already approved
// the app it skips its own screen. Meta says apps should give people their own
// way to switch Facebook accounts. So the card offers its own way to use
// another account (below); Connect itself never stops first.
//
// The words for a refused connect come from platform-api
// (lib/socialOAuth/callbackHtml.js); `message` in the popup's result is its title.

export type AccountStepNetwork = "linkedin" | "facebook" | "instagram";

// 16 Nov 2026 evening (D-SOCIAL-CONNECT-FORCED-SIGNOUT-STEP, Brandon: "The linked
// in it still tried to force my login, I cancelled it but its super annoying").
// Connect and Reconnect now open the sign-in window straight away. The account
// step is offered only when the person asks for it: the small link under the
// button ("Use a different LinkedIn account" / "Use a different Facebook
// account") opens it, with the network's own sign-out (new tab), Connect, Cancel.

export interface AccountStep {
  title: string;
  /** The small link under Connect that opens this step. */
  switchLabel: string;
  /** Which account the network uses, and how to use another. */
  lines: string[];
  signOutLabel: string;
  /** Opened in a new tab. */
  signOutUrl: string;
}

export const ACCOUNT_STEP: Record<AccountStepNetwork, AccountStep> = {
  linkedin: {
    title: "Use a different LinkedIn account",
    switchLabel: "Use a different LinkedIn account",
    lines: [
      "LinkedIn signs in with the account you're signed in to in this browser. To use a different one, press Sign out of LinkedIn (it opens in a new tab), then come back and press Connect.",
      "Use the LinkedIn account that is an admin of your company page.",
    ],
    signOutLabel: "Sign out of LinkedIn",
    signOutUrl: "https://www.linkedin.com/m/logout/",
  },
  facebook: {
    title: "Use a different Facebook account",
    switchLabel: "Use a different Facebook account",
    lines: [
      "Facebook signs in with the account you're signed in to in this browser. To use a different one, press Open Facebook to sign out, log out from your profile menu there, then come back and press Connect.",
      "Use the Facebook account that manages your Facebook Page.",
    ],
    signOutLabel: "Open Facebook to sign out",
    signOutUrl: "https://www.facebook.com/",
  },
  instagram: {
    title: "Use a different Facebook account",
    switchLabel: "Use a different Facebook account",
    lines: [
      "Instagram connects through Facebook, with the Facebook account you're signed in to in this browser. To use a different one, press Open Facebook to sign out, log out from your profile menu there, then come back and press Connect.",
      "Use the Facebook account that manages the Page your Instagram business account is linked to.",
    ],
    signOutLabel: "Open Facebook to sign out",
    signOutUrl: "https://www.facebook.com/",
  },
};

/** The "use a different account" step for a network, or null (no such link). */
export function accountStepFor(platform: string): AccountStep | null {
  return (ACCOUNT_STEP as Record<string, AccountStep>)[platform] ?? null;
}

const NETWORK_NAMES: Record<string, string> = { linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram" };

/**
 * The Social Channels banner for a refused connect: the popup's plain message,
 * never its code (before: "Could not connect linkedin: no_administered_organization").
 */
export function connectRefusedBanner(data: { platform?: unknown; message?: unknown }): string {
  const name = NETWORK_NAMES[String(data?.platform ?? "")] ?? "That channel";
  const message = typeof data?.message === "string" && data.message.trim() ? data.message.trim() : "";
  const head = message ? `${message}.` : `${name} did not connect.`;
  return `${head} The ${name === "That channel" ? "sign-in" : name} window says how to fix it.`;
}
