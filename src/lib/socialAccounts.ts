// lib/socialAccounts.ts: which connected account each ticked network posts to
// (Social Hub > New post, 16 Nov 2026).
//
// Brandon, 16 Nov 2026: "Then I need IDA AI to actually start running all of
// these socials for me". A business can hold two pages on one network (the
// Choose pages window, feat/social-page-picker-1116, and getida.ai sells
// "Several accounts per network" on ARION Business). The post builder used to
// send each ticked network to the FIRST active connection it found, so a post
// meant for one page could go to the other (register D-SOCIAL-ONE-ACCOUNT-PER-
// NETWORK part 2). Now:
//   - one active account on a network: exactly as before, no question asked;
//   - two or more: the builder asks which one ("Post to which LinkedIn page?")
//     and nothing posts until it is chosen. Never a silent first pick.
// A post has one target per network (LUMEN core.tenant_social_post_target is
// unique on post + network), so a network posts to ONE chosen account.
//
// Kept out of the component so node --test can drive it without a DOM.

/** One connection as platform-api's GET /social-oauth/connections returns it (never a token). */
export interface AccountConnection {
  connection_id: string;
  platform: string;
  status: string;
  account_username?: string | null;
  display_name?: string | null;
}

/** The active accounts per network, in the order the connections came. PURE. */
export function accountsByNetwork(connections: readonly AccountConnection[]): Record<string, AccountConnection[]> {
  const out: Record<string, AccountConnection[]> = {};
  for (const c of connections || []) {
    if (!c || c.status !== "active" || !c.connection_id) continue;
    (out[c.platform] ||= []).push(c);
  }
  return out;
}

/** The name a person knows an account by: the page name, else the @username. PURE. */
export function accountName(c: AccountConnection | null | undefined): string {
  const name = String(c?.display_name || "").trim();
  if (name) return name;
  const user = String(c?.account_username || "").trim();
  if (user) return user.startsWith("@") ? user : `@${user}`;
  return "Unnamed account";
}

/** What a network calls an account. PURE. */
export function accountWord(platform: string): "page" | "account" {
  return platform === "instagram" || platform === "tiktok" || platform === "x" ? "account" : "page";
}

/** The question over the choice: "Post to which LinkedIn page?". PURE. */
export function accountQuestion(platform: string, networkName: string): string {
  return `Post to which ${networkName} ${accountWord(platform)}?`;
}

/** Does this network need the person to choose (two or more active accounts)? PURE. */
export function needsAccountChoice(platform: string, byNetwork: Record<string, AccountConnection[]>): boolean {
  return (byNetwork[platform] || []).length > 1;
}

/**
 * The destinations the post is sent with, one per ticked network, and the
 * networks still waiting for a choice. PURE.
 *  - no active account on the network: left out (as before);
 *  - one: that account (as before);
 *  - two or more: the chosen one when it is among them, else the network is
 *    listed in `unchosen` and nothing is sent for it.
 */
export function resolveDestinations(
  ticked: Iterable<string>,
  connections: readonly AccountConnection[],
  chosen: Record<string, string | undefined>,
): { destinations: Array<{ connection_id: string; platform: string }>; unchosen: string[] } {
  const byNetwork = accountsByNetwork(connections);
  const destinations: Array<{ connection_id: string; platform: string }> = [];
  const unchosen: string[] = [];
  for (const p of ticked) {
    const pages = byNetwork[p] || [];
    if (pages.length === 0) continue;
    if (pages.length === 1) { destinations.push({ connection_id: pages[0].connection_id, platform: p }); continue; }
    const pick = pages.find((a) => a.connection_id === chosen[p]);
    if (pick) destinations.push({ connection_id: pick.connection_id, platform: p });
    else unchosen.push(p);
  }
  return { destinations, unchosen };
}

/** The sentence under the builder while a choice is missing. PURE. */
export function unchosenSentence(unchosen: readonly string[], nameOf: (p: string) => string): string | null {
  if (!unchosen.length) return null;
  const parts = unchosen.map((p) => `${nameOf(p)} ${accountWord(p)}`);
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `Choose which ${list} this goes to.`;
}

/**
 * The networks a post opened with Edit in composer is ticked for: its targets,
 * else (a Social Hub draft has none) the networks it has its own words for
 * (16 Nov 2026: IDA AI's drafted posts load as drafts with words per network). PURE.
 */
export function prefillNetworks(post: { platforms?: string[] | null; per_platform_body?: Record<string, string> | null } | null | undefined): string[] {
  if (!post) return [];
  if (post.platforms && post.platforms.length) return post.platforms;
  return Object.entries(post.per_platform_body || {})
    .filter(([, text]) => typeof text === "string" && text.trim() !== "")
    .map(([p]) => p);
}
