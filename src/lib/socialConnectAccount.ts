// socialConnectAccount.ts - the step before a social sign-in opens (Social Channels).
//
// 16 Nov 2026 (D-SOCIAL-CONNECT-NO-ACCOUNT-CHOICE-RAW-ERROR, Brandon: "It didn't
// even give me the option to switch it just automatically used what I was signed
// in as"). LinkedIn's sign-in takes no setting that makes it ask which account
// (learn.microsoft.com/linkedin, authorization code flow: only response_type,
// client_id, redirect_uri, state, scope), and when the browser already approved
// the app it skips its own screen. Meta says apps should give people their own
// way to switch Facebook accounts. So before the sign-in window opens, Connect
// says which account will be used and how to use another one.
//
// The words for a refused connect come from platform-api
// (lib/socialOAuth/callbackHtml.js); `message` in the popup's result is its title.

export type AccountStepNetwork = "linkedin" | "facebook" | "instagram";

export interface AccountStep {
  title: string;
  /** Which account the network will use, and how to use another. */
  lines: string[];
  signOutLabel: string;
  /** Opened in a new tab. */
  signOutUrl: string;
}

export const ACCOUNT_STEP: Record<AccountStepNetwork, AccountStep> = {
  linkedin: {
    title: "Connect LinkedIn",
    lines: [
      "LinkedIn will use the account you're signed in to in this browser. To use a different one, sign out of LinkedIn first.",
      "Use the LinkedIn account that is an admin of your company page.",
    ],
    signOutLabel: "Sign out of LinkedIn",
    signOutUrl: "https://www.linkedin.com/m/logout/",
  },
  facebook: {
    title: "Connect Facebook",
    lines: [
      "Facebook will use the account you're signed in to in this browser. To use a different one, open Facebook and log out from your profile menu first.",
      "Use the Facebook account that manages your Facebook Page.",
    ],
    signOutLabel: "Open Facebook to sign out",
    signOutUrl: "https://www.facebook.com/",
  },
  instagram: {
    title: "Connect Instagram",
    lines: [
      "Instagram connects through Facebook. Facebook will use the account you're signed in to in this browser. To use a different one, open Facebook and log out from your profile menu first.",
      "Use the Facebook account that manages the Page your Instagram business account is linked to.",
    ],
    signOutLabel: "Open Facebook to sign out",
    signOutUrl: "https://www.facebook.com/",
  },
};

/** The step for a network, or null when Connect opens the sign-in straight away. */
export function accountStepFor(platform: string): AccountStep | null {
  return (ACCOUNT_STEP as Record<string, AccountStep>)[platform] ?? null;
}

const NETWORK_NAMES: Record<string, string> = { linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram", x: "X" };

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
